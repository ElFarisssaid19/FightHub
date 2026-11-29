import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '../../test/renderWithProviders'

const NAV_NAME = 'Navigation de l’application'
const TABS_NAME = 'Onglets de l’application'
// The first render loads the lazy /app chunk: slow when the machine is busy
// (backend tests run in parallel from the root).
const LAZY = { timeout: 5000 }

async function linksOf(name) {
  const nav = await screen.findByRole('navigation', { name }, LAZY)
  return within(nav)
    .getAllByRole('link')
    .map((link) => link.textContent)
}

async function openAccountMenu(user) {
  // Desktop capsule and phone top bar each have one (CSS shows one).
  const [trigger] = await screen.findAllByRole(
    'button',
    { name: 'Menu du compte' },
    LAZY,
  )
  await user.click(trigger)
  return { trigger, panel: screen.getByRole('dialog', { name: 'Mon compte' }) }
}

describe('AppLayout', () => {
  it('montre la navigation du super admin dans la capsule', async () => {
    renderRoute('/app', { role: 'super_admin' })

    expect(await linksOf(NAV_NAME)).toEqual([
      'Tableau de bord',
      'Salles',
      'Codes d’invitation',
      'Tournois',
    ])
    const nav = screen.getByRole('navigation', { name: NAV_NAME })
    expect(
      within(nav).getByRole('link', { name: 'Tableau de bord' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  it('montre la navigation du coach', async () => {
    renderRoute('/app', { role: 'coach' })

    expect(await linksOf(NAV_NAME)).toEqual([
      'Tableau de bord',
      'Mes fighters',
      'Tournois',
    ])
  })

  it('montre la barre d’onglets mobile avec des libellés courts', async () => {
    renderRoute('/app', { role: 'coach' })

    expect(await linksOf(TABS_NAME)).toEqual([
      'Accueil',
      'Fighters',
      'Tournois',
    ])
    const tabs = screen.getByRole('navigation', { name: TABS_NAME })
    expect(within(tabs).getByRole('link', { name: 'Accueil' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('affiche l’action principale de la page en bouton flottant', async () => {
    renderRoute('/app', { role: 'super_admin' })

    // The page header button (desktop) and the floating action (phones).
    await waitFor(
      () =>
        expect(
          screen.getAllByRole('link', { name: 'Nouveau tournoi' }),
        ).toHaveLength(2),
      LAZY,
    )
    for (const link of screen.getAllByRole('link', {
      name: 'Nouveau tournoi',
    })) {
      expect(link).toHaveAttribute('href', '/app/tournois')
    }
  })

  it('change de navigation avec le sélecteur de rôle (développement)', async () => {
    const user = userEvent.setup()
    renderRoute('/app', { role: 'super_admin' })

    const { panel } = await openAccountMenu(user)
    await user.click(within(panel).getByRole('radio', { name: 'Coach' }))

    expect(await linksOf(NAV_NAME)).toEqual([
      'Tableau de bord',
      'Mes fighters',
      'Tournois',
    ])
  })

  it('ferme le menu du compte avec Échap et rend le focus', async () => {
    const user = userEvent.setup()
    renderRoute('/app', { role: 'coach' })

    const { trigger } = await openAccountMenu(user)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    await user.keyboard('{Escape}')
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Mon compte' }),
      ).not.toBeInTheDocument(),
    )
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('navigue vers une page depuis la capsule', async () => {
    const user = userEvent.setup()
    renderRoute('/app', { role: 'super_admin' })

    const nav = await screen.findByRole('navigation', { name: NAV_NAME }, LAZY)
    await user.click(within(nav).getByRole('link', { name: 'Salles' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Salles' }),
    ).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Salles' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })
})

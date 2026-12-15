import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAdminStats } from '../../features/admin/api'
import { logout } from '../../features/auth/api'
import { fetchClubs, fetchMyClubStats } from '../../features/clubs/api'
import { setReducedMotion } from '../../test/matchMedia'
import { renderRoute } from '../../test/renderWithProviders'
import { MY_CLUB_STATS, page } from '../../test/fixtures'
import { COACH, SUPER_ADMIN } from '../../test/users'

vi.mock('../../features/tournaments/api', async (importOriginal) => ({
  ...(await importOriginal()),
  ...(await import('../../test/emptyTournaments')).emptyTournamentLists(),
}))
vi.mock('../../features/admin/api', () => ({ fetchAdminStats: vi.fn() }))
vi.mock('../../features/clubs/api', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchMyClubStats: vi.fn(),
  fetchClubs: vi.fn(),
}))
vi.mock('../../features/auth/api', async (importOriginal) => ({
  ...(await importOriginal()),
  logout: vi.fn(),
}))

const NAV_NAME = 'Navigation de l’application'
const TABS_NAME = 'Onglets de l’application'
// The first render loads the lazy /app chunk: slow when the machine is busy
// (backend tests run in parallel from the root).
const LAZY = { timeout: 5000 }

const STATS = {
  clubs: 6,
  coaches: 9,
  fighters: 80,
  usable_invite_codes: 4,
  tournaments: { total: 0, by_status: [] },
}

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
  beforeEach(() => {
    vi.mocked(fetchMyClubStats).mockResolvedValue(MY_CLUB_STATS)
    vi.mocked(fetchClubs).mockResolvedValue({ ...page([]), cities: [] })
  })

  it('montre la navigation du super admin dans la capsule', async () => {
    vi.mocked(fetchAdminStats).mockResolvedValue(STATS)
    renderRoute('/app', { user: SUPER_ADMIN })

    expect(await linksOf(NAV_NAME)).toEqual([
      'Tableau de bord',
      'Salles',
      'Fighters',
      'Codes d’invitation',
      'Tournois',
    ])
    const nav = screen.getByRole('navigation', { name: NAV_NAME })
    expect(
      within(nav).getByRole('link', { name: 'Tableau de bord' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  it('montre la navigation du coach', async () => {
    renderRoute('/app', { user: COACH })

    expect(await linksOf(NAV_NAME)).toEqual([
      'Tableau de bord',
      'Mes fighters',
      'Ma salle',
      'Tournois',
    ])
  })

  it('montre la barre d’onglets mobile avec des libellés courts', async () => {
    renderRoute('/app', { user: COACH })

    expect(await linksOf(TABS_NAME)).toEqual([
      'Accueil',
      'Fighters',
      'Ma salle',
      'Tournois',
    ])
    const tabs = screen.getByRole('navigation', { name: TABS_NAME })
    expect(within(tabs).getByRole('link', { name: 'Accueil' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('affiche l’action principale de la page en bouton flottant', async () => {
    vi.mocked(fetchAdminStats).mockResolvedValue(STATS)
    renderRoute('/app', { user: SUPER_ADMIN })

    // The page header button (desktop) and the floating action (phones).
    await waitFor(
      () =>
        expect(
          screen.getAllByRole('link', { name: 'Générer des codes' }),
        ).toHaveLength(2),
      LAZY,
    )
    for (const link of screen.getAllByRole('link', {
      name: 'Générer des codes',
    })) {
      expect(link).toHaveAttribute('href', '/app/codes?nouveau=1')
    }
  })

  it('montre le nom, le rôle et le club du coach dans le menu du compte', async () => {
    const user = userEvent.setup()
    renderRoute('/app', { user: COACH })

    const { panel } = await openAccountMenu(user)

    expect(
      within(panel).getByText('Youssef El Amrani', { selector: 'p' }),
    ).toBeInTheDocument()
    expect(within(panel).getByText('Coach')).toBeInTheDocument()
    expect(within(panel).getByText(/Atlas Fight Club/)).toHaveTextContent(
      'Atlas Fight Club, Marrakech',
    )
    expect(within(panel).getByRole('link', { name: 'Profil' })).toHaveAttribute(
      'href',
      '/app/profil',
    )
    expect(
      within(panel).queryByRole('radio', { name: 'Coach' }),
    ).not.toBeInTheDocument()
  })

  it('montre le rôle du super admin, sans club', async () => {
    vi.mocked(fetchAdminStats).mockResolvedValue(STATS)
    const user = userEvent.setup()
    renderRoute('/app', { user: SUPER_ADMIN })

    const { panel } = await openAccountMenu(user)

    expect(
      within(panel).getByText('Leïla Bennani', { selector: 'p' }),
    ).toBeInTheDocument()
    expect(within(panel).getByText('Super administrateur')).toBeInTheDocument()
    expect(within(panel).queryByText(/Marrakech/)).not.toBeInTheDocument()
  })

  it('déconnecte et renvoie vers la page de connexion', async () => {
    vi.mocked(logout).mockResolvedValue()
    const user = userEvent.setup()
    const { router } = renderRoute('/app/tournois', { user: COACH })

    const { panel } = await openAccountMenu(user)
    await user.click(
      within(panel).getByRole('button', { name: 'Se déconnecter' }),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Se connecter' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search).toBe('')
    expect(logout).toHaveBeenCalledTimes(1)
  })

  it('ferme le menu du compte avec Échap et rend le focus', async () => {
    const user = userEvent.setup()
    renderRoute('/app', { user: COACH })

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
    // Reduced motion: the page exit is a short fade, so the new page does not
    // wait on a long exit animation when the machine is busy (flaky before).
    setReducedMotion(true)
    vi.mocked(fetchAdminStats).mockResolvedValue(STATS)
    const user = userEvent.setup()
    renderRoute('/app', { user: SUPER_ADMIN })

    const nav = await screen.findByRole('navigation', { name: NAV_NAME }, LAZY)
    await user.click(within(nav).getByRole('link', { name: 'Salles' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Salles' }, LAZY),
    ).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Salles' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })
})

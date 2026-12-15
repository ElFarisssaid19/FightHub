import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { setupMockApi } from '../../../test/mockApi'
import { renderRoute } from '../../../test/renderWithProviders'
import { COACH, SUPER_ADMIN } from '../../../test/users'

const mock = setupMockApi()
const LAZY = { timeout: 5000 }

describe('TournamentsPage', () => {
  it('super admin: every tournament, filtered by status (in the URL)', async () => {
    mock.user = SUPER_ADMIN
    const user = userEvent.setup()
    const { router } = renderRoute('/app/tournois', { user: SUPER_ADMIN })

    const list = await screen.findByRole('list', { name: 'Tournois' }, LAZY)
    expect(within(list).getAllByRole('listitem')).toHaveLength(7)
    expect(
      screen.getAllByRole('link', { name: 'Nouveau tournoi' })[0],
    ).toHaveAttribute('href', '/app/tournois/nouveau')

    const filters = screen.getByRole('group', { name: 'Filtrer par statut' })
    await user.click(within(filters).getByRole('button', { name: /^Pesée/ }))

    expect(router.state.location.search).toBe('?status=weigh_in')
    expect(
      await screen.findByRole('link', {
        name: /Championnat régional de Rabat de Kickboxing/,
      }),
    ).toHaveAttribute('href', '/app/tournois/4')
    expect(
      within(screen.getByRole('list', { name: 'Tournois' })).getAllByRole(
        'listitem',
      ),
    ).toHaveLength(1)
  })

  it('coach: the API order with a heading at each list_group change, no draft', async () => {
    mock.user = COACH
    renderRoute('/app/tournois', { user: COACH })

    const headings = await screen.findAllByRole('heading', { level: 2 }, LAZY)
    expect(headings.map((h) => h.textContent)).toEqual([
      'Inscriptions ouvertes',
      'À venir',
      'Passés',
    ])
    expect(
      screen.queryByText('Coupe du Souss de K-1 2027'),
    ).not.toBeInTheDocument()

    const open = screen.getByRole('link', {
      name: /Open de Marrakech de Kickboxing 2027/,
    })
    expect(within(open).getByText(/Clôture le/)).toBeInTheDocument()
    expect(within(open).getByText(/^encore \d+ j/)).toBeInTheDocument()
    // 4 fixture registrations of Atlas Fight Club, plus one without category.
    expect(
      within(open).getByText('5 combattants de votre club inscrits'),
    ).toBeInTheDocument()

    const links = screen.getAllByRole('link', {
      name: /Open|Coupe|Gala|Championnat/,
    })
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/app/tournois/1',
      '/app/tournois/4',
      '/app/tournois/6',
      '/app/tournois/5',
      '/app/tournois/3',
      '/app/tournois/7',
    ])
  })
})

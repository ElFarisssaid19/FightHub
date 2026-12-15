import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { fetchAdminStats } from '../../features/admin/api'
import { fetchMyClubStats } from '../../features/clubs/api'
import { MY_CLUB_STATS } from '../../test/fixtures'
import { renderRoute } from '../../test/renderWithProviders'
import { COACH, SUPER_ADMIN } from '../../test/users'

vi.mock('../../features/admin/api', () => ({ fetchAdminStats: vi.fn() }))
vi.mock('../../features/tournaments/api', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchAdminTournaments: vi.fn().mockResolvedValue({
    data: [],
    meta: { current_page: 1, last_page: 1, total: 0 },
    status_counts: [
      { status: 'draft', label: 'Brouillon', count: 2 },
      { status: 'registration_open', label: 'Inscriptions ouvertes', count: 1 },
      { status: 'completed', label: 'Terminé', count: 0 },
    ],
  }),
  fetchCoachTournaments: vi.fn().mockResolvedValue({
    data: [],
    meta: { current_page: 1, last_page: 1, total: 0 },
  }),
}))
vi.mock('../../features/clubs/api', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchMyClubStats: vi.fn(),
  fetchClubs: vi.fn(),
}))

const LAZY = { timeout: 5000 }
const STATS = {
  clubs: 6,
  coaches: 9,
  fighters: 80,
  usable_invite_codes: 4,
  tournaments: {
    total: 3,
    by_status: [
      { status: 'draft', label: 'Brouillon', count: 2 },
      { status: 'registration_open', label: 'Inscriptions ouvertes', count: 1 },
      { status: 'completed', label: 'Terminé', count: 0 },
    ],
  },
}

describe('DashboardPage', () => {
  it('montre les vrais chiffres au super admin', async () => {
    vi.mocked(fetchAdminStats).mockResolvedValue(STATS)
    renderRoute('/app', { user: SUPER_ADMIN })

    const figures = await screen.findByRole(
      'region',
      { name: 'Chiffres clés' },
      LAZY,
    )
    for (const label of [
      'Clubs',
      'Coachs',
      'Combattants',
      'Codes disponibles',
    ]) {
      expect(within(figures).getByText(label)).toBeInTheDocument()
    }
    const byStatus = screen.getByRole('region', { name: 'Tournois par statut' })
    expect(await within(byStatus).findByText('3 tournois')).toBeInTheDocument()
    expect(within(byStatus).getByText('Brouillon')).toBeInTheDocument()
    expect(screen.getByText(/4 codes attendent un coach/)).toBeInTheDocument()
    expect(screen.getByText(/Bonjour Leïla/)).toBeInTheDocument()
  })

  it('propose de réessayer quand les chiffres ne chargent pas', async () => {
    vi.mocked(fetchAdminStats).mockRejectedValueOnce(new Error('Network Error'))
    vi.mocked(fetchAdminStats).mockResolvedValue(STATS)
    const user = userEvent.setup()
    renderRoute('/app', { user: SUPER_ADMIN })

    await user.click(
      await screen.findByRole('button', { name: 'Réessayer' }, LAZY),
    )

    expect(
      await screen.findByRole('region', { name: 'Chiffres clés' }),
    ).toBeInTheDocument()
  })

  it('montre son club au coach, ses vrais chiffres et le raccourci d’ajout', async () => {
    vi.mocked(fetchMyClubStats).mockResolvedValue(MY_CLUB_STATS)
    renderRoute('/app', { user: COACH })

    expect(
      await screen.findByRole('heading', { name: 'Votre club' }, LAZY),
    ).toBeInTheDocument()
    expect(screen.getByText('Atlas Fight Club')).toBeInTheDocument()
    expect(screen.getByText('Marrakech')).toBeInTheDocument()

    const figures = await screen.findByRole('region', {
      name: 'Chiffres de votre club',
    })
    expect(
      within(figures).getByRole('link', {
        name: 'Fighters actifs : 14, voir la liste',
      }),
    ).toHaveAttribute('href', '/app/fighters')
    expect(
      within(figures).getByRole('link', {
        name: 'Féminines : 5, voir la liste',
      }),
    ).toHaveAttribute('href', '/app/fighters?sex=female')
    expect(
      within(figures).getByRole('link', {
        name: 'Archivés : 1, voir la liste',
      }),
    ).toHaveAttribute('href', '/app/fighters?archived=only')
    expect(
      screen.getAllByRole('link', { name: 'Ajouter un fighter' })[0],
    ).toHaveAttribute('href', '/app/fighters/nouveau')
    expect(fetchAdminStats).not.toHaveBeenCalled()
  })

  it('relie les chiffres du super admin à leurs pages', async () => {
    vi.mocked(fetchAdminStats).mockResolvedValue(STATS)
    renderRoute('/app', { user: SUPER_ADMIN })

    const figures = await screen.findByRole(
      'region',
      { name: 'Chiffres clés' },
      LAZY,
    )
    expect(
      within(figures).getByRole('link', { name: 'Clubs : 6, voir le détail' }),
    ).toHaveAttribute('href', '/app/salles')
    expect(
      within(figures).getByRole('link', {
        name: 'Combattants : 80, voir le détail',
      }),
    ).toHaveAttribute('href', '/app/fighters')
    expect(
      within(figures).getByRole('link', {
        name: 'Codes disponibles : 4, voir le détail',
      }),
    ).toHaveAttribute('href', '/app/codes')
  })
})

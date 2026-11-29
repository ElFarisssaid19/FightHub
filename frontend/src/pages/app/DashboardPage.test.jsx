import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { fetchAdminStats } from '../../features/admin/api'
import { renderRoute } from '../../test/renderWithProviders'
import { COACH, SUPER_ADMIN } from '../../test/users'

vi.mock('../../features/admin/api', () => ({ fetchAdminStats: vi.fn() }))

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
    expect(within(byStatus).getByText('3 tournois')).toBeInTheDocument()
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

  it('montre son club au coach et les prochaines étapes', async () => {
    renderRoute('/app', { user: COACH })

    expect(
      await screen.findByRole('heading', { name: 'Votre club' }, LAZY),
    ).toBeInTheDocument()
    expect(screen.getByText('Atlas Fight Club')).toBeInTheDocument()
    expect(screen.getByText('Marrakech')).toBeInTheDocument()
    expect(
      screen.getByText('Vos combattants arrivent bientôt'),
    ).toBeInTheDocument()
    expect(fetchAdminStats).not.toHaveBeenCalled()
  })
})

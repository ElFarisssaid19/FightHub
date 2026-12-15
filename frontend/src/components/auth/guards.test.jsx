import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { fetchAdminStats } from '../../features/admin/api'
import { fetchMe } from '../../features/auth/api'
import {
  fetchClubOptions,
  fetchInviteCodes,
} from '../../features/invite-codes/api'
import { api } from '../../lib/api'
import { renderRoute } from '../../test/renderWithProviders'
import { COACH, SUPER_ADMIN } from '../../test/users'

vi.mock('../../features/tournaments/api', async (importOriginal) => ({
  ...(await importOriginal()),
  ...(await import('../../test/emptyTournaments')).emptyTournamentLists(),
}))
vi.mock('../../features/admin/api', () => ({ fetchAdminStats: vi.fn() }))
vi.mock('../../features/invite-codes/api', () => ({
  fetchInviteCodes: vi.fn(),
  fetchClubOptions: vi.fn(),
  generateInviteCodes: vi.fn(),
  revokeInviteCode: vi.fn(),
}))
vi.mock('../../features/auth/api', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchMe: vi.fn(),
}))

const LAZY = { timeout: 5000 }
const EMPTY_PAGE = {
  data: [],
  meta: { current_page: 1, last_page: 1, total: 0 },
}

describe('Guards', () => {
  it('renvoie un visiteur vers la connexion en gardant la page demandée', async () => {
    const { router } = renderRoute('/app/codes', { user: null })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Se connecter' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search).toBe('?redirect=%2Fapp%2Fcodes')
  })

  it('vérifie la session avant d’afficher l’application', async () => {
    vi.mocked(fetchMe).mockResolvedValue(COACH)
    renderRoute('/app', { user: undefined })

    expect(screen.getByText('Chargement…')).toBeInTheDocument()
    expect(
      await screen.findByText('Atlas Fight Club', {}, LAZY),
    ).toBeInTheDocument()
    expect(fetchMe).toHaveBeenCalledTimes(1)
  })

  it('propose de réessayer quand la session ne peut pas être vérifiée', async () => {
    vi.mocked(fetchMe).mockRejectedValue(new Error('Network Error'))
    renderRoute('/app', { user: undefined })

    expect(
      await screen.findByRole('heading', {
        name: 'Connexion au serveur impossible',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Réessayer' }),
    ).toBeInTheDocument()
  })

  it('renvoie un coach vers son tableau de bord depuis une page super admin', async () => {
    const { router } = renderRoute('/app/codes', { user: COACH })

    await waitFor(
      () => expect(router.state.location.pathname).toBe('/app'),
      LAZY,
    )
    expect(
      await screen.findByText('Atlas Fight Club', {}, LAZY),
    ).toBeInTheDocument()
    expect(fetchInviteCodes).not.toHaveBeenCalled()
  })

  it('ouvre les pages super admin au super admin', async () => {
    vi.mocked(fetchInviteCodes).mockResolvedValue(EMPTY_PAGE)
    vi.mocked(fetchClubOptions).mockResolvedValue([])
    renderRoute('/app/codes', { user: SUPER_ADMIN })

    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: 'Codes d’invitation' },
        LAZY,
      ),
    ).toBeInTheDocument()
  })

  it('envoie un utilisateur connecté de la connexion vers l’application', async () => {
    vi.mocked(fetchAdminStats).mockResolvedValue({
      clubs: 0,
      coaches: 0,
      fighters: 0,
      usable_invite_codes: 0,
      tournaments: { total: 0, by_status: [] },
    })
    const { router } = renderRoute('/login', { user: SUPER_ADMIN })

    await waitFor(() => expect(router.state.location.pathname).toBe('/app'))
  })

  it('suit le paramètre redirect seulement vers l’application', async () => {
    const { router } = renderRoute('/register?redirect=https://evil.test', {
      user: COACH,
    })

    await waitFor(() => expect(router.state.location.pathname).toBe('/app'))
  })

  it('renvoie vers la connexion quand la session expire (401)', async () => {
    const { router } = renderRoute('/app/profil', { user: COACH })
    await screen.findByRole('heading', { level: 1, name: 'Profil' }, LAZY)
    const originalAdapter = api.defaults.adapter
    api.defaults.adapter = async (config) => {
      const error = new Error('Unauthenticated')
      error.config = config
      error.response = {
        status: 401,
        data: { message: 'Non authentifié.' },
        config,
      }
      throw error
    }

    await api.get('/admin/stats').catch(() => {})
    api.defaults.adapter = originalAdapter

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    expect(router.state.location.search).toBe('?redirect=%2Fapp%2Fprofil')
    expect(await screen.findByText('Session expirée')).toBeInTheDocument()
  })
})

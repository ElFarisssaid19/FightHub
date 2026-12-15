import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { login } from '../../features/auth/api'
import { apiError, validationError } from '../../test/apiError'
import { renderRoute } from '../../test/renderWithProviders'
import { COACH } from '../../test/users'

vi.mock('../../features/tournaments/api', async (importOriginal) => ({
  ...(await importOriginal()),
  ...(await import('../../test/emptyTournaments')).emptyTournamentLists(),
}))
vi.mock('../../features/auth/api', async (importOriginal) => ({
  ...(await importOriginal()),
  login: vi.fn(),
}))

const LAZY = { timeout: 5000 }

async function fill(user, { email, password }) {
  if (email) await user.type(screen.getByLabelText(/Adresse e-mail/), email)
  if (password) await user.type(screen.getByLabelText(/Mot de passe/), password)
}

describe('LoginPage', () => {
  it('affiche le formulaire et ses liens', () => {
    renderRoute('/login')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Se connecter' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Se souvenir de moi')).not.toBeChecked()
    expect(
      screen.getByRole('link', { name: 'Mot de passe oublié ?' }),
    ).toHaveAttribute('href', '/forgot-password')
    const card = screen.getByRole('region', { name: 'Se connecter' })
    expect(
      within(card).getByRole('link', { name: 'J’ai un code d’invitation' }),
    ).toHaveAttribute('href', '/register')
  })

  it('vérifie les champs avant d’appeler l’API', async () => {
    const user = userEvent.setup()
    renderRoute('/login')

    await user.click(screen.getByRole('button', { name: 'Se connecter' }))
    expect(
      screen.getByText('Saisissez votre adresse e-mail.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Saisissez votre mot de passe.'),
    ).toBeInTheDocument()

    await fill(user, { email: 'coach@' })
    await user.click(screen.getByRole('button', { name: 'Se connecter' }))
    expect(
      screen.getByText(/Saisissez une adresse e-mail valide/),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/Adresse e-mail/)).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(login).not.toHaveBeenCalled()
  })

  it('connecte le coach et l’envoie vers la page demandée', async () => {
    vi.mocked(login).mockResolvedValue(COACH)
    const user = userEvent.setup()
    const { router } = renderRoute('/login?redirect=%2Fapp%2Fprofil')

    await fill(user, { email: ' coach@fighthub.test ', password: 'password' })
    await user.click(screen.getByLabelText('Se souvenir de moi'))
    await user.click(screen.getByRole('button', { name: 'Se connecter' }))

    expect(vi.mocked(login).mock.calls[0][0]).toEqual({
      email: 'coach@fighthub.test',
      password: 'password',
      remember: true,
    })
    await waitFor(
      () => expect(router.state.location.pathname).toBe('/app/profil'),
      LAZY,
    )
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Profil' }, LAZY),
    ).toBeInTheDocument()
  })

  it('affiche l’erreur du serveur sous le champ', async () => {
    vi.mocked(login).mockRejectedValue(
      validationError({
        email: 'Ces identifiants ne correspondent pas à nos enregistrements.',
      }),
    )
    const user = userEvent.setup()
    renderRoute('/login')

    await fill(user, { email: 'coach@fighthub.test', password: 'mauvais' })
    await user.click(screen.getByRole('button', { name: 'Se connecter' }))

    expect(
      await screen.findByText(
        'Ces identifiants ne correspondent pas à nos enregistrements.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Se connecter' }),
    ).toBeInTheDocument()
  })

  it('signale un serveur injoignable', async () => {
    vi.mocked(login).mockRejectedValue(
      Object.assign(new Error('Network Error'), { isAxiosError: true }),
    )
    const user = userEvent.setup()
    renderRoute('/login')

    await fill(user, { email: 'coach@fighthub.test', password: 'password' })
    await user.click(screen.getByRole('button', { name: 'Se connecter' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le serveur ne répond pas.',
    )
  })

  it('ne double pas le message quand les tentatives sont limitées', async () => {
    vi.mocked(login).mockRejectedValue(
      apiError(429, { message: 'Tentatives de connexion trop nombreuses.' }),
    )
    const user = userEvent.setup()
    renderRoute('/login')

    await fill(user, { email: 'coach@fighthub.test', password: 'password' })
    await user.click(screen.getByRole('button', { name: 'Se connecter' }))

    await waitFor(() => expect(login).toHaveBeenCalled())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

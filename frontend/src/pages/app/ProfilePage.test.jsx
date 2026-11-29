import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { updatePassword, updateProfile } from '../../features/auth/api'
import { ME_QUERY_KEY } from '../../features/auth/useAuth'
import { validationError } from '../../test/apiError'
import { renderRoute } from '../../test/renderWithProviders'
import { COACH, SUPER_ADMIN } from '../../test/users'

vi.mock('../../features/auth/api', async (importOriginal) => ({
  ...(await importOriginal()),
  updateProfile: vi.fn(),
  updatePassword: vi.fn(),
}))

const LAZY = { timeout: 5000 }

async function renderProfile(user = COACH) {
  const result = renderRoute('/app/profil', { user })
  await screen.findByRole('heading', { level: 1, name: 'Profil' }, LAZY)
  return result
}

const profileForm = () =>
  screen.getByRole('form', { name: 'Informations du profil' })
const passwordForm = () =>
  screen.getByRole('form', { name: 'Changer le mot de passe' })

describe('ProfilePage', () => {
  it('montre le rôle et le club sans permettre de les modifier', async () => {
    await renderProfile()

    expect(screen.getByText('Atlas Fight Club, Marrakech')).toBeInTheDocument()
    expect(within(profileForm()).getByLabelText(/Nom complet/)).toHaveValue(
      'Youssef El Amrani',
    )
    expect(within(profileForm()).getByLabelText(/Téléphone/)).toHaveValue(
      '0612345678',
    )
    expect(within(profileForm()).queryByLabelText(/Rôle|Club/)).toBeNull()
  })

  it('enregistre le profil et met à jour l’utilisateur courant', async () => {
    const updated = { ...COACH, name: 'Youssef Amrani' }
    vi.mocked(updateProfile).mockResolvedValue(updated)
    const user = userEvent.setup()
    const { queryClient } = await renderProfile()

    const name = within(profileForm()).getByLabelText(/Nom complet/)
    await user.clear(name)
    await user.type(name, 'Youssef Amrani')
    await user.click(
      within(profileForm()).getByRole('button', {
        name: 'Enregistrer le profil',
      }),
    )

    expect(vi.mocked(updateProfile).mock.calls[0][0]).toEqual({
      name: 'Youssef Amrani',
      email: COACH.email,
      phone: COACH.phone,
    })
    expect(await screen.findByText('Profil enregistré')).toBeInTheDocument()
    expect(queryClient.getQueryData(ME_QUERY_KEY).name).toBe('Youssef Amrani')
  })

  it('affiche une adresse déjà utilisée sous le champ', async () => {
    vi.mocked(updateProfile).mockRejectedValue(
      validationError({
        email: 'Un autre compte utilise déjà cette adresse e-mail.',
      }),
    )
    const user = userEvent.setup()
    await renderProfile()

    const email = within(profileForm()).getByLabelText(/Adresse e-mail/)
    await user.clear(email)
    await user.type(email, 'pris@atlas.ma')
    await user.click(
      within(profileForm()).getByRole('button', {
        name: 'Enregistrer le profil',
      }),
    )

    expect(
      await screen.findByText(
        'Un autre compte utilise déjà cette adresse e-mail.',
      ),
    ).toBeInTheDocument()
  })

  it('laisse le téléphone facultatif pour le super admin', async () => {
    vi.mocked(updateProfile).mockResolvedValue(SUPER_ADMIN)
    const user = userEvent.setup()
    await renderProfile(SUPER_ADMIN)

    expect(screen.queryByText(/Club/, { selector: 'dt' })).toBeNull()
    await user.click(
      within(profileForm()).getByRole('button', {
        name: 'Enregistrer le profil',
      }),
    )

    expect(updateProfile).toHaveBeenCalled()
  })

  it('vérifie puis change le mot de passe', async () => {
    vi.mocked(updatePassword).mockResolvedValue(
      'Votre mot de passe a été modifié.',
    )
    const user = userEvent.setup()
    await renderProfile()
    const form = passwordForm()

    await user.type(
      within(form).getByLabelText(/Mot de passe actuel/),
      'password',
    )
    await user.type(
      within(form).getByLabelText(/^Nouveau mot de passe/),
      'nouveau123',
    )
    await user.type(within(form).getByLabelText(/Confirmer/), 'autre1234')
    await user.click(
      within(form).getByRole('button', { name: 'Changer le mot de passe' }),
    )
    expect(
      within(form).getByText('Les deux mots de passe ne correspondent pas.'),
    ).toBeInTheDocument()
    expect(updatePassword).not.toHaveBeenCalled()

    const confirmation = within(form).getByLabelText(/Confirmer/)
    await user.clear(confirmation)
    await user.type(confirmation, 'nouveau123')
    await user.click(
      within(form).getByRole('button', { name: 'Changer le mot de passe' }),
    )

    expect(vi.mocked(updatePassword).mock.calls[0][0]).toEqual({
      current_password: 'password',
      password: 'nouveau123',
      password_confirmation: 'nouveau123',
    })
    expect(await screen.findByText('Mot de passe modifié')).toBeInTheDocument()
    expect(within(form).getByLabelText(/Mot de passe actuel/)).toHaveValue('')
  })

  it('affiche un mot de passe actuel incorrect', async () => {
    vi.mocked(updatePassword).mockRejectedValue(
      validationError({
        current_password: 'Le mot de passe actuel est incorrect.',
      }),
    )
    const user = userEvent.setup()
    await renderProfile()
    const form = passwordForm()

    await user.type(
      within(form).getByLabelText(/Mot de passe actuel/),
      'mauvais',
    )
    await user.type(
      within(form).getByLabelText(/^Nouveau mot de passe/),
      'nouveau123',
    )
    await user.type(within(form).getByLabelText(/Confirmer/), 'nouveau123')
    await user.click(
      within(form).getByRole('button', { name: 'Changer le mot de passe' }),
    )

    expect(
      await within(form).findByText('Le mot de passe actuel est incorrect.'),
    ).toBeInTheDocument()
  })
})

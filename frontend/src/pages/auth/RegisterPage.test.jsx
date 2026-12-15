import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { checkInviteCode, register } from '../../features/auth/api'
import { formatInviteCode } from '../../features/invite-codes/useInviteCodes'
import { validationError } from '../../test/apiError'
import { renderRoute } from '../../test/renderWithProviders'
import { COACH } from '../../test/users'

vi.mock('../../features/tournaments/api', async (importOriginal) => ({
  ...(await importOriginal()),
  ...(await import('../../test/emptyTournaments')).emptyTournamentLists(),
}))
vi.mock('../../features/auth/api', async (importOriginal) => ({
  ...(await importOriginal()),
  checkInviteCode: vi.fn(),
  register: vi.fn(),
}))

const LAZY = { timeout: 5000 }
const INVALID =
  'Ce code d’invitation n’est pas valide. Vérifiez-le ou demandez un nouveau code à l’organisateur.'
const ATLAS = {
  code: 'FH-7KQ2-M9XT',
  club: { name: 'Atlas Fight Club', city: 'Marrakech' },
}

const codeInput = () =>
  screen.getByRole('textbox', { name: /Code d’invitation/ })

async function fillAccount(user) {
  await user.type(screen.getByLabelText(/Nom complet/), 'Youssef El Amrani')
  await user.type(
    screen.getByLabelText(/Adresse e-mail/),
    'coach@fighthub.test',
  )
  await user.type(screen.getByLabelText(/Téléphone/), '06 12 34 56 78')
  await user.type(screen.getByLabelText(/^Mot de passe/), 'motdepasse1')
  await user.type(screen.getByLabelText(/Confirmer/), 'motdepasse1')
}

describe('formatInviteCode', () => {
  it.each([
    ['fh7kq2m9xt', 'FH-7KQ2-M9XT'],
    ['7KQ2M9XT', 'FH-7KQ2-M9XT'],
    ['fh-7kq2', 'FH-7KQ2'],
    ['FH-7KQ2-', 'FH-7KQ2'],
    [' fh 7kq2 m9xt zz', 'FH-7KQ2-M9XT'],
    ['f', 'F'],
    ['FH-', 'FH'],
    ['', ''],
  ])('%s donne %s', (raw, expected) => {
    expect(formatInviteCode(raw)).toBe(expected)
  })
})

describe('RegisterPage', () => {
  it('met le code en forme pendant la saisie et le vérifie une fois complet', async () => {
    vi.mocked(checkInviteCode).mockResolvedValue(ATLAS)
    const user = userEvent.setup()
    renderRoute('/register')

    const input = codeInput()
    await user.type(input, 'fh7kq2')
    expect(input).toHaveValue('FH-7KQ2')
    expect(checkInviteCode).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Continuer' })).toBeDisabled()

    await user.type(input, 'm9xt')
    expect(input).toHaveValue('FH-7KQ2-M9XT')
    expect(await screen.findByText('Atlas Fight Club')).toBeInTheDocument()
    expect(checkInviteCode).toHaveBeenCalledWith('FH-7KQ2-M9XT')
    expect(screen.getByRole('button', { name: 'Continuer' })).toBeEnabled()
  })

  it('affiche l’erreur générique pour un code refusé', async () => {
    vi.mocked(checkInviteCode).mockRejectedValue(
      validationError({ code: INVALID }),
    )
    const user = userEvent.setup()
    renderRoute('/register')

    await user.type(codeInput(), 'FHZZZZZZZZ')

    expect(await screen.findByText(INVALID)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuer' })).toBeDisabled()
  })

  it('crée le compte en deux étapes avec ?code= et ouvre le tableau de bord', async () => {
    vi.mocked(checkInviteCode).mockResolvedValue(ATLAS)
    vi.mocked(register).mockResolvedValue(COACH)
    const user = userEvent.setup()
    const { router } = renderRoute('/register?code=fh-7kq2-m9xt')

    expect(codeInput()).toHaveValue('FH-7KQ2-M9XT')
    const steps = screen.getByRole('list', { name: 'Étapes de l’inscription' })
    expect(within(steps).getAllByRole('listitem')[0]).toHaveAttribute(
      'aria-current',
      'step',
    )
    const plate = await screen.findByText(/Vous rejoignez/)
    expect(plate).toHaveTextContent(
      'Vous rejoignez Atlas Fight Club · Marrakech',
    )

    await user.click(screen.getByRole('button', { name: 'Continuer' }))
    expect(within(steps).getAllByRole('listitem')[1]).toHaveAttribute(
      'aria-current',
      'step',
    )
    await fillAccount(user)
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }))

    expect(vi.mocked(register).mock.calls[0][0]).toEqual({
      code: 'FH-7KQ2-M9XT',
      name: 'Youssef El Amrani',
      email: 'coach@fighthub.test',
      phone: '06 12 34 56 78',
      password: 'motdepasse1',
      password_confirmation: 'motdepasse1',
    })
    await waitFor(
      () => expect(router.state.location.pathname).toBe('/app'),
      LAZY,
    )
    expect(
      await screen.findByText('Bienvenue, Youssef', {}, LAZY),
    ).toBeInTheDocument()
  })

  it('vérifie le formulaire du compte et affiche les erreurs du serveur', async () => {
    vi.mocked(checkInviteCode).mockResolvedValue(ATLAS)
    vi.mocked(register).mockRejectedValue(
      validationError({
        email: 'Un compte existe déjà avec cette adresse e-mail.',
      }),
    )
    const user = userEvent.setup()
    renderRoute('/register?code=FH-7KQ2-M9XT')

    await screen.findByText(/Vous rejoignez/)
    await user.click(screen.getByRole('button', { name: 'Continuer' }))
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }))
    expect(screen.getByText('Saisissez votre nom complet.')).toBeInTheDocument()
    expect(register).not.toHaveBeenCalled()

    await fillAccount(user)
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }))
    expect(
      await screen.findByText(
        'Un compte existe déjà avec cette adresse e-mail.',
      ),
    ).toBeInTheDocument()
  })

  it('revient à l’étape du code quand le code n’est plus valable', async () => {
    vi.mocked(checkInviteCode).mockResolvedValueOnce(ATLAS)
    vi.mocked(checkInviteCode).mockRejectedValue(
      validationError({ code: INVALID }),
    )
    vi.mocked(register).mockRejectedValue(validationError({ code: INVALID }))
    const user = userEvent.setup()
    renderRoute('/register?code=FH-7KQ2-M9XT')

    await screen.findByText(/Vous rejoignez/)
    await user.click(screen.getByRole('button', { name: 'Continuer' }))
    await fillAccount(user)
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }))

    expect(await screen.findByText(INVALID)).toBeInTheDocument()
    expect(codeInput()).toHaveValue('FH-7KQ2-M9XT')
  })
})

import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  createFighter,
  fetchFighter,
  updateFighter,
  uploadFighterPhoto,
} from '../../../features/fighters/api'
import { fetchClubOptions } from '../../../features/invite-codes/api'
import { validationError } from '../../../test/apiError'
import { fighter } from '../../../test/fixtures'
import { renderRoute } from '../../../test/renderWithProviders'
import { COACH, SUPER_ADMIN } from '../../../test/users'

vi.mock('../../../features/fighters/api', async (importOriginal) => ({
  ...(await importOriginal()),
  createFighter: vi.fn(),
  updateFighter: vi.fn(),
  fetchFighter: vi.fn(),
  uploadFighterPhoto: vi.fn(),
  fetchFighterRegistrations: vi.fn().mockResolvedValue([]),
}))
vi.mock('../../../features/invite-codes/api', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchClubOptions: vi.fn(),
}))
// jsdom has no layout: the cropper reports a full-image square at once.
vi.mock('react-easy-crop', () => ({
  default: function CropperMock({ onCropComplete }) {
    useEffect(() => {
      onCropComplete(
        { x: 0, y: 0, width: 100, height: 100 },
        { x: 0, y: 0, width: 400, height: 400 },
      )
      // eslint-disable-next-line react-hooks/exhaustive-deps -- once, like the real cropper's first measure
    }, [])
    return <div data-testid="cropper" />
  },
}))
// jsdom has no canvas.
vi.mock('../../../lib/cropImage', () => ({
  cropImage: vi.fn(async () => new Blob(['jpeg'], { type: 'image/jpeg' })),
}))

const LAZY = { timeout: 5000 }

/** YYYY-MM-DD, `years` years and 10 days ago (local time). */
function birthDateAged(years) {
  const date = new Date()
  date.setFullYear(date.getFullYear() - years)
  date.setDate(date.getDate() - 10)
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

async function renderForm(url = '/app/fighters/nouveau', user = COACH) {
  vi.mocked(fetchClubOptions).mockResolvedValue([
    { id: 1, name: 'Atlas Fight Club', city: 'Marrakech' },
    { id: 2, name: 'Casa Kick Team', city: 'Casablanca' },
  ])
  const result = renderRoute(url, { user })
  const form = await screen.findByRole('form', {}, LAZY)
  return { ...result, form }
}

async function fillValidFighter(user, form) {
  await user.type(within(form).getByLabelText(/^Prénom/), 'Yassine')
  await user.type(within(form).getByLabelText(/^Nom/), 'El Amrani')
  fireEvent.change(within(form).getByLabelText(/^Date de naissance/), {
    target: { value: birthDateAged(20) },
  })
  await user.click(within(form).getByRole('radio', { name: 'Masculin' }))
  await user.type(within(form).getByLabelText(/^Poids/), '62,5')
  await user.click(within(form).getByRole('radio', { name: 'Intermédiaire' }))
}

describe('FighterFormPage', () => {
  it('affiche l’âge en direct à côté de la date de naissance', async () => {
    const { form } = await renderForm()
    const birthDate = within(form).getByLabelText(/^Date de naissance/)

    fireEvent.change(birthDate, { target: { value: birthDateAged(14) } })
    expect(within(form).getByText('14 ans')).toBeInTheDocument()

    fireEvent.change(birthDate, { target: { value: birthDateAged(5) } })
    expect(within(form).getByText('5 ans')).toBeInTheDocument()
  })

  it('ne montre jamais le champ club au coach et crée la fiche dans son club', async () => {
    vi.mocked(createFighter).mockResolvedValue(fighter())
    const user = userEvent.setup()
    const { form, router } = await renderForm()

    expect(within(form).queryByLabelText(/^Club/)).not.toBeInTheDocument()
    await fillValidFighter(user, form)
    await user.click(
      within(form).getByRole('button', { name: 'Ajouter le fighter' }),
    )

    await waitFor(() => expect(createFighter).toHaveBeenCalledTimes(1))
    const { payload, photo } = vi.mocked(createFighter).mock.calls[0][0]
    expect(payload).toEqual({
      first_name: 'Yassine',
      last_name: 'El Amrani',
      birth_date: birthDateAged(20),
      sex: 'male',
      weight_kg: '62.5',
      height_cm: null,
      level: 'intermediate',
      license_number: null,
      wins: 0,
      losses: 0,
      draws: 0,
      notes: null,
    })
    expect(photo).toBeNull()
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/app/fighters/7'),
    )
  })

  it('vérifie les champs avant l’envoi', async () => {
    const user = userEvent.setup()
    const { form } = await renderForm()

    await user.type(within(form).getByLabelText(/^Prénom/), 'Yass1ne')
    fireEvent.change(within(form).getByLabelText(/^Date de naissance/), {
      target: { value: birthDateAged(61) },
    })
    await user.type(within(form).getByLabelText(/^Poids/), '151')
    await user.type(within(form).getByLabelText(/^Taille/), '90')
    await user.click(
      within(form).getByRole('button', { name: 'Ajouter le fighter' }),
    )

    for (const message of [
      'Le prénom ne peut contenir que des lettres, des espaces, des tirets et des apostrophes.',
      'Saisissez le nom.',
      'L’âge doit être compris entre 6 et 60 ans.',
      'Choisissez le sexe.',
      'Le poids doit être compris entre 20 et 150 kg.',
      'La taille doit être comprise entre 100 et 230 cm.',
      'Choisissez le niveau.',
    ]) {
      expect(within(form).getByText(message)).toBeInTheDocument()
    }
    expect(createFighter).not.toHaveBeenCalled()
  })

  it('affiche l’erreur de doublon du serveur sous le prénom', async () => {
    vi.mocked(createFighter).mockRejectedValue(
      validationError({
        first_name:
          'Ce combattant existe déjà au club Casa Kick Team (Casablanca).',
      }),
    )
    const user = userEvent.setup()
    const { form } = await renderForm()

    await fillValidFighter(user, form)
    await user.click(
      within(form).getByRole('button', { name: 'Ajouter le fighter' }),
    )

    const message = await within(form).findByText(
      'Ce combattant existe déjà au club Casa Kick Team (Casablanca).',
    )
    expect(within(form).getByLabelText(/^Prénom/)).toHaveAccessibleDescription(
      message.textContent,
    )
    expect(within(form).getByRole('alert')).toHaveTextContent(
      'Vérifiez les champs signalés.',
    )
  })

  it('demande le club au super admin et l’envoie', async () => {
    vi.mocked(createFighter).mockResolvedValue(fighter())
    const user = userEvent.setup()
    const { form } = await renderForm('/app/fighters/nouveau', SUPER_ADMIN)

    await fillValidFighter(user, form)
    await user.click(
      within(form).getByRole('button', { name: 'Ajouter le fighter' }),
    )
    expect(
      within(form).getByText('Choisissez le club du combattant.'),
    ).toBeInTheDocument()

    await user.selectOptions(within(form).getByLabelText(/^Club/), '2')
    await user.click(
      within(form).getByRole('button', { name: 'Ajouter le fighter' }),
    )

    await waitFor(() => expect(createFighter).toHaveBeenCalledTimes(1))
    expect(vi.mocked(createFighter).mock.calls[0][0].payload.club_id).toBe(2)
  })

  it('recadre la photo en carré et l’envoie avec la fiche', async () => {
    vi.mocked(createFighter).mockResolvedValue(fighter())
    const user = userEvent.setup()
    const { form } = await renderForm()

    // The accept attribute filters the picker; a dropped file can still be a GIF.
    fireEvent.change(screen.getByTestId('photo-input'), {
      target: { files: [new File(['gif'], 'anim.gif', { type: 'image/gif' })] },
    })
    expect(
      await screen.findByText('Choisissez une image JPG, PNG ou WebP.'),
    ).toBeInTheDocument()

    fireEvent.change(screen.getByTestId('photo-input'), {
      target: {
        files: [new File(['jpg'], 'portrait.jpg', { type: 'image/jpeg' })],
      },
    })
    expect(await screen.findByTestId('cropper')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Valider le cadrage' }))
    expect(
      await screen.findByRole('img', { name: /Photo de/ }),
    ).toBeInTheDocument()

    await fillValidFighter(user, form)
    await user.click(
      within(form).getByRole('button', { name: 'Ajouter le fighter' }),
    )

    await waitFor(() => expect(createFighter).toHaveBeenCalledTimes(1))
    expect(vi.mocked(createFighter).mock.calls[0][0].photo).toBeInstanceOf(Blob)
  })

  it('prévient quand la modification change sa catégorie dans un tournoi', async () => {
    vi.mocked(fetchFighter).mockResolvedValue(fighter())
    vi.mocked(updateFighter).mockResolvedValue({
      fighter: fighter(),
      categoryChanges: [
        {
          registration_id: 41,
          tournament: { id: 1, name: 'Open de Marrakech de Kickboxing 2027' },
          from: { id: 67, name: 'Seniors Masculin -63,5 kg' },
          to: null,
        },
        {
          registration_id: 52,
          tournament: { id: 3, name: 'Gala de Casablanca de Muay-thaï' },
          from: { id: 80, name: 'Seniors Masculin -63,5 kg' },
          to: { id: 81, name: 'Juniors Masculin -63,5 kg' },
        },
      ],
    })
    const user = userEvent.setup()
    const { form } = await renderForm('/app/fighters/7/modifier')

    await user.click(
      within(form).getByRole('button', { name: 'Enregistrer la fiche' }),
    )

    expect(
      await screen.findByText('Catégories modifiées dans ses tournois'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Open de Marrakech de Kickboxing 2027 : Seniors Masculin -63,5 kg → sans catégorie. Gala de Casablanca de Muay-thaï : Seniors Masculin -63,5 kg → Juniors Masculin -63,5 kg.',
      ),
    ).toBeInTheDocument()
  })

  it('ne prévient de rien quand aucune catégorie ne change', async () => {
    vi.mocked(fetchFighter).mockResolvedValue(fighter())
    vi.mocked(updateFighter).mockResolvedValue({
      fighter: fighter(),
      categoryChanges: [],
    })
    const user = userEvent.setup()
    const { form } = await renderForm('/app/fighters/7/modifier')
    await user.click(
      within(form).getByRole('button', { name: 'Enregistrer la fiche' }),
    )
    expect(await screen.findByText('Fiche enregistrée')).toBeInTheDocument()
    expect(screen.queryByText(/Catégorie modifiée/)).not.toBeInTheDocument()
  })

  it('modifie une fiche existante puis envoie la nouvelle photo', async () => {
    vi.mocked(fetchFighter).mockResolvedValue(fighter())
    vi.mocked(updateFighter).mockResolvedValue({
      fighter: fighter({ first_name: 'Yasin' }),
      categoryChanges: [],
    })
    vi.mocked(uploadFighterPhoto).mockResolvedValue(fighter())
    const user = userEvent.setup()
    const { form } = await renderForm('/app/fighters/7/modifier')

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Modifier Yassine El Amrani',
      }),
    ).toBeInTheDocument()
    expect(within(form).getByLabelText(/^Poids/)).toHaveValue('62,5')
    expect(within(form).getByText('Garde à gauche.')).toBeInTheDocument()

    await user.upload(
      screen.getByTestId('photo-input'),
      new File(['png'], 'portrait.png', { type: 'image/png' }),
    )
    await user.click(
      await screen.findByRole('button', { name: 'Valider le cadrage' }),
    )
    await user.click(
      within(form).getByRole('button', { name: 'Enregistrer la fiche' }),
    )

    await waitFor(() => expect(uploadFighterPhoto).toHaveBeenCalledTimes(1))
    expect(updateFighter).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 7,
        payload: expect.objectContaining({ weight_kg: '62.5', wins: 12 }),
      }),
      expect.anything(),
    )
  })
})

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  createClub,
  deleteClub,
  fetchClubs,
  updateClub,
} from '../../../features/clubs/api'
import { apiError, validationError } from '../../../test/apiError'
import { club, page } from '../../../test/fixtures'
import { renderRoute } from '../../../test/renderWithProviders'
import { SUPER_ADMIN } from '../../../test/users'

vi.mock('../../../features/clubs/api', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchClubs: vi.fn(),
  createClub: vi.fn(),
  updateClub: vi.fn(),
  deleteClub: vi.fn(),
}))

const LAZY = { timeout: 5000 }
const CASA = club({
  id: 2,
  name: 'Casa Kick Team',
  city: 'Casablanca',
  counts: { coaches: 0, fighters: 0, usable_invite_codes: 2 },
})

async function renderClubs() {
  vi.mocked(fetchClubs).mockResolvedValue({
    ...page([club(), CASA]),
    cities: ['Casablanca', 'Marrakech'],
  })
  const result = renderRoute('/app/salles', { user: SUPER_ADMIN })
  await screen.findByRole('list', { name: 'Salles' }, LAZY)
  return result
}

describe('ClubsPage', () => {
  it('montre les salles avec leurs chiffres et un lien vers leur page', async () => {
    await renderClubs()

    const atlas = screen.getByRole('article', { name: 'Atlas Fight Club' })
    expect(within(atlas).getByText('Marrakech')).toBeInTheDocument()
    expect(within(atlas).getByText('14')).toBeInTheDocument()
    expect(
      within(atlas).getByRole('link', { name: 'Atlas Fight Club' }),
    ).toHaveAttribute('href', '/app/salles/1')
    expect(screen.getByText('2 salles')).toBeInTheDocument()
  })

  it('cherche et filtre par ville', async () => {
    const user = userEvent.setup()
    await renderClubs()

    await user.selectOptions(
      screen.getByLabelText('Filtrer par ville'),
      'Casablanca',
    )
    await user.type(screen.getByLabelText('Rechercher une salle'), 'kick')

    await waitFor(() =>
      expect(fetchClubs).toHaveBeenLastCalledWith({
        search: 'kick',
        city: 'Casablanca',
        page: 1,
      }),
    )
  })

  it('crée une salle et affiche les erreurs du serveur', async () => {
    vi.mocked(createClub)
      .mockRejectedValueOnce(
        validationError({
          name: 'Un club porte déjà ce nom dans cette ville.',
        }),
      )
      .mockResolvedValueOnce(club({ id: 9, name: 'Riad Boxing', city: 'Safi' }))
    const user = userEvent.setup()
    await renderClubs()

    await user.click(
      screen.getAllByRole('button', { name: 'Nouvelle salle' })[0],
    )
    const dialog = await screen.findByRole('dialog', { name: 'Nouvelle salle' })
    await user.click(
      within(dialog).getByRole('button', { name: 'Créer la salle' }),
    )
    expect(
      within(dialog).getByText('Saisissez le nom du club.'),
    ).toBeInTheDocument()

    await user.type(within(dialog).getByLabelText(/Nom du club/), 'Riad Boxing')
    await user.type(within(dialog).getByLabelText(/Ville/), 'Safi')
    await user.type(
      within(dialog).getByLabelText(/Téléphone/),
      '06 12 34 56 78',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Créer la salle' }),
    )
    expect(
      await within(dialog).findByText(
        'Un club porte déjà ce nom dans cette ville.',
      ),
    ).toBeInTheDocument()

    await user.click(
      within(dialog).getByRole('button', { name: 'Créer la salle' }),
    )
    await waitFor(() =>
      expect(createClub).toHaveBeenLastCalledWith(
        { name: 'Riad Boxing', city: 'Safi', phone: '0612345678' },
        expect.anything(),
      ),
    )
    expect(await screen.findByText('Salle créée')).toBeInTheDocument()
  })

  it('modifie une salle', async () => {
    vi.mocked(updateClub).mockResolvedValue(club({ name: 'Atlas Fight' }))
    const user = userEvent.setup()
    await renderClubs()

    await user.click(
      screen.getByRole('button', { name: 'Modifier Atlas Fight Club' }),
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'Modifier Atlas Fight Club',
    })
    const name = within(dialog).getByLabelText(/Nom du club/)
    await user.clear(name)
    await user.type(name, 'Atlas Fight')
    await user.click(
      within(dialog).getByRole('button', { name: 'Enregistrer' }),
    )

    await waitFor(() =>
      expect(updateClub).toHaveBeenCalledWith(
        {
          id: 1,
          payload: {
            name: 'Atlas Fight',
            city: 'Marrakech',
            phone: '0524000000',
          },
        },
        expect.anything(),
      ),
    )
  })

  it('confirme la suppression et affiche le refus 409', async () => {
    vi.mocked(deleteClub).mockRejectedValue(
      apiError(409, {
        message:
          'Impossible de supprimer ce club : il a encore des coachs ou des combattants (archivés compris).',
      }),
    )
    const user = userEvent.setup()
    await renderClubs()

    await user.click(
      screen.getByRole('button', { name: 'Supprimer Atlas Fight Club' }),
    )
    const dialog = await screen.findByRole('alertdialog', {
      name: 'Supprimer Atlas Fight Club ?',
    })
    await user.click(
      within(dialog).getByRole('button', { name: 'Supprimer la salle' }),
    )

    expect(deleteClub).toHaveBeenCalledWith(1, expect.anything())
    expect(
      await screen.findByText('Suppression impossible'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/il a encore des coachs ou des combattants/),
    ).toBeInTheDocument()
  })
})

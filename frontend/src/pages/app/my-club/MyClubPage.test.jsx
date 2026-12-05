import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  fetchMyClub,
  fetchMyClubStats,
  updateMyClub,
} from '../../../features/clubs/api'
import { validationError } from '../../../test/apiError'
import { club, MY_CLUB_STATS } from '../../../test/fixtures'
import { renderRoute } from '../../../test/renderWithProviders'
import { COACH } from '../../../test/users'

vi.mock('../../../features/clubs/api', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchMyClub: vi.fn(),
  fetchMyClubStats: vi.fn(),
  updateMyClub: vi.fn(),
}))

const LAZY = { timeout: 5000 }

async function renderMyClub(stats = MY_CLUB_STATS) {
  vi.mocked(fetchMyClub).mockResolvedValue(club())
  vi.mocked(fetchMyClubStats).mockResolvedValue(stats)
  renderRoute('/app/ma-salle', { user: COACH })
  await screen.findByRole('heading', { level: 1, name: 'Ma salle' }, LAZY)
}

describe('MyClubPage', () => {
  it('montre le club, ses coachs et les graphiques de l’équipe', async () => {
    await renderMyClub()

    expect(
      (await screen.findAllByText('Atlas Fight Club'))[0],
    ).toBeInTheDocument()
    const coaches = screen.getByRole('region', { name: 'Coachs du club' })
    expect(within(coaches).getAllByText('Amine Tazi')[0]).toBeInTheDocument()
    expect(within(coaches).getByText('Vous')).toBeInTheDocument()
    expect(await screen.findByText('14 actifs, 1 archivé')).toBeInTheDocument()
    for (const title of [
      'Fighters par niveau',
      'Fighters par sexe',
      'Fighters par catégorie d’âge',
    ]) {
      expect(
        screen.getByRole('img', { name: new RegExp(title) }),
      ).toBeInTheDocument()
    }
    expect(
      screen.getByText(
        '14 combattants actifs. Débutant : 6, Intermédiaire : 5, Avancé : 3.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'La catégorie la plus fournie est Cadets (14-15) avec 4 combattants.',
      ),
    ).toBeInTheDocument()
  })

  it('ne laisse modifier que le téléphone et vérifie le numéro', async () => {
    vi.mocked(updateMyClub)
      .mockRejectedValueOnce(
        validationError({ phone: 'Numéro refusé par le serveur.' }),
      )
      .mockResolvedValueOnce(club({ phone: '0661223344' }))
    const user = userEvent.setup()
    await renderMyClub()

    const phone = await screen.findByLabelText('Téléphone du club')
    expect(screen.queryByLabelText(/Nom du club/)).not.toBeInTheDocument()
    expect(phone).toHaveValue('0524000000')

    await user.clear(phone)
    await user.type(phone, '123')
    await user.click(
      screen.getByRole('button', { name: 'Enregistrer le téléphone' }),
    )
    expect(
      screen.getByText(
        'Le numéro de téléphone doit être un numéro marocain valide (exemple : 06 12 34 56 78).',
      ),
    ).toBeInTheDocument()
    expect(updateMyClub).not.toHaveBeenCalled()

    await user.clear(phone)
    await user.type(phone, '06 61 22 33 44')
    await user.click(
      screen.getByRole('button', { name: 'Enregistrer le téléphone' }),
    )
    expect(
      await screen.findByText('Numéro refusé par le serveur.'),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Enregistrer le téléphone' }),
    )
    await waitFor(() =>
      expect(updateMyClub).toHaveBeenLastCalledWith(
        { phone: '0661223344' },
        expect.anything(),
      ),
    )
    expect(await screen.findByText('Téléphone enregistré')).toBeInTheDocument()
  })

  it('invite à ajouter des fighters quand l’équipe est vide', async () => {
    await renderMyClub({ ...MY_CLUB_STATS, active: 0 })

    expect(
      await screen.findByText('Aucun combattant actif'),
    ).toBeInTheDocument()
  })
})

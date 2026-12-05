import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  archiveFighter,
  fetchFighter,
  fetchFighterRegistrations,
  restoreFighter,
} from '../../../features/fighters/api'
import { apiError } from '../../../test/apiError'
import { fighter } from '../../../test/fixtures'
import { renderRoute } from '../../../test/renderWithProviders'
import { COACH } from '../../../test/users'

vi.mock('../../../features/fighters/api', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchFighter: vi.fn(),
  fetchFighterRegistrations: vi.fn(),
  archiveFighter: vi.fn(),
  restoreFighter: vi.fn(),
}))

const LAZY = { timeout: 5000 }
const ARCHIVED = fighter({ archived_at: '2026-11-25T10:00:00+01:00' })

async function renderProfile(data = fighter(), registrations = []) {
  vi.mocked(fetchFighter).mockResolvedValue(data)
  vi.mocked(fetchFighterRegistrations).mockResolvedValue(registrations)
  const result = renderRoute('/app/fighters/7', { user: COACH })
  await screen.findByRole('heading', { level: 1 }, LAZY)
  return result
}

describe('FighterProfilePage', () => {
  it('montre la fiche comme une affiche : nom, club, palmarès et chiffres', async () => {
    await renderProfile()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Yassine El Amrani' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Atlas Fight Club, Marrakech')).toBeInTheDocument()
    const record = screen.getByRole('region', { name: /Palmarès/ })
    expect(within(record).getByText('12')).toBeInTheDocument()
    expect(within(record).getByText('Victoires')).toBeInTheDocument()
    expect(within(record).getByText('Nul')).toBeInTheDocument()
    expect(screen.getByText('20 ans')).toBeInTheDocument()
    expect(screen.getByText('62,5 kg')).toBeInTheDocument()
    expect(screen.getByText('175 cm')).toBeInTheDocument()
    expect(screen.getByText('LIC-001')).toBeInTheDocument()
    expect(screen.getByText('Garde à gauche.')).toBeInTheDocument()
    expect(
      await screen.findByText('Aucun tournoi pour l’instant'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Modifier' })).toHaveAttribute(
      'href',
      '/app/fighters/7/modifier',
    )
  })

  it('liste les tournois du combattant', async () => {
    await renderProfile(fighter(), [
      {
        id: 3,
        status: 'registered',
        status_label: 'Inscrit',
        declared_weight_kg: 62,
        weighed_weight_kg: null,
        weighed_at: null,
        tournament: {
          id: 1,
          name: 'Open de Marrakech',
          city: 'Marrakech',
          starts_on: '2026-12-20',
          ends_on: null,
          status: 'registration_open',
          status_label: 'Inscriptions ouvertes',
        },
        category: { id: 4, name: 'Seniors Masculin -63,5 kg' },
        created_at: '2026-11-25T10:00:00+01:00',
      },
    ])

    expect(await screen.findByText('Open de Marrakech')).toBeInTheDocument()
    expect(screen.getByText('Seniors Masculin -63,5 kg')).toBeInTheDocument()
    expect(screen.getByText('Inscriptions ouvertes')).toBeInTheDocument()
    expect(screen.getByText('Pas encore')).toBeInTheDocument()
  })

  it('archive après confirmation et affiche le refus 409 du serveur', async () => {
    vi.mocked(archiveFighter).mockRejectedValue(
      apiError(409, {
        message:
          'Impossible d’archiver ce combattant : il est inscrit au tournoi « Open de Marrakech », qui n’est pas terminé.',
      }),
    )
    const user = userEvent.setup()
    await renderProfile()

    await user.click(screen.getByRole('button', { name: 'Archiver' }))
    const dialog = await screen.findByRole('alertdialog', {
      name: 'Archiver Yassine El Amrani ?',
    })
    await user.click(within(dialog).getByRole('button', { name: 'Archiver' }))

    expect(archiveFighter).toHaveBeenCalledWith(7, expect.anything())
    expect(await screen.findByText('Archivage impossible')).toBeInTheDocument()
    expect(
      screen.getByText(/il est inscrit au tournoi « Open de Marrakech »/),
    ).toBeInTheDocument()
  })

  it('archive puis propose de restaurer', async () => {
    vi.mocked(archiveFighter).mockResolvedValue(ARCHIVED)
    const user = userEvent.setup()
    await renderProfile()

    await user.click(screen.getByRole('button', { name: 'Archiver' }))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Archiver',
      }),
    )

    expect(
      await screen.findByText('Yassine El Amrani archivé'),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: 'Restaurer' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Archivé')).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Modifier' }),
    ).not.toBeInTheDocument()
  })

  it('restaure une fiche archivée', async () => {
    vi.mocked(restoreFighter).mockResolvedValue(fighter())
    const user = userEvent.setup()
    await renderProfile(ARCHIVED)

    await user.click(screen.getByRole('button', { name: 'Restaurer' }))

    await waitFor(() =>
      expect(restoreFighter).toHaveBeenCalledWith(7, expect.anything()),
    )
    expect(
      await screen.findByRole('link', { name: 'Modifier' }),
    ).toBeInTheDocument()
  })

  it('dit qu’une fiche d’un autre club est introuvable (404)', async () => {
    vi.mocked(fetchFighter).mockRejectedValue(
      apiError(404, { message: 'Non trouvé' }),
    )
    renderRoute('/app/fighters/99', { user: COACH })

    expect(
      await screen.findByText('Combattant introuvable', {}, LAZY),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Cette fiche n’existe pas ou n’est pas dans votre club.',
      ),
    ).toBeInTheDocument()
  })
})

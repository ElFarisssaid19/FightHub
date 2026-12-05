import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { fetchFighters } from '../../../features/fighters/api'
import { fetchClubOptions } from '../../../features/invite-codes/api'
import { fighter, page } from '../../../test/fixtures'
import { renderRoute } from '../../../test/renderWithProviders'
import { COACH, SUPER_ADMIN } from '../../../test/users'

vi.mock('../../../features/fighters/api', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchFighters: vi.fn(),
}))
vi.mock('../../../features/invite-codes/api', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchClubOptions: vi.fn(),
}))

const LAZY = { timeout: 5000 }
const SARA = fighter({
  id: 8,
  first_name: 'Sara',
  last_name: 'Bennani',
  full_name: 'Sara Bennani',
  sex: 'female',
  sex_label: 'Féminin',
  level: 'beginner',
  level_label: 'Débutant',
  license_number: null,
  record: { wins: 0, losses: 0, draws: 0, text: '0-0-0' },
})

async function renderFighters(url = '/app/fighters', user = COACH) {
  vi.mocked(fetchClubOptions).mockResolvedValue([
    { id: 1, name: 'Atlas Fight Club', city: 'Marrakech' },
    { id: 2, name: 'Casa Kick Team', city: 'Casablanca' },
  ])
  const result = renderRoute(url, { user })
  await screen.findByRole('heading', { level: 1 }, LAZY)
  return result
}

const lastCall = () => vi.mocked(fetchFighters).mock.lastCall[0]

describe('FightersPage', () => {
  it('montre les fiches du coach en cartes, liées à leur profil', async () => {
    vi.mocked(fetchFighters).mockResolvedValue(page([fighter(), SARA]))
    await renderFighters()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Mes fighters' }),
    ).toBeInTheDocument()
    const list = await screen.findByRole('list', { name: 'Combattants' })
    const links = within(list).getAllByRole('link')
    expect(links).toHaveLength(2)
    expect(links[0]).toHaveAccessibleName('Voir la fiche de Yassine El Amrani')
    expect(links[0]).toHaveAttribute('href', '/app/fighters/7')
    expect(screen.getByText('2 combattants')).toBeInTheDocument()
    expect(lastCall()).toMatchObject({
      archived: '',
      club_id: '',
      sort: 'name',
      page: 1,
    })
    expect(
      screen.getAllByRole('link', { name: 'Ajouter un fighter' })[0],
    ).toHaveAttribute('href', '/app/fighters/nouveau')
  })

  it('bascule en tableau compact et garde le choix dans l’URL', async () => {
    vi.mocked(fetchFighters).mockResolvedValue(page([fighter()]))
    const user = userEvent.setup()
    const { router } = await renderFighters()
    await screen.findByRole('list', { name: 'Combattants' })

    await user.click(screen.getByRole('radio', { name: 'Tableau' }))

    const table = await screen.findByRole('table', { name: 'Combattants' })
    expect(within(table).getByText('12-3-1')).toBeInTheDocument()
    expect(within(table).getByText('62,5 kg')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?view=tableau')
  })

  it('passe aux archivés avec l’onglet', async () => {
    vi.mocked(fetchFighters).mockResolvedValue(page([fighter()]))
    const user = userEvent.setup()
    await renderFighters()
    await screen.findByRole('list', { name: 'Combattants' })

    vi.mocked(fetchFighters).mockResolvedValue(page([]))
    await user.click(screen.getByRole('tab', { name: 'Archivés' }))

    await waitFor(() => expect(lastCall().archived).toBe('only'))
    expect(
      await screen.findByText('Aucun combattant archivé'),
    ).toBeInTheDocument()
  })

  it('filtre avec la feuille de filtres, la recherche et le tri', async () => {
    vi.mocked(fetchFighters).mockResolvedValue(page([SARA]))
    const user = userEvent.setup()
    await renderFighters()
    await screen.findByRole('list', { name: 'Combattants' })

    await user.click(screen.getByRole('button', { name: 'Filtres' }))
    const dialog = await screen.findByRole('dialog', {
      name: 'Filtrer les combattants',
    })
    expect(within(dialog).queryByLabelText('Club')).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('radio', { name: 'Féminin' }))
    await user.click(within(dialog).getByRole('radio', { name: 'Débutant' }))
    await user.type(within(dialog).getByLabelText('Âge minimum'), '18')
    await user.type(within(dialog).getByLabelText('Âge maximum'), '12')
    await user.click(
      within(dialog).getByRole('button', { name: 'Afficher les résultats' }),
    )
    expect(
      within(dialog).getByText(
        'L’âge maximum doit être supérieur à l’âge minimum.',
      ),
    ).toBeInTheDocument()

    await user.clear(within(dialog).getByLabelText('Âge maximum'))
    await user.type(within(dialog).getByLabelText('Âge maximum'), '25')
    await user.type(within(dialog).getByLabelText('Poids minimum (kg)'), '50,5')
    await user.click(
      within(dialog).getByRole('button', { name: 'Afficher les résultats' }),
    )

    await waitFor(() =>
      expect(lastCall()).toMatchObject({
        sex: 'female',
        level: 'beginner',
        age_min: '18',
        age_max: '25',
        weight_min: '50,5',
      }),
    )
    const chips = screen.getByRole('list', { name: 'Filtres actifs' })
    expect(within(chips).getByText('18 à 25 ans')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Filtres, 5 actifs' }),
    ).toBeInTheDocument()

    await user.click(
      within(chips).getByRole('button', { name: 'Retirer le filtre Féminin' }),
    )
    await waitFor(() => expect(lastCall().sex).toBe(''))

    await user.type(screen.getByLabelText('Rechercher un combattant'), 'sara')
    await waitFor(() => expect(lastCall().search).toBe('sara'))

    await user.selectOptions(screen.getByLabelText('Trier par'), 'weight')
    await waitFor(() => expect(lastCall().sort).toBe('weight'))
  })

  it('propose le filtre club au super admin et lit le club de l’URL', async () => {
    vi.mocked(fetchFighters).mockResolvedValue(page([fighter()]))
    const user = userEvent.setup()
    await renderFighters('/app/fighters?club_id=2', SUPER_ADMIN)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Fighters' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(lastCall().club_id).toBe('2'))
    expect(
      await screen.findByRole('button', {
        name: 'Retirer le filtre Casa Kick Team',
      }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Filtres/ }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByLabelText('Club')).toHaveValue('2')
  })

  it('invite à créer une première fiche quand la liste est vide', async () => {
    vi.mocked(fetchFighters).mockResolvedValue(page([]))
    await renderFighters()

    expect(
      await screen.findByText('Aucun combattant enregistré'),
    ).toBeInTheDocument()
  })

  it('distingue une recherche sans résultat', async () => {
    vi.mocked(fetchFighters).mockResolvedValue(page([]))
    await renderFighters('/app/fighters?search=zzz')

    expect(
      await screen.findByText('Aucun combattant ne correspond'),
    ).toBeInTheDocument()
  })
})

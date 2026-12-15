import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { setupMockApi } from '../../../test/mockApi'
import { renderRoute } from '../../../test/renderWithProviders'
import { COACH } from '../../../test/users'

const mock = setupMockApi()
const LAZY = { timeout: 5000 }
// Long user flows (typing, debounced previews): more room when files run in parallel.
const LONG_FLOW = 15_000

async function openTournament(id) {
  mock.user = COACH
  const user = userEvent.setup()
  renderRoute(`/app/tournois/${id}`, { user: COACH })
  await screen.findByRole('heading', { level: 1 }, LAZY)
  return user
}

describe('CoachTournamentPage', () => {
  it(
    'registers fighters with a live preview, then shows the result per fighter',
    async () => {
      const user = await openTournament(1)
      await user.click(
        screen.getAllByRole('button', { name: 'Inscrire des fighters' })[0],
      )

      const picker = await screen.findByRole('list', {
        name: 'Combattants à inscrire',
      })
      // Only the coach's club: the Casa Kick Team fighter is not offered.
      expect(
        within(picker).queryByLabelText('Rayan Kabbaj'),
      ).not.toBeInTheDocument()
      await user.click(within(picker).getByLabelText('Yassine El Amrani'))
      await user.click(within(picker).getByLabelText('Adam Benali'))
      await user.click(within(picker).getByLabelText('Salma Haddaoui'))

      const selection = screen.getByRole('list', {
        name: 'Combattants sélectionnés',
      })
      expect(
        within(selection).getByLabelText(
          'Poids déclaré de Yassine El Amrani (kg)',
        ),
      ).toHaveValue('62,5')

      // The preview comes from the API, debounced, one line per fighter.
      expect(
        await within(selection).findByText('Seniors Masculin -63,5 kg'),
      ).toBeInTheDocument()
      expect(
        within(selection).getByText(
          /^Aucune catégorie ne correspond à Adam Benali : Masculin, \d+ ans le \d{2}\/\d{2}\/\d{4}, 31,4 kg\.$/,
        ),
      ).toBeInTheDocument()
      expect(
        within(selection).getByText('Seniors Féminin -56 kg'),
      ).toBeInTheDocument()

      const salma = within(selection).getByLabelText(
        'Poids déclaré de Salma Haddaoui (kg)',
      )
      await user.clear(salma)
      await user.type(salma, '70,5')
      expect(
        await within(selection).findByText('Seniors Féminin +70 kg'),
      ).toBeInTheDocument()

      await user.click(
        screen.getByRole('button', { name: 'Inscrire 3 combattants' }),
      )

      const result = await screen.findByRole('region', {
        name: 'Résultat de l’inscription',
      })
      expect(
        within(result).getByText(
          'Inscrit en Seniors Masculin -63,5 kg, 62,5 kg déclarés.',
        ),
      ).toBeInTheDocument()
      expect(
        within(result).getByText(
          'Inscrit en Seniors Féminin +70 kg, 70,5 kg déclarés.',
        ),
      ).toBeInTheDocument()
      expect(
        within(result).getByText(
          /^Aucune catégorie ne correspond à Adam Benali/,
        ),
      ).toBeInTheDocument()
      expect(screen.getByText('2 combattants inscrits')).toBeInTheDocument()

      // The refused fighter stays selected for a correction; the others joined the list.
      expect(
        within(
          screen.getByRole('list', { name: 'Combattants sélectionnés' }),
        ).getAllByRole('listitem'),
      ).toHaveLength(1)
      const mine = await screen.findByRole('list', { name: 'Mes inscriptions' })
      await waitFor(() =>
        expect(within(mine).getByText('Yassine El Amrani')).toBeInTheDocument(),
      )
      const post = mock.requests.find(
        (r) =>
          r.method === 'POST' && r.url.endsWith('/tournaments/1/registrations'),
      )
      expect(post.body.registrations).toEqual([
        { fighter_id: 7, declared_weight_kg: '62.5' },
        { fighter_id: 31, declared_weight_kg: '31.4' },
        { fighter_id: 8, declared_weight_kg: '70.5' },
      ])
    },
    LONG_FLOW,
  )

  it('edits a declared weight; the category follows', async () => {
    const user = await openTournament(1)
    const mine = screen.getByRole('list', { name: 'Mes inscriptions' })
    const anouar = within(mine).getByText('Anouar Sbai').closest('li')
    await user.click(
      within(anouar).getByRole('button', { name: 'Modifier le poids' }),
    )
    const input = screen.getByLabelText(/^Poids déclaré \(kg\)/)
    await user.clear(input)
    await user.type(input, '66')
    await user.click(
      screen.getByRole('button', { name: 'Enregistrer le poids' }),
    )
    expect(
      await screen.findByText('Anouar Sbai : Seniors Masculin -67 kg.'),
    ).toBeInTheDocument()
  })

  it('explains a closed tournament and withdraws as a forfeit', async () => {
    const user = await openTournament(3)
    expect(
      screen.getByText('Les inscriptions à ce tournoi sont fermées.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Inscrire des fighters' }),
    ).not.toBeInTheDocument()
    const mine = screen.getByRole('list', { name: 'Mes inscriptions' })
    const row = within(mine).getByText('Salma Idrissi').closest('li')
    await user.click(
      within(row).getByRole('button', { name: 'Déclarer forfait' }),
    )
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Déclarer forfait',
      }),
    )
    expect(await screen.findByText('Forfait enregistré')).toBeInTheDocument()
    expect(await within(row).findByText('Forfait')).toBeInTheDocument()
  })

  it('shows the categories with every club’s counts and the coach’s own', async () => {
    await openTournament(1)
    const section = screen.getByRole('region', { name: 'Catégories' })
    const mine = within(section).getAllByText(/dont \d+ à vous/)
    expect(mine.length).toBeGreaterThan(0)
    // Groups holding the coach's fighters start open.
    expect(mine[0].closest('details')).toHaveAttribute('open')
  })
})

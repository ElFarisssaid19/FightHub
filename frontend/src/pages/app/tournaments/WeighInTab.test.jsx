import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { setupMockApi } from '../../../test/mockApi'
import { renderRoute } from '../../../test/renderWithProviders'
import { SUPER_ADMIN } from '../../../test/users'

const mock = setupMockApi()
const LAZY = { timeout: 5000 }

async function openWeighIn(query = '') {
  mock.user = SUPER_ADMIN
  const user = userEvent.setup()
  renderRoute(`/app/tournois/4?onglet=pesee${query}`, { user: SUPER_ADMIN })
  await screen.findByRole('list', { name: 'Combattants à la pesée' }, LAZY)
  return user
}

const field = (name) => screen.getByLabelText(`Poids pesé de ${name} (kg)`)
const row = (name) => field(name).closest('li')

describe('WeighInTab', () => {
  it('shows the progress for the tournament and per category', async () => {
    await openWeighIn()
    const progress = screen.getByRole('region', { name: /traités/ })
    expect(progress).toHaveTextContent('9/17')
    // Once for the tournament, once for Seniors Masculin -63,5 kg.
    expect(within(progress).getAllByText('2 décisions à prendre')).toHaveLength(
      2,
    )
    for (const [label, value] of [
      ['Pesés', '7'],
      ['Restants', '8'],
      ['Maintenus', '1'],
      ['Forfaits', '1'],
      ['Disqualifiés', '1'],
    ]) {
      expect(
        within(progress).getByText(label).previousSibling,
      ).toHaveTextContent(value)
    }
    expect(within(progress).getByText(/Par catégorie/)).toBeInTheDocument()
  })

  it('Enter saves the weight and moves to the next fighter', async () => {
    const user = await openWeighIn()
    // "À peser" by default, sorted by name.
    expect(screen.getAllByLabelText(/^Poids pesé de/)).toHaveLength(8)

    await user.type(field('Sara Bennani'), '59{Enter}')

    expect(
      await within(row('Sara Bennani')).findByText(
        '59 kg : dans les limites de Seniors Féminin -60 kg (jusqu’à 60,5 kg avec la tolérance de 0,5 kg).',
      ),
    ).toBeInTheDocument()
    await waitFor(() => expect(field('Nour Lahlou')).toHaveFocus())
    // The weighed row stays in place for the person at the scale.
    expect(within(row('Sara Bennani')).getByText('Pesé')).toBeInTheDocument()
  })

  it('above the maximum: move or disqualify, no "Garder"', async () => {
    const user = await openWeighIn()
    await user.type(field('Youssef Bakkali'), '55{Enter}')

    const decision = await screen.findByRole('group', {
      name: 'Décision pour Youssef Bakkali',
    })
    const buttons = within(decision)
      .getAllByRole('button')
      .map((b) => b.textContent)
    expect(buttons[0]).toMatch(/^Déplacer en Seniors Masculin -57 kg/)
    expect(buttons[1]).toMatch(/^Disqualifier/)
    expect(
      within(decision).queryByRole('button', { name: /Garder/ }),
    ).not.toBeInTheDocument()
    await waitFor(() =>
      expect(within(decision).getAllByRole('button')[0]).toHaveFocus(),
    )

    await user.click(
      within(decision).getByRole('button', {
        name: /Déplacer en Seniors Masculin -57 kg/,
      }),
    )
    expect(
      await screen.findByText('Déplacé en Seniors Masculin -57 kg'),
    ).toBeInTheDocument()
    expect(
      within(row('Youssef Bakkali')).getByText('Seniors Masculin -57 kg'),
    ).toBeInTheDocument()
    expect(
      within(row('Youssef Bakkali')).getByText('Dans les limites'),
    ).toBeInTheDocument()
  })

  it('below the minimum: "Garder" is offered (fight up)', async () => {
    const user = await openWeighIn()
    await user.type(field('Ilyas Benjelloun'), '56{Enter}')

    const decision = await screen.findByRole('group', {
      name: 'Décision pour Ilyas Benjelloun',
    })
    expect(
      within(decision)
        .getAllByRole('button')
        .map((b) => b.textContent.split('.')[0]),
    ).toEqual([
      'Garder dans sa catégorieCombat au-dessus de son poids, en Juniors Masculin -60 kg',
      'Déplacer en Juniors Masculin -57 kgCatégorie proposée : Masculin · 16-17 ans · -57 kg',
      'DisqualifierNe combattra pas dans ce tournoi',
      'Annuler la pesée',
    ])
    await user.click(
      within(decision).getByRole('button', {
        name: /Garder dans sa catégorie/,
      }),
    )
    expect(
      await screen.findByText('Gardé dans sa catégorie'),
    ).toBeInTheDocument()
    expect(
      within(row('Ilyas Benjelloun')).getByText('Maintenu, combat au-dessus'),
    ).toBeInTheDocument()
  })

  it('declares an absent fighter after confirmation', async () => {
    const user = await openWeighIn()
    await user.click(
      within(row('Omar Tazi')).getByRole('button', { name: 'Absent' }),
    )
    const dialog = screen.getByRole('alertdialog', {
      name: 'Omar Tazi absent à la pesée ?',
    })
    await user.click(
      within(dialog).getByRole('button', { name: 'Déclarer absent' }),
    )
    expect(
      await screen.findByText('Absent à la pesée : forfait'),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        mock.db.registrations.find(
          (r) => r.tournament_id === 4 && r.fighter.last_name === 'Tazi',
        ).status,
      ).toBe('withdrawn'),
    )
  })

  it('shows pending decisions on load, without weighing again, and undoes one', async () => {
    const user = await openWeighIn('&vue=decisions')

    // Decision 13: the list's registrations carry their decisions.
    const below = screen.getByRole('group', {
      name: 'Décision pour Mehdi Alaoui',
    })
    expect(
      within(below)
        .getAllByRole('button')
        .map((b) => b.textContent.split('.')[0]),
    ).toEqual([
      'Garder dans sa catégorieCombat au-dessus de son poids, en Seniors Masculin -63,5 kg',
      'Déplacer en Seniors Masculin -60 kgCatégorie proposée : Masculin · 18-40 ans · -60 kg',
      'DisqualifierNe combattra pas dans ce tournoi',
      'Annuler la pesée',
    ])
    expect(
      within(row('Mehdi Alaoui')).getByText(
        /sous la limite de sa catégorie, une décision est à prendre/,
      ),
    ).toBeInTheDocument()
    const decision = screen.getByRole('group', {
      name: 'Décision pour Reda Squalli',
    })
    expect(
      within(decision).getByRole('button', {
        name: /Déplacer en Seniors Masculin -67 kg/,
      }),
    ).toBeInTheDocument()
    expect(mock.requests.some((r) => r.url.endsWith('/weigh'))).toBe(false)
    // On load, no panel takes the focus.
    expect(below).not.toContainElement(document.activeElement)
    expect(decision).not.toContainElement(document.activeElement)

    await user.click(
      within(decision).getByRole('button', { name: 'Annuler la pesée' }),
    )
    expect(await screen.findByText('Pesée annulée')).toBeInTheDocument()
    expect(within(row('Reda Squalli')).getByText('Inscrit')).toBeInTheDocument()
    expect(field('Reda Squalli')).toHaveValue('')
  })

  it('checks the weight before sending it', async () => {
    const user = await openWeighIn()
    await user.type(field('Omar Tazi'), '7{Enter}')
    expect(
      await within(row('Omar Tazi')).findByText(
        'Le poids doit être compris entre 20 et 150 kg.',
      ),
    ).toBeInTheDocument()
    expect(mock.requests.some((r) => r.url.endsWith('/weigh'))).toBe(false)
  })
})

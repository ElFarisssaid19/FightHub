import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { setupMockApi } from '../../../test/mockApi'
import { renderRoute } from '../../../test/renderWithProviders'
import { SUPER_ADMIN } from '../../../test/users'

const mock = setupMockApi()
const LAZY = { timeout: 5000 }
// Long user flows (typing, debounced previews): more room when files run in parallel.
const LONG_FLOW = 15_000

function open(url) {
  mock.user = SUPER_ADMIN
  return { user: userEvent.setup(), ...renderRoute(url, { user: SUPER_ADMIN }) }
}

describe('Aperçu', () => {
  it('shows the stepper and one button per transition, disabled with the API reason', async () => {
    open('/app/tournois/2')
    const steps = await screen.findByRole(
      'list',
      { name: 'Étapes du tournoi' },
      LAZY,
    )
    expect(within(steps).getAllByRole('listitem')).toHaveLength(7)
    expect(within(steps).getByText('Brouillon').closest('li')).toHaveAttribute(
      'aria-current',
      'step',
    )
    expect(
      within(steps).getByText('Tirage effectué').closest('li'),
    ).toHaveTextContent('Bientôt (Phase 5)')
    expect(within(steps).getByText('Terminé').closest('li')).toHaveTextContent(
      'Bientôt (Phase 6)',
    )

    const button = screen.getByRole('button', {
      name: 'Ouvrir les inscriptions',
    })
    expect(button).toBeDisabled()
    expect(
      screen.getByText(
        'Ajoutez au moins une catégorie avant d’ouvrir les inscriptions.',
      ),
    ).toBeInTheDocument()
  })

  it('asks for confirmation, then changes the status', async () => {
    const { user } = open('/app/tournois/3')
    await user.click(
      await screen.findByRole('button', { name: 'Commencer la pesée' }, LAZY),
    )

    const dialog = screen.getByRole('alertdialog', {
      name: 'Commencer la pesée ?',
    })
    expect(
      within(dialog).getByText(/les catégories seront verrouillées/),
    ).toBeInTheDocument()
    await user.click(
      within(dialog).getByRole('button', { name: 'Commencer la pesée' }),
    )

    expect(await screen.findByText('Statut : Pesée')).toBeInTheDocument()
    expect(
      await screen.findByRole('tab', { name: 'Pesée' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Revenir aux inscriptions clôturées',
      }),
    ).toBeEnabled()
    expect(mock.db.tournaments.find((t) => t.id === 3).status).toBe('weigh_in')
  })

  it('shows the 409 message when the state changed in the meantime', async () => {
    const { user } = open('/app/tournois/1')
    await user.click(
      await screen.findByRole(
        'button',
        { name: 'Clôturer les inscriptions' },
        LAZY,
      ),
    )
    mock.db.tournaments.find((t) => t.id === 1).status = 'registration_closed'
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Clôturer les inscriptions',
      }),
    )
    expect(
      await screen.findByText(
        'Le tournoi est déjà au statut « Inscriptions clôturées ».',
      ),
    ).toBeInTheDocument()
  })
})

describe('Catégories', () => {
  it(
    'generates from the presets and reports what was created',
    async () => {
      const { user } = open('/app/tournois/2?onglet=categories')
      expect(
        await screen.findByText('Aucune catégorie', {}, LAZY),
      ).toBeInTheDocument()
      await user.click(
        screen.getAllByRole('button', {
          name: 'Générer depuis les modèles',
        })[0],
      )

      const dialog = await screen.findByRole('dialog', {
        name: 'Générer depuis les modèles',
      })
      await user.click(
        await within(dialog).findByLabelText('Cadets, 14 à 15 ans'),
      )
      await user.click(within(dialog).getByLabelText('Juniors, 16 à 17 ans'))
      await user.click(within(dialog).getByLabelText('Féminin'))
      await user.click(within(dialog).getByRole('button', { name: 'Générer' }))

      expect(
        await within(dialog).findByText(/20 catégories créées/),
      ).toBeInTheDocument()
      await user.click(within(dialog).getByRole('button', { name: 'Terminer' }))

      expect(
        await screen.findByRole('heading', { name: /Cadets Masculin/ }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('heading', { name: /Juniors Masculin/ }),
      ).toBeInTheDocument()
      expect(screen.getByText(/20 catégories, dont/)).toHaveTextContent(
        '20 avec 0 ou 1 combattant',
      )
    },
    LONG_FLOW,
  )

  it(
    'shows an overlap on top of the form',
    async () => {
      const { user } = open('/app/tournois/1?onglet=categories')
      await user.click(
        await screen.findByRole(
          'button',
          { name: 'Ajouter une catégorie' },
          LAZY,
        ),
      )
      const form = await screen.findByRole('form', {
        name: 'Nouvelle catégorie',
      })
      await user.type(within(form).getByLabelText(/^Nom/), 'Seniors M 58-63')
      await user.type(within(form).getByLabelText(/^Âge minimum/), '18')
      await user.type(within(form).getByLabelText(/^Âge maximum/), '40')
      await user.type(within(form).getByLabelText(/^Plus de/), '58')
      await user.type(within(form).getByLabelText(/^Jusqu’à/), '63,5')
      await user.click(
        within(form).getByRole('button', { name: 'Ajouter la catégorie' }),
      )

      expect(await within(form).findByRole('alert')).toHaveTextContent(
        'Cette catégorie chevauche « Seniors Masculin -60 kg » (Masculin · 18-40 ans · -60 kg).',
      )
    },
    LONG_FLOW,
  )

  it(
    'opens the re-assignment report when a category takes registrations',
    async () => {
      const { user } = open('/app/tournois/1?onglet=categories')
      await user.click(
        await screen.findByRole(
          'button',
          { name: 'Ajouter une catégorie' },
          LAZY,
        ),
      )
      const form = await screen.findByRole('form', {
        name: 'Nouvelle catégorie',
      })
      await user.type(within(form).getByLabelText(/^Nom/), 'Poussins Masculin')
      await user.type(within(form).getByLabelText(/^Âge minimum/), '8')
      await user.type(within(form).getByLabelText(/^Âge maximum/), '9')
      await user.click(
        within(form).getByRole('button', { name: 'Ajouter la catégorie' }),
      )

      const report = await screen.findByRole('dialog', {
        name: 'Réaffectation des inscriptions',
      })
      expect(
        within(report).getAllByText('1 combattant a changé de catégorie.')[0],
      ).toBeInTheDocument()
      const change = within(report).getByRole('list', { name: 'Changements' })
      expect(change).toHaveTextContent('Ilyes Mouline')
      expect(change).toHaveTextContent('Sans catégorie')
      expect(change).toHaveTextContent('Poussins Masculin')
    },
    LONG_FLOW,
  )

  it('shows the delete 409 as the API sends it', async () => {
    const { user } = open('/app/tournois/3?onglet=categories')
    await user.click(
      await screen.findByRole(
        'button',
        { name: 'Supprimer Seniors Masculin -63,5 kg' },
        LAZY,
      ),
    )
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Supprimer',
      }),
    )
    expect(
      await screen.findByText(
        'Impossible de supprimer cette catégorie : 2 combattants actifs y sont inscrits.',
      ),
    ).toBeInTheDocument()
  })

  it('locks categories during the weigh-in but keeps the order editable', async () => {
    const { user } = open('/app/tournois/4?onglet=categories')
    expect(
      await screen.findByText(
        /les catégories ne se créent, ne se modifient/,
        {},
        LAZY,
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Ajouter une catégorie' }),
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Réordonner' }))
    await user.click(
      screen.getByRole('button', { name: 'Descendre Juniors Masculin -51 kg' }),
    )
    await user.click(
      screen.getByRole('button', { name: 'Enregistrer l’ordre' }),
    )
    expect(await screen.findByText('Ordre enregistré')).toBeInTheDocument()
    const order = mock.requests.find((r) => r.url.endsWith('/categories/order'))
    expect(order.body.ids).toHaveLength(
      mock.db.categories.filter((c) => c.tournament_id === 4).length,
    )
  })
})

describe('Inscriptions', () => {
  it('filters kept fighters from the URL and shows the weight checks', async () => {
    open('/app/tournois/4?onglet=inscriptions&status=kept')
    const table = await screen.findByRole(
      'table',
      { name: 'Inscriptions' },
      LAZY,
    )
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toHaveTextContent('Soufiane Kettani')
    expect(rows[0]).toHaveTextContent('Sous la limite basse')
    expect(rows[0]).toHaveTextContent('Maintenu, combat au-dessus')
    expect(screen.getByLabelText('Statut')).toHaveValue('kept')
  })

  it('reinstates a disqualified fighter and tells what changed', async () => {
    const { user } = open(
      '/app/tournois/4?onglet=inscriptions&status=disqualified',
    )
    const table = await screen.findByRole(
      'table',
      { name: 'Inscriptions' },
      LAZY,
    )
    await user.click(
      within(table).getByRole('button', { name: 'Actions pour Hamza Ouali' }),
    )
    await user.click(
      await screen.findByRole('menuitem', { name: 'Réintégrer' }),
    )
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Réintégrer',
      }),
    )

    expect(
      await screen.findByText('Inscription réintégrée'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        /Hamza Ouali : Disqualifié → Pesé\. Catégorie : Seniors Masculin -67 kg → Seniors Masculin -75 kg\./,
      ),
    ).toBeInTheDocument()
  })

  it('lists "Sans catégorie" and offers the right removal label from can', async () => {
    const { user } = open(
      '/app/tournois/1?onglet=inscriptions&category_id=none',
    )
    const table = await screen.findByRole(
      'table',
      { name: 'Inscriptions' },
      LAZY,
    )
    const row = within(table).getAllByRole('row')[1]
    expect(row).toHaveTextContent('Ilyes Mouline')
    expect(within(row).getByText('Sans catégorie')).toBeInTheDocument()
    await user.click(
      within(row).getByRole('button', { name: 'Actions pour Ilyes Mouline' }),
    )
    expect(
      await screen.findByRole('menuitem', { name: 'Supprimer l’inscription' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: 'Réintégrer' }),
    ).not.toBeInTheDocument()
  })

  it('counts on the Aperçu link to the registrations without category', async () => {
    open('/app/tournois/1')
    const link = await screen.findByRole(
      'link',
      { name: /Sans catégorie/ },
      LAZY,
    )
    expect(link).toHaveAttribute(
      'href',
      '/app/tournois/1?onglet=inscriptions&category_id=none',
    )
    await waitFor(() => expect(link).toHaveTextContent('1'))
  })
})

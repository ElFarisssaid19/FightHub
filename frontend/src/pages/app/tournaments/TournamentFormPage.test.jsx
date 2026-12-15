import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { setupMockApi } from '../../../test/mockApi'
import { renderRoute } from '../../../test/renderWithProviders'
import { COACH, SUPER_ADMIN } from '../../../test/users'

const mock = setupMockApi()
const LAZY = { timeout: 5000 }
// Long user flows (typing, debounced previews): more room when files run in parallel.
const LONG_FLOW = 15_000

const LOCKED = [
  /^Discipline/,
  /^Tolérance de pesée/,
  /^Date de début/,
  /^Date de fin/,
  /^Date limite d’inscription/,
]

describe('TournamentFormPage', () => {
  it('locks dates, discipline, deadline and tolerance once the weigh-in started (from can)', async () => {
    mock.user = SUPER_ADMIN
    const user = userEvent.setup()
    const { router } = renderRoute('/app/tournois/4/modifier', {
      user: SUPER_ADMIN,
    })

    const form = await screen.findByRole(
      'form',
      { name: 'Modifier le tournoi' },
      LAZY,
    )
    for (const label of LOCKED) {
      expect(within(form).getByLabelText(label)).toBeDisabled()
    }
    expect(
      within(form).getByText(
        /La pesée a commencé : les dates, la discipline, la date limite et la tolérance sont verrouillées/,
      ),
    ).toBeInTheDocument()
    const name = within(form).getByLabelText(/^Nom du tournoi/)
    expect(name).toBeEnabled()

    await user.clear(name)
    await user.type(name, 'Championnat de Rabat')
    await user.click(
      within(form).getByRole('button', { name: 'Enregistrer le tournoi' }),
    )

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/app/tournois/4'),
    )
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Championnat de Rabat',
      }),
    ).toBeInTheDocument()
    const put = mock.requests.find((r) => r.method === 'PUT')
    // The locked values are sent back unchanged (full replacement).
    expect(put.body).toMatchObject({
      name: 'Championnat de Rabat',
      weigh_in_tolerance_kg: '0,5',
      discipline: 'kickboxing',
    })
  })

  it('leaves everything editable on a draft', async () => {
    mock.user = SUPER_ADMIN
    renderRoute('/app/tournois/2/modifier', { user: SUPER_ADMIN })
    const form = await screen.findByRole(
      'form',
      { name: 'Modifier le tournoi' },
      LAZY,
    )
    for (const label of LOCKED) {
      expect(within(form).getByLabelText(label)).toBeEnabled()
    }
    expect(
      within(form).queryByText(/sont verrouillées/),
    ).not.toBeInTheDocument()
  })

  it(
    'creates a draft and opens its categories, showing the API 422 otherwise',
    async () => {
      mock.user = SUPER_ADMIN
      const user = userEvent.setup()
      const { router } = renderRoute('/app/tournois/nouveau', {
        user: SUPER_ADMIN,
      })
      const form = await screen.findByRole(
        'form',
        { name: 'Nouveau tournoi' },
        LAZY,
      )

      await user.type(
        within(form).getByLabelText(/^Nom du tournoi/),
        'Coupe de Tanger',
      )
      await user.type(within(form).getByLabelText(/^Ville/), 'Tanger')
      await user.selectOptions(within(form).getByLabelText(/^Discipline/), 'k1')
      fireEvent.change(within(form).getByLabelText(/^Date de début/), {
        target: { value: '2001-01-01' },
      })
      await user.click(
        within(form).getByRole('button', { name: 'Créer le tournoi' }),
      )

      expect(
        await within(form).findByText(
          'La date de début doit être aujourd’hui ou plus tard.',
        ),
      ).toBeInTheDocument()

      fireEvent.change(within(form).getByLabelText(/^Date de début/), {
        target: { value: '2099-06-01' },
      })
      await user.click(
        within(form).getByRole('button', { name: 'Créer le tournoi' }),
      )

      await waitFor(() =>
        expect(router.state.location.search).toBe('?onglet=categories'),
      )
      expect(router.state.location.pathname).toMatch(/^\/app\/tournois\/\d+$/)
      expect(
        await screen.findByText('Tournoi créé en brouillon'),
      ).toBeInTheDocument()
    },
    LONG_FLOW,
  )

  it('is reserved to the super admin', async () => {
    mock.user = COACH
    const { router } = renderRoute('/app/tournois/nouveau', { user: COACH })
    await waitFor(
      () => expect(router.state.location.pathname).toBe('/app'),
      LAZY,
    )
  })
})

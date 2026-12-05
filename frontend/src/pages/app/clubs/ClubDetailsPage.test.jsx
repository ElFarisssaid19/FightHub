import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  deactivateCoach,
  fetchClub,
  reactivateCoach,
} from '../../../features/clubs/api'
import {
  fetchClubOptions,
  fetchInviteCodes,
} from '../../../features/invite-codes/api'
import { club, page } from '../../../test/fixtures'
import { renderRoute } from '../../../test/renderWithProviders'
import { SUPER_ADMIN } from '../../../test/users'

vi.mock('../../../features/clubs/api', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchClub: vi.fn(),
  deactivateCoach: vi.fn(),
  reactivateCoach: vi.fn(),
}))
vi.mock('../../../features/invite-codes/api', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchInviteCodes: vi.fn(),
  fetchClubOptions: vi.fn(),
}))

const LAZY = { timeout: 5000 }
const CODE = {
  id: 4,
  code: 'FH-7KQ2-M9XT',
  status: 'usable',
  status_label: 'Disponible',
  registration_url: 'http://localhost:5180/register?code=FH-7KQ2-M9XT',
  club: { id: 1, name: 'Atlas Fight Club', city: 'Marrakech' },
  creator: { id: 1, name: 'Leïla Bennani' },
  used_by: null,
  used_at: null,
  expires_at: null,
  revoked_at: null,
  created_at: '2026-11-29T10:00:00+01:00',
}

async function renderDetails(data = club()) {
  vi.mocked(fetchClub).mockResolvedValue(data)
  vi.mocked(fetchInviteCodes).mockResolvedValue(page([CODE]))
  vi.mocked(fetchClubOptions).mockResolvedValue([
    { id: 1, name: 'Atlas Fight Club', city: 'Marrakech' },
    { id: 2, name: 'Casa Kick Team', city: 'Casablanca' },
  ])
  const result = renderRoute('/app/salles/1', { user: SUPER_ADMIN })
  await screen.findByRole(
    'heading',
    { level: 1, name: 'Atlas Fight Club' },
    LAZY,
  )
  return result
}

describe('ClubDetailsPage', () => {
  it('montre le club, ses chiffres, ses coachs, ses fighters et ses codes', async () => {
    await renderDetails()

    expect(screen.getByText('0524000000')).toBeInTheDocument()
    const coaches = screen.getByRole('table', { name: 'Coachs du club' })
    expect(within(coaches).getAllByText('Amine Tazi')[0]).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Voir ses fighters' }),
    ).toHaveAttribute('href', '/app/fighters?club_id=1')
    expect(await screen.findByText('FH-7KQ2-M9XT')).toBeInTheDocument()
    expect(fetchInviteCodes).toHaveBeenCalledWith({ club_id: 1, page: 1 })
  })

  it('demande confirmation avant de désactiver un coach', async () => {
    vi.mocked(deactivateCoach).mockResolvedValue({})
    const user = userEvent.setup()
    await renderDetails()

    const coaches = screen.getByRole('table', { name: 'Coachs du club' })
    const row = within(coaches).getAllByText('Amine Tazi')[0].closest('tr')
    await user.click(within(row).getByRole('button', { name: 'Désactiver' }))

    const dialog = await screen.findByRole('alertdialog', {
      name: 'Désactiver Amine Tazi ?',
    })
    expect(dialog).toHaveTextContent('Il est déconnecté tout de suite')
    await user.click(within(dialog).getByRole('button', { name: 'Annuler' }))
    expect(deactivateCoach).not.toHaveBeenCalled()

    await user.click(within(row).getByRole('button', { name: 'Désactiver' }))
    await user.click(
      within(
        await screen.findByRole('alertdialog', {
          name: 'Désactiver Amine Tazi ?',
        }),
      ).getByRole('button', { name: 'Désactiver' }),
    )

    await waitFor(() =>
      expect(deactivateCoach).toHaveBeenCalledWith(3, expect.anything()),
    )
    expect(
      await screen.findByText('Amine Tazi est désactivé'),
    ).toBeInTheDocument()
  })

  it('réactive un coach désactivé', async () => {
    vi.mocked(reactivateCoach).mockResolvedValue({})
    const data = club()
    data.coaches[1] = {
      ...data.coaches[1],
      deactivated_at: '2026-11-28T15:00:00+01:00',
    }
    const user = userEvent.setup()
    await renderDetails(data)

    expect(screen.getAllByText('Désactivé')[0]).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Réactiver' })[0])
    await user.click(
      within(
        await screen.findByRole('alertdialog', {
          name: 'Réactiver Amine Tazi ?',
        }),
      ).getByRole('button', { name: 'Réactiver' }),
    )

    await waitFor(() =>
      expect(reactivateCoach).toHaveBeenCalledWith(3, expect.anything()),
    )
  })

  it('ouvre la génération de codes avec ce club déjà choisi', async () => {
    const user = userEvent.setup()
    await renderDetails()

    await user.click(
      screen.getAllByRole('button', { name: 'Générer un code' })[0],
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'Générer des codes',
    })
    await waitFor(() =>
      expect(within(dialog).getByRole('combobox')).toHaveValue('1'),
    )
  })
})

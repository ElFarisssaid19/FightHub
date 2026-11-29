import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  fetchClubOptions,
  fetchInviteCodes,
  generateInviteCodes,
  revokeInviteCode,
} from '../../../features/invite-codes/api'
import { apiError, validationError } from '../../../test/apiError'
import { renderRoute } from '../../../test/renderWithProviders'
import { SUPER_ADMIN } from '../../../test/users'
import { whatsappMessage } from './shareLinks'

vi.mock('../../../features/invite-codes/api', () => ({
  fetchInviteCodes: vi.fn(),
  fetchClubOptions: vi.fn(),
  generateInviteCodes: vi.fn(),
  revokeInviteCode: vi.fn(),
}))

const LAZY = { timeout: 5000 }
const ATLAS = { id: 1, name: 'Atlas Fight Club', city: 'Marrakech' }

function inviteCode(overrides = {}) {
  return {
    id: 1,
    code: 'FH-7KQ2-M9XT',
    status: 'usable',
    status_label: 'Disponible',
    registration_url: 'http://localhost:5180/register?code=FH-7KQ2-M9XT',
    club: ATLAS,
    creator: { id: 1, name: 'Leïla Bennani' },
    used_by: null,
    used_at: null,
    expires_at: '2026-12-29T23:59:59+01:00',
    revoked_at: null,
    created_at: '2026-11-29T10:00:00+01:00',
    ...overrides,
  }
}

const USED = inviteCode({
  id: 2,
  code: 'FH-ABCD-EFGH',
  status: 'used',
  status_label: 'Utilisé',
  registration_url: null,
  used_by: { id: 5, name: 'Hamza Ouali', email: 'hamza@atlas.ma' },
  used_at: '2026-11-20T09:00:00+01:00',
})

function page(data) {
  return { data, meta: { current_page: 1, last_page: 1, total: data.length } }
}

async function renderCodes(url = '/app/codes') {
  vi.mocked(fetchClubOptions).mockResolvedValue([ATLAS])
  const result = renderRoute(url, { user: SUPER_ADMIN })
  await screen.findByRole(
    'heading',
    { level: 1, name: 'Codes d’invitation' },
    LAZY,
  )
  return result
}

describe('InviteCodesPage', () => {
  it('liste les codes avec leur statut en tampon', async () => {
    vi.mocked(fetchInviteCodes).mockResolvedValue(page([inviteCode(), USED]))
    await renderCodes()

    const table = await screen.findByRole('table', {
      name: 'Codes d’invitation',
    })
    const rows = within(table).getAllByRole('row')
    expect(rows).toHaveLength(3)
    expect(within(rows[1]).getByText('FH-7KQ2-M9XT')).toBeInTheDocument()
    expect(within(rows[1]).getByText('Disponible')).toBeInTheDocument()
    expect(
      within(rows[1]).getByRole('button', { name: 'Révoquer FH-7KQ2-M9XT' }),
    ).toBeInTheDocument()
    expect(within(rows[2]).getByText('Utilisé')).toBeInTheDocument()
    expect(within(rows[2]).getByText('Hamza Ouali')).toBeInTheDocument()
    expect(within(rows[2]).queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText('2 codes')).toBeInTheDocument()
  })

  it('filtre par onglet de statut, recherche et club', async () => {
    vi.mocked(fetchInviteCodes).mockResolvedValue(page([inviteCode()]))
    const user = userEvent.setup()
    await renderCodes()
    await screen.findByRole('table')
    expect(fetchInviteCodes).toHaveBeenLastCalledWith({
      status: 'all',
      search: '',
      club_id: '',
      page: 1,
    })

    const tabs = screen.getByRole('tablist', { name: 'Statut des codes' })
    expect(
      within(tabs)
        .getAllByRole('tab')
        .map((tab) => tab.textContent),
    ).toEqual(['Tous', 'Disponibles', 'Utilisés', 'Expirés', 'Révoqués'])
    vi.mocked(fetchInviteCodes).mockResolvedValue(page([]))
    await user.click(within(tabs).getByRole('tab', { name: 'Révoqués' }))
    await waitFor(() =>
      expect(fetchInviteCodes).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'revoked' }),
      ),
    )
    expect(
      await screen.findByText('Aucun code ne correspond'),
    ).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Filtrer par club'), '1')
    await user.type(screen.getByLabelText(/Rechercher/), 'atlas')
    await waitFor(() =>
      expect(fetchInviteCodes).toHaveBeenLastCalledWith({
        status: 'revoked',
        search: 'atlas',
        club_id: '1',
        page: 1,
      }),
    )
  })

  it('invite à générer un premier code quand la liste est vide', async () => {
    vi.mocked(fetchInviteCodes).mockResolvedValue(page([]))
    await renderCodes()

    expect(await screen.findByText('Aucun code généré')).toBeInTheDocument()
  })

  it('génère des codes pour un nouveau club et propose de les partager', async () => {
    vi.mocked(fetchInviteCodes).mockResolvedValue(page([]))
    const generated = [
      inviteCode({
        id: 10,
        code: 'FH-NEW1-AAAA',
        club: { id: 9, name: 'Riad Boxing', city: 'Safi' },
        registration_url: 'http://localhost:5180/register?code=FH-NEW1-AAAA',
        expires_at: null,
      }),
      inviteCode({
        id: 11,
        code: 'FH-NEW2-BBBB',
        club: { id: 9, name: 'Riad Boxing', city: 'Safi' },
        registration_url: 'http://localhost:5180/register?code=FH-NEW2-BBBB',
        expires_at: null,
      }),
    ]
    vi.mocked(generateInviteCodes).mockResolvedValue(generated)
    const user = userEvent.setup()
    await renderCodes('/app/codes?nouveau=1')

    const dialog = await screen.findByRole('dialog', {
      name: 'Générer des codes',
    })
    await user.click(within(dialog).getByRole('button', { name: 'Générer' }))
    expect(
      within(dialog).getByText('Choisissez le club du coach.'),
    ).toBeInTheDocument()
    expect(generateInviteCodes).not.toHaveBeenCalled()

    await user.click(
      within(dialog).getByRole('radio', { name: 'Nouveau club' }),
    )
    await user.type(within(dialog).getByLabelText(/Nom du club/), 'Riad Boxing')
    await user.type(within(dialog).getByLabelText(/Ville/), 'Safi')
    const quantity = within(dialog).getByLabelText(/Nombre de codes/)
    await user.clear(quantity)
    await user.type(quantity, '2')
    await user.click(within(dialog).getByRole('radio', { name: 'Aucune' }))
    await user.click(within(dialog).getByRole('button', { name: 'Générer' }))

    expect(vi.mocked(generateInviteCodes).mock.calls[0][0]).toEqual({
      new_club: { name: 'Riad Boxing', city: 'Safi' },
      quantity: 2,
      expires_at: null,
    })
    const results = await screen.findByRole('dialog', { name: 'Codes générés' })
    const list = within(results).getByRole('list', { name: 'Codes générés' })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText('FH-NEW1-AAAA')).toBeInTheDocument()
    expect(
      within(items[0]).getByRole('button', { name: 'Copier le code' }),
    ).toBeInTheDocument()
    expect(
      within(items[0]).getByRole('button', {
        name: 'Copier le lien d’inscription',
      }),
    ).toBeInTheDocument()
    const whatsapp = within(items[0]).getByRole('link', {
      name: 'Envoyer sur WhatsApp',
    })
    expect(whatsapp).toHaveAttribute(
      'href',
      `https://wa.me/?text=${encodeURIComponent(whatsappMessage(generated[0]))}`,
    )
    expect(whatsappMessage(generated[0])).toContain(
      'http://localhost:5180/register?code=FH-NEW1-AAAA',
    )
  })

  it('copie le lien d’inscription d’un code', async () => {
    vi.mocked(fetchInviteCodes).mockResolvedValue(page([inviteCode()]))
    const user = userEvent.setup()
    await renderCodes()
    const writeText = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue()

    const table = await screen.findByRole('table')
    await user.click(
      within(table).getByRole('button', {
        name: 'Copier le lien d’inscription de FH-7KQ2-M9XT',
      }),
    )

    expect(writeText).toHaveBeenCalledWith(
      'http://localhost:5180/register?code=FH-7KQ2-M9XT',
    )
    expect(
      await screen.findByText('Lien d’inscription copié'),
    ).toBeInTheDocument()
  })

  it('affiche les erreurs de validation du serveur dans la modale', async () => {
    vi.mocked(fetchInviteCodes).mockResolvedValue(page([]))
    vi.mocked(generateInviteCodes).mockRejectedValue(
      validationError({
        'new_club.name':
          'Ce club existe déjà dans cette ville : choisissez-le dans la liste.',
      }),
    )
    const user = userEvent.setup()
    await renderCodes('/app/codes?nouveau=1')

    const dialog = await screen.findByRole('dialog', {
      name: 'Générer des codes',
    })
    await user.click(
      within(dialog).getByRole('radio', { name: 'Nouveau club' }),
    )
    await user.type(
      within(dialog).getByLabelText(/Nom du club/),
      'Atlas Fight Club',
    )
    await user.type(within(dialog).getByLabelText(/Ville/), 'Marrakech')
    await user.click(within(dialog).getByRole('button', { name: 'Générer' }))

    expect(
      await within(dialog).findByText(
        'Ce club existe déjà dans cette ville : choisissez-le dans la liste.',
      ),
    ).toBeInTheDocument()
  })

  it('révoque un code après confirmation', async () => {
    vi.mocked(fetchInviteCodes).mockResolvedValue(page([inviteCode()]))
    vi.mocked(revokeInviteCode).mockResolvedValue(
      inviteCode({ status: 'revoked', status_label: 'Révoqué' }),
    )
    const user = userEvent.setup()
    await renderCodes()

    const table = await screen.findByRole('table')
    await user.click(
      within(table).getByRole('button', { name: 'Révoquer FH-7KQ2-M9XT' }),
    )

    const confirm = screen.getByRole('alertdialog', {
      name: 'Révoquer le code FH-7KQ2-M9XT ?',
    })
    expect(
      within(confirm).getByRole('button', { name: 'Annuler' }),
    ).toHaveFocus()
    await user.click(within(confirm).getByRole('button', { name: 'Annuler' }))
    expect(revokeInviteCode).not.toHaveBeenCalled()

    await user.click(
      within(table).getByRole('button', { name: 'Révoquer FH-7KQ2-M9XT' }),
    )
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Révoquer le code',
      }),
    )

    expect(vi.mocked(revokeInviteCode).mock.calls[0][0]).toBe(1)
    expect(
      await screen.findByText('Code FH-7KQ2-M9XT révoqué'),
    ).toBeInTheDocument()
  })

  it('signale un refus de révocation', async () => {
    vi.mocked(fetchInviteCodes).mockResolvedValue(page([inviteCode()]))
    vi.mocked(revokeInviteCode).mockRejectedValue(
      apiError(409, {
        message: 'Seul un code encore disponible peut être révoqué.',
      }),
    )
    const user = userEvent.setup()
    await renderCodes()

    const table = await screen.findByRole('table')
    await user.click(
      within(table).getByRole('button', { name: 'Révoquer FH-7KQ2-M9XT' }),
    )
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Révoquer le code',
      }),
    )

    expect(
      await screen.findByText(
        'Seul un code encore disponible peut être révoqué.',
      ),
    ).toBeInTheDocument()
  })
})

import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { fetchHealth } from '../features/health/api'
import { renderRoute } from '../test/renderWithProviders'

vi.mock('../features/health/api', () => ({ fetchHealth: vi.fn() }))

describe('HomePage', () => {
  it('affiche le titre en français', async () => {
    vi.mocked(fetchHealth).mockResolvedValue({
      status: 'ok',
      app: 'FightHub',
      time: '2026-11-28T12:00:00+01:00',
      database: 'ok',
    })

    renderRoute('/')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Bienvenue sur FightHub' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Opérationnelle')).toBeInTheDocument()
  })

  it("affiche l'API et la base de données comme opérationnelles", async () => {
    vi.mocked(fetchHealth).mockResolvedValue({
      status: 'ok',
      app: 'FightHub',
      time: '2026-11-28T12:00:00+01:00',
      database: 'ok',
    })

    renderRoute('/')

    expect(screen.getAllByText('Vérification…')).toHaveLength(2)
    expect(await screen.findByText('Opérationnelle')).toBeInTheDocument()
    expect(screen.getByText('Connectée')).toBeInTheDocument()
    expect(screen.getByText(/Dernière vérification/)).toBeInTheDocument()
  })

  it('signale une base de données indisponible', async () => {
    vi.mocked(fetchHealth).mockResolvedValue({
      status: 'degraded',
      app: 'FightHub',
      time: '2026-11-28T12:00:00+01:00',
      database: 'error',
    })

    renderRoute('/')

    expect(await screen.findByText('Indisponible')).toBeInTheDocument()
    expect(screen.getByText('Opérationnelle')).toBeInTheDocument()
  })

  it('signale une API injoignable', async () => {
    vi.mocked(fetchHealth).mockRejectedValue(new Error('Network Error'))

    renderRoute('/')

    expect(await screen.findByText('Injoignable')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Impossible de joindre l’API',
    )
  })
})

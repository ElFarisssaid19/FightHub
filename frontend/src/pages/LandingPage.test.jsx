import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { fetchHealth } from '../features/health/api'
import { renderRoute } from '../test/renderWithProviders'

vi.mock('../features/health/api', () => ({ fetchHealth: vi.fn() }))

const healthy = {
  status: 'ok',
  app: 'FightHub',
  time: '2026-11-28T12:00:00+01:00',
  database: 'ok',
}

describe('LandingPage', () => {
  it('présente FightHub en français avec ses appels à l’action', async () => {
    vi.mocked(fetchHealth).mockResolvedValue(healthy)
    renderRoute('/')

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Vos tournois de combat, de la pesée au podium.',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('link', { name: /J’ai un code d’invitation/ })[0],
    ).toHaveAttribute('href', '/register')
    expect(
      screen.getAllByRole('link', { name: /Se connecter/ })[0],
    ).toHaveAttribute('href', '/login')
    expect(
      screen.getByRole('heading', { name: 'Le jour du combat' }),
    ).toBeInTheDocument()
    for (const step of [
      'Inscriptions',
      'Pesée',
      'Tirage au sort',
      'Combats',
      'Résultats',
    ]) {
      expect(
        screen.getByText(step, { selector: 'li span span' }),
      ).toBeInTheDocument()
    }
    await screen.findByText('API et base de données opérationnelles')
  })

  it('utilise de vrais composants comme visuels', async () => {
    vi.mocked(fetchHealth).mockResolvedValue(healthy)
    renderRoute('/')

    expect(
      screen.getByRole('article', { name: 'Salma Idrissi' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('article', { name: 'Combat 13, Demi-finale' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('list', { name: 'Demi-finale 1' }),
    ).toBeInTheDocument()
    await screen.findByText('API et base de données opérationnelles')
  })

  it('signale une base de données indisponible', async () => {
    vi.mocked(fetchHealth).mockResolvedValue({
      ...healthy,
      status: 'degraded',
      database: 'error',
    })
    renderRoute('/')

    expect(
      await screen.findByText('Base de données indisponible'),
    ).toBeInTheDocument()
  })

  it('signale une API injoignable', async () => {
    vi.mocked(fetchHealth).mockRejectedValue(new Error('Network Error'))
    renderRoute('/')

    expect(await screen.findByText('API injoignable')).toBeInTheDocument()
  })

  it('affiche une page 404 en français', async () => {
    vi.mocked(fetchHealth).mockResolvedValue(healthy)
    renderRoute('/page-qui-n-existe-pas')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Page introuvable' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Retour à l’accueil' }),
    ).toHaveAttribute('href', '/')
    await screen.findByText('API et base de données opérationnelles')
  })
})

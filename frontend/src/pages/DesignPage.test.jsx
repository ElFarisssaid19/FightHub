import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { fetchHealth } from '../features/health/api'
import { renderRoute } from '../test/renderWithProviders'

vi.mock('../features/health/api', () => ({ fetchHealth: vi.fn() }))

describe('Styleguide (développement)', () => {
  it('affiche les matières et tous les composants sans erreur', async () => {
    vi.mocked(fetchHealth).mockResolvedValue({
      status: 'ok',
      app: 'FightHub',
      time: '2026-11-28T12:00:00+01:00',
      database: 'ok',
    })
    renderRoute('/design')

    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: 'Styleguide' },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument()
    for (const name of [
      'Matières : liquide et dépoli clair',
      'Marque',
      'Couleurs',
      'Graphiques',
      'Composants métier',
    ]) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument()
    }
    expect(
      screen.getByRole('img', { name: 'Lentille de démonstration' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('article', { name: 'Combat 21, Finale' }),
    ).toBeInTheDocument()
  })
})

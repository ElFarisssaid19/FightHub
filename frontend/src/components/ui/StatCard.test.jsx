import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { setReducedMotion } from '../../test/matchMedia'
import { renderWithProviders } from '../../test/renderWithProviders'
import { StatCard } from './StatCard'

// Motion reads the preference once per test file: the whole file runs with
// reduced motion.
beforeEach(() => {
  setReducedMotion(true)
})

describe('StatCard (mouvement réduit)', () => {
  it('affiche directement la valeur finale, sans compteur', () => {
    renderWithProviders(
      <StatCard
        label="Combattants inscrits"
        value={214}
        delta={{ value: 38, label: 'cette semaine' }}
      />,
    )

    expect(
      screen.getByRole('heading', { name: 'Combattants inscrits' }),
    ).toBeInTheDocument()
    const visible = screen
      .getAllByText('214')
      .find((el) => el.getAttribute('aria-hidden') === 'true')
    expect(visible).toBeInTheDocument()
    expect(screen.getByText('+38')).toBeInTheDocument()
    expect(
      screen.getByText('cette semaine', { exact: false }),
    ).toBeInTheDocument()
  })

  it('formate les décimales à la française', () => {
    renderWithProviders(
      <StatCard label="Poids moyen" value={61.7} decimals={1} unit="kg" />,
    )

    const visible = screen
      .getAllByText('61,7')
      .find((el) => el.getAttribute('aria-hidden') === 'true')
    expect(visible).toBeInTheDocument()
    expect(screen.getByText('kg')).toBeInTheDocument()
  })
})

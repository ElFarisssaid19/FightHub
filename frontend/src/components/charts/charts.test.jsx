import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/renderWithProviders'
import { AreaChart } from './AreaChart'
import { Donut } from './Donut'

describe('AreaChart', () => {
  it('expose un titre et un résumé texte accessibles', () => {
    renderWithProviders(
      <AreaChart
        title="Inscriptions par semaine"
        seriesLabel="Inscriptions"
        labels={['S1', 'S2', 'S3']}
        values={[8, 14, 22]}
        summary="44 inscriptions en trois semaines, de 8 à 22."
      />,
    )

    const chart = screen.getByRole('img', {
      name: 'Inscriptions par semaine 44 inscriptions en trois semaines, de 8 à 22.',
    })
    expect(chart).toBeInTheDocument()
    expect(screen.getByRole('figure')).toContainElement(chart)
  })

  it('montre la valeur d’un point au clavier', () => {
    renderWithProviders(
      <AreaChart
        title="Inscriptions par semaine"
        seriesLabel="Inscriptions"
        labels={['S1', 'S2', 'S3']}
        values={[8, 14, 22]}
        summary="Résumé"
      />,
    )

    const chart = screen.getByRole('img', { name: /Inscriptions par semaine/ })
    fireEvent.keyDown(chart, { key: 'ArrowLeft' })

    const tooltip = screen.getByRole('status')
    expect(tooltip).toHaveTextContent('S2')
    expect(tooltip).toHaveTextContent('14')
  })
})

describe('Donut', () => {
  it('liste chaque segment avec sa valeur et sa part', () => {
    renderWithProviders(
      <Donut
        title="Combattants par discipline"
        segments={[
          { id: 'kb', label: 'Kickboxing', value: 30 },
          { id: 'k1', label: 'K-1', value: 10 },
        ]}
        summary="30 en kickboxing et 10 en K-1."
      />,
    )

    expect(
      screen.getByRole('img', {
        name: 'Combattants par discipline 30 en kickboxing et 10 en K-1.',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Kickboxing')).toBeInTheDocument()
    expect(screen.getByText('75 %')).toBeInTheDocument()
    expect(screen.getByText('25 %')).toBeInTheDocument()
  })
})

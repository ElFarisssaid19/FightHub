import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/renderWithProviders'
import { BoutCard } from './BoutCard'
import { CategoryChip } from './CategoryChip'
import { FighterCard } from './FighterCard'

const red = {
  name: 'Hamza Ouazzani',
  club: 'Souss Combat Agadir',
  weight: 58.9,
}
const blue = {
  name: 'Mehdi Alaoui',
  club: 'Fès Fighting Academy',
  weight: 59.6,
}

describe('FighterCard', () => {
  it('affiche le nom, le club, l’âge, le poids, le niveau et le palmarès', () => {
    renderWithProviders(
      <FighterCard
        name="Karim Benali"
        club="Casa Kick Team"
        age={17}
        weight={59.8}
        level="advanced"
        record={{ wins: 14, losses: 3, draws: 0 }}
        corner="blue"
      />,
    )

    const card = screen.getByRole('article', { name: 'Karim Benali' })
    expect(
      within(card).getByRole('heading', { name: 'Karim Benali' }),
    ).toBeInTheDocument()
    expect(within(card).getByText('Casa Kick Team')).toBeInTheDocument()
    expect(within(card).getByText('17 ans')).toBeInTheDocument()
    expect(within(card).getByText('59,8 kg')).toBeInTheDocument()
    expect(within(card).getByText('Avancé')).toBeInTheDocument()
    expect(within(card).getByText('Coin bleu')).toBeInTheDocument()

    const record = within(card).getByLabelText('Palmarès')
    expect(record).toHaveTextContent(/14.*3.*0/)
    expect(within(card).getByTitle('victoires')).toHaveTextContent('V')
  })
})

describe('BoutCard', () => {
  it('met en avant le vainqueur et la méthode', () => {
    renderWithProviders(
      <BoutCard
        number={13}
        round="Demi-finale"
        red={red}
        blue={blue}
        status="completed"
        winner="blue"
        method="ko"
      />,
    )

    const card = screen.getByRole('article', { name: 'Combat 13, Demi-finale' })
    expect(within(card).getByText('KO')).toBeInTheDocument()
    expect(within(card).getByText('Mehdi Alaoui')).toHaveClass('text-gold')
    expect(within(card).getByText('Hamza Ouazzani')).not.toHaveClass(
      'text-gold',
    )
    expect(card).toHaveTextContent(
      'Vainqueur : Mehdi Alaoui (coin bleu), par KO.',
    )
  })

  it('affiche un combat à disputer', () => {
    renderWithProviders(<BoutCard number={12} red={red} blue={blue} />)

    const card = screen.getByRole('article', { name: 'Combat 12' })
    expect(within(card).getByText('À disputer')).toBeInTheDocument()
    expect(within(card).getByText('Coin rouge')).toBeInTheDocument()
    expect(within(card).getByText('Coin bleu')).toBeInTheDocument()
  })

  it('gère un exempt (pas d’adversaire)', () => {
    renderWithProviders(<BoutCard number={14} red={red} status="bye" />)

    const card = screen.getByRole('article', { name: 'Combat 14' })
    expect(within(card).getByText('Exempt')).toBeInTheDocument()
    expect(within(card).getByText('Pas d’adversaire')).toBeInTheDocument()
    expect(card).toHaveTextContent(
      'Hamza Ouazzani est exempt et passe au tour suivant.',
    )
  })
})

describe('CategoryChip', () => {
  it('affiche « Cadets · M · -60 kg » et une version lisible', () => {
    renderWithProviders(
      <CategoryChip ageGroup="Cadets" sex="male" limit={60} />,
    )

    expect(screen.getByText('Cadets · M · -60 kg')).toBeInTheDocument()
    expect(
      screen.getByText('Cadets, masculin, moins de 60 kg'),
    ).toBeInTheDocument()
  })
})

import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Table } from './Table'

const rows = [
  { id: 1, name: 'Yassine Amrani', club: 'Atlas Fight Club', weight: 59.4 },
  { id: 2, name: 'Karim Benali', club: 'Casa Kick Team', weight: 59.8 },
]

const columns = [
  { key: 'name', header: 'Combattant', primary: true },
  { key: 'club', header: 'Club' },
  {
    key: 'weight',
    header: 'Poids',
    numeric: true,
    cell: (r) => `${r.weight} kg`,
  },
]

describe('Table', () => {
  it('rend un vrai tableau avec légende, en-têtes et en-têtes de ligne', () => {
    render(
      <Table caption="Combattants du club" rows={rows} columns={columns} />,
    )

    const table = screen.getByRole('table', { name: 'Combattants du club' })
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).toEqual(['Combattant', 'Club', 'Poids'])
    expect(
      within(table).getByRole('rowheader', { name: 'Karim Benali' }),
    ).toBeInTheDocument()
    expect(within(table).getByRole('cell', { name: '59.8 kg' })).toHaveClass(
      'tabular-nums',
    )
  })

  it('rend des cartes empilées pour mobile', () => {
    render(
      <Table caption="Combattants du club" rows={rows} columns={columns} />,
    )

    const list = screen.getByRole('list', { name: 'Combattants du club' })
    const cards = within(list).getAllByRole('listitem')
    expect(cards).toHaveLength(2)
    expect(within(cards[0]).getByText('Yassine Amrani')).toBeInTheDocument()
    expect(within(cards[0]).getByText('Club').tagName).toBe('DT')
    expect(within(cards[0]).getByText('59.4 kg').tagName).toBe('DD')
  })

  it('affiche l’état vide fourni quand il n’y a aucune ligne', () => {
    render(
      <Table
        caption="Combattants du club"
        rows={[]}
        columns={columns}
        empty={<p>Aucun combattant</p>}
      />,
    )

    expect(screen.getByText('Aucun combattant')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})

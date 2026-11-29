import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/renderWithProviders'
import { GlassBar } from '../layout/GlassBar'
import { Button } from '../ui/Button'
import { DropdownMenu } from '../ui/DropdownMenu'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Switch } from '../ui/Switch'
import { LiquidGlass } from './LiquidGlass'

function Segments() {
  const [value, setValue] = useState('rouge')
  return (
    <SegmentedControl
      label="Coin"
      value={value}
      onChange={setValue}
      options={[
        { value: 'rouge', label: 'Coin rouge' },
        { value: 'bleu', label: 'Coin bleu' },
      ]}
    />
  )
}

function Toggle() {
  const [on, setOn] = useState(false)
  return <Switch checked={on} onChange={setOn} label="Pesée ouverte" />
}

describe('LiquidGlass', () => {
  it('rend l’élément demandé avec la matière liquide et transmet les événements', async () => {
    const onClick = vi.fn()
    renderWithProviders(
      <LiquidGlass as="button" type="button" pressable onClick={onClick}>
        Capsule
      </LiquidGlass>,
    )

    const button = screen.getByRole('button', { name: 'Capsule' })
    expect(button).toHaveClass('glass-liquid')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('teinte en rouge projecteur le bouton principal, pas le secondaire', () => {
    renderWithProviders(
      <>
        <Button>Nouveau tournoi</Button>
        <Button variant="secondary">Modifier</Button>
      </>,
    )

    expect(screen.getByRole('button', { name: 'Nouveau tournoi' })).toHaveClass(
      'glass-liquid',
      'glass-signal',
    )
    const secondary = screen.getByRole('button', { name: 'Modifier' })
    expect(secondary).toHaveClass('glass-liquid')
    expect(secondary).not.toHaveClass('glass-signal')
  })
})

describe('Goutte de verre', () => {
  it('le contrôle segmenté se pilote aux flèches avec une goutte décorative', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Segments />)

    const group = screen.getByRole('radiogroup', { name: 'Coin' })
    const red = within(group).getByRole('radio', { name: 'Coin rouge' })
    expect(red).toHaveAttribute('aria-checked', 'true')
    expect(group.querySelector('.glass-drop')).toHaveAttribute(
      'aria-hidden',
      'true',
    )

    red.focus()
    await user.keyboard('{ArrowRight}')
    const blue = within(group).getByRole('radio', { name: 'Coin bleu' })
    expect(blue).toHaveAttribute('aria-checked', 'true')
    expect(blue).toHaveFocus()
  })

  it('l’interrupteur bascule au clic et au clavier', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Toggle />)

    const toggle = screen.getByRole('switch', { name: 'Pesée ouverte' })
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-checked', 'true')
    await user.keyboard(' ')
    expect(toggle).toHaveAttribute('aria-checked', 'false')
  })
})

describe('GlassBar', () => {
  it('garde le contenu des groupes, séparés ou fusionnés', () => {
    const groups = [
      <span key="a">Logo</span>,
      <span key="b">Navigation</span>,
      <span key="c">Actions</span>,
    ]
    const { container, rerender } = renderWithProviders(
      <GlassBar groups={groups} />,
    )
    expect(container.querySelectorAll('.glass-liquid')).toHaveLength(3)

    rerender(<GlassBar groups={groups} merged />)
    for (const text of ['Logo', 'Navigation', 'Actions']) {
      expect(screen.getByText(text)).toBeInTheDocument()
    }
  })
})

describe('DropdownMenu', () => {
  it('s’ouvre au clavier, se parcourt et rend le focus avec Échap', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    renderWithProviders(
      <DropdownMenu
        label="Actions du combattant"
        items={[
          { label: 'Modifier la fiche', icon: Pencil, onSelect: onEdit },
          { label: 'Supprimer', icon: Trash2, tone: 'danger' },
        ]}
        trigger={(props) => (
          <button {...props} type="button">
            Actions
          </button>
        )}
      />,
    )

    const trigger = screen.getByRole('button', { name: 'Actions' })
    trigger.focus()
    await user.keyboard('{Enter}')
    const menu = await screen.findByRole('menu', {
      name: 'Actions du combattant',
    })
    await waitFor(() =>
      expect(
        within(menu).getByRole('menuitem', { name: 'Modifier la fiche' }),
      ).toHaveFocus(),
    )
    await user.keyboard('{ArrowDown}')
    expect(
      within(menu).getByRole('menuitem', { name: 'Supprimer' }),
    ).toHaveFocus()

    await user.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
    )
    expect(trigger).toHaveFocus()
  })
})

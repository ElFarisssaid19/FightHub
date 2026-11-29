import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/renderWithProviders'
import { Button } from './Button'
import { Input } from './Input'
import { Modal } from './Modal'

function Harness() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button onClick={() => setOpen(true)}>Saisir la pesée</Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Saisir la pesée"
        description="Poids officiel relevé sur la balance."
        footer={<Button onClick={() => setOpen(false)}>Enregistrer</Button>}
      >
        <label htmlFor="poids">Poids</label>
        <Input id="poids" />
      </Modal>
    </>
  )
}

describe('Modal', () => {
  it('s’ouvre avec un nom et une description accessibles', async () => {
    renderWithProviders(<Harness />)
    await userEvent.click(
      screen.getByRole('button', { name: 'Saisir la pesée' }),
    )

    const dialog = screen.getByRole('dialog', { name: 'Saisir la pesée' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleDescription(
      'Poids officiel relevé sur la balance.',
    )
  })

  it('place le focus dans la fenêtre et l’y garde avec Tab', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Saisir la pesée' }))

    const close = screen.getByRole('button', { name: 'Fermer' })
    const input = screen.getByRole('textbox', { name: 'Poids' })
    const save = screen.getByRole('button', { name: 'Enregistrer' })

    expect(close).toHaveFocus()
    await user.tab()
    expect(input).toHaveFocus()
    await user.tab()
    expect(save).toHaveFocus()
    await user.tab()
    expect(close).toHaveFocus()
    await user.tab({ shift: true })
    expect(save).toHaveFocus()
  })

  it('se ferme avec Échap et rend le focus au déclencheur', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Saisir la pesée' })
    await user.click(trigger)

    await user.keyboard('{Escape}')

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    // Focus is restored in the effect cleanup, right after the exit animation.
    await waitFor(() => expect(trigger).toHaveFocus())
  })
})

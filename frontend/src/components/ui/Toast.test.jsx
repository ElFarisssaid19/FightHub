import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/renderWithProviders'
import { Button } from './Button'
import { useToast } from './useToast'

function Trigger({ tone = 'success', duration }) {
  const { toast } = useToast()
  return (
    <Button
      onClick={() =>
        toast({
          title: 'Pesée enregistrée',
          description: 'Yassine Amrani : 59,4 kg.',
          tone,
          duration,
        })
      }
    >
      Enregistrer
    </Button>
  )
}

describe('Toast', () => {
  it('affiche la notification dans une région annoncée', async () => {
    renderWithProviders(<Trigger />)
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

    const region = screen.getByRole('region', { name: 'Notifications' })
    const toast = await screen.findByRole('status')
    expect(region).toContainElement(toast)
    expect(toast).toHaveTextContent('Pesée enregistrée')
    expect(toast).toHaveTextContent('Yassine Amrani : 59,4 kg.')
  })

  it('utilise role="alert" pour une erreur', async () => {
    renderWithProviders(<Trigger tone="danger" />)
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Pesée enregistrée',
    )
  })

  it('se ferme avec son bouton', async () => {
    renderWithProviders(<Trigger duration={0} />)
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await screen.findByText('Pesée enregistrée')

    await userEvent.click(
      screen.getByRole('button', { name: 'Fermer la notification' }),
    )

    await waitFor(() =>
      expect(screen.queryByText('Pesée enregistrée')).not.toBeInTheDocument(),
    )
  })

  it('se ferme seule après sa durée', async () => {
    renderWithProviders(<Trigger duration={50} />)
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await screen.findByText('Pesée enregistrée')

    await waitFor(() =>
      expect(screen.queryByText('Pesée enregistrée')).not.toBeInTheDocument(),
    )
  })
})

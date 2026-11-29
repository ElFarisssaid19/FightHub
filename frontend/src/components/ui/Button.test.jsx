import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Plus, X } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/renderWithProviders'
import { Button } from './Button'

describe('Button', () => {
  it('déclenche onClick', async () => {
    const onClick = vi.fn()
    renderWithProviders(
      <Button icon={Plus} onClick={onClick}>
        Ajouter un combattant
      </Button>,
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Ajouter un combattant' }),
    )

    expect(onClick).toHaveBeenCalledOnce()
  })

  it('désactive le bouton et annonce le chargement', async () => {
    const onClick = vi.fn()
    renderWithProviders(
      <Button loading onClick={onClick}>
        Enregistrer
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Enregistrer' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    await userEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('donne un nom accessible aux boutons icône seule', () => {
    renderWithProviders(<Button icon={X} iconOnly label="Fermer" />)

    expect(screen.getByRole('button', { name: 'Fermer' })).toBeInTheDocument()
  })

  it('se rend comme un lien avec `to`', () => {
    renderWithProviders(<Button to="/login">Se connecter</Button>)

    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute(
      'href',
      '/login',
    )
  })

  it('bloque un lien désactivé', () => {
    renderWithProviders(
      <Button href="/export.pdf" disabled>
        Exporter
      </Button>,
    )

    const link = screen.getByRole('link', { name: 'Exporter' })
    expect(link).toHaveAttribute('aria-disabled', 'true')
  })
})

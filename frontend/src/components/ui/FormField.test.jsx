import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FormField } from './FormField'
import { Input } from './Input'
import { Select } from './Select'

describe('FormField', () => {
  it('relie le libellé, l’aide et le caractère obligatoire au champ', () => {
    render(
      <FormField
        label="Nom du combattant"
        hint="Tel que sur la licence."
        required
      >
        <Input />
      </FormField>,
    )

    const input = screen.getByRole('textbox', { name: /Nom du combattant/ })
    expect(input).toBeRequired()
    expect(input).toHaveAccessibleDescription('Tel que sur la licence.')
    expect(input).not.toHaveAttribute('aria-invalid')
    expect(screen.getByText('(obligatoire)')).toBeInTheDocument()
  })

  it('signale l’erreur au champ et aux lecteurs d’écran', () => {
    render(
      <FormField
        label="Poids officiel"
        hint="En kilogrammes."
        error="Le poids doit être compris entre 20 et 150 kg."
      >
        <Input type="text" />
      </FormField>,
    )

    const input = screen.getByRole('textbox', { name: 'Poids officiel' })
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription(
      'En kilogrammes. Le poids doit être compris entre 20 et 150 kg.',
    )
  })

  it('fonctionne avec une liste déroulante', () => {
    render(
      <FormField label="Niveau">
        <Select
          defaultValue="beginner"
          options={[
            { value: 'beginner', label: 'Débutant' },
            { value: 'advanced', label: 'Avancé' },
          ]}
        />
      </FormField>,
    )

    expect(screen.getByRole('combobox', { name: 'Niveau' })).toHaveValue(
      'beginner',
    )
  })
})

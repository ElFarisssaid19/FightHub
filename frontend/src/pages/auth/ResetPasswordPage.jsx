import { useMutation } from '@tanstack/react-query'
import { Lock } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { Input } from '../../components/ui/Input'
import { useToast } from '../../components/ui/useToast'
import { resetPassword } from '../../features/auth/api'
import { compactErrors, useFormState } from '../../hooks/useFormState'
import { errorMessage } from '../../lib/api'
import { AuthCard, FormAlert, TextLink } from './AuthCard'

/** New password, from the e-mailed link (/reset-password?token=…&email=…). */
export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const token = searchParams.get('token') ?? ''
  const email = searchParams.get('email') ?? ''
  const reset = useMutation({ mutationFn: resetPassword })
  const [alert, setAlert] = useState(null)
  const { values, errors, setErrors, field } = useFormState({
    password: '',
    password_confirmation: '',
  })

  if (!token || !email) {
    return (
      <AuthCard
        title="Lien incomplet"
        description="Ce lien de réinitialisation est incomplet. Ouvrez le lien reçu par e-mail en entier, ou demandez-en un nouveau."
      >
        <Button to="/forgot-password" size="lg" className="w-full">
          Demander un nouveau lien
        </Button>
      </AuthCard>
    )
  }

  function handleSubmit(event) {
    event.preventDefault()
    setAlert(null)
    const clientErrors = compactErrors({
      password:
        values.password.length < 8
          ? 'Le mot de passe doit contenir au moins 8 caractères.'
          : null,
      password_confirmation:
        values.password_confirmation !== values.password
          ? 'Les deux mots de passe ne correspondent pas.'
          : null,
    })
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) return

    reset.mutate(
      { token, email, ...values },
      {
        onSuccess: (message) => {
          toast({
            title: 'Mot de passe modifié',
            description: message,
            tone: 'success',
          })
          navigate('/login', { replace: true })
        },
        onError: (error) => {
          const {
            email: emailProblem,
            token: tokenProblem,
            ...fields
          } = error.fieldErrors ?? {}
          setErrors(fields)
          if (emailProblem || tokenProblem)
            setAlert(emailProblem ?? tokenProblem)
          else if (!error.fieldErrors && error.response?.status !== 429)
            setAlert(
              errorMessage(error, 'Réinitialisation impossible. Réessayez.'),
            )
        },
      },
    )
  }

  return (
    <AuthCard
      title="Nouveau mot de passe"
      description={
        <>
          Choisissez un nouveau mot de passe pour{' '}
          <strong className="font-medium text-chalk">{email}</strong>.
        </>
      }
      footer={{
        text: 'Lien expiré ?',
        link: 'Demander un nouveau lien',
        to: '/forgot-password',
      }}
    >
      <form
        noValidate
        aria-label="Nouveau mot de passe"
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        {alert && (
          <FormAlert>
            {alert}{' '}
            <TextLink to="/forgot-password">Demander un nouveau lien</TextLink>
          </FormAlert>
        )}
        <FormField
          label="Nouveau mot de passe"
          hint="8 caractères minimum, avec au moins une lettre et un chiffre."
          error={errors.password}
          required
        >
          <Input
            type="password"
            icon={Lock}
            autoComplete="new-password"
            {...field('password')}
          />
        </FormField>
        <FormField
          label="Confirmer le mot de passe"
          error={errors.password_confirmation}
          required
        >
          <Input
            type="password"
            icon={Lock}
            autoComplete="new-password"
            {...field('password_confirmation')}
          />
        </FormField>
        <Button
          type="submit"
          size="lg"
          loading={reset.isPending}
          className="mt-2 w-full"
        >
          Enregistrer le mot de passe
        </Button>
      </form>
    </AuthCard>
  )
}

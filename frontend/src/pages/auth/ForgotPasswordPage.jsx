import { useMutation } from '@tanstack/react-query'
import { MailCheck, Mail } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { Input } from '../../components/ui/Input'
import { forgotPassword } from '../../features/auth/api'
import { emailError, useFormState } from '../../hooks/useFormState'
import { errorMessage } from '../../lib/api'
import { AuthCard, FormAlert } from './AuthCard'

/**
 * Ask for a reset link. The answer is the same whether the address has an
 * account or not.
 */
export function ForgotPasswordPage() {
  const request = useMutation({ mutationFn: forgotPassword })
  const [alert, setAlert] = useState(null)
  const { values, errors, setErrors, field } = useFormState({ email: '' })

  function handleSubmit(event) {
    event.preventDefault()
    setAlert(null)
    const error = emailError(values.email)
    setErrors(error ? { email: error } : {})
    if (error) return

    request.mutate(values.email.trim(), {
      onError: (requestError) => {
        if (requestError.fieldErrors) setErrors(requestError.fieldErrors)
        else if (requestError.response?.status !== 429)
          setAlert(errorMessage(requestError, 'Envoi impossible. Réessayez.'))
      },
    })
  }

  return (
    <AuthCard
      title="Mot de passe oublié"
      description="Saisissez l’adresse e-mail de votre compte : nous y envoyons un lien pour choisir un nouveau mot de passe."
      footer={{
        text: 'Vous vous en souvenez ?',
        link: 'Se connecter',
        to: '/login',
      }}
    >
      {request.isSuccess ? (
        <div role="status" className="glass-inset flex items-start gap-3 p-4">
          <MailCheck
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-success"
          />
          <div className="flex flex-col gap-1 text-sm">
            <p className="font-medium text-chalk">Vérifiez votre boîte mail</p>
            <p className="text-chalk-muted">{request.data}</p>
            <p className="text-chalk-muted">
              Le lien est valable 60 minutes. Pensez à regarder dans les
              courriers indésirables.
            </p>
          </div>
        </div>
      ) : (
        <form
          noValidate
          aria-label="Mot de passe oublié"
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
        >
          <FormAlert>{alert}</FormAlert>
          <FormField label="Adresse e-mail" error={errors.email} required>
            <Input
              type="email"
              icon={Mail}
              autoComplete="email"
              inputMode="email"
              placeholder="coach@club.ma"
              {...field('email')}
            />
          </FormField>
          <Button
            type="submit"
            size="lg"
            loading={request.isPending}
            className="mt-2 w-full"
          >
            Envoyer le lien
          </Button>
        </form>
      )}
    </AuthCard>
  )
}

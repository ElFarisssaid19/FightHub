import { Lock, Mail } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/Checkbox'
import { FormField } from '../../components/ui/FormField'
import { Input } from '../../components/ui/Input'
import { useLogin } from '../../features/auth/useAuth'
import {
  compactErrors,
  emailError,
  requiredError,
  useFormState,
} from '../../hooks/useFormState'
import { errorMessage } from '../../lib/api'
import { AuthCard, FormAlert, TextLink } from './AuthCard'

/**
 * Sign-in for the organizer and the coaches. On success the guest guard
 * sends the user to the page they came from, or to the dashboard.
 */
export function LoginPage() {
  const login = useLogin()
  const [remember, setRemember] = useState(false)
  const [alert, setAlert] = useState(null)
  const { values, errors, setErrors, field } = useFormState({
    email: '',
    password: '',
  })

  function handleSubmit(event) {
    event.preventDefault()
    setAlert(null)

    const clientErrors = compactErrors({
      email: emailError(values.email),
      password: requiredError(values.password, 'Saisissez votre mot de passe.'),
    })
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) return

    login.mutate(
      { email: values.email.trim(), password: values.password, remember },
      {
        onError: (error) => {
          if (error.fieldErrors) {
            setErrors(error.fieldErrors)
          } else if (error.response?.status !== 429) {
            setAlert(errorMessage(error, 'Connexion impossible. Réessayez.'))
          }
        },
      },
    )
  }

  return (
    <AuthCard
      title="Se connecter"
      description="Organisateur ou coach, connectez-vous avec votre adresse e-mail."
      footer={{
        text: 'Votre club a reçu un code ?',
        link: 'J’ai un code d’invitation',
        to: '/register',
      }}
    >
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
        aria-label="Connexion"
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
        <FormField label="Mot de passe" error={errors.password} required>
          <Input
            type="password"
            icon={Lock}
            autoComplete="current-password"
            {...field('password')}
          />
        </FormField>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Checkbox
            label="Se souvenir de moi"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />
          <TextLink to="/forgot-password" className="text-sm">
            Mot de passe oublié ?
          </TextLink>
        </div>
        <Button
          type="submit"
          size="lg"
          loading={login.isPending}
          className="mt-2 w-full"
        >
          Se connecter
        </Button>
      </form>
    </AuthCard>
  )
}

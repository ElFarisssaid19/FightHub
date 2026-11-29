import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Building2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import { Reveal } from '../../components/motion/Reveal'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { Input } from '../../components/ui/Input'
import { PageHeader } from '../../components/ui/PageHeader'
import { useToast } from '../../components/ui/useToast'
import { updatePassword, updateProfile } from '../../features/auth/api'
import { ME_QUERY_KEY, useCurrentUser } from '../../features/auth/useAuth'
import {
  compactErrors,
  emailError,
  requiredError,
  useFormState,
} from '../../hooks/useFormState'
import { errorMessage } from '../../lib/api'
import { FormAlert } from '../auth/AuthCard'

/** Show an unexpected (non-422, non-429) failure in the form. */
function failureAlert(error, setErrors, setAlert, fallback) {
  if (error.fieldErrors) setErrors(error.fieldErrors)
  else if (error.response?.status !== 429)
    setAlert(errorMessage(error, fallback))
}

/** Name, e-mail and phone. Role and club are shown, never editable. */
function ProfileForm({ user }) {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [alert, setAlert] = useState(null)
  const save = useMutation({
    mutationFn: updateProfile,
    onSuccess: (updated) => queryClient.setQueryData(ME_QUERY_KEY, updated),
  })
  const { values, errors, setErrors, field } = useFormState({
    name: user.name ?? '',
    email: user.email ?? '',
    phone: user.phone ?? '',
  })
  const isCoach = user.role === 'coach'

  function handleSubmit(event) {
    event.preventDefault()
    setAlert(null)
    const clientErrors = compactErrors({
      name: requiredError(values.name, 'Saisissez votre nom complet.'),
      email: emailError(values.email),
      phone: isCoach
        ? requiredError(values.phone, 'Saisissez votre numéro de téléphone.')
        : null,
    })
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) return

    save.mutate(values, {
      onSuccess: () => toast({ title: 'Profil enregistré', tone: 'success' }),
      onError: (error) =>
        failureAlert(error, setErrors, setAlert, 'Enregistrement impossible.'),
    })
  }

  return (
    <GlassPanel
      as="section"
      aria-labelledby="informations"
      className="flex flex-col gap-5 p-5 sm:p-6"
    >
      <Reveal className="flex flex-col gap-1">
        <h2 id="informations" className="text-lg text-chalk">
          Informations
        </h2>
        <p className="text-sm text-chalk-muted">
          Votre nom et vos coordonnées, visibles par l’organisateur.
        </p>
      </Reveal>

      <Reveal as="dl" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="glass-inset flex items-center gap-3 p-3.5">
          <ShieldCheck
            aria-hidden="true"
            className="size-5 shrink-0 text-chalk-muted"
          />
          <div className="min-w-0">
            <dt className="text-xs text-chalk-muted">Rôle</dt>
            <dd className="truncate text-sm text-chalk">{user.role_label}</dd>
          </div>
        </div>
        {user.club && (
          <div className="glass-inset flex items-center gap-3 p-3.5">
            <Building2
              aria-hidden="true"
              className="size-5 shrink-0 text-chalk-muted"
            />
            <div className="min-w-0">
              <dt className="text-xs text-chalk-muted">Club</dt>
              <dd className="truncate text-sm text-chalk">
                {user.club.name}, {user.club.city}
              </dd>
            </div>
          </div>
        )}
      </Reveal>
      <Reveal as="p" className="-mt-2 px-1 text-xs text-chalk-muted">
        Le rôle et le club sont attribués par l’organisateur et ne se modifient
        pas ici.
      </Reveal>

      <Reveal>
        <form
          noValidate
          aria-label="Informations du profil"
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
        >
          <FormAlert>{alert}</FormAlert>
          <FormField label="Nom complet" error={errors.name} required>
            <Input icon={UserRound} autoComplete="name" {...field('name')} />
          </FormField>
          <FormField label="Adresse e-mail" error={errors.email} required>
            <Input
              type="email"
              icon={Mail}
              autoComplete="email"
              inputMode="email"
              {...field('email')}
            />
          </FormField>
          <FormField
            label="Téléphone"
            error={errors.phone}
            required={isCoach}
            hint={isCoach ? undefined : 'Facultatif.'}
          >
            <Input
              type="tel"
              icon={Phone}
              autoComplete="tel"
              inputMode="tel"
              placeholder="06 12 34 56 78"
              {...field('phone')}
            />
          </FormField>
          <Button
            type="submit"
            variant="secondary"
            loading={save.isPending}
            className="self-start"
          >
            Enregistrer le profil
          </Button>
        </form>
      </Reveal>
    </GlassPanel>
  )
}

const EMPTY_PASSWORDS = {
  current_password: '',
  password: '',
  password_confirmation: '',
}

function PasswordForm() {
  const { toast } = useToast()
  const [alert, setAlert] = useState(null)
  const save = useMutation({ mutationFn: updatePassword })
  const { values, errors, setErrors, field, reset } =
    useFormState(EMPTY_PASSWORDS)

  function handleSubmit(event) {
    event.preventDefault()
    setAlert(null)
    const clientErrors = compactErrors({
      current_password: requiredError(
        values.current_password,
        'Saisissez votre mot de passe actuel.',
      ),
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

    save.mutate(values, {
      onSuccess: (message) => {
        reset(EMPTY_PASSWORDS)
        toast({
          title: 'Mot de passe modifié',
          description: message,
          tone: 'success',
        })
      },
      onError: (error) =>
        failureAlert(error, setErrors, setAlert, 'Modification impossible.'),
    })
  }

  return (
    <GlassPanel
      as="section"
      aria-labelledby="mot-de-passe"
      className="flex flex-col gap-5 p-5 sm:p-6"
    >
      <Reveal className="flex flex-col gap-1">
        <h2 id="mot-de-passe" className="text-lg text-chalk">
          Mot de passe
        </h2>
        <p className="text-sm text-chalk-muted">
          8 caractères minimum, avec au moins une lettre et un chiffre.
        </p>
      </Reveal>
      <Reveal>
        <form
          noValidate
          aria-label="Changer le mot de passe"
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
        >
          <FormAlert>{alert}</FormAlert>
          <FormField
            label="Mot de passe actuel"
            error={errors.current_password}
            required
          >
            <Input
              type="password"
              icon={Lock}
              autoComplete="current-password"
              {...field('current_password')}
            />
          </FormField>
          <FormField
            label="Nouveau mot de passe"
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
            label="Confirmer le nouveau mot de passe"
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
            variant="secondary"
            loading={save.isPending}
            className="self-start"
          >
            Changer le mot de passe
          </Button>
        </form>
      </Reveal>
    </GlassPanel>
  )
}

/** /app/profil: the profile form and the password form. */
export function ProfilePage() {
  const user = useCurrentUser()

  return (
    <>
      <PageHeader
        title="Profil"
        description="Vos informations de contact et votre mot de passe."
      />
      {user && (
        <div className="grid grid-cols-1 items-start gap-5 sm:gap-6 lg:grid-cols-2">
          <ProfileForm user={user} />
          <PasswordForm />
        </div>
      )}
    </>
  )
}

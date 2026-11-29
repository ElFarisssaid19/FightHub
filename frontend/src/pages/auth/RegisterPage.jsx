import {
  ArrowLeft,
  Building2,
  KeyRound,
  Lock,
  Mail,
  Phone,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { Input } from '../../components/ui/Input'
import { Spinner } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/useToast'
import { useRegister } from '../../features/auth/useAuth'
import {
  INVITE_CODE_PATTERN,
  formatInviteCode,
  useInviteCodeCheck,
} from '../../features/invite-codes/useInviteCodes'
import {
  compactErrors,
  emailError,
  requiredError,
  useFormState,
} from '../../hooks/useFormState'
import { errorMessage } from '../../lib/api'
import { cn } from '../../lib/cn'
import { firstName } from '../../lib/format'
import { AuthCard, FormAlert } from './AuthCard'

const STEPS = ['Code d’invitation', 'Votre compte']

/** The two steps of the sign-up (a real sequence, hence the numbers). */
function Steps({ current }) {
  return (
    <ol aria-label="Étapes de l’inscription" className="flex gap-2">
      {STEPS.map((label, index) => {
        const active = index === current
        const done = index < current
        return (
          <li
            key={label}
            aria-current={active ? 'step' : undefined}
            className={cn(
              'flex min-w-0 flex-1 items-center gap-2 border-t-2 pt-2 text-xs font-medium',
              active || done
                ? 'border-chalk text-chalk'
                : 'border-hairline-strong text-chalk-muted',
            )}
          >
            <span className="font-fight text-base tabular-nums">
              {index + 1}
            </span>
            <span className="truncate">{label}</span>
          </li>
        )
      })}
    </ol>
  )
}

/** "Vous rejoignez Atlas Fight · Marrakech": the club the code belongs to. */
function ClubPlate({ club, action }) {
  return (
    <div className="glass-inset flex items-center gap-3 p-4">
      <span className="glass-chip inline-flex size-10 shrink-0 items-center justify-center">
        <Building2 aria-hidden="true" className="size-5 text-chalk-muted" />
      </span>
      <p className="min-w-0 flex-1 text-sm text-chalk-muted">
        Vous rejoignez{' '}
        <strong className="font-semibold text-chalk">{club.name}</strong> ·{' '}
        {club.city}
      </p>
      {action}
    </div>
  )
}

/** Step 1: the invite code, formatted as typed and checked once complete. */
function CodeStep({ code, onCodeChange, check, serverError, onContinue }) {
  const complete = INVITE_CODE_PATTERN.test(code)
  const club = complete && check.isSuccess ? check.data.club : null
  const error =
    serverError ??
    (complete && check.isError
      ? errorMessage(check.error, 'Vérification impossible. Réessayez.')
      : undefined)

  return (
    <form
      noValidate
      aria-label="Code d’invitation"
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (club) onContinue()
      }}
    >
      <FormField
        label="Code d’invitation"
        hint={
          error ? undefined : 'Format FH-XXXX-XXXX, reçu de l’organisateur.'
        }
        error={error}
        required
      >
        <Input
          icon={KeyRound}
          value={code}
          onChange={(event) =>
            onCodeChange(formatInviteCode(event.target.value))
          }
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={12}
          placeholder="FH-XXXX-XXXX"
          inputClassName="h-14 font-fight text-2xl tracking-[0.12em] placeholder:tracking-[0.12em]"
        />
      </FormField>

      <div aria-live="polite" className="min-h-[4.5rem]">
        {complete && check.isFetching && (
          <p className="glass-inset flex items-center gap-3 p-4 text-sm text-chalk-muted">
            <Spinner size="sm" />
            Vérification du code…
          </p>
        )}
        {club && !check.isFetching && <ClubPlate club={club} />}
      </div>

      <Button type="submit" size="lg" disabled={!club} className="w-full">
        Continuer
      </Button>
    </form>
  )
}

/** Step 2: the coach account. */
function AccountStep({ code, club, onBack, onCodeRejected }) {
  const register = useRegister()
  const { toast } = useToast()
  const [alert, setAlert] = useState(null)
  const { values, errors, setErrors, field } = useFormState({
    name: '',
    email: '',
    phone: '',
    password: '',
    password_confirmation: '',
  })

  function handleSubmit(event) {
    event.preventDefault()
    setAlert(null)

    const clientErrors = compactErrors({
      name: requiredError(values.name, 'Saisissez votre nom complet.'),
      email: emailError(values.email),
      phone: requiredError(
        values.phone,
        'Saisissez votre numéro de téléphone.',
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

    register.mutate(
      { code, ...values },
      {
        onSuccess: (user) =>
          toast({
            title: `Bienvenue, ${firstName(user.name)}`,
            description: `Votre compte coach de ${user.club?.name ?? club.name} est prêt.`,
            tone: 'success',
          }),
        onError: (error) => {
          if (error.fieldErrors?.code) {
            onCodeRejected(error.fieldErrors.code)
          } else if (error.fieldErrors) {
            setErrors(error.fieldErrors)
          } else if (error.response?.status !== 429) {
            setAlert(errorMessage(error, 'Inscription impossible. Réessayez.'))
          }
        },
      },
    )
  }

  return (
    <form
      noValidate
      aria-label="Votre compte"
      onSubmit={handleSubmit}
      className="flex flex-col gap-4"
    >
      <ClubPlate
        club={club}
        action={
          <Button
            variant="ghost"
            size="sm"
            icon={ArrowLeft}
            iconOnly
            label="Modifier le code"
            onClick={onBack}
          />
        }
      />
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
          placeholder="coach@club.ma"
          {...field('email')}
        />
      </FormField>
      <FormField
        label="Téléphone"
        hint="L’organisateur vous contacte à ce numéro le jour du tournoi."
        error={errors.phone}
        required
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
      <FormField
        label="Mot de passe"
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
        loading={register.isPending}
        className="mt-2 w-full"
      >
        Créer mon compte
      </Button>
    </form>
  )
}

/**
 * Coach sign-up in two steps: the invite code (pre-filled from ?code=),
 * checked live, then the account form. The club comes from the code.
 */
export function RegisterPage() {
  const [searchParams] = useSearchParams()
  const [code, setCode] = useState(() =>
    formatInviteCode(searchParams.get('code') ?? ''),
  )
  const [step, setStep] = useState(0)
  const [codeError, setCodeError] = useState(null)
  const check = useInviteCodeCheck(code)

  return (
    <AuthCard
      title="Créer un compte coach"
      description="Votre club a reçu un code d’invitation de l’organisateur : il vous rattache à votre club."
      eyebrow={<Steps current={step} />}
      footer={{ text: 'Déjà un compte ?', link: 'Se connecter', to: '/login' }}
    >
      {step === 0 || !check.data ? (
        <CodeStep
          code={code}
          onCodeChange={(next) => {
            setCode(next)
            setCodeError(null)
          }}
          check={check}
          serverError={codeError}
          onContinue={() => setStep(1)}
        />
      ) : (
        <AccountStep
          code={code}
          club={check.data.club}
          onBack={() => setStep(0)}
          onCodeRejected={(message) => {
            setCodeError(message)
            setStep(0)
            check.refetch()
          }}
        />
      )}
    </AuthCard>
  )
}

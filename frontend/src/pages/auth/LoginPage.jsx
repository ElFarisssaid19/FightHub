import { Lock, Mail } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { Input } from '../../components/ui/Input'
import { AuthPlaceholder } from './AuthPlaceholder'

export function LoginPage() {
  return (
    <AuthPlaceholder
      title="Se connecter"
      description="Organisateurs et coachs se connectent avec leur adresse e-mail."
      footer={{
        text: 'Votre club a reçu un code ?',
        link: 'Créer un compte coach',
        to: '/register',
      }}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => event.preventDefault()}
      >
        <fieldset disabled className="flex flex-col gap-4">
          <FormField label="Adresse e-mail" required>
            <Input
              type="email"
              icon={Mail}
              autoComplete="email"
              placeholder="coach@club.ma"
            />
          </FormField>
          <FormField label="Mot de passe" required>
            <Input
              type="password"
              icon={Lock}
              autoComplete="current-password"
            />
          </FormField>
          <Button type="submit" size="lg" className="mt-2 w-full">
            Se connecter
          </Button>
        </fieldset>
      </form>
    </AuthPlaceholder>
  )
}

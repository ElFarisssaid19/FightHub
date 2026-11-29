import { KeyRound, Mail, UserRound } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { Input } from '../../components/ui/Input'
import { AuthPlaceholder } from './AuthPlaceholder'

export function RegisterPage() {
  return (
    <AuthPlaceholder
      title="Créer un compte coach"
      description="L’inscription se fait avec le code d’invitation envoyé à votre club par l’organisateur."
      footer={{ text: 'Déjà un compte ?', link: 'Se connecter', to: '/login' }}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => event.preventDefault()}
      >
        <fieldset disabled className="flex flex-col gap-4">
          <FormField
            label="Code d’invitation"
            hint="Exemple : ATLAS-7K2Q"
            required
          >
            <Input icon={KeyRound} autoComplete="off" />
          </FormField>
          <FormField label="Nom complet" required>
            <Input icon={UserRound} autoComplete="name" />
          </FormField>
          <FormField label="Adresse e-mail" required>
            <Input type="email" icon={Mail} autoComplete="email" />
          </FormField>
          <Button type="submit" size="lg" className="mt-2 w-full">
            Créer mon compte
          </Button>
        </fieldset>
      </form>
    </AuthPlaceholder>
  )
}

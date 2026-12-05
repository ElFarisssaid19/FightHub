import { MapPin, Phone, RefreshCw, Users } from 'lucide-react'
import { useState } from 'react'
import { LogoField } from '../../../components/clubs/LogoField'
import { Reveal } from '../../../components/motion/Reveal'
import { Avatar } from '../../../components/ui/Avatar'
import { Badge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { FormField } from '../../../components/ui/FormField'
import { GlassPanel } from '../../../components/ui/GlassPanel'
import { Input } from '../../../components/ui/Input'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Spinner } from '../../../components/ui/Spinner'
import { useToast } from '../../../components/ui/useToast'
import { useCurrentUser } from '../../../features/auth/useAuth'
import {
  useMyClub,
  useMyClubStats,
  useUpdateMyClub,
  useUploadMyClubLogo,
} from '../../../features/clubs/useClubs'
import { errorMessage } from '../../../lib/api'
import { formatNumber } from '../../../lib/format'
import { ClubStatsCharts } from './ClubStatsCharts'

const PHONE = /^0[5-7]\d{8}$/
const normalizePhone = (value) =>
  value.replace(/[\s.\-()]/g, '').replace(/^(?:\+|00)212/, '0')

function ClubIdentity({ club }) {
  const { toast } = useToast()
  const updateClub = useUpdateMyClub()
  const uploadLogo = useUploadMyClubLogo()
  const [phone, setPhone] = useState(club.phone ?? '')
  const [phoneError, setPhoneError] = useState(null)
  const [logoError, setLogoError] = useState(null)
  const [logoAttempt, setLogoAttempt] = useState(0)

  async function savePhone(event) {
    event.preventDefault()
    const normalized = normalizePhone(phone)
    if (normalized !== '' && !PHONE.test(normalized)) {
      setPhoneError(
        'Le numéro de téléphone doit être un numéro marocain valide (exemple : 06 12 34 56 78).',
      )
      return
    }
    try {
      const saved = await updateClub.mutateAsync({ phone: normalized || null })
      setPhone(saved.phone ?? '')
      toast({ title: 'Téléphone enregistré', tone: 'success' })
    } catch (error) {
      setPhoneError(error.fieldErrors?.phone ?? errorMessage(error))
    }
  }

  async function changeLogo(file) {
    if (!file) return
    setLogoError(null)
    try {
      await uploadLogo.mutateAsync(file)
      toast({ title: 'Logo enregistré', tone: 'success' })
    } catch (error) {
      setLogoError(error.fieldErrors?.logo ?? errorMessage(error))
      setLogoAttempt((attempt) => attempt + 1)
    }
  }

  return (
    <GlassPanel
      as="section"
      aria-labelledby="identite-club"
      className="grid grid-cols-1 gap-8 p-5 sm:p-8 lg:grid-cols-[1fr_auto]"
    >
      <Reveal className="flex min-w-0 flex-col gap-3">
        <h2 id="identite-club" className="text-sm font-medium text-chalk-muted">
          Votre club
        </h2>
        <p className="font-fight text-4xl break-words text-chalk sm:text-5xl">
          {club.name}
        </p>
        <p className="flex items-center gap-1.5 text-sm text-chalk-muted">
          <MapPin aria-hidden="true" className="size-4" />
          {club.city}
        </p>
        <p className="max-w-md text-xs text-chalk-muted">
          Le nom et la ville sont gérés par l’organisateur. Vous pouvez changer
          le téléphone et le logo.
        </p>
      </Reveal>
      <Reveal className="flex flex-col gap-6 lg:w-80">
        <div>
          <LogoField
            key={logoAttempt}
            name={club.name}
            currentUrl={club.logo_url}
            onChange={changeLogo}
            error={logoError}
            buttonLabel={uploadLogo.isPending ? 'Envoi…' : undefined}
          />
        </div>
        <form noValidate onSubmit={savePhone} className="flex flex-col gap-2">
          <FormField label="Téléphone du club" error={phoneError}>
            <Input
              icon={Phone}
              type="tel"
              inputMode="tel"
              placeholder="06 12 34 56 78"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value)
                setPhoneError(null)
              }}
            />
          </FormField>
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            loading={updateClub.isPending}
            className="self-start"
          >
            Enregistrer le téléphone
          </Button>
        </form>
      </Reveal>
    </GlassPanel>
  )
}

function ClubCoaches({ club, currentUserId }) {
  return (
    <GlassPanel
      as="section"
      aria-labelledby="coachs-club"
      className="flex flex-col gap-4 p-5 sm:p-6"
    >
      <Reveal as="h2" id="coachs-club" className="text-lg text-chalk">
        Coachs du club
      </Reveal>
      <Reveal as="ul" className="flex flex-col gap-2">
        {club.coaches.map((coach) => (
          <li
            key={coach.id}
            className="glass-inset flex items-center gap-3 px-4 py-3"
          >
            <Avatar name={coach.name} size="sm" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-chalk">{coach.name}</span>
              <span className="truncate text-xs text-chalk-muted">
                {coach.phone ?? coach.email}
              </span>
            </span>
            {coach.id === currentUserId && <Badge size="sm">Vous</Badge>}
          </li>
        ))}
      </Reveal>
    </GlassPanel>
  )
}

/** Coach: their club (phone and logo editable), coaches and fighter figures. */
export function MyClubPage() {
  const user = useCurrentUser()
  const club = useMyClub()
  const stats = useMyClubStats()

  let body
  if (club.isPending) {
    body = (
      <GlassPanel className="flex justify-center p-12">
        <Spinner label="Chargement de votre club…" />
      </GlassPanel>
    )
  } else if (club.isError) {
    body = (
      <GlassPanel>
        <EmptyState
          icon={RefreshCw}
          title="Club indisponible"
          description={errorMessage(club.error, 'Le serveur n’a pas répondu.')}
          action={
            <Button variant="secondary" onClick={() => club.refetch()}>
              Réessayer
            </Button>
          }
        />
      </GlassPanel>
    )
  } else {
    body = (
      <>
        <ClubIdentity key={club.data.id} club={club.data} />
        <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-3">
          <ClubCoaches club={club.data} currentUserId={user?.id} />
          <GlassPanel
            as="section"
            aria-labelledby="chiffres-club"
            className="flex flex-col gap-5 p-5 sm:p-6 lg:col-span-2"
          >
            <Reveal className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="chiffres-club" className="text-lg text-chalk">
                Vos fighters
              </h2>
              {stats.data && (
                <p className="text-sm text-chalk-muted tabular-nums">
                  {formatNumber(stats.data.active)}{' '}
                  {stats.data.active > 1 ? 'actifs' : 'actif'},{' '}
                  {formatNumber(stats.data.archived)}{' '}
                  {stats.data.archived > 1 ? 'archivés' : 'archivé'}
                </p>
              )}
            </Reveal>
            {stats.isPending && <Spinner label="Chargement des chiffres…" />}
            {stats.isError && (
              <p className="text-sm text-chalk-muted">
                Chiffres indisponibles pour l’instant.
              </p>
            )}
            {stats.data &&
              (stats.data.active === 0 ? (
                <EmptyState
                  icon={Users}
                  title="Aucun combattant actif"
                  description="Ajoutez vos combattants : les graphiques se remplissent tout seuls."
                  action={
                    <Button to="/app/fighters/nouveau">
                      Ajouter un fighter
                    </Button>
                  }
                />
              ) : (
                <ClubStatsCharts stats={stats.data} />
              ))}
          </GlassPanel>
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Ma salle"
        description="Les informations de votre club et la composition de votre équipe."
      />
      {body}
    </>
  )
}

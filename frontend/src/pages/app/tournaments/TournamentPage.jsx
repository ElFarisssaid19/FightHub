import { ArrowLeft, Pencil, SearchX } from 'lucide-react'
import { useState } from 'react'
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router'
import { Reveal } from '../../../components/motion/Reveal'
import { Badge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { GlassPanel } from '../../../components/ui/GlassPanel'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Spinner } from '../../../components/ui/Spinner'
import { Tabs } from '../../../components/ui/Tabs'
import { useCurrentUser } from '../../../features/auth/useAuth'
import { useAdminTournament } from '../../../features/tournaments/useTournaments'
import { formatDateRange } from '../../../lib/format'
import { CategoriesTab } from './admin/CategoriesTab'
import { OverviewTab } from './admin/OverviewTab'
import { ReassignmentDialog } from './admin/ReassignmentDialog'
import { RegistrationsTab } from './admin/RegistrationsTab'
import { WeighInTab } from './admin/WeighInTab'
import { CoachTournamentPage } from './CoachTournamentPage'
import { TournamentStamp } from './shared'

/** Super admin: the tournament and its four tabs (tab in the URL). */
function AdminTournamentPage() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = useAdminTournament(id)
  // Re-assignment report handed over by the form after a new start date.
  const [report, setReport] = useState(location.state?.reassignment ?? null)
  const tournament = query.data

  if (query.isPending)
    return (
      <GlassPanel className="flex justify-center p-12">
        <Spinner label="Chargement du tournoi…" />
      </GlassPanel>
    )

  if (query.isError)
    return (
      <GlassPanel>
        <EmptyState
          icon={SearchX}
          title="Tournoi introuvable"
          description="Ce tournoi n’existe pas ou a été supprimé."
          action={
            <Button variant="secondary" icon={ArrowLeft} to="/app/tournois">
              Retour aux tournois
            </Button>
          }
        />
      </GlassPanel>
    )

  const tabs = [
    {
      id: 'apercu',
      label: 'Aperçu',
      content: <OverviewTab tournament={tournament} />,
    },
    {
      id: 'categories',
      label: `Catégories (${tournament.counts.categories})`,
      content: <CategoriesTab tournament={tournament} />,
    },
    {
      id: 'inscriptions',
      label: `Inscriptions (${tournament.counts.registrations.total})`,
      content: <RegistrationsTab tournament={tournament} />,
    },
    ...(tournament.can.weigh_in
      ? [
          {
            id: 'pesee',
            label: 'Pesée',
            content: <WeighInTab tournament={tournament} />,
          },
        ]
      : []),
  ]
  const requested = searchParams.get('onglet')
  const tab = tabs.some((entry) => entry.id === requested)
    ? requested
    : 'apercu'

  return (
    <>
      <PageHeader
        title={tournament.name}
        meta={
          <>
            <TournamentStamp
              status={tournament.status}
              label={tournament.status_label}
              size="md"
            />
            <Badge size="sm">{tournament.discipline_label}</Badge>
          </>
        }
        description={`${[tournament.venue, tournament.city].filter(Boolean).join(', ')}, ${formatDateRange(tournament.starts_on, tournament.ends_on)}`}
        actions={
          <>
            <Button variant="ghost" icon={ArrowLeft} to="/app/tournois">
              Tournois
            </Button>
            <Button
              variant="secondary"
              icon={Pencil}
              to={`/app/tournois/${tournament.id}/modifier`}
              refract
            >
              Modifier
            </Button>
          </>
        }
      />
      <GlassPanel
        as="section"
        aria-label="Gestion du tournoi"
        className="p-4 sm:p-6"
      >
        <Reveal>
          <Tabs
            label="Sections du tournoi"
            value={tab}
            // Each tab has its own filters: switching starts clean.
            onChange={(next) =>
              setSearchParams(next === 'apercu' ? {} : { onglet: next }, {
                replace: true,
              })
            }
            tabs={tabs}
          />
        </Reveal>
      </GlassPanel>
      <ReassignmentDialog
        report={report}
        onClose={() => {
          setReport(null)
          navigate(`${location.pathname}${location.search}`, {
            replace: true,
            state: null,
          })
        }}
      />
    </>
  )
}

/** /app/tournois/:id for both roles. */
export function TournamentPage() {
  const user = useCurrentUser()
  return user?.role === 'super_admin' ? (
    <AdminTournamentPage />
  ) : (
    <CoachTournamentPage />
  )
}

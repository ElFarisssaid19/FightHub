import {
  Ban,
  Link2,
  RefreshCw,
  Search,
  TicketCheck,
  TicketPlus,
} from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Reveal } from '../../../components/motion/Reveal'
import { Button } from '../../../components/ui/Button'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { EmptyState } from '../../../components/ui/EmptyState'
import { GlassPanel } from '../../../components/ui/GlassPanel'
import { Input } from '../../../components/ui/Input'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Pagination } from '../../../components/ui/Pagination'
import { Select } from '../../../components/ui/Select'
import { Skeleton } from '../../../components/ui/Skeleton'
import { Spinner } from '../../../components/ui/Spinner'
import { Stamp } from '../../../components/ui/Stamp'
import { Table } from '../../../components/ui/Table'
import { Tabs } from '../../../components/ui/Tabs'
import { useToast } from '../../../components/ui/useToast'
import {
  useClubOptions,
  useInviteCodes,
  useRevokeInviteCode,
} from '../../../features/invite-codes/useInviteCodes'
import { useCopyToClipboard } from '../../../hooks/useCopyToClipboard'
import { useDebouncedValue } from '../../../hooks/useDebouncedValue'
import { errorMessage } from '../../../lib/api'
import { INVITE_CODE_STATUS } from '../../../lib/domain'
import { formatDate, formatNumber } from '../../../lib/format'
import { GenerateCodesModal } from './GenerateCodesModal'

const STATUS_TABS = [
  { id: 'all', label: 'Tous' },
  { id: 'usable', label: 'Disponibles' },
  { id: 'used', label: 'Utilisés' },
  { id: 'expired', label: 'Expirés' },
  { id: 'revoked', label: 'Révoqués' },
]

function CodeStamp({ status }) {
  const entry = INVITE_CODE_STATUS[status]
  return entry ? (
    <Stamp tone={entry.tone} size="sm">
      {entry.label}
    </Stamp>
  ) : null
}

function TableSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3 py-2">
      <Spinner label="Chargement des codes…" className="sr-only" />
      {[0, 1, 2, 3, 4].map((row) => (
        <div key={row} className="flex items-center gap-6 px-2 py-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="hidden w-40 md:block" />
          <Skeleton className="w-20" />
          <Skeleton className="ml-auto hidden w-24 md:block" />
        </div>
      ))}
    </div>
  )
}

/** Super admin: every invite code, filters, generation and revocation. */
export function InviteCodesPage() {
  const { toast } = useToast()
  const copy = useCopyToClipboard()
  const [searchParams, setSearchParams] = useSearchParams()
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [clubId, setClubId] = useState('')
  const [page, setPage] = useState(1)
  const [toRevoke, setToRevoke] = useState(null)
  const debouncedSearch = useDebouncedValue(search.trim(), 300)
  const generating = searchParams.get('nouveau') === '1'

  const codes = useInviteCodes({
    status,
    search: debouncedSearch,
    club_id: clubId,
    page,
  })
  const clubs = useClubOptions()
  const revoke = useRevokeInviteCode()

  const rows = codes.data?.data ?? []
  const meta = codes.data?.meta
  const filtered = status !== 'all' || debouncedSearch !== '' || clubId !== ''

  function openGenerator() {
    setSearchParams({ nouveau: '1' })
  }

  function closeGenerator() {
    setSearchParams({}, { replace: true })
  }

  /** Change a filter and go back to the first page. */
  const filterWith = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  async function confirmRevoke() {
    try {
      await revoke.mutateAsync(toRevoke.id)
      toast({ title: `Code ${toRevoke.code} révoqué`, tone: 'success' })
    } catch (error) {
      toast({
        title: 'Révocation impossible',
        description: errorMessage(error),
        tone: 'danger',
      })
    }
  }

  const columns = [
    {
      key: 'code',
      header: 'Code',
      primary: true,
      cell: (row) => (
        <span className="font-fight text-lg tracking-[0.06em] whitespace-nowrap">
          {row.code}
        </span>
      ),
    },
    {
      key: 'club',
      header: 'Club',
      cell: (row) => (
        <span className="flex flex-col">
          <span>{row.club.name}</span>
          <span className="text-xs text-chalk-muted">{row.club.city}</span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Statut',
      cell: (row) => <CodeStamp status={row.status} />,
    },
    {
      key: 'expires_at',
      header: 'Expiration',
      cell: (row) =>
        row.expires_at ? (
          <span className="whitespace-nowrap">
            {formatDate(row.expires_at)}
          </span>
        ) : (
          <span className="text-chalk-muted">Aucune</span>
        ),
    },
    {
      key: 'used_by',
      header: 'Coach',
      cell: (row) =>
        row.used_by ? (
          <span className="flex flex-col">
            <span>{row.used_by.name}</span>
            <span className="text-xs text-chalk-muted">
              le {formatDate(row.used_at)}
            </span>
          </span>
        ) : (
          <span className="text-chalk-muted">Pas encore utilisé</span>
        ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'end',
      cell: (row) =>
        row.status === 'usable' ? (
          <span className="inline-flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              icon={Link2}
              iconOnly
              label={`Copier le lien d’inscription de ${row.code}`}
              onClick={() =>
                copy(row.registration_url, 'Lien d’inscription copié')
              }
            />
            <Button
              variant="ghost"
              size="sm"
              icon={Ban}
              iconOnly
              label={`Révoquer ${row.code}`}
              onClick={() => setToRevoke(row)}
            />
          </span>
        ) : null,
    },
  ]

  let content
  if (codes.isPending) {
    content = <TableSkeleton />
  } else if (codes.isError) {
    content = (
      <EmptyState
        icon={RefreshCw}
        title="Codes indisponibles"
        description="Le serveur n’a pas répondu. Réessayez dans un instant."
        action={
          <Button variant="secondary" onClick={() => codes.refetch()}>
            Réessayer
          </Button>
        }
      />
    )
  } else {
    content = (
      <div className="flex flex-col gap-4">
        <Table
          caption="Codes d’invitation"
          columns={columns}
          rows={rows}
          empty={
            filtered ? (
              <EmptyState
                icon={Search}
                title="Aucun code ne correspond"
                description="Changez d’onglet, de club ou de recherche."
              />
            ) : (
              <EmptyState
                icon={TicketCheck}
                title="Aucun code généré"
                description="Générez un code par coach : il crée son compte et rejoint directement son club."
                action={
                  <Button icon={TicketPlus} onClick={openGenerator}>
                    Générer des codes
                  </Button>
                }
              />
            )
          }
        />
        {meta && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-hairline pt-4 sm:flex-row">
            <p className="flex items-center gap-2 text-sm text-chalk-muted tabular-nums">
              {formatNumber(meta.total)} {meta.total > 1 ? 'codes' : 'code'}
              {codes.isPlaceholderData && (
                <Spinner size="sm" label="Mise à jour de la liste…" />
              )}
            </p>
            <Pagination
              page={meta.current_page}
              pageCount={meta.last_page}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Codes d’invitation"
        description="Un code par coach : il crée son compte et rejoint directement son club."
        primaryAction={{
          label: 'Générer des codes',
          icon: TicketPlus,
          onClick: openGenerator,
        }}
      />

      <GlassPanel
        as="section"
        aria-label="Liste des codes"
        className="p-4 sm:p-6"
      >
        <Reveal className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-2xl">
            <Input
              type="search"
              icon={Search}
              value={search}
              onChange={(event) => filterWith(setSearch)(event.target.value)}
              placeholder="Code, club ou coach"
              aria-label="Rechercher un code, un club ou un coach"
            />
            <Select
              aria-label="Filtrer par club"
              value={clubId}
              onChange={(event) => filterWith(setClubId)(event.target.value)}
              options={[
                { value: '', label: 'Tous les clubs' },
                ...(clubs.data ?? []).map((club) => ({
                  value: String(club.id),
                  label: club.name,
                })),
              ]}
            />
          </div>
          <Tabs
            label="Statut des codes"
            value={status}
            onChange={filterWith(setStatus)}
            tabs={STATUS_TABS.map((tab) => ({ ...tab, content }))}
          />
        </Reveal>
      </GlassPanel>

      <GenerateCodesModal open={generating} onClose={closeGenerator} />

      <ConfirmDialog
        open={toRevoke !== null}
        onClose={() => setToRevoke(null)}
        onConfirm={confirmRevoke}
        title={`Révoquer le code ${toRevoke?.code ?? ''} ?`}
        description="Plus personne ne pourra créer de compte avec ce code. Cette action est définitive."
        confirmLabel="Révoquer le code"
      />
    </>
  )
}

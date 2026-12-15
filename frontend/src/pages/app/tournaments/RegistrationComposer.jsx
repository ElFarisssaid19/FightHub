import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  CircleCheck,
  CircleX,
  Search,
  TriangleAlert,
  UserPlus,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '../../../components/ui/Avatar'
import { Button } from '../../../components/ui/Button'
import { Checkbox } from '../../../components/ui/Checkbox'
import { Input } from '../../../components/ui/Input'
import { Pagination } from '../../../components/ui/Pagination'
import { Select } from '../../../components/ui/Select'
import { Skeleton } from '../../../components/ui/Skeleton'
import { Spinner } from '../../../components/ui/Spinner'
import { useToast } from '../../../components/ui/useToast'
import { useFighters } from '../../../features/fighters/useFighters'
import { useClubOptions } from '../../../features/invite-codes/useInviteCodes'
import { previewRegistrations } from '../../../features/tournaments/api'
import { useRegisterFighters } from '../../../features/tournaments/useTournaments'
import { useDebouncedValue } from '../../../hooks/useDebouncedValue'
import { errorMessage } from '../../../lib/api'
import { cn } from '../../../lib/cn'
import {
  formatAge,
  formatWeight,
  plural,
  weightToInput,
} from '../../../lib/format'
import { readWeight } from './tournamentUtils'

const PER_PAGE = 24

/** Per-row errors of a 422 on `registrations.{i}.{field}`, by fighter id. */
function rowErrors(fieldErrors, ids) {
  const out = {}
  for (const [key, message] of Object.entries(fieldErrors ?? {})) {
    const match = /^registrations\.(\d+)\./.exec(key)
    if (match && ids[Number(match[1])] !== undefined)
      out[ids[Number(match[1])]] = message
  }
  return out
}

function Picker({ scope, selected, onToggle }) {
  const [search, setSearch] = useState('')
  const [clubId, setClubId] = useState('')
  const [page, setPage] = useState(1)
  const debounced = useDebouncedValue(search.trim(), 300)
  const clubs = useClubOptions({ enabled: scope === 'admin' })
  const fighters = useFighters({
    search: debounced,
    club_id: scope === 'admin' ? clubId : '',
    sort: 'name',
    page,
    per_page: PER_PAGE,
  })
  const rows = fighters.data?.data ?? []
  const meta = fighters.data?.meta

  return (
    <section
      aria-labelledby="choisir-fighters"
      className="flex min-w-0 flex-col gap-3"
    >
      <h3 id="choisir-fighters" className="text-base font-medium text-chalk">
        {scope === 'admin'
          ? 'Combattants de tous les clubs'
          : 'Vos fighters actifs'}
      </h3>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="search"
          icon={Search}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          placeholder="Nom, prénom ou licence"
          aria-label="Rechercher un combattant à inscrire"
          className="flex-1"
        />
        {scope === 'admin' && (
          <Select
            aria-label="Club"
            value={clubId}
            onChange={(event) => {
              setClubId(event.target.value)
              setPage(1)
            }}
            options={[
              { value: '', label: 'Tous les clubs' },
              ...(clubs.data ?? []).map((club) => ({
                value: String(club.id),
                label: club.name,
              })),
            ]}
            className="sm:w-52"
          />
        )}
      </div>
      {fighters.isPending ? (
        <div aria-busy="true" className="flex flex-col gap-2">
          <Spinner label="Chargement des combattants…" className="sr-only" />
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-12" />
          ))}
        </div>
      ) : fighters.isError ? (
        <p className="text-sm text-chalk-muted">
          Combattants indisponibles pour l’instant.
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-chalk-muted">
          {debounced
            ? 'Aucun combattant ne correspond.'
            : 'Aucun combattant actif.'}
        </p>
      ) : (
        <ul
          aria-label="Combattants à inscrire"
          className="flex max-h-[28rem] flex-col gap-1 overflow-y-auto pr-1"
        >
          {rows.map((fighter) => (
            <li
              key={fighter.id}
              className="rounded-sm px-2 py-2 hover:bg-chalk/5"
            >
              <Checkbox
                checked={selected.has(fighter.id)}
                onChange={() => onToggle(fighter)}
                label={fighter.full_name}
                description={[
                  scope === 'admin' && fighter.club?.name,
                  fighter.sex_label,
                  formatAge(fighter.age),
                  formatWeight(fighter.weight_kg),
                ]
                  .filter(Boolean)
                  .join(', ')}
              />
            </li>
          ))}
        </ul>
      )}
      {meta && meta.last_page > 1 && (
        <Pagination
          page={meta.current_page}
          pageCount={meta.last_page}
          onPageChange={setPage}
        />
      )}
    </section>
  )
}

function PreviewLine({ result, pending, invalid }) {
  if (invalid) return null
  if (!result)
    return pending ? (
      <span className="text-xs text-chalk-muted">
        Recherche de la catégorie…
      </span>
    ) : null
  if (result.ok)
    return (
      <span className="flex items-start gap-1.5 text-xs text-chalk">
        <CircleCheck
          aria-hidden="true"
          className="mt-px size-3.5 shrink-0 text-success"
        />
        <span>
          <span className="sr-only">Catégorie prévue : </span>
          {result.category.name}
        </span>
      </span>
    )
  return (
    <span className="flex items-start gap-1.5 text-xs text-warning-text">
      <TriangleAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
      {result.reason}
    </span>
  )
}

function Results({ results, onClose }) {
  return (
    <section
      aria-labelledby="resultat-inscription"
      className="glass-inset flex flex-col gap-3 p-4"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-3">
        <h3
          id="resultat-inscription"
          className="text-base font-medium text-chalk"
        >
          Résultat de l’inscription
        </h3>
        <Button
          variant="ghost"
          size="sm"
          icon={X}
          iconOnly
          label="Fermer le résultat"
          onClick={onClose}
        />
      </div>
      <ul className="flex flex-col divide-y divide-hairline">
        {results.map((result) => (
          <li
            key={result.fighter_id}
            className="flex items-start gap-2.5 py-2.5 text-sm"
          >
            {result.created ? (
              <CircleCheck
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-success"
              />
            ) : (
              <CircleX
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-danger"
              />
            )}
            <span className="flex flex-col gap-0.5">
              <span className="text-chalk">
                {result.fighter?.full_name ??
                  `Combattant n° ${result.fighter_id}`}
                <span className="sr-only">
                  {result.created ? ' : inscrit' : ' : refusé'}
                </span>
              </span>
              <span
                className={
                  result.created ? 'text-chalk-muted' : 'text-danger-text'
                }
              >
                {result.created
                  ? `Inscrit en ${result.registration.category?.name ?? 'attente de catégorie'}, ${formatWeight(result.declared_weight_kg)} déclarés.`
                  : result.reason}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * "Inscrire des fighters": choose fighters, adjust each declared weight, see
 * the category the API would give each one (preview, debounced), then
 * register them all. `scope` "coach" (own club) or "admin" (every club).
 */
export function RegistrationComposer({ scope, tournament, onClose }) {
  const { toast } = useToast()
  const register = useRegisterFighters()
  const [selected, setSelected] = useState(() => new Map())
  const [errors, setErrors] = useState({})
  const [blocked, setBlocked] = useState(null)
  const [results, setResults] = useState(null)

  const entries = [...selected.values()]
  const checked = entries.map((entry) => ({
    ...entry,
    read: readWeight(entry.weight),
  }))
  const valid = checked.filter((entry) => entry.read.value)
  const body = valid.map((entry) => ({
    fighter_id: entry.fighter.id,
    declared_weight_kg: entry.read.value,
  }))
  const debouncedBody = useDebouncedValue(body, 400)
  const settled = JSON.stringify(debouncedBody) === JSON.stringify(body)

  const preview = useQuery({
    queryKey: [
      'tournaments',
      scope,
      String(tournament.id),
      'preview',
      debouncedBody,
    ],
    queryFn: ({ signal }) =>
      previewRegistrations({
        scope,
        tournamentId: tournament.id,
        registrations: debouncedBody,
        signal,
      }),
    enabled: debouncedBody.length > 0,
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 0,
  })
  const previewById = new Map(
    (preview.data?.results ?? []).map((result) => [result.fighter_id, result]),
  )
  const previewErrors =
    preview.error?.fieldErrors &&
    rowErrors(
      preview.error.fieldErrors,
      debouncedBody.map((r) => r.fighter_id),
    )
  const previewBlocked =
    preview.error?.response?.status === 409 ? errorMessage(preview.error) : null

  function toggle(fighter) {
    setSelected((current) => {
      const next = new Map(current)
      if (next.has(fighter.id)) next.delete(fighter.id)
      else
        next.set(fighter.id, {
          fighter,
          weight: weightToInput(fighter.weight_kg),
        })
      return next
    })
  }

  function setWeight(id, weight) {
    setSelected((current) => {
      const next = new Map(current)
      next.set(id, { ...next.get(id), weight })
      return next
    })
    setErrors((current) => ({ ...current, [id]: undefined }))
  }

  async function submit() {
    setBlocked(null)
    const local = Object.fromEntries(
      checked
        .filter((entry) => entry.read.error)
        .map((entry) => [entry.fighter.id, entry.read.error]),
    )
    setErrors(local)
    if (Object.keys(local).length > 0 || body.length === 0) return
    try {
      const data = await register.mutateAsync({
        scope,
        tournamentId: tournament.id,
        registrations: body,
      })
      setResults(data.results)
      const created = new Set(
        data.results.filter((r) => r.created).map((r) => r.fighter_id),
      )
      setSelected(
        (current) => new Map([...current].filter(([id]) => !created.has(id))),
      )
      toast({
        title:
          data.summary.created > 0
            ? `${plural(data.summary.created, 'combattant')} ${data.summary.created > 1 ? 'inscrits' : 'inscrit'}`
            : 'Aucune inscription enregistrée',
        description:
          data.summary.refused > 0
            ? `${plural(data.summary.refused, 'refus')} : voir le détail.`
            : tournament.name,
        tone: data.summary.refused > 0 ? 'warning' : 'success',
      })
    } catch (error) {
      if (error.fieldErrors)
        setErrors(
          rowErrors(
            error.fieldErrors,
            body.map((r) => r.fighter_id),
          ),
        )
      else if (error.response?.status !== 429)
        setBlocked(errorMessage(error, 'Inscription impossible. Réessayez.'))
    }
  }

  const banner = blocked ?? previewBlocked
  const okCount = body.filter((r) => previewById.get(r.fighter_id)?.ok).length

  return (
    <div className="flex flex-col gap-5">
      {results && (
        <Results results={results} onClose={() => setResults(null)} />
      )}
      {banner && (
        <p
          role="alert"
          className="glass-inset flex items-start gap-2.5 p-3.5 text-sm text-chalk"
        >
          <TriangleAlert
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-warning"
          />
          {banner}
        </p>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Picker scope={scope} selected={selected} onToggle={toggle} />

        <section
          aria-labelledby="selection"
          className="flex min-w-0 flex-col gap-3"
        >
          <h3 id="selection" className="text-base font-medium text-chalk">
            Sélection{' '}
            <span className="text-chalk-muted tabular-nums">
              ({entries.length})
            </span>
          </h3>
          {entries.length === 0 ? (
            <p className="glass-inset px-4 py-6 text-center text-sm text-chalk-muted">
              Cochez des combattants : leur poids de fiche est repris,
              ajustez-le si besoin.
            </p>
          ) : (
            <ul
              aria-label="Combattants sélectionnés"
              className="flex flex-col gap-2"
            >
              {checked.map(({ fighter, weight, read }) => {
                const error = errors[fighter.id] ?? previewErrors?.[fighter.id]
                const inputId = `poids-${fighter.id}`
                return (
                  <li
                    key={fighter.id}
                    className="glass-inset flex flex-col gap-2 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar
                        name={fighter.full_name}
                        src={fighter.photo_thumb_url ?? undefined}
                        size="sm"
                      />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-medium text-chalk">
                          {fighter.full_name}
                        </span>
                        <span className="truncate text-xs text-chalk-muted">
                          {[
                            scope === 'admin' && fighter.club?.name,
                            fighter.sex_label,
                            formatAge(fighter.age),
                          ]
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                      </span>
                      <label htmlFor={inputId} className="sr-only">
                        Poids déclaré de {fighter.full_name} (kg)
                      </label>
                      <Input
                        id={inputId}
                        inputMode="decimal"
                        autoComplete="off"
                        value={weight}
                        onChange={(event) =>
                          setWeight(fighter.id, event.target.value)
                        }
                        aria-invalid={Boolean(error || read.error) || undefined}
                        aria-describedby={`apercu-${fighter.id}`}
                        className="w-24"
                        inputClassName="text-right tabular-nums"
                      />
                      <span
                        aria-hidden="true"
                        className="text-sm text-chalk-muted"
                      >
                        kg
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={X}
                        iconOnly
                        label={`Retirer ${fighter.full_name} de la sélection`}
                        onClick={() => toggle(fighter)}
                      />
                    </div>
                    <p
                      id={`apercu-${fighter.id}`}
                      aria-live="polite"
                      className="pl-11"
                    >
                      {error || read.error ? (
                        <span className="text-xs font-medium text-danger-text">
                          {error ?? read.error}
                        </span>
                      ) : (
                        <PreviewLine
                          result={
                            settled && !preview.isPlaceholderData
                              ? previewById.get(fighter.id)
                              : null
                          }
                          pending={!settled || preview.isFetching}
                          invalid={false}
                        />
                      )}
                    </p>
                  </li>
                )
              })}
            </ul>
          )}
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-end">
            {onClose && (
              <Button variant="secondary" onClick={onClose}>
                Fermer
              </Button>
            )}
            <Button
              icon={UserPlus}
              loading={register.isPending}
              disabled={entries.length === 0 || Boolean(previewBlocked)}
              onClick={submit}
            >
              {entries.length > 0
                ? `Inscrire ${plural(entries.length, 'combattant')}`
                : 'Inscrire'}
            </Button>
          </div>
          {entries.length > 0 &&
            settled &&
            !preview.isPlaceholderData &&
            preview.data && (
              <p className={cn('text-right text-xs text-chalk-muted')}>
                Aperçu : {okCount} sur {body.length}{' '}
                {body.length > 1 ? 'auront' : 'aura'} une catégorie.
              </p>
            )}
        </section>
      </div>
    </div>
  )
}

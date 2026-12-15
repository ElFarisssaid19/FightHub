import { CalendarDays, Clock, MapPin, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/ui/Badge'
import { Stamp } from '../../../components/ui/Stamp'
import { cn } from '../../../lib/cn'
import { TOURNAMENT_STATUS, WEIGHT_CHECK } from '../../../lib/domain'
import {
  dateParts,
  formatCountdown,
  formatDateRange,
  formatDateTime,
  formatNumber,
} from '../../../lib/format'

/** Status stamp of a tournament (labels and tones from domain.js). */
export function TournamentStamp({ status, label, size = 'sm' }) {
  return (
    <Stamp tone={TOURNAMENT_STATUS[status]?.tone ?? 'neutral'} size={size}>
      {label ?? TOURNAMENT_STATUS[status]?.label}
    </Stamp>
  )
}

/** weight_check of a weighed registration, plus "Maintenu" once kept. */
export function WeightCheckBadges({ registration }) {
  const check = WEIGHT_CHECK[registration.weight_check]
  if (!check) return null
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      <Badge tone={check.tone} size="sm">
        {check.label}
      </Badge>
      {registration.kept_in_category_at && (
        <Badge tone="info" size="sm" dot={false}>
          Maintenu, combat au-dessus
        </Badge>
      )}
      {registration.decision_required && (
        <Badge tone="warning" size="sm" pulse>
          Décision à prendre
        </Badge>
      )}
    </span>
  )
}

/** A registration's category, or the "Sans catégorie" warning. */
export function CategoryName({ category, className }) {
  if (!category)
    return (
      <Badge tone="warning" size="sm" className={className}>
        Sans catégorie
      </Badge>
    )
  return (
    <span className={cn('text-chalk', className)} title={category.label}>
      {category.name}
    </span>
  )
}

/**
 * Registration deadline: date and time, with a countdown while it is open
 * (the "passed" state comes from the API flag).
 */
export function Deadline({ tournament, now, compact = false }) {
  if (!tournament.registration_deadline)
    return compact ? null : (
      <span className="text-chalk-muted">Pas de date limite</span>
    )
  const left = tournament.registration_deadline_passed
    ? null
    : formatCountdown(tournament.registration_deadline, now)

  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="inline-flex items-center gap-1.5">
        <Clock aria-hidden="true" className="size-3.5 text-chalk-muted" />
        {compact ? 'Clôture' : 'Date limite'} le{' '}
        {formatDateTime(tournament.registration_deadline)}
      </span>
      {tournament.registration_deadline_passed ? (
        <Badge tone="warning" size="sm">
          Date limite passée
        </Badge>
      ) : (
        left && (
          <Badge tone="bright" size="sm">
            <span className="sr-only">Temps restant :</span>
            encore {left}
          </Badge>
        )
      )}
    </span>
  )
}

/**
 * A tournament as a fight-card ticket: the date stub (day in the fight face)
 * torn off by a dashed line, then the event. `footer` adds role-specific
 * lines (deadline, the coach's registrations).
 */
export function TournamentCard({ tournament, to, footer }) {
  const { day, month } = dateParts(tournament.starts_on)
  const registrations = tournament.counts.registrations

  return (
    <Link
      to={to}
      className={cn(
        'group glass-inset flex h-full overflow-hidden',
        'transition-colors duration-(--duration-fast) hover:bg-chalk/5',
      )}
    >
      <div
        aria-hidden="true"
        className="flex w-18 shrink-0 flex-col items-center justify-center gap-1 border-r-2 border-dashed border-hairline-strong px-2 py-4 sm:w-20"
      >
        <span className="font-fight text-4xl leading-none text-chalk tabular-nums">
          {day}
        </span>
        <span className="text-xs text-chalk-muted">{month}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-medium break-words text-chalk group-hover:underline">
            {tournament.name}
          </h3>
          <TournamentStamp
            status={tournament.status}
            label={tournament.status_label}
          />
        </div>
        <div className="flex flex-col gap-1 text-sm text-chalk-muted">
          <p className="flex items-center gap-1.5">
            <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="truncate">
              {tournament.discipline_label}, {tournament.city}
              {tournament.venue ? `, ${tournament.venue}` : ''}
            </span>
          </p>
          <p className="flex items-center gap-1.5">
            <CalendarDays aria-hidden="true" className="size-3.5 shrink-0" />
            {formatDateRange(tournament.starts_on, tournament.ends_on)}
          </p>
        </div>
        <dl className="mt-auto flex flex-wrap gap-x-5 gap-y-1 border-t border-hairline pt-3 text-sm">
          {[
            ['Inscrits', registrations.active],
            ['Catégories', tournament.counts.categories],
            ['Clubs', tournament.counts.clubs],
          ].map(([label, value]) => (
            <div key={label} className="flex items-baseline gap-1.5">
              <dd className="font-medium text-chalk tabular-nums">
                {formatNumber(value)}
              </dd>
              <dt className="text-xs text-chalk-muted">{label}</dt>
            </div>
          ))}
          {registrations.without_category > 0 && (
            <div className="flex items-center gap-1.5">
              <TriangleAlert
                aria-hidden="true"
                className="size-3.5 text-warning"
              />
              <dd className="font-medium text-chalk tabular-nums">
                {formatNumber(registrations.without_category)}
              </dd>
              <dt className="text-xs text-chalk-muted">sans catégorie</dt>
            </div>
          )}
        </dl>
        {footer}
      </div>
    </Link>
  )
}

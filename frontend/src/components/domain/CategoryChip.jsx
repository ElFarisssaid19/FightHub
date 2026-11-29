import { cn } from '../../lib/cn'
import { SEX } from '../../lib/domain'

/** "-60 kg" for an upper limit, "+91 kg" for the open class. */
function weightLabel(limit, open) {
  return `${open ? '+' : '-'}${limit} kg`
}

/**
 * Category label: "Cadets · M · -60 kg".
 *
 * @param {{ ageGroup: string, sex: 'male' | 'female', limit: number, open?: boolean, className?: string }} props
 */
export function CategoryChip({
  ageGroup,
  sex,
  limit,
  open = false,
  className,
}) {
  const weight = weightLabel(limit, open)

  return (
    <span
      className={cn(
        'glass-chip inline-flex h-7 shrink-0 items-center gap-1.5 px-3 text-xs font-medium whitespace-nowrap text-chalk tabular-nums',
        className,
      )}
    >
      <span aria-hidden="true">
        {ageGroup} · {SEX[sex].short} · {weight}
      </span>
      <span className="sr-only">
        {ageGroup}, {SEX[sex].label.toLowerCase()},{' '}
        {open ? 'plus de' : 'moins de'} {limit} kg
      </span>
    </span>
  )
}

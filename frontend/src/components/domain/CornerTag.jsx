import { cn } from '../../lib/cn'
import { CORNER } from '../../lib/domain'

/**
 * "Coin rouge" / "Coin bleu". The corner color is the swatch; the text stays
 * chalk for contrast.
 *
 * @param {{ corner: 'red' | 'blue', compact?: boolean, className?: string }} props
 */
export function CornerTag({ corner, compact = false, className }) {
  const label = CORNER[corner]

  return (
    <span
      className={cn(
        'glass-chip inline-flex shrink-0 items-center gap-1.5 font-medium whitespace-nowrap text-chalk',
        compact ? 'h-6 px-2 text-xs' : 'h-7 px-3 text-xs',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'size-2 rounded-full',
          corner === 'red' ? 'bg-corner-red' : 'bg-corner-blue',
        )}
      />
      {compact ? (
        <>
          <span aria-hidden="true">{corner === 'red' ? 'Rouge' : 'Bleu'}</span>
          <span className="sr-only">{label}</span>
        </>
      ) : (
        label
      )}
    </span>
  )
}

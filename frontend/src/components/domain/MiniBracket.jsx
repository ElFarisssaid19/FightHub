import { Crown } from 'lucide-react'
import { cn } from '../../lib/cn'

/**
 * @typedef {{ name: string, corner: 'red' | 'blue', winner?: boolean }} Slot
 * @typedef {{ id: string, slots: [Slot, Slot] }} Match
 */

function SlotRow({ slot }) {
  return (
    <li
      className={cn(
        'flex h-9 items-center gap-2 px-3 text-sm',
        slot.winner ? 'text-chalk' : 'text-chalk-muted',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'h-4 w-1 shrink-0 rounded-full',
          slot.corner === 'red' ? 'bg-corner-red' : 'bg-corner-blue',
        )}
      />
      <span className="truncate">{slot.name}</span>
      {slot.winner && <span className="sr-only"> (qualifié)</span>}
    </li>
  )
}

function MatchBox({ match, label }) {
  return (
    <ol
      aria-label={label}
      className="glass-inset divide-y divide-hairline overflow-hidden rounded-sm!"
    >
      {match.slots.map((slot) => (
        <SlotRow key={slot.name} slot={slot} />
      ))}
    </ol>
  )
}

/**
 * Compact single-elimination view: two semi-finals feeding a final.
 * A static preview for the landing; the full bracket comes in Phase 5.
 *
 * @param {{ semis: [Match, Match], champion: string, className?: string }} props
 */
export function MiniBracket({ semis, champion, className }) {
  return (
    <div
      className={cn(
        'grid grid-cols-[minmax(0,1fr)_1.25rem_minmax(0,0.9fr)] items-center',
        className,
      )}
    >
      <div className="flex flex-col gap-4">
        <MatchBox match={semis[0]} label="Demi-finale 1" />
        <MatchBox match={semis[1]} label="Demi-finale 2" />
      </div>
      <div
        aria-hidden="true"
        className="flex h-full flex-col justify-center py-[18%]"
      >
        <div className="h-full w-full rounded-r-sm border-y border-r border-hairline-strong" />
      </div>
      <div className="flex flex-col gap-2 pl-2">
        <span className="text-xs text-chalk-muted">Finale</span>
        <div className="glass-inset flex items-center gap-2 rounded-sm! px-3 py-2.5">
          <Crown aria-hidden="true" className="size-4 shrink-0 text-gold" />
          <span className="truncate font-fight text-lg text-gold">
            {champion}
          </span>
          <span className="sr-only"> : vainqueur du tableau</span>
        </div>
      </div>
    </div>
  )
}

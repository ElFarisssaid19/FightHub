import { Crown } from 'lucide-react'
import { cn } from '../../lib/cn'
import { formatWeight } from '../../lib/format'
import { BOUT_METHOD, CORNER } from '../../lib/domain'
import { Reveal } from '../motion/Reveal'
import { StatusBadge } from '../ui/Badge'
import { GlassPanel } from '../ui/GlassPanel'
import { Stamp } from '../ui/Stamp'

/**
 * @typedef {object} BoutFighter
 * @property {string} name
 * @property {string} club
 * @property {number} [weight] official weigh-in, kg
 */

function Corner({ corner, fighter, outcome, align, hero }) {
  const isWinner = outcome === 'winner'
  const isLoser = outcome === 'loser'
  // On liquid glass only chalk text is AA: the corner color moves to the bar.
  const cornerText = hero
    ? 'text-chalk'
    : corner === 'red'
      ? 'text-corner-red-text'
      : 'text-corner-blue-text'

  return (
    <div
      className={cn(
        'relative flex min-w-0 flex-col gap-1 py-1 pl-4',
        align === 'end' && '@md:items-end @md:pr-4 @md:pl-0 @md:text-right',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-y-0 left-0 rounded-full',
          hero ? 'w-1.5' : 'w-1',
          corner === 'red' ? 'bg-corner-red' : 'bg-corner-blue',
          align === 'end' && '@md:right-0 @md:left-auto',
          isLoser && 'opacity-50',
        )}
      />
      <span className={cn('text-xs font-medium', cornerText)}>
        {CORNER[corner]}
      </span>
      <span
        className={cn(
          'flex items-center gap-2',
          align === 'end' && '@md:flex-row-reverse',
        )}
      >
        <span
          className={cn(
            'font-fight break-words',
            hero
              ? 'text-4xl @md:text-5xl @2xl:text-6xl'
              : 'text-2xl @lg:text-3xl',
            isWinner
              ? 'text-gold'
              : isLoser && !hero
                ? 'text-chalk-muted'
                : 'text-chalk',
          )}
        >
          {fighter.name}
        </span>
        {isWinner && (
          <Crown aria-hidden="true" className="size-5 shrink-0 text-gold" />
        )}
      </span>
      <span
        className={cn(
          'flex min-w-0 flex-wrap items-baseline gap-x-3 text-sm',
          hero ? 'text-chalk' : 'text-chalk-muted',
          align === 'end' && '@md:justify-end',
        )}
      >
        <span className="truncate">{fighter.club}</span>
        {fighter.weight != null && (
          <span className="text-chalk tabular-nums">
            <span className="sr-only">Pesée : </span>
            {formatWeight(fighter.weight)}
          </span>
        )}
      </span>
    </div>
  )
}

function EmptyCorner({ align }) {
  return (
    <div
      className={cn(
        'flex min-h-20 flex-col justify-center gap-1 rounded-sm border border-dashed border-hairline-strong px-4 py-3',
        align === 'end' && '@md:items-end @md:text-right',
      )}
    >
      <span className="text-xs font-medium text-chalk-muted">
        {CORNER.blue}
      </span>
      <span className="text-sm text-chalk-muted">Pas d’adversaire</span>
    </div>
  )
}

/**
 * One bout: red corner vs blue corner. Winner in gold with the method stamp;
 * a bye (exempt) shows an empty blue corner. Adapts to its container width
 * (stacked when narrow, face to face when wide), so the Phase 5 bracket can
 * reuse it.
 *
 * `hero`: the big liquid lens of the landing (fight-poster names, the arena
 * lights refracting through its edges, white text only).
 *
 * @param {{
 *   red: BoutFighter,
 *   blue?: BoutFighter | null,
 *   status?: 'pending' | 'completed' | 'bye',
 *   winner?: 'red' | 'blue' | null,
 *   method?: keyof typeof BOUT_METHOD,
 *   number?: number,
 *   round?: string,
 *   category?: React.ReactNode,
 *   surface?: 1 | 2,
 *   hero?: boolean,
 *   interactive?: boolean,
 *   className?: string,
 * }} props
 */
export function BoutCard({
  red,
  blue = null,
  status = 'pending',
  winner = null,
  method,
  number,
  round,
  category,
  surface = 2,
  hero = false,
  interactive = false,
  className,
}) {
  const isBye = status === 'bye' || !blue
  const effectiveWinner = isBye ? 'red' : winner
  const outcomeOf = (corner) =>
    !effectiveWinner ? null : effectiveWinner === corner ? 'winner' : 'loser'

  const title = number ? `Combat ${number}` : 'Combat'
  const winnerName = effectiveWinner === 'red' ? red.name : blue?.name
  const summary = isBye
    ? `${red.name} est exempt et passe au tour suivant.`
    : effectiveWinner
      ? `Vainqueur : ${winnerName} (${CORNER[effectiveWinner].toLowerCase()})${method ? `, par ${BOUT_METHOD[method].label}` : ''}.`
      : 'Combat à disputer.'

  return (
    <GlassPanel
      as="article"
      level={surface}
      material={hero ? 'liquid' : 'frost'}
      shape={hero ? 36 : undefined}
      interactive={interactive}
      aria-label={[title, round].filter(Boolean).join(', ')}
      className={cn(
        '@container flex flex-col',
        hero ? 'gap-8 rounded-lens p-6 sm:p-8' : 'gap-4 p-4 sm:p-5',
        className,
      )}
    >
      <Reveal className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-chalk tabular-nums">
            {title}
          </span>
          {round && (
            <span
              className={cn(
                'text-sm',
                hero ? 'text-chalk' : 'text-chalk-muted',
              )}
            >
              {round}
            </span>
          )}
          {category}
        </div>
        <div className="flex items-center gap-2">
          {isBye ? (
            <Stamp tone="info" size="sm">
              Exempt
            </Stamp>
          ) : effectiveWinner && method ? (
            <Stamp tone="gold" size="sm">
              {BOUT_METHOD[method].short}
            </Stamp>
          ) : (
            <StatusBadge type="bout" status={status} size="sm" />
          )}
        </div>
      </Reveal>

      <Reveal className="grid grid-cols-1 items-center gap-2 @md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @md:gap-4">
        <Corner
          corner="red"
          fighter={red}
          outcome={outcomeOf('red')}
          align="start"
          hero={hero}
        />
        <span
          aria-hidden="true"
          className={cn(
            'flex items-center gap-3 pl-4 font-fight @md:px-1',
            hero
              ? 'text-3xl text-chalk @md:text-6xl'
              : 'text-xl text-chalk-faint @md:text-3xl',
          )}
        >
          VS
          <span className="h-px flex-1 bg-hairline @md:hidden" />
        </span>
        {blue ? (
          <Corner
            corner="blue"
            fighter={blue}
            outcome={outcomeOf('blue')}
            align="end"
            hero={hero}
          />
        ) : (
          <EmptyCorner align="end" />
        )}
      </Reveal>

      <p className="sr-only">{summary}</p>
    </GlassPanel>
  )
}

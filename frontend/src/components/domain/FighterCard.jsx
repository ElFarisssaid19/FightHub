import { cn } from '../../lib/cn'
import { FIGHTER_LEVEL } from '../../lib/domain'
import { Reveal } from '../motion/Reveal'
import { Avatar } from '../ui/Avatar'
import { CountUp } from '../ui/CountUp'
import { GlassPanel } from '../ui/GlassPanel'
import { CornerTag } from './CornerTag'

/**
 * Fighter profile card: photo or initials, name in the fight face, club, age,
 * weight, level and record (victoires-défaites-nuls).
 *
 * @param {{
 *   name: string,
 *   club: string,
 *   age: number,
 *   weight: number,
 *   level: 'beginner' | 'intermediate' | 'advanced',
 *   record: { wins: number, losses: number, draws: number },
 *   photo?: string,
 *   corner?: 'red' | 'blue',
 *   stamp?: React.ReactNode,
 *   surface?: 1 | 2,
 *   interactive?: boolean,
 *   className?: string,
 * }} props
 */
export function FighterCard({
  name,
  club,
  age,
  weight,
  level,
  record,
  photo,
  corner,
  stamp,
  interactive = false,
  surface = 2,
  className,
}) {
  const recordParts = [
    { key: 'wins', short: 'V', label: 'victoires', value: record.wins },
    { key: 'losses', short: 'D', label: 'défaites', value: record.losses },
    { key: 'draws', short: 'N', label: 'nuls', value: record.draws },
  ]

  return (
    <GlassPanel
      as="article"
      level={surface}
      interactive={interactive}
      aria-label={name}
      className={cn('flex flex-col gap-5 p-5', className)}
    >
      <Reveal className="flex items-start gap-4">
        <Avatar name={name} src={photo} size="lg" ring={corner} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h3 className="font-fight text-2xl break-words text-chalk">{name}</h3>
          <p className="truncate text-sm text-chalk-muted">{club}</p>
          {stamp && <div className="pt-1">{stamp}</div>}
        </div>
        {corner && <CornerTag corner={corner} compact />}
      </Reveal>

      <Reveal as="dl" className="grid grid-cols-3 gap-2 text-sm">
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-chalk-muted">Âge</dt>
          <dd className="font-medium text-chalk tabular-nums">
            <CountUp value={age} suffix=" ans" />
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-chalk-muted">Poids</dt>
          <dd className="font-medium text-chalk tabular-nums">
            <CountUp value={weight} decimals={1} suffix=" kg" />
          </dd>
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-xs text-chalk-muted">Niveau</dt>
          <dd className="truncate font-medium text-chalk">
            {FIGHTER_LEVEL[level]}
          </dd>
        </div>
      </Reveal>

      <Reveal className="flex items-end justify-between gap-3 border-t border-hairline pt-4">
        <p className="text-xs text-chalk-muted">Palmarès</p>
        <dl className="flex items-end gap-1" aria-label="Palmarès">
          {recordParts.map((part, index) => (
            <div key={part.key} className="flex items-end gap-1">
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className="pb-4 font-fight text-2xl text-chalk-faint"
                >
                  -
                </span>
              )}
              <div className="flex flex-col items-center">
                <dd className="font-fight text-3xl text-chalk">
                  <CountUp value={part.value} />
                </dd>
                <dt className="text-xs text-chalk-muted">
                  <abbr title={part.label} className="no-underline">
                    {part.short}
                  </abbr>
                </dt>
              </div>
            </div>
          ))}
        </dl>
      </Reveal>
    </GlassPanel>
  )
}

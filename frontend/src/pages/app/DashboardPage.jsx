import { Plus } from 'lucide-react'
import { useState } from 'react'
import { AreaChart } from '../../components/charts/AreaChart'
import { Donut } from '../../components/charts/Donut'
import { RadialProgress } from '../../components/charts/RadialProgress'
import { BoutCard } from '../../components/domain/BoutCard'
import { CategoryChip } from '../../components/domain/CategoryChip'
import { Reveal } from '../../components/motion/Reveal'
import { StatusBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { PageHeader } from '../../components/ui/PageHeader'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { StatCard } from '../../components/ui/StatCard'
import {
  DEMO_BOUTS,
  DEMO_CORNER_WINS,
  DEMO_DISCIPLINES,
  DEMO_REGISTRATIONS,
  DEMO_STATS,
  DEMO_TITLES,
} from '../../features/demo/fixtures'
import { cn } from '../../lib/cn'

const PERIODS = [
  { value: '10', label: '10 semaines' },
  { value: '6', label: '6 semaines' },
]

/** Placeholder dashboard (fake data) laid out like the final one. */
export function DashboardPage() {
  const [period, setPeriod] = useState('10')
  const weeks = Number(period)
  const labels = DEMO_REGISTRATIONS.labels.slice(-weeks)
  const values = DEMO_REGISTRATIONS.values.slice(-weeks)
  const total = values.reduce((sum, v) => sum + v, 0)
  const [red, blue] = DEMO_CORNER_WINS

  return (
    <>
      <PageHeader
        title="Tableau de bord"
        meta={<StatusBadge type="tournament" status="weigh_in" />}
        description="Open de Marrakech, 14 décembre. Données fictives en attendant les vraies inscriptions."
        primaryAction={{
          label: 'Nouveau tournoi',
          icon: Plus,
          to: '/app/tournois',
        }}
      />

      {/* Key figures: one strip, divided by hairlines (not four cards). */}
      <GlassPanel
        as="section"
        aria-label="Chiffres clés"
        className="grid grid-cols-2 overflow-hidden xl:grid-cols-4"
      >
        {DEMO_STATS.map(({ id, ...stat }, index) => (
          <StatCard
            key={id}
            level={0}
            className={cn(
              'border-hairline',
              index % 2 === 0 && 'border-r',
              index < 2 && 'border-b xl:border-b-0',
              index === 1 && 'xl:border-r',
              index === 2 && 'xl:border-r',
            )}
            {...stat}
          />
        ))}
      </GlassPanel>

      <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-3">
        <GlassPanel className="p-5 sm:p-6 lg:col-span-2">
          <Reveal>
            <AreaChart
              title="Inscriptions par semaine"
              seriesLabel="Inscriptions"
              labels={labels}
              values={values}
              summary={`${total} inscriptions sur les ${weeks} dernières semaines, de ${values[0]} la première semaine à ${values[values.length - 1]} la dernière.`}
              actions={
                <SegmentedControl
                  label="Période"
                  size="sm"
                  options={PERIODS}
                  value={period}
                  onChange={setPeriod}
                />
              }
            />
          </Reveal>
        </GlassPanel>
        <GlassPanel className="p-5 sm:p-6">
          <Reveal>
            <Donut
              title="Victoires par coin"
              centerLabel="combats"
              segments={DEMO_CORNER_WINS}
              summary={`${red.value + blue.value} combats terminés : ${red.value} victoires pour le coin rouge, ${blue.value} pour le coin bleu.`}
            />
          </Reveal>
        </GlassPanel>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-3">
        <GlassPanel
          as="section"
          aria-labelledby="prochains-combats"
          className="flex flex-col gap-4 p-4 sm:p-6 lg:col-span-2"
        >
          <Reveal className="flex items-center justify-between gap-3">
            <h2 id="prochains-combats" className="text-lg text-chalk">
              Prochains combats
            </h2>
            <Button to="/app/tournois" variant="ghost" size="sm">
              Voir le tableau
            </Button>
          </Reveal>
          <div className="grid grid-cols-1 gap-3">
            {DEMO_BOUTS.map(({ id, category, ...bout }) => (
              <BoutCard
                key={id}
                {...bout}
                category={<CategoryChip {...category} />}
              />
            ))}
          </div>
        </GlassPanel>

        <div className="flex flex-col gap-5 sm:gap-6">
          <GlassPanel className="p-5 sm:p-6">
            <Reveal>
              <Donut
                title="Combattants par discipline"
                centerLabel="combattants"
                segments={DEMO_DISCIPLINES}
                summary="214 combattants : 118 en kickboxing, 61 en K-1 et 35 en muay-thaï et MMA."
              />
            </Reveal>
          </GlassPanel>
          <GlassPanel className="flex items-center gap-5 p-5 sm:p-6">
            <Reveal>
              <RadialProgress
                value={DEMO_TITLES.awarded}
                max={DEMO_TITLES.total}
                label="Titres attribués"
                tone="gold"
              />
            </Reveal>
            <Reveal as="p" className="text-sm text-chalk-muted">
              Champions connus dans {DEMO_TITLES.awarded} catégories sur{' '}
              {DEMO_TITLES.total}. Les finales restantes se disputent samedi.
            </Reveal>
          </GlassPanel>
        </div>
      </div>
    </>
  )
}

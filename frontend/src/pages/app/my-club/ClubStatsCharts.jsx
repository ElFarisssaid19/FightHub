import { AreaChart } from '../../../components/charts/AreaChart'
import { Donut } from '../../../components/charts/Donut'
import { Reveal } from '../../../components/motion/Reveal'
import { formatNumber } from '../../../lib/format'

const plural = (count, one, many) =>
  `${formatNumber(count)} ${count > 1 ? many : one}`

/** "Débutant : 8, Intermédiaire : 5, Avancé : 2." */
function breakdown(entries) {
  return `${entries.map((entry) => `${entry.label} : ${formatNumber(entry.count)}`).join(', ')}.`
}

/**
 * The coach's active fighters by level and by sex (donuts) and by age group
 * (age groups of the default category preset, in age order).
 *
 * @param {{ stats: { active: number, by_sex: object[], by_level: object[], by_age_group: object[] } }} props
 */
export function ClubStatsCharts({ stats }) {
  const levelSegments = stats.by_level.map((level) => ({
    id: level.value,
    label: level.label,
    value: level.count,
  }))
  const sexSegments = stats.by_sex.map((sex) => ({
    id: sex.value,
    label: sex.label,
    value: sex.count,
  }))
  const groups = stats.by_age_group.filter(
    (group) => group.key !== 'other' || group.count > 0,
  )
  const labelOf = (group) =>
    group.age_min === null
      ? group.label
      : `${group.label} (${group.age_min}-${group.age_max})`
  const busiest = [...groups].sort((a, b) => b.count - a.count)[0]

  return (
    <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-2">
      <Reveal className="glass-inset p-5">
        <Donut
          title="Fighters par niveau"
          centerLabel="actifs"
          segments={levelSegments}
          summary={`${plural(stats.active, 'combattant actif', 'combattants actifs')}. ${breakdown(stats.by_level)}`}
        />
      </Reveal>
      <Reveal className="glass-inset p-5">
        <Donut
          title="Fighters par sexe"
          centerLabel="actifs"
          segments={sexSegments}
          summary={breakdown(stats.by_sex)}
        />
      </Reveal>
      <Reveal className="glass-inset p-5 lg:col-span-2">
        <AreaChart
          title="Fighters par catégorie d’âge"
          seriesLabel="Combattants"
          labels={groups.map((group) => group.label)}
          values={groups.map((group) => group.count)}
          summary={
            stats.active === 0
              ? 'Aucun combattant actif.'
              : `La catégorie la plus fournie est ${labelOf(busiest)} avec ${plural(busiest.count, 'combattant', 'combattants')}.`
          }
        />
      </Reveal>
    </div>
  )
}

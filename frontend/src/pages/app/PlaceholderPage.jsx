import { Reveal } from '../../components/motion/Reveal'
import { EmptyState } from '../../components/ui/EmptyState'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { PageHeader } from '../../components/ui/PageHeader'

/**
 * Screen planned for a later phase.
 *
 * @param {{ title: string, description: string, icon: React.ComponentType<any>, phase: string, emptyTitle: string }} props
 */
export function PlaceholderPage({
  title,
  description,
  icon,
  phase,
  emptyTitle,
}) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <GlassPanel>
        <Reveal>
          <EmptyState
            icon={icon}
            title={emptyTitle}
            description={`Cet écran arrive à la ${phase}.`}
          />
        </Reveal>
      </GlassPanel>
    </>
  )
}

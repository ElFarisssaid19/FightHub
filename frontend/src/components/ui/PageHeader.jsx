import * as m from 'motion/react-m'
import { cn } from '../../lib/cn'
import { useMotionPreset } from '../../lib/motion'
import { Reveal } from '../motion/Reveal'
import { usePageActionSlot, useRegisterPageAction } from '../layout/pageAction'
import { Button } from './Button'

/**
 * Title of a page: a clear-frosted plate (text never sits on the bare photo,
 * it would fail contrast under the arena lights) with the h1, an optional
 * description and meta, and the page's main action as a red liquid button
 * floating beside it.
 *
 * In the app area the main action (`primaryAction`) also becomes the
 * floating action button on phones (the desktop button then hides below lg).
 *
 * @param {{
 *   title: string,
 *   description?: React.ReactNode,
 *   meta?: React.ReactNode,
 *   primaryAction?: { label: string, icon?: React.ComponentType<any>, to?: string, onClick?: () => void },
 *   actions?: React.ReactNode,
 *   className?: string,
 * }} props
 */
export function PageHeader({
  title,
  description,
  meta,
  primaryAction,
  actions,
  className,
}) {
  const { panel } = useMotionPreset()
  const slot = usePageActionSlot()
  useRegisterPageAction(primaryAction)

  return (
    <header
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <m.div
        variants={panel}
        className="glass-frost flex min-w-0 flex-col gap-2 px-5 py-4 sm:px-6 sm:py-5"
      >
        {meta && (
          <Reveal className="flex flex-wrap items-center gap-2">{meta}</Reveal>
        )}
        <Reveal as="h1" className="text-2xl text-chalk sm:text-3xl">
          {title}
        </Reveal>
        {description && (
          <Reveal
            as="p"
            className="max-w-2xl text-sm text-chalk-muted sm:text-base"
          >
            {description}
          </Reveal>
        )}
      </m.div>
      {(primaryAction || actions) && (
        <Reveal className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
          {primaryAction && (
            <span className={slot ? 'hidden lg:inline-flex' : 'inline-flex'}>
              <Button
                icon={primaryAction.icon}
                to={primaryAction.to}
                onClick={primaryAction.onClick}
                refract
              >
                {primaryAction.label}
              </Button>
            </span>
          )}
        </Reveal>
      )}
    </header>
  )
}

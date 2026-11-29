import { useId } from 'react'
import { cn } from '../../lib/cn'

/**
 * Accessible wrapper of every chart: <figure> with a visible title and a text
 * summary (screen readers read the summary instead of the SVG geometry).
 *
 * `children` receives the ids to put on the SVG: `aria-labelledby`.
 */
export function ChartFrame({
  title,
  summary,
  summaryVisible = false,
  titleHidden = false,
  actions,
  legend,
  className,
  frameRef,
  children,
}) {
  const id = useId()
  const titleId = `${id}-title`
  const summaryId = `${id}-summary`

  return (
    <figure
      ref={frameRef}
      className={cn('flex min-w-0 flex-col gap-3', className)}
    >
      {(!titleHidden || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <figcaption
            id={titleId}
            className={cn(
              'text-sm font-medium text-chalk',
              titleHidden && 'sr-only',
            )}
          >
            {title}
          </figcaption>
          {actions}
        </div>
      )}
      {titleHidden && !actions && (
        <figcaption id={titleId} className="sr-only">
          {title}
        </figcaption>
      )}
      {children({ labelledBy: `${titleId} ${summaryId}` })}
      {legend}
      <p
        id={summaryId}
        className={cn(summaryVisible ? 'text-xs text-chalk-muted' : 'sr-only')}
      >
        {summary}
      </p>
    </figure>
  )
}

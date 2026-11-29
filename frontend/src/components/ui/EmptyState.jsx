import { cn } from '../../lib/cn'

/**
 * Empty list or screen: say what is missing and offer the next action.
 *
 * @param {{ icon?: React.ComponentType<any>, title: string, description?: string, action?: React.ReactNode, className?: string }} props
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 px-6 py-12 text-center',
        className,
      )}
    >
      {Icon && (
        <span className="glass-chip mb-1 inline-flex size-14 items-center justify-center">
          <Icon aria-hidden="true" className="size-6 text-chalk-muted" />
        </span>
      )}
      <h3 className="text-lg text-chalk">{title}</h3>
      {description && (
        <p className="max-w-sm text-sm text-chalk-muted">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

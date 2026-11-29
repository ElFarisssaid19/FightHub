import { cn } from '../../lib/cn'

/**
 * Glass shimmer placeholder (static with reduced motion). Decorative: put an
 * accessible loading message next to it (e.g. a Spinner with a label).
 */
export function Skeleton({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn('block h-4 shimmer rounded-sm', className)}
    />
  )
}

/** Several text lines, the last one shorter. */
export function SkeletonText({ lines = 3, className }) {
  return (
    <span aria-hidden="true" className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton
          key={index}
          className={index === lines - 1 && lines > 1 ? 'w-3/5' : 'w-full'}
        />
      ))}
    </span>
  )
}

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../lib/cn'
import { Button } from './Button'

/** Page numbers to show: first, last, current ± 1, with gaps as null. */
function pageWindow(page, pageCount) {
  const pages = new Set([1, pageCount, page - 1, page, page + 1])
  const sorted = [...pages]
    .filter((p) => p >= 1 && p <= pageCount)
    .sort((a, b) => a - b)

  return sorted.flatMap((p, index) =>
    index > 0 && p - sorted[index - 1] > 1 ? [null, p] : [p],
  )
}

/**
 * @param {{ page: number, pageCount: number, onPageChange: (page: number) => void, className?: string }} props
 */
export function Pagination({ page, pageCount, onPageChange, className }) {
  if (pageCount <= 1) return null

  return (
    <nav
      aria-label="Pagination"
      className={cn('flex items-center gap-1', className)}
    >
      <Button
        variant="ghost"
        size="sm"
        icon={ChevronLeft}
        iconOnly
        label="Page précédente"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      />
      <p className="px-2 text-sm text-chalk-muted tabular-nums sm:hidden">
        Page {page} sur {pageCount}
      </p>
      <ul className="hidden items-center gap-1 sm:flex">
        {pageWindow(page, pageCount).map((p, index) =>
          p === null ? (
            <li
              key={`gap-${index}`}
              aria-hidden="true"
              className="px-1 text-chalk-muted"
            >
              …
            </li>
          ) : (
            <li key={p}>
              <button
                type="button"
                aria-current={p === page ? 'page' : undefined}
                aria-label={`Page ${p}`}
                onClick={() => onPageChange(p)}
                className={cn(
                  'inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-sm tabular-nums',
                  'transition-colors duration-(--duration-fast) ease-glass',
                  p === page
                    ? 'bg-chalk font-semibold text-ink'
                    : 'text-chalk-muted hover:bg-chalk/10 hover:text-chalk',
                )}
              >
                {p}
              </button>
            </li>
          ),
        )}
      </ul>
      <Button
        variant="ghost"
        size="sm"
        icon={ChevronRight}
        iconOnly
        label="Page suivante"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
      />
    </nav>
  )
}

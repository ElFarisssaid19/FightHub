import { cn } from '../../lib/cn'

/**
 * Shared look of text controls: a dark inset well inside the glass, so the
 * value, the placeholder (muted) and the caret stay AA on any surface.
 */
export const fieldClasses = cn(
  'w-full rounded-field border border-hairline-strong bg-night/35 text-base text-chalk placeholder:text-chalk-muted sm:text-sm',
  'shadow-[inset_0_1px_2px_rgb(0_0_0/0.35)]',
  'transition-[border-color,background-color] duration-(--duration-fast) ease-glass',
  'hover:border-chalk-faint focus-visible:border-chalk/60',
  'aria-invalid:border-danger aria-invalid:hover:border-danger',
  'disabled:cursor-not-allowed disabled:opacity-50',
  'reduce-transparency:bg-solid-1',
)

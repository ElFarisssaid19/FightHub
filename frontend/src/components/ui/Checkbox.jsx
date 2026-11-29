import { Check } from 'lucide-react'
import { useId } from 'react'
import { cn } from '../../lib/cn'

/**
 * Native checkbox with a glass box and a néon checked state.
 *
 * @param {{ label: React.ReactNode, description?: string, className?: string } & React.InputHTMLAttributes<HTMLInputElement>} props
 */
export function Checkbox({ label, description, className, id, ref, ...props }) {
  const autoId = useId()
  const inputId = id ?? `checkbox-${autoId}`
  const descriptionId = description ? `${inputId}-description` : undefined

  return (
    <div className={cn('flex items-start gap-3', className)}>
      <span className="relative mt-0.5 inline-flex size-5 shrink-0">
        <input
          ref={ref}
          id={inputId}
          type="checkbox"
          aria-describedby={descriptionId}
          className={cn(
            'peer size-5 cursor-pointer appearance-none rounded-xs border border-hairline-strong bg-night/35',
            'transition-colors duration-(--duration-fast) ease-glass',
            'checked:border-chalk checked:bg-chalk hover:border-chalk-faint',
            'disabled:cursor-not-allowed disabled:opacity-50',
          )}
          {...props}
        />
        <Check
          aria-hidden="true"
          strokeWidth={3}
          className="pointer-events-none absolute inset-0.5 size-4 text-ink opacity-0 peer-checked:opacity-100"
        />
      </span>
      <span className="flex flex-col gap-0.5">
        <label htmlFor={inputId} className="cursor-pointer text-sm text-chalk">
          {label}
        </label>
        {description && (
          <span id={descriptionId} className="text-xs text-chalk-muted">
            {description}
          </span>
        )}
      </span>
    </div>
  )
}

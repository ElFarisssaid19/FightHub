import { CircleAlert } from 'lucide-react'
import { useId } from 'react'
import { cn } from '../../lib/cn'
import { FormFieldContext } from './formFieldContext'

/**
 * Label, hint and error around one control. The control (Input, Textarea,
 * Select...) picks up id, aria-describedby, aria-invalid and required from here.
 *
 * @param {{ label: string, hint?: string, error?: string, required?: boolean, id?: string, className?: string, children: React.ReactNode }} props
 */
export function FormField({
  label,
  hint,
  error,
  required = false,
  id,
  className,
  children,
}) {
  const autoId = useId()
  const fieldId = id ?? `field-${autoId}`
  const hintId = hint ? `${fieldId}-hint` : undefined
  const errorId = error ? `${fieldId}-error` : undefined

  return (
    <FormFieldContext
      value={{
        id: fieldId,
        describedBy: [hintId, errorId].filter(Boolean).join(' ') || undefined,
        invalid: Boolean(error),
        required,
      }}
    >
      <div className={cn('flex flex-col gap-2', className)}>
        <label
          htmlFor={fieldId}
          className="flex items-baseline gap-1 px-1 text-sm font-medium text-chalk"
        >
          {label}
          {required && (
            <>
              <span aria-hidden="true" className="text-chalk-soft">
                *
              </span>
              <span className="sr-only">(obligatoire)</span>
            </>
          )}
        </label>
        {children}
        {hint && (
          <p id={hintId} className="px-1 text-xs text-chalk-muted">
            {hint}
          </p>
        )}
        {error && (
          <p
            id={errorId}
            className="flex items-start gap-1.5 px-1 text-xs font-medium text-danger-text"
          >
            <CircleAlert
              aria-hidden="true"
              className="mt-px size-3.5 shrink-0"
            />
            {error}
          </p>
        )}
      </div>
    </FormFieldContext>
  )
}

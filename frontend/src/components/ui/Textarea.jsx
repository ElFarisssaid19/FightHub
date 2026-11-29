import { cn } from '../../lib/cn'
import { useFormFieldProps } from './formFieldContext'
import { fieldClasses } from './fieldStyles'

/** Multi-line text input. Wrap it in <FormField>. */
export function Textarea({ className, rows = 4, ref, ...props }) {
  const fieldProps = useFormFieldProps(props)

  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(
        fieldClasses,
        'block min-h-24 resize-y rounded-field! px-4 py-3 leading-relaxed',
        className,
      )}
      {...fieldProps}
    />
  )
}

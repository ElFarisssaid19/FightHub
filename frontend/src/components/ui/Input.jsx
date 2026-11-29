import { cn } from '../../lib/cn'
import { fieldClasses } from './fieldStyles'
import { useFormFieldProps } from './formFieldContext'

/**
 * Text input. Wrap it in <FormField> for the label, hint and error.
 *
 * `className` styles the wrapper, `inputClassName` the field itself.
 *
 * @param {{ icon?: React.ComponentType<any>, className?: string, inputClassName?: string } & React.InputHTMLAttributes<HTMLInputElement>} props
 */
export function Input({
  icon: Icon,
  className,
  inputClassName,
  type = 'text',
  ref,
  ...props
}) {
  const fieldProps = useFormFieldProps(props)

  return (
    <div className={cn('relative', className)}>
      {Icon && (
        <Icon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-chalk-muted"
        />
      )}
      <input
        ref={ref}
        type={type}
        className={cn(
          fieldClasses,
          'h-11 px-4',
          Icon && 'pl-10',
          inputClassName,
        )}
        {...fieldProps}
      />
    </div>
  )
}

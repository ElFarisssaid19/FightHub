import { ChevronDown } from 'lucide-react'
import { cn } from '../../lib/cn'
import { useFormFieldProps } from './formFieldContext'
import { fieldClasses } from './fieldStyles'

/**
 * Native select (best keyboard and screen reader support), glass styled.
 *
 * @param {{ options: { value: string, label: string, disabled?: boolean }[], placeholder?: string, className?: string } & React.SelectHTMLAttributes<HTMLSelectElement>} props
 */
export function Select({ options, placeholder, className, ref, ...props }) {
  const fieldProps = useFormFieldProps(props)

  return (
    <div className={cn('relative', className)}>
      <select
        ref={ref}
        className={cn(
          fieldClasses,
          'h-11 cursor-pointer appearance-none pr-10 pl-4',
        )}
        {...fieldProps}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            className="bg-solid-2 text-chalk"
          >
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-chalk-muted"
      />
    </div>
  )
}

import { createContext, useContext } from 'react'

/** @type {React.Context<null | { id: string, describedBy?: string, invalid: boolean, required: boolean }>} */
export const FormFieldContext = createContext(null)

/**
 * Props a control inherits from its <FormField> (id, aria-describedby,
 * aria-invalid, required). Explicit props on the control win.
 */
export function useFormFieldProps(props) {
  const field = useContext(FormFieldContext)
  if (!field) return props

  const describedBy = [field.describedBy, props['aria-describedby']]
    .filter(Boolean)
    .join(' ')

  return {
    ...props,
    id: props.id ?? field.id,
    required: props.required ?? field.required,
    'aria-invalid': props['aria-invalid'] ?? (field.invalid || undefined),
    'aria-describedby': describedBy || undefined,
  }
}

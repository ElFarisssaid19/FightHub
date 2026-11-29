import { useCallback, useState } from 'react'

/**
 * Controlled form values and per-field errors (client checks or the API 422
 * errors). Editing a field clears its error.
 *
 * `field(name)` gives `{ name, value, onChange }` for an Input.
 */
export function useFormState(initialValues) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})

  const setValue = useCallback((name, value) => {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => {
      if (!current[name]) return current
      const next = { ...current }
      delete next[name]
      return next
    })
  }, [])

  const field = (name) => ({
    name,
    value: values[name],
    onChange: (event) => setValue(name, event.target.value),
  })

  const reset = useCallback(
    (next = initialValues) => {
      setValues(next)
      setErrors({})
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial values only
    [],
  )

  return { values, setValue, errors, setErrors, field, reset }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** French message for a required field left empty, or null. */
export function requiredError(value, message) {
  return String(value ?? '').trim() === '' ? message : null
}

/** French message for an invalid e-mail address, or null. */
export function emailError(value) {
  if (String(value ?? '').trim() === '')
    return 'Saisissez votre adresse e-mail.'
  return EMAIL.test(String(value).trim())
    ? null
    : 'Saisissez une adresse e-mail valide, par exemple coach@club.ma.'
}

/** Keep only the fields that have an error. */
export function compactErrors(errors) {
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => Boolean(message)),
  )
}

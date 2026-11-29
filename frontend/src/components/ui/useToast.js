import { useContext } from 'react'
import { ToastContext } from './toastContext'

/**
 * `const { toast } = useToast()` then
 * `toast({ title: 'Combattant enregistré', tone: 'success' })`.
 */
export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast doit être utilisé dans <ToastProvider>.')
  }
  return context
}

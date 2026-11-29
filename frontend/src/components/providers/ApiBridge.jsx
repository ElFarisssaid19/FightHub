import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { ME_QUERY_KEY } from '../../features/auth/useAuth'
import { configureApiHandlers } from '../../lib/api'
import { useToast } from '../ui/useToast'

/**
 * Connects the Axios interceptors to the app: a 401 clears the current user
 * (the auth guard then sends the visitor to /login and remembers the page),
 * a 429 shows a French toast.
 */
export function ApiBridge() {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  useEffect(
    () =>
      configureApiHandlers({
        onUnauthorized: () => {
          if (queryClient.getQueryData(ME_QUERY_KEY)) {
            queryClient.setQueryData(ME_QUERY_KEY, null)
            toast({
              title: 'Session expirée',
              description: 'Reconnectez-vous pour continuer.',
              tone: 'warning',
            })
          }
        },
        onTooManyRequests: (message) =>
          toast({
            title: 'Trop de tentatives',
            description: message,
            tone: 'warning',
          }),
      }),
    [queryClient, toast],
  )

  return null
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchMe, login, logout, register } from './api'
import { clearSignedOut, markSignedOut } from './session'

export const ME_QUERY_KEY = ['auth', 'me']

/** The current user query (`data` is null when signed out). */
export function useMe() {
  return useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: fetchMe,
    staleTime: 5 * 60_000,
  })
}

/** The signed-in user (null when signed out or still loading). */
export function useCurrentUser() {
  return useMe().data ?? null
}

/** Store the user returned by login or register (guards react to it). */
function useSignIn(mutationFn) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: (user) => {
      clearSignedOut()
      queryClient.setQueryData(ME_QUERY_KEY, user)
    },
  })
}

export function useLogin() {
  return useSignIn(login)
}

export function useRegister() {
  return useSignIn(register)
}

/** Sign out, then forget every cached query of the previous user. */
export function useLogout() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      markSignedOut()
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== 'auth',
      })
      queryClient.setQueryData(ME_QUERY_KEY, null)
    },
  })
}

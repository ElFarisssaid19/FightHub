import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { checkInviteCode } from '../auth/api'
import {
  fetchClubOptions,
  fetchInviteCodes,
  generateInviteCodes,
  revokeInviteCode,
} from './api'

export const INVITE_CODES_KEY = ['invite-codes']
export const CLUB_OPTIONS_KEY = ['clubs', 'options']

/** Format of a complete code: FH-XXXX-XXXX. */
export const INVITE_CODE_PATTERN = /^FH-[A-Z0-9]{4}-[A-Z0-9]{4}$/

/**
 * Normalize what the user types into the FH-XXXX-XXXX shape: uppercase,
 * dashes added, other characters dropped ("fh7kq2m9xt" gives "FH-7KQ2-M9XT").
 */
export function formatInviteCode(raw = '') {
  let characters = raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (characters === 'F' || characters === 'FH') return characters
  if (characters.startsWith('FH')) characters = characters.slice(2)
  const body = characters.slice(0, 8)
  if (!body) return ''

  return `FH-${body.slice(0, 4)}${body.length > 4 ? `-${body.slice(4)}` : ''}`
}

export function useInviteCodes(filters) {
  return useQuery({
    queryKey: [...INVITE_CODES_KEY, 'list', filters],
    queryFn: () => fetchInviteCodes(filters),
    placeholderData: keepPreviousData,
  })
}

export function useClubOptions({ enabled = true } = {}) {
  return useQuery({
    queryKey: CLUB_OPTIONS_KEY,
    queryFn: fetchClubOptions,
    enabled,
  })
}

/** Public check of a complete code (no request while it is incomplete). */
export function useInviteCodeCheck(code) {
  return useQuery({
    queryKey: [...INVITE_CODES_KEY, 'check', code],
    queryFn: () => checkInviteCode(code),
    enabled: INVITE_CODE_PATTERN.test(code),
    retry: false,
    staleTime: 60_000,
  })
}

/** Codes, club options and dashboard figures change together. */
function useInvalidateCodes() {
  const queryClient = useQueryClient()

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: INVITE_CODES_KEY }),
      queryClient.invalidateQueries({ queryKey: CLUB_OPTIONS_KEY }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] }),
    ])
}

export function useGenerateInviteCodes() {
  const invalidate = useInvalidateCodes()
  return useMutation({ mutationFn: generateInviteCodes, onSuccess: invalidate })
}

export function useRevokeInviteCode() {
  const invalidate = useInvalidateCodes()
  return useMutation({ mutationFn: revokeInviteCode, onSuccess: invalidate })
}

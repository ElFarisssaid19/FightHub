import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  createClub,
  deactivateCoach,
  deleteClub,
  fetchClub,
  fetchClubs,
  fetchMyClub,
  fetchMyClubStats,
  reactivateCoach,
  updateClub,
  updateMyClub,
  uploadClubLogo,
  uploadMyClubLogo,
} from './api'

export const CLUBS_KEY = ['clubs']
export const MY_CLUB_KEY = ['my-club']

export function useClubs(filters) {
  return useQuery({
    queryKey: [...CLUBS_KEY, 'list', filters],
    queryFn: () => fetchClubs(filters),
    placeholderData: keepPreviousData,
  })
}

export function useClub(id) {
  return useQuery({
    queryKey: [...CLUBS_KEY, 'detail', String(id)],
    queryFn: () => fetchClub(id),
    enabled: Boolean(id),
    retry: false,
  })
}

/** Clubs (lists, details, select options), codes and dashboard figures. */
function useClubMutation(mutationFn) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: CLUBS_KEY }),
        queryClient.invalidateQueries({ queryKey: ['invite-codes'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] }),
      ]),
  })
}

export function useCreateClub() {
  return useClubMutation(createClub)
}

export function useUpdateClub() {
  return useClubMutation(updateClub)
}

export function useDeleteClub() {
  return useClubMutation(deleteClub)
}

export function useUploadClubLogo() {
  return useClubMutation(uploadClubLogo)
}

export function useDeactivateCoach() {
  return useClubMutation(deactivateCoach)
}

export function useReactivateCoach() {
  return useClubMutation(reactivateCoach)
}

export function useMyClub() {
  return useQuery({ queryKey: [...MY_CLUB_KEY, 'club'], queryFn: fetchMyClub })
}

export function useMyClubStats() {
  return useQuery({
    queryKey: [...MY_CLUB_KEY, 'stats'],
    queryFn: fetchMyClubStats,
  })
}

/** Store the fresh club returned by the API. */
function useMyClubMutation(mutationFn) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: (club) => {
      queryClient.setQueryData([...MY_CLUB_KEY, 'club'], club)
    },
  })
}

export function useUpdateMyClub() {
  return useMyClubMutation(updateMyClub)
}

export function useUploadMyClubLogo() {
  return useMyClubMutation(uploadMyClubLogo)
}

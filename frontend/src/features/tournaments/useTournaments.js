import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  createCategory,
  createTournament,
  deleteCategory,
  deleteTournament,
  disqualifyRegistration,
  fetchAdminRegistrations,
  fetchAdminTournament,
  fetchAdminTournaments,
  fetchCategoryPresets,
  fetchCoachTournament,
  fetchCoachTournaments,
  fetchWeighInProgress,
  generateCategories,
  keepRegistration,
  markAbsent,
  moveRegistration,
  registerFighters,
  reinstateRegistration,
  removeAdminRegistration,
  removeCoachRegistration,
  reorderCategories,
  transitionTournament,
  undoWeigh,
  updateAdminRegistration,
  updateCategory,
  updateCoachRegistration,
  updateTournament,
  weighRegistration,
} from './api'

export const TOURNAMENTS_KEY = ['tournaments']

export const tournamentKeys = {
  adminList: (filters) => [...TOURNAMENTS_KEY, 'admin', 'list', filters],
  adminDetail: (id) => [...TOURNAMENTS_KEY, 'admin', 'detail', String(id)],
  registrations: (id, filters) => [
    ...TOURNAMENTS_KEY,
    'admin',
    String(id),
    'registrations',
    ...(filters ? [filters] : []),
  ],
  progress: (id) => [...TOURNAMENTS_KEY, 'admin', String(id), 'progress'],
  presets: () => [...TOURNAMENTS_KEY, 'presets'],
  coachList: (filters) => [...TOURNAMENTS_KEY, 'coach', 'list', filters],
  coachDetail: (id) => [...TOURNAMENTS_KEY, 'coach', 'detail', String(id)],
}

/* Queries */

export function useAdminTournaments(filters, options = {}) {
  return useQuery({
    queryKey: tournamentKeys.adminList(filters),
    queryFn: () => fetchAdminTournaments(filters),
    placeholderData: keepPreviousData,
    ...options,
  })
}

export function useAdminTournament(id) {
  return useQuery({
    queryKey: tournamentKeys.adminDetail(id),
    queryFn: () => fetchAdminTournament(id),
    enabled: Boolean(id),
    retry: false,
  })
}

export function useCategoryPresets(options = {}) {
  return useQuery({
    queryKey: tournamentKeys.presets(),
    queryFn: fetchCategoryPresets,
    staleTime: Infinity,
    ...options,
  })
}

export function useAdminRegistrations(id, filters) {
  return useQuery({
    queryKey: tournamentKeys.registrations(id, filters),
    queryFn: () => fetchAdminRegistrations(id, filters),
    placeholderData: keepPreviousData,
  })
}

export function useWeighInProgress(id) {
  return useQuery({
    queryKey: tournamentKeys.progress(id),
    queryFn: () => fetchWeighInProgress(id),
  })
}

export function useCoachTournaments(filters, options = {}) {
  return useQuery({
    queryKey: tournamentKeys.coachList(filters),
    queryFn: () => fetchCoachTournaments(filters),
    placeholderData: keepPreviousData,
    ...options,
  })
}

export function useCoachTournament(id) {
  return useQuery({
    queryKey: tournamentKeys.coachDetail(id),
    queryFn: () => fetchCoachTournament(id),
    enabled: Boolean(id),
    retry: false,
  })
}

/* Mutations */

/**
 * Anything that changes a tournament, its categories or its registrations:
 * refresh every tournament query, the fighters' tournament lists and the
 * dashboard figures.
 */
function useTournamentMutation(mutationFn) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: TOURNAMENTS_KEY }),
        queryClient.invalidateQueries({
          queryKey: ['fighters', 'registrations'],
        }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] }),
      ]),
  })
}

export const useCreateTournament = () => useTournamentMutation(createTournament)
export const useUpdateTournament = () => useTournamentMutation(updateTournament)
export const useDeleteTournament = () => useTournamentMutation(deleteTournament)
export const useTransitionTournament = () =>
  useTournamentMutation(transitionTournament)

export const useCreateCategory = () => useTournamentMutation(createCategory)
export const useUpdateCategory = () => useTournamentMutation(updateCategory)
export const useDeleteCategory = () => useTournamentMutation(deleteCategory)
export const useGenerateCategories = () =>
  useTournamentMutation(generateCategories)
export const useReorderCategories = () =>
  useTournamentMutation(reorderCategories)

export const useRegisterFighters = () => useTournamentMutation(registerFighters)
export const useUpdateAdminRegistration = () =>
  useTournamentMutation(updateAdminRegistration)
export const useRemoveAdminRegistration = () =>
  useTournamentMutation(removeAdminRegistration)
export const useDisqualifyRegistration = () =>
  useTournamentMutation(disqualifyRegistration)
export const useReinstateRegistration = () =>
  useTournamentMutation(reinstateRegistration)
export const useUpdateCoachRegistration = () =>
  useTournamentMutation(updateCoachRegistration)
export const useRemoveCoachRegistration = () =>
  useTournamentMutation(removeCoachRegistration)

/**
 * Weigh-in actions keep the list where it is: the returned registration
 * replaces its row in every cached registrations page (a row that no longer
 * matches the filter stays visible until the filter changes, so the person at
 * the scale does not lose their place). Counts and progress refresh.
 */
function useWeighInMutation(mutationFn) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: (result, { tournamentId }) => {
      const registration = result?.registration ?? result
      if (registration?.id) {
        queryClient.setQueriesData(
          { queryKey: tournamentKeys.registrations(tournamentId) },
          (page) =>
            page?.data
              ? {
                  ...page,
                  data: page.data.map((row) =>
                    row.id === registration.id ? registration : row,
                  ),
                }
              : page,
        )
      }
    },
    onSettled: (_result, _error, { tournamentId }) =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: tournamentKeys.progress(tournamentId),
        }),
        queryClient.invalidateQueries({
          queryKey: tournamentKeys.adminDetail(tournamentId),
        }),
        queryClient.invalidateQueries({
          queryKey: [...TOURNAMENTS_KEY, 'admin', 'list'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['fighters', 'registrations'],
        }),
      ]),
  })
}

export const useWeigh = () => useWeighInMutation(weighRegistration)
export const useMoveRegistration = () => useWeighInMutation(moveRegistration)
export const useKeepRegistration = () => useWeighInMutation(keepRegistration)
export const useMarkAbsent = () => useWeighInMutation(markAbsent)
export const useUndoWeigh = () => useWeighInMutation(undoWeigh)
export const useWeighInDisqualify = () =>
  useWeighInMutation(disqualifyRegistration)
export const useWeighInReinstate = () =>
  useWeighInMutation(async (input) => (await reinstateRegistration(input)).data)

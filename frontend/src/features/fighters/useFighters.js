import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  archiveFighter,
  createFighter,
  fetchFighter,
  fetchFighterRegistrations,
  fetchFighters,
  restoreFighter,
  updateFighter,
  uploadFighterPhoto,
} from './api'

export const FIGHTERS_KEY = ['fighters']

export function useFighters(filters) {
  return useQuery({
    queryKey: [...FIGHTERS_KEY, 'list', filters],
    queryFn: () => fetchFighters(filters),
    placeholderData: keepPreviousData,
  })
}

export function useFighter(id) {
  return useQuery({
    queryKey: [...FIGHTERS_KEY, 'detail', String(id)],
    queryFn: () => fetchFighter(id),
    enabled: Boolean(id),
    retry: false,
  })
}

export function useFighterRegistrations(id) {
  return useQuery({
    queryKey: [...FIGHTERS_KEY, 'registrations', String(id)],
    queryFn: () => fetchFighterRegistrations(id),
    enabled: Boolean(id),
  })
}

/**
 * Fighter lists, the fighter, club figures and dashboards change together:
 * store the fresh fighter, refresh the rest.
 */
function useFighterMutation(mutationFn, toFighter = (result) => result) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: (result) => {
      const fighter = toFighter(result)
      if (fighter?.id) {
        queryClient.setQueryData(
          [...FIGHTERS_KEY, 'detail', String(fighter.id)],
          fighter,
        )
      }
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: [...FIGHTERS_KEY, 'list'] }),
        queryClient.invalidateQueries({ queryKey: ['my-club'] }),
        queryClient.invalidateQueries({ queryKey: ['clubs'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] }),
        // A new birth date or sex can change tournament categories.
        queryClient.invalidateQueries({ queryKey: ['tournaments'] }),
        queryClient.invalidateQueries({
          queryKey: [...FIGHTERS_KEY, 'registrations'],
        }),
      ])
    },
  })
}

export function useCreateFighter() {
  return useFighterMutation(createFighter)
}

/** Resolves with `{ fighter, categoryChanges }`. */
export function useUpdateFighter() {
  return useFighterMutation(updateFighter, (result) => result.fighter)
}

export function useUploadFighterPhoto() {
  return useFighterMutation(uploadFighterPhoto)
}

export function useArchiveFighter() {
  return useFighterMutation(archiveFighter)
}

export function useRestoreFighter() {
  return useFighterMutation(restoreFighter)
}

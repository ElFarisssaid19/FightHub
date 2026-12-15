import { vi } from 'vitest'

const EMPTY_PAGE = {
  data: [],
  meta: { current_page: 1, last_page: 1, total: 0 },
}

/**
 * Tournament list calls of the dashboards, answered with empty pages, for
 * tests that land on /app without the mock API (vi.mock factory part).
 */
export function emptyTournamentLists() {
  return {
    fetchAdminTournaments: vi.fn().mockResolvedValue({
      ...EMPTY_PAGE,
      status_counts: [],
    }),
    fetchCoachTournaments: vi.fn().mockResolvedValue(EMPTY_PAGE),
  }
}

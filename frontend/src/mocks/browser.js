/*
 * Development only: the mock API in a service worker (MSW), started by
 * src/main.jsx when VITE_API_MOCKS=true. Never imported by a production build.
 *
 * The mock reads the real session (GET /api/auth/me) and the real fighters
 * (GET /api/fighters/{id}) through `bypass()`, so roles, clubs and fighters
 * stay the real ones; only the Phase 4 data lives in memory (reset on reload).
 */
import { setupWorker } from 'msw/browser'
import { bypass } from 'msw/utils/bypass'
import { API_URL } from '../lib/api'
import { createDb } from './fixtures'
import { createHandlers } from './handlers'

const apiRequest = (path) =>
  new Request(`${API_URL}/api${path}`, {
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
  })

async function getJson(path) {
  const response = await fetch(bypass(apiRequest(path)))
  if (!response.ok) return null
  return (await response.json())?.data ?? null
}

export async function startMocking() {
  const db = createDb()
  const worker = setupWorker(
    ...createHandlers({
      db,
      apiUrl: API_URL,
      getUser: () => getJson('/auth/me'),
      getFighter: (id) => getJson(`/fighters/${id}`),
      forwardFighterUpdate: (request) => fetch(bypass(request)),
    }),
  )
  // Requests without a handler (login, fighters, clubs...) reach the real API.
  await worker.start({ onUnhandledFrame: 'bypass' })
  return worker
}

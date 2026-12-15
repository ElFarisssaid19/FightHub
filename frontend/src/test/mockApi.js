/*
 * The Phase 4 mock API (src/mocks) in the tests, with msw/node: the same
 * handlers and fixtures as in the browser. Call setupMockApi() at the top of a
 * test file; each test starts from fresh fixtures, signed out (set
 * `mockApi.user`), with the "real API" side (current user, the fighters the
 * user may see, fighter updates) faked here.
 */
import { http, HttpResponse } from 'msw/http'
import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach } from 'vitest'
import { API_URL } from '../lib/api'
import { CLUBS, createDb } from '../mocks/fixtures'
import { createHandlers } from '../mocks/handlers'
import { ATLAS, fighter, page } from './fixtures'

const CASA = {
  id: 3,
  name: 'Casa Kick Team',
  city: 'Casablanca',
  logo_url: null,
}

/** "Real" fighters (FighterResource) the composer and getFighter see. */
export function realFighters() {
  return [
    fighter({ id: 7 }),
    fighter({
      id: 8,
      first_name: 'Salma',
      last_name: 'Haddaoui',
      full_name: 'Salma Haddaoui',
      sex: 'female',
      sex_label: 'Féminin',
      birth_date: '2004-05-02',
      weight_kg: 55,
      license_number: 'LIC-008',
    }),
    fighter({
      id: 31,
      first_name: 'Adam',
      last_name: 'Benali',
      full_name: 'Adam Benali',
      birth_date: '2018-01-11',
      weight_kg: 31.4,
      license_number: null,
    }),
    fighter({
      id: 40,
      first_name: 'Rayan',
      last_name: 'Kabbaj',
      full_name: 'Rayan Kabbaj',
      club: CASA,
      weight_kg: 70,
      license_number: 'LIC-040',
    }),
  ]
}

export const mockApi = {
  db: null,
  user: null,
  fighters: [],
  /** Requests seen by the server: { method, url, body }. */
  requests: [],
}

const visibleTo = (user, f) =>
  user?.role === 'super_admin' || f.club.id === user?.club?.id

function testHandlers() {
  return [
    http.get(`${API_URL}/sanctum/csrf-cookie`, () => {
      return new HttpResponse(null, { status: 204 })
    }),
    http.get(`${API_URL}/api/admin/clubs/options`, () =>
      HttpResponse.json({
        data: CLUBS.map(({ id, name, city }) => ({ id, name, city })),
      }),
    ),
    // Phase 3 endpoint used by the registration composer.
    http.get(`${API_URL}/api/fighters`, ({ request }) => {
      const url = new URL(request.url)
      const search = (url.searchParams.get('search') ?? '').toLowerCase()
      const clubId = url.searchParams.get('club_id')
      const list = mockApi.fighters
        .filter((f) => visibleTo(mockApi.user, f) && !f.archived_at)
        .filter((f) => !search || f.full_name.toLowerCase().includes(search))
        .filter((f) => !clubId || String(f.club.id) === clubId)
      return HttpResponse.json(page(list))
    }),
    ...createHandlers({
      db: mockApi.db,
      apiUrl: API_URL,
      getUser: async () => mockApi.user,
      getFighter: async (id) => {
        const found = mockApi.fighters.find((f) => f.id === Number(id))
        return found && visibleTo(mockApi.user, found) ? found : null
      },
      forwardFighterUpdate: async (request) => {
        const id = Number(new URL(request.url).pathname.split('/').pop())
        const current = mockApi.fighters.find((f) => f.id === id)
        const body = await request.json()
        const updated = { ...current, ...body }
        updated.full_name = `${updated.first_name} ${updated.last_name}`
        mockApi.fighters = mockApi.fighters.map((f) =>
          f.id === id ? updated : f,
        )
        return HttpResponse.json({ data: updated })
      },
    }),
  ]
}

const server = setupServer()

server.events.on('request:start', async ({ request }) => {
  let body
  try {
    body = await request.clone().json()
  } catch {
    body = null
  }
  mockApi.requests.push({ method: request.method, url: request.url, body })
})

/** Register the mock server for the current test file. */
export function setupMockApi() {
  beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
  beforeEach(() => {
    mockApi.db = createDb()
    mockApi.user = null
    mockApi.fighters = realFighters()
    mockApi.requests = []
    server.resetHandlers(...testHandlers())
  })
  afterAll(() => server.close())
  return mockApi
}

export { server, ATLAS }

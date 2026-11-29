import { QueryClient } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createMemoryRouter, MemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AppProviders } from '../components/providers/AppProviders'
import { ME_QUERY_KEY } from '../features/auth/useAuth'
import { routes } from '../routes'

/**
 * Fresh QueryClient without retries (failures surface at once), with the
 * current user already known: `user` (null = signed out) is put in the cache
 * and never refetched, so guards and menus work without mocking /auth/me.
 * Pass `user: undefined` to let the app fetch it (mock features/auth/api).
 */
export function createTestQueryClient(options = {}) {
  const user = 'user' in options ? options.user : null
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  if (user !== undefined) {
    queryClient.setQueryDefaults(ME_QUERY_KEY, { staleTime: Infinity })
    queryClient.setQueryData(ME_QUERY_KEY, user)
  }
  return queryClient
}

/**
 * Render the app at a given URL.
 *
 * @param {string} [url]
 * @param {{ user?: object | null }} [options] the signed-in user (default: signed out)
 */
export function renderRoute(url = '/', options = {}) {
  const router = createMemoryRouter(routes, { initialEntries: [url] })
  const queryClient = createTestQueryClient(options)

  const result = render(
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>,
  )

  return { ...result, router, queryClient }
}

/** Render a single component with every provider and a memory router. */
export function renderWithProviders(ui, options = {}) {
  const queryClient = createTestQueryClient(options)

  const result = render(
    <AppProviders queryClient={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </AppProviders>,
  )

  return { ...result, queryClient }
}

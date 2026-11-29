import { QueryClient } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createMemoryRouter, MemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AppProviders } from '../components/providers/AppProviders'
import { routes } from '../routes'

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

/**
 * Render the app at a given URL with a fresh QueryClient (no retries,
 * so failed requests surface immediately in tests).
 *
 * @param {string} [url]
 * @param {{ role?: 'super_admin' | 'coach' }} [options]
 */
export function renderRoute(url = '/', { role = 'super_admin' } = {}) {
  const router = createMemoryRouter(routes, { initialEntries: [url] })

  const result = render(
    <AppProviders queryClient={createTestQueryClient()} role={role}>
      <RouterProvider router={router} />
    </AppProviders>,
  )

  return { ...result, router }
}

/** Render a single component with every provider and a memory router. */
export function renderWithProviders(ui, { role = 'super_admin' } = {}) {
  return render(
    <AppProviders queryClient={createTestQueryClient()} role={role}>
      <MemoryRouter>{ui}</MemoryRouter>
    </AppProviders>,
  )
}

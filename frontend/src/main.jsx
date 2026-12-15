import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AppProviders } from './components/providers/AppProviders'
import './index.css'
import { createQueryClient } from './lib/queryClient'
import { enableLiquid } from './lib/liquid/support'
import { routes } from './routes'

enableLiquid()

/*
 * Phase 4 mock API (MSW), development only, when VITE_API_MOCKS=true.
 * In a production build `import.meta.env.DEV` is the literal `false`: the
 * branch and its dynamic imports are dropped, MSW never reaches the bundle.
 * Resolves with the "Données simulées" badge, or null.
 */
async function enableMocking() {
  if (!import.meta.env.DEV || import.meta.env.VITE_API_MOCKS !== 'true') {
    return null
  }
  try {
    const [{ startMocking }, { MockBadge }] = await Promise.all([
      import('./mocks/browser'),
      import('./mocks/MockBadge'),
    ])
    await startMocking()
    return MockBadge
  } catch (error) {
    console.error('[FightHub] Le mock de l’API n’a pas démarré.', error)
    return null
  }
}

enableMocking().then((MockBadge) => {
  const queryClient = createQueryClient()
  const router = createBrowserRouter(routes)

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <AppProviders queryClient={queryClient}>
        <RouterProvider router={router} />
        {MockBadge && <MockBadge />}
      </AppProviders>
    </StrictMode>,
  )
})

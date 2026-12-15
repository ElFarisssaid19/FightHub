import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { msw } from 'msw/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Serves the MSW worker script during development only (Phase 4 mock
    // API, VITE_API_MOCKS=true). `apply: 'serve'`: nothing in production.
    { ...msw(), apply: 'serve' },
  ],
  server: {
    // Port 5173 is used by another project: keep FightHub on 5180 and fail
    // loudly instead of silently moving to another port (CORS/Sanctum
    // are configured for this exact origin).
    host: 'localhost',
    port: 5180,
    strictPort: true,
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          // React + React Router change rarely: keep them in their own
          // long-cached chunk instead of re-downloading them with every deploy.
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/,
            },
          ],
        },
      },
    },
  },
  preview: {
    host: 'localhost',
    port: 5180,
    strictPort: true,
  },
  test: {
    environment: 'jsdom',
    // The tests' page shares the API origin: jsdom applies CORS to the
    // responses of the MSW mock API (src/test/mockApi.js) like a browser
    // would to a real server, and the mock does not send CORS headers.
    environmentOptions: { jsdom: { url: 'http://localhost:8010/' } },
    setupFiles: ['./src/test/setup.js'],
    css: false,
    restoreMocks: true,
  },
})

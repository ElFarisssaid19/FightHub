import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Port 5173 is used by another project: keep FightHub on 5180 and fail
    // loudly instead of silently moving to another port (CORS/Sanctum
    // are configured for this exact origin).
    host: 'localhost',
    port: 5180,
    strictPort: true,
  },
  preview: {
    host: 'localhost',
    port: 5180,
    strictPort: true,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    css: false,
    restoreMocks: true,
  },
})

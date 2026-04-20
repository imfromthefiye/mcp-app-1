import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/** Keep this in sync with `src-tauri/tauri.conf.json` → `build.devUrl`. */
const DEV_PORT = 1420

export default defineConfig({
  plugins: [react()],
  server: {
    port: DEV_PORT,
    /** Fail fast if busy — avoids Vite jumping to 5174+ while Tauri still expects a fixed URL. */
    strictPort: true,
    /** Dev: browser calls `/api/*` on the Vite origin; forward to the Express API. */
    proxy: {
      '/api': {
        target: 'http://localhost:3849',
        changeOrigin: true,
      },
    },
  },
})

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Frontend is MIT-only (no occt-import-js in the browser bundle).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
    },
  },
})

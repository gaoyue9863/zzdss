import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteStaticCopy } from 'vite-plugin-static-copy'

// Keep LGPL occt-import-js as separately served, replaceable assets.
export default defineConfig({
  plugins: [
    react(),
    viteStaticCopy({
      targets: [
        {
          src: 'node_modules/occt-import-js/dist/occt-import-js.js',
          dest: 'occt',
        },
        {
          src: 'node_modules/occt-import-js/dist/occt-import-js.wasm',
          dest: 'occt',
        },
        {
          src: 'node_modules/occt-import-js/dist/license.occt.txt',
          dest: 'licenses',
        },
        {
          src: 'node_modules/occt-import-js/dist/license.occt-import-js.txt',
          dest: 'licenses',
        },
      ],
    }),
  ],
  server: {
    port: 5174,
    host: '0.0.0.0',
  },
  optimizeDeps: {
    exclude: ['occt-import-js'],
  },
})

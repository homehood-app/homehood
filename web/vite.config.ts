/// <reference types="vitest/config" />
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Where the dev server forwards /api. compose.yaml points it at the api service.
const apiTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:8000'

/**
 * Regenerates src/api/schema.d.ts whenever api/openapi.json changes, while the dev
 * server runs. With `make up`, the api-contract service rewrites that file on every
 * change to the API's code, so the web app's API types follow without a command.
 */
function apiTypes(): Plugin {
  const contract = fileURLToPath(new URL('../api/openapi.json', import.meta.url))

  return {
    name: 'homehood:api-types',
    apply: 'serve',
    configureServer(server) {
      const logger = server.config.logger
      const generate = () =>
        execFile('pnpm', ['run', 'generate:api'], (error, _stdout, stderr) => {
          if (error) {
            logger.error(`API types could not be generated:\n${stderr}`, { timestamp: true })
          } else {
            logger.info('API types regenerated from api/openapi.json', { timestamp: true })
          }
        })

      server.watcher.add(contract)
      server.watcher.on('change', (file) => {
        if (file === contract) generate()
      })
      generate()
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), apiTypes()],
  resolve: {
    // The same as "paths" in tsconfig.app.json.
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})

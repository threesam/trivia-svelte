import { defineConfig } from '@playwright/test'

const url = 'http://127.0.0.1:4173'
export default defineConfig({
  use: { baseURL: url },
  webServer: { command: 'pnpm start --host 127.0.0.1 --port 4173 --strictPort', url },
  projects: [375, 1280].map(width => ({
    name: String(width),
    use: { viewport: { width, height: 820 } }
  }))
})

import { defineConfig, devices } from '@playwright/test'

const origin = 'http://127.0.0.1:4180'
const appPath = '/ScadenzaAuto/'
const testApiPath = '/__test_supabase__'

export default defineConfig({
  testDir: './tests/browser',
  reporter: 'list',
  fullyParallel: true,
  workers: 2,
  use: { ...devices['Desktop Chrome'], baseURL: origin, trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run build -- --mode test --outDir .playwright-dist && npm run preview -- --outDir .playwright-dist --host 127.0.0.1 --port 4180 --strictPort',
    url: origin + appPath,
    env: {
      VITE_SUPABASE_URL: origin + testApiPath,
      VITE_SUPABASE_ANON_KEY: 'sb_publishable_playwright_fixture',
    },
    reuseExistingServer: false,
  },
})

import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4387'

export default defineConfig({
  testDir: './tests/browser',
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  workers: 2,
  reporter: 'list',
  timeout: 25000,
  expect: { timeout: 6500 },
  webServer: {
    command: 'npm run preview -- --port 4387 --host 127.0.0.1 --strictPort',
    url: baseURL,
    reuseExistingServer: false,
  },
})

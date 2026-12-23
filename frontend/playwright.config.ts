import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'

const frontendDir = path.dirname(fileURLToPath(import.meta.url))
const backendDir = path.resolve(frontendDir, '../backend')

function definedEnv(source: NodeJS.ProcessEnv): Record<string, string> {
  return Object.fromEntries(
    Object.entries(source).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string'
    )
  )
}

const backendEnv = {
  ...definedEnv(process.env),
  PORT: process.env.PORT ?? '3000',
  FRONTEND_URL: process.env.FRONTEND_URL ?? 'http://localhost:4173',
  JWT_SECRET:
    process.env.JWT_SECRET ??
    'tripharbor-e2e-jwt-secret-at-least-32-characters',
  DATABASE_URL:
    process.env.DATABASE_URL ??
    'postgresql://tripharbor_user:tripharbor@localhost:5434/tripharbor_e2e?schema=public',
}

export default defineConfig({
  testDir: path.resolve(frontendDir, 'e2e'),
  outputDir: path.resolve(frontendDir, 'test-results'),
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [
    ['list'],
    [
      'json',
      { outputFile: path.resolve(frontendDir, 'playwright-results.json') },
    ],
    [
      'html',
      {
        open: 'never',
        outputFolder: path.resolve(frontendDir, 'playwright-report'),
      },
    ],
  ],
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'npm run start',
      cwd: backendDir,
      url: 'http://localhost:3000/api/health',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      env: backendEnv,
    },
    {
      command: 'npm run preview -- --port 4173 --strictPort',
      cwd: frontendDir,
      url: 'http://localhost:4173',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
})

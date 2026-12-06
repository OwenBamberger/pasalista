import { defineConfig, devices } from '@playwright/test';

/**
 * Pruebas de punta a punta contra el build de producción (`npm run build:emu`) servido con
 * `vite preview` y los emuladores de Firebase. Usar con `npm run test:e2e`.
 * CHROMIUM_PATH permite usar un Chromium ya instalado en lugar del de Playwright.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Pixel 7'],
    baseURL: 'http://localhost:4173',
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
    trace: 'off',
    serviceWorkers: 'allow',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});

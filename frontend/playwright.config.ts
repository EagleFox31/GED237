// Spec conventions for the stack-backed projects (seed, smoke):
// - No new 'networkidle' wait: on some pages it never resolves (LESSON-2026-025); replace existing ones when touched.
//   Assert on what the user sees (toBeVisible, toHaveURL) or wait for the specific API response.
// - A journey that logs in several users calls test.slow(): the default 30 s budget is per test.
// - Each upload sends unique content (e2e/data/files.ts): the API refuses a file already stored.

import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html', { open: 'never' }],
    ['list'],
  ],
  use: {
    baseURL: 'http://127.0.0.1:5173/edossier/',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'setup',
      testMatch: /auth\.setup\.ts/,
    },
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        storageState: '.auth/tenant_admin.storage.json',
      },
      // demo-counters appartient au projet `demo` (pile réinitialisée avec le jeu de démo).
      testIgnore: [/auth\.setup\.ts/, /specs[\\/](uat|post-rc1)[\\/]/, /demo-counters\.spec\.ts/],
      dependencies: ['setup'],
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
      // demo-counters appartient au projet `demo` (pile réinitialisée avec le jeu de démo).
      testIgnore: [/auth\.setup\.ts/, /specs[\\/](uat|post-rc1)[\\/]/, /demo-counters\.spec\.ts/],
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
      // demo-counters appartient au projet `demo` (pile réinitialisée avec le jeu de démo).
      testIgnore: [/auth\.setup\.ts/, /specs[\\/](uat|post-rc1)[\\/]/, /demo-counters\.spec\.ts/],
    },
    {
      name: 'authed-chromium',
      testMatch: /(rules-setup|needs-review)\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: '.auth/tenant_admin.storage.json',
      },
      dependencies: ['setup'],
    },
    {
      // PR gate (docker-compose.e2e.yml): critical journeys against the real API + seeded demo data.
      // Keep it short; the full suite belongs to the nightly run.
      name: 'smoke',
      testMatch: /(auth|security-isolation|route-guard|documents|validation-cycle|a11y|classification-review-validation)\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
      // The seed check runs first: missing reference data fails there, listing what is absent.
      dependencies: ['seed'],
    },
    {
      // API-only check of e2e/data/seed-manifest.json against the running stack (e2e_reset.sh).
      name: 'seed',
      testMatch: /seed\.spec\.ts/,
    },
    {
      // API-only comparison of the demo dataset with demo-manifest (expected); run on a stack reset with the demo profile.
      name: 'demo',
      testMatch: /demo-counters\.spec\.ts/,
    },
    {
      // Post-rc1 lots (API only, real backend, self-seeding): run with the smoke project on every PR.
      name: 'post-rc1',
      testMatch: /specs[\\/]post-rc1[\\/].*\.spec\.ts/,
    },
    {
      // UAT campaign (gestion-projet/MATRICE_UAT_E2E): one spec per journey, real API, no mocks.
      // Each spec seeds its own data through the API, so specs are order-independent and replayable.
      name: 'uat',
      testMatch: /specs[\\/]uat[\\/].*\.spec\.ts/,
      testIgnore: /specs[\\/]uat[\\/]trash-empty\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // Specs around tenant-wide state (« Vider » acts on the whole trash; reserved to super_admin, so the spec
      // checks the refusal): alone, after seed and uat, so a right granted by mistake would empty no other test's
      // data. Not after `demo`: it needs the demo profile, absent from the nightly.
      name: 'uat-destructive',
      testMatch: /specs[\\/]uat[\\/]trash-empty\.spec\.ts/,
      fullyParallel: false,
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['seed', 'uat'],
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:5173/edossier/',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});

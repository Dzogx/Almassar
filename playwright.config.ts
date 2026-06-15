import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright E2E Configuration
 * CI-friendly: headless, retries, parallel
 */
export default defineConfig({
  testDir: "./tests/e2e",
  /* Maximum time one test can run (ms) */
  timeout: 30_000,
  /* Run tests in parallel */
  fullyParallel: false,
  /* Fail the build if test.only is used in CI */
  forbidOnly: !!process.env.CI,
  /* Retry on CI */
  retries: process.env.CI ? 2 : 0,
  /* Limit workers in CI */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter */
  reporter: [
    ["html", { outputFolder: "playwright-report", open: "never" }],
    ["list"],
  ],
  use: {
    /* Base URL */
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    /* Collect traces on failure */
    trace: "retain-on-failure",
    /* Screenshot on failure */
    screenshot: "only-on-failure",
    /* RTL locale */
    locale: "ar-DZ",
    /* Default timeout for actions */
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  /* Start dev server before tests (local only) */
  webServer: process.env.CI
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:3000",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});

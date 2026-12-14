// End-to-end tests in real browsers against the built Cloudflare Worker running locally in workerd
// (`npm run test:e2e` builds it first). They use their own local D1 (.wrangler/e2e), filled with the
// demo data by e2e/global-setup.ts, so the normal preview database is not touched.
//
// E2E_BASE_URL=https://… E2E_PUBLIC_TOKEN=… npx playwright test --grep @live
// runs the customer-page test against a deployed site instead (read-only: POST requests are blocked).
import { defineConfig, devices } from "@playwright/test";

export const E2E_PORT = 8790;
const live = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  globalSetup: live ? undefined : "./e2e/global-setup.ts",
  use: {
    baseURL: live ?? `http://localhost:${E2E_PORT}`,
    acceptDownloads: true,
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "android-chromium", use: { ...devices["Pixel 5"] } },
    { name: "desktop-firefox", use: { ...devices["Desktop Firefox"] } },
    // WebKit drops "Secure" cookies on plain http://localhost, so it runs only the logged-out tests here
    {
      name: "iphone-webkit",
      use: { ...devices["iPhone 13"] },
      grepInvert: /@login/,
    },
  ],
  webServer: live
    ? undefined
    : {
        command: `npx wrangler dev --port ${E2E_PORT} --persist-to .wrangler/e2e --show-interactive-dev-session=false --var SESSION_SECRET:e2e-only-session-secret-not-used-anywhere-else`,
        url: `http://localhost:${E2E_PORT}/belepes`,
        reuseExistingServer: false,
        timeout: 120_000,
        stdout: "ignore",
        stderr: "pipe",
      },
});

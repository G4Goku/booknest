import { defineConfig, devices } from "@playwright/test";

import { getTestDatabaseUrl } from "./tests/test-database";

const PORT = 3200; // not 3000, so `npm run dev` can stay open
const APP_URL = `http://localhost:${PORT}`;
const isCI = Boolean(process.env.CI);

// Clicks through the real, built app in a real browser: `npm run test:e2e`.
export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: isCI, // a forgotten test.only would skip all the others
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: APP_URL, trace: "retain-on-failure" },
  projects: [
    {
      name: "browser",
      use: {
        ...devices["Desktop Chrome"],
        // Windows already has Edge. Elsewhere: npx playwright install chromium
        channel: process.platform === "win32" ? "msedge" : undefined,
      },
    },
  ],
  webServer: {
    // In CI, an earlier step has built the app already.
    command: `npm run test:e2e:prepare ${isCI ? "" : "&& npm run build "}&& npm run start -- -p ${PORT}`,
    url: APP_URL,
    timeout: 180_000,
    env: {
      DATABASE_URL: getTestDatabaseUrl(),
      NEXT_PUBLIC_APP_URL: APP_URL,
      BETTER_AUTH_URL: APP_URL,
      BETTER_AUTH_SECRET: "only-for-tests-0123456789-0123456789",
      RESEND_API_KEY: "", // never send real emails from a test
    },
  },
});

import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Slower tests that need a running Postgres: `npm run test:integration`.
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      // Outside Next.js, importing "server-only" always throws. Use its empty version.
      "server-only": fileURLToPath(
        new URL("node_modules/server-only/empty.js", import.meta.url),
      ),
    },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    globalSetup: "./tests/integration/setup.ts", // makes the test database
    env: { RESEND_API_KEY: "" },
  },
});

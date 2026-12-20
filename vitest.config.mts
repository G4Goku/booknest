import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true, // makes "@/..." imports work, as in tsconfig.json
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});

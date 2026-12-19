import { loadEnvConfig } from "@next/env";

// Next.js loads .env files by itself; tools that run outside it (drizzle-kit) don't.
// Import this file first in their config, before anything that imports src/env.ts.
loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

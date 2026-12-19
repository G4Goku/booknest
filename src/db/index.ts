import "server-only";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { env } from "@/env";
import * as schema from "./schema";

function createPool() {
  const pool = new Pool({ connectionString: env.DATABASE_URL });

  // Postgres can close a connection while it sits idle in the pool, for example
  // when it restarts. The pool then emits "error", and Node treats an "error" event
  // without a listener as a crash. The pool replaces the connection by itself.
  pool.on("error", (error) => {
    console.error("Idle database connection lost:", error.message);
  });

  return pool;
}

// In development, hot reload re-runs this module on every edit. Without a cached
// pool each run would open new connections until Postgres refuses more.
const globalForDb = globalThis as unknown as { pool?: Pool };

const pool = globalForDb.pool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  globalForDb.pool = pool;
}

export const db = drizzle({ client: pool, schema });

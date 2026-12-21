import { existsSync } from "node:fs";

import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

// Fills process.env, without changing what is already set. In CI there is no .env.
if (existsSync(".env")) process.loadEnvFile(".env");

// Tests write, delete and reset, so they never use your normal database. They use one
// next to it with "_test" after the name: booknest_test.

export function getTestDatabaseUrl() {
  const { TEST_DATABASE_URL, DATABASE_URL } = process.env;
  if (TEST_DATABASE_URL) return TEST_DATABASE_URL;
  if (!DATABASE_URL) throw new Error("Set DATABASE_URL in .env first.");

  const url = new URL(DATABASE_URL);
  if (!url.pathname.endsWith("_test")) url.pathname += "_test";
  return url.href;
}

/** Deletes the test database and makes it again with every migration. */
export async function resetTestDatabase() {
  const url = new URL(getTestDatabaseUrl());
  const name = url.pathname.slice(1);
  // The name goes into SQL that drops a database, so be strict about it.
  if (!/^[a-z0-9_]+_test$/.test(name)) {
    throw new Error(`"${name}" doesn't end in _test, so it won't be reset.`);
  }

  // You can't drop the database you're connected to. "postgres" always exists.
  const admin = new Client({
    connectionString: new URL("/postgres", url).href,
  });
  await admin.connect();
  await admin.query(`drop database if exists ${name} with (force)`);
  await admin.query(`create database ${name}`);
  await admin.end();

  const client = new Client({ connectionString: url.href });
  await client.connect();
  await migrate(drizzle({ client }), {
    migrationsFolder: "src/db/migrations",
  });
  await client.end();
}

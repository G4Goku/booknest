import { getTestDatabaseUrl, resetTestDatabase } from "../test-database";

/** Runs once, before all integration tests. */
export default async function setup() {
  await resetTestDatabase();
  // The tests start after this and get these variables, so src/db uses this database.
  process.env.DATABASE_URL = getTestDatabaseUrl();
}

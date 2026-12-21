import { resetTestDatabase } from "../test-database";

// `npm run test:e2e:prepare` runs this and then the seed script, so the tests start
// with the demo business and nothing else.
resetTestDatabase().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

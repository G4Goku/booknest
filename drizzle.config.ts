import "./load-env"; // must stay first: src/env.ts reads process.env when it is imported
import { defineConfig } from "drizzle-kit";
import { env } from "./src/env";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./src/db/migrations",
  // Migrations need a direct connection. See src/env.ts.
  dbCredentials: { url: env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL },
});

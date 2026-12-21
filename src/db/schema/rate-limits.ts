import { bigint, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

// Counters live in Postgres, not in memory: on Vercel each request can reach a
// different server, and each would keep its own count.

// Our own counters, such as "book:203.0.113.7". See src/server/rate-limit.ts.
export const requestCounts = pgTable("request_counts", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

// Better Auth's counters for signing in and up. It owns this table, so don't rename
// its columns.
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

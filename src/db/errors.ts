import "server-only";

import { DrizzleQueryError } from "drizzle-orm/errors";
import { DatabaseError } from "pg";

/**
 * True if `error` is Postgres rejecting a duplicate (code 23505) for this
 * constraint. Naming the constraint matters: a table can have several, and each
 * one needs a different message.
 */
export function isUniqueViolation(error: unknown, constraint: string) {
  // Drizzle wraps the original Postgres error and puts it in `cause`.
  const cause = error instanceof DrizzleQueryError ? error.cause : error;
  return (
    cause instanceof DatabaseError &&
    cause.code === "23505" &&
    cause.constraint === constraint
  );
}

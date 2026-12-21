import "server-only";

import { DrizzleQueryError } from "drizzle-orm/errors";
import { DatabaseError } from "pg";

// Naming the constraint matters: a table can have several, and each one needs a
// different message.
function isViolation(error: unknown, code: string, constraint: string) {
  // Drizzle wraps the original Postgres error and puts it in `cause`.
  const cause = error instanceof DrizzleQueryError ? error.cause : error;
  return (
    cause instanceof DatabaseError &&
    cause.code === code &&
    cause.constraint === constraint
  );
}

/** Postgres rejected a duplicate value. */
export function isUniqueViolation(error: unknown, constraint: string) {
  return isViolation(error, "23505", constraint);
}

/** Postgres rejected a row that overlaps another one. */
export function isExclusionViolation(error: unknown, constraint: string) {
  return isViolation(error, "23P01", constraint);
}

/** Postgres rejected a change that would leave a row pointing at nothing. */
export function isForeignKeyViolation(error: unknown, constraint: string) {
  return isViolation(error, "23503", constraint);
}

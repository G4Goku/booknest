import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

/**
 * Checks an id from the URL or the browser. Postgres throws an error if it isn't a
 * uuid, so show "not found" instead, the same as for an id that doesn't exist.
 */
export function parseId(id: string) {
  const parsed = z.uuid().safeParse(id);
  return parsed.success ? parsed.data : notFound();
}

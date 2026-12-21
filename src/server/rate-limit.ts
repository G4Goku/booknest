import "server-only";

import { lt, sql } from "drizzle-orm";
import { headers } from "next/headers";

import { db } from "@/db";
import { requestCounts } from "@/db/schema";

const WINDOW_MINUTES = 10;

/** Counts one request from this visitor, and says whether they've made too many. */
export async function isRateLimited(action: string, max: number) {
  const key = `${action}:${await getVisitorIp()}`;

  // One statement both counts and reads the total, so requests at the same moment
  // can't miss each other. After the window ends, the count starts again at 1.
  const isOver = sql`${requestCounts.resetAt} <= now()`;
  const newReset = sql`now() + make_interval(mins => ${WINDOW_MINUTES})`;
  const [{ count }] = await db
    .insert(requestCounts)
    .values({ key, count: 1, resetAt: newReset })
    .onConflictDoUpdate({
      target: requestCounts.key,
      set: {
        count: sql`case when ${isOver} then 1 else ${requestCounts.count} + 1 end`,
        resetAt: sql`case when ${isOver} then ${newReset} else ${requestCounts.resetAt} end`,
      },
    })
    .returning({ count: requestCounts.count });

  // A new visitor is a good moment to clear out old ones.
  if (count === 1) {
    await db.delete(requestCounts).where(lt(requestCounts.resetAt, sql`now()`));
  }
  return count > max;
}

// Vercel sets x-forwarded-for itself, so visitors can't fake it there. Behind another
// host, check that its proxy replaces the header instead of adding to it.
async function getVisitorIp() {
  const forwarded = (await headers()).get("x-forwarded-for");
  return forwarded?.split(",")[0].trim() || "unknown";
}

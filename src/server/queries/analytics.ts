import "server-only";

import { and, asc, count, desc, eq, gte, lt, ne, sql } from "drizzle-orm";
import { cache } from "react";

import { db } from "@/db";
import { bookings, services } from "@/db/schema";
import type { getAnalyticsRange } from "@/lib/analytics";

export type AnalyticsScope = ReturnType<typeof getAnalyticsRange> & {
  /** From requireMembership(), never from the browser. */
  businessId: string;
  timeZone: string;
};

const isCompleted = sql`filter (where ${bookings.status} = 'completed')`;
const revenuePaise =
  sql<number>`coalesce(sum(${bookings.pricePaise}) ${isCompleted}, 0)`.mapWith(
    Number, // sum() of integers is a bigint, which arrives as text
  );

// The start of these ranges is a real moment, so Postgres can use the index on
// (business_id, starts_at).
function inRange({ businessId, start, end }: AnalyticsScope) {
  return and(
    eq(bookings.businessId, businessId),
    gte(bookings.startsAt, start),
    lt(bookings.startsAt, end),
  );
}

/**
 * Bookings and revenue per week, also for weeks with nothing in them. Two charts use
 * this: cache() makes them share one query.
 */
export const getWeeklyTotals = cache(async (scope: AnalyticsScope) => {
  const { firstMonday, lastMonday, timeZone } = scope;

  // starts_at is a moment. "at time zone" turns it into what the business's clock
  // shows, and date_trunc goes back to that week's Monday. Without the time zone, a
  // booking on Monday at 02:00 in India would count for the week before.
  const localWeek = sql`date_trunc('week', ${bookings.startsAt} at time zone ${timeZone})`;

  // GROUP BY only returns weeks that have bookings. generate_series makes a row for
  // every week, and the left join keeps the empty ones.
  //
  // select to_char(week, 'YYYY-MM-DD'), count(b.id), sum(b.price_paise) filter (...)
  // from generate_series('2026-10-05'::timestamp, '2026-12-21', '1 week') as week
  // left join bookings b on date_trunc(...) = week and b.business_id = $1 and ...
  // group by week order by week
  const week = sql`week`;
  return db
    .select({
      monday: sql<string>`to_char(${week}, 'YYYY-MM-DD')`,
      bookings: count(bookings.id),
      revenuePaise,
    })
    .from(
      sql`generate_series(${firstMonday}::timestamp, ${lastMonday}::timestamp, interval '1 week') as week`,
    )
    .leftJoin(
      bookings,
      and(
        inRange(scope),
        ne(bookings.status, "cancelled"),
        sql`${localWeek} = ${week}`,
      ),
    )
    .groupBy(week)
    .orderBy(week);
});

/** The five services booked most. */
export async function getTopServices(scope: AnalyticsScope) {
  // select s.name, count(*), sum(...) from bookings b join services s on ...
  // where ... group by s.id order by count(*) desc limit 5
  return db
    .select({
      id: services.id,
      name: services.name,
      bookings: count(),
      revenuePaise,
    })
    .from(bookings)
    .innerJoin(services, eq(services.id, bookings.serviceId))
    .where(and(inRange(scope), ne(bookings.status, "cancelled")))
    .groupBy(services.id)
    .orderBy(desc(count()), asc(services.name))
    .limit(5);
}

/** How many bookings start in each hour of the business's day. */
export async function getBusyHours(scope: AnalyticsScope) {
  // select extract(hour from b.starts_at at time zone $1), count(*)
  // from bookings b where ... group by 1
  //
  // "1" is the first column. Writing the expression again would send the time zone
  // as a second parameter, and Postgres wouldn't know the two are the same.
  return db
    .select({
      hour: sql<number>`extract(hour from ${bookings.startsAt} at time zone ${scope.timeZone})::int`,
      bookings: count(),
    })
    .from(bookings)
    .where(and(inRange(scope), ne(bookings.status, "cancelled")))
    .groupBy(sql`1`)
    .orderBy(sql`1`);
}

export async function getTotals(scope: AnalyticsScope) {
  const countOf = (status: "completed" | "no_show" | "cancelled") =>
    sql<number>`count(*) filter (where ${bookings.status} = ${status})::int`;

  const [totals] = await db
    .select({
      bookings: sql<number>`count(*) filter (where ${bookings.status} <> 'cancelled')::int`,
      completed: countOf("completed"),
      noShows: countOf("no_show"),
      cancelled: countOf("cancelled"),
      revenuePaise,
    })
    .from(bookings)
    .where(inRange(scope));
  return totals;
}

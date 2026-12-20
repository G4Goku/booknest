import "server-only";

import { and, asc, eq, gt, sql } from "drizzle-orm";

import { db } from "@/db";
import { memberships, timeOff, weeklyHours } from "@/db/schema";

/** A member's weekly hours as "HH:mm" local times. */
export async function listWeeklyHours(businessId: string, memberId: string) {
  // weekly_hours has no business_id, so check the business through the member.
  //
  // select h.weekday, h.start_time, h.end_time from weekly_hours h
  // join memberships m on m.id = h.membership_id
  // where m.id = $1 and m.business_id = $2 order by h.weekday, h.start_time
  const rows = await db
    .select({
      weekday: weeklyHours.weekday,
      start: weeklyHours.startTime,
      end: weeklyHours.endTime,
    })
    .from(weeklyHours)
    .innerJoin(memberships, eq(memberships.id, weeklyHours.membershipId))
    .where(
      and(eq(memberships.id, memberId), eq(memberships.businessId, businessId)),
    )
    .orderBy(asc(weeklyHours.weekday), asc(weeklyHours.startTime));

  // Postgres returns "10:00:00"; time inputs use "10:00".
  return rows.map(({ weekday, start, end }) => ({
    weekday,
    start: start.slice(0, 5),
    end: end.slice(0, 5),
  }));
}

/** A member's time off that isn't over yet, including any happening now. */
export async function listUpcomingTimeOff(
  businessId: string,
  memberId: string,
) {
  return db
    .select({
      id: timeOff.id,
      startsAt: timeOff.startsAt,
      endsAt: timeOff.endsAt,
      reason: timeOff.reason,
    })
    .from(timeOff)
    .innerJoin(memberships, eq(memberships.id, timeOff.membershipId))
    .where(
      and(
        eq(memberships.id, memberId),
        eq(memberships.businessId, businessId),
        gt(timeOff.endsAt, sql`now()`),
      ),
    )
    .orderBy(asc(timeOff.startsAt));
}

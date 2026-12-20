import "server-only";

import { and, asc, eq, gt, inArray, isNull, lt } from "drizzle-orm";

import { db } from "@/db";
import {
  bookings,
  businesses,
  memberships,
  services,
  staffServices,
  timeOff,
  weeklyHours,
} from "@/db/schema";
import { getAvailableSlots, mergeSlots, type StaffSlot } from "@/lib/slots";
import { getDayRange, getWeekday } from "@/lib/time";

/**
 * The times a customer can book a service on one day, with one staff member or with
 * "any". Empty when the service or the person can't be booked.
 *
 * Check the ids and the date before calling this: Postgres refuses malformed ones.
 */
export async function getAvailableSlotsForDate(
  businessId: string,
  serviceId: string,
  staffId: string | "any",
  date: string,
): Promise<StaffSlot[]> {
  const settings = await getSlotSettings(businessId, serviceId);
  if (!settings) return [];
  const { timezone, service, ...rules } = settings;

  // Who can do this service. It isn't run by itself: it becomes part of each query
  // below, so all four can run at the same time.
  //
  // select m.id from memberships m
  // join staff_services ss on ss.membership_id = m.id
  // where m.business_id = $1 and ss.service_id = $2
  //   and m.is_bookable and m.removed_at is null
  const staffIds = db
    .select({ id: memberships.id })
    .from(memberships)
    .innerJoin(staffServices, eq(staffServices.membershipId, memberships.id))
    .where(
      and(
        eq(memberships.businessId, businessId),
        eq(staffServices.serviceId, serviceId),
        eq(memberships.isBookable, true),
        isNull(memberships.removedAt),
        staffId === "any" ? undefined : eq(memberships.id, staffId),
      ),
    );

  const day = getDayRange(date, timezone);
  const [staff, hours, absences, booked] = await Promise.all([
    staffIds,
    db
      .select({
        staffId: weeklyHours.membershipId,
        start: weeklyHours.startTime,
        end: weeklyHours.endTime,
      })
      .from(weeklyHours)
      .where(
        and(
          inArray(weeklyHours.membershipId, staffIds),
          eq(weeklyHours.weekday, getWeekday(date)),
        ),
      )
      .orderBy(asc(weeklyHours.startTime)),
    // ... where membership_id in (<staff>) and starts_at < <day end> and ends_at > <day start>
    // The overlap rule from slots.ts, now in SQL. It also finds a holiday that began
    // last week, which "starts_at is on this day" would miss.
    db
      .select({
        staffId: timeOff.membershipId,
        startsAt: timeOff.startsAt,
        endsAt: timeOff.endsAt,
      })
      .from(timeOff)
      .where(
        and(
          inArray(timeOff.membershipId, staffIds),
          lt(timeOff.startsAt, day.end),
          gt(timeOff.endsAt, day.start),
        ),
      ),
    db
      .select({
        staffId: bookings.membershipId,
        startsAt: bookings.startsAt,
        blockedUntil: bookings.blockedUntil,
      })
      .from(bookings)
      .where(
        and(
          inArray(bookings.membershipId, staffIds),
          eq(bookings.status, "confirmed"),
          lt(bookings.startsAt, day.end),
          gt(bookings.blockedUntil, day.start),
        ),
      ),
  ]);

  const now = new Date();
  return mergeSlots(
    staff.map(({ id }) => {
      const isTheirs = (row: { staffId: string }) => row.staffId === id;
      const slots = getAvailableSlots({
        ...rules,
        date,
        timezone,
        service,
        weeklyHours: hours.filter(isTheirs),
        timeOff: absences.filter(isTheirs),
        bookings: booked.filter(isTheirs),
        now,
      });
      return { staffId: id, slots };
    }),
  );
}

/** The business's booking rules and the service's length, if it can be booked. */
async function getSlotSettings(businessId: string, serviceId: string) {
  // select ... from services s join businesses b on b.id = s.business_id
  // where s.id = $1 and s.business_id = $2 and s.is_active
  const [settings] = await db
    .select({
      timezone: businesses.timezone,
      slotIntervalMinutes: businesses.slotIntervalMinutes,
      minNoticeMinutes: businesses.minNoticeMinutes,
      bookingWindowDays: businesses.bookingWindowDays,
      service: {
        durationMinutes: services.durationMinutes,
        bufferMinutes: services.bufferMinutes,
      },
    })
    .from(services)
    .innerJoin(businesses, eq(businesses.id, services.businessId))
    .where(
      and(
        eq(services.id, serviceId),
        eq(services.businessId, businessId),
        eq(services.isActive, true),
      ),
    );
  return settings as typeof settings | undefined;
}

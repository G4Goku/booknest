import "server-only";

import {
  and,
  asc,
  eq,
  gt,
  inArray,
  isNull,
  lt,
  ne,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";
import {
  bookings,
  businesses,
  memberships,
  services,
  timeOff,
  weeklyHours,
} from "@/db/schema";
import { getAvailableSlots, mergeSlots, type StaffSlot } from "@/lib/slots";
import { getDayRange, getWeekday } from "@/lib/time";
import { ANY_STAFF } from "@/lib/validations/booking";
import { canBeBookedFor } from "@/server/queries/bookable-staff";

/**
 * The times a customer can book a service on one day, with one staff member or with
 * ANY_STAFF. Empty when the service or the person can't be booked.
 *
 * Check the ids and the date before calling this: Postgres refuses malformed ones.
 */
export async function getAvailableSlotsForDate(
  businessId: string,
  serviceId: string,
  staffId: string,
  date: string,
): Promise<StaffSlot[]> {
  // select ... from services s join businesses b on b.id = s.business_id
  // where s.id = $1 and s.business_id = $2 and s.is_active
  const [settings] = await db
    .select({
      rules: slotRules,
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
  if (!settings) return [];

  return loadSlots({
    ...settings,
    date,
    staff: and(
      canBeBookedFor(businessId, serviceId),
      staffId === ANY_STAFF ? undefined : eq(memberships.id, staffId),
    ),
  });
}

type MovableBooking = Pick<
  typeof bookings.$inferSelect,
  "id" | "businessId" | "membershipId" | "startsAt" | "endsAt" | "blockedUntil"
>;

/**
 * The times a booking can move to on one day, with the same person. It keeps the
 * length it was booked with, even if the service has changed or been hidden since.
 */
export async function getSlotsToMoveTo(
  booking: MovableBooking,
  date: string,
): Promise<StaffSlot[]> {
  const [business] = await db
    .select({ rules: slotRules })
    .from(businesses)
    .where(eq(businesses.id, booking.businessId));

  const minutes = (from: Date, to: Date) =>
    (to.getTime() - from.getTime()) / 60_000;
  const slots = await loadSlots({
    rules: business.rules,
    service: {
      durationMinutes: minutes(booking.startsAt, booking.endsAt),
      bufferMinutes: minutes(booking.endsAt, booking.blockedUntil),
    },
    date,
    staff: and(
      eq(memberships.id, booking.membershipId),
      eq(memberships.isBookable, true),
      isNull(memberships.removedAt),
    ),
    // Its own time is free, because the booking is leaving it.
    ignoredBookingId: booking.id,
  });
  return slots.filter(
    ({ startsAt }) => startsAt.getTime() !== booking.startsAt.getTime(),
  );
}

const slotRules = {
  timezone: businesses.timezone,
  slotIntervalMinutes: businesses.slotIntervalMinutes,
  minNoticeMinutes: businesses.minNoticeMinutes,
  bookingWindowDays: businesses.bookingWindowDays,
};

type SlotRules = Pick<typeof businesses.$inferSelect, keyof typeof slotRules>;

/** Loads what the staff matching a filter have on that day, and works out the gaps. */
async function loadSlots({
  rules,
  service,
  date,
  staff: staffFilter,
  ignoredBookingId,
}: {
  rules: SlotRules;
  service: { durationMinutes: number; bufferMinutes: number };
  date: string;
  staff: SQL | undefined;
  ignoredBookingId?: string;
}) {
  // This isn't run by itself: it becomes part of each query below, so all four can
  // run at the same time.
  const staffIds = db
    .select({ id: memberships.id })
    .from(memberships)
    .where(staffFilter);

  const day = getDayRange(date, rules.timezone);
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
          ignoredBookingId ? ne(bookings.id, ignoredBookingId) : undefined,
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

import { addDays, toInstant, toLocalDate } from "@/lib/time";
import type { TimeRange } from "@/lib/validations/weekly-hours";

const MINUTE = 60_000;

export type Slot = { startsAt: Date; endsAt: Date };

type SlotOptions = {
  /** The day to look at, such as "2026-12-24", in the business's time zone. */
  date: string;
  timezone: string;
  service: { durationMinutes: number; bufferMinutes: number };
  /** The staff member's hours on that weekday, in order. */
  weeklyHours: TimeRange[];
  timeOff: { startsAt: Date; endsAt: Date }[];
  /** Confirmed bookings only. */
  bookings: { startsAt: Date; blockedUntil: Date }[];
  slotIntervalMinutes: number;
  minNoticeMinutes: number;
  /** How many days after today can be booked: with 1, today and tomorrow. */
  bookingWindowDays: number;
  /** The current moment. Passed in, so tests can choose it. */
  now: Date;
};

/** The times a customer can book with one staff member on one day. */
export function getAvailableSlots({
  date,
  timezone,
  service,
  weeklyHours,
  timeOff,
  bookings,
  slotIntervalMinutes,
  minNoticeMinutes,
  bookingWindowDays,
  now,
}: SlotOptions): Slot[] {
  // Dates written as YYYY-MM-DD sort correctly as text.
  const lastDate = addDays(toLocalDate(now, timezone), bookingWindowDays);
  if (date > lastDate) return [];

  // From here on, every time is a number: milliseconds, as from Date.getTime().
  const earliest = now.getTime() + minNoticeMinutes * MINUTE;
  const duration = service.durationMinutes * MINUTE;
  const buffer = service.bufferMinutes * MINUTE;
  const busy = [
    ...timeOff.map((off) => toPeriod(off.startsAt, off.endsAt)),
    ...bookings.map((b) => toPeriod(b.startsAt, b.blockedUntil)),
  ];

  const slots: Slot[] = [];
  for (const hours of weeklyHours) {
    const opens = toInstant(date, hours.start, timezone).getTime();
    const closes = toInstant(date, hours.end, timezone).getTime();

    for (
      let start = opens;
      start + duration + buffer <= closes;
      start += slotIntervalMinutes * MINUTE
    ) {
      const blocked = { start, end: start + duration + buffer };
      if (start < earliest) continue;
      if (busy.some((period) => overlaps(blocked, period))) continue;

      slots.push({
        startsAt: new Date(start),
        endsAt: new Date(start + duration), // customers don't see the buffer
      });
    }
  }
  return slots;
}

export type StaffSlot = Slot & { staffIds: string[] };

/**
 * One list from several people's slots, for "any available staff". Each start time
 * appears once, with everyone who is free then.
 */
export function mergeSlots(
  staff: { staffId: string; slots: Slot[] }[],
): StaffSlot[] {
  const merged = new Map<number, StaffSlot>();
  for (const { staffId, slots } of staff) {
    for (const slot of slots) {
      // The key is a number: a Map compares Dates by identity, so two Dates for
      // the same moment would be two keys.
      const key = slot.startsAt.getTime();
      const existing = merged.get(key);
      if (existing) existing.staffIds.push(staffId);
      else merged.set(key, { ...slot, staffIds: [staffId] });
    }
  }
  return [...merged.values()].sort(
    (a, b) => a.startsAt.getTime() - b.startsAt.getTime(),
  );
}

type Period = { start: number; end: number };

function toPeriod(start: Date, end: Date): Period {
  return { start: start.getTime(), end: end.getTime() };
}

/**
 * Whether two periods share any time. With < and not <=, periods that only touch
 * don't overlap, so a slot can start the moment a booking ends.
 */
function overlaps(a: Period, b: Period) {
  return a.start < b.end && b.start < a.end;
}

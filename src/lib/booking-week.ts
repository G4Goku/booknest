import { addDays } from "@/lib/time";

const DAY = 24 * 60 * 60_000;
const WEEK = 7;

/**
 * What the date picker shows: seven days at a time, starting from today. A day that
 * can't be booked, such as one from an old link, becomes today.
 */
export function getBookingWeek(
  today: string,
  windowDays: number,
  requested = today,
) {
  // Text like "2026-12-24" is read as midnight UTC, where every day has 24 hours.
  const daysAhead = (Date.parse(requested) - Date.parse(today)) / DAY;
  const canBook = (day: number) => day >= 0 && day <= windowDays;
  const selected = canBook(daysAhead) ? daysAhead : 0;
  const first = selected - (selected % WEEK);
  const dayAt = (day: number) =>
    canBook(day) ? addDays(today, day) : undefined;

  return {
    date: addDays(today, selected),
    days: Array.from({ length: WEEK }, (_, i) => dayAt(first + i)).filter(
      (day) => day !== undefined,
    ),
    /** The first day of the week before and after, if there is one. */
    earlier: dayAt(first - WEEK),
    later: dayAt(first + WEEK),
    nextDay: dayAt(selected + 1),
  };
}

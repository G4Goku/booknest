import { getCalendarDays } from "@/lib/calendar";
import { addDays, getDayRange, toLocalDate } from "@/lib/time";

export const WEEK_OPTIONS = [4, 12, 26] as const;

/** The last `weeks` weeks, Monday to Sunday, including the current one. */
export function getAnalyticsRange(now: Date, weeks: number, timeZone: string) {
  const [thisMonday] = getCalendarDays("week", toLocalDate(now, timeZone));
  const firstMonday = addDays(thisMonday, -7 * (weeks - 1));
  return {
    firstMonday,
    lastMonday: thisMonday,
    start: getDayRange(firstMonday, timeZone).start,
    end: getDayRange(addDays(thisMonday, 6), timeZone).end,
  };
}

/**
 * Adds the hours without bookings between the first and the last, so a quiet hour
 * shows as a gap instead of disappearing.
 */
export function fillHours(rows: { hour: number; bookings: number }[]) {
  if (rows.length === 0) return [];
  const counts = new Map(rows.map(({ hour, bookings }) => [hour, bookings]));
  const first = Math.min(...counts.keys());
  const last = Math.max(...counts.keys());
  return Array.from({ length: last - first + 1 }, (_, i) => ({
    hour: first + i,
    bookings: counts.get(first + i) ?? 0,
  }));
}

/** 9 -> "9 am", 13 -> "1 pm" */
export function formatHour(hour: number) {
  return `${hour % 12 || 12} ${hour < 12 ? "am" : "pm"}`;
}

/** The share of finished bookings where the customer didn't come, or null if none are finished. */
export function getNoShowRate({
  completed,
  noShows,
}: {
  completed: number;
  noShows: number;
}) {
  const finished = completed + noShows;
  return finished === 0 ? null : noShows / finished;
}

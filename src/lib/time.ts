import { tzOffset } from "@date-fns/tz";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

// Two kinds of time, never mixed:
// - An instant is one exact moment, the same everywhere: a JavaScript Date, stored
//   as timestamptz. Bookings and time off are instants.
// - A local date ("2026-12-24") or time ("10:00") is what a wall calendar or clock
//   shows. It isn't a moment until you say where. Weekly hours are local times.
//
// Every function that goes between them takes the business's time zone, so the
// result never depends on where the server or the browser is.

/**
 * "2026-12-24", "10:00" and "Asia/Kolkata" -> the instant 2026-12-24T04:30Z.
 * Check the text first: "2026-02-31" would quietly become 3 March.
 *
 * When clocks go forward, some times don't exist: 02:30 then means 03:30. When they
 * go back, some happen twice: this gives the first.
 */
export function toInstant(date: string, time: string, timeZone: string) {
  const [year, month, day] = date.split("-").map(Number);
  // Postgres returns "10:00:00"; the seconds are ignored.
  const [hours, minutes] = time.split(":").map(Number);
  const clock = Date.UTC(year, month - 1, day, hours, minutes);

  // The zone's offset depends on the instant, which is what we're looking for. So
  // try the offsets from a day before and a day after, and keep the one for which
  // the clock there really shows this time.
  //
  // TZDate from @date-fns/tz could do this, but for a time that happens twice its
  // answer depends on the computer's own time zone.
  const before = clock - offsetAt(clock - DAY, timeZone);
  const after = clock - offsetAt(clock + DAY, timeZone);
  const isRight = (instant: number) =>
    instant + offsetAt(instant, timeZone) === clock;

  return new Date(!isRight(before) && isRight(after) ? after : before);
}

/** An instant -> the date there at that moment, such as "2026-12-24". */
export function toLocalDate(instant: Date, timeZone: string) {
  const clock = instant.getTime() + offsetAt(instant.getTime(), timeZone);
  return new Date(clock).toISOString().slice(0, 10);
}

/** Minutes since local midnight on the clock there: 10:30 is 630. */
export function toLocalMinutes(instant: Date, timeZone: string) {
  const clock = instant.getTime() + offsetAt(instant.getTime(), timeZone);
  return Math.floor((clock % DAY) / MINUTE);
}

/** "2026-12-31" and 1 -> "2027-01-01" */
export function addDays(date: string, days: number) {
  // A date on its own has no clock changes, so counting in UTC is safe.
  return new Date(Date.parse(`${date}T00:00Z`) + days * DAY)
    .toISOString()
    .slice(0, 10);
}

/** "2026-12-24" -> 4, Thursday. Sunday is 0, as in weekly_hours. */
export function getWeekday(date: string) {
  // getUTCDay(), because getDay() would answer for the computer's time zone.
  return new Date(`${date}T00:00Z`).getUTCDay();
}

/**
 * The instants a local day starts and ends. `end` is the start of the next day, so
 * use start <= x && x < end. Don't add 24 hours instead: days when the clocks change
 * have 23 or 25.
 */
export function getDayRange(date: string, timeZone: string) {
  return {
    start: toInstant(date, "00:00", timeZone),
    end: toInstant(addDays(date, 1), "00:00", timeZone),
  };
}

const DAY_FORMATS = {
  long: { weekday: "long", day: "numeric", month: "long" }, // Thursday 24 December
  weekday: { weekday: "short" }, // Thu
  month: { month: "short" }, // Dec
} as const;

/** A local date such as "2026-12-24" in words. It has no time, so no time zone. */
export function formatDay(date: string, format: keyof typeof DAY_FORMATS) {
  return new Intl.DateTimeFormat("en-IN", {
    ...DAY_FORMATS[format],
    timeZone: "UTC", // the zone the next line reads the date in
  }).format(new Date(`${date}T00:00Z`));
}

/** An instant -> "27 Dec 2026" */
export function formatDate(instant: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone,
  }).format(instant);
}

/** An instant -> "10:30 am" */
export function formatTime(instant: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeStyle: "short",
    timeZone,
  }).format(instant);
}

/** An instant -> "Thursday 24 December, 10:30 am" */
export function formatMoment(instant: Date, timeZone: string) {
  const day = formatDay(toLocalDate(instant, timeZone), "long");
  return `${day}, ${formatTime(instant, timeZone)}`;
}

/**
 * A period in words: "24 Dec 2026", "24 Dec 2026 to 26 Dec 2026" for whole days, or
 * "24 Dec 2026, 2:00 pm to 6:00 pm".
 */
export function formatPeriod(start: Date, end: Date, timeZone: string) {
  const isMidnight = (instant: Date) =>
    getDayRange(toLocalDate(instant, timeZone), timeZone).start.getTime() ===
    instant.getTime();

  const startDay = formatDate(start, timeZone);
  // A period that ends at midnight belongs to the day before.
  const endDay = formatDate(new Date(end.getTime() - 1), timeZone);
  const isOneDay = startDay === endDay;

  if (isMidnight(start) && isMidnight(end)) {
    return isOneDay ? startDay : `${startDay} to ${endDay}`;
  }

  const startText = `${startDay}, ${formatTime(start, timeZone)}`;
  if (isMidnight(end)) {
    return `${startText} to the end of ${isOneDay ? "the day" : endDay}`;
  }
  const endTime = formatTime(end, timeZone);
  return `${startText} to ${isOneDay ? endTime : `${endDay}, ${endTime}`}`;
}

/** How far the zone's clocks are ahead of UTC at an instant, in milliseconds. */
function offsetAt(instant: number, timeZone: string) {
  return tzOffset(timeZone, new Date(instant)) * MINUTE;
}

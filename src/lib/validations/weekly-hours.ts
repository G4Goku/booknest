import { z } from "zod";

import { WEEKDAYS, type Weekday } from "@/lib/weekdays";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export type TimeRange = { start: string; end: string };

/**
 * What is wrong with one day's hours, or null. Times are "HH:mm", always two digits,
 * so comparing them as text puts them in the right order.
 */
export function checkDay(ranges: TimeRange[]): string | null {
  if (ranges.some(({ start, end }) => !TIME.test(start) || !TIME.test(end))) {
    return "Fill in both times";
  }
  if (ranges.some(({ start, end }) => start >= end)) {
    return "The end must be later than the start";
  }
  // Once sorted by start, only neighbours can overlap. 10:00-13:00 and 13:00-19:00
  // touch but don't overlap, so that's allowed.
  const sorted = ranges.toSorted((a, b) => a.start.localeCompare(b.start));
  const overlaps = sorted.some(
    (range, index) => index > 0 && range.start < sorted[index - 1].end,
  );
  return overlaps ? "These hours overlap" : null;
}

const isWeekday = (day: number): day is Weekday =>
  WEEKDAYS.some(({ value }) => value === day);

/** A whole week. Each problem's path is the weekday it belongs to. */
export const weeklyHoursSchema = z
  .array(
    z.object({
      weekday: z
        .string()
        .regex(/^[0-6]$/)
        .transform(Number)
        .refine(isWeekday),
      start: z.string(),
      end: z.string(),
    }),
  )
  .max(70)
  .superRefine((rows, ctx) => {
    for (const { value } of WEEKDAYS) {
      const problem = checkDay(rows.filter((row) => row.weekday === value));
      if (problem) {
        ctx.addIssue({ code: "custom", path: [value], message: problem });
      }
    }
  });

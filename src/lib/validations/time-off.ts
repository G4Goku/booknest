import { z } from "zod";

import { getDayRange, toInstant } from "@/lib/time";
import { optionalText } from "@/lib/validations/text";

// z.iso.date() also refuses dates that don't exist, such as 2026-02-31.
const optionalTime = z.union(
  [z.literal(""), z.iso.time({ precision: -1 })],
  "Enter a time, or leave it empty",
);

export const timeOffSchema = z.object({
  startDate: z.iso.date("Choose the first day"),
  startTime: optionalTime,
  endDate: z.iso.date("Choose the last day"),
  endTime: optionalTime,
  reason: optionalText("Reason", 200),
});

export const TIME_OFF_FIELDS = [
  "startDate",
  "startTime",
  "endDate",
  "endTime",
  "reason",
] as const;

export type TimeOffField = (typeof TIME_OFF_FIELDS)[number];

type LocalPeriod = Record<
  "startDate" | "startTime" | "endDate" | "endTime",
  string
>;

/** The exact moments a period covers. Without times, it covers whole days. */
export function toPeriod(
  { startDate, startTime, endDate, endTime }: LocalPeriod,
  timeZone: string,
) {
  return {
    startsAt: startTime
      ? toInstant(startDate, startTime, timeZone)
      : getDayRange(startDate, timeZone).start,
    endsAt: endTime
      ? toInstant(endDate, endTime, timeZone)
      : getDayRange(endDate, timeZone).end,
  };
}

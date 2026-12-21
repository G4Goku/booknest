import { z } from "zod";

import { BOOKING_STATUSES } from "@/lib/booking-rules";

export const CALENDAR_VIEWS = ["day", "week"] as const;

/** The filters in the address of /bookings. Anything that makes no sense is ignored. */
export const bookingFiltersSchema = z.object({
  from: z.iso.date().optional().catch(undefined),
  to: z.iso.date().optional().catch(undefined),
  staff: z.uuid().optional().catch(undefined),
  service: z.uuid().optional().catch(undefined),
  status: z.enum(BOOKING_STATUSES).optional().catch(undefined),
  q: z.string().trim().max(100).catch(""),
  sort: z.enum(["latest", "soonest"]).catch("latest"),
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
});

export type BookingFilters = z.infer<typeof bookingFiltersSchema>;

export const calendarParamsSchema = z.object({
  view: z.enum(CALENDAR_VIEWS).catch("day"),
  date: z.iso.date().optional().catch(undefined),
  staff: z.uuid().optional().catch(undefined),
});

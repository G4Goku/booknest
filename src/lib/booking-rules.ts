const MINUTE = 60_000;

export type BookingStatus = "confirmed" | "cancelled" | "completed" | "no_show";

export const BOOKING_STATUSES = [
  "confirmed",
  "completed",
  "no_show",
  "cancelled",
] as const satisfies readonly BookingStatus[];

export const STATUS_LABELS: Record<BookingStatus, string> = {
  confirmed: "Confirmed",
  completed: "Completed",
  no_show: "No-show",
  cancelled: "Cancelled",
};

/** The last moment a customer can cancel or move a booking themselves. */
export function getChangeDeadline(startsAt: Date, cutoffMinutes: number) {
  return new Date(startsAt.getTime() - cutoffMinutes * MINUTE);
}

export function canCustomerChange(
  booking: { status: BookingStatus; startsAt: Date },
  cutoffMinutes: number,
  now: Date,
) {
  return (
    booking.status === "confirmed" &&
    now < getChangeDeadline(booking.startsAt, cutoffMinutes)
  );
}

/**
 * What the business can change a booking to. Nobody can be a no-show before the
 * booking starts, but "completed" and "no-show" can be swapped to fix a mistake.
 */
export function getNextStatuses(
  booking: { status: BookingStatus; startsAt: Date },
  now: Date,
): BookingStatus[] {
  const hasStarted = booking.startsAt <= now;
  switch (booking.status) {
    case "confirmed":
      return hasStarted ? ["completed", "no_show", "cancelled"] : ["cancelled"];
    case "completed":
      return ["no_show"];
    case "no_show":
      return ["completed"];
    case "cancelled":
      return [];
  }
}

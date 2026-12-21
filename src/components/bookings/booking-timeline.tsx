import { z } from "zod";

import { formatDate, formatMoment, formatTime } from "@/lib/time";
import type { getBooking } from "@/server/queries/bookings";

type Event = NonNullable<
  Awaited<ReturnType<typeof getBooking>>
>["events"][number];

const TITLES: Record<Event["type"], string> = {
  created: "Booked",
  rescheduled: "Moved",
  cancelled: "Cancelled",
  completed: "Marked as completed",
  no_show: "Marked as no-show",
};

// A jsonb column can hold anything, so TypeScript can't know its shape. Check it.
const movedSchema = z.object({ from: z.coerce.date(), to: z.coerce.date() });
const reasonSchema = z.object({ reason: z.string() });

export function BookingTimeline({
  events,
  timeZone,
}: {
  events: Event[];
  timeZone: string;
}) {
  return (
    <ol className="grid gap-4 border-l pl-4">
      {events.map(({ id, type, actorName, createdAt, data }) => {
        const moved = movedSchema.safeParse(data);
        const cancelled = reasonSchema.safeParse(data);
        return (
          <li key={id}>
            <p className="font-medium">
              {TITLES[type]} by {actorName ?? "the customer"}
            </p>
            {moved.success && (
              <p>
                From {formatMoment(moved.data.from, timeZone)} to{" "}
                {formatMoment(moved.data.to, timeZone)}
              </p>
            )}
            {cancelled.success && (
              <p className="wrap-anywhere">Reason: {cancelled.data.reason}</p>
            )}
            <p className="text-sm text-muted-foreground">
              {formatDate(createdAt, timeZone)},{" "}
              {formatTime(createdAt, timeZone)}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

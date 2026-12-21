import { cn } from "cn";
import Link from "next/link";

import { getVisibleHours, placeSideBySide } from "@/lib/calendar";
import { STATUS_LABELS } from "@/lib/booking-rules";
import { formatTime, toLocalMinutes } from "@/lib/time";
import type { BookingRow } from "@/server/queries/bookings";

const HOUR_HEIGHT = 64; // pixels
const MIN_HEIGHT = 24;
const LINE_HEIGHT = 16;
const MINUTES_IN_DAY = 24 * 60;

export type CalendarColumn = {
  id: string;
  title: string;
  isToday?: boolean;
  bookings: BookingRow[];
};

/** Bookings drawn by time: one column per person, or per day. */
export function CalendarGrid({
  columns,
  timeZone,
}: {
  columns: CalendarColumn[];
  timeZone: string;
}) {
  const placed = columns.map((column) => ({
    ...column,
    items: placeSideBySide(
      column.bookings.map((booking) => {
        const start = toLocalMinutes(booking.startsAt, timeZone);
        const length = booking.endsAt.getTime() - booking.startsAt.getTime();
        // One that runs past midnight stops at the bottom of its first day.
        const end = Math.min(start + length / 60_000, MINUTES_IN_DAY);
        return { booking, start, end };
      }),
    ),
  }));
  const { first, last } = getVisibleHours(placed.flatMap(({ items }) => items));
  const hours = Array.from({ length: last - first }, (_, i) => first + i);
  const toPixels = (minutes: number) => (minutes / 60) * HOUR_HEIGHT;

  return (
    // It can be wider than the screen, so it scrolls by itself. tabIndex lets people
    // without a mouse scroll it with the arrow keys.
    <div
      role="region"
      aria-label="Calendar"
      tabIndex={0}
      className="overflow-x-auto rounded-xl border outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="flex min-w-max">
        <div
          aria-hidden
          className="sticky left-0 z-10 w-14 bg-background pt-10"
        >
          {hours.map((hour) => (
            <div
              key={hour}
              style={{ height: HOUR_HEIGHT }}
              className="border-t pt-1 pr-2 text-right text-xs text-muted-foreground"
            >
              {hour % 12 || 12} {hour < 12 ? "am" : "pm"}
            </div>
          ))}
        </div>
        {placed.map(({ id, title, isToday, items }) => (
          <section key={id} className="min-w-32 flex-1 border-l">
            <h2
              className={cn(
                "flex h-10 items-center justify-center truncate px-2 text-sm",
                isToday ? "font-semibold" : "text-muted-foreground",
              )}
            >
              {title}
              {isToday && <span className="sr-only"> (today)</span>}
            </h2>
            <ul
              className="relative"
              style={{
                height: hours.length * HOUR_HEIGHT,
                backgroundImage:
                  "linear-gradient(var(--border) 1px, transparent 1px)",
                backgroundSize: `100% ${HOUR_HEIGHT}px`,
              }}
            >
              {items.map(({ booking, start, end, lane, lanes }) => (
                <li
                  key={booking.id}
                  className="absolute p-0.5"
                  style={{
                    top: toPixels(start - first * 60),
                    height: Math.max(toPixels(end - start), MIN_HEIGHT),
                    left: `${(lane / lanes) * 100}%`,
                    width: `${100 / lanes}%`,
                  }}
                >
                  <CalendarBooking
                    booking={booking}
                    timeZone={timeZone}
                    height={toPixels(end - start)}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function CalendarBooking({
  booking,
  timeZone,
  height,
}: {
  booking: BookingRow;
  timeZone: string;
  height: number;
}) {
  // The most useful first: a short booking only has room for one or two of these.
  const lines = [
    booking.customerName,
    formatTime(booking.startsAt, timeZone),
    `${booking.serviceName}, ${booking.staffName}`,
    ...(booking.status === "confirmed" ? [] : [STATUS_LABELS[booking.status]]),
  ];
  const room = Math.max(1, Math.floor((height - 10) / LINE_HEIGHT));

  return (
    <Link
      href={`/bookings/${booking.id}`}
      // Screen readers always get everything, and so does a mouse that rests on it.
      aria-label={lines.join(", ")}
      title={lines.join(", ")}
      className={cn(
        "block h-full overflow-hidden rounded-md border px-1.5 py-0.5 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring",
        booking.status === "confirmed"
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-muted",
      )}
    >
      {lines.slice(0, room).map((line, index) => (
        <span
          key={index}
          className={cn("block truncate", index === 0 && "font-medium")}
        >
          {line}
        </span>
      ))}
    </Link>
  );
}

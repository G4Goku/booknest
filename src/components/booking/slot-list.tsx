import Link from "next/link";

import { formatTime } from "@/lib/time";
import { getAvailableSlotsForDate } from "@/server/queries/slots";

type SlotListProps = {
  businessId: string;
  serviceId: string;
  staffId: string;
  date: string;
  timeZone: string;
  /** Where to look next when this day is full. */
  nextDayHref?: string;
};

// It loads its own data, so the page can show everything else first and stream this
// in when it's ready.
export async function SlotList({
  businessId,
  serviceId,
  staffId,
  date,
  timeZone,
  nextDayHref,
}: SlotListProps) {
  const slots = await getAvailableSlotsForDate(
    businessId,
    serviceId,
    staffId,
    date,
  );

  if (slots.length === 0) {
    return (
      <p className="text-muted-foreground">
        Nothing is free on this day.{" "}
        {nextDayHref && (
          <Link
            href={nextDayHref}
            scroll={false}
            className="text-foreground underline underline-offset-4"
          >
            Try the next day
          </Link>
        )}
      </p>
    );
  }

  return (
    <ul className={SLOT_GRID}>
      {slots.map(({ startsAt }) => (
        <li
          key={startsAt.getTime()}
          className="flex min-h-11 items-center justify-center rounded-lg border tabular-nums"
        >
          {formatTime(startsAt, timeZone)}
        </li>
      ))}
    </ul>
  );
}

const SLOT_GRID = "grid grid-cols-3 gap-2 sm:grid-cols-5";

export function SlotListSkeleton() {
  return (
    <div role="status" className="animate-pulse motion-reduce:animate-none">
      <span className="sr-only">Loading times…</span>
      <div className={SLOT_GRID}>
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="h-11 rounded-lg bg-muted" />
        ))}
      </div>
    </div>
  );
}

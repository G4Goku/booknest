import Link from "next/link";

import type { Slot } from "@/lib/slots";
import { formatTime } from "@/lib/time";

type SlotListProps = {
  slots: Promise<Slot[]>;
  timeZone: string;
  hrefFor: (startsAt: Date) => string;
  /** Where to look next when this day is full. */
  nextDayHref?: string;
};

const SLOT_GRID = "grid grid-cols-3 gap-2 sm:grid-cols-5";

// It waits for the times itself, so the page can show everything else first and
// stream this in when it's ready.
export async function SlotList({
  slots,
  timeZone,
  hrefFor,
  nextDayHref,
}: SlotListProps) {
  const free = await slots;

  if (free.length === 0) {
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
      {free.map(({ startsAt }) => (
        <li key={startsAt.getTime()}>
          <Link
            href={hrefFor(startsAt)}
            prefetch={false}
            className="flex min-h-11 items-center justify-center rounded-lg border tabular-nums outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {formatTime(startsAt, timeZone)}
          </Link>
        </li>
      ))}
    </ul>
  );
}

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

"use client";

import { useOptimistic, useState } from "react";

import { StatusBadge } from "@/components/bookings/status-badge";
import { Button } from "@/components/ui/button";
import type { BookingStatus as Status } from "@/lib/booking-rules";
import { setBookingOutcome } from "@/server/actions/bookings";

const OUTCOMES = [
  { status: "completed", label: "Mark as completed" },
  { status: "no_show", label: "Mark as no-show" },
] as const;

/** The status, and buttons for whether the customer came. */
export function BookingStatus({
  bookingId,
  status,
  next,
}: {
  bookingId: string;
  status: Status;
  /** What it may change to now. */
  next: Status[];
}) {
  // Shows the new status at once, before the server answers. When the action ends,
  // React goes back to the real `status`, so a failure undoes itself.
  const [shown, setShown] = useOptimistic(status);
  const [error, setError] = useState<string>();

  return (
    <div className="grid gap-3">
      <p>
        <span className="sr-only">Status: </span>
        <StatusBadge status={shown} />
      </p>
      <div className="flex flex-wrap gap-2 empty:hidden">
        {OUTCOMES.filter(
          (outcome) =>
            next.includes(outcome.status) && outcome.status !== shown,
        ).map((outcome) => (
          <form
            key={outcome.status}
            action={async () => {
              setError(undefined);
              setShown(outcome.status);
              const result = await setBookingOutcome(bookingId, outcome.status);
              if (!result.ok) setError(result.error);
            }}
          >
            <Button type="submit" variant="outline" size="lg">
              {outcome.label}
            </Button>
          </form>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

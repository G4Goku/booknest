import { ConfirmDialog } from "@/components/confirm-dialog";
import { formatPeriod } from "@/lib/time";
import { removeTimeOff } from "@/server/actions/availability";
import type { listUpcomingTimeOff } from "@/server/queries/availability";

type TimeOff = Awaited<ReturnType<typeof listUpcomingTimeOff>>[number];

// A Server Component, so the dates are formatted here, in the business's time zone,
// and the browser only receives finished text.
export function TimeOffList({
  timeOff,
  timeZone,
}: {
  timeOff: TimeOff[];
  timeZone: string;
}) {
  if (timeOff.length === 0) {
    return <p className="text-muted-foreground">No time off planned.</p>;
  }

  return (
    <ul className="max-w-md divide-y border-y">
      {timeOff.map(({ id, startsAt, endsAt, reason }) => {
        const period = formatPeriod(startsAt, endsAt, timeZone);
        return (
          <li key={id} className="flex items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="font-medium">{period}</p>
              {reason && (
                <p className="break-words text-muted-foreground">{reason}</p>
              )}
            </div>
            <ConfirmDialog
              trigger={
                <>
                  Remove
                  <span className="sr-only"> time off, {period}</span>
                </>
              }
              triggerSize="sm"
              title="Remove this time off?"
              description={`${period}. Customers will be able to book this time again.`}
              confirmLabel="Remove"
              pendingText="Removing…"
              action={removeTimeOff.bind(null, id)}
            />
          </li>
        );
      })}
    </ul>
  );
}

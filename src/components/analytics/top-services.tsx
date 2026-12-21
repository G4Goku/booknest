import { Widget } from "@/components/analytics/widget";
import { formatPaise } from "@/lib/money";
import {
  getTopServices,
  type AnalyticsScope,
} from "@/server/queries/analytics";

// Bars next to names are just boxes with a width, so this one needs no chart
// library and no JavaScript in the browser.
export async function TopServices({ scope }: { scope: AnalyticsScope }) {
  const services = await getTopServices(scope);

  return (
    <Widget title="Top services" hint="Bookings, and revenue when completed.">
      {services.length === 0 ? (
        <p className="text-muted-foreground">No bookings in these weeks.</p>
      ) : (
        <ol className="grid gap-4">
          {services.map(({ id, name, bookings, revenuePaise }) => (
            <li key={id} className="grid gap-1.5">
              <div className="flex justify-between gap-4">
                <span className="wrap-anywhere">{name}</span>
                <span className="shrink-0 tabular-nums">
                  {bookings}
                  <span className="text-muted-foreground">
                    {" "}
                    ({formatPaise(revenuePaise)})
                  </span>
                </span>
              </div>
              <div
                className="h-3 rounded-r-sm bg-chart-1"
                // The first service has the most, so it fills the width.
                style={{ width: `${(bookings / services[0].bookings) * 100}%` }}
              />
            </li>
          ))}
        </ol>
      )}
    </Widget>
  );
}

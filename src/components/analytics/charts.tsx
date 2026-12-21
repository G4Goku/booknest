import { ColumnChart } from "@/components/analytics/column-chart";
import { NumbersTable, Widget } from "@/components/analytics/widget";
import { fillHours, formatHour } from "@/lib/analytics";
import { formatPaise } from "@/lib/money";
import { addDays, formatDay } from "@/lib/time";
import {
  getBusyHours,
  getWeeklyTotals,
  type AnalyticsScope,
} from "@/server/queries/analytics";

type Props = { scope: AnalyticsScope };

// Each widget loads its own data. Inside its own <Suspense>, it appears as soon as
// its query is done, without waiting for the others.

export async function BookingsPerWeek({ scope }: Props) {
  const weeks = await getWeeklyTotals(scope);
  return (
    <Widget title="Bookings per week" hint="Without cancelled bookings.">
      <WeeklyChart
        name="Bookings per week"
        unit="bookings"
        weeks={weeks.map(({ monday, bookings }) => ({
          monday,
          value: bookings,
        }))}
      />
    </Widget>
  );
}

export async function RevenuePerWeek({ scope }: Props) {
  const weeks = await getWeeklyTotals(scope);
  return (
    <Widget title="Revenue per week" hint="From completed bookings.">
      <WeeklyChart
        name="Revenue per week"
        unit="paise"
        weeks={weeks.map(({ monday, revenuePaise }) => ({
          monday,
          value: revenuePaise,
        }))}
      />
    </Widget>
  );
}

export async function BusyHours({ scope }: Props) {
  const hours = fillHours(await getBusyHours(scope));
  const name = "Busiest hours";
  return (
    <Widget title={name} hint="By the time a booking starts.">
      {hours.length === 0 ? (
        <p className="text-muted-foreground">No bookings in these weeks.</p>
      ) : (
        <>
          <div className="h-56">
            <ColumnChart
              name={name}
              unit="bookings"
              data={hours.map(({ hour, bookings }) => ({
                label: formatHour(hour),
                title: `${formatHour(hour)} to ${formatHour((hour + 1) % 24)}`,
                value: bookings,
              }))}
            />
          </div>
          <NumbersTable
            columns={["Hour", "Bookings"]}
            rows={hours.map(({ hour, bookings }) => ({
              name: formatHour(hour),
              value: String(bookings),
            }))}
          />
        </>
      )}
    </Widget>
  );
}

function WeeklyChart({
  name,
  unit,
  weeks,
}: {
  name: string;
  unit: "bookings" | "paise";
  weeks: { monday: string; value: number }[];
}) {
  const data = weeks.map(({ monday, value }) => ({
    label: shortDay(monday),
    title: `${shortDay(monday)} to ${shortDay(addDays(monday, 6))}`,
    value,
  }));
  return (
    <>
      <div className="h-56">
        <ColumnChart name={name} unit={unit} data={data} />
      </div>
      <NumbersTable
        columns={["Week", unit === "paise" ? "Revenue" : "Bookings"]}
        rows={data.map(({ title, value }) => ({
          name: title,
          value: unit === "paise" ? formatPaise(value) : String(value),
        }))}
      />
    </>
  );
}

/** "2026-12-21" -> "21 Dec" */
function shortDay(date: string) {
  return `${Number(date.slice(8))} ${formatDay(date, "month")}`;
}

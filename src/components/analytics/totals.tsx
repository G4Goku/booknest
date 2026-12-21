import { getNoShowRate } from "@/lib/analytics";
import { formatPaise } from "@/lib/money";
import { getTotals, type AnalyticsScope } from "@/server/queries/analytics";

const percent = new Intl.NumberFormat("en-IN", {
  style: "percent",
  maximumFractionDigits: 1,
});

export async function Totals({ scope }: { scope: AnalyticsScope }) {
  const totals = await getTotals(scope);
  const noShowRate = getNoShowRate(totals);

  const figures = [
    {
      label: "Bookings",
      value: String(totals.bookings),
      detail: `${totals.cancelled} cancelled, not counted`,
    },
    {
      label: "Revenue",
      value: formatPaise(totals.revenuePaise),
      detail: `From ${totals.completed} completed`,
    },
    {
      label: "No-show rate",
      value: noShowRate === null ? "None yet" : percent.format(noShowRate),
      detail: `${totals.noShows} of ${totals.completed + totals.noShows} finished`,
    },
  ];

  return (
    <dl className="grid gap-4 sm:grid-cols-3">
      {figures.map(({ label, value, detail }) => (
        <div key={label} className="rounded-xl border p-5">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-2xl font-semibold tracking-tight">{value}</dd>
          <dd className="text-sm text-muted-foreground">{detail}</dd>
        </div>
      ))}
    </dl>
  );
}

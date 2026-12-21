import { formatDuration } from "@/lib/duration";
import { formatPaise } from "@/lib/money";
import { formatMoment } from "@/lib/time";

type BookingDetailsProps = {
  serviceName: string;
  staffName: string;
  startsAt: Date;
  timeZone: string;
  durationMinutes: number;
  pricePaise: number;
};

export function BookingDetails(props: BookingDetailsProps) {
  const zone = props.timeZone.replaceAll("_", " ");
  const rows = [
    ["When", `${formatMoment(props.startsAt, props.timeZone)} (${zone} time)`],
    ["Service", props.serviceName],
    ["With", props.staffName],
    ["Length", formatDuration(props.durationMinutes)],
    ["Price", formatPaise(props.pricePaise)],
  ];

  return (
    <dl className="divide-y border-y">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[5rem_1fr] gap-4 py-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

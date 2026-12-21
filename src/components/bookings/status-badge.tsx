import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS, type BookingStatus } from "@/lib/booking-rules";

const VARIANTS = {
  confirmed: "default",
  completed: "secondary",
  no_show: "destructive",
  cancelled: "outline",
} as const;

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <Badge
      variant={VARIANTS[status]}
      // The badge's own red is too light to read easily on pink.
      className={status === "no_show" ? "text-red-800" : undefined}
    >
      {STATUS_LABELS[status]}
    </Badge>
  );
}

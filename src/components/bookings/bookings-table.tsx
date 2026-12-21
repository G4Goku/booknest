import Link from "next/link";

import { StatusBadge } from "@/components/bookings/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatTime } from "@/lib/time";
import type { BookingRow } from "@/server/queries/bookings";

export function BookingsTable({
  bookings,
  timeZone,
  forOneCustomer = false,
}: {
  bookings: BookingRow[];
  timeZone: string;
  /** Leaves out the name, which would be the same in every row. */
  forOneCustomer?: boolean;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>When</TableHead>
          {!forOneCustomer && <TableHead>Customer</TableHead>}
          <TableHead className={forOneCustomer ? undefined : "max-lg:hidden"}>
            Service
          </TableHead>
          <TableHead className="max-lg:hidden">With</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {bookings.map((booking) => (
          <TableRow key={booking.id}>
            <TableCell className="tabular-nums">
              {formatDate(booking.startsAt, timeZone)}
              <span className="block text-muted-foreground">
                {formatTime(booking.startsAt, timeZone)}
              </span>
            </TableCell>
            <TableCell className="whitespace-normal">
              <Link
                href={`/bookings/${booking.id}`}
                className="font-medium wrap-anywhere underline-offset-4 hover:underline"
              >
                {forOneCustomer ? booking.serviceName : booking.customerName}
              </Link>
              {/* Small screens have no room for these columns. */}
              <span className="block wrap-anywhere text-muted-foreground lg:hidden">
                {!forOneCustomer && `${booking.serviceName}, `}
                {booking.staffName}
              </span>
            </TableCell>
            {!forOneCustomer && (
              <TableCell className="whitespace-normal max-lg:hidden">
                {booking.serviceName}
              </TableCell>
            )}
            <TableCell className="whitespace-normal max-lg:hidden">
              {booking.staffName}
            </TableCell>
            <TableCell>
              <StatusBadge status={booking.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

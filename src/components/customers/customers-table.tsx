import Link from "next/link";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPaise } from "@/lib/money";
import { formatDate } from "@/lib/time";
import type { listCustomers } from "@/server/queries/customers";

type CustomersTableProps = {
  customers: Awaited<ReturnType<typeof listCustomers>>["rows"];
  timeZone: string;
};

export function CustomersTable({ customers, timeZone }: CustomersTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Customer</TableHead>
          <TableHead className="text-right">Visits</TableHead>
          <TableHead className="max-sm:hidden">Last visit</TableHead>
          <TableHead className="text-right">Total spent</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {customers.map((customer) => (
          <TableRow key={customer.id}>
            <TableCell className="whitespace-normal">
              <Link
                href={`/customers/${customer.id}`}
                className="font-medium wrap-anywhere underline-offset-4 hover:underline"
              >
                {customer.name}
              </Link>
              <span className="block max-w-40 truncate text-muted-foreground sm:max-w-none">
                {customer.email}
              </span>
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {customer.visits}
            </TableCell>
            <TableCell className="tabular-nums max-sm:hidden">
              {customer.lastVisit
                ? formatDate(customer.lastVisit, timeZone)
                : "Not yet"}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatPaise(customer.spentPaise)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

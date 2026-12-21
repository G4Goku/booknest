import type { ReactNode } from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type WidgetProps = { title: string; hint?: string; children: ReactNode };

/** The frame of one part of the analytics page. */
export function Widget({ title, hint, children }: WidgetProps) {
  return (
    <section className="grid content-start gap-4 rounded-xl border p-5">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

/** Keeps the space while a widget loads, so nothing jumps when it arrives. */
export function WidgetSkeleton({ height }: { height: string }) {
  return (
    <div
      role="status"
      className={`animate-pulse rounded-xl bg-muted motion-reduce:animate-none ${height}`}
    >
      <span className="sr-only">Loading…</span>
    </div>
  );
}

/** The same numbers as text, for anyone who can't use the chart. */
export function NumbersTable({
  columns,
  rows,
}: {
  columns: [string, string];
  rows: { name: string; value: string }[];
}) {
  return (
    <details>
      <summary className="w-fit cursor-pointer text-sm text-muted-foreground underline underline-offset-4">
        Show the numbers
      </summary>
      <Table className="mt-2">
        <TableHeader>
          <TableRow>
            <TableHead>{columns[0]}</TableHead>
            <TableHead className="text-right">{columns[1]}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ name, value }) => (
            <TableRow key={name}>
              <TableCell>{name}</TableCell>
              <TableCell className="text-right tabular-nums">{value}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </details>
  );
}

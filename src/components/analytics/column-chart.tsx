"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import { formatPaise } from "@/lib/money";

type Column = {
  /** Short text below the column, such as "21 Dec". */
  label: string;
  /** The tooltip's text, such as "Week of 21 December". */
  title: string;
  value: number;
};

type ColumnChartProps = {
  /** What the chart shows, for screen readers. */
  name: string;
  data: Column[];
  unit: "bookings" | "paise";
};

// Recharts measures the page and follows the mouse, so it needs the browser. The
// numbers are still loaded on the server and arrive here as plain data.
export function ColumnChart({ name, data, unit }: ColumnChartProps) {
  // Functions can't cross from server to client, so the page says which unit it is.
  const format = (value: number) =>
    unit === "paise" ? formatPaise(value) : String(value);

  return (
    <BarChart
      responsive
      accessibilityLayer
      aria-label={name}
      data={data}
      margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
      style={{ width: "100%", height: "100%" }}
    >
      <CartesianGrid vertical={false} stroke="var(--border)" />
      <XAxis
        dataKey="label"
        tickLine={false}
        axisLine={{ stroke: "var(--border)" }}
        tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
        tickMargin={8}
        minTickGap={12}
      />
      <YAxis
        width="auto"
        allowDecimals={false}
        tickLine={false}
        axisLine={false}
        tickFormatter={format}
        tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
      />
      <Tooltip
        cursor={{ fill: "var(--muted)" }}
        isAnimationActive={false}
        content={(props) => <ColumnTooltip {...props} format={format} />}
      />
      <Bar
        dataKey="value"
        fill="var(--chart-1)"
        maxBarSize={24}
        radius={[4, 4, 0, 0]}
        isAnimationActive={false}
      />
    </BarChart>
  );
}

function ColumnTooltip({
  active,
  payload,
  format,
}: Pick<TooltipContentProps, "active" | "payload"> & {
  format: (value: number) => string;
}) {
  const column = payload?.[0]?.payload as Column | undefined;
  if (!active || !column) return null;

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-popover-foreground shadow-md">
      <p className="font-semibold tabular-nums">{format(column.value)}</p>
      <p className="text-sm text-muted-foreground">{column.title}</p>
    </div>
  );
}

import { XIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Weekday } from "@/lib/weekdays";

export type HoursRow = {
  /** Only for React's `key`, so removing a row doesn't mix up the others. */
  id: number;
  weekday: Weekday;
  start: string;
  end: string;
};

type DayHoursProps = {
  weekday: Weekday;
  label: string;
  rows: HoursRow[];
  error?: string;
  onAdd: () => void;
  onChange: (id: number, change: { start?: string; end?: string }) => void;
  onRemove: (id: number) => void;
  /** An extra button, such as "Copy to Tuesday-Friday". */
  children?: ReactNode;
};

export function DayHours({
  weekday,
  label,
  rows,
  error,
  onAdd,
  onChange,
  onRemove,
  children,
}: DayHoursProps) {
  const errorId = `hours-error-${weekday}`;
  const addId = `hours-add-${weekday}`;

  return (
    <fieldset className="grid gap-x-4 gap-y-2 border-t py-3 sm:grid-cols-[7rem_1fr]">
      {/* A <legend> can't be placed in a grid column, so it is for screen readers. */}
      <legend className="sr-only">{label}</legend>
      <p aria-hidden className="font-medium sm:pt-1">
        {label}
      </p>
      <div className="grid justify-items-start gap-2">
        {rows.length === 0 && (
          <p className="text-muted-foreground sm:pt-1">Not working</p>
        )}
        {rows.map((row, index) => {
          const input = {
            type: "time",
            required: true,
            "aria-invalid": error ? true : undefined,
            "aria-describedby": error ? errorId : undefined,
            className: "w-auto",
          } as const;
          // "Monday start", then "Monday start 2" for a second range.
          const suffix = index > 0 ? ` ${index + 1}` : "";

          return (
            <div key={row.id} className="flex items-center gap-2">
              <input type="hidden" name="weekday" value={weekday} />
              <Input
                {...input}
                name="start"
                aria-label={`${label} start${suffix}`}
                value={row.start}
                onChange={(event) =>
                  onChange(row.id, { start: event.target.value })
                }
              />
              <span aria-hidden>to</span>
              <Input
                {...input}
                name="end"
                aria-label={`${label} end${suffix}`}
                value={row.end}
                onChange={(event) =>
                  onChange(row.id, { end: event.target.value })
                }
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${label} hours${suffix}`}
                onClick={() => {
                  onRemove(row.id);
                  // This button is about to disappear, so move keyboard focus on.
                  document.getElementById(addId)?.focus();
                }}
              >
                <XIcon />
              </Button>
            </div>
          );
        })}
        {error && (
          <p id={errorId} className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            id={addId}
            type="button"
            variant="outline"
            size="sm"
            onClick={onAdd}
          >
            Add hours
            <span className="sr-only"> on {label}</span>
          </Button>
          {children}
        </div>
      </div>
    </fieldset>
  );
}

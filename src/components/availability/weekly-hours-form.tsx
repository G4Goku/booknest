"use client";

import { useActionState, useRef, useState } from "react";

import { DayHours, type HoursRow } from "@/components/availability/day-hours";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import {
  MONDAY,
  TUESDAY_TO_FRIDAY,
  WEEKDAYS,
  type Weekday,
} from "@/lib/weekdays";
import type { WeeklyHoursState } from "@/server/actions/availability";

type WeeklyHoursFormProps = {
  action: (
    previous: WeeklyHoursState,
    formData: FormData,
  ) => Promise<WeeklyHoursState>;
  hours: { weekday: number; start: string; end: string }[];
};

export function WeeklyHoursForm({ action, hours }: WeeklyHoursFormProps) {
  const [state, formAction] = useActionState(action, null);
  const [edited, setEdited] = useState(false);

  // The number of rows changes, so they live in state. Text and time inputs keep
  // their value when React resets the form; only checkboxes don't.
  const [rows, setRows] = useState<HoursRow[]>(() =>
    hours.map((row, id) => ({ ...row, id, weekday: row.weekday as Weekday })),
  );
  const nextId = useRef(hours.length);

  function change(update: (rows: HoursRow[]) => HoursRow[]) {
    setRows(update);
    setEdited(true);
  }

  function add(weekday: Weekday) {
    const id = nextId.current++;
    change((rows) => {
      // Suggest a normal day. A second range is for a break, so leave it empty.
      const isFirst = !rows.some((row) => row.weekday === weekday);
      const times = isFirst
        ? { start: "10:00", end: "18:00" }
        : { start: "", end: "" };
      return [...rows, { id, weekday, ...times }];
    });
  }

  function copyMonday() {
    const copies = TUESDAY_TO_FRIDAY.flatMap((weekday) =>
      rows
        .filter((row) => row.weekday === MONDAY)
        .map((row) => ({ ...row, weekday, id: nextId.current++ })),
    );
    change((rows) => [
      ...rows.filter((row) => !TUESDAY_TO_FRIDAY.includes(row.weekday)),
      ...copies,
    ]);
  }

  const failed = state?.ok === false ? state : undefined;

  return (
    <form
      action={formAction}
      onSubmit={() => setEdited(false)}
      noValidate
      className="max-w-md"
    >
      {WEEKDAYS.map(({ value, label }) => {
        const dayRows = rows.filter((row) => row.weekday === value);
        return (
          <DayHours
            key={value}
            weekday={value}
            label={label}
            rows={dayRows}
            error={failed?.fieldErrors?.[value]?.[0]}
            onAdd={() => add(value)}
            onChange={(id, times) =>
              change((rows) =>
                rows.map((row) => (row.id === id ? { ...row, ...times } : row)),
              )
            }
            onRemove={(id) =>
              change((rows) => rows.filter((row) => row.id !== id))
            }
          >
            {value === MONDAY && dayRows.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={copyMonday}
              >
                Copy to Tuesday–Friday
              </Button>
            )}
          </DayHours>
        );
      })}
      <div className="flex flex-wrap items-center gap-4 border-t pt-4">
        <SubmitButton className="w-auto" pendingText="Saving…">
          Save hours
        </SubmitButton>
        {/* Always on the page, so screen readers notice when the text appears. */}
        <p role="status" className="text-sm text-muted-foreground">
          {state?.ok && !edited && "Hours saved"}
          {failed?.error && !edited && (
            <span className="text-destructive">{failed.error}</span>
          )}
        </p>
      </div>
    </form>
  );
}

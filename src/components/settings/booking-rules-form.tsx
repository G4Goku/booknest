"use client";

import { useActionState, useState } from "react";

import { FieldShell, FormField } from "@/components/form-field";
import { NativeSelect } from "@/components/native-select";
import { SubmitButton } from "@/components/submit-button";
import { formatNotice } from "@/lib/duration";
import {
  NOTICE_OPTIONS,
  SLOT_INTERVAL_OPTIONS,
  type BookingRulesField,
} from "@/lib/validations/business";
import { updateBookingRules } from "@/server/actions/business";

const SELECTS = [
  {
    name: "minNoticeMinutes",
    label: "Shortest notice",
    hint: "How long before the start customers can still book.",
    options: NOTICE_OPTIONS,
  },
  {
    name: "cancelCutoffMinutes",
    label: "Latest change",
    hint: "How long before the start customers can still cancel or move a booking.",
    options: NOTICE_OPTIONS,
  },
  {
    name: "slotIntervalMinutes",
    label: "Time between start times",
    hint: "With 30 minutes, customers can choose 10:00, 10:30, 11:00 and so on.",
    options: SLOT_INTERVAL_OPTIONS,
  },
] as const;

export function BookingRulesForm({
  rules,
}: {
  rules: Record<BookingRulesField, string>;
}) {
  const [state, formAction] = useActionState(updateBookingRules, null);
  const [edited, setEdited] = useState(false);
  const failed = state?.ok === false ? state : undefined;
  const values = { ...rules, ...failed?.values };

  return (
    <form
      action={formAction}
      onChange={() => setEdited(true)}
      onSubmit={() => setEdited(false)}
      noValidate
      className="grid max-w-md gap-5"
    >
      {SELECTS.map(({ name, label, hint, options }) => (
        <FieldShell
          key={name}
          name={name}
          label={label}
          hint={hint}
          errors={failed?.fieldErrors?.[name]}
        >
          {(control) => (
            <NativeSelect {...control} defaultValue={values[name]}>
              {options.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {formatNotice(minutes)}
                </option>
              ))}
            </NativeSelect>
          )}
        </FieldShell>
      ))}
      <FormField
        name="bookingWindowDays"
        label="Days ahead"
        inputMode="numeric"
        hint="How far in the future customers can book, from 1 to 365 days."
        defaultValue={values.bookingWindowDays}
        errors={failed?.fieldErrors?.bookingWindowDays}
      />
      <div className="flex items-center gap-4">
        <SubmitButton className="w-auto" pendingText="Saving…">
          Save rules
        </SubmitButton>
        <p role="status" className="text-sm text-muted-foreground">
          {state?.ok && !edited ? "Rules saved" : ""}
        </p>
      </div>
    </form>
  );
}

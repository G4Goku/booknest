"use client";

import { useActionState, useState } from "react";

import { FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import type { TimeOffState } from "@/server/actions/availability";

type TimeOffFormProps = {
  action: (previous: TimeOffState, formData: FormData) => Promise<TimeOffState>;
};

export function TimeOffForm({ action }: TimeOffFormProps) {
  const [state, formAction] = useActionState(action, null);
  const [edited, setEdited] = useState(false);

  const failed = state?.ok === false ? state : undefined;
  const values = failed?.values;
  const errors = failed?.fieldErrors;

  return (
    <form
      action={formAction}
      onChange={() => setEdited(true)}
      onSubmit={() => setEdited(false)}
      noValidate
      className="grid max-w-md gap-4 rounded-xl border p-4"
    >
      <div>
        <h3 className="font-medium">Add time off</h3>
        <p className="text-sm text-muted-foreground">
          Leave the times empty for whole days.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          name="startDate"
          label="First day"
          type="date"
          defaultValue={values?.startDate}
          errors={errors?.startDate}
        />
        <FormField
          name="startTime"
          label="From (optional)"
          type="time"
          defaultValue={values?.startTime}
          errors={errors?.startTime}
        />
        <FormField
          name="endDate"
          label="Last day"
          type="date"
          defaultValue={values?.endDate}
          errors={errors?.endDate}
        />
        <FormField
          name="endTime"
          label="Until (optional)"
          type="time"
          defaultValue={values?.endTime}
          errors={errors?.endTime}
        />
      </div>
      <FormField
        name="reason"
        label="Reason (optional)"
        autoComplete="off"
        hint="Only your team sees this."
        defaultValue={values?.reason}
        errors={errors?.reason}
      />
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton className="w-auto" pendingText="Adding…">
          Add time off
        </SubmitButton>
        {/* Always on the page, so screen readers notice when the text appears. */}
        <p role="status" className="text-sm text-muted-foreground">
          {state?.ok && !edited ? "Time off added" : ""}
        </p>
      </div>
    </form>
  );
}

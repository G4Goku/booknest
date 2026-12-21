"use client";

import { useActionState } from "react";

import { FieldShell, FormField } from "@/components/form-field";
import { NativeSelect } from "@/components/native-select";
import { SubmitButton } from "@/components/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { createManualBooking } from "@/server/actions/bookings";

type Option = { id: string; name: string };

type ManualBookingFormProps = {
  services: Option[];
  staff: Option[];
  /** Filled in at the start. */
  defaults: { date: string; staff: string };
};

export function ManualBookingForm({
  services,
  staff,
  defaults,
}: ManualBookingFormProps) {
  const [state, formAction] = useActionState(createManualBooking, null);
  const failed = state?.ok === false ? state : undefined;
  const values = { ...defaults, ...failed?.values };
  const errors = failed?.fieldErrors;

  const selects = [
    { name: "service", label: "Service", options: services },
    { name: "staff", label: "With", options: staff },
  ] as const;

  return (
    <form action={formAction} noValidate className="grid max-w-md gap-5">
      {selects.map(({ name, label, options }) => (
        <FieldShell
          key={name}
          name={name}
          label={label}
          errors={errors?.[name]}
        >
          {(control) => (
            <NativeSelect
              {...control}
              defaultValue={
                values[name] ?? (options.length === 1 ? options[0].id : "")
              }
            >
              <option value="">Choose</option>
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </NativeSelect>
          )}
        </FieldShell>
      ))}
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          name="date"
          label="Day"
          type="date"
          defaultValue={values.date}
          errors={errors?.date}
        />
        <FormField
          name="time"
          label="Start"
          type="time"
          defaultValue={values.time}
          errors={errors?.time}
        />
      </div>
      <FormField
        name="name"
        label="Customer's name"
        autoComplete="off"
        defaultValue={values.name}
        errors={errors?.name}
      />
      <FormField
        name="email"
        label="Customer's email"
        type="email"
        autoComplete="off"
        hint="They get a confirmation, with a link to change or cancel."
        defaultValue={values.email}
        errors={errors?.email}
      />
      <FormField
        name="phone"
        label="Phone (optional)"
        type="tel"
        autoComplete="off"
        defaultValue={values.phone}
        errors={errors?.phone}
      />
      <FieldShell name="notes" label="Notes (optional)" errors={errors?.notes}>
        {(control) => <Textarea {...control} defaultValue={values.notes} />}
      </FieldShell>
      <SubmitButton className="w-fit px-4" pendingText="Adding…">
        Add booking
      </SubmitButton>
    </form>
  );
}

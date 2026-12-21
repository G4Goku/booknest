"use client";

import { useActionState } from "react";

import { FieldShell, FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { Textarea } from "@/components/ui/textarea";
import type { PublicBookingState } from "@/server/actions/public-bookings";

type CustomerFormProps = {
  action: (
    previous: PublicBookingState,
    formData: FormData,
  ) => Promise<PublicBookingState>;
};

export function CustomerForm({ action }: CustomerFormProps) {
  const [state, formAction] = useActionState(action, null);
  const failed = state?.ok === false ? state : undefined;
  const values = failed?.values;
  const errors = failed?.fieldErrors;

  return (
    <form action={formAction} noValidate className="grid max-w-md gap-5">
      <FormField
        name="name"
        label="Your name"
        autoComplete="name"
        defaultValue={values?.name}
        errors={errors?.name}
      />
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        hint="We'll send your confirmation here, with a link to change or cancel."
        defaultValue={values?.email}
        errors={errors?.email}
      />
      <FormField
        name="phone"
        label="Phone (optional)"
        type="tel"
        autoComplete="tel"
        defaultValue={values?.phone}
        errors={errors?.phone}
      />
      <FieldShell
        name="notes"
        label="Anything we should know? (optional)"
        errors={errors?.notes}
      >
        {(control) => <Textarea {...control} defaultValue={values?.notes} />}
      </FieldShell>
      {failed?.error && (
        <p role="alert" className="text-destructive">
          {failed.error}
        </p>
      )}
      <SubmitButton pendingText="Booking…">Book this time</SubmitButton>
    </form>
  );
}

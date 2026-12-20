"use client";

import Link from "next/link";
import { useActionState } from "react";

import { FieldShell, FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ServiceField } from "@/lib/validations/service";
import type { ServiceFormState } from "@/server/actions/services";

type ServiceFormProps = {
  /** createService now; editing will pass its own action to the same form. */
  action: (
    previous: ServiceFormState,
    formData: FormData,
  ) => Promise<ServiceFormState>;
  defaultValues: Record<ServiceField, string>;
  submitLabel: string;
};

export function ServiceForm({
  action,
  defaultValues,
  submitLabel,
}: ServiceFormProps) {
  const [state, formAction] = useActionState(action, null);
  const failed = state?.ok === false ? state : undefined;
  const values = { ...defaultValues, ...failed?.values };
  const errors = failed?.fieldErrors;

  return (
    <form action={formAction} noValidate className="grid max-w-md gap-5">
      <FormField
        name="name"
        label="Name"
        autoComplete="off"
        defaultValue={values.name}
        errors={errors?.name}
      />
      <FieldShell
        name="description"
        label="Description (optional)"
        errors={errors?.description}
      >
        {(control) => (
          <Textarea {...control} defaultValue={values.description} />
        )}
      </FieldShell>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          name="durationMinutes"
          label="Duration (minutes)"
          inputMode="numeric"
          defaultValue={values.durationMinutes}
          errors={errors?.durationMinutes}
        />
        <FormField
          name="bufferMinutes"
          label="Gap after (minutes)"
          inputMode="numeric"
          hint="Time to clean up. Customers don't see it."
          defaultValue={values.bufferMinutes}
          errors={errors?.bufferMinutes}
        />
      </div>
      <FormField
        name="price"
        label="Price (₹)"
        inputMode="decimal"
        defaultValue={values.price}
        errors={errors?.price}
      />
      <div className="flex items-center gap-2">
        <div>
          <SubmitButton pendingText="Saving…">{submitLabel}</SubmitButton>
        </div>
        <Link
          href="/services"
          className={buttonVariants({ variant: "ghost", size: "lg" })}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

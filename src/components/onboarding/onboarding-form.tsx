"use client";

import { useActionState, useState } from "react";

import { FieldShell, FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { slugify } from "@/lib/slug";
import { createBusiness } from "@/server/actions/business";

type OnboardingFormProps = {
  /** Start of the public link, such as "booknest.app/b/" */
  linkPrefix: string;
  timezones: readonly string[];
  defaultTimezone: string;
};

export function OnboardingForm({
  linkPrefix,
  timezones,
  defaultTimezone,
}: OnboardingFormProps) {
  const [state, formAction] = useActionState(createBusiness, null);
  const failed = state?.ok === false ? state : undefined;

  const [name, setName] = useState("");
  // null until the user edits the link; until then it follows the name.
  const [editedSlug, setEditedSlug] = useState<string | null>(null);
  const slug = editedSlug ?? slugify(name);
  const timezone = failed?.values?.timezone ?? defaultTimezone;

  return (
    <form action={formAction} noValidate className="grid gap-4">
      {failed?.error && (
        <p role="alert" className="text-sm text-destructive">
          {failed.error}
        </p>
      )}
      <FormField
        name="name"
        label="Business name"
        autoComplete="organization"
        value={name}
        onChange={(event) => setName(event.target.value)}
        errors={failed?.fieldErrors?.name}
      />
      <FormField
        name="slug"
        label="Booking link"
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        value={slug}
        onChange={(event) => setEditedSlug(event.target.value)}
        hint={
          <span className="break-all">
            {linkPrefix}
            {slug || "your-business"}
          </span>
        }
        errors={failed?.fieldErrors?.slug}
      />
      <FieldShell
        name="timezone"
        label="Time zone"
        hint="Your opening hours and bookings use this time zone."
        errors={failed?.fieldErrors?.timezone}
      >
        {(control) => (
          <select
            {...control}
            // React doesn't restore a <select> after it resets the form, so
            // remount it when the value to show changes.
            key={timezone}
            defaultValue={timezone}
            className="h-8 w-full rounded-lg border border-input bg-background px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm"
          >
            {timezones.map((zone) => (
              <option key={zone} value={zone}>
                {zone.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        )}
      </FieldShell>
      <FormField
        name="phone"
        label="Phone (optional)"
        type="tel"
        autoComplete="tel"
        defaultValue={failed?.values?.phone}
        errors={failed?.fieldErrors?.phone}
      />
      <FormField
        name="address"
        label="Address (optional)"
        autoComplete="street-address"
        defaultValue={failed?.values?.address}
        errors={failed?.fieldErrors?.address}
      />
      <SubmitButton pendingText="Creating business…">
        Create business
      </SubmitButton>
    </form>
  );
}

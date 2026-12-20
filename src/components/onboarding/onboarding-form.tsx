"use client";

import { useActionState, useState } from "react";

import { FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { TimezoneField } from "@/components/timezone-field";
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
      <TimezoneField
        timezones={timezones}
        value={failed?.values?.timezone ?? defaultTimezone}
        hint="Your opening hours and bookings use this time zone."
        errors={failed?.fieldErrors?.timezone}
      />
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

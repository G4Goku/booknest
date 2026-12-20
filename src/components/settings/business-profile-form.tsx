"use client";

import { useActionState, useState } from "react";

import { FieldShell, FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { TimezoneField } from "@/components/timezone-field";
import { Textarea } from "@/components/ui/textarea";
import type { BusinessProfileField } from "@/lib/validations/business";
import { updateBusinessProfile } from "@/server/actions/business";

type BusinessProfileFormProps = {
  /** What is saved now. */
  profile: Record<BusinessProfileField, string>;
  /** Start of the public link, such as "booknest.app/b/" */
  linkPrefix: string;
  timezones: readonly string[];
};

export function BusinessProfileForm({
  profile,
  linkPrefix,
  timezones,
}: BusinessProfileFormProps) {
  const [state, formAction] = useActionState(updateBusinessProfile, null);
  // Hides "Changes saved" once there are new changes that aren't.
  const [edited, setEdited] = useState(false);

  const failed = state?.ok === false ? state : undefined;
  const values = { ...profile, ...failed?.values };
  const errors = failed?.fieldErrors;

  return (
    <form
      action={formAction}
      onChange={() => setEdited(true)}
      onSubmit={() => setEdited(false)}
      noValidate
      className="grid max-w-md gap-5"
    >
      <FormField
        name="name"
        label="Business name"
        autoComplete="organization"
        defaultValue={values.name}
        errors={errors?.name}
      />
      <FormField
        name="slug"
        label="Booking link"
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        defaultValue={values.slug}
        hint={
          <>
            <span className="block break-all">
              {linkPrefix}
              {profile.slug}
            </span>
            If you change it, the old link stops working.
          </>
        }
        errors={errors?.slug}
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
      <FormField
        name="phone"
        label="Phone (optional)"
        type="tel"
        autoComplete="tel"
        defaultValue={values.phone}
        errors={errors?.phone}
      />
      <FormField
        name="address"
        label="Address (optional)"
        autoComplete="street-address"
        defaultValue={values.address}
        errors={errors?.address}
      />
      <TimezoneField
        timezones={timezones}
        value={values.timezone}
        hint="Only change this if it's wrong. Bookings you already have will show at a different time of day."
        errors={errors?.timezone}
      />
      <div className="flex items-center gap-4">
        <SubmitButton className="w-auto" pendingText="Saving…">
          Save changes
        </SubmitButton>
        {/* Always on the page, so screen readers notice when the text appears. */}
        <p role="status" className="text-sm text-muted-foreground">
          {state?.ok && !edited ? "Changes saved" : ""}
        </p>
      </div>
    </form>
  );
}

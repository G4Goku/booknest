"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { ServiceCheckboxes } from "@/components/team/service-checkboxes";
import { buttonVariants } from "@/components/ui/button";
import type { MemberFormState } from "@/server/actions/team";

type MemberFormProps = {
  action: (
    previous: MemberFormState,
    formData: FormData,
  ) => Promise<MemberFormState>;
  member: { displayName: string; isBookable: boolean };
  services: {
    id: string;
    name: string;
    isActive: boolean;
    isAssigned: boolean;
  }[];
};

export function MemberForm({ action, member, services }: MemberFormProps) {
  const [state, formAction] = useActionState(action, null);
  // Hides "Changes saved" once there are new changes that aren't.
  const [edited, setEdited] = useState(false);

  const failed = state?.ok === false ? state : undefined;
  // After each save, React resets the form to its default values. So every field
  // uses defaultValue or defaultChecked: what was sent if the save was refused, or
  // what is saved now. Don't use `checked` with state here: the reset clears the
  // boxes on screen while the state still says they're ticked.
  const isBookable = failed?.values
    ? failed.values.isBookable === "on"
    : member.isBookable;
  const selected =
    failed?.values?.serviceIds?.split(",") ??
    services.filter((service) => service.isAssigned).map(({ id }) => id);

  return (
    <form
      action={formAction}
      onChange={() => setEdited(true)}
      onSubmit={() => setEdited(false)}
      noValidate
      className="grid max-w-md gap-6"
    >
      <FormField
        name="displayName"
        label="Name"
        autoComplete="off"
        hint="Customers see this name when they book."
        defaultValue={failed?.values?.displayName ?? member.displayName}
        errors={failed?.fieldErrors?.displayName}
      />
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          name="isBookable"
          defaultChecked={isBookable}
          className="mt-1 size-4 accent-primary"
        />
        <span>
          <span className="font-medium">Takes bookings</span>
          <span className="block text-sm text-muted-foreground">
            Turn this off for people who don&apos;t see customers.
          </span>
        </span>
      </label>
      <ServiceCheckboxes
        services={services}
        selected={selected}
        error={failed?.fieldErrors?.serviceIds?.[0]}
      />
      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton className="w-auto" pendingText="Saving…">
          Save changes
        </SubmitButton>
        <Link
          href="/team"
          className={buttonVariants({ variant: "ghost", size: "lg" })}
        >
          Back to team
        </Link>
        {/* Always on the page, so screen readers notice when the text appears. */}
        <p role="status" className="text-sm text-muted-foreground">
          {state?.ok && !edited ? "Changes saved" : ""}
        </p>
      </div>
    </form>
  );
}

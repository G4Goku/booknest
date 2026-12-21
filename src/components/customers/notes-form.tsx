"use client";

import { useActionState, useState } from "react";

import { FieldShell } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { updateCustomerNotes } from "@/server/actions/customers";

export function NotesForm({
  customerId,
  notes,
}: {
  customerId: string;
  notes: string;
}) {
  const [state, formAction] = useActionState(
    updateCustomerNotes.bind(null, customerId),
    null,
  );
  const [edited, setEdited] = useState(false);
  const failed = state?.ok === false ? state : undefined;

  return (
    <form
      action={formAction}
      onChange={() => setEdited(true)}
      onSubmit={() => setEdited(false)}
      className="grid gap-4"
    >
      <FieldShell
        name="notes"
        label="Notes"
        hint="Only your team can see these."
        errors={failed?.fieldErrors?.notes}
      >
        {(control) => (
          <Textarea
            {...control}
            defaultValue={failed?.values?.notes ?? notes}
          />
        )}
      </FieldShell>
      <div className="flex items-center gap-4">
        <SubmitButton className="w-auto" pendingText="Saving…">
          Save notes
        </SubmitButton>
        <p role="status" className="text-sm text-muted-foreground">
          {state?.ok && !edited ? "Notes saved" : ""}
        </p>
      </div>
    </form>
  );
}

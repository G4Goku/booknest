"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/components/submit-button";
import type { ActionResult } from "@/lib/action-result";

export function MoveForm({
  action,
}: {
  action: () => Promise<ActionResult | null>;
}) {
  const [state, formAction] = useActionState(action, null);

  return (
    <form action={formAction} className="grid gap-3">
      {state?.ok === false && (
        <p role="alert" className="text-destructive">
          {state.error}
        </p>
      )}
      <SubmitButton className="w-fit px-4" pendingText="Moving…">
        Move my booking
      </SubmitButton>
    </form>
  );
}

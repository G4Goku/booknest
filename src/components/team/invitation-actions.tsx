"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import type { ResendState } from "@/server/actions/invitations";

type InvitationActionsProps = {
  email: string;
  resend: () => Promise<ResendState>;
  cancel: () => Promise<void>;
};

export function InvitationActions({
  email,
  resend,
  cancel,
}: InvitationActionsProps) {
  // isPending is this action's own progress, so each button shows its own text.
  const [sent, resendAction, isSending] = useActionState(resend, null);
  const [, cancelAction, isCancelling] = useActionState(cancel, undefined);
  const isBusy = isSending || isCancelling;

  return (
    <form className="grid justify-items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="submit"
          variant="outline"
          size="sm"
          formAction={resendAction}
          disabled={isBusy}
        >
          {isSending ? "Sending…" : "Resend"}
          <span className="sr-only"> invitation to {email}</span>
        </Button>
        <Button
          type="submit"
          variant="outline"
          size="sm"
          formAction={cancelAction}
          disabled={isBusy}
        >
          {isCancelling ? "Cancelling…" : "Cancel"}
          <span className="sr-only"> invitation to {email}</span>
        </Button>
      </div>
      <p role="status" className="text-right whitespace-normal">
        {!isSending && sent?.ok && (
          <span className="text-muted-foreground">New link sent</span>
        )}
        {!isSending && sent?.ok === false && (
          <span className="text-destructive">{sent.error}</span>
        )}
      </p>
    </form>
  );
}

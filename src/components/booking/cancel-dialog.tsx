"use client";

import { useActionState } from "react";

import { FieldShell } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/action-result";

type CancelDialogProps = {
  description: string;
  reasonHint?: string;
  action: (
    previous: ActionResult | null,
    formData: FormData,
  ) => Promise<ActionResult | null>;
};

/** "Cancel booking", with room for a reason. Used by customers and the business. */
export function CancelDialog({ description, ...form }: CancelDialogProps) {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="lg" />}>
        Cancel booking
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel this booking?</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <CancelForm {...form} />
      </DialogContent>
    </Dialog>
  );
}

function CancelForm({
  reasonHint,
  action,
}: Omit<CancelDialogProps, "description">) {
  const [state, formAction] = useActionState(action, null);

  return (
    <form action={formAction} className="grid gap-4">
      <FieldShell name="reason" label="Reason (optional)" hint={reasonHint}>
        {(control) => <Textarea {...control} maxLength={300} />}
      </FieldShell>
      {state?.ok === false && (
        <p role="alert" className="text-destructive">
          {state.error}
        </p>
      )}
      <DialogFooter>
        <DialogClose render={<Button variant="outline" size="lg" />}>
          Keep it
        </DialogClose>
        <SubmitButton
          variant="destructive"
          className="w-auto"
          pendingText="Cancelling…"
        >
          Cancel booking
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

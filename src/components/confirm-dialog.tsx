"use client";

import { useActionState, type ReactNode } from "react";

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
import type { ActionResult } from "@/lib/action-result";

type ConfirmFormProps = {
  confirmLabel: string;
  pendingText: string;
  action: () => Promise<ActionResult | null>;
};

type ConfirmDialogProps = ConfirmFormProps & {
  trigger: ReactNode;
  triggerSize?: "sm" | "lg";
  title: string;
  description: string;
};

/** A button that asks before doing something that's hard to undo. */
export function ConfirmDialog({
  trigger,
  triggerSize = "lg",
  title,
  description,
  ...form
}: ConfirmDialogProps) {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size={triggerSize} />}>
        {trigger}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <ConfirmForm {...form} />
      </DialogContent>
    </Dialog>
  );
}

// A separate component because closing the dialog unmounts its content. That
// clears the old error, so it isn't there when the dialog is opened again.
function ConfirmForm({ confirmLabel, pendingText, action }: ConfirmFormProps) {
  const [state, formAction] = useActionState(action, null);

  return (
    <form action={formAction} className="grid gap-4">
      {state?.ok === false && (
        <p role="alert" className="text-destructive">
          {state.error}
        </p>
      )}
      <DialogFooter>
        <DialogClose render={<Button variant="outline" size="lg" />}>
          Cancel
        </DialogClose>
        <SubmitButton
          variant="destructive"
          className="w-auto"
          pendingText={pendingText}
        >
          {confirmLabel}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

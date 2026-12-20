"use client";

import { useActionState } from "react";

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
import type { DeleteServiceState } from "@/server/actions/services";

type DeleteAction = () => Promise<DeleteServiceState>;

export function DeleteServiceDialog({
  serviceName,
  action,
}: {
  serviceName: string;
  action: DeleteAction;
}) {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="lg" />}>
        Delete service
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {serviceName}?</DialogTitle>
          <DialogDescription>This can&apos;t be undone.</DialogDescription>
        </DialogHeader>
        <DeleteServiceForm action={action} />
      </DialogContent>
    </Dialog>
  );
}

// A separate component because closing the dialog unmounts its content. That
// clears the old error, so it isn't there when the dialog is opened again.
function DeleteServiceForm({ action }: { action: DeleteAction }) {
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
          pendingText="Deleting…"
        >
          Delete service
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

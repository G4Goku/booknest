"use client";

import { useActionState } from "react";

import { FormField } from "@/components/form-field";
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
import { deleteBusiness } from "@/server/actions/business";

export function DeleteBusiness({ name }: { name: string }) {
  return (
    <Dialog>
      <DialogTrigger
        render={<Button variant="destructive" size="lg" className="w-fit" />}
      >
        Delete business
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {name}?</DialogTitle>
          <DialogDescription>
            All bookings, customers, services and team members are deleted, and
            your booking page stops working. This can&apos;t be undone.
            Customers don&apos;t get an email, so cancel upcoming bookings
            first.
          </DialogDescription>
        </DialogHeader>
        <DeleteForm name={name} />
      </DialogContent>
    </Dialog>
  );
}

// Closing the dialog unmounts this, so the text and the error are gone next time.
function DeleteForm({ name }: { name: string }) {
  const [state, formAction] = useActionState(deleteBusiness, null);
  const failed = state?.ok === false ? state : undefined;

  return (
    <form action={formAction} noValidate className="grid gap-4">
      <FormField
        name="confirmation"
        label={`Type "${name}" to confirm`}
        autoComplete="off"
        defaultValue={failed?.values?.confirmation}
        errors={failed?.fieldErrors?.confirmation}
      />
      <DialogFooter>
        <DialogClose render={<Button variant="outline" size="lg" />}>
          Keep it
        </DialogClose>
        <SubmitButton
          variant="destructive"
          className="w-auto"
          pendingText="Deleting…"
        >
          Delete business
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

"use client";

import { useActionState } from "react";

import { FieldShell, FormField } from "@/components/form-field";
import { NativeSelect } from "@/components/native-select";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { INVITABLE_ROLES, ROLE_LABELS } from "@/lib/roles";
import { INVITATION_DAYS } from "@/lib/validations/invitation";
import { inviteMember } from "@/server/actions/invitations";

export function InviteDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<Button size="lg" />}>
        Invite someone
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite someone</DialogTitle>
          <DialogDescription>
            We&apos;ll email them a link to join your team.
          </DialogDescription>
        </DialogHeader>
        {/* Closing the dialog unmounts this, so it starts empty next time. */}
        <InviteForm />
      </DialogContent>
    </Dialog>
  );
}

function InviteForm() {
  const [state, formAction] = useActionState(inviteMember, null);

  if (state?.ok) {
    const { email, emailSent } = state.data;
    return (
      <div className="grid gap-4">
        <p role="status" className="break-words">
          {emailSent
            ? `Invitation sent to ${email}. The link works for ${INVITATION_DAYS} days.`
            : `The invitation for ${email} is saved, but the email couldn't be sent. Invite them again to retry.`}
        </p>
        <DialogClose render={<Button size="lg" />}>Done</DialogClose>
      </div>
    );
  }

  const errors = state?.fieldErrors;

  return (
    <form action={formAction} noValidate className="grid gap-4">
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="off"
        defaultValue={state?.values?.email}
        errors={errors?.email}
      />
      <FieldShell
        name="role"
        label="Role"
        hint="Admins manage services, the team and all bookings. Staff only see their own."
        errors={errors?.role}
      >
        {(control) => (
          <NativeSelect
            {...control}
            defaultValue={state?.values?.role || "staff"}
          >
            {INVITABLE_ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </NativeSelect>
        )}
      </FieldShell>
      <SubmitButton pendingText="Sending…">Send invitation</SubmitButton>
    </form>
  );
}

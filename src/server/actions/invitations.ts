"use server";

import "server-only";

import { addDays } from "date-fns";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import { invitations, memberships, user } from "@/db/schema";
import { env } from "@/env";
import type { ActionResult } from "@/lib/action-result";
import { readFields } from "@/lib/form-data";
import { MANAGER_ROLES } from "@/lib/roles";
import {
  INVITATION_DAYS,
  INVITATION_FIELDS,
  invitationSchema,
  type InvitationField,
} from "@/lib/validations/invitation";
import { sendEmail } from "@/server/email/send-email";
import { InvitationEmail } from "@/server/email/templates/invitation";
import { requireMembership } from "@/server/session";
import { createToken } from "@/server/tokens";

export type InviteState = ActionResult<
  InvitationField,
  { email: string; emailSent: boolean }
> | null;

/** Invites someone. Inviting the same address again replaces the old link. */
export async function inviteMember(
  _previous: InviteState,
  formData: FormData,
): Promise<InviteState> {
  const values = readFields(formData, INVITATION_FIELDS);
  const parsed = invitationSchema.safeParse(values);
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return { ok: false, fieldErrors, values };
  }
  const { email, role } = parsed.data;

  const { business, membership } = await requireMembership({
    roles: MANAGER_ROLES,
  });

  const [member] = await db
    .select({ id: memberships.id })
    .from(memberships)
    .innerJoin(user, eq(user.id, memberships.userId))
    .where(and(eq(memberships.businessId, business.id), eq(user.email, email)));
  if (member) {
    return {
      ok: false,
      fieldErrors: { email: ["This person is already on your team"] },
      values,
    };
  }

  const { token, tokenHash } = createToken();
  const now = new Date();
  const invitation = {
    role,
    tokenHash,
    invitedBy: membership.id,
    expiresAt: addDays(now, INVITATION_DAYS),
    createdAt: now,
  };

  // insert ... on conflict (business_id, email) where accepted_at is null
  // do update set ...
  // One statement, so two clicks at once can't create two invitations.
  await db
    .insert(invitations)
    .values({ ...invitation, businessId: business.id, email })
    .onConflictDoUpdate({
      target: [invitations.businessId, invitations.email],
      targetWhere: isNull(invitations.acceptedAt),
      set: invitation,
    });

  revalidatePath("/team");

  // The invitation is saved. If the email fails, say so instead of undoing it.
  const emailSent = await sendEmail({
    to: email,
    subject: `Join ${business.name} on BookNest`,
    body: InvitationEmail({
      businessName: business.name,
      inviterName: membership.displayName,
      role,
      acceptUrl: new URL(`/invite/${token}`, env.NEXT_PUBLIC_APP_URL).href,
      expiresInDays: INVITATION_DAYS,
    }),
  });

  return { ok: true, data: { email, emailSent } };
}

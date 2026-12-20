"use server";

import "server-only";

import { addDays } from "date-fns";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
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
import { requireMembership, requireUser } from "@/server/session";
import { createToken, hashToken } from "@/server/tokens";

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

/** Adds the signed-in user to the business that invited them. */
export async function acceptInvitation(token: string) {
  const tokenHash = hashToken(z.string().parse(token));
  const invitee = await requireUser();

  const accepted = await db.transaction(async (tx) => {
    // Lock the user's row, as createBusiness does, so nobody can accept an
    // invitation and create a business at the same moment.
    await tx
      .select({ id: user.id })
      .from(user)
      .where(eq(user.id, invitee.id))
      .for("update");

    // Every rule is in the query. "for update" makes a second click wait here,
    // and then it finds nothing, because accepted_at has been filled in.
    const [invitation] = await tx
      .select()
      .from(invitations)
      .where(
        and(
          eq(invitations.tokenHash, tokenHash),
          eq(invitations.email, invitee.email),
          isNull(invitations.acceptedAt),
          gt(invitations.expiresAt, sql`now()`),
        ),
      )
      .for("update");
    if (!invitation) return false;

    // The MVP allows one business per account.
    const existing = await tx.query.memberships.findFirst({
      columns: { id: true },
      where: eq(memberships.userId, invitee.id),
    });
    if (existing) return false;

    // The business and role come from the invitation, never from the browser.
    await tx.insert(memberships).values({
      businessId: invitation.businessId,
      userId: invitee.id,
      role: invitation.role,
      displayName: invitee.name,
    });
    await tx
      .update(invitations)
      .set({ acceptedAt: new Date() })
      .where(eq(invitations.id, invitation.id));
    return true;
  });

  if (!accepted) {
    // Show the page again: it works out what is wrong and explains it.
    revalidatePath("/invite/[token]", "page");
    return;
  }

  revalidatePath("/team");
  redirect("/dashboard");
}

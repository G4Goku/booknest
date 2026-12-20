"use server";

import "server-only";

import { and, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { memberships, services, staffServices } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { MANAGER_ROLES } from "@/lib/roles";
import { memberSchema, type MemberField } from "@/lib/validations/member";
import { parseId } from "@/server/parse-id";
import { requireMembership } from "@/server/session";

/**
 * Removes someone from the team. Their row stays, marked as removed, because their
 * bookings point at it. requireMembership() reads the database on every request, so
 * they lose access at once, even while signed in.
 */
export async function removeMember(
  memberId: string,
): Promise<ActionResult | null> {
  const id = parseId(memberId);

  const { business, membership } = await requireMembership({
    roles: MANAGER_ROLES,
  });

  const removed = await db
    .update(memberships)
    .set({ removedAt: new Date(), isBookable: false })
    .where(
      and(
        eq(memberships.id, id),
        eq(memberships.businessId, business.id),
        isNull(memberships.removedAt),
        // Nobody can remove the owner or themselves.
        ne(memberships.role, "owner"),
        ne(memberships.id, membership.id),
      ),
    )
    .returning({ id: memberships.id });
  if (removed.length === 0) notFound();

  revalidatePath("/team");
  return { ok: true, data: undefined };
}

export type MemberFormState = ActionResult<MemberField> | null;

/** Saves a member's name, whether they take bookings, and which services they do. */
export async function updateMember(
  memberId: string,
  _previous: MemberFormState,
  formData: FormData,
): Promise<MemberFormState> {
  const id = parseId(memberId);

  const displayName = String(formData.get("displayName") ?? "");
  // A checkbox is only in the form data when it's ticked.
  const isBookable = formData.has("isBookable");
  // Checkboxes that share a name arrive as a list. get() would return only one.
  const ticked = formData.getAll("serviceIds");

  const parsed = memberSchema.safeParse({
    displayName,
    isBookable,
    serviceIds: ticked,
  });
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return {
      ok: false,
      fieldErrors,
      values: {
        displayName,
        isBookable: isBookable ? "on" : "",
        serviceIds: ticked.join(","),
      },
    };
  }
  const { serviceIds, ...details } = parsed.data;

  const { business } = await requireMembership({ roles: MANAGER_ROLES });

  const saved = await db.transaction(async (tx) => {
    // This also locks the member's row, so if two people save at once, the second
    // one waits instead of mixing its services with the first one's.
    const updated = await tx
      .update(memberships)
      .set(details)
      .where(
        and(
          eq(memberships.id, id),
          eq(memberships.businessId, business.id),
          isNull(memberships.removedAt),
        ),
      )
      .returning({ id: memberships.id });
    if (updated.length === 0) return false;

    // Replace the whole list: simpler than working out what changed, and nobody
    // sees the gap, because other requests see nothing until we commit.
    await tx.delete(staffServices).where(eq(staffServices.membershipId, id));

    if (serviceIds.length > 0) {
      // insert into staff_services (membership_id, service_id)
      // select $1, id from services where business_id = $2 and id in (...)
      //
      // Postgres doesn't check that the member and the service belong to the same
      // business. Selecting only this business's services does.
      await tx.insert(staffServices).select(
        tx
          .select({
            membershipId: sql<string>`${id}::uuid`.as("membership_id"),
            serviceId: services.id,
          })
          .from(services)
          .where(
            and(
              eq(services.businessId, business.id),
              inArray(services.id, serviceIds),
            ),
          ),
      );
    }
    return true;
  });
  if (!saved) notFound();

  revalidatePath("/team");
  revalidatePath(`/team/${id}`);
  return { ok: true, data: undefined };
}

"use server";

import "server-only";

import { and, eq, isNull, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";

import { db } from "@/db";
import { memberships } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { MANAGER_ROLES } from "@/lib/roles";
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

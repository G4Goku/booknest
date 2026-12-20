import "server-only";

import { and, asc, eq, isNull, sql } from "drizzle-orm";

import { db } from "@/db";
import { invitations, memberships, user } from "@/db/schema";

/** Everyone in a business: the owner first, then admins, then staff. */
export async function listMembers(businessId: string) {
  // select m.id, m.role, m.display_name, u.email from memberships m
  // join "user" u on u.id = m.user_id
  // where m.business_id = $1 and m.removed_at is null order by m.role, m.display_name
  return (
    db
      .select({
        id: memberships.id,
        role: memberships.role,
        displayName: memberships.displayName,
        email: user.email,
      })
      .from(memberships)
      .innerJoin(user, eq(user.id, memberships.userId))
      .where(
        and(
          eq(memberships.businessId, businessId),
          isNull(memberships.removedAt),
        ),
      )
      // An enum sorts in the order it was declared, not alphabetically.
      .orderBy(asc(memberships.role), asc(memberships.displayName))
  );
}

/** Invitations nobody has accepted yet, including expired ones. */
export async function listPendingInvitations(businessId: string) {
  return db
    .select({
      id: invitations.id,
      email: invitations.email,
      role: invitations.role,
      expiresAt: invitations.expiresAt,
      isExpired: sql<boolean>`${invitations.expiresAt} <= now()`,
    })
    .from(invitations)
    .where(
      and(
        eq(invitations.businessId, businessId),
        isNull(invitations.acceptedAt),
      ),
    )
    .orderBy(asc(invitations.createdAt));
}

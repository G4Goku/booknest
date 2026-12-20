import "server-only";

import { eq, isNotNull, sql } from "drizzle-orm";

import { db } from "@/db";
import { businesses, invitations, user } from "@/db/schema";
import { hashToken } from "@/server/tokens";

/**
 * The invitation a link belongs to, or undefined. Anyone with the link can see
 * this, so it selects only what the invitation page shows.
 */
export async function getInvitation(token: string) {
  // select ... from invitations i
  // join businesses b on b.id = i.business_id
  // left join "user" u on u.email = i.email   -- keeps people with no account
  // where i.token = $1
  const [invitation] = await db
    .select({
      businessId: invitations.businessId,
      businessName: businesses.name,
      email: invitations.email,
      role: invitations.role,
      isAccepted: sql<boolean>`${isNotNull(invitations.acceptedAt)}`,
      isExpired: sql<boolean>`${invitations.expiresAt} <= now()`,
      hasAccount: sql<boolean>`${isNotNull(user.id)}`,
    })
    .from(invitations)
    .innerJoin(businesses, eq(businesses.id, invitations.businessId))
    .leftJoin(user, eq(user.email, invitations.email))
    .where(eq(invitations.tokenHash, hashToken(token)));
  return invitation as typeof invitation | undefined;
}

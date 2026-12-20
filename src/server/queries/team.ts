import "server-only";

import { and, asc, eq, isNotNull, isNull, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  invitations,
  memberships,
  services,
  staffServices,
  user,
} from "@/db/schema";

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

/** One current member of this business, or undefined. */
export async function getMember(businessId: string, memberId: string) {
  return db.query.memberships.findFirst({
    columns: { id: true, role: true, displayName: true, isBookable: true },
    where: and(
      eq(memberships.id, memberId),
      eq(memberships.businessId, businessId),
      isNull(memberships.removedAt),
    ),
  });
}

/** Every service of a business, and whether this member does it. */
export async function listServicesForMember(
  businessId: string,
  memberId: string,
) {
  // select s.id, s.name, s.is_active, ss.membership_id is not null
  // from services s
  // left join staff_services ss on ss.service_id = s.id and ss.membership_id = $1
  // where s.business_id = $2 order by s.sort_order, s.created_at
  //
  // The member goes in "on", not "where". In "where" it would drop the services
  // they don't do, and those need a checkbox too.
  return db
    .select({
      id: services.id,
      name: services.name,
      isActive: services.isActive,
      isAssigned: sql<boolean>`${isNotNull(staffServices.membershipId)}`,
    })
    .from(services)
    .leftJoin(
      staffServices,
      and(
        eq(staffServices.serviceId, services.id),
        eq(staffServices.membershipId, memberId),
      ),
    )
    .where(eq(services.businessId, businessId))
    .orderBy(asc(services.sortOrder), asc(services.createdAt));
}

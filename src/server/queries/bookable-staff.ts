import "server-only";

import { and, asc, eq, inArray, isNull } from "drizzle-orm";

import { db } from "@/db";
import { memberships, staffServices } from "@/db/schema";

/**
 * A filter for the members customers can book for a service. It is in one place so
 * the list of names and the free times can never disagree.
 */
export function canBeBookedFor(businessId: string, serviceId: string) {
  return and(
    eq(memberships.businessId, businessId),
    eq(memberships.isBookable, true),
    isNull(memberships.removedAt),
    inArray(
      memberships.id,
      db
        .select({ id: staffServices.membershipId })
        .from(staffServices)
        .where(eq(staffServices.serviceId, serviceId)),
    ),
  );
}

/** The people customers can choose for a service: only what they may see. */
export async function listBookableStaff(businessId: string, serviceId: string) {
  // select id, display_name from memberships
  // where business_id = $1 and is_bookable and removed_at is null
  //   and id in (select membership_id from staff_services where service_id = $2)
  // order by display_name
  return db
    .select({ id: memberships.id, displayName: memberships.displayName })
    .from(memberships)
    .where(canBeBookedFor(businessId, serviceId))
    .orderBy(asc(memberships.displayName), asc(memberships.id));
}

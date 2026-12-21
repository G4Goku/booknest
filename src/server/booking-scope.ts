import "server-only";

import { and, eq } from "drizzle-orm";

import { bookings } from "@/db/schema";
import { isManager } from "@/lib/roles";
import type { requireMembership } from "@/server/session";

export type Viewer = Pick<
  Awaited<ReturnType<typeof requireMembership>>,
  "business" | "membership"
>;

/**
 * The bookings someone may see and change: all of the business's for owners and
 * admins, only their own for staff. Every dashboard query and action on bookings
 * starts with this filter.
 */
export function visibleBookings({ business, membership }: Viewer) {
  return and(
    eq(bookings.businessId, business.id),
    isManager(membership.role)
      ? undefined
      : eq(bookings.membershipId, membership.id),
  );
}

import "server-only";

import { eq } from "drizzle-orm";
import { cache } from "react";

import { db } from "@/db";
import {
  bookings,
  businesses,
  customers,
  memberships,
  services,
} from "@/db/schema";
import { manageTokenSchema } from "@/lib/validations/booking";

export type ManagedBooking = NonNullable<
  Awaited<ReturnType<typeof getBookingByToken>>
>;

/**
 * The booking a private link opens, or undefined. Whoever has the link is treated as
 * the customer, so this selects only what they may see.
 */
export const getBookingByToken = cache(async (token: string) => {
  if (!manageTokenSchema.safeParse(token).success) return;
  const [booking] = await selectBookings().where(
    eq(bookings.manageToken, token),
  );
  return booking as typeof booking | undefined;
});

/** The same details, for emails. */
export async function getBookingForEmail(bookingId: string) {
  const [booking] = await selectBookings().where(eq(bookings.id, bookingId));
  return booking;
}

// select ... from bookings b join businesses ... join services ...
// join memberships ... join customers ...
function selectBookings() {
  return db
    .select({
      id: bookings.id,
      status: bookings.status,
      startsAt: bookings.startsAt,
      endsAt: bookings.endsAt,
      blockedUntil: bookings.blockedUntil,
      pricePaise: bookings.pricePaise,
      cancelReason: bookings.cancelReason,
      manageToken: bookings.manageToken,
      businessId: bookings.businessId,
      membershipId: bookings.membershipId,
      serviceName: services.name,
      staffName: memberships.displayName,
      customerName: customers.name,
      customerEmail: customers.email,
      business: {
        name: businesses.name,
        slug: businesses.slug,
        phone: businesses.phone,
        address: businesses.address,
        timezone: businesses.timezone,
        bookingWindowDays: businesses.bookingWindowDays,
        cancelCutoffMinutes: businesses.cancelCutoffMinutes,
      },
    })
    .from(bookings)
    .innerJoin(businesses, eq(businesses.id, bookings.businessId))
    .innerJoin(services, eq(services.id, bookings.serviceId))
    .innerJoin(memberships, eq(memberships.id, bookings.membershipId))
    .innerJoin(customers, eq(customers.id, bookings.customerId));
}

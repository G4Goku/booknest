import "server-only";

import { and, eq, inArray, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import { isExclusionViolation } from "@/db/errors";
import {
  bookingEvents,
  bookings,
  customers,
  memberships,
  services,
  type bookingSource,
} from "@/db/schema";
import type { BookingStatus } from "@/lib/booking-rules";
import { createToken } from "@/server/tokens";

// Changes to bookings, shared by the public pages and the dashboard. These functions
// don't check who is asking: the Server Actions that call them do.

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const MINUTE = 60_000;

type NewBooking = {
  businessId: string;
  serviceId: string;
  /** Who can take it. Each is tried in turn until one is free. */
  staffIds: string[];
  startsAt: Date;
  customer: { name: string; email: string; phone: string | null };
  notes: string | null;
  source: (typeof bookingSource.enumValues)[number];
  /** "customer" or a membership id. */
  actor: string;
};

/** Saves a booking. Returns null if everyone was taken at that time. */
export async function saveBooking({ staffIds, ...booking }: NewBooking) {
  for (const staffId of staffIds) {
    try {
      return await db.transaction((tx) => insertBooking(tx, booking, staffId));
    } catch (error) {
      // Somebody else booked this person first, perhaps a millisecond ago. Postgres
      // has undone the whole transaction, so just try the next person.
      if (isExclusionViolation(error, "bookings_no_overlap")) continue;
      throw error;
    }
  }
  return null;
}

async function insertBooking(
  tx: Transaction,
  booking: Omit<NewBooking, "staffIds">,
  staffId: string,
) {
  const { businessId, serviceId, startsAt, notes, source, actor } = booking;
  await waitForTurn(tx, staffId);

  // Read the service here, not from the browser: this price and length are kept.
  const [service] = await tx
    .select()
    .from(services)
    .where(
      and(eq(services.id, serviceId), eq(services.businessId, businessId)),
    );
  const endsAt = addMinutes(startsAt, service.durationMinutes);

  const customerId = await saveCustomer(tx, businessId, booking.customer);
  const { token } = createToken();
  const [{ id }] = await tx
    .insert(bookings)
    .values({
      businessId,
      serviceId,
      membershipId: staffId,
      customerId,
      startsAt,
      endsAt,
      blockedUntil: addMinutes(endsAt, service.bufferMinutes),
      pricePaise: service.pricePaise,
      customerNotes: notes,
      source,
      manageToken: token,
    })
    .returning({ id: bookings.id });

  await tx
    .insert(bookingEvents)
    .values({ bookingId: id, type: "created", actor });
  return { id, manageToken: token };
}

/**
 * Makes changes to one person's diary happen one after another, until the transaction
 * ends. Other people's diaries aren't held up.
 *
 * bookings_no_overlap alone already prevents double bookings. But to check it, Postgres
 * adds the row first and then waits for other unfinished rows at that time. Two inserts
 * at once then wait for each other forever: a deadlock. Postgres stops one after a
 * second with an error (40P01), and that customer would see an error page.
 */
async function waitForTurn(tx: Transaction, staffId: string) {
  // select id from memberships where id = $1 for no key update
  await tx
    .select({ id: memberships.id })
    .from(memberships)
    .where(eq(memberships.id, staffId))
    .for("no key update");
}

/** Finds or adds the customer with this email. The latest name and phone are kept. */
async function saveCustomer(
  tx: Transaction,
  businessId: string,
  { name, email, phone }: NewBooking["customer"],
) {
  // Insert first and look up second. The other way round, two bookings at once could
  // both find nobody and both insert.
  const [added] = await tx
    .insert(customers)
    .values({ businessId, name, email, phone })
    .onConflictDoNothing()
    .returning({ id: customers.id });
  if (added) return added.id;

  const [updated] = await tx
    .update(customers)
    .set({ name, phone: sql`coalesce(${phone}, ${customers.phone})` })
    .where(
      and(
        eq(customers.businessId, businessId),
        eq(sql`lower(${customers.email})`, email.toLowerCase()),
      ),
    )
    .returning({ id: customers.id });
  return updated.id;
}

/**
 * Changes the status of the booking that matches `where`, if it's one of `from` now.
 * Returns its id, or null if nothing matched.
 */
export async function changeBookingStatus({
  where,
  from,
  to,
  reason,
  actor,
}: {
  where: SQL | undefined;
  from: BookingStatus[];
  to: Exclude<BookingStatus, "confirmed">;
  reason?: string | null;
  actor: string;
}) {
  return db.transaction(async (tx) => {
    // The old status is part of the update itself, so of two clicks at once only the
    // first one matches.
    const [booking] = await tx
      .update(bookings)
      .set({
        status: to,
        ...(to === "cancelled" && {
          cancelledAt: new Date(),
          cancelReason: reason,
        }),
      })
      .where(and(where, inArray(bookings.status, from)))
      .returning({ id: bookings.id });
    if (!booking) return null;

    await tx.insert(bookingEvents).values({
      bookingId: booking.id,
      type: to,
      actor,
      data: reason ? { reason } : null,
    });
    return booking.id;
  });
}

/** Moves a confirmed booking, keeping its length. */
export async function moveBooking({
  where,
  startsAt,
  actor,
}: {
  where: SQL | undefined;
  startsAt: Date;
  actor: string;
}): Promise<{ id: string } | "taken" | "not found"> {
  try {
    return await db.transaction(async (tx) => {
      const [old] = await tx
        .select()
        .from(bookings)
        .where(and(where, eq(bookings.status, "confirmed")))
        .for("update");
      if (!old) return "not found";
      await waitForTurn(tx, old.membershipId);

      const shift = startsAt.getTime() - old.startsAt.getTime();
      const move = (time: Date) => new Date(time.getTime() + shift);
      await tx
        .update(bookings)
        .set({
          startsAt,
          endsAt: move(old.endsAt),
          blockedUntil: move(old.blockedUntil),
        })
        .where(eq(bookings.id, old.id));

      await tx.insert(bookingEvents).values({
        bookingId: old.id,
        type: "rescheduled",
        actor,
        data: { from: old.startsAt.toISOString(), to: startsAt.toISOString() },
      });
      return { id: old.id };
    });
  } catch (error) {
    if (isExclusionViolation(error, "bookings_no_overlap")) return "taken";
    throw error;
  }
}

function addMinutes(time: Date, minutes: number) {
  return new Date(time.getTime() + minutes * MINUTE);
}

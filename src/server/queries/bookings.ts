import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  lt,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";
import {
  bookingEvents,
  bookings,
  customers,
  memberships,
  services,
} from "@/db/schema";
import { addDays, getDayRange, toLocalDate } from "@/lib/time";
import type { BookingFilters } from "@/lib/validations/booking-filters";
import { visibleBookings, type Viewer } from "@/server/booking-scope";

export const PAGE_SIZE = 20;

export type BookingRow = Awaited<ReturnType<typeof selectRows>>[number];

/** One page of bookings, and how many match in total. */
export async function listBookings(
  viewer: Viewer,
  filters: BookingFilters & { customerId?: string },
) {
  const { timezone } = viewer.business;
  // `from` and `to` are days on the business's calendar, so turn them into moments.
  // undefined means "no filter": and() skips it.
  const where = and(
    visibleBookings(viewer),
    filters.from
      ? gte(bookings.startsAt, getDayRange(filters.from, timezone).start)
      : undefined,
    filters.to
      ? lt(bookings.startsAt, getDayRange(filters.to, timezone).end)
      : undefined,
    filters.staff ? eq(bookings.membershipId, filters.staff) : undefined,
    filters.service ? eq(bookings.serviceId, filters.service) : undefined,
    filters.status ? eq(bookings.status, filters.status) : undefined,
    filters.q ? matchesCustomer(filters.q) : undefined,
    filters.customerId
      ? eq(bookings.customerId, filters.customerId)
      : undefined,
  );
  const direction = filters.sort === "soonest" ? asc : desc;

  // select ... from bookings b join customers c on ... join services s on ...
  // where b.business_id = $1 and b.starts_at >= $2 and c.name ilike $3 ...
  // order by b.starts_at desc, b.id desc limit 20 offset 40
  //
  // The id makes the order exact. Without it, bookings at the same moment could
  // appear on two pages, or on none.
  const [rows, [{ total }]] = await Promise.all([
    selectRows(
      where,
      [direction(bookings.startsAt), direction(bookings.id)],
      PAGE_SIZE,
      (filters.page - 1) * PAGE_SIZE,
    ),
    db
      .select({ total: count() })
      .from(bookings)
      .innerJoin(customers, eq(customers.id, bookings.customerId))
      .where(where),
  ]);
  return { rows, total };
}

/** Bookings that aren't cancelled, for the days `from` to `to`, both included. */
export async function listBookingsForDays(
  viewer: Viewer,
  { from, to, staffId }: { from: string; to: string; staffId?: string },
) {
  const { timezone } = viewer.business;
  return selectRows(
    and(
      visibleBookings(viewer),
      ne(bookings.status, "cancelled"),
      // "This week" is from Monday 00:00 to the next Monday 00:00 on the business's
      // clock, not the server's.
      gte(bookings.startsAt, getDayRange(from, timezone).start),
      lt(bookings.startsAt, getDayRange(to, timezone).end),
      staffId ? eq(bookings.membershipId, staffId) : undefined,
    ),
    [asc(bookings.startsAt), asc(bookings.id)],
  );
}

/** What the dashboard shows first. */
export async function getOverview(viewer: Viewer) {
  const today = toLocalDate(new Date(), viewer.business.timezone);
  const { end } = getDayRange(addDays(today, 6), viewer.business.timezone);

  const [todaysBookings, [next], [counts]] = await Promise.all([
    listBookingsForDays(viewer, { from: today, to: today }),
    selectRows(
      and(
        visibleBookings(viewer),
        eq(bookings.status, "confirmed"),
        gte(bookings.startsAt, sql`now()`),
      ),
      [asc(bookings.startsAt)],
      1,
    ),
    // count(*) filter (where ...) counts several things while reading the rows once.
    db
      .select({
        upcoming: sql<number>`count(*) filter (where ${bookings.status} = 'confirmed' and ${bookings.startsAt} >= now() and ${bookings.startsAt} < ${end})::int`,
        toReview: sql<number>`count(*) filter (where ${bookings.status} = 'confirmed' and ${bookings.endsAt} < now())::int`,
      })
      .from(bookings)
      .where(visibleBookings(viewer)),
  ]);
  return {
    todaysBookings,
    next: next as typeof next | undefined,
    ...counts,
  };
}

/** One booking with its history, or undefined if this person may not see it. */
export async function getBooking(viewer: Viewer, bookingId: string) {
  const [booking] = await db
    .select({
      ...rowColumns,
      blockedUntil: bookings.blockedUntil,
      pricePaise: bookings.pricePaise,
      source: bookings.source,
      customerNotes: bookings.customerNotes,
      cancelReason: bookings.cancelReason,
      customerId: customers.id,
      customerEmail: customers.email,
      customerPhone: customers.phone,
    })
    .from(bookings)
    .innerJoin(customers, eq(customers.id, bookings.customerId))
    .innerJoin(services, eq(services.id, bookings.serviceId))
    .innerJoin(memberships, eq(memberships.id, bookings.membershipId))
    .where(and(eq(bookings.id, bookingId), visibleBookings(viewer)));
  if (!booking) return;

  // actor is "customer" or a membership id. "left" keeps the events of customers,
  // who match no membership.
  const events = await db
    .select({
      id: bookingEvents.id,
      type: bookingEvents.type,
      data: bookingEvents.data,
      createdAt: bookingEvents.createdAt,
      actorName: memberships.displayName,
    })
    .from(bookingEvents)
    .leftJoin(
      memberships,
      eq(sql`${memberships.id}::text`, bookingEvents.actor),
    )
    .where(eq(bookingEvents.bookingId, booking.id))
    .orderBy(asc(bookingEvents.createdAt));
  return { ...booking, events };
}

const rowColumns = {
  id: bookings.id,
  status: bookings.status,
  startsAt: bookings.startsAt,
  endsAt: bookings.endsAt,
  staffId: bookings.membershipId,
  customerName: customers.name,
  serviceName: services.name,
  staffName: memberships.displayName,
};

function selectRows(
  where: SQL | undefined,
  orderBy: SQL[],
  limit?: number,
  offset = 0,
) {
  const query = db
    .select(rowColumns)
    .from(bookings)
    .innerJoin(customers, eq(customers.id, bookings.customerId))
    .innerJoin(services, eq(services.id, bookings.serviceId))
    .innerJoin(memberships, eq(memberships.id, bookings.membershipId))
    .where(where)
    .orderBy(...orderBy)
    .offset(offset)
    .$dynamic();
  return limit === undefined ? query : query.limit(limit);
}

/** Finds text anywhere in a customer's name, email or phone. */
export function matchesCustomer(text: string) {
  // In ILIKE, % and _ mean "anything". Escape them, so they only match themselves.
  const pattern = `%${text.replace(/[\\%_]/g, "\\$&")}%`;
  return or(
    ilike(customers.name, pattern),
    ilike(customers.email, pattern),
    ilike(customers.phone, pattern),
  );
}

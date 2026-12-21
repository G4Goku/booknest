import "server-only";

import { and, countDistinct, desc, eq, max, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import { bookings, customers } from "@/db/schema";
import { visibleBookings, type Viewer } from "@/server/booking-scope";
import { matchesCustomer, PAGE_SIZE } from "@/server/queries/bookings";

// select c.id, c.name, ...,
//   count(*)            filter (where b.status = 'completed') as visits,
//   max(b.starts_at)    filter (where b.status = 'completed') as last_visit,
//   sum(b.price_paise)  filter (where b.status = 'completed') as spent
// from customers c
// join bookings b on b.customer_id = c.id and b.business_id = $1
// group by c.id
//
// One query for the whole list. Loading the customers first and then counting each
// one's bookings would be 1 + 20 queries, the "N+1" problem.
const isCompleted = sql`filter (where ${bookings.status} = 'completed')`;

const stats = {
  visits: sql<number>`count(*) ${isCompleted}`.mapWith(Number),
  lastVisit: sql<Date | null>`max(${bookings.startsAt}) ${isCompleted}`.mapWith(
    bookings.startsAt,
  ),
  spentPaise:
    sql<number>`coalesce(sum(${bookings.pricePaise}) ${isCompleted}, 0)`.mapWith(
      Number,
    ),
};

/**
 * One page of customers, the most recent first, and how many match in total. Staff
 * only see people who booked with them, and only those bookings are counted.
 */
export async function listCustomers(
  viewer: Viewer,
  { q, page }: { q: string; page: number },
) {
  const where = and(
    eq(customers.businessId, viewer.business.id),
    q ? matchesCustomer(q) : undefined,
  );

  const [rows, [{ total }]] = await Promise.all([
    selectCustomers(viewer, where)
      .orderBy(desc(max(bookings.startsAt)), customers.id)
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db
      .select({ total: countDistinct(customers.id) })
      .from(customers)
      .innerJoin(bookings, bookingsOf(viewer))
      .where(where),
  ]);
  return { rows, total };
}

/** One customer, or undefined if this person may not see them. */
export async function getCustomer(viewer: Viewer, customerId: string) {
  const [customer] = await selectCustomers(
    viewer,
    and(
      eq(customers.id, customerId),
      eq(customers.businessId, viewer.business.id),
    ),
  );
  return customer as typeof customer | undefined;
}

function selectCustomers(viewer: Viewer, where: SQL | undefined) {
  return db
    .select({
      id: customers.id,
      name: customers.name,
      email: customers.email,
      phone: customers.phone,
      notes: customers.notes,
      ...stats,
    })
    .from(customers)
    .innerJoin(bookings, bookingsOf(viewer))
    .where(where)
    .groupBy(customers.id)
    .$dynamic();
}

// A customer is saved together with a booking, so everyone has at least one. An
// inner join also hides customers who never booked with this staff member.
function bookingsOf(viewer: Viewer) {
  return and(eq(bookings.customerId, customers.id), visibleBookings(viewer));
}

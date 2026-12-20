import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { businesses } from "./businesses";
import { customers } from "./customers";
import { bookingSource, bookingStatus } from "./enums";
import { memberships } from "./memberships";
import { services } from "./services";

// One more rule lives in a custom migration, because Drizzle can't describe it here:
// bookings_no_overlap (0010) refuses two confirmed bookings that overlap for the same
// staff member, with error code 23P01.
export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    // restrict: booking history must not vanish when something is deleted.
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "restrict" }),
    // The staff member
    membershipId: uuid("membership_id")
      .notNull()
      .references(() => memberships.id, { onDelete: "restrict" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    // endsAt + the service's buffer. Overlap checks use this, not endsAt.
    blockedUntil: timestamp("blocked_until", { withTimezone: true }).notNull(),
    status: bookingStatus("status").notNull().default("confirmed"),
    source: bookingSource("source").notNull().default("online"),
    // Price when booked. Changing the service's price must not rewrite the past.
    pricePaise: integer("price_paise").notNull(),
    customerNotes: text("customer_notes"),
    cancelReason: text("cancel_reason"),
    // Random secret in the customer's private link. Treat it like a password.
    manageToken: text("manage_token").notNull().unique(),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      "bookings_start_before_end",
      sql`${table.startsAt} < ${table.endsAt}`,
    ),
    check(
      "bookings_blocked_until_after_end",
      sql`${table.blockedUntil} >= ${table.endsAt}`,
    ),
    check("bookings_price_not_negative", sql`${table.pricePaise} >= 0`),
    index("bookings_business_starts_at_idx").on(
      table.businessId,
      table.startsAt,
    ),
    index("bookings_membership_starts_at_idx").on(
      table.membershipId,
      table.startsAt,
    ),
    index("bookings_customer_id_idx").on(table.customerId),
  ],
);

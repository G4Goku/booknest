import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { businesses } from "./businesses";
import { memberships } from "./memberships";

export const services = pgTable(
  "services",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    durationMinutes: integer("duration_minutes").notNull(),
    // Cleanup time after the appointment; blocks the calendar, not shown to customers.
    bufferMinutes: integer("buffer_minutes").notNull().default(0),
    // Integer paise: ₹499.50 is 49950. Floats can't store most decimals exactly.
    pricePaise: integer("price_paise").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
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
      "services_duration_range",
      sql`${table.durationMinutes} between 5 and 480`,
    ),
    check("services_buffer_not_negative", sql`${table.bufferMinutes} >= 0`),
    check("services_price_not_negative", sql`${table.pricePaise} >= 0`),
    index("services_business_id_idx").on(table.businessId),
  ],
);

// Join table: which staff can perform which service.
// Postgres does NOT check that both sides belong to the same business, so the
// server action that writes here must (see "Tenant isolation" in AGENTS.md).
export const staffServices = pgTable(
  "staff_services",
  {
    membershipId: uuid("membership_id")
      .notNull()
      .references(() => memberships.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.membershipId, table.serviceId] }),
    // The primary key is fast for "what can this person do?". This index covers
    // the reverse question the booking page asks: "who can do this service?"
    index("staff_services_service_id_idx").on(table.serviceId),
  ],
);

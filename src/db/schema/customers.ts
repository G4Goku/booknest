import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { businesses } from "./businesses";

// Customers have no login. Each business keeps its own record of a person, so
// one business never sees another's notes or history.
export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    // Internal: never select this column on public pages.
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    // Indexes the lowercased email, so Asha@x.in and asha@x.in are one customer.
    uniqueIndex("customers_business_email_unique").on(
      table.businessId,
      sql`lower(${table.email})`,
    ),
  ],
);

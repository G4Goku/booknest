import { sql } from "drizzle-orm";
import {
  check,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { bookings } from "./bookings";

// Audit trail: one row per change to a booking, written in the same transaction
// as the change. Rows are only ever added, so there is no updated_at.
export const bookingEvents = pgTable(
  "booking_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    // `enum` here only types the column in TypeScript; the check below enforces it.
    type: text("type", {
      enum: ["created", "rescheduled", "cancelled", "completed", "no_show"],
    }).notNull(),
    // "customer" or a membership id. Not a foreign key, because it can be either.
    actor: text("actor").notNull(),
    // Details that differ per type, such as the old and new times of a reschedule.
    data: jsonb("data"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "booking_events_type_allowed",
      sql`${table.type} in ('created', 'rescheduled', 'cancelled', 'completed', 'no_show')`,
    ),
    index("booking_events_booking_id_idx").on(table.bookingId),
  ],
);

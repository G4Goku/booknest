import { sql } from "drizzle-orm";
import {
  check,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const businesses = pgTable(
  "businesses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    // Used in the public URL: /b/glow-salon
    slug: text("slug").notNull().unique(),
    // IANA name such as Asia/Kolkata, never an offset like +05:30
    timezone: text("timezone").notNull(),
    phone: text("phone"),
    address: text("address"),
    description: text("description"),
    minNoticeMinutes: integer("min_notice_minutes").notNull().default(120),
    bookingWindowDays: integer("booking_window_days").notNull().default(30),
    slotIntervalMinutes: integer("slot_interval_minutes").notNull().default(15),
    // How long before the start customers can still cancel or move a booking.
    cancelCutoffMinutes: integer("cancel_cutoff_minutes")
      .notNull()
      .default(120),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    // $onUpdate runs in Drizzle, not Postgres: a raw SQL UPDATE won't change it.
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      "businesses_slug_format",
      sql`${table.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`,
    ),
    check(
      "businesses_booking_rules_range",
      sql`${table.minNoticeMinutes} >= 0 and ${table.cancelCutoffMinutes} >= 0 and ${table.bookingWindowDays} between 1 and 365`,
    ),
    check(
      "businesses_slot_interval_allowed",
      sql`${table.slotIntervalMinutes} in (5, 10, 15, 30, 60)`,
    ),
  ],
);

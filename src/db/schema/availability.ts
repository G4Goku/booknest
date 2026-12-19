import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  smallint,
  text,
  time,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { memberships } from "./memberships";

// Recurring hours. Several rows per weekday are allowed, so a lunch break is
// simply two rows: 10:00-13:00 and 14:00-19:00.
export const weeklyHours = pgTable(
  "weekly_hours",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    membershipId: uuid("membership_id")
      .notNull()
      .references(() => memberships.id, { onDelete: "cascade" }),
    // 0 = Sunday ... 6 = Saturday, the same as JavaScript's Date.getDay()
    weekday: smallint("weekday").notNull(),
    // Wall-clock times in the business's time zone, not UTC.
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
  },
  (table) => [
    check("weekly_hours_weekday_range", sql`${table.weekday} between 0 and 6`),
    check(
      "weekly_hours_start_before_end",
      sql`${table.startTime} < ${table.endTime}`,
    ),
    index("weekly_hours_membership_weekday_idx").on(
      table.membershipId,
      table.weekday,
    ),
  ],
);

// One-off absences. These happen at an exact moment, so they are UTC instants.
export const timeOff = pgTable(
  "time_off",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    membershipId: uuid("membership_id")
      .notNull()
      .references(() => memberships.id, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    reason: text("reason"),
  },
  (table) => [
    check(
      "time_off_start_before_end",
      sql`${table.startsAt} < ${table.endsAt}`,
    ),
    index("time_off_membership_starts_at_idx").on(
      table.membershipId,
      table.startsAt,
    ),
  ],
);

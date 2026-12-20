import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { businesses } from "./businesses";
import { memberRole } from "./enums";

// Joins a user to a business and says what they may do there.
export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    // text, not uuid: Better Auth creates user ids as text.
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: memberRole("role").notNull(),
    // Shown to customers on the booking page.
    displayName: text("display_name").notNull(),
    // An owner may not take bookings themselves.
    isBookable: boolean("is_bookable").notNull().default(true),
    // Set when someone is removed from the team. The row stays, because their old
    // bookings point at it. Every query for current members must check this is null.
    removedAt: timestamp("removed_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "memberships_owner_not_removed",
      sql`${table.role} <> 'owner' or ${table.removedAt} is null`,
    ),
    unique("memberships_business_user_unique").on(
      table.businessId,
      table.userId,
    ),
    // Partial index: only owner rows are in it, so each business gets at most one.
    uniqueIndex("memberships_one_owner_per_business")
      .on(table.businessId)
      .where(sql`${table.role} = 'owner'`),
    // requireMembership() will look up by user on every dashboard request.
    index("memberships_user_id_idx").on(table.userId),
  ],
);

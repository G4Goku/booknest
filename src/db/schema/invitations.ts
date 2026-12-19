import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { businesses } from "./businesses";
import { memberRole } from "./enums";
import { memberships } from "./memberships";

export const invitations = pgTable(
  "invitations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: memberRole("role").notNull(),
    // Random secret in the emailed link. Anyone holding it can accept the invite.
    token: text("token").notNull().unique(),
    // Becomes null if the person who sent the invitation leaves the business.
    invitedBy: uuid("invited_by").references(() => memberships.id, {
      onDelete: "set null",
    }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    // null = still pending
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    // Nobody can be invited as an owner.
    check("invitations_role_allowed", sql`${table.role} in ('admin', 'staff')`),
    index("invitations_business_id_idx").on(table.businessId),
  ],
);

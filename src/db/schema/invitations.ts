import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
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
    // A SHA-256 hash, not the token itself. The token is only in the emailed link,
    // so reading this table isn't enough to accept someone's invitation.
    tokenHash: text("token").notNull().unique(),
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
    // Partial index: one pending invitation per address. Accepted ones aren't in
    // it, so someone who left can be invited again.
    uniqueIndex("invitations_one_pending_per_email")
      .on(table.businessId, table.email)
      .where(sql`${table.acceptedAt} is null`),
    index("invitations_business_id_idx").on(table.businessId),
  ],
);

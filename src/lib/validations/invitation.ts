import { z } from "zod";

import { INVITABLE_ROLES } from "@/lib/roles";

export const INVITATION_DAYS = 7;

export const invitationSchema = z.object({
  // Lowercase, like Better Auth stores them, so Asha@ and asha@ are one person.
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "Enter a valid email address")
    .pipe(z.email("Enter a valid email address")),
  role: z.enum(INVITABLE_ROLES, "Choose a role"),
});

export const INVITATION_FIELDS = ["email", "role"] as const;

export type InvitationField = (typeof INVITATION_FIELDS)[number];

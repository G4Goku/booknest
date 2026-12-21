import { z } from "zod";

import { INVITABLE_ROLES } from "@/lib/roles";
import { emailAddress } from "@/lib/validations/text";

export const INVITATION_DAYS = 7;

export const invitationSchema = z.object({
  email: emailAddress,
  role: z.enum(INVITABLE_ROLES, "Choose a role"),
});

export const INVITATION_FIELDS = ["email", "role"] as const;

export type InvitationField = (typeof INVITATION_FIELDS)[number];

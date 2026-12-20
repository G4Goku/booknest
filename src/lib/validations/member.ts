import { z } from "zod";

export const memberSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Enter a name")
    .max(100, "Name must be 100 characters or fewer"),
  isBookable: z.boolean(),
  serviceIds: z.array(z.uuid("Choose services from the list")).max(500),
});

export type MemberField = keyof typeof memberSchema.shape;

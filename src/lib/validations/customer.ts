import { z } from "zod";

import { optionalText } from "@/lib/validations/text";

/** The search in the address of /customers. */
export const customerFiltersSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
});

export const customerNotesSchema = optionalText("Notes", 2000);

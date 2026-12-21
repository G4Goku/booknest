import { z } from "zod";

export const ANY_STAFF = "any";

/**
 * The choices in a booking page's address. People share, edit and keep these links,
 * so a value that makes no sense is ignored instead of being an error.
 */
export const bookingParamsSchema = z.object({
  service: z.uuid().optional().catch(undefined),
  staff: z.uuid().catch(ANY_STAFF),
  date: z.iso.date().optional().catch(undefined),
});

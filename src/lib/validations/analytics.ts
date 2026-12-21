import { z } from "zod";

import { WEEK_OPTIONS } from "@/lib/analytics";

/** The range in the address of /analytics. Anything else becomes 12 weeks. */
export const analyticsParamsSchema = z.object({
  weeks: z.coerce.number().pipe(z.literal(WEEK_OPTIONS)).catch(12),
});

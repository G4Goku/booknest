import { z } from "zod";

import { SLUG_MAX_LENGTH } from "@/lib/slug";
import { TIMEZONES } from "@/lib/timezones";

// An empty text box arrives as "". Store "not given" as null instead.
const emptyToNull = (value: string) => (value === "" ? null : value);

export const createBusinessSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your business name")
    .max(100, "Name must be 100 characters or fewer"),
  // Same format as the businesses_slug_format check in Postgres.
  slug: z
    .string()
    .trim()
    .min(3, "Link must be at least 3 characters")
    .max(SLUG_MAX_LENGTH, `Link must be ${SLUG_MAX_LENGTH} characters or fewer`)
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers and single dashes, like glow-salon",
    ),
  timezone: z
    .string()
    .refine((zone) => TIMEZONES.includes(zone), "Choose a time zone"),
  phone: z
    .string()
    .trim()
    .refine(
      (phone) =>
        phone === "" ||
        (/^\+?[\d ()-]+$/.test(phone) &&
          /^\d{7,15}$/.test(phone.replace(/\D/g, ""))),
      "Enter a valid phone number, like +91 98765 43210",
    )
    .transform(emptyToNull),
  address: z
    .string()
    .trim()
    .max(300, "Address must be 300 characters or fewer")
    .transform(emptyToNull),
});

export type CreateBusinessField = keyof typeof createBusinessSchema.shape;

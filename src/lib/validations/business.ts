import { z } from "zod";

import { SLUG_MAX_LENGTH } from "@/lib/slug";
import { TIMEZONES } from "@/lib/timezones";
import { emptyToNull, optionalText } from "@/lib/validations/text";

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
  address: optionalText("Address", 300),
});

export type CreateBusinessField = keyof typeof createBusinessSchema.shape;

// Settings has everything onboarding asks for, plus a description.
export const businessProfileSchema = createBusinessSchema.extend({
  description: optionalText("Description", 500),
});

export const BUSINESS_PROFILE_FIELDS = [
  "name",
  "slug",
  "description",
  "timezone",
  "phone",
  "address",
] as const;

export type BusinessProfileField = (typeof BUSINESS_PROFILE_FIELDS)[number];

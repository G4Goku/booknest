import { z } from "zod";

import { SLUG_MAX_LENGTH } from "@/lib/slug";
import { TIMEZONES } from "@/lib/timezones";
import { optionalPhone, optionalText } from "@/lib/validations/text";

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
  phone: optionalPhone,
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

const HOUR = 60;
const DAY = 24 * HOUR;

// What the settings page offers. The database allows more, but a short list is
// easier to choose from than a number of minutes.
export const NOTICE_OPTIONS = [
  0,
  30,
  HOUR,
  2 * HOUR,
  4 * HOUR,
  12 * HOUR,
  DAY,
  2 * DAY,
  7 * DAY,
] as const;
// Same list as the businesses_slot_interval_allowed check in Postgres.
export const SLOT_INTERVAL_OPTIONS = [5, 10, 15, 30, 60] as const;

const notice = z.coerce
  .number()
  .pipe(z.literal(NOTICE_OPTIONS, "Choose one of the options"));

export const bookingRulesSchema = z.object({
  minNoticeMinutes: notice,
  cancelCutoffMinutes: notice,
  slotIntervalMinutes: z.coerce
    .number()
    .pipe(z.literal(SLOT_INTERVAL_OPTIONS, "Choose one of the options")),
  bookingWindowDays: z
    .string()
    .trim()
    .regex(/^\d{1,3}$/, "Enter a number of days, from 1 to 365")
    .transform(Number)
    .refine(
      (days) => days >= 1 && days <= 365,
      "Enter a number of days, from 1 to 365",
    ),
});

export const BOOKING_RULES_FIELDS = [
  "minNoticeMinutes",
  "cancelCutoffMinutes",
  "slotIntervalMinutes",
  "bookingWindowDays",
] as const;

export type BookingRulesField = (typeof BOOKING_RULES_FIELDS)[number];

import { z } from "zod";

import {
  emailAddress,
  optionalPhone,
  optionalText,
} from "@/lib/validations/text";

export const ANY_STAFF = "any";

const MANAGE_TOKEN = /^[\w-]{43}$/; // 32 random bytes as base64url

const moment = z.iso.datetime().transform((text) => new Date(text));

/**
 * The choices in a booking page's address. People share, edit and keep these links,
 * so a value that makes no sense is ignored instead of being an error.
 */
export const bookingParamsSchema = z.object({
  service: z.uuid().optional().catch(undefined),
  staff: z.uuid().catch(ANY_STAFF),
  date: z.iso.date().optional().catch(undefined),
  /** The chosen start, as an exact moment. */
  time: moment.optional().catch(undefined),
  /** A start that somebody else just booked. */
  taken: moment.optional().catch(undefined),
});

/** What the browser sends with the customer's form. Here nonsense is an error. */
export const bookingChoiceSchema = z.object({
  slug: z.string(),
  serviceId: z.uuid(),
  staffId: z.union([z.uuid(), z.literal(ANY_STAFF)]),
  startsAt: moment,
});

export const startsAtSchema = moment;
export const manageTokenSchema = z.string().regex(MANAGE_TOKEN);

export const customerDetailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name")
    .max(100, "Name must be 100 characters or fewer"),
  email: emailAddress,
  phone: optionalPhone,
  notes: optionalText("Notes", 500),
});

export const CUSTOMER_DETAILS_FIELDS = [
  "name",
  "email",
  "phone",
  "notes",
] as const;

export type CustomerDetailsField = (typeof CUSTOMER_DETAILS_FIELDS)[number];

export const cancelReasonSchema = optionalText("Reason", 300);

import { z } from "zod";

import { customerDetailsSchema } from "@/lib/validations/booking";

export const manualBookingSchema = customerDetailsSchema.extend({
  name: z
    .string()
    .trim()
    .min(1, "Enter the customer's name")
    .max(100, "Name must be 100 characters or fewer"),
  service: z.uuid("Choose a service"),
  staff: z.uuid("Choose a person"),
  date: z.iso.date("Choose a day"),
  time: z.iso.time({ precision: -1, error: "Choose a time" }),
});

export const MANUAL_BOOKING_FIELDS = [
  "service",
  "staff",
  "date",
  "time",
  "name",
  "email",
  "phone",
  "notes",
] as const;

export type ManualBookingField = (typeof MANUAL_BOOKING_FIELDS)[number];

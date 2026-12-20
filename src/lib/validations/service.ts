import { z } from "zod";

import { parseRupees } from "@/lib/money";
import { optionalText } from "@/lib/validations/text";

const MAX_PRICE_PAISE = 1_000_000_00; // ₹10,00,000

// Inputs always send text. Number("") is 0, so a blank box would silently become
// zero; checking for digits first catches that.
function minutes(message: string, min: number, max: number) {
  return z
    .string()
    .trim()
    .regex(/^\d+$/, message)
    .transform(Number)
    .refine((value) => value >= min && value <= max, message);
}

export const serviceSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Enter a name")
      .max(100, "Name must be 100 characters or fewer"),
    description: optionalText("Description", 500),
    // Same limits as the checks in src/db/schema/services.ts.
    durationMinutes: minutes("Enter 5 to 480 minutes", 5, 480),
    bufferMinutes: minutes("Enter 0 to 240 minutes", 0, 240),
    price: z.string().transform((text, ctx) => {
      const paise = parseRupees(text);
      if (paise === null || paise > MAX_PRICE_PAISE) {
        ctx.addIssue({
          code: "custom",
          message:
            paise === null
              ? "Enter an amount in rupees, like 499.50"
              : "Price must be ₹10,00,000 or less",
        });
        return z.NEVER;
      }
      return paise;
    }),
  })
  // The form has a price in rupees; the database column is in paise.
  .transform(({ price, ...service }) => ({ ...service, pricePaise: price }));

/** Ids come from the URL or the browser. Postgres throws if one isn't a uuid. */
export const serviceIdSchema = z.uuid();

export const moveDirectionSchema = z.enum(["up", "down"]);

export type MoveDirection = z.infer<typeof moveDirectionSchema>;

export const SERVICE_FIELDS = [
  "name",
  "description",
  "durationMinutes",
  "bufferMinutes",
  "price",
] as const;

export type ServiceField = (typeof SERVICE_FIELDS)[number];

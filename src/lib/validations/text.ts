import { z } from "zod";

// An empty text box arrives as "". Store "not given" as null instead.
export const emptyToNull = (value: string) => (value === "" ? null : value);

/** Lowercase, like Better Auth stores them, so Asha@ and asha@ are one person. */
export const emailAddress = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Enter a valid email address")
  .pipe(z.email("Enter a valid email address"));

export const optionalPhone = z
  .string()
  .trim()
  .refine(
    (phone) =>
      phone === "" ||
      (/^\+?[\d ()-]+$/.test(phone) &&
        /^\d{7,15}$/.test(phone.replace(/\D/g, ""))),
    "Enter a valid phone number, like +91 98765 43210",
  )
  .transform(emptyToNull);

/** Optional text: trimmed, with a length limit, and null when left empty. */
export function optionalText(label: string, maxLength: number) {
  return z
    .string()
    .trim()
    .max(maxLength, `${label} must be ${maxLength} characters or fewer`)
    .transform(emptyToNull);
}

import { z } from "zod";

// An empty text box arrives as "". Store "not given" as null instead.
export const emptyToNull = (value: string) => (value === "" ? null : value);

/** Optional text: trimmed, with a length limit, and null when left empty. */
export function optionalText(label: string, maxLength: number) {
  return z
    .string()
    .trim()
    .max(maxLength, `${label} must be ${maxLength} characters or fewer`)
    .transform(emptyToNull);
}

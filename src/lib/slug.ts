export const SLUG_MAX_LENGTH = 50;

/** "Glow Salon & Spa" -> "glow-salon-spa". Empty if nothing in the name is a-z or 0-9. */
export function slugify(text: string) {
  return text
    .normalize("NFKD") // splits "é" into "e" + accent, so the accent can be dropped
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/^-+|-+$/g, "");
}

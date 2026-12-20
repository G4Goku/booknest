// Money is stored as a whole number of paise: ₹499.50 is 49950.

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  trailingZeroDisplay: "stripIfInteger", // ₹500, not ₹500.00
});

/** 49950 -> "₹499.50" */
export function formatPaise(paise: number) {
  return rupees.format(paise / 100);
}

/** 49950 -> "499.50", for putting a stored price back into a text box. */
export function paiseToInput(paise: number) {
  return (paise / 100).toFixed(2).replace(/\.00$/, "");
}

/**
 * "499.50" -> 49950, or null if the text isn't an amount. Accepts "₹" and commas.
 *
 * It joins digits instead of multiplying, because 19.99 * 100 is
 * 1998.9999999999998 in JavaScript.
 */
export function parseRupees(text: string): number | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(text.replace(/[₹,\s]/g, ""));
  if (!match) return null;

  const [, whole, fraction = ""] = match;
  return Number(whole + fraction.padEnd(2, "0"));
}

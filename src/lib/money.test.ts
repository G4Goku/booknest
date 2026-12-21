import { describe, expect, it } from "vitest";

import { formatPaise, paiseToInput, parseRupees } from "./money";

describe("formatPaise", () => {
  it.each([
    [0, "₹0"],
    [50_000, "₹500"],
    [49_950, "₹499.50"],
    [12_345_678, "₹1,23,456.78"], // Indian grouping
  ])("%i is %s", (paise, text) => expect(formatPaise(paise)).toBe(text));
});

describe("parseRupees", () => {
  it.each([
    ["500", 50_000],
    ["499.5", 49_950],
    ["19.99", 1999], // 19.99 * 100 is 1998.9999999999998
    ["₹1,23,456.78", 12_345_678],
    ["0", 0],
  ])("%s is %i paise", (text, paise) => expect(parseRupees(text)).toBe(paise));

  it.each(["", "abc", "-5", "1.999", "1e3", "."])("refuses %j", (text) =>
    expect(parseRupees(text)).toBeNull(),
  );

  it("reads back what paiseToInput writes", () => {
    for (const paise of [0, 5, 50, 1999, 49_950, 50_000]) {
      expect(parseRupees(paiseToInput(paise))).toBe(paise);
    }
  });
});

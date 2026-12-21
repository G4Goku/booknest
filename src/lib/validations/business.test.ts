import { describe, expect, it } from "vitest";

import { bookingRulesSchema, createBusinessSchema } from "./business";

const business = {
  name: " Glow Salon ",
  slug: "glow-salon",
  timezone: "Asia/Kolkata",
  phone: "",
  address: "",
};

describe("createBusinessSchema", () => {
  it("trims text and stores empty boxes as null", () => {
    expect(createBusinessSchema.parse(business)).toEqual({
      name: "Glow Salon",
      slug: "glow-salon",
      timezone: "Asia/Kolkata",
      phone: null,
      address: null,
    });
  });

  it.each(["Glow", "a", "glow--salon", "-glow", "glow salon", "../admin"])(
    "refuses the link %j",
    (slug) => {
      const result = createBusinessSchema.safeParse({ ...business, slug });
      expect(result.success).toBe(false);
    },
  );

  it("refuses a time zone that doesn't exist", () => {
    const timezone = "Mars/Olympus";
    const result = createBusinessSchema.safeParse({ ...business, timezone });
    expect(result.success).toBe(false);
  });
});

describe("bookingRulesSchema", () => {
  const rules = {
    minNoticeMinutes: "120",
    cancelCutoffMinutes: "0",
    slotIntervalMinutes: "15",
    bookingWindowDays: "30",
  };

  it("turns form text into numbers", () => {
    expect(bookingRulesSchema.parse(rules)).toEqual({
      minNoticeMinutes: 120,
      cancelCutoffMinutes: 0,
      slotIntervalMinutes: 15,
      bookingWindowDays: 30,
    });
  });

  it.each([
    ["minNoticeMinutes", "-1"],
    ["slotIntervalMinutes", "7"],
    ["bookingWindowDays", "0"],
    ["bookingWindowDays", "366"],
    ["bookingWindowDays", "1.5"],
    ["bookingWindowDays", ""],
  ])("refuses %s %j", (field, value) => {
    const result = bookingRulesSchema.safeParse({ ...rules, [field]: value });
    expect(result.success).toBe(false);
  });
});

import { describe, expect, it } from "vitest";

import { bookingParamsSchema, customerDetailsSchema } from "./booking";

describe("customerDetailsSchema", () => {
  const customer = { name: "Asha", email: "Asha@X.in", phone: "", notes: "" };

  it("lowercases the email, so one person is one customer", () => {
    expect(customerDetailsSchema.parse(customer)).toEqual({
      name: "Asha",
      email: "asha@x.in",
      phone: null,
      notes: null,
    });
  });

  it.each([
    ["name", "   "],
    ["email", "asha"],
    ["phone", "12345"],
    ["phone", "call me"],
    ["notes", "x".repeat(501)],
  ])("refuses %s %j", (field, value) => {
    const result = customerDetailsSchema.safeParse({
      ...customer,
      [field]: value,
    });
    expect(result.success).toBe(false);
  });

  it("accepts a phone number with spaces", () => {
    const phone = "+91 98765 43210";
    expect(customerDetailsSchema.parse({ ...customer, phone }).phone).toBe(
      phone,
    );
  });
});

describe("bookingParamsSchema", () => {
  it("ignores anything in the address that makes no sense", () => {
    expect(
      bookingParamsSchema.parse({
        service: "1 or 1=1",
        staff: "someone",
        date: "2026-02-31",
        time: "noon",
      }),
    ).toEqual({ staff: "any" });
  });
});

import { describe, expect, it } from "vitest";

import { canCustomerChange, getNextStatuses } from "@/lib/booking-rules";

const startsAt = new Date("2026-12-24T10:00:00Z");
const confirmed = { status: "confirmed", startsAt } as const;

describe("canCustomerChange", () => {
  it.each([
    ["well before", "2026-12-23T10:00:00Z", true],
    ["just before the deadline", "2026-12-24T07:59:59Z", true],
    ["at the deadline", "2026-12-24T08:00:00Z", false],
    ["after it started", "2026-12-24T10:30:00Z", false],
  ])("%s", (_name, now, allowed) => {
    expect(canCustomerChange(confirmed, 120, new Date(now))).toBe(allowed);
  });

  it("never allows changes after the start, even without a cutoff", () => {
    expect(canCustomerChange(confirmed, 0, startsAt)).toBe(false);
  });

  it("only allows changes to confirmed bookings", () => {
    const now = new Date("2026-12-01T00:00:00Z");
    expect(canCustomerChange({ status: "cancelled", startsAt }, 0, now)).toBe(
      false,
    );
  });
});

describe("getNextStatuses", () => {
  const before = new Date("2026-12-24T09:59:00Z");

  it("only allows cancelling before the start", () => {
    expect(getNextStatuses(confirmed, before)).toEqual(["cancelled"]);
  });

  it("allows completed and no-show once it has started", () => {
    expect(getNextStatuses(confirmed, startsAt)).toEqual([
      "completed",
      "no_show",
      "cancelled",
    ]);
  });

  it("can't bring a cancelled booking back", () => {
    expect(
      getNextStatuses({ status: "cancelled", startsAt }, startsAt),
    ).toEqual([]);
  });
});

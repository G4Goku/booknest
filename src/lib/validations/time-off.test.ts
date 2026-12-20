import { describe, expect, it } from "vitest";

import { timeOffSchema, toPeriod } from "@/lib/validations/time-off";

const period = { startDate: "2026-12-24", endDate: "2026-12-26" };

describe("toPeriod", () => {
  it("covers whole days, including the last one, without times", () => {
    expect(
      toPeriod({ ...period, startTime: "", endTime: "" }, "Asia/Kolkata"),
    ).toEqual({
      startsAt: new Date("2026-12-23T18:30:00Z"), // midnight, 24th
      endsAt: new Date("2026-12-26T18:30:00Z"), // midnight, 27th
    });
  });

  it("uses the times when they are given", () => {
    expect(
      toPeriod(
        { ...period, startTime: "14:00", endTime: "10:30" },
        "Asia/Kolkata",
      ),
    ).toEqual({
      startsAt: new Date("2026-12-24T08:30:00Z"),
      endsAt: new Date("2026-12-26T05:00:00Z"),
    });
  });
});

describe("timeOffSchema", () => {
  const valid = { ...period, startTime: "", endTime: "", reason: "" };

  it("accepts whole days and an empty reason", () => {
    expect(timeOffSchema.parse(valid)).toEqual({ ...valid, reason: null });
  });

  it.each([
    ["no first day", { startDate: "" }],
    ["a date that doesn't exist", { startDate: "2026-02-31" }],
    ["a year with five digits", { endDate: "12026-12-26" }],
    ["a time that doesn't exist", { startTime: "25:00" }],
  ])("rejects %s", (_name, change) => {
    expect(timeOffSchema.safeParse({ ...valid, ...change }).success).toBe(
      false,
    );
  });
});

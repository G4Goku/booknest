import { describe, expect, it } from "vitest";

import {
  fillHours,
  formatHour,
  getAnalyticsRange,
  getNoShowRate,
} from "./analytics";

describe("getAnalyticsRange", () => {
  it("goes back whole weeks from this Monday", () => {
    // Wednesday 23 December 2026 in India
    const now = new Date("2026-12-23T06:00:00Z");
    const range = getAnalyticsRange(now, 4, "Asia/Kolkata");
    expect(range.firstMonday).toBe("2026-11-30");
    expect(range.lastMonday).toBe("2026-12-21");
    // Midnight in India, not in UTC.
    expect(range.start.toISOString()).toBe("2026-11-29T18:30:00.000Z");
    expect(range.end.toISOString()).toBe("2026-12-27T18:30:00.000Z");
  });

  it("uses the business's day, not the server's", () => {
    // Sunday 20:00 in UTC is already Monday in India.
    const now = new Date("2026-12-20T20:00:00Z");
    expect(getAnalyticsRange(now, 4, "Asia/Kolkata").lastMonday).toBe(
      "2026-12-21",
    );
    expect(getAnalyticsRange(now, 4, "UTC").lastMonday).toBe("2026-12-14");
  });
});

describe("fillHours", () => {
  it("adds the quiet hours in between", () => {
    expect(
      fillHours([
        { hour: 12, bookings: 1 },
        { hour: 10, bookings: 3 },
      ]),
    ).toEqual([
      { hour: 10, bookings: 3 },
      { hour: 11, bookings: 0 },
      { hour: 12, bookings: 1 },
    ]);
  });

  it("gives nothing for nothing", () => {
    expect(fillHours([])).toEqual([]);
  });
});

describe("formatHour", () => {
  it.each([
    [0, "12 am"],
    [9, "9 am"],
    [12, "12 pm"],
    [13, "1 pm"],
  ])("%i is %s", (hour, text) => expect(formatHour(hour)).toBe(text));
});

describe("getNoShowRate", () => {
  it("divides by finished bookings only", () => {
    expect(getNoShowRate({ completed: 3, noShows: 1 })).toBe(0.25);
  });

  it("is unknown before anything has finished", () => {
    expect(getNoShowRate({ completed: 0, noShows: 0 })).toBeNull();
  });
});

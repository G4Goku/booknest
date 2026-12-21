import { describe, expect, it } from "vitest";

import { getBookingWeek } from "@/lib/booking-week";

const TODAY = "2026-12-28";

describe("getBookingWeek", () => {
  it("starts today when no date is chosen", () => {
    expect(getBookingWeek(TODAY, 30)).toEqual({
      date: TODAY,
      days: [
        ...["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31"],
        ...["2027-01-01", "2027-01-02", "2027-01-03"],
      ],
      earlier: undefined,
      later: "2027-01-04",
      nextDay: "2026-12-29",
    });
  });

  it("shows the week the chosen day is in", () => {
    const week = getBookingWeek(TODAY, 30, "2027-01-10");
    expect(week.date).toBe("2027-01-10");
    expect(week.days[0]).toBe("2027-01-04");
    expect(week.days).toHaveLength(7);
    expect(week.earlier).toBe("2026-12-28");
    expect(week.later).toBe("2027-01-11");
  });

  it("stops at the end of the booking window", () => {
    const week = getBookingWeek(TODAY, 8, "2027-01-05"); // today + 8
    expect(week.days).toEqual(["2027-01-04", "2027-01-05"]);
    expect(week.later).toBeUndefined();
    expect(week.nextDay).toBeUndefined();
  });

  it("offers only today when the window is 0 days", () => {
    const week = getBookingWeek(TODAY, 0);
    expect(week.days).toEqual([TODAY]);
    expect(week.later).toBeUndefined();
  });

  it.each([
    ["the past", "2026-12-27"],
    ["a day after the window", "2027-01-28"],
  ])("goes back to today for %s", (_name, requested) => {
    expect(getBookingWeek(TODAY, 30, requested).date).toBe(TODAY);
  });
});

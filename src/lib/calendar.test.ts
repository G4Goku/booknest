import { describe, expect, it } from "vitest";

import {
  getCalendarDays,
  getVisibleHours,
  placeSideBySide,
} from "@/lib/calendar";

describe("getCalendarDays", () => {
  it("shows one day", () => {
    expect(getCalendarDays("day", "2026-12-24")).toEqual(["2026-12-24"]);
  });

  it.each(["2026-12-21", "2026-12-24", "2026-12-27"])(
    "shows Monday to Sunday for %s",
    (date) => {
      const days = getCalendarDays("week", date);
      expect(days[0]).toBe("2026-12-21");
      expect(days[6]).toBe("2026-12-27");
    },
  );
});

describe("placeSideBySide", () => {
  const lanes = (...times: [number, number][]) =>
    placeSideBySide(times.map(([start, end]) => ({ start, end }))).map(
      ({ lane, lanes }) => `${lane + 1}/${lanes}`,
    );

  it("gives a booking that touches another one the full width", () => {
    expect(lanes([600, 660], [660, 720])).toEqual(["1/1", "1/1"]);
  });

  it("splits the width between overlapping bookings", () => {
    expect(lanes([600, 660], [630, 690])).toEqual(["1/2", "2/2"]);
  });

  it("reuses a lane once it's free", () => {
    // The third starts after the first ends, but the second is still going.
    expect(lanes([600, 660], [630, 720], [660, 700])).toEqual([
      "1/2",
      "2/2",
      "1/2",
    ]);
  });
});

describe("getVisibleHours", () => {
  it("shows a normal day when it's empty", () => {
    expect(getVisibleHours([])).toEqual({ first: 9, last: 18 });
  });

  it("grows for early and late bookings", () => {
    const items = [
      { start: 7 * 60 + 30, end: 8 * 60 },
      { start: 20 * 60, end: 21 * 60 + 15 },
    ];
    expect(getVisibleHours(items)).toEqual({ first: 7, last: 22 });
  });
});

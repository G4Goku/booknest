import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  addDays,
  formatDate,
  formatDay,
  formatPeriod,
  formatTime,
  getDayRange,
  getWeekday,
  toInstant,
  toLocalDate,
  toLocalMinutes,
} from "@/lib/time";
import { TIMEZONES } from "@/lib/timezones";

const INDIA = "Asia/Kolkata"; // always UTC+5:30
const NEW_YORK = "America/New_York"; // clocks change on 8 March and 1 November 2026
const BEIRUT = "Asia/Beirut"; // clocks go forward at midnight, on 29 March 2026

const HAVANA = "America/Havana"; // clocks go back from 01:00 to 00:00, on 1 November 2026

const HOUR = 60 * 60 * 1000;

// Run everything as if the computer were in each of these places. A helper that
// uses the computer's own time zone by accident passes in one and fails in another.
describe.each(["UTC", INDIA, "America/Los_Angeles", "Pacific/Kiritimati"])(
  "on a computer in %s",
  (computerZone) => {
    const originalZone = process.env.TZ;
    beforeAll(() => {
      process.env.TZ = computerZone;
    });
    afterAll(() => {
      if (originalZone === undefined) delete process.env.TZ;
      else process.env.TZ = originalZone;
    });

    it("really is in that zone", () => {
      expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(
        Intl.DateTimeFormat(undefined, {
          timeZone: computerZone,
        }).resolvedOptions().timeZone,
      );
    });

    describe("toInstant", () => {
      it("converts a local date and time", () => {
        expect(toInstant("2026-12-24", "10:00", INDIA)).toEqual(
          new Date("2026-12-24T04:30:00Z"),
        );
      });

      it("accepts times with seconds, as Postgres returns them", () => {
        expect(toInstant("2026-12-24", "10:00:00", INDIA)).toEqual(
          new Date("2026-12-24T04:30:00Z"),
        );
      });

      it("uses the offset of that day, not today's", () => {
        // 10:00 in New York is 15:00 UTC in winter and 14:00 UTC in summer.
        expect(toInstant("2026-01-15", "10:00", NEW_YORK)).toEqual(
          new Date("2026-01-15T15:00:00Z"),
        );
        expect(toInstant("2026-07-15", "10:00", NEW_YORK)).toEqual(
          new Date("2026-07-15T14:00:00Z"),
        );
      });

      it("moves a time that doesn't exist forward", () => {
        // Clocks jump from 02:00 to 03:00, so 02:30 becomes 03:30.
        const instant = toInstant("2026-03-08", "02:30", NEW_YORK);
        expect(instant).toEqual(new Date("2026-03-08T07:30:00Z"));
        expect(formatTime(instant, NEW_YORK)).toBe("3:30 am");
      });

      it("uses the first of two equal times", () => {
        // 01:30 happens at 05:30 UTC and again at 06:30 UTC.
        expect(toInstant("2026-11-01", "01:30", NEW_YORK)).toEqual(
          new Date("2026-11-01T05:30:00Z"),
        );
      });
    });

    describe("near midnight", () => {
      it("gives the local date, not the UTC one", () => {
        // 19:00 UTC on the 24th is 00:30 on the 25th in India.
        const instant = new Date("2026-12-24T19:00:00Z");
        expect(toLocalDate(instant, INDIA)).toBe("2026-12-25");
        expect(toLocalDate(instant, NEW_YORK)).toBe("2026-12-24");
        expect(formatDate(instant, INDIA)).toBe("25 Dec 2026");
        expect(formatTime(instant, INDIA)).toBe("12:30 am");
      });

      it("changes the date exactly at midnight", () => {
        const midnight = toInstant("2027-01-01", "00:00", INDIA);
        expect(midnight).toEqual(new Date("2026-12-31T18:30:00Z"));
        expect(toLocalDate(midnight, INDIA)).toBe("2027-01-01");
        expect(toLocalDate(new Date(midnight.getTime() - 1), INDIA)).toBe(
          "2026-12-31",
        );
      });
    });

    it.each([
      ["2026-12-31", 1, "2027-01-01"],
      ["2028-02-28", 1, "2028-02-29"], // a leap year
      ["2026-12-24", 30, "2027-01-23"],
      ["2026-12-24", 0, "2026-12-24"],
    ])("addDays: %s + %i is %s", (date, days, result) => {
      expect(addDays(date, days)).toBe(result);
    });

    it("formatDay shows the date itself", () => {
      expect(formatDay("2026-12-24", "long")).toMatch(
        /^Thursday,? 24 December$/,
      );
      expect(formatDay("2026-12-24", "weekday")).toBe("Thu");
      expect(formatDay("2026-12-01", "month")).toBe("Dec");
    });

    it("toLocalMinutes reads the clock there", () => {
      const instant = new Date("2026-12-24T18:45:00Z");
      expect(toLocalMinutes(instant, INDIA)).toBe(15); // 00:15
      expect(toLocalMinutes(instant, "UTC")).toBe(18 * 60 + 45);
    });

    it("getWeekday gives the day of the date itself", () => {
      expect(getWeekday("2026-12-24")).toBe(4); // Thursday
      expect(getWeekday("2026-12-27")).toBe(0); // Sunday
    });

    describe("getDayRange", () => {
      const hoursIn = (date: string, timeZone: string) => {
        const { start, end } = getDayRange(date, timeZone);
        return (end.getTime() - start.getTime()) / HOUR;
      };

      it("starts and ends at local midnight", () => {
        expect(getDayRange("2026-12-31", INDIA)).toEqual({
          start: new Date("2026-12-30T18:30:00Z"),
          end: new Date("2026-12-31T18:30:00Z"),
        });
      });

      it("handles days with 23 and 25 hours", () => {
        expect(hoursIn("2026-03-07", NEW_YORK)).toBe(24);
        expect(hoursIn("2026-03-08", NEW_YORK)).toBe(23);
        expect(hoursIn("2026-11-01", NEW_YORK)).toBe(25);
      });

      it("handles a day that starts at 01:00", () => {
        const { start } = getDayRange("2026-03-29", BEIRUT);
        expect(toLocalDate(start, BEIRUT)).toBe("2026-03-29");
        expect(formatTime(start, BEIRUT)).toBe("1:00 am");
      });
    });

    it("starts a day with two midnights at the first one", () => {
      // 00:00 happens at 04:00 UTC and again at 05:00 UTC.
      expect(getDayRange("2026-11-01", HAVANA).start).toEqual(
        new Date("2026-11-01T04:00:00Z"),
      );
    });

    it.each([
      ["2026-12-24 00:00", "2026-12-25 00:00", "24 Dec 2026"],
      ["2026-12-24 00:00", "2026-12-27 00:00", "24 Dec 2026 to 26 Dec 2026"],
      [
        "2026-12-24 14:00",
        "2026-12-24 18:00",
        "24 Dec 2026, 2:00 pm to 6:00 pm",
      ],
      [
        "2026-12-24 14:00",
        "2026-12-26 10:30",
        "24 Dec 2026, 2:00 pm to 26 Dec 2026, 10:30 am",
      ],
      [
        "2026-12-24 14:00",
        "2026-12-25 00:00",
        "24 Dec 2026, 2:00 pm to the end of the day",
      ],
      [
        "2026-12-24 14:00",
        "2026-12-27 00:00",
        "24 Dec 2026, 2:00 pm to the end of 26 Dec 2026",
      ],
    ])("formats %s to %s", (from, until, text) => {
      const at = (value: string) => {
        const [date, time] = value.split(" ");
        return toInstant(date, time, INDIA);
      };
      expect(formatPeriod(at(from), at(until), INDIA)).toBe(text);
    });

    it("works for every time zone a business can choose", () => {
      for (const timeZone of TIMEZONES) {
        const noon = toInstant("2026-12-24", "12:00", timeZone);
        expect(toLocalDate(noon, timeZone), timeZone).toBe("2026-12-24");
        expect(formatTime(noon, timeZone), timeZone).toBe("12:00 pm");
      }
    });
  },
);

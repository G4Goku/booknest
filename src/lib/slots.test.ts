import { describe, expect, it } from "vitest";

import { getAvailableSlots, mergeSlots } from "@/lib/slots";
import { toInstant } from "@/lib/time";

const INDIA = "Asia/Kolkata";
const DATE = "2026-12-24";

/** A time in India, on the day being tested unless another is given. */
const at = (time: string, date = DATE) => toInstant(date, time, INDIA);

type Options = Parameters<typeof getAvailableSlots>[0];

// A one-hour service, open 10:00 to 13:00, with a start every 30 minutes. Each test
// changes only what it is about.
const normalDay: Options = {
  date: DATE,
  timezone: INDIA,
  service: { durationMinutes: 60, bufferMinutes: 0 },
  weeklyHours: [{ start: "10:00", end: "13:00" }],
  timeOff: [],
  bookings: [],
  slotIntervalMinutes: 30,
  minNoticeMinutes: 120,
  bookingWindowDays: 30,
  now: at("09:00", "2026-12-20"),
};

/** The start times, as a clock in India shows them. */
function startTimes(changes: Partial<Options> = {}) {
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeStyle: "short",
    timeZone: INDIA,
  });
  return getAvailableSlots({ ...normalDay, ...changes }).map(({ startsAt }) =>
    clock.format(startsAt),
  );
}

describe("working hours", () => {
  it("offers every start, up to the last one that fits exactly", () => {
    expect(startTimes()).toEqual(["10:00", "10:30", "11:00", "11:30", "12:00"]);
  });

  it("leaves out a start that would end after closing", () => {
    const weeklyHours = [{ start: "10:00", end: "11:45" }];
    expect(startTimes({ weeklyHours })).toEqual(["10:00", "10:30"]);
  });

  it("uses the business's slot interval", () => {
    expect(startTimes({ slotIntervalMinutes: 60 })).toEqual([
      "10:00",
      "11:00",
      "12:00",
    ]);
  });

  it("keeps the lunch break free", () => {
    const weeklyHours = [
      { start: "10:00", end: "12:00" },
      { start: "14:15", end: "16:15" },
    ];
    expect(startTimes({ weeklyHours })).toEqual([
      ...["10:00", "10:30", "11:00"],
      ...["14:15", "14:45", "15:15"],
    ]);
  });

  it("offers nothing on a day without hours", () => {
    expect(startTimes({ weeklyHours: [] })).toEqual([]);
  });

  it("offers nothing when the service is longer than the working day", () => {
    const service = { durationMinutes: 240, bufferMinutes: 0 };
    expect(startTimes({ service })).toEqual([]);
  });
});

describe("buffer", () => {
  const service = { durationMinutes: 60, bufferMinutes: 15 };

  it("must fit before closing too", () => {
    expect(startTimes({ service })).toEqual([
      "10:00",
      "10:30",
      "11:00",
      "11:30",
    ]);
  });

  it("isn't part of the appointment the customer sees", () => {
    const [first] = getAvailableSlots({ ...normalDay, service });
    expect(first).toEqual({
      startsAt: new Date("2026-12-24T04:30:00Z"), // 10:00 in India
      endsAt: new Date("2026-12-24T05:30:00Z"), // 11:00, not 11:15
    });
  });

  it("must end before the next booking starts", () => {
    const bookings = [{ startsAt: at("11:00"), blockedUntil: at("11:30") }];
    expect(startTimes({ service, bookings })).toEqual(["11:30"]);
  });
});

describe("bookings", () => {
  it("allows a slot right before and right after a booking", () => {
    const bookings = [{ startsAt: at("11:00"), blockedUntil: at("12:00") }];
    expect(startTimes({ bookings })).toEqual(["10:00", "12:00"]);
  });

  it("blocks the buffer after a booking", () => {
    const bookings = [{ startsAt: at("10:00"), blockedUntil: at("11:15") }];
    expect(startTimes({ bookings })).toEqual(["11:30", "12:00"]);
  });

  it("notices a short booking in the middle of a slot", () => {
    const bookings = [{ startsAt: at("10:40"), blockedUntil: at("10:50") }];
    expect(startTimes({ bookings })).toEqual(["11:00", "11:30", "12:00"]);
  });

  it("checks every booking, not only the first", () => {
    const bookings = [
      { startsAt: at("10:00"), blockedUntil: at("10:30") },
      { startsAt: at("12:00"), blockedUntil: at("13:00") },
    ];
    expect(startTimes({ bookings })).toEqual(["10:30", "11:00"]);
  });
});

describe("time off", () => {
  it("blocks part of a day", () => {
    const timeOff = [{ startsAt: at("12:00"), endsAt: at("18:00") }];
    expect(startTimes({ timeOff })).toEqual(["10:00", "10:30", "11:00"]);
  });

  it("blocks a day in the middle of a holiday", () => {
    const timeOff = [
      {
        startsAt: at("00:00", "2026-12-23"),
        endsAt: at("00:00", "2026-12-26"),
      },
    ];
    expect(startTimes({ timeOff })).toEqual([]);
  });
});

describe("minimum notice", () => {
  it("allows a slot exactly that far ahead", () => {
    expect(startTimes({ now: at("09:00") })).toEqual([
      "11:00",
      "11:30",
      "12:00",
    ]);
  });

  it("refuses a slot one minute too soon", () => {
    expect(startTimes({ now: at("09:01") })).toEqual(["11:30", "12:00"]);
  });

  it("never offers the past, even with no notice", () => {
    expect(startTimes({ now: at("11:10"), minNoticeMinutes: 0 })).toEqual([
      "11:30",
      "12:00",
    ]);
  });

  it("offers nothing on a past date", () => {
    const now = at("09:00", "2026-12-25");
    expect(startTimes({ now, minNoticeMinutes: 0 })).toEqual([]);
  });
});

describe("booking window", () => {
  it("includes the last day", () => {
    // 20 December + 4 days
    expect(startTimes({ bookingWindowDays: 4 })).toHaveLength(5);
  });

  it("offers nothing after the last day", () => {
    expect(startTimes({ bookingWindowDays: 3 })).toEqual([]);
  });

  it("counts from today in the business's time zone", () => {
    // 00:30 on the 23rd in India, but still the 22nd in UTC
    const now = new Date("2026-12-22T19:00:00Z");
    expect(startTimes({ now, bookingWindowDays: 1 })).toHaveLength(5);
  });
});

describe("a day when the clocks change", () => {
  it("skips the hour that doesn't exist", () => {
    // New York, 8 March 2026: 01:59 is followed by 03:00, so 01:00 to 04:00 is only
    // two hours long.
    const slots = getAvailableSlots({
      ...normalDay,
      date: "2026-03-08",
      timezone: "America/New_York",
      weeklyHours: [{ start: "01:00", end: "04:00" }],
      slotIntervalMinutes: 60,
      now: new Date("2026-03-01T12:00:00Z"),
    });
    expect(slots.map(({ startsAt }) => startsAt)).toEqual([
      new Date("2026-03-08T06:00:00Z"), // 01:00
      new Date("2026-03-08T07:00:00Z"), // 03:00
    ]);
  });
});

describe("mergeSlots", () => {
  const slot = (start: string, end: string) => ({
    startsAt: at(start),
    endsAt: at(end),
  });

  it("lists each time once, in order, with everyone who is free", () => {
    const merged = mergeSlots([
      {
        staffId: "asha",
        slots: [slot("10:00", "11:00"), slot("11:00", "12:00")],
      },
      {
        staffId: "ravi",
        slots: [slot("10:15", "11:15"), slot("11:00", "12:00")],
      },
    ]);
    expect(merged).toEqual([
      { ...slot("10:00", "11:00"), staffIds: ["asha"] },
      { ...slot("10:15", "11:15"), staffIds: ["ravi"] },
      { ...slot("11:00", "12:00"), staffIds: ["asha", "ravi"] },
    ]);
  });

  it("is empty when nobody is free", () => {
    expect(mergeSlots([])).toEqual([]);
    expect(mergeSlots([{ staffId: "asha", slots: [] }])).toEqual([]);
  });
});

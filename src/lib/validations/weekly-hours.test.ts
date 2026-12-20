import { describe, expect, it } from "vitest";

import { checkDay, weeklyHoursSchema } from "@/lib/validations/weekly-hours";

const ranges = (...texts: string[]) =>
  texts.map((text) => {
    const [start, end] = text.split("-");
    return { start, end };
  });

describe("checkDay", () => {
  it.each([
    ["a day off", []],
    ["one range", ["10:00-19:00"]],
    ["a lunch break", ["10:00-13:00", "14:00-19:00"]],
    ["ranges that only touch", ["10:00-13:00", "13:00-19:00"]],
    ["ranges in any order", ["14:00-19:00", "10:00-13:00"]],
  ])("allows %s", (_name, texts) => {
    expect(checkDay(ranges(...texts))).toBeNull();
  });

  it.each([
    ["ranges that share an hour", ["10:00-14:00", "13:00-19:00"]],
    ["the same range twice", ["10:00-13:00", "10:00-13:00"]],
    ["a range inside another", ["09:00-18:00", "12:00-13:00"]],
    ["an overlap in the wrong order", ["13:00-19:00", "10:00-14:00"]],
    ["an overlap of one minute", ["10:00-13:01", "13:00-19:00"]],
  ])("rejects %s", (_name, texts) => {
    expect(checkDay(ranges(...texts))).toBe("These hours overlap");
  });

  it("rejects an end that isn't after the start", () => {
    const message = "The end must be later than the start";
    expect(checkDay(ranges("19:00-10:00"))).toBe(message);
    expect(checkDay(ranges("10:00-10:00"))).toBe(message);
  });

  it("rejects missing and impossible times", () => {
    for (const text of ["-19:00", "10:00-", "9:00-10:00", "10:00-24:00"]) {
      expect(checkDay(ranges(text)), text).toBe("Fill in both times");
    }
  });
});

describe("weeklyHoursSchema", () => {
  it("reports each problem under its weekday", () => {
    const result = weeklyHoursSchema.safeParse([
      { weekday: "1", start: "10:00", end: "14:00" },
      { weekday: "1", start: "13:00", end: "19:00" },
      { weekday: "2", start: "10:00", end: "14:00" },
      { weekday: "0", start: "10:00", end: "" },
    ]);
    const problems = result.error?.issues.map(({ path, message }) => [
      path[0],
      message,
    ]);
    expect(problems).toEqual([
      [1, "These hours overlap"],
      [0, "Fill in both times"],
    ]);
  });

  it("rejects days that don't exist", () => {
    const row = { weekday: "7", start: "10:00", end: "14:00" };
    expect(weeklyHoursSchema.safeParse([row]).success).toBe(false);
  });
});

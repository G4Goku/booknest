import { describe, expect, it } from "vitest";

import { formatDuration, formatNotice } from "./duration";

describe("formatDuration", () => {
  it.each([
    [0, "0 min"],
    [30, "30 min"],
    [60, "1 hr"],
    [90, "1 hr 30 min"],
  ])("%i is %s", (minutes, text) => expect(formatDuration(minutes)).toBe(text));
});

describe("formatNotice", () => {
  it.each([
    [0, "None"],
    [30, "30 minutes"],
    [60, "1 hour"],
    [720, "12 hours"],
    [1440, "1 day"],
    [10_080, "7 days"],
  ])("%i is %s", (minutes, text) => expect(formatNotice(minutes)).toBe(text));
});

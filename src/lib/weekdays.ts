/** Monday first, as people read a week. Numbers match Date.getDay(): Sunday is 0. */
export const WEEKDAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 0, label: "Sunday" },
] as const;

export type Weekday = (typeof WEEKDAYS)[number]["value"];

export const MONDAY = 1;
/** The days "Copy to Tuesday-Friday" fills in. */
export const TUESDAY_TO_FRIDAY: readonly Weekday[] = [2, 3, 4, 5];

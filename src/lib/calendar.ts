import { addDays, getWeekday } from "@/lib/time";

export type CalendarView = "day" | "week";

/** The days a view shows. Weeks start on Monday. */
export function getCalendarDays(view: CalendarView, date: string) {
  if (view === "day") return [date];
  const daysSinceMonday = (getWeekday(date) + 6) % 7;
  const monday = addDays(date, -daysSinceMonday);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

type Timed = { start: number; end: number };

/**
 * Puts bookings that overlap next to each other. `lane` is the position from the
 * left, and `lanes` is how many share the width.
 */
export function placeSideBySide<Item extends Timed>(items: Item[]) {
  const sorted = items.toSorted((a, b) => a.start - b.start || a.end - b.end);
  const placed: (Item & { lane: number; lanes: number })[] = [];
  let group: typeof placed = [];
  let laneEnds: number[] = [];

  const closeGroup = () => {
    for (const item of group) item.lanes = laneEnds.length;
    group = [];
    laneEnds = [];
  };

  for (const item of sorted) {
    // Everything before this has ended, so it starts a new group with full width.
    if (laneEnds.every((end) => end <= item.start)) closeGroup();
    const free = laneEnds.findIndex((end) => end <= item.start);
    const lane = free === -1 ? laneEnds.length : free;
    laneEnds[lane] = item.end;
    const placedItem = { ...item, lane, lanes: 1 };
    group.push(placedItem);
    placed.push(placedItem);
  }
  closeGroup();
  return placed;
}

/** The hours to draw: 9 to 18, or more when a booking is outside that. */
export function getVisibleHours(items: Timed[]) {
  const first = Math.min(
    9,
    ...items.map(({ start }) => Math.floor(start / 60)),
  );
  const last = Math.max(18, ...items.map(({ end }) => Math.ceil(end / 60)));
  return { first, last };
}

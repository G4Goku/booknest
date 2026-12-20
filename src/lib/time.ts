// Every instant is stored in UTC. Always show it in the business's time zone, never
// in the server's or the browser's. Phase 6 adds the rest of the helpers.

/** An instant -> "27 Dec 2026" in the given time zone. */
export function formatDate(instant: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone,
  }).format(instant);
}

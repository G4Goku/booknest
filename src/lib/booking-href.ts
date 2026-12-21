type BookingChoices = {
  service: string;
  staff?: string;
  date?: string;
  time?: Date;
  taken?: Date;
};

function toQuery({ service, staff, date, time, taken }: BookingChoices) {
  return new URLSearchParams({
    service,
    ...(staff && { staff }),
    ...(date && { date }),
    ...(time && { time: time.toISOString() }),
    ...(taken && { taken: taken.toISOString() }),
  });
}

/** "/b/glow-salon/book?service=...&date=2026-12-24" */
export function bookingHref(slug: string, choices: BookingChoices) {
  return `/b/${slug}/book?${toQuery(choices)}`;
}

/** The page after it, where customers fill in their details. */
export function confirmHref(slug: string, choices: BookingChoices) {
  return `/b/${slug}/book/confirm?${toQuery(choices)}`;
}

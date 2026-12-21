type BookingChoices = { service: string; staff?: string; date?: string };

/** "/b/glow-salon/book?service=...&date=2026-12-24" */
export function bookingHref(slug: string, choices: BookingChoices) {
  const { service, staff, date } = choices;
  const params = new URLSearchParams({
    service,
    ...(staff && { staff }),
    ...(date && { date }),
  });
  return `/b/${slug}/book?${params}`;
}

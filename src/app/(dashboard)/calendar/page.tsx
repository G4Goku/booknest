import type { Metadata } from "next";

import {
  CalendarGrid,
  type CalendarColumn,
} from "@/components/calendar/calendar-grid";
import { CalendarNav } from "@/components/calendar/calendar-nav";
import { PageHeader } from "@/components/page-header";
import { getCalendarDays } from "@/lib/calendar";
import { isManager } from "@/lib/roles";
import { addDays, formatDay, toLocalDate } from "@/lib/time";
import { calendarParamsSchema } from "@/lib/validations/booking-filters";
import { listBookingsForDays } from "@/server/queries/bookings";
import { listMembers } from "@/server/queries/team";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Calendar" };

export default async function CalendarPage({
  searchParams,
}: PageProps<"/calendar">) {
  const viewer = await requireMembership();
  const { business, membership } = viewer;
  const { timezone } = business;

  const params = calendarParamsSchema.parse(await searchParams);
  const { view } = params;
  const today = toLocalDate(new Date(), timezone);
  const date = params.date ?? today;
  const days = getCalendarDays(view, date);

  const team = isManager(membership.role)
    ? await listMembers(business.id)
    : [membership];
  const selected = team.find(({ id }) => id === params.staff);
  const bookings = await listBookingsForDays(viewer, {
    from: days[0],
    to: days[days.length - 1],
    staffId: selected?.id,
  });

  // A day has a column per person. People who left the team keep theirs on days when
  // they have bookings.
  const people = new Map(
    (selected ? [selected] : team).map((m) => [m.id, m.displayName]),
  );
  for (const { staffId, staffName } of bookings) people.set(staffId, staffName);

  const columns: CalendarColumn[] =
    view === "day"
      ? [...people].map(([id, title]) => ({
          id,
          title,
          bookings: bookings.filter(({ staffId }) => staffId === id),
        }))
      : days.map((day) => ({
          id: day,
          title: `${formatDay(day, "weekday")} ${Number(day.slice(-2))}`,
          isToday: day === today,
          bookings: bookings.filter(
            ({ startsAt }) => toLocalDate(startsAt, timezone) === day,
          ),
        }));

  const step = view === "day" ? 1 : 7;
  const hrefFor = (change: {
    view?: string;
    date?: string;
    staff?: string;
  }) => {
    const next = { view, date, staff: selected?.id ?? "", ...change };
    if (!next.staff) return `/calendar?view=${next.view}&date=${next.date}`;
    return `/calendar?${new URLSearchParams(next)}`;
  };

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Calendar"
        description={
          view === "day"
            ? `${formatDay(date, "long")} ${date.slice(0, 4)}`
            : `${formatDay(days[0], "long")} to ${formatDay(days[6], "long")} ${days[6].slice(0, 4)}`
        }
      />
      <CalendarNav
        view={view}
        previous={addDays(date, -step)}
        next={addDays(date, step)}
        today={today}
        staff={team.map(({ id, displayName }) => ({ id, name: displayName }))}
        selectedStaff={selected?.id}
        hrefFor={hrefFor}
      />
      <CalendarGrid columns={columns} timeZone={timezone} />
    </div>
  );
}

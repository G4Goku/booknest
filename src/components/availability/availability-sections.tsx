import { TimeOffForm } from "@/components/availability/time-off-form";
import { TimeOffList } from "@/components/availability/time-off-list";
import { WeeklyHoursForm } from "@/components/availability/weekly-hours-form";
import { addTimeOff, updateWeeklyHours } from "@/server/actions/availability";
import type {
  listUpcomingTimeOff,
  listWeeklyHours,
} from "@/server/queries/availability";

type AvailabilitySectionsProps = {
  memberId: string;
  hours: Awaited<ReturnType<typeof listWeeklyHours>>;
  timeOff: Awaited<ReturnType<typeof listUpcomingTimeOff>>;
  timeZone: string;
};

/** One member's weekly hours and time off, for /team/[memberId] and /availability. */
export function AvailabilitySections({
  memberId,
  hours,
  timeOff,
  timeZone,
}: AvailabilitySectionsProps) {
  return (
    <>
      <section className="grid gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Weekly hours</h2>
          <p className="text-muted-foreground">
            When customers can book, in {timeZone.replaceAll("_", " ")} time.
          </p>
        </div>
        {/* The browser can change a bound id, so the actions check it again. */}
        <WeeklyHoursForm
          action={updateWeeklyHours.bind(null, memberId)}
          hours={hours}
        />
      </section>

      <section className="grid gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Time off</h2>
          <p className="text-muted-foreground">
            Customers can&apos;t book these times. Bookings already made stay.
          </p>
        </div>
        <TimeOffList timeOff={timeOff} timeZone={timeZone} />
        <TimeOffForm action={addTimeOff.bind(null, memberId)} />
      </section>
    </>
  );
}

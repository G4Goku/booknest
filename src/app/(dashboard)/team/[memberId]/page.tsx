import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TimeOffForm } from "@/components/availability/time-off-form";
import { TimeOffList } from "@/components/availability/time-off-list";
import { WeeklyHoursForm } from "@/components/availability/weekly-hours-form";
import { PageHeader } from "@/components/page-header";
import { MemberForm } from "@/components/team/member-form";
import { MANAGER_ROLES } from "@/lib/roles";
import { addTimeOff, updateWeeklyHours } from "@/server/actions/availability";
import { updateMember } from "@/server/actions/team";
import { parseId } from "@/server/parse-id";
import {
  listUpcomingTimeOff,
  listWeeklyHours,
} from "@/server/queries/availability";
import { getMember, listServicesForMember } from "@/server/queries/team";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Edit team member" };

export default async function MemberPage({
  params,
}: PageProps<"/team/[memberId]">) {
  const { business } = await requireMembership({ roles: MANAGER_ROLES });

  const memberId = parseId((await params).memberId);
  const [member, services, hours, timeOff] = await Promise.all([
    getMember(business.id, memberId),
    listServicesForMember(business.id, memberId),
    listWeeklyHours(business.id, memberId),
    listUpcomingTimeOff(business.id, memberId),
  ]);
  if (!member) notFound();

  return (
    <div className="grid gap-10">
      <div className="grid gap-6">
        <PageHeader title={member.displayName} />
        <MemberForm
          action={updateMember.bind(null, member.id)}
          member={member}
          services={services}
        />
      </div>

      <section className="grid gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Weekly hours</h2>
          <p className="text-muted-foreground">
            When customers can book them, in{" "}
            {business.timezone.replaceAll("_", " ")} time.
          </p>
        </div>
        <WeeklyHoursForm
          action={updateWeeklyHours.bind(null, member.id)}
          hours={hours}
        />
      </section>

      <section className="grid gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Time off</h2>
          <p className="text-muted-foreground">
            Customers can&apos;t book them then. Bookings already made stay.
          </p>
        </div>
        <TimeOffList timeOff={timeOff} timeZone={business.timezone} />
        <TimeOffForm action={addTimeOff.bind(null, member.id)} />
      </section>
    </div>
  );
}

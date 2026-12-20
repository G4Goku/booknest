import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AvailabilitySections } from "@/components/availability/availability-sections";
import { PageHeader } from "@/components/page-header";
import { MemberForm } from "@/components/team/member-form";
import { MANAGER_ROLES } from "@/lib/roles";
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

      <AvailabilitySections
        memberId={member.id}
        hours={hours}
        timeOff={timeOff}
        timeZone={business.timezone}
      />
    </div>
  );
}

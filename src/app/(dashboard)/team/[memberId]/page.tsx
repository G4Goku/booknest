import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { MemberForm } from "@/components/team/member-form";
import { MANAGER_ROLES } from "@/lib/roles";
import { updateMember } from "@/server/actions/team";
import { parseId } from "@/server/parse-id";
import { getMember, listServicesForMember } from "@/server/queries/team";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Edit team member" };

// Working hours and time off join this page in Phase 6.
export default async function MemberPage({
  params,
}: PageProps<"/team/[memberId]">) {
  const { business } = await requireMembership({ roles: MANAGER_ROLES });

  const memberId = parseId((await params).memberId);
  const [member, services] = await Promise.all([
    getMember(business.id, memberId),
    listServicesForMember(business.id, memberId),
  ]);
  if (!member) notFound();

  return (
    <div className="grid gap-6">
      <PageHeader title={member.displayName} />
      <MemberForm
        action={updateMember.bind(null, member.id)}
        member={member}
        services={services}
      />
    </div>
  );
}

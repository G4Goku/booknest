import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { InvitationsTable } from "@/components/team/invitations-table";
import { InviteDialog } from "@/components/team/invite-dialog";
import { MembersTable } from "@/components/team/members-table";
import { MANAGER_ROLES } from "@/lib/roles";
import { listMembers, listPendingInvitations } from "@/server/queries/team";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const { business, membership } = await requireMembership({
    roles: MANAGER_ROLES,
  });
  // Neither needs the other's result, so run both at once.
  const [members, invitations] = await Promise.all([
    listMembers(business.id),
    listPendingInvitations(business.id),
  ]);

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title="Team"
          description="People who work in your business."
        />
        <InviteDialog />
      </div>
      <MembersTable members={members} currentMemberId={membership.id} />
      {invitations.length > 0 && (
        <section className="grid gap-3">
          <h2 className="font-medium">Waiting to join</h2>
          <InvitationsTable
            invitations={invitations}
            timeZone={business.timezone}
          />
        </section>
      )}
    </div>
  );
}

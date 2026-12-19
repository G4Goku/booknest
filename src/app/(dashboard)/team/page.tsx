import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { MANAGER_ROLES } from "@/lib/roles";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Team" };

// Placeholder: built in Phase 5.
export default async function TeamPage() {
  await requireMembership({ roles: MANAGER_ROLES });

  return (
    <PageHeader
      title="Team"
      description="Your team members and invitations will appear here."
    />
  );
}

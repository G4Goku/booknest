import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Dashboard" };

// Placeholder: today's bookings and quick counts arrive in Phase 10.
export default async function DashboardPage() {
  const { membership } = await requireMembership();

  return (
    <PageHeader
      title="Dashboard"
      description={`Signed in as ${membership.displayName} (${membership.role})`}
    />
  );
}

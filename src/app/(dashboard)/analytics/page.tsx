import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { MANAGER_ROLES } from "@/lib/roles";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Analytics" };

// Placeholder: built in Phase 11.
export default async function AnalyticsPage() {
  await requireMembership({ roles: MANAGER_ROLES });

  return (
    <PageHeader
      title="Analytics"
      description="Bookings, revenue and busy hours will appear here."
    />
  );
}

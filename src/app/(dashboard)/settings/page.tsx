import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { MANAGER_ROLES } from "@/lib/roles";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Settings" };

// Placeholder: business profile and booking rules (PROJECT_SPEC.md, section 3).
export default async function SettingsPage() {
  await requireMembership({ roles: MANAGER_ROLES });

  return (
    <PageHeader
      title="Settings"
      description="Your business details and booking rules will appear here."
    />
  );
}

import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { BusinessProfileForm } from "@/components/settings/business-profile-form";
import { env } from "@/env";
import { MANAGER_ROLES } from "@/lib/roles";
import { TIMEZONES } from "@/lib/timezones";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Settings" };

// Booking rules (notice, window, slot interval) and deleting the business also
// belong here (PROJECT_SPEC.md, section 3). They aren't built yet.
export default async function SettingsPage() {
  const { business } = await requireMembership({ roles: MANAGER_ROLES });

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Settings"
        description="Your business details. Customers see them on your booking page."
      />
      <BusinessProfileForm
        profile={{
          name: business.name,
          slug: business.slug,
          description: business.description ?? "",
          phone: business.phone ?? "",
          address: business.address ?? "",
          timezone: business.timezone,
        }}
        linkPrefix={`${new URL(env.NEXT_PUBLIC_APP_URL).host}/b/`}
        timezones={TIMEZONES}
      />
    </div>
  );
}

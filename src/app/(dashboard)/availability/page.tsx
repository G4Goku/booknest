import type { Metadata } from "next";

import { AvailabilitySections } from "@/components/availability/availability-sections";
import { PageHeader } from "@/components/page-header";
import {
  listUpcomingTimeOff,
  listWeeklyHours,
} from "@/server/queries/availability";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "My availability" };

export default async function AvailabilityPage() {
  // The member comes from the session, not the address, so there is no id to change.
  const { business, membership } = await requireMembership();

  const [hours, timeOff] = await Promise.all([
    listWeeklyHours(business.id, membership.id),
    listUpcomingTimeOff(business.id, membership.id),
  ]);

  return (
    <div className="grid gap-10">
      <PageHeader title="My availability" />
      <AvailabilitySections
        memberId={membership.id}
        hours={hours}
        timeOff={timeOff}
        timeZone={business.timezone}
      />
    </div>
  );
}

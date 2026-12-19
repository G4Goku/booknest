import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Bookings" };

// Placeholder: built in Phase 10.
export default async function BookingsPage() {
  await requireMembership();

  return (
    <PageHeader
      title="Bookings"
      description="Your bookings will appear here."
    />
  );
}

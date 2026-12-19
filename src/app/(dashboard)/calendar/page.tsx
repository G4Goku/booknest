import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Calendar" };

// Placeholder: built in Phase 10.
export default async function CalendarPage() {
  await requireMembership();

  return (
    <PageHeader
      title="Calendar"
      description="Your day and week view will appear here."
    />
  );
}

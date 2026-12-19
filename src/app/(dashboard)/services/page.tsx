import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Services" };

// Placeholder: built in Phase 4.
export default async function ServicesPage() {
  await requireMembership();

  return (
    <PageHeader
      title="Services"
      description="The services customers can book will appear here."
    />
  );
}

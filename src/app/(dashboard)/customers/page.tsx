import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Customers" };

// Placeholder: built in Phase 11.
export default async function CustomersPage() {
  await requireMembership();

  return (
    <PageHeader
      title="Customers"
      description="People who book with you will appear here."
    />
  );
}

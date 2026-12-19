import type { Metadata } from "next";

import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Dashboard · BookNest" };

// Placeholder: the dashboard shell is built in Phase 3.
export default async function DashboardPage() {
  const { membership, business } = await requireMembership();

  return (
    <main className="flex flex-1 flex-col gap-2 p-6">
      <h1 className="text-2xl font-semibold tracking-tight">{business.name}</h1>
      <p className="text-muted-foreground">
        Signed in as {membership.displayName} ({membership.role})
      </p>
    </main>
  );
}

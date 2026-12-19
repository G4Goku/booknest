import type { Metadata } from "next";

import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Dashboard · BookNest" };

// Placeholder: today's bookings and quick counts arrive in Phase 10.
export default async function DashboardPage() {
  const { membership } = await requireMembership();

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <p className="mt-1 text-muted-foreground">
        Signed in as {membership.displayName} ({membership.role})
      </p>
    </>
  );
}

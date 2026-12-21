import type { Metadata } from "next";

import { ManualBookingForm } from "@/components/bookings/manual-booking-form";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { isManager } from "@/lib/roles";
import { toLocalDate } from "@/lib/time";
import { listPublicServices } from "@/server/queries/public";
import { listMembers } from "@/server/queries/team";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Add booking" };

export default async function NewBookingPage() {
  const { business, membership } = await requireMembership();
  const [services, members] = await Promise.all([
    listPublicServices(business.id),
    isManager(membership.role) ? listMembers(business.id) : [membership],
  ]);

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Add booking"
        description="For walk-ins and phone calls. You can book outside working hours."
      />
      {services.length > 0 ? (
        <ManualBookingForm
          services={services.map(({ id, name }) => ({ id, name }))}
          staff={members.map(({ id, displayName }) => ({
            id,
            name: displayName,
          }))}
          defaults={{
            date: toLocalDate(new Date(), business.timezone),
            staff: membership.id,
          }}
        />
      ) : (
        <EmptyState title="No active services">
          Add a service first, then you can book it.
        </EmptyState>
      )}
    </div>
  );
}

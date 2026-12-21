import type { Metadata } from "next";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/page-header";
import { BookingRulesForm } from "@/components/settings/booking-rules-form";
import { BusinessProfileForm } from "@/components/settings/business-profile-form";
import { DeleteBusiness } from "@/components/settings/delete-business";
import { env } from "@/env";
import { MANAGER_ROLES } from "@/lib/roles";
import { TIMEZONES } from "@/lib/timezones";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { business, membership } = await requireMembership({
    roles: MANAGER_ROLES,
  });

  return (
    <div className="grid gap-10">
      <PageHeader
        title="Settings"
        description="Your business details and booking rules."
      />
      <Section
        title="Business details"
        description="Customers see these on your booking page."
      >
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
      </Section>
      <Section
        title="Booking rules"
        description="For customers who book online. Your team can always add a booking."
      >
        <BookingRulesForm
          rules={{
            minNoticeMinutes: String(business.minNoticeMinutes),
            cancelCutoffMinutes: String(business.cancelCutoffMinutes),
            slotIntervalMinutes: String(business.slotIntervalMinutes),
            bookingWindowDays: String(business.bookingWindowDays),
          }}
        />
      </Section>
      {/* Hiding this isn't the protection. The action checks the role again. */}
      {membership.role === "owner" && (
        <Section
          title="Delete business"
          description="Removes the business for you and your team, for good."
        >
          <DeleteBusiness name={business.name} />
        </Section>
      )}
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

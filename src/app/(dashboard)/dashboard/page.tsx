import type { Metadata } from "next";
import Link from "next/link";

import { BookingsTable } from "@/components/bookings/bookings-table";
import { BookingLink } from "@/components/dashboard/booking-link";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { env } from "@/env";
import { formatDay, formatMoment, toLocalDate } from "@/lib/time";
import { getOverview } from "@/server/queries/bookings";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const viewer = await requireMembership();
  const { business } = viewer;
  const { todaysBookings, next, upcoming, toReview } =
    await getOverview(viewer);

  const counts = [
    { label: "Today", value: todaysBookings.length },
    { label: "Still to come in the next 7 days", value: upcoming },
    { label: "Finished, but not marked", value: toReview },
  ];

  return (
    <div className="grid gap-8">
      <PageHeader
        title="Dashboard"
        description={formatDay(
          toLocalDate(new Date(), business.timezone),
          "long",
        )}
      />

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold tracking-tight">Next booking</h2>
        {next ? (
          <p>
            <Link
              href={`/bookings/${next.id}`}
              className="font-medium underline underline-offset-4"
            >
              {next.customerName}
            </Link>
            , {next.serviceName} with {next.staffName},{" "}
            {formatMoment(next.startsAt, business.timezone)}
          </p>
        ) : (
          <p className="text-muted-foreground">Nothing is booked yet.</p>
        )}
      </section>

      <dl className="flex flex-wrap gap-x-10 gap-y-4 border-y py-4">
        {counts.map(({ label, value }) => (
          <div key={label} className="flex items-baseline gap-2">
            <dt className="order-last text-muted-foreground">{label}</dt>
            <dd className="text-xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="grid gap-4">
        <h2 className="text-lg font-semibold tracking-tight">
          Today&apos;s bookings
        </h2>
        {todaysBookings.length > 0 ? (
          <BookingsTable
            bookings={todaysBookings}
            timeZone={business.timezone}
          />
        ) : (
          <EmptyState title="Nothing today" />
        )}
      </section>

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold tracking-tight">
          Your booking page
        </h2>
        <p className="text-muted-foreground">
          Share this link. Customers can book without an account.
        </p>
        <BookingLink
          url={new URL(`/b/${business.slug}`, env.NEXT_PUBLIC_APP_URL).href}
        />
      </section>
    </div>
  );
}

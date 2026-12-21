import type { Metadata } from "next";
import Link from "next/link";

import { BookingFilters } from "@/components/bookings/booking-filters";
import { BookingsTable } from "@/components/bookings/bookings-table";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { buttonVariants } from "@/components/ui/button";
import { isManager } from "@/lib/roles";
import { bookingFiltersSchema } from "@/lib/validations/booking-filters";
import { listBookings, PAGE_SIZE } from "@/server/queries/bookings";
import { listServices } from "@/server/queries/services";
import { listMembers } from "@/server/queries/team";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Bookings" };

export default async function BookingsPage({
  searchParams,
}: PageProps<"/bookings">) {
  const viewer = await requireMembership();
  const { business, membership } = viewer;
  const filters = bookingFiltersSchema.parse(await searchParams);

  const [{ rows, total }, services, members] = await Promise.all([
    listBookings(viewer, filters),
    listServices(business.id),
    isManager(membership.role) ? listMembers(business.id) : undefined,
  ]);

  const hrefFor = (page: number) => {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries({ ...filters, page })) {
      if (value) params.set(name, String(value));
    }
    return `/bookings?${params}`;
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title="Bookings"
          description={total === 1 ? "1 booking" : `${total} bookings`}
        />
        <Link href="/bookings/new" className={buttonVariants({ size: "lg" })}>
          Add booking
        </Link>
      </div>
      <BookingFilters
        filters={filters}
        services={services}
        staff={members?.map(({ id, displayName }) => ({
          id,
          name: displayName,
        }))}
      />
      {rows.length > 0 ? (
        <BookingsTable bookings={rows} timeZone={business.timezone} />
      ) : (
        <EmptyState title="No bookings here">
          Try other filters, or share your booking page.
        </EmptyState>
      )}
      <Pagination
        page={filters.page}
        pageCount={Math.ceil(total / PAGE_SIZE)}
        hrefFor={hrefFor}
      />
    </div>
  );
}

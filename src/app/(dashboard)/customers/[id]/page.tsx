import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { BookingsTable } from "@/components/bookings/bookings-table";
import { NotesForm } from "@/components/customers/notes-form";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { formatPaise } from "@/lib/money";
import { formatDate } from "@/lib/time";
import { bookingFiltersSchema } from "@/lib/validations/booking-filters";
import { parseId } from "@/server/parse-id";
import { listBookings, PAGE_SIZE } from "@/server/queries/bookings";
import { getCustomer } from "@/server/queries/customers";
import { requireMembership } from "@/server/session";

type Props = PageProps<"/customers/[id]">;

const loadCustomer = cache(async (id: string) => {
  const viewer = await requireMembership();
  const customer = await getCustomer(viewer, parseId(id));
  if (!customer) notFound();
  return { viewer, customer };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { customer } = await loadCustomer((await params).id);
  return { title: customer.name };
}

export default async function CustomerPage({ params, searchParams }: Props) {
  const { viewer, customer } = await loadCustomer((await params).id);
  const { page } = bookingFiltersSchema.parse(await searchParams);
  const { rows, total } = await listBookings(viewer, {
    ...bookingFiltersSchema.parse({ page }),
    customerId: customer.id,
  });
  const { timezone } = viewer.business;

  const facts = [
    { label: "Visits", value: customer.visits },
    {
      label: "Last visit",
      value: customer.lastVisit
        ? formatDate(customer.lastVisit, timezone)
        : "Not yet",
    },
    { label: "Total spent", value: formatPaise(customer.spentPaise) },
  ];

  return (
    <div className="grid gap-8">
      <div>
        <PageHeader title={customer.name} />
        <p className="mt-1 wrap-anywhere">
          <a
            href={`mailto:${customer.email}`}
            className="underline underline-offset-4"
          >
            {customer.email}
          </a>
          {customer.phone && `, ${customer.phone}`}
        </p>
      </div>

      <dl className="flex flex-wrap gap-x-10 gap-y-4">
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-lg font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="max-w-xl">
        <NotesForm customerId={customer.id} notes={customer.notes ?? ""} />
      </section>

      <section className="grid gap-4">
        <h2 className="text-lg font-semibold tracking-tight">Bookings</h2>
        <BookingsTable bookings={rows} timeZone={timezone} forOneCustomer />
        <Pagination
          page={page}
          pageCount={Math.ceil(total / PAGE_SIZE)}
          hrefFor={(number) => `/customers/${customer.id}?page=${number}`}
        />
      </section>
    </div>
  );
}

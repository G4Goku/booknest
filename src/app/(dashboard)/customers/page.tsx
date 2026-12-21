import type { Metadata } from "next";
import Form from "next/form";

import { CustomersTable } from "@/components/customers/customers-table";
import { EmptyState } from "@/components/empty-state";
import { FormField } from "@/components/form-field";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Button } from "@/components/ui/button";
import { customerFiltersSchema } from "@/lib/validations/customer";
import { PAGE_SIZE } from "@/server/queries/bookings";
import { listCustomers } from "@/server/queries/customers";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({
  searchParams,
}: PageProps<"/customers">) {
  const viewer = await requireMembership();
  const { q, page } = customerFiltersSchema.parse(await searchParams);
  const { rows, total } = await listCustomers(viewer, { q, page });

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Customers"
        description={total === 1 ? "1 person" : `${total} people`}
      />
      <Form
        action="/customers"
        key={q}
        role="search"
        className="flex max-w-md items-end gap-3 *:first:flex-1"
      >
        <FormField
          name="q"
          label="Find a customer"
          type="search"
          placeholder="Name, email or phone"
          defaultValue={q}
        />
        <Button type="submit" variant="outline" size="lg">
          Search
        </Button>
      </Form>
      {rows.length > 0 ? (
        <CustomersTable customers={rows} timeZone={viewer.business.timezone} />
      ) : q ? (
        <EmptyState title="Nobody matches">
          Try part of a name, email or phone number.
        </EmptyState>
      ) : (
        <EmptyState title="No customers yet">
          People appear here after their first booking.
        </EmptyState>
      )}
      <Pagination
        page={page}
        pageCount={Math.ceil(total / PAGE_SIZE)}
        hrefFor={(number) =>
          `/customers?${new URLSearchParams({ q, page: String(number) })}`
        }
      />
    </div>
  );
}

import { cn } from "cn";
import Form from "next/form";
import Link from "next/link";

import { FieldShell, FormField } from "@/components/form-field";
import { NativeSelect } from "@/components/native-select";
import { Button, buttonVariants } from "@/components/ui/button";
import { BOOKING_STATUSES, STATUS_LABELS } from "@/lib/booking-rules";
import type { BookingFilters as Filters } from "@/lib/validations/booking-filters";

type Option = { id: string; name: string };

type BookingFiltersProps = {
  filters: Filters;
  /** Left out for staff, who only see their own bookings. */
  staff?: Option[];
  services: Option[];
};

// <Form> puts the fields in the address, like a plain HTML search form, but without
// loading the whole page again. No JavaScript of ours is needed.
export function BookingFilters({
  filters,
  staff,
  services,
}: BookingFiltersProps) {
  const selects: {
    name: "staff" | "service" | "status";
    label: string;
    all: string;
    options: readonly Option[];
  }[] = [
    ...(staff
      ? [
          {
            name: "staff" as const,
            label: "With",
            all: "Everyone",
            options: staff,
          },
        ]
      : []),
    { name: "service", label: "Service", all: "All", options: services },
    {
      name: "status",
      label: "Status",
      all: "All",
      options: BOOKING_STATUSES.map((id) => ({ id, name: STATUS_LABELS[id] })),
    },
  ];

  return (
    <Form
      action="/bookings"
      // Start again when the address changes, so Back also resets what's typed.
      key={JSON.stringify(filters)}
      className="grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <FormField
        name="q"
        label="Customer"
        type="search"
        placeholder="Name, email or phone"
        defaultValue={filters.q}
      />
      <FormField
        name="from"
        label="From"
        type="date"
        defaultValue={filters.from}
      />
      <FormField name="to" label="To" type="date" defaultValue={filters.to} />
      {selects.map(({ name, label, all, options }) => (
        <FieldShell key={name} name={name} label={label}>
          {(control) => (
            <NativeSelect {...control} defaultValue={filters[name] ?? ""}>
              <option value="">{all}</option>
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </NativeSelect>
          )}
        </FieldShell>
      ))}
      <FieldShell name="sort" label="Order">
        {(control) => (
          <NativeSelect {...control} defaultValue={filters.sort}>
            <option value="latest">Latest first</option>
            <option value="soonest">Earliest first</option>
          </NativeSelect>
        )}
      </FieldShell>
      <div className="flex gap-2">
        <Button type="submit" size="lg">
          Apply
        </Button>
        <Link
          href="/bookings"
          // cn drops the base border-transparent, which would hide the border.
          className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
        >
          Clear
        </Link>
      </div>
    </Form>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { BookingDetails } from "@/components/booking/booking-details";
import { CustomerForm } from "@/components/booking/customer-form";
import { bookingHref } from "@/lib/booking-href";
import { toLocalDate } from "@/lib/time";
import { bookingParamsSchema } from "@/lib/validations/booking";
import { createPublicBooking } from "@/server/actions/public-bookings";
import { listBookableStaff } from "@/server/queries/bookable-staff";
import { getPublicBusiness, getPublicService } from "@/server/queries/public";
import { getAvailableSlotsForDate } from "@/server/queries/slots";

export const metadata: Metadata = {
  title: "Your details",
  robots: { index: false },
};

export default async function ConfirmPage({
  params,
  searchParams,
}: PageProps<"/b/[slug]/book/confirm">) {
  const business = await getPublicBusiness((await params).slug);
  if (!business) notFound();

  const chosen = bookingParamsSchema.parse(await searchParams);
  const service =
    chosen.service && (await getPublicService(business.id, chosen.service));
  if (!service || !chosen.time) redirect(`/b/${business.slug}`);

  const startsAt = chosen.time;
  const date = toLocalDate(startsAt, business.timezone);
  const [staff, slots] = await Promise.all([
    listBookableStaff(business.id, service.id),
    getAvailableSlotsForDate(business.id, service.id, chosen.staff, date),
  ]);
  const choices = { service: service.id, staff: chosen.staff, date };

  // An old link, or somebody was quicker. The action checks again when it saves.
  if (!slots.some((slot) => slot.startsAt.getTime() === startsAt.getTime())) {
    redirect(bookingHref(business.slug, { ...choices, taken: startsAt }));
  }

  return (
    <div className="grid gap-8">
      <header>
        <p className="wrap-anywhere text-muted-foreground">{business.name}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Your details
        </h1>
      </header>
      <div className="grid gap-3">
        <BookingDetails
          serviceName={service.name}
          staffName={
            staff.find(({ id }) => id === chosen.staff)?.displayName ??
            "Anyone who is free"
          }
          startsAt={startsAt}
          timeZone={business.timezone}
          durationMinutes={service.durationMinutes}
          pricePaise={service.pricePaise}
        />
        <Link
          href={bookingHref(business.slug, choices)}
          className="w-fit underline underline-offset-4"
        >
          Choose another time
        </Link>
      </div>
      <CustomerForm
        action={createPublicBooking.bind(null, {
          slug: business.slug,
          serviceId: service.id,
          staffId: chosen.staff,
          startsAt: startsAt.toISOString(),
        })}
      />
    </div>
  );
}

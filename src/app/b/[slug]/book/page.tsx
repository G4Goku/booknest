import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { DatePicker } from "@/components/booking/date-picker";
import { SlotList, SlotListSkeleton } from "@/components/booking/slot-list";
import { StaffPicker } from "@/components/booking/staff-picker";
import { bookingHref } from "@/lib/booking-href";
import { getBookingWeek } from "@/lib/booking-week";
import { formatDuration } from "@/lib/duration";
import { formatPaise } from "@/lib/money";
import { formatDay, toLocalDate } from "@/lib/time";
import { ANY_STAFF, bookingParamsSchema } from "@/lib/validations/booking";
import { listBookableStaff } from "@/server/queries/bookable-staff";
import { getPublicBusiness, getPublicService } from "@/server/queries/public";

export async function generateMetadata({
  params,
}: PageProps<"/b/[slug]/book">): Promise<Metadata> {
  const business = await getPublicBusiness((await params).slug);
  if (!business) notFound();
  return {
    title: { absolute: `Book with ${business.name}` },
    // Every person and day has its own address. Search engines need only /b/[slug].
    robots: { index: false },
  };
}

export default async function BookPage({
  params,
  searchParams,
}: PageProps<"/b/[slug]/book">) {
  const business = await getPublicBusiness((await params).slug);
  if (!business) notFound();

  // All choices live in the address, so Back, reload and sharing the link just work.
  const chosen = bookingParamsSchema.parse(await searchParams);
  const service =
    chosen.service && (await getPublicService(business.id, chosen.service));
  if (!service) redirect(`/b/${business.slug}`);

  const staff = await listBookableStaff(business.id, service.id);
  const staffId = staff.some(({ id }) => id === chosen.staff)
    ? chosen.staff
    : ANY_STAFF;

  const today = toLocalDate(new Date(), business.timezone);
  const week = getBookingWeek(today, business.bookingWindowDays, chosen.date);

  const hrefWith = (change: { staff?: string; date?: string }) =>
    bookingHref(business.slug, {
      service: service.id,
      staff: staffId,
      date: week.date,
      ...change,
    });

  return (
    <div className="grid gap-8">
      <header>
        <p className="wrap-anywhere text-muted-foreground">{business.name}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight wrap-anywhere">
          {service.name}
        </h1>
        <p className="mt-2">
          {formatDuration(service.durationMinutes)},{" "}
          {formatPaise(service.pricePaise)}.{" "}
          <Link
            href={`/b/${business.slug}`}
            className="underline underline-offset-4"
          >
            Change service
          </Link>
        </p>
      </header>

      {staff.length === 0 ? (
        <p className="text-muted-foreground">
          Nobody is taking online bookings for this service yet.
        </p>
      ) : (
        <>
          <StaffPicker
            staff={staff}
            selected={staffId}
            hrefFor={(id) => hrefWith({ staff: id })}
          />
          <DatePicker week={week} hrefFor={(date) => hrefWith({ date })} />
          <section className="grid gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                Free times on {formatDay(week.date, "long")}
              </h2>
              <p className="text-sm text-muted-foreground">
                In {business.timezone.replaceAll("_", " ")} time
              </p>
            </div>
            {/* A new key makes React show the skeleton again for each new choice.
                Without it, the old day's times would stay until the new ones load. */}
            <Suspense
              key={`${staffId} ${week.date}`}
              fallback={<SlotListSkeleton />}
            >
              <SlotList
                businessId={business.id}
                serviceId={service.id}
                staffId={staffId}
                date={week.date}
                timeZone={business.timezone}
                nextDayHref={week.nextDay && hrefWith({ date: week.nextDay })}
              />
            </Suspense>
          </section>
        </>
      )}
    </div>
  );
}

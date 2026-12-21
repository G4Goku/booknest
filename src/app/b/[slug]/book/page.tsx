import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { DatePicker } from "@/components/booking/date-picker";
import { TakenNotice } from "@/components/booking/notice";
import { SlotSection } from "@/components/booking/slot-section";
import { StaffPicker } from "@/components/booking/staff-picker";
import { bookingHref, confirmHref } from "@/lib/booking-href";
import { getBookingWeek } from "@/lib/booking-week";
import { formatDuration } from "@/lib/duration";
import { formatPaise } from "@/lib/money";
import { formatTime, toLocalDate } from "@/lib/time";
import { ANY_STAFF, bookingParamsSchema } from "@/lib/validations/booking";
import { listBookableStaff } from "@/server/queries/bookable-staff";
import { getPublicBusiness, getPublicService } from "@/server/queries/public";
import { getAvailableSlotsForDate } from "@/server/queries/slots";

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

      {chosen.taken && (
        <TakenNotice time={formatTime(chosen.taken, business.timezone)} />
      )}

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
          <SlotSection
            date={week.date}
            choiceKey={`${staffId} ${week.date}`}
            slots={getAvailableSlotsForDate(
              business.id,
              service.id,
              staffId,
              week.date,
            )}
            timeZone={business.timezone}
            hrefFor={(time) =>
              confirmHref(business.slug, {
                service: service.id,
                staff: staffId,
                time,
              })
            }
            nextDayHref={week.nextDay && hrefWith({ date: week.nextDay })}
          />
        </>
      )}
    </div>
  );
}

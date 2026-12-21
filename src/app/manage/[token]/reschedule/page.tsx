import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { DatePicker } from "@/components/booking/date-picker";
import { MoveForm } from "@/components/booking/move-form";
import { TakenNotice } from "@/components/booking/notice";
import { SlotSection } from "@/components/booking/slot-section";
import { getBookingWeek } from "@/lib/booking-week";
import { canCustomerChange } from "@/lib/booking-rules";
import { formatMoment, formatTime, toLocalDate } from "@/lib/time";
import { bookingParamsSchema } from "@/lib/validations/booking";
import { reschedulePublicBooking } from "@/server/actions/public-bookings";
import { getBookingByToken } from "@/server/queries/manage";
import { getSlotsToMoveTo } from "@/server/queries/slots";

export const metadata: Metadata = { title: "Change the time" };

export default async function ReschedulePage({
  params,
  searchParams,
}: PageProps<"/manage/[token]/reschedule">) {
  const { token } = await params;
  const booking = await getBookingByToken(token);
  if (!booking) notFound();

  const { business } = booking;
  const now = new Date();
  if (!canCustomerChange(booking, business.cancelCutoffMinutes, now)) {
    redirect(`/manage/${token}`);
  }

  const { date, time, taken } = bookingParamsSchema.parse(await searchParams);
  const hrefWith = (choices: Record<string, string>) =>
    `/manage/${token}/reschedule?${new URLSearchParams(choices)}`;
  const week = getBookingWeek(
    toLocalDate(now, business.timezone),
    business.bookingWindowDays,
    date ?? toLocalDate(time ?? booking.startsAt, business.timezone),
  );

  return (
    <div className="grid gap-8">
      <header>
        <p className="wrap-anywhere text-muted-foreground">
          {booking.serviceName} with {booking.staffName} at {business.name}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Change the time
        </h1>
        <p className="mt-2">
          It&apos;s now {formatMoment(booking.startsAt, business.timezone)}.{" "}
          <Link
            href={`/manage/${token}`}
            className="underline underline-offset-4"
          >
            Keep this time
          </Link>
        </p>
      </header>

      {time ? (
        <section className="grid gap-4">
          <h2 className="text-lg font-semibold tracking-tight">
            Move it to {formatMoment(time, business.timezone)}?
          </h2>
          <MoveForm
            action={reschedulePublicBooking.bind(
              null,
              token,
              time.toISOString(),
            )}
          />
          <Link
            href={hrefWith({ date: week.date })}
            className="w-fit underline underline-offset-4"
          >
            Choose another time
          </Link>
        </section>
      ) : (
        <>
          {taken && <TakenNotice time={formatTime(taken, business.timezone)} />}
          <DatePicker week={week} hrefFor={(day) => hrefWith({ date: day })} />
          <SlotSection
            date={week.date}
            choiceKey={week.date}
            slots={getSlotsToMoveTo(booking, week.date)}
            timeZone={business.timezone}
            hrefFor={(startsAt) => hrefWith({ time: startsAt.toISOString() })}
            nextDayHref={week.nextDay && hrefWith({ date: week.nextDay })}
          />
        </>
      )}
    </div>
  );
}

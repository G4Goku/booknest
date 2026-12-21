import { cn } from "cn";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BookingDetails } from "@/components/booking/booking-details";
import { CancelDialog } from "@/components/booking/cancel-dialog";
import { Notice } from "@/components/booking/notice";
import { ContactDetails } from "@/components/booking/contact-details";
import { buttonVariants } from "@/components/ui/button";
import {
  canCustomerChange,
  getChangeDeadline,
  type BookingStatus,
} from "@/lib/booking-rules";
import { formatMoment } from "@/lib/time";
import { cancelPublicBooking } from "@/server/actions/public-bookings";
import { getBookingByToken } from "@/server/queries/manage";

const HEADINGS: Record<BookingStatus, string> = {
  confirmed: "Your booking",
  cancelled: "This booking is cancelled",
  completed: "Thanks for coming",
  no_show: "You missed this booking",
};

export default async function ManagePage({
  params,
  searchParams,
}: PageProps<"/manage/[token]">) {
  const { token } = await params;
  const booking = await getBookingByToken(token);
  if (!booking) notFound();

  const { business } = booking;
  const { booked } = await searchParams;
  const canChange = canCustomerChange(
    booking,
    business.cancelCutoffMinutes,
    new Date(),
  );
  const deadline = getChangeDeadline(
    booking.startsAt,
    business.cancelCutoffMinutes,
  );

  return (
    <div className="grid gap-8">
      {booked && booking.status === "confirmed" && (
        <Notice>
          <strong>You&apos;re booked.</strong>{" "}
          {booked === "emailed"
            ? `We've sent the details to ${booking.customerEmail}.`
            : "We couldn't send the email, so save this page's address: you need it to change or cancel."}
        </Notice>
      )}
      <header>
        <p className="wrap-anywhere text-muted-foreground">{business.name}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          {HEADINGS[booking.status]}
        </h1>
        {booking.cancelReason && (
          <p className="mt-2 wrap-anywhere">Reason: {booking.cancelReason}</p>
        )}
      </header>

      <BookingDetails
        serviceName={booking.serviceName}
        staffName={booking.staffName}
        startsAt={booking.startsAt}
        timeZone={business.timezone}
        durationMinutes={
          (booking.endsAt.getTime() - booking.startsAt.getTime()) / 60_000
        }
        pricePaise={booking.pricePaise}
      />

      {canChange ? (
        <div className="grid gap-3">
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/manage/${token}/reschedule`}
              className={buttonVariants({ size: "lg" })}
            >
              Change the time
            </Link>
            <CancelDialog
              description={`${business.name} will offer this time to someone else.`}
              action={cancelPublicBooking.bind(null, token)}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            You can change or cancel until{" "}
            {formatMoment(deadline, business.timezone)}.
          </p>
        </div>
      ) : booking.status === "confirmed" ? (
        <p>
          It&apos;s too late to change this online. Please contact{" "}
          {business.name}.
        </p>
      ) : (
        <Link
          href={`/b/${business.slug}`}
          // cn drops the base border-transparent, which would hide the border.
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "w-fit",
          )}
        >
          Book again
        </Link>
      )}

      <ContactDetails address={business.address} phone={business.phone} />
    </div>
  );
}

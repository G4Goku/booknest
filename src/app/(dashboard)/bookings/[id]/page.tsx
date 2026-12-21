import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { BookingDetails } from "@/components/booking/booking-details";
import { CancelDialog } from "@/components/booking/cancel-dialog";
import { BookingStatus } from "@/components/bookings/booking-status";
import { BookingTimeline } from "@/components/bookings/booking-timeline";
import { PageHeader } from "@/components/page-header";
import { getNextStatuses } from "@/lib/booking-rules";
import { cancelBooking } from "@/server/actions/bookings";
import { parseId } from "@/server/parse-id";
import { getBooking } from "@/server/queries/bookings";
import { requireMembership } from "@/server/session";

type Props = PageProps<"/bookings/[id]">;

// The title and the page need the same booking. cache() loads it once.
const loadBooking = cache(async (id: string) => {
  const viewer = await requireMembership();
  const booking = await getBooking(viewer, parseId(id));
  // The same answer for "doesn't exist", "another business's" and "a colleague's".
  if (!booking) notFound();
  return { booking, timeZone: viewer.business.timezone };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { booking } = await loadBooking((await params).id);
  return { title: `${booking.customerName}, ${booking.serviceName}` };
}

export default async function BookingPage({ params }: Props) {
  const { booking, timeZone } = await loadBooking((await params).id);
  const next = getNextStatuses(booking, new Date());

  return (
    <div className="grid max-w-2xl gap-8">
      <div className="grid gap-4">
        <PageHeader
          title={booking.customerName}
          description={
            booking.source === "manual" ? "Added by your team" : "Booked online"
          }
        />
        <BookingStatus
          bookingId={booking.id}
          status={booking.status}
          next={next}
        />
      </div>

      <BookingDetails
        serviceName={booking.serviceName}
        staffName={booking.staffName}
        startsAt={booking.startsAt}
        timeZone={timeZone}
        durationMinutes={
          (booking.endsAt.getTime() - booking.startsAt.getTime()) / 60_000
        }
        pricePaise={booking.pricePaise}
      />

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold tracking-tight">Customer</h2>
        <p className="wrap-anywhere">
          <a
            href={`mailto:${booking.customerEmail}`}
            className="underline underline-offset-4"
          >
            {booking.customerEmail}
          </a>
          {booking.customerPhone && `, ${booking.customerPhone}`}
        </p>
        {booking.customerNotes && (
          <p className="wrap-anywhere whitespace-pre-line">
            {booking.customerNotes}
          </p>
        )}
        <Link
          href={`/customers/${booking.customerId}`}
          className="w-fit underline underline-offset-4"
        >
          See their other bookings
        </Link>
      </section>

      <section className="grid gap-4">
        <h2 className="text-lg font-semibold tracking-tight">History</h2>
        <BookingTimeline events={booking.events} timeZone={timeZone} />
      </section>

      {next.includes("cancelled") && (
        <div>
          <CancelDialog
            description="The time becomes free again, and the customer gets an email."
            reasonHint="The customer will see this."
            action={cancelBooking.bind(null, booking.id)}
          />
        </div>
      )}
    </div>
  );
}

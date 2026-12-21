import "server-only";

import { env } from "@/env";
import { formatPaise } from "@/lib/money";
import { formatMoment } from "@/lib/time";
import { sendEmail } from "@/server/email/send-email";
import {
  BookingEmail,
  type BookingEmailKind,
} from "@/server/email/templates/booking";
import { getBookingForEmail } from "@/server/queries/manage";

const SUBJECTS: Record<BookingEmailKind, string> = {
  confirmed: "Booked",
  rescheduled: "New time",
  cancelled: "Cancelled",
};

/** Emails the customer about their booking. Call it after the change is saved. */
export async function sendBookingEmail(
  bookingId: string,
  kind: BookingEmailKind,
) {
  const { business, ...booking } = await getBookingForEmail(bookingId);
  const when = formatMoment(booking.startsAt, business.timezone);
  const path =
    kind === "cancelled"
      ? `/b/${business.slug}`
      : `/manage/${booking.manageToken}`;

  return sendEmail({
    to: booking.customerEmail,
    subject: `${SUBJECTS[kind]}: ${booking.serviceName} at ${business.name}, ${when}`,
    body: BookingEmail({
      kind,
      when,
      timeZone: business.timezone.replaceAll("_", " "),
      customerName: booking.customerName,
      businessName: business.name,
      serviceName: booking.serviceName,
      staffName: booking.staffName,
      price: formatPaise(booking.pricePaise),
      address: business.address,
      phone: business.phone,
      cancelReason: booking.cancelReason,
      actionUrl: new URL(path, env.NEXT_PUBLIC_APP_URL).href,
    }),
  });
}

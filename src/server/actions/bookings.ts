"use server";

import "server-only";

import { and, eq, lte, sql } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { bookings } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { readFields } from "@/lib/form-data";
import { isManager } from "@/lib/roles";
import { toInstant } from "@/lib/time";
import { cancelReasonSchema } from "@/lib/validations/booking";
import {
  MANUAL_BOOKING_FIELDS,
  manualBookingSchema,
  type ManualBookingField,
} from "@/lib/validations/manual-booking";
import { visibleBookings } from "@/server/booking-scope";
import { changeBookingStatus, saveBooking } from "@/server/bookings";
import { sendBookingEmail } from "@/server/email/send-booking-email";
import { parseId } from "@/server/parse-id";
import { listBookableStaff } from "@/server/queries/bookable-staff";
import { getBooking } from "@/server/queries/bookings";
import { getPublicService } from "@/server/queries/public";
import { revalidateBookings } from "@/server/revalidate-bookings";
import { requireMembership } from "@/server/session";

export type ManualBookingState = ActionResult<ManualBookingField> | null;

const outcomeSchema = z.enum(["completed", "no_show"]);

/** Records whether the customer came. The two can be swapped to fix a mistake. */
export async function setBookingOutcome(
  bookingId: string,
  status: z.infer<typeof outcomeSchema>,
): Promise<ActionResult> {
  const id = parseId(bookingId);
  const outcome = outcomeSchema.parse(status);
  const viewer = await requireMembership();
  if (!(await getBooking(viewer, id))) notFound();

  const changed = await changeBookingStatus({
    where: and(
      visibleBookings(viewer),
      eq(bookings.id, id),
      lte(bookings.startsAt, sql`now()`),
    ),
    from: ["confirmed", outcome === "completed" ? "no_show" : "completed"],
    to: outcome,
    actor: viewer.membership.id,
  });

  revalidateBookings();
  return changed
    ? { ok: true, data: undefined }
    : { ok: false, error: "This booking can't be changed to that." };
}

export async function cancelBooking(
  bookingId: string,
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult | null> {
  const id = parseId(bookingId);
  const reason = cancelReasonSchema.safeParse(
    String(formData.get("reason") ?? ""),
  );
  if (!reason.success) {
    return { ok: false, error: reason.error.issues[0].message };
  }

  const viewer = await requireMembership();
  const booking = await getBooking(viewer, id);
  if (!booking) notFound();

  const cancelled = await changeBookingStatus({
    where: and(visibleBookings(viewer), eq(bookings.id, id)),
    from: ["confirmed"],
    to: "cancelled",
    reason: reason.data,
    actor: viewer.membership.id,
  });

  revalidateBookings();
  if (!cancelled) {
    return { ok: false, error: "This booking can't be cancelled any more." };
  }
  if (booking.startsAt > new Date()) await sendBookingEmail(id, "cancelled");
  return { ok: true, data: undefined };
}

/**
 * Adds a booking for a walk-in or a phone call. The business may book outside its
 * hours and at short notice, but Postgres still refuses an overlap.
 */
export async function createManualBooking(
  _previous: ManualBookingState,
  formData: FormData,
): Promise<ManualBookingState> {
  const values = readFields(formData, MANUAL_BOOKING_FIELDS);
  const parsed = manualBookingSchema.safeParse(values);
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return { ok: false, fieldErrors, values };
  }
  const { service, staff, date, time, notes, ...customer } = parsed.data;

  const { business, membership } = await requireMembership();
  // Staff can only fill their own diary.
  if (!isManager(membership.role) && staff !== membership.id) notFound();
  if (!(await getPublicService(business.id, service))) notFound();

  const canDoIt = await listBookableStaff(business.id, service);
  if (!canDoIt.some(({ id }) => id === staff)) {
    const fieldErrors = {
      staff: ["This person can't be booked for this service"],
    };
    return { ok: false, fieldErrors, values };
  }

  const startsAt = toInstant(date, time, business.timezone);
  const booking = await saveBooking({
    businessId: business.id,
    serviceId: service,
    staffIds: [staff],
    startsAt,
    customer,
    notes,
    source: "manual",
    actor: membership.id,
  });
  if (!booking) {
    const fieldErrors = { time: ["This overlaps another booking"] };
    return { ok: false, fieldErrors, values };
  }

  revalidateBookings();
  // Bookings can be added afterwards, to keep a record. Those need no email.
  if (startsAt > new Date()) await sendBookingEmail(booking.id, "confirmed");
  redirect(`/bookings/${booking.id}`);
}

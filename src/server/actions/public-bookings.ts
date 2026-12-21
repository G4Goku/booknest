"use server";

import "server-only";

import { and, eq, gt } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { bookings } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { bookingHref } from "@/lib/booking-href";
import { readFields } from "@/lib/form-data";
import { toLocalDate } from "@/lib/time";
import {
  bookingChoiceSchema,
  cancelReasonSchema,
  CUSTOMER_DETAILS_FIELDS,
  customerDetailsSchema,
  startsAtSchema,
  type CustomerDetailsField,
} from "@/lib/validations/booking";
import {
  changeBookingStatus,
  moveBooking,
  saveBooking,
} from "@/server/bookings";
import { sendBookingEmail } from "@/server/email/send-booking-email";
import {
  getBookingByToken,
  type ManagedBooking,
} from "@/server/queries/manage";
import { getPublicBusiness } from "@/server/queries/public";
import {
  getAvailableSlotsForDate,
  getSlotsToMoveTo,
} from "@/server/queries/slots";
import { isRateLimited } from "@/server/rate-limit";

// Customers have no account, so these actions can't call requireMembership(). A new
// booking is open to anyone; changing one needs its secret link.

export type PublicBookingState = ActionResult<CustomerDetailsField> | null;

const MAX_REQUESTS = 20;
const TOO_MANY = "Too many tries. Please wait ten minutes, then try again.";

export async function createPublicBooking(
  choice: z.input<typeof bookingChoiceSchema>,
  _previous: PublicBookingState,
  formData: FormData,
): Promise<PublicBookingState> {
  const { slug, serviceId, staffId, startsAt } =
    bookingChoiceSchema.parse(choice);
  const values = readFields(formData, CUSTOMER_DETAILS_FIELDS);
  const parsed = customerDetailsSchema.safeParse(values);
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return { ok: false, fieldErrors, values };
  }
  const { notes, ...customer } = parsed.data;

  if (await isRateLimited("book", MAX_REQUESTS)) {
    return { ok: false, error: TOO_MANY, values };
  }

  const business = await getPublicBusiness(slug);
  if (!business) notFound();

  // The browser says which time it wants. Work out the free times again, so nobody
  // can book at night, too late, or with someone who doesn't do this service.
  const date = toLocalDate(startsAt, business.timezone);
  const slots = await getAvailableSlotsForDate(
    business.id,
    serviceId,
    staffId,
    date,
  );
  const slot = slots.find((s) => s.startsAt.getTime() === startsAt.getTime());

  // It can still be taken between that check and saving. Then Postgres refuses it,
  // and saveBooking returns null.
  const booking =
    slot &&
    (await saveBooking({
      businessId: business.id,
      serviceId,
      staffIds: startAnywhere(slot.staffIds),
      startsAt,
      customer,
      notes,
      source: "online",
      actor: "customer",
    }));
  if (!booking) {
    redirect(
      bookingHref(slug, {
        service: serviceId,
        staff: staffId,
        date,
        taken: startsAt,
      }),
    );
  }

  revalidateDashboard();
  const emailSent = await sendBookingEmail(booking.id, "confirmed");
  redirect(
    `/manage/${booking.manageToken}?booked=${emailSent ? "emailed" : "not-emailed"}`,
  );
}

export async function cancelPublicBooking(
  token: string,
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult | null> {
  const reason = cancelReasonSchema.safeParse(
    String(formData.get("reason") ?? ""),
  );
  if (!reason.success) {
    return { ok: false, error: reason.error.issues[0].message };
  }
  if (await isRateLimited("manage", MAX_REQUESTS)) {
    return { ok: false, error: TOO_MANY };
  }

  const booking = await getBookingByToken(token);
  if (!booking) notFound();

  const id = await changeBookingStatus({
    where: isStillChangeable(booking),
    from: ["confirmed"],
    to: "cancelled",
    reason: reason.data,
    actor: "customer",
  });
  if (!id)
    return { ok: false, error: "This booking can't be cancelled any more." };

  revalidatePath(`/manage/${token}`);
  revalidateDashboard();
  await sendBookingEmail(id, "cancelled");
  return { ok: true, data: undefined };
}

export async function reschedulePublicBooking(
  token: string,
  time: string,
): Promise<ActionResult | null> {
  const startsAt = startsAtSchema.parse(time);
  if (await isRateLimited("manage", MAX_REQUESTS)) {
    return { ok: false, error: TOO_MANY };
  }

  const booking = await getBookingByToken(token);
  if (!booking) notFound();

  const date = toLocalDate(startsAt, booking.business.timezone);
  const slots = await getSlotsToMoveTo(booking, date);
  const isFree = slots.some(
    (slot) => slot.startsAt.getTime() === startsAt.getTime(),
  );

  const moved = isFree
    ? await moveBooking({
        where: isStillChangeable(booking),
        startsAt,
        actor: "customer",
      })
    : "taken";
  if (moved === "not found") {
    return { ok: false, error: "This booking can't be moved any more." };
  }
  if (moved === "taken") {
    const query = new URLSearchParams({ date, taken: startsAt.toISOString() });
    redirect(`/manage/${token}/reschedule?${query}`);
  }

  revalidatePath(`/manage/${token}`);
  revalidateDashboard();
  await sendBookingEmail(moved.id, "rescheduled");
  redirect(`/manage/${token}`);
}

/** This booking, unless it's now too late for the customer to change it. */
function isStillChangeable({ id, business }: ManagedBooking) {
  const deadline = new Date(Date.now() + business.cancelCutoffMinutes * 60_000);
  return and(eq(bookings.id, id), gt(bookings.startsAt, deadline));
}

/** Starts the list at a random person, so "anyone" doesn't always mean the first. */
function startAnywhere(staffIds: string[]) {
  const first = Math.floor(Math.random() * staffIds.length);
  return [...staffIds.slice(first), ...staffIds.slice(0, first)];
}

function revalidateDashboard() {
  for (const path of ["/dashboard", "/bookings", "/calendar", "/customers"]) {
    revalidatePath(path);
  }
}

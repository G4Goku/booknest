"use server";

import "server-only";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { memberships, timeOff, weeklyHours } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { readFields } from "@/lib/form-data";
import { MANAGER_ROLES } from "@/lib/roles";
import {
  TIME_OFF_FIELDS,
  timeOffSchema,
  toPeriod,
  type TimeOffField,
} from "@/lib/validations/time-off";
import { weeklyHoursSchema } from "@/lib/validations/weekly-hours";
import { parseId } from "@/server/parse-id";
import { requireMembership } from "@/server/session";

/**
 * The signed-in user's business, and a filter for the members whose hours and time
 * off they may change: everyone for owners and admins, only themselves for staff.
 */
async function requireEditableMembers() {
  const { business, membership } = await requireMembership();
  const isManager = MANAGER_ROLES.some((role) => role === membership.role);
  return {
    business,
    isEditable: and(
      eq(memberships.businessId, business.id),
      isNull(memberships.removedAt),
      // and() skips undefined, so managers get no extra filter.
      isManager ? undefined : eq(memberships.id, membership.id),
    ),
  };
}

/** Both pages that show a member's hours and time off. */
function revalidateAvailability(memberId: string) {
  revalidatePath(`/team/${memberId}`);
  revalidatePath("/availability");
}

/** Problems are listed by weekday number: { "1": ["These hours overlap"] }. */
export type WeeklyHoursState = ActionResult | null;

/** Replaces a member's whole week. */
export async function updateWeeklyHours(
  memberId: string,
  _previous: WeeklyHoursState,
  formData: FormData,
): Promise<WeeklyHoursState> {
  const id = parseId(memberId);

  // Each row of the form sends one weekday, one start and one end, so the three
  // lists line up: the second start belongs to the second weekday.
  const starts = formData.getAll("start");
  const ends = formData.getAll("end");
  const parsed = weeklyHoursSchema.safeParse(
    formData
      .getAll("weekday")
      .map((weekday, i) => ({ weekday, start: starts[i], end: ends[i] })),
  );
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const { path, message } of parsed.error.issues) {
      fieldErrors[String(path[0])] = [message];
    }
    return { ok: false, error: "Some days need a fix.", fieldErrors };
  }

  const { isEditable } = await requireEditableMembers();

  const saved = await db.transaction(async (tx) => {
    // Lock the member, so two saves at once can't leave a mix of both weeks.
    const [member] = await tx
      .select({ id: memberships.id })
      .from(memberships)
      .where(and(eq(memberships.id, id), isEditable))
      .for("update");
    if (!member) return false;

    await tx.delete(weeklyHours).where(eq(weeklyHours.membershipId, id));
    if (parsed.data.length > 0) {
      await tx.insert(weeklyHours).values(
        parsed.data.map(({ weekday, start, end }) => ({
          membershipId: id,
          weekday,
          startTime: start,
          endTime: end,
        })),
      );
    }
    return true;
  });
  if (!saved) notFound();

  revalidateAvailability(id);
  return { ok: true, data: undefined };
}

export type TimeOffState = ActionResult<TimeOffField> | null;

export async function addTimeOff(
  memberId: string,
  _previous: TimeOffState,
  formData: FormData,
): Promise<TimeOffState> {
  const id = parseId(memberId);
  const values = readFields(formData, TIME_OFF_FIELDS);
  const parsed = timeOffSchema.safeParse(values);
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return { ok: false, fieldErrors, values };
  }

  const { business, isEditable } = await requireEditableMembers();

  // The form has dates and times on the business's clock. Only now, with its time
  // zone, do they become exact moments.
  const period = toPeriod(parsed.data, business.timezone);
  if (period.startsAt >= period.endsAt) {
    const fieldErrors = { endDate: ["The end must be later than the start"] };
    return { ok: false, fieldErrors, values };
  }
  if (period.endsAt <= new Date()) {
    const fieldErrors = { endDate: ["This has already passed"] };
    return { ok: false, fieldErrors, values };
  }

  const [member] = await db
    .select({ id: memberships.id })
    .from(memberships)
    .where(and(eq(memberships.id, id), isEditable));
  if (!member) notFound();

  await db
    .insert(timeOff)
    .values({ ...period, membershipId: member.id, reason: parsed.data.reason });

  revalidateAvailability(id);
  return { ok: true, data: undefined };
}

export async function removeTimeOff(
  timeOffId: string,
): Promise<ActionResult | null> {
  const id = parseId(timeOffId);

  const { isEditable } = await requireEditableMembers();

  // delete from time_off where id = $1 and membership_id in
  //   (select id from memberships where business_id = $2 and ...)
  // time_off has no business_id, so check the business through the member.
  const removed = await db
    .delete(timeOff)
    .where(
      and(
        eq(timeOff.id, id),
        inArray(
          timeOff.membershipId,
          db.select({ id: memberships.id }).from(memberships).where(isEditable),
        ),
      ),
    )
    .returning({ membershipId: timeOff.membershipId });
  if (removed.length === 0) notFound();

  revalidateAvailability(removed[0].membershipId);
  return { ok: true, data: undefined };
}

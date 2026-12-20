"use server";

import "server-only";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";

import { db } from "@/db";
import { memberships, weeklyHours } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { MANAGER_ROLES } from "@/lib/roles";
import { weeklyHoursSchema } from "@/lib/validations/weekly-hours";
import { parseId } from "@/server/parse-id";
import { requireMembership } from "@/server/session";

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

  const { business, membership } = await requireMembership();
  // Staff can only change their own hours.
  const isManager = MANAGER_ROLES.some((role) => role === membership.role);
  if (!isManager && id !== membership.id) notFound();

  const saved = await db.transaction(async (tx) => {
    // Lock the member, so two saves at once can't leave a mix of both weeks.
    const [member] = await tx
      .select({ id: memberships.id })
      .from(memberships)
      .where(
        and(
          eq(memberships.id, id),
          eq(memberships.businessId, business.id),
          isNull(memberships.removedAt),
        ),
      )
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

  revalidatePath(`/team/${id}`);
  return { ok: true, data: undefined };
}

"use server";

import "server-only";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { isUniqueViolation } from "@/db/errors";
import { businesses, memberships, user } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { readFields } from "@/lib/form-data";
import { MANAGER_ROLES } from "@/lib/roles";
import {
  BUSINESS_PROFILE_FIELDS,
  businessProfileSchema,
  createBusinessSchema,
  type BusinessProfileField,
  type CreateBusinessField,
} from "@/lib/validations/business";
import { requireMembership, requireUser } from "@/server/session";

type CreateBusinessState = ActionResult<CreateBusinessField> | null;
type BusinessProfileState = ActionResult<BusinessProfileField> | null;

const SLUG_TAKEN = "This link is taken. Try another one.";

/** Creates a business and makes the signed-in user its owner. */
export async function createBusiness(
  _previous: CreateBusinessState,
  formData: FormData,
): Promise<CreateBusinessState> {
  const values = readFields(formData, [
    "name",
    "slug",
    "timezone",
    "phone",
    "address",
  ]);

  const parsed = createBusinessSchema.safeParse(values);
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return { ok: false, fieldErrors, values };
  }

  const owner = await requireUser();

  try {
    await db.transaction(async (tx) => {
      // Lock this user's row. If the form is sent twice at once, the second
      // request waits here, then finds the first one's membership and stops.
      await tx
        .select({ id: user.id })
        .from(user)
        .where(eq(user.id, owner.id))
        .for("update");

      const existing = await tx.query.memberships.findFirst({
        columns: { id: true },
        where: and(
          eq(memberships.userId, owner.id),
          isNull(memberships.removedAt),
        ),
      });
      if (existing) return;

      const [business] = await tx
        .insert(businesses)
        .values(parsed.data)
        .returning({ id: businesses.id });

      await tx.insert(memberships).values({
        businessId: business.id,
        userId: owner.id,
        role: "owner",
        displayName: owner.name,
      });
    });
  } catch (error) {
    // Don't look the slug up first: someone could take it in between. Insert, and
    // let the unique constraint decide.
    if (isUniqueViolation(error, "businesses_slug_unique")) {
      return {
        ok: false,
        fieldErrors: { slug: [SLUG_TAKEN] },
        values,
      };
    }
    throw error;
  }

  revalidatePath("/dashboard");
  // redirect() works by throwing, so it must stay outside the try block.
  redirect("/dashboard");
}

export async function updateBusinessProfile(
  _previous: BusinessProfileState,
  formData: FormData,
): Promise<BusinessProfileState> {
  // Reading only the fields we expect means nobody can add an extra one, such as
  // the id of another business, and have it saved.
  const values = readFields(formData, BUSINESS_PROFILE_FIELDS);
  const parsed = businessProfileSchema.safeParse(values);
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return { ok: false, fieldErrors, values };
  }

  const { business } = await requireMembership({ roles: MANAGER_ROLES });

  try {
    await db
      .update(businesses)
      .set(parsed.data)
      .where(eq(businesses.id, business.id));
  } catch (error) {
    // Saving your own link again is fine: a row can't conflict with itself.
    if (isUniqueViolation(error, "businesses_slug_unique")) {
      return { ok: false, fieldErrors: { slug: [SLUG_TAKEN] }, values };
    }
    throw error;
  }

  // "layout" also covers everything below it. The business name is in the sidebar,
  // which is on every dashboard page, not just this one.
  revalidatePath("/", "layout");
  return { ok: true, data: undefined };
}

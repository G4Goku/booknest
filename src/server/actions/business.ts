"use server";

import "server-only";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { isUniqueViolation } from "@/db/errors";
import { businesses, memberships, user } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import {
  createBusinessSchema,
  type CreateBusinessField,
} from "@/lib/validations/business";
import { requireUser } from "@/server/session";

type CreateBusinessState = ActionResult<CreateBusinessField> | null;

/** Creates a business and makes the signed-in user its owner. */
export async function createBusiness(
  _previous: CreateBusinessState,
  formData: FormData,
): Promise<CreateBusinessState> {
  const text = (field: CreateBusinessField) =>
    String(formData.get(field) ?? "");
  const values = {
    name: text("name"),
    slug: text("slug"),
    timezone: text("timezone"),
    phone: text("phone"),
    address: text("address"),
  };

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
        where: eq(memberships.userId, owner.id),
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
        fieldErrors: { slug: ["This link is taken. Try another one."] },
        values,
      };
    }
    throw error;
  }

  revalidatePath("/dashboard");
  // redirect() works by throwing, so it must stay outside the try block.
  redirect("/dashboard");
}

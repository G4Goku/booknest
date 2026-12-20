"use server";

import "server-only";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { services } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { readFields } from "@/lib/form-data";
import { MANAGER_ROLES } from "@/lib/roles";
import {
  SERVICE_FIELDS,
  serviceSchema,
  type ServiceField,
} from "@/lib/validations/service";
import { requireMembership } from "@/server/session";

export type ServiceFormState = ActionResult<ServiceField> | null;

export async function createService(
  _previous: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  // 1. Validate
  const values = readFields(formData, SERVICE_FIELDS);
  const parsed = serviceSchema.safeParse(values);
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return { ok: false, fieldErrors, values };
  }

  // 2. Authorize. The business comes from the session, never from the form.
  const { business } = await requireMembership({ roles: MANAGER_ROLES });

  // 3. Mutate. New services go to the end of the list.
  const [{ nextPosition }] = await db
    .select({
      nextPosition: sql<number>`coalesce(max(${services.sortOrder}), -1) + 1`,
    })
    .from(services)
    .where(eq(services.businessId, business.id));

  await db.insert(services).values({
    ...parsed.data,
    businessId: business.id,
    sortOrder: nextPosition,
  });

  // 4. Revalidate, so the list isn't shown from an old copy
  revalidatePath("/services");
  redirect("/services");
}

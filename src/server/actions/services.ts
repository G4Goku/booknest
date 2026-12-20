"use server";

import "server-only";

import { and, asc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { isForeignKeyViolation } from "@/db/errors";
import { businesses, services } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { readFields } from "@/lib/form-data";
import { MANAGER_ROLES } from "@/lib/roles";
import {
  SERVICE_FIELDS,
  moveDirectionSchema,
  serviceIdSchema,
  serviceSchema,
  type MoveDirection,
  type ServiceField,
} from "@/lib/validations/service";
import { requireMembership } from "@/server/session";

export type ServiceFormState = ActionResult<ServiceField> | null;
export type DeleteServiceState = ActionResult | null;

function parseServiceId(serviceId: string) {
  const parsed = serviceIdSchema.safeParse(serviceId);
  return parsed.success ? parsed.data : notFound();
}

/** Matches the service only if it belongs to this business. */
function ownedService(businessId: string, serviceId: string) {
  return and(eq(services.id, serviceId), eq(services.businessId, businessId));
}

function revalidateService(serviceId: string) {
  revalidatePath("/services");
  revalidatePath(`/services/${serviceId}/edit`);
}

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

// The edit page fills in `serviceId` with .bind(), but it still travels through
// the browser, where anyone can change it. So each action checks it again.

export async function updateService(
  serviceId: string,
  _previous: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  const id = parseServiceId(serviceId);
  const values = readFields(formData, SERVICE_FIELDS);
  const parsed = serviceSchema.safeParse(values);
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return { ok: false, fieldErrors, values };
  }

  const { business } = await requireMembership({ roles: MANAGER_ROLES });

  // The ownership check is part of the update itself: no matching row, no change.
  const updated = await db
    .update(services)
    .set(parsed.data)
    .where(ownedService(business.id, id))
    .returning({ id: services.id });
  if (updated.length === 0) notFound();

  revalidateService(id);
  redirect("/services");
}

export async function setServiceActive(serviceId: string, isActive: boolean) {
  const id = parseServiceId(serviceId);
  const active = z.boolean().parse(isActive);

  const { business } = await requireMembership({ roles: MANAGER_ROLES });

  const updated = await db
    .update(services)
    .set({ isActive: active })
    .where(ownedService(business.id, id))
    .returning({ id: services.id });
  if (updated.length === 0) notFound();

  revalidateService(id);
}

export async function moveService(serviceId: string, direction: MoveDirection) {
  const id = parseServiceId(serviceId);
  const step = moveDirectionSchema.parse(direction) === "up" ? -1 : 1;

  const { business } = await requireMembership({ roles: MANAGER_ROLES });

  const found = await db.transaction(async (tx) => {
    // select id from businesses where id = $1 for update
    // Holds this business's row until we commit, so a second move waits here
    // and then reads the order we saved, not the old one.
    await tx
      .select({ id: businesses.id })
      .from(businesses)
      .where(eq(businesses.id, business.id))
      .for("update");

    // The same order as listServices, so "up" means what the user sees.
    const list = await tx
      .select({ id: services.id, sortOrder: services.sortOrder })
      .from(services)
      .where(eq(services.businessId, business.id))
      .orderBy(asc(services.sortOrder), asc(services.createdAt));

    const from = list.findIndex((service) => service.id === id);
    if (from === -1) return false;

    const to = from + step;
    if (to < 0 || to >= list.length) return true; // already at the end

    [list[from], list[to]] = [list[to], list[from]];

    // Number the whole list instead of swapping two values. Deletes leave gaps,
    // and two services added at once can share a number, where a swap does nothing.
    for (const [position, service] of list.entries()) {
      if (service.sortOrder === position) continue;
      await tx
        .update(services)
        .set({ sortOrder: position })
        .where(ownedService(business.id, service.id));
    }
    return true;
  });
  if (!found) notFound();

  revalidatePath("/services");
}

export async function deleteService(
  serviceId: string,
): Promise<DeleteServiceState> {
  const id = parseServiceId(serviceId);

  const { business } = await requireMembership({ roles: MANAGER_ROLES });

  let deleted: { id: string }[];
  try {
    deleted = await db
      .delete(services)
      .where(ownedService(business.id, id))
      .returning({ id: services.id });
  } catch (error) {
    // Let Postgres decide. Counting bookings first would leave a gap in which a
    // customer could book between the count and the delete.
    if (isForeignKeyViolation(error, "bookings_service_id_services_id_fk")) {
      return {
        ok: false,
        error:
          "This service has bookings, so it can't be deleted. To stop new bookings, make it inactive.",
      };
    }
    throw error;
  }
  if (deleted.length === 0) notFound();

  revalidatePath("/services");
  redirect("/services");
}

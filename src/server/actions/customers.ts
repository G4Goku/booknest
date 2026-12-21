"use server";

import "server-only";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";

import { db } from "@/db";
import { customers } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { readFields } from "@/lib/form-data";
import { customerNotesSchema } from "@/lib/validations/customer";
import { parseId } from "@/server/parse-id";
import { getCustomer } from "@/server/queries/customers";
import { requireMembership } from "@/server/session";

type NotesState = ActionResult<"notes"> | null;

/** Saves what the team wants to remember. Customers never see it. */
export async function updateCustomerNotes(
  customerId: string,
  _previous: NotesState,
  formData: FormData,
): Promise<NotesState> {
  const id = parseId(customerId);
  const values = readFields(formData, ["notes"]);
  const parsed = customerNotesSchema.safeParse(values.notes);
  if (!parsed.success) {
    const fieldErrors = { notes: [parsed.error.issues[0].message] };
    return { ok: false, fieldErrors, values };
  }

  const viewer = await requireMembership();
  if (!(await getCustomer(viewer, id))) notFound();

  await db
    .update(customers)
    .set({ notes: parsed.data })
    .where(
      and(eq(customers.id, id), eq(customers.businessId, viewer.business.id)),
    );

  revalidatePath(`/customers/${id}`);
  return { ok: true, data: undefined };
}

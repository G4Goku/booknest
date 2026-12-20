import "server-only";

import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { services } from "@/db/schema";

/** A business's services, in the order the owner arranged them. */
export async function listServices(businessId: string) {
  // select * from services where business_id = $1 order by sort_order, created_at
  return db
    .select()
    .from(services)
    .where(eq(services.businessId, businessId))
    .orderBy(asc(services.sortOrder), asc(services.createdAt));
}

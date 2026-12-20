import "server-only";

import { and, asc, eq } from "drizzle-orm";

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

/**
 * One service, or undefined. Another business's service is also undefined, so a
 * visitor can't tell "not yours" from "doesn't exist".
 */
export async function getService(businessId: string, serviceId: string) {
  // select * from services where id = $1 and business_id = $2
  const [service] = await db
    .select()
    .from(services)
    .where(
      and(eq(services.id, serviceId), eq(services.businessId, businessId)),
    );
  return service as typeof service | undefined;
}

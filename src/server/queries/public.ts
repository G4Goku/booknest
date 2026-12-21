import "server-only";

import { and, asc, eq } from "drizzle-orm";
import { cache } from "react";

import { db } from "@/db";
import { businesses, services } from "@/db/schema";
import { createBusinessSchema } from "@/lib/validations/business";

// Queries for pages anyone can open. List each column: a bare select() would also
// pick up private columns that are added later.

/** The business with this public link, or undefined. */
export const getPublicBusiness = cache(async (slug: string) => {
  // Visitors can type anything here, so only look up text that could be a link.
  if (!createBusinessSchema.shape.slug.safeParse(slug).success) return;

  // select id, name, ... from businesses where slug = $1
  const [business] = await db
    .select({
      id: businesses.id,
      name: businesses.name,
      slug: businesses.slug,
      description: businesses.description,
      phone: businesses.phone,
      address: businesses.address,
    })
    .from(businesses)
    .where(eq(businesses.slug, slug));
  return business as typeof business | undefined;
});

/** The services customers can book, in the order the owner arranged them. */
export async function listPublicServices(businessId: string) {
  // select id, name, ... from services
  // where business_id = $1 and is_active order by sort_order, created_at
  return db
    .select({
      id: services.id,
      name: services.name,
      description: services.description,
      durationMinutes: services.durationMinutes,
      pricePaise: services.pricePaise,
    })
    .from(services)
    .where(
      and(eq(services.businessId, businessId), eq(services.isActive, true)),
    )
    .orderBy(asc(services.sortOrder), asc(services.createdAt));
}

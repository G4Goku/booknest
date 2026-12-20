import "server-only";

import { and, eq, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { db } from "@/db";
import { memberRole, memberships } from "@/db/schema";
import { auth } from "@/server/auth";

export type MemberRole = (typeof memberRole.enumValues)[number];

// cache() remembers a result while one page renders, so a layout, a page and its
// queries can all ask who is signed in and the database is asked once. It never
// shares between requests, and in Server Actions it does nothing.

/** The current session, or null. Use it where being signed out is fine. */
export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

/** The signed-in user. Signed-out visitors are sent to /sign-in. */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  return session.user;
}

/**
 * Keeps signed-in users off /sign-in and /sign-up. It checks the real session, not
 * just the cookie: with an expired cookie, a cookie check here would send people to
 * /dashboard, which would send them back, forever.
 */
export async function redirectIfSignedIn() {
  if (await getSession()) redirect("/dashboard");
}

/** A user's membership and business, or undefined before onboarding. */
export const getMembershipWithBusiness = cache(async (userId: string) =>
  // The MVP allows one business per user, so the first membership is the only one.
  db.query.memberships.findFirst({
    where: and(eq(memberships.userId, userId), isNull(memberships.removedAt)),
    with: { business: true },
  }),
);

/**
 * The signed-in user with their membership and business. Every dashboard page,
 * query and action starts here, and filters by the `business.id` it returns.
 *
 * Users without a business go to /onboarding. With `roles`, anyone whose role
 * isn't listed sees the same "not found" page as for a missing record.
 */
export async function requireMembership({
  roles,
}: { roles?: readonly MemberRole[] } = {}) {
  const user = await requireUser();

  const found = await getMembershipWithBusiness(user.id);
  if (!found) redirect("/onboarding");
  if (roles && !roles.includes(found.role)) notFound();

  const { business, ...membership } = found;
  return { user, membership, business };
}

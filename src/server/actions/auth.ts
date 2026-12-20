"use server";

import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/server/auth";

/** Deletes the session row and its cookie, then goes to /sign-in. */
export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/sign-in");
}

/** Signs out but stays on an invitation, to open it with another account. */
export async function signOutToInvitation(token: string) {
  await auth.api.signOut({ headers: await headers() });
  // encodeURIComponent keeps this on /invite, whatever the browser sent.
  redirect(`/invite/${encodeURIComponent(token)}`);
}

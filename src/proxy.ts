import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Sends visitors without a session cookie to /sign-in before any page renders.
 *
 * This is a shortcut, not a security check: it only sees that a cookie exists, and
 * anyone can send a fake one. requireUser() and requireMembership() do the real
 * check, so forgetting a route in `matcher` below is slower but never unsafe.
 */
export function proxy(request: NextRequest) {
  // Let form submissions through: Server Actions check the session themselves, and
  // a redirect from here would resend the form data to /sign-in.
  const isPageLoad = request.method === "GET" || request.method === "HEAD";

  if (isPageLoad && !getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }
  return NextResponse.next();
}

// Next.js reads this at build time, so it must be plain text with no variables.
// "/bookings/:path*" matches /bookings and everything below it.
export const config = {
  matcher: [
    "/onboarding/:path*",
    "/dashboard/:path*",
    "/calendar/:path*",
    "/bookings/:path*",
    "/availability/:path*",
    "/services/:path*",
    "/team/:path*",
    "/customers/:path*",
    "/analytics/:path*",
    "/settings/:path*",
  ],
};

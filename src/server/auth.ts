import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "@/env";
import { signUpSchema } from "@/lib/validations/auth";

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  // Passwords are hashed with scrypt and stored in `account`, not in `user`.
  emailAndPassword: { enabled: true },
  // Limits how often someone can try to sign in or up, in production only. The counts
  // are in Postgres, because in memory each Vercel server would have its own.
  rateLimit: { storage: "database" },
  hooks: {
    // The form checks this schema too, but anyone can call the API without our form.
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") return;

      const parsed = signUpSchema.safeParse(ctx.body);
      if (!parsed.success) {
        throw new APIError("BAD_REQUEST", {
          message: parsed.error.issues[0].message,
        });
      }
      return { context: { body: { ...ctx.body, ...parsed.data } } };
    }),
  },
  // Lets Server Actions set the session cookie. Must stay last in the list.
  plugins: [nextCookies()],
});

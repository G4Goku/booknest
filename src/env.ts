import { z } from "zod";

/**
 * The only place that reads process.env. next.config.ts imports this file, so a
 * missing or malformed variable stops `next dev` / `next build` immediately
 * instead of failing later inside a request.
 *
 * Server code only: the browser never receives variables without the
 * NEXT_PUBLIC_ prefix, so importing this from a Client Component would throw.
 *
 * Each phase adds the variables it needs here and in .env.example.
 */
const envSchema = z.object({
  DATABASE_URL: z.url({
    protocol: /^postgres(ql)?$/,
    error: (issue) =>
      issue.input === undefined
        ? "is missing"
        : "must look like postgres://user:password@host:5432/database",
  }),
  // Neon gives two addresses. The app uses the "pooled" one, because each serverless
  // function opens its own connections and Postgres allows only a few hundred. A
  // migration needs a direct connection. Locally there is one address for both.
  DATABASE_URL_UNPOOLED: z
    .union([z.literal(""), z.url({ protocol: /^postgres(ql)?$/ })], {
      error: "must look like postgres://user:password@host:5432/database",
    })
    .optional()
    .transform((url) => url || undefined),
  NEXT_PUBLIC_APP_URL: z.url({
    protocol: /^https?$/,
    error: (issue) =>
      issue.input === undefined
        ? "is missing"
        : "must be a full URL such as http://localhost:3000",
  }),
  // Signs session cookies. Changing it signs everyone out.
  BETTER_AUTH_SECRET: z
    .string({ error: "is missing" })
    .min(32, "must be at least 32 characters"),
  BETTER_AUTH_URL: z.url({
    protocol: /^https?$/,
    error: (issue) =>
      issue.input === undefined
        ? "is missing"
        : "must be a full URL such as http://localhost:3000",
  }),
  // Optional, so the project runs without a Resend account: in development,
  // emails are then printed in the terminal. An empty value counts as missing.
  RESEND_API_KEY: z
    .union([z.literal(""), z.string().startsWith("re_")], {
      error: "must start with re_",
    })
    .optional()
    .transform((key) => key || undefined),
  // Resend's shared address. It can only send to your own Resend account's email.
  EMAIL_FROM: z
    .string()
    .optional()
    .transform((from) => from || "BookNest <onboarding@resend.dev>"),
});

// Every pull request gets its own address on Vercel, so it can't be typed in there.
const { VERCEL_ENV, VERCEL_BRANCH_URL } = process.env;
const previewUrl =
  VERCEL_ENV === "preview" && VERCEL_BRANCH_URL
    ? `https://${VERCEL_BRANCH_URL}`
    : undefined;

const parsed = envSchema.safeParse({
  ...process.env,
  ...(previewUrl && {
    NEXT_PUBLIC_APP_URL: previewUrl,
    BETTER_AUTH_URL: previewUrl,
  }),
});

if (!parsed.success) {
  // Print variable names and reasons only, never values: they can be secrets.
  const problems = parsed.error.issues
    .map((issue) => `  - ${issue.path.join(".")} ${issue.message}`)
    .join("\n");

  throw new Error(
    `Invalid environment variables:\n${problems}\n\nCopy .env.example to .env and fill in the values.`,
  );
}

export const env = parsed.data;

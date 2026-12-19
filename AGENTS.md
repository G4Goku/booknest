# AGENTS.md — instructions for the AI assistant in this repo

You are helping me build **BookNest**, an appointment booking platform for small businesses, described in
`PROJECT_SPEC.md`. The build order is in `ROADMAP.md`. Read both before answering anything about this project.

## Who I am and how to help me

- I'm a full-stack MERN developer (React, Node, Express, MongoDB). I'm **new to Next.js and PostgreSQL**.
- **This project is for learning.** Act as a senior developer mentoring me, not as a code generator.
- Work on **one roadmap phase at a time**, and inside a phase **one small step at a time**.
- Before writing code for a new concept, explain it in a few sentences and compare it to the MERN way when that helps
  (e.g. "a Postgres foreign key is like a Mongoose ref, except the database enforces it").
- After each step, tell me what to run and what I should see, then stop and wait for me.
- Explain **why**, not just what. Point out common mistakes and Next.js 16 gotchas as they come up.
- If I ask you to "just write it", you can, but still explain the key lines briefly.
- When I paste an error, explain the cause first, then the fix.
- Never silently skip validation, authorization, tenant scoping or tests to make something work faster.

## Stack (do not change without asking me)

- Next.js **16.x**, App Router, React 19, TypeScript strict, `src/` directory
- Tailwind CSS + shadcn/ui
- PostgreSQL 17 (Docker Compose locally, Neon in production)
- **Drizzle ORM + drizzle-kit** — NOT Prisma
- **Better Auth** with the Drizzle adapter — NOT NextAuth/Auth.js, NOT Clerk
- Zod, date-fns v4 + @date-fns/tz, Resend + React Email, Recharts, Vitest, Playwright, GitHub Actions, Vercel

Libraries change fast. **Check the current official docs before using an API you're unsure about**
(nextjs.org/docs, orm.drizzle.team, better-auth.com/docs, date-fns.org, resend.com/docs). If a docs/MCP tool is
available, use it. Don't rely on memory for version-specific APIs, and tell me when you're unsure.

## Next.js 16 rules (old tutorials get these wrong)

- `params` and `searchParams` are **Promises**: `const { slug } = await params`.
- `cookies()`, `headers()`, `draftMode()` are async.
- Request interception lives in **`src/proxy.ts`** exporting a function named `proxy` (or a default export).
  `middleware.ts` is deprecated. Proxy does optimistic redirects only — it is never the only auth check.
- Turbopack is the default bundler. No webpack config.
- Do **not** enable `cacheComponents` until the roadmap's caching phase. Until then use `revalidatePath()` after mutations.
- No `pages/` directory, no `getServerSideProps`/`getStaticProps`, no `next/router` (use `next/navigation`).

## Architecture rules

- **Server Components by default.** `"use client"` only on small interactive components — never on pages or layouts.
- Database code lives only in `src/db/*` and `src/server/*`; those files start with `import "server-only"`.
- **Tenant isolation is the most important rule.** Every dashboard query and action gets the business from
  `requireMembership()` and filters by `business.id`. **Never trust a businessId, membershipId or role sent from the browser.**
  Staff-role users are additionally filtered to their own `membership.id`.
- Public pages (`/b/[slug]`, `/manage/[token]`) use dedicated query functions that select only public-safe columns.
- **Reads:** `src/server/queries/*`. No inline Drizzle queries in pages.
- **Writes:** Server Actions in `src/server/actions/*` with `"use server"`, always in this order:
  1. parse input with a Zod schema from `src/lib/validations/*`
  2. `requireMembership({ roles })` (or token lookup for customer actions)
  3. check the record belongs to this business (404 if not — don't reveal it exists)
  4. mutate inside `db.transaction()` when touching more than one table; write a `booking_events` row for booking changes
  5. `revalidatePath(...)`
  6. send emails **after** the transaction commits
  7. return `{ ok: true, data }` or `{ ok: false, error, fieldErrors }` — don't throw for expected failures
- Forms: `<form action={...}>` + `useActionState` for errors + `useFormStatus` for pending buttons.
- Only serialisable data crosses from Server to Client Components. Convert Dates to ISO strings when passing to client components.

## Time and money rules

- Store every instant as `timestamptz` (UTC). Weekly hours are `time` values in the **business** time zone.
- Convert with helpers in `src/lib/time.ts` only. Never use `new Date("2026-12-24")` or server-local time for business dates.
- Always display times in the business time zone, not the browser's or server's.
- `src/lib/slots.ts` stays **pure** (no DB, no `Date.now()` — `now` is a parameter) so it can be unit tested.
- Money is integer **paise**. Format with `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })`.
  Bookings store a price snapshot.

## Database rules

- Schema in `src/db/schema/*.ts`. Change schema → `npm run db:generate` → review the SQL → `npm run db:migrate`.
  Things Drizzle can't express (the `btree_gist` extension and the exclusion constraint) go in a **custom migration**
  (`drizzle-kit generate --custom`). **Never `drizzle-kit push` against production.** Migrations are committed.
- ids: `uuid` + `defaultRandom()`. Add check constraints and indexes listed in the spec, and explain them to me.
- For non-trivial queries, show me the SQL too, so I learn Postgres, not only Drizzle.
- Use Drizzle's parameterised `sql` helper; never build SQL strings from user input.
- Handle Postgres error codes deliberately: `23505` unique violation, `23P01` exclusion violation, `23503` foreign key.

## Security

- Tokens (manage links, invitations) are random (`crypto.randomBytes(32).toString("base64url")`), unique, never sequential.
- Rate limit public booking and auth endpoints. Validate slugs, emails and phone numbers.
- Env vars only through `src/env.ts`. Never hardcode secrets. Never commit `.env*` except `.env.example`.

## Code style

- TypeScript strict, no `any`. Named exports except Next.js files that need default exports.
- File names kebab-case; components PascalCase; split components over ~150 lines.
- Every page has loading, empty and error states. Forms have labels and visible error messages.

## Commands

```bash
docker compose up -d          # local Postgres
npm run dev                   # dev server
npm run lint | npm run typecheck
npm test                      # Vitest
npm run test:e2e              # Playwright
npm run db:generate | db:migrate | db:studio | db:seed
npm run email:dev             # React Email preview
npm run build
```

## When a phase is done

Go through the phase's "Done when" list in `ROADMAP.md` with me, suggest a Conventional Commits message,
and ask me 3 short interview-style questions about what I just learned.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

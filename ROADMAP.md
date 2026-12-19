# BookNest — Build Roadmap

Build the phases in order. Each phase has: what you learn, what to build, a **prompt to paste into VS Code chat**,
and a "Done when" checklist. Commit at the end of every phase.

Rough time: 5–7 weeks of evenings. Understanding each phase matters more than finishing fast.

| # | Phase | Main concepts |
|---|---|---|
| 0 | Project setup | create-next-app, tooling, Docker Postgres, Drizzle, env validation |
| 1 | Database schema | Tables, enums, FKs, check constraints, indexes, migrations |
| 2 | Authentication + onboarding | Better Auth, sessions, proxy.ts, Data Access Layer, unique slugs |
| 3 | Dashboard shell + roles | Route groups, nested layouts, role-based access |
| 4 | Services CRUD | Server Actions, Zod, useActionState, money as integers |
| 5 | Team and invitations | Tokens, emails, transactions, many-to-many |
| 6 | Availability | `time` vs `timestamptz`, time zones, nested forms |
| 7 | Slot engine | Pure functions, interval maths, unit tests (TDD) |
| 8 | Public booking flow | Public routes, URL state, exclusion constraint, concurrency |
| 9 | Customer self-service | Token links, cancel/reschedule, audit events |
| 10 | Bookings dashboard + calendar | Filters, pagination, calendar queries, manual bookings |
| 11 | Customers + analytics | Joins, aggregates, date_trunc, Suspense streaming, charts |
| 12 | Testing + CI | Vitest, Playwright, concurrency test, GitHub Actions |
| 13 | Production + deploy | Neon, Vercel, pooling, migrations on deploy, rate limiting |
| 14 | Stretch | Reminders cron, .ics feed, payments, Cache Components |

---

## Phase 0 — Project setup

**Learn:** Next.js 16 project layout; Postgres in Docker; Drizzle setup; validated env vars.

**Build:**
- `npx create-next-app@latest booknest` (TypeScript, Tailwind, ESLint, App Router, `src/` directory)
- Prettier, `typecheck` script
- `docker-compose.yml` with `postgres:17`, a named volume, port 5432
- `drizzle-orm`, `pg`, `drizzle-kit`; `drizzle.config.ts`; `src/db/index.ts`
- `src/env.ts` with Zod; `.env.example`
- shadcn/ui init + `button input label card table badge dialog select calendar popover sonner tabs`
- Put `AGENTS.md`, `PROJECT_SPEC.md`, `ROADMAP.md` in the repo root

**Prompt:**
```
Read AGENTS.md, PROJECT_SPEC.md and ROADMAP.md. We're starting Phase 0 of BookNest. I've already run create-next-app.
Walk me through the rest one step at a time: Prettier and scripts, docker-compose for Postgres 17, Drizzle setup,
src/env.ts with Zod, and shadcn/ui. Explain what each file does and stop after each step so I can run it.
```

**Done when:**
- [ ] `docker compose up -d` starts Postgres and you can connect to it
- [ ] `npm run dev`, `npm run lint`, `npm run typecheck` work
- [ ] Missing `DATABASE_URL` gives a clear startup error

---

## Phase 1 — Database schema

**Learn:** relational modelling coming from MongoDB; foreign keys and `on delete` behaviour; enums;
check constraints; unique and partial indexes; reading migration SQL.

**Build:**
- All tables from `PROJECT_SPEC.md` section 4 **except** the exclusion constraint (that comes in Phase 8)
- Drizzle `relations()` for the main joins
- Generate, read and apply the migration; explore with Drizzle Studio

**Prompt:**
```
Phase 1. First explain how a Postgres schema differs from a Mongoose schema (foreign keys, constraints, migrations).
Then help me write the Drizzle schema from PROJECT_SPEC.md section 4 one table at a time, starting with the enums,
businesses and memberships. Explain each constraint and index. Skip the exclusion constraint for now.
Then show me how to read the generated SQL before applying it.
```

**Done when:**
- [ ] Every table exists and the migration is committed
- [ ] You can explain: FK, cascade vs restrict, unique index, partial unique index, check constraint, why money is an integer
- [ ] You wrote one query by hand in `psql`

---

## Phase 2 — Authentication and onboarding

**Learn:** sessions and cookies; Better Auth; why `proxy.ts` isn't enough on its own; the Data Access Layer;
handling unique violations (taken slug).

**Build:**
- Better Auth (`src/server/auth.ts`) with Drizzle adapter, email/password + Google; generate auth tables; migrate
- `api/auth/[...all]/route.ts`, `src/lib/auth-client.ts`, `/sign-in`, `/sign-up`
- `src/server/session.ts`: `getSession()`, `requireUser()`, `requireMembership({ roles? })`
- `src/proxy.ts`: signed-out users → `/sign-in`; signed-in users away from auth pages
- `/onboarding`: create business + owner membership in **one transaction**; slug auto-suggested from name,
  checked for uniqueness; time zone select defaulting to `Asia/Kolkata`
- Signed-in users without a business are redirected to `/onboarding`

**Prompt:**
```
Phase 2. Explain how Better Auth sessions compare with JWT auth I'd write in Express, then set it up with the
Drizzle adapter (email/password + Google) using the current docs. Then build session.ts with requireUser() and
requireMembership(), a Next.js 16 proxy.ts, and the onboarding page that creates the business and owner membership
in a transaction and handles a taken slug (Postgres error 23505) nicely.
```

**Done when:**
- [ ] Sign up → onboarding → dashboard works; signing in again skips onboarding
- [ ] A taken slug shows a field error, not a crash
- [ ] You can explain why proxy alone is not a security check

---

## Phase 3 — Dashboard shell and roles

**Learn:** route groups; nested layouts; `loading.tsx`, `error.tsx`, `not-found.tsx`; role-based UI **and** server checks.

**Build:**
- `(marketing)`, `(auth)`, `(dashboard)` groups; landing page
- Dashboard layout: sidebar (Dashboard, Calendar, Bookings, Services, Team, Customers, Analytics, Settings),
  business name, user menu with sign out; items hidden by role (staff don't see Team/Analytics/Settings)
- Active link client component (`usePathname`)
- Loading, error and not-found files; title template `Page · BookNest`

**Prompt:**
```
Phase 3. Explain route groups and nested layouts, then build the (marketing), (auth) and (dashboard) groups with
a role-aware sidebar. Show me how to protect owner/admin pages on the server with requireMembership({ roles })
so hiding links isn't the only protection.
```

**Done when:**
- [ ] A staff user opening `/settings` by URL gets a 404 or redirect, not the page
- [ ] The sidebar doesn't re-render on navigation; error pages work

---

## Phase 4 — Services CRUD

**Learn:** Server Component reads; Server Actions; Zod shared between client and server; `useActionState`,
`useFormStatus`; `revalidatePath`; paise ↔ rupees conversion.

**Build:**
- `src/lib/validations/service.ts`, `src/lib/money.ts`
- Queries `listServices(businessId)`, `getService(businessId, id)`; actions create/update/toggle active/delete
  (block delete if bookings exist — use the FK error or check first, and explain the trade-off)
- `/services` list with empty state; shared `ServiceForm` for new/edit; reorder via `sort_order` (up/down buttons)

**Prompt:**
```
Phase 4. Explain Server Actions vs an Express POST route and the validate → authorize → mutate → revalidate pattern
from AGENTS.md. Build the service Zod schema and money helpers first, then queries, then the create action and a
shared ServiceForm with useActionState field errors, then edit, toggle and delete. Every query must be scoped by business.
```

**Done when:**
- [ ] ₹499.50 entered in the form is stored as `49950`
- [ ] Another business's service id in the URL shows 404
- [ ] Deleting a service with bookings shows a clear message

---

## Phase 5 — Team and invitations

**Learn:** secure random tokens; expiring links; sending email with Resend + React Email; transactions;
many-to-many (`staff_services`).

**Build:**
- `/team`: members list, pending invitations, invite dialog (email + role), resend/revoke invite, remove member
- Invitation email with link `/invite/[token]`; accept page: sign in/up if needed, then create membership
  in a transaction and mark invite accepted; handle expired/used tokens
- `/team/[memberId]`: display name, bookable toggle, assign services (checkbox list)

**Prompt:**
```
Phase 5. Teach me how to make secure, expiring invitation tokens. Set up Resend with a React Email template,
then build the team page, invite action, accept-invite flow (transaction), and the assign-services form using
the staff_services join table.
```

**Done when:**
- [ ] Invite → email → accept works with a second account
- [ ] Expired or already-used tokens show a helpful page
- [ ] Staff can be assigned to services and the change persists

---

## Phase 6 — Availability

**Learn:** `time` vs `timestamptz`; IANA time zones; storing local working hours but UTC instants; editing a
variable list of rows (replace-all inside a transaction).

**Build:**
- `src/lib/time.ts` helpers: business-local date + time → UTC instant, UTC → business-local display, start/end of a local day
- Weekly hours editor on `/team/[memberId]` (and "My availability" for staff): per weekday, add/remove ranges,
  copy Monday to all weekdays; validate no overlapping ranges
- Time off: add/remove ranges with date-time pickers; list upcoming

**Prompt:**
```
Phase 6. Teach me how time zones break apps and the rule "store UTC instants, store working hours as local times".
Build src/lib/time.ts with date-fns v4 and @date-fns/tz (check current docs) plus unit tests, then the weekly hours
editor (replace all rows for a member in one transaction) and the time-off form.
```

**Done when:**
- [ ] Changing your laptop's time zone doesn't change what the dashboard shows
- [ ] Overlapping ranges on the same day are rejected with a clear message
- [ ] `time.ts` has passing unit tests, including a date near midnight

---

## Phase 7 — Slot engine (test-driven)

**Learn:** writing a pure function first and testing it before any UI; interval overlap logic.

**Build:**
- Install Vitest now. Write tests **first** for `getAvailableSlots` (spec section 5): normal day, lunch break,
  buffer, existing booking, time off, min notice, booking window, past date, no hours, exact-fit last slot
- Implement `src/lib/slots.ts` until all tests pass
- `getAvailableSlotsForDate(businessId, serviceId, staffId | "any", date)` in `src/server/queries/slots.ts`:
  loads hours, time off and bookings in parallel, then calls the pure function

**Prompt:**
```
Phase 7. We'll do test-driven development. Help me set up Vitest and write the test cases for getAvailableSlots
from PROJECT_SPEC.md section 5 before any implementation. Then guide me through implementing it until the tests
pass, explaining the interval overlap logic. Finally write the server query that loads data and calls it.
```

**Done when:**
- [ ] At least 10 slot tests pass
- [ ] You can explain the overlap condition `aStart < bEnd && bStart < aEnd`

---

## Phase 8 — Public booking flow and the double-booking guarantee

**Learn:** public vs private routes; URL-driven multi-step flows with `searchParams`; Postgres exclusion constraints;
race conditions; catching specific Postgres errors; rate limiting.

**Build:**
- Custom migration: `btree_gist` extension + `bookings_no_overlap` exclusion constraint (spec section 4)
- `/b/[slug]`: business info, active services; `generateMetadata` for SEO; 404 for unknown slugs
- `/b/[slug]/book?service=&staff=&date=`: staff picker (incl. "any"), date strip/picker, slot buttons
  (each step updates the URL); `loading.tsx` while slots load
- `/b/[slug]/book/confirm?...&time=`: customer form → `createPublicBooking` action:
  re-check the slot server-side → transaction (upsert customer, insert booking with price snapshot + manage token,
  insert `created` event) → on `23P01` return "slot just taken" and show fresh slots → after commit send confirmation email
- Success page showing details and the manage link
- Rate limit the booking action (simple Postgres or in-memory limiter for now)

**Prompt:**
```
Phase 8. First explain race conditions and why an app-level "is this slot free?" check isn't enough.
Then write a custom Drizzle migration with btree_gist and the bookings_no_overlap exclusion constraint, and show me
how to prove it works in psql with two overlapping inserts. Then build the public booking pages with URL-driven
steps, and the createPublicBooking action with a transaction that handles error 23P01 gracefully.
```

**Done when:**
- [ ] Inserting two overlapping confirmed bookings in `psql` fails with the exclusion error
- [ ] Booking the same slot from two browser windows: one succeeds, the other sees "just taken"
- [ ] Confirmation email arrives with a working manage link

---

## Phase 9 — Customer self-service

**Learn:** capability-token links (no login); cancel/reschedule rules; audit events in `jsonb`.

**Build:**
- `/manage/[token]`: booking details in business time zone, business contact, cancel (with optional reason),
  reschedule (reuses the slot picker, excludes this booking's own time)
- Rules: no changes after the booking starts; cancellation cutoff (e.g. 2 hours before) from settings
- Each change writes a `booking_events` row (old/new times in `data`) in the same transaction; emails after commit

**Prompt:**
```
Phase 9. Explain capability tokens versus logins for customers. Build the manage page with cancel and reschedule,
reusing the slot picker. Reschedule must update the booking and write a booking_events row in one transaction,
and still rely on the exclusion constraint. Send emails after commit.
```

**Done when:**
- [ ] Reschedule and cancel work and appear in the booking's event history
- [ ] A cancelled slot becomes bookable again immediately
- [ ] Invalid tokens show a 404

---

## Phase 10 — Bookings dashboard and calendar

**Learn:** URL-state filters; dynamic `WHERE` building; pagination; querying a date range in a time zone;
optimistic updates; `generateMetadata`.

**Build:**
- `/bookings`: filters (date range, staff, service, status, search by customer), sort, pagination;
  staff see only their own
- `/bookings/[id]`: details, event timeline, actions (complete, no-show, cancel) with `useOptimistic` status badge
- `/calendar?view=day|week&date=&staff=`: columns per staff (day) or per day (week), bookings positioned by time,
  prev/next/today navigation
- `/bookings/new`: manual booking for walk-ins (source = manual), same transaction + constraint
- `/dashboard`: today's bookings, next booking, quick counts

**Prompt:**
```
Phase 10. Build the bookings list with Zod-parsed searchParams filters and pagination (show me the SQL),
then the booking detail page with optimistic status changes, then the day/week calendar. Explain how to query
"this week in the business time zone" correctly. Staff must only see their own bookings.
```

**Done when:**
- [ ] Filters are shareable via URL and survive back/forward
- [ ] Calendar shows bookings at the right local times
- [ ] A staff user can't open another staff member's booking by URL

---

## Phase 11 — Customers and analytics

**Learn:** joins and N+1; `COUNT`, `SUM`, `GROUP BY`, `FILTER (WHERE ...)`, `date_trunc` in a time zone,
`extract(hour ...)`; streaming widgets with `<Suspense>`; client-only charts.

**Build:**
- `/customers` with search and stats per customer (visits, last visit, total spent) in one query
- `/customers/[id]` with booking history and internal notes
- `/analytics`: bookings per week (12 weeks), revenue from completed bookings, top services, busiest hours heatmap or bar,
  no-show rate; date range selector; each widget its own async component inside `<Suspense>`

**Prompt:**
```
Phase 11. Teach me Postgres aggregates by writing the customers and analytics queries one at a time, raw SQL next to
the Drizzle version, including date_trunc in the business time zone. Then build the pages with each analytics widget
streamed in its own Suspense boundary and Recharts charts as client components.
```

**Done when:**
- [ ] Numbers match a manual count from seed data
- [ ] Weeks with zero bookings still show in the chart
- [ ] A slow widget doesn't block the others

---

## Phase 12 — Testing and CI

**Learn:** what to unit test vs e2e test; testing against a real test database; proving concurrency safety;
GitHub Actions with a Postgres service.

**Build:**
- Vitest: slots, time helpers, money, validation schemas
- Integration test: fire 5 concurrent `createPublicBooking` calls for the same slot → exactly 1 succeeds
- Playwright: owner onboarding → add service → set hours → customer books on `/b/[slug]` → owner sees it;
  staff isolation; business isolation
- `.github/workflows/ci.yml`: lint, typecheck, unit, migrate test DB, integration, e2e, build

**Prompt:**
```
Phase 12. Help me plan the test pyramid for BookNest. Then write the concurrency integration test against a real
test database, the Playwright flows from ROADMAP.md, and a GitHub Actions workflow with a Postgres 17 service.
```

**Done when:**
- [ ] CI is green on a pull request
- [ ] Removing the exclusion constraint makes the concurrency test fail

---

## Phase 13 — Production and deploy

**Learn:** serverless Postgres and connection pooling; running migrations safely; environments; email domain setup;
security headers; logging.

**Build:**
- Neon (prod branch + preview branches), pooled connection string for the app, direct one for migrations
- Vercel project, env vars per environment, Google OAuth for the production URL, Resend verified domain
- Migrations before the new version serves traffic (discuss CI step vs build step)
- Security headers in `next.config.ts`; Better Auth rate limiting; production rate limiter for public booking
- README with architecture diagram, double-booking explanation, slot algorithm, screenshots

**Prompt:**
```
Phase 13. Explain connection pooling and the options for running migrations on deploy. Walk me through deploying to
Vercel + Neon with preview and production environments, Resend domain setup, security headers and rate limiting,
then help me write a README that explains the architecture for interviews.
```

**Done when:**
- [ ] Production booking link works end to end with real emails
- [ ] Pull requests get preview deployments with their own database branch
- [ ] README is complete

---

## Phase 14 — Stretch goals (pick any)

1. **Reminders** — `GET /api/cron/reminders` (protected by `CRON_SECRET`, Vercel Cron), emails bookings starting in
   ~24 hours, records a `reminder_sent_at` so nothing is sent twice.
2. **Calendar feed** — `GET /api/calendar/[token]` returns `.ics` for a staff member's upcoming bookings.
3. **Deposits** — Razorpay or Stripe test mode; booking is `pending` until payment webhook confirms (update the constraint's WHERE clause).
4. **Cache Components** — enable `cacheComponents: true`; cache public business pages with `"use cache"` and a
   per-business `cacheTag`; call `updateTag` when services or settings change. Measure before/after.
5. **Drag to reschedule** in the calendar with dnd-kit and optimistic updates.
6. **Multiple businesses per user** with a switcher.

**Prompt:**
```
Phase 14: I want to build <stretch goal>. Explain the concept, list the steps, then build it with me one step at a time
following AGENTS.md.
```

# BookNest — Project Specification

A production-grade **appointment booking platform for small businesses** (salons, clinics, tutors, studios),
built with **Next.js 16 (App Router)** and **PostgreSQL**.

A business owner signs up, creates their business, adds services, staff and working hours, and shares a public
booking link (`booknest.app/b/glow-salon`). Customers pick a service, a staff member, a date and a free time slot,
and book **without creating an account**. They get a confirmation email with a link to cancel or reschedule.
The business manages everything from a dashboard with a calendar, bookings list, customers and analytics.

The goal is to **learn Next.js and Postgres properly** with problems real products have: multi-tenancy, roles,
time zones, double-booking prevention, transactions, public vs private pages, emails, testing, CI and deployment.

---

## 1. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16.x, App Router, React 19, TypeScript (strict) | Current major version |
| Styling | Tailwind CSS + shadcn/ui | Fast, accessible components you own |
| Database | PostgreSQL 17 — Docker locally, Neon in production | Real relational DB, serverless-friendly host |
| ORM | Drizzle ORM + drizzle-kit (migrations) | SQL-close and type-safe; custom SQL migrations when needed |
| Auth | Better Auth (email + password, Google OAuth) with the Drizzle adapter | Users live in your own Postgres |
| Validation | Zod | One schema validates forms, actions, search params and env vars |
| Dates & time zones | date-fns v4 + @date-fns/tz | Slot maths in the business's time zone |
| Email | Resend + React Email | Booking confirmations, invitations |
| Charts | Recharts (client component) | Analytics page |
| Testing | Vitest (unit), Playwright (end-to-end) | Industry standard |
| CI / Hosting | GitHub Actions, Vercel + Neon | Preview deploys per pull request |

Do **not** use Prisma, Mongoose, the `pages/` router, `getServerSideProps`, or `middleware.ts` (it's `proxy.ts` in Next.js 16).

---

## 2. Users and roles

| Who | Account? | Can do |
|---|---|---|
| **Owner** | Yes | Everything: business settings, services, team, all bookings, analytics, delete business |
| **Admin** | Yes (invited) | Everything except delete the business or change the owner |
| **Staff** | Yes (invited) | See and manage **their own** bookings, edit **their own** hours and time off |
| **Customer** | No | Book, view, cancel and reschedule their booking using a private link |

MVP: one business per user account. The schema still uses a `memberships` table so multi-business support can come later.

---

## 3. Features

### Must have (MVP)
1. **Auth** — sign up, sign in, sign out (email/password + Google). Protected dashboard.
2. **Onboarding** — after first sign-up: business name, unique URL slug, time zone, phone, address.
3. **Services** — CRUD: name, description, duration, price, buffer time after, active/inactive.
4. **Team** — invite by email (role admin or staff), accept invite via link, remove member, assign services to staff.
5. **Availability** — weekly working hours per staff member (multiple ranges per day, e.g. 10:00–13:00 and 14:00–19:00)
   and time off (date-time ranges).
6. **Public booking page** `/b/[slug]` — business info and services; booking flow:
   service → staff (or "any available") → date → free slots → customer details → confirm.
   Respects minimum notice (e.g. 2 hours) and booking window (e.g. 30 days ahead).
7. **No double bookings — guaranteed by Postgres**, not just by app code (exclusion constraint, see section 4).
   If two customers grab the same slot at the same moment, one succeeds and the other gets a friendly "just taken" message.
8. **Customer self-service** `/manage/[token]` — view, cancel, reschedule (same rules as booking).
9. **Bookings dashboard** — day and week calendar view, list view with filters (date range, staff, service, status),
   mark as completed / no-show, cancel with reason, manual booking for walk-ins and phone calls.
10. **Customers** — auto-created from bookings (unique per business by email), list with search, history per customer.
11. **Emails** — booking confirmation (with manage link), cancellation, staff invitation.
12. **Analytics** — bookings per week, revenue (completed bookings), top services, busiest hours, no-show rate.
13. **Settings** — business profile, booking rules (notice, window, slot interval), delete business.

### Production qualities (required)
- **Tenant isolation:** every query is scoped to the current user's business. Staff only see their own bookings.
- All times stored in UTC (`timestamptz`); shown in the **business's** time zone everywhere.
- Server-side Zod validation for every input (forms, actions, search params, route handlers, env vars).
- Public pages are fast (business info and services can be cached); slot lists are always fresh.
- Loading, empty, error and 404 states everywhere; accessible forms and keyboard-usable booking flow.
- Versioned migrations; seed script; unit + e2e tests; CI; preview deployments; no secrets in git or client code.
- Rate limiting on the public booking endpoint and auth.

### Stretch goals
- Reminder emails 24 hours before (daily/hourly cron Route Handler).
- Calendar feed (`.ics`) per staff member to subscribe from Google Calendar.
- Online payment for deposits (Razorpay or Stripe test mode).
- Cache Components (`cacheComponents: true`, `"use cache"`, `cacheTag`, `updateTag`) for public pages.
- Drag-to-reschedule in the calendar.
- Multiple businesses per user with a business switcher.

---

## 4. Data model (PostgreSQL via Drizzle)

Auth tables (`user`, `session`, `account`, `verification`) are generated by Better Auth's CLI for Drizzle.
All ids are `uuid` (`gen_random_uuid()`), timestamps `timestamptz`, money in **paise as integers**.

### Enums
- `member_role`: owner, admin, staff
- `booking_status`: confirmed, cancelled, completed, no_show
- `booking_source`: online, manual

### Tables

**businesses**
| column | type | notes |
|---|---|---|
| id | uuid PK | |
| name | text not null | |
| slug | text not null **unique** | used in public URL; lowercase, a–z 0–9 and dashes |
| timezone | text not null | IANA, e.g. `Asia/Kolkata` |
| phone, address, description | text | |
| min_notice_minutes | integer default 120 | |
| booking_window_days | integer default 30 | |
| slot_interval_minutes | integer default 15 | 5, 10, 15, 30 or 60 |
| created_at / updated_at | timestamptz | |

**memberships**
| column | type | notes |
|---|---|---|
| id | uuid PK | |
| business_id | uuid FK → businesses, cascade | |
| user_id | text FK → user, cascade | |
| role | member_role not null | |
| display_name | text not null | shown to customers |
| is_bookable | boolean default true | owner may not take bookings |
Unique: `(business_id, user_id)`. Partial unique index: one `owner` per business.

**invitations** — `id`, `business_id`, `email`, `role` (admin/staff), `token` (unique, random),
`invited_by` (membership id), `expires_at`, `accepted_at`, `created_at`.

**services**
| column | type | notes |
|---|---|---|
| id | uuid PK | |
| business_id | uuid FK, cascade | |
| name | text not null | |
| description | text | |
| duration_minutes | integer not null | check 5–480 |
| buffer_minutes | integer default 0 | cleanup time after |
| price_paise | integer not null default 0 | check ≥ 0 |
| is_active | boolean default true | |
| sort_order | integer default 0 | |
| created_at / updated_at | timestamptz | |

**staff_services** — `membership_id`, `service_id`; composite PK; both cascade. (Which staff can do which service.)

**weekly_hours**
| column | type | notes |
|---|---|---|
| id | uuid PK | |
| membership_id | uuid FK, cascade | |
| weekday | smallint | 0 = Sunday … 6 = Saturday, check 0–6 |
| start_time | time | local time in business time zone |
| end_time | time | check `start_time < end_time` |

**time_off** — `id`, `membership_id`, `starts_at`, `ends_at` (check `starts_at < ends_at`), `reason`.

**customers**
| column | type | notes |
|---|---|---|
| id | uuid PK | |
| business_id | uuid FK, cascade | |
| name | text not null | |
| email | text not null | |
| phone | text | |
| notes | text | internal |
| created_at | timestamptz | |
Unique: `(business_id, lower(email))`.

**bookings**
| column | type | notes |
|---|---|---|
| id | uuid PK | |
| business_id | uuid FK, cascade | |
| service_id | uuid FK, restrict | |
| membership_id | uuid FK, restrict | the staff member |
| customer_id | uuid FK, restrict | |
| starts_at | timestamptz not null | |
| ends_at | timestamptz not null | starts_at + duration |
| blocked_until | timestamptz not null | ends_at + buffer — used for overlap checks |
| status | booking_status default 'confirmed' | |
| source | booking_source default 'online' | |
| price_paise | integer not null | **snapshot** of the price at booking time |
| customer_notes | text | |
| cancel_reason | text | |
| manage_token | text not null unique | random, for the customer's private link |
| cancelled_at | timestamptz | |
| created_at / updated_at | timestamptz | |

**The double-booking guarantee** (custom SQL migration, needs the `btree_gist` extension):
```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE bookings ADD CONSTRAINT bookings_no_overlap
  EXCLUDE USING gist (
    membership_id WITH =,
    tstzrange(starts_at, blocked_until, '[)') WITH &&
  ) WHERE (status = 'confirmed');
```
Postgres itself rejects any confirmed booking that overlaps another confirmed booking for the same staff member,
even under concurrent requests. The app catches error code `23P01` and shows "This slot was just taken".

Indexes: `bookings (business_id, starts_at)`, `bookings (membership_id, starts_at)`, `bookings (customer_id)`,
`weekly_hours (membership_id, weekday)`, `time_off (membership_id, starts_at)`.

**booking_events** (audit trail) — `id`, `booking_id`, `type` (created, rescheduled, cancelled, completed, no_show),
`actor` (`customer` or a membership id), `data` jsonb (e.g. old/new times), `created_at`.
Written in the same transaction as the change.

### Relationships
- business 1—N memberships, invitations, services, customers, bookings
- membership N—N services (staff_services); membership 1—N weekly_hours, time_off, bookings
- customer 1—N bookings; booking 1—N booking_events

---

## 5. Slot generation (core business logic)

A **pure function** in `src/lib/slots.ts` (no database calls — easy to unit test):

```
getAvailableSlots({
  date,                 // "2026-12-24" in the business time zone
  timezone,             // "Asia/Kolkata"
  service,              // { durationMinutes, bufferMinutes }
  weeklyHours,          // staff's ranges for that weekday
  timeOff,              // ranges overlapping that date
  bookings,             // confirmed bookings overlapping that date (starts_at, blocked_until)
  slotIntervalMinutes,
  minNoticeMinutes,
  now,                  // injected for testability
}) → Array<{ startsAt: Date, endsAt: Date }>   // UTC instants
```

Rules: a slot is valid if `[start, start + duration + buffer)` fits inside a working range, doesn't overlap time off
or another booking's `[starts_at, blocked_until)`, is at least `minNotice` after `now`, and is within the booking window.
For "any available staff", merge slots across eligible staff and pick the staff member when the customer confirms.
Must handle: ranges split by lunch, buffers, a day with no hours, a past date, the last slot that fits exactly.

---

## 6. Routes

```
src/app/
  (marketing)/page.tsx                     /                       landing page
  (auth)/sign-in/page.tsx, sign-up/page.tsx
  onboarding/page.tsx                      /onboarding             create business (signed in, no business yet)
  invite/[token]/page.tsx                  /invite/:token          accept invitation
  (dashboard)/layout.tsx                   sidebar shell; requires membership
  (dashboard)/dashboard/page.tsx           today's bookings, quick stats
  (dashboard)/calendar/page.tsx            ?view=day|week&date=YYYY-MM-DD&staff=
  (dashboard)/bookings/page.tsx            list + filters + pagination
  (dashboard)/bookings/new/page.tsx        manual booking
  (dashboard)/bookings/[id]/page.tsx       detail, events timeline, actions
  (dashboard)/services/...                 list, new, [id]/edit
  (dashboard)/team/page.tsx                members + invitations
  (dashboard)/team/[memberId]/page.tsx     hours, time off, assigned services
  (dashboard)/customers/page.tsx, customers/[id]/page.tsx
  (dashboard)/analytics/page.tsx
  (dashboard)/settings/page.tsx
  b/[slug]/page.tsx                        /b/:slug                public business page + services
  b/[slug]/book/page.tsx                   ?service=&staff=&date=  booking flow (state in URL)
  b/[slug]/book/confirm/page.tsx           customer details form
  manage/[token]/page.tsx                  /manage/:token          customer view / cancel / reschedule
  api/auth/[...all]/route.ts               Better Auth handler
  api/cron/reminders/route.ts              (stretch)
  api/calendar/[token]/route.ts            (stretch) .ics feed
src/proxy.ts                               optimistic redirects for signed-out users
```

---

## 7. Architecture

```
src/
  app/                     routes only
  components/              ui/ (shadcn) + feature folders (booking/, calendar/, services/ ...)
  db/
    index.ts               Drizzle client (server-only)
    schema/                one file per area + auth schema
    migrations/            generated + custom SQL, committed
    seed.ts                demo business, 3 staff, 6 services, 2 weeks of bookings
  server/
    auth.ts                Better Auth instance
    session.ts             getSession(), requireUser(), requireMembership({ roles? })
    queries/               reads — all scoped by businessId (and membershipId for staff)
    actions/               Server Actions: validate → authorize → mutate (transaction) → revalidate
    email/                 Resend client + React Email templates
  lib/
    slots.ts               pure slot generation
    time.ts                time zone helpers (format in business tz, local date ↔ UTC)
    validations/           Zod schemas
    money.ts               paise ↔ display (Intl.NumberFormat 'en-IN', INR)
    auth-client.ts
  env.ts                   Zod-validated env vars
```

1. Server Components by default; `"use client"` only for interactive leaves (date picker, slot buttons, calendar drag, charts).
2. `requireMembership()` returns `{ user, membership, business }`. Every query/action uses `business.id` from it —
   **never** a business id sent from the browser.
3. Staff-role checks happen in actions and queries, not just by hiding buttons.
4. Public pages (`/b/...`, `/manage/...`) use separate query functions that only expose safe fields.
5. Booking creation runs in one transaction: upsert customer → insert booking → insert event; on `23P01` return "slot taken".
   Emails are sent **after** the transaction commits.
6. Next.js 16: `params`, `searchParams`, `cookies()`, `headers()` are async.

---

## 8. Environment variables

```
DATABASE_URL=postgres://postgres:postgres@localhost:5432/booknest
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
RESEND_API_KEY=
EMAIL_FROM="BookNest <bookings@yourdomain.com>"
NEXT_PUBLIC_APP_URL=http://localhost:3000
CRON_SECRET=                  # stretch
```

---

## 9. Definition of done
- [ ] An owner can onboard, add services and two staff, set hours, and share a booking link.
- [ ] A customer can book, receive an email, then cancel or reschedule from the link.
- [ ] Two simultaneous requests for the same slot: exactly one succeeds (proved by a test).
- [ ] Staff can't see other staff's bookings; one business can never see another's data (e2e tests).
- [ ] Times display correctly in the business time zone even when your laptop is set to another one.
- [ ] Lint, typecheck, unit tests, e2e tests and build pass in CI; deployed on Vercel + Neon.
- [ ] README explains setup, architecture, the double-booking design and the slot algorithm.

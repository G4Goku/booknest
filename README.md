# BookNest

Online appointment booking for small businesses such as salons, clinics and tutors.

A business sets up its services, team and working hours. Customers book on its public page
without an account, and change or cancel from a private link in their email. Two people can
never book the same person at the same time: PostgreSQL itself refuses it.

Built with Next.js 16 (App Router), React 19, TypeScript, PostgreSQL 17, Drizzle ORM, Better Auth,
Tailwind CSS and shadcn/ui.

| Booking page | Calendar | Analytics |
|---|---|---|
| ![Choosing a day and time](docs/booking.png) | ![A day in the calendar](docs/calendar.png) | ![Bookings and revenue per week](docs/analytics.png) |

## What it does

- **Booking page** at `/b/your-business`: service, person (or anyone who is free), day, time, details.
- **Private link** at `/manage/...`: the customer can move or cancel their booking until a cutoff.
- **Dashboard**: calendar, bookings with filters, walk-in bookings, customers with notes, analytics.
- **Team**: invite people by email as admin or staff. Staff only see their own bookings.
- **Availability**: weekly hours with breaks, and time off.
- **Rules**: shortest notice, how far ahead, time between start times, latest change.

## Run it locally

You need Node.js 20.12 or later, and Docker (or your own PostgreSQL 17).

```bash
npm install
cp .env.example .env        # then fill in BETTER_AUTH_SECRET; the file says how
docker compose up -d
npm run db:migrate
npm run db:seed             # optional: a demo business with six weeks of bookings
npm run dev
```

Open http://localhost:3000. After seeding, sign in as `priya.demo@example.com` with the password
`demo-password`, or book as a customer at http://localhost:3000/b/glow-demo.

Without a `RESEND_API_KEY`, emails are printed in the terminal instead of sent.

If port 5432 is already taken, set `POSTGRES_PORT=5433` in `.env` and use the same port in `DATABASE_URL`.

## How it's built

```mermaid
flowchart LR
  customer([Customer]) --> public["Public pages<br>/b and /manage"]
  team([Owner, admin, staff]) --> dashboard["Dashboard pages"]
  subgraph next["Next.js on the server"]
    public --> queries["Queries<br>src/server/queries"]
    dashboard --> queries
    public --> actions["Server Actions<br>src/server/actions"]
    dashboard --> actions
    actions --> slots["Slot function<br>src/lib/slots.ts"]
    queries --> slots
  end
  queries --> db[(PostgreSQL)]
  actions --> db
  actions --> email["Resend"]
```

Pages are Server Components that read from the database directly, so there is no separate API.
Changes go through Server Actions. Each one checks the input, then who is asking, then whether the
record belongs to their business.

### No double bookings

Checking for a free time and then saving isn't enough: two requests can both check before either
saves. So the rule is in the database, as an exclusion constraint:

```sql
EXCLUDE USING gist (
  membership_id WITH =,
  tstzrange(starts_at, blocked_until, '[)') WITH &&
) WHERE (status = 'confirmed')
```

In words: no two confirmed bookings for the same person may have overlapping times.
`blocked_until` includes the gap after a service, and `[)` lets one booking start exactly when
another ends. The losing customer gets error `23P01`, which the app turns into "This time isn't free
any more" with the times that are left.

The constraint alone has a catch. To check it, Postgres adds the row first and then waits for other
unfinished rows at that time, so several inserts at once can wait for each other and end in a
deadlock. Each booking therefore locks the staff member's row first, which puts them in a queue.
The [integration tests](tests/integration/booking.test.ts) send five bookings at once and expect
exactly one to succeed. Without the constraint, they fail.

### Finding free times

[`getAvailableSlots`](src/lib/slots.ts) is a pure function: no database, and the current time is a
parameter, so every rule has a fast unit test. For one day it takes each person's weekly hours in
the business's time zone, removes bookings, gaps and time off, and keeps the starts where the whole
service fits and the booking rules allow it.

### Time

Every moment is stored as `timestamptz` and shown in the business's time zone, whatever the time
zone of the server or the browser. Weekly hours are local clock times, so 10:00 stays 10:00 when the
clocks change. All conversions are in [`src/lib/time.ts`](src/lib/time.ts).

### Keeping businesses apart

The business always comes from the signed-in user's membership, never from the browser. Queries on
bookings start from one filter, [`visibleBookings`](src/server/booking-scope.ts), which also limits
staff to their own. A record from another business looks the same as one that doesn't exist.

## Tests

| Command | What it checks | Needs |
|---|---|---|
| `npm test` | Free times, time zones, money, validation | Nothing |
| `npm run test:integration` | Simultaneous bookings, moves and permissions against a real database | PostgreSQL |
| `npm run test:e2e` | The whole journey, and staff and business isolation, in a browser | PostgreSQL. Not on Windows: `npx playwright install chromium` first |

The last two make their own database with `_test` after the name, and delete it at the start of every
run. Run them one at a time. GitHub Actions runs everything for each pull request.

To test by hand, follow the [manual test guide](docs/manual-testing.md).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build, and run it |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm run format` / `npm run format:check` | Prettier |
| `npm run db:generate` | Create a SQL migration from schema changes |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Create the demo business again (local database only) |
| `npm run db:studio` | Browse the database |
| `npm run email:dev` | Preview emails on port 3001 |

## Deploy (Vercel and Neon)

1. Create a Neon project with PostgreSQL 17, and connect it to a Vercel project through Neon's
   integration with preview branches on. That sets `DATABASE_URL` (pooled, for the app) and
   `DATABASE_URL_UNPOOLED` (direct, for migrations), and gives each pull request its own database.
2. In Vercel, set `BETTER_AUTH_SECRET` (a new one, not your local one). For production also set
   `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` to the real address. Previews work out their own.
3. In Resend, verify your domain, then set `RESEND_API_KEY` and `EMAIL_FROM`.
4. Push. Vercel runs the `vercel-build` script, which applies migrations before it builds. If a
   migration fails, the deploy stops and the old version keeps running.

The old version also keeps running for a minute after a migration. So don't remove or rename a column
in the same deploy as the code that stops using it: do that in the next one.

## Known limits

- One business per account.
- Working hours can't go past midnight.
- Every customer needs an email address, including walk-ins.
- Sign-in is by email and password. Google sign-in isn't built.

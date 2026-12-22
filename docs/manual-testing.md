# Manual test guide

Checks BookNest by hand, from the database connection to the last screen. Work from top to bottom:
later parts use data from earlier ones. Tick each box when you see the expected result.

You need Node.js 20.12 or later, and PostgreSQL 17 (your own, or through Docker). Commands are for
PowerShell.

- [Part A: Connections](#part-a-connections)
- [Part B: The full journey](#part-b-the-full-journey)
- [Part C: Permissions](#part-c-permissions)
- [Part D: Demo data and restart](#part-d-demo-data-and-restart)
- [Part E: Automated tests](#part-e-automated-tests)
- [If something fails](#if-something-fails)

## Part A: Connections

### 1. Log in to PostgreSQL

With PostgreSQL installed on Windows, use the password you chose when you installed it:

```powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -U postgres -d booknest
```

With Docker:

```powershell
docker compose up -d
docker compose exec postgres psql -U postgres -d booknest
```

- [ ] The prompt changes to `booknest=#`. Keep this window open for the database checks below.

If it says `database "booknest" does not exist`, create it and try again:

```powershell
& "C:\Program Files\PostgreSQL\17\bin\createdb.exe" -h localhost -U postgres booknest
```

### 2. Use the same password in `.env`

If there is no `.env` yet, copy `.env.example` to `.env` and fill in `BETTER_AUTH_SECRET`; the file
says how. Then set the database address:

```
DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/booknest
```

With Docker, the password is `postgres`. Special characters must be encoded: `@` is `%40`, `#` is
`%23`, `/` is `%2F` and `%` is `%25`.

### 3. Start the app

Open a **new** terminal in the project folder. A `DATABASE_URL` set in a terminal overrides `.env`,
so first make sure there isn't one:

```powershell
$env:DATABASE_URL
```

- [ ] It prints nothing.

```powershell
npm install
npm run db:migrate
npm run dev
```

- [ ] There is no password error, and http://localhost:3000 opens.

### 4. Check the tables

In the `psql` window:

```sql
\dt
select count(*) from drizzle.__drizzle_migrations;
select conname from pg_constraint where conname = 'bookings_no_overlap';
```

- [ ] There are 16 tables and 12 migrations. (Later migrations raise these numbers.)
- [ ] `bookings_no_overlap` is listed. This is the rule that stops double bookings.

### 5. Check that the app uses this database

Create an account at http://localhost:3000/sign-up with a new email address, then run:

```sql
select email, created_at from "user" order by created_at desc limit 3;
```

- [ ] The new address is first. If it's missing, the app is using a different database.

### 6. Check where emails go

Without a `RESEND_API_KEY` in `.env`, emails are printed in the `npm run dev` terminal, and this
guide assumes that. With a key they are really sent. Until you verify a domain in Resend, it only
delivers to your own Resend account's address.

## Part B: The full journey

Use a normal window as the owner, signed in with the account from Part A, and a private window as
the customer.

### Set up the business (owner)

- [ ] **Business:** fill in the "Set up your business" page and choose **Create business**. The
      dashboard opens and shows your booking link.
- [ ] **Services:** add "Haircut", 60 minutes, ₹499.50. It appears in the list.
- [ ] **Team:** open your own name, tick Haircut and save. You see "Changes saved".
- [ ] **My availability:** add hours for every day, 10:00 to 18:00, and save. You see "Hours saved".

### Book, move and cancel (customer)

- [ ] **Book:** open the booking link and book tomorrow at 11:00 am. You see "You're booked", and an
      email appears in the terminal.
- [ ] **Same time twice:** open tomorrow at 2:00 pm in two private tabs, fill in both forms, then
      submit both. One is booked. The other says "2:00 pm isn't free any more".
- [ ] **Move:** open the `/manage/...` link of the 11:00 am booking and choose **Change the time**.
      The page shows the new time, and a second email appears.
- [ ] **Cancel:** on the same page, choose **Cancel booking**. The page says it's cancelled, and the
      time can be booked again.

### Run the day (owner)

- [ ] **Bookings:** both bookings are listed, and the first is marked Cancelled.
- [ ] **Calendar:** the 2:00 pm booking is on tomorrow.
- [ ] **Outcome:** use **Add booking** for a time earlier today, open it and choose **Mark as
      completed**. Its status is Completed.
- [ ] **Overlap:** use **Add booking** for tomorrow at 2:00 pm. It's refused, and what you typed is
      still there.
- [ ] **Customers:** open a customer, save a note and refresh. The note is still there.
- [ ] **Settings:** set "Shortest notice" to 1 day and save. The booking page has no times left
      today. Set it back afterwards.

### Check what was saved

```sql
select status, source, starts_at, price_paise from bookings order by created_at desc limit 5;
select type, actor, created_at from booking_events order by created_at desc limit 10;
```

- [ ] `price_paise` is `49950`: money is stored in paise, not rupees.
- [ ] The events include `created`, `rescheduled`, `cancelled` and `completed`.

## Part C: Permissions

- [ ] **Signed out:** open `/dashboard` in a private window. You go to the sign-in page.
- [ ] **Staff:** in Team, invite a second address as staff. Copy the link from the terminal and
      accept it in a private window. This person only sees their own bookings, and `/analytics` and
      `/settings` say "Page not found".
- [ ] **Another business:** as the owner, open a booking and copy its address (`/bookings/...`).
      In a new private window, create a third account and its own business, then open that address.
      It says "Page not found".

## Part D: Demo data and restart

```powershell
npm run db:seed
```

This adds a demo business, or replaces it if it's already there. Other businesses don't change.

- [ ] Sign in as `priya.demo@example.com` with the password `demo-password`. Analytics shows several
      weeks of bookings and revenue.
- [ ] Stop the app with Ctrl+C and run `npm run dev` again. All bookings are still there.

## Part E: Automated tests

Run these one at a time:

```powershell
npm test
npm run test:integration
npm run test:e2e
```

- [ ] All tests pass.

The last two use a separate database with `_test` after the name, so your data is safe.

## If something fails

| You see | Likely cause |
|---|---|
| `password authentication failed` | Wrong password in `.env`, or an old `DATABASE_URL` in that terminal |
| `ECONNREFUSED` on port 5432 | PostgreSQL is stopped. On Windows, start the `postgresql-x64-17` service |
| `relation "..." does not exist` | Migrations are missing: run `npm run db:migrate` |
| `Invalid environment variables` | The message names the variable in `.env` to fix |
| No times on the booking page | The service isn't ticked in Team, there are no hours that day, or "Shortest notice" is too long |
| "Too many tries" when booking | More than 20 tries in ten minutes. Wait, then try again |

## Not covered here

- Real email delivery, which needs a Resend key.
- The live site. See [Deploy](../README.md#deploy-vercel-and-neon) in the README.

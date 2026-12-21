import "../../load-env"; // must stay first: src/env.ts reads process.env when it is imported

import { randomUUID } from "node:crypto";

import { hashPassword } from "better-auth/crypto";
import { eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import {
  account,
  bookingEvents,
  bookings,
  businesses,
  customers,
  memberships,
  services,
  staffServices,
  user,
  weeklyHours,
} from "@/db/schema";
import {
  CUSTOMER_NAMES,
  PASSWORD,
  PEOPLE,
  SERVICES,
  SLUG,
  TIME_ZONE,
} from "@/db/seed-data";
import { env } from "@/env";
import { addDays, getWeekday, toInstant, toLocalDate } from "@/lib/time";
import { createToken } from "@/server/tokens";

// Fills your own database with a demo business. Run it again to start fresh: it only
// replaces the demo business and its people, never anything else.
//
// `npm run db:seed` runs this with --conditions=react-server. Without that, the
// "server-only" package stops every script outside Next.js.

const DAYS_BACK = 35;
const DAYS_AHEAD = 7;
const SHIFTS = [
  { from: 10 * 60, to: 13 * 60 },
  { from: 14 * 60, to: 19 * 60 },
];

/** Random-looking, but the same every time, so two runs give the same numbers. */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

const random = createRandom(2026);
const pick = <Item>(items: readonly Item[]) =>
  items[Math.floor(random() * items.length)];
const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

async function seed() {
  const { hostname } = new URL(env.DATABASE_URL);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(hostname)) {
    throw new Error(
      `DATABASE_URL points to ${hostname}. This script only runs on your own computer.`,
    );
  }

  const password = await hashPassword(PASSWORD);

  await db.transaction(async (tx) => {
    await removeOldDemo(tx);

    const people = PEOPLE.map((person) => ({
      ...person,
      userId: randomUUID(),
      membershipId: randomUUID(),
    }));
    await tx.insert(user).values(
      people.map(({ userId, name, email }) => ({
        id: userId,
        name,
        email,
        emailVerified: true,
      })),
    );
    await tx.insert(account).values(
      people.map(({ userId }) => ({
        id: randomUUID(),
        accountId: userId,
        providerId: "credential",
        userId,
        password,
      })),
    );

    const [business] = await tx
      .insert(businesses)
      .values({
        name: "Glow Demo Salon",
        slug: SLUG,
        timezone: TIME_ZONE,
        phone: "+91 98765 43210",
        address: "12 Car Street, Madurai",
        description: "Hair, skin and nails. A demo business with made-up data.",
      })
      .returning({ id: businesses.id });
    const businessId = business.id;

    await tx.insert(memberships).values(
      people.map(({ membershipId, userId, role, name }) => ({
        id: membershipId,
        businessId,
        userId,
        role,
        displayName: name,
      })),
    );
    // Monday to Saturday, with a lunch break.
    await tx.insert(weeklyHours).values(
      people.flatMap(({ membershipId }) =>
        [1, 2, 3, 4, 5, 6].flatMap((weekday) =>
          SHIFTS.map(({ from, to }) => ({
            membershipId,
            weekday,
            startTime: clock(from),
            endTime: clock(to),
          })),
        ),
      ),
    );

    const savedServices = await tx
      .insert(services)
      .values(
        SERVICES.map((service, sortOrder) => ({
          ...service,
          businessId,
          sortOrder,
        })),
      )
      .returning();
    const does = people.flatMap(({ membershipId, serviceNames }) =>
      savedServices
        .filter(({ name }) => serviceNames.includes(name))
        .map((service) => ({ membershipId, service })),
    );
    await tx.insert(staffServices).values(
      does.map(({ membershipId, service }) => ({
        membershipId,
        serviceId: service.id,
      })),
    );

    const rows = people.flatMap(({ membershipId }) =>
      makeBookings(
        membershipId,
        does
          .filter((row) => row.membershipId === membershipId)
          .map(({ service }) => service),
      ),
    );

    // Only save customers who have a booking, like the app does.
    const customerIds = new Map(
      [...new Set(rows.map(({ customer }) => customer))].map((name) => [
        name,
        randomUUID(),
      ]),
    );
    await tx.insert(customers).values(
      [...customerIds].map(([name, id], index) => ({
        id,
        businessId,
        name,
        email: `${name.toLowerCase().replace(" ", ".")}@example.com`,
        phone: `+91 90000 ${String(10_000 + index)}`,
      })),
    );
    await tx.insert(bookings).values(
      rows.map(({ customer, ...row }) => ({
        ...row,
        businessId,
        customerId: customerIds.get(customer)!,
      })),
    );
    await tx.insert(bookingEvents).values(
      rows.flatMap(({ id, status, createdAt, endsAt, membershipId }) => [
        {
          bookingId: id,
          type: "created" as const,
          actor: "customer",
          createdAt,
        },
        ...(status === "confirmed"
          ? []
          : [
              {
                bookingId: id,
                type: status,
                actor: status === "cancelled" ? "customer" : membershipId,
                // Cancelled some time before it started, or marked after it ended.
                createdAt:
                  status === "cancelled"
                    ? new Date(createdAt.getTime() + 60 * 60_000)
                    : endsAt,
              },
            ]),
      ]),
    );

    console.log(
      `Added ${rows.length} bookings, ${customerIds.size} customers, ${savedServices.length} services and ${people.length} people.`,
    );
  });

  console.log(`\nBooking page: ${env.NEXT_PUBLIC_APP_URL}/b/${SLUG}`);
  console.log(`Sign in with one of these, password "${PASSWORD}":`);
  for (const { email, role } of PEOPLE) console.log(`  ${email} (${role})`);
}

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function removeOldDemo(tx: Transaction) {
  const old = await tx.query.businesses.findFirst({
    columns: { id: true },
    where: eq(businesses.slug, SLUG),
    with: { memberships: { with: { user: { columns: { email: true } } } } },
  });
  const owner = old?.memberships.find(({ role }) => role === "owner");
  if (old && owner?.user.email !== PEOPLE[0].email) {
    throw new Error(`Someone else's business already uses the link ${SLUG}.`);
  }
  if (old) {
    await tx.delete(bookings).where(eq(bookings.businessId, old.id));
    await tx.delete(businesses).where(eq(businesses.id, old.id));
  }
  await tx.delete(user).where(
    inArray(
      user.email,
      PEOPLE.map(({ email }) => email),
    ),
  );
}

/** Walks through someone's working days and fills them, with gaps, never overlapping. */
function makeBookings(
  membershipId: string,
  canDo: (typeof services.$inferSelect)[],
) {
  const now = new Date();
  const today = toLocalDate(now, TIME_ZONE);
  const rows: (Omit<
    typeof bookings.$inferInsert,
    "businessId" | "customerId" | "id" | "createdAt" | "status"
  > & {
    id: string;
    createdAt: Date;
    status: (typeof bookings.$inferSelect)["status"];
    customer: string;
  })[] = [];

  for (let offset = -DAYS_BACK; offset <= DAYS_AHEAD; offset++) {
    const date = addDays(today, offset);
    if (getWeekday(date) === 0) continue; // closed on Sunday

    for (const { from, to } of SHIFTS) {
      let cursor = from;
      while (cursor < to) {
        cursor += pick([0, 15, 30, 60, 90]);
        const service = pick(canDo);
        const blocked = service.durationMinutes + service.bufferMinutes;
        if (cursor + blocked > to) break;

        const startsAt = toInstant(date, clock(cursor), TIME_ZONE);
        const after = (minutes: number) =>
          new Date(startsAt.getTime() + minutes * 60_000);
        const endsAt = after(service.durationMinutes);
        const status = pickStatus(endsAt, now, date === today);
        const createdAt = new Date(
          Math.min(startsAt.getTime(), now.getTime()) -
            Math.ceil(random() * 6 * 24) * 60 * 60_000,
        );
        rows.push({
          id: randomUUID(),
          membershipId,
          serviceId: service.id,
          startsAt,
          endsAt,
          blockedUntil: after(blocked),
          status,
          source: random() < 0.8 ? "online" : "manual",
          pricePaise: service.pricePaise,
          manageToken: createToken().token,
          cancelledAt:
            status === "cancelled"
              ? new Date(createdAt.getTime() + 60 * 60_000)
              : null,
          createdAt,
          customer: pick(CUSTOMER_NAMES),
        });
        cursor += blocked;
      }
    }
  }
  return rows;
}

function pickStatus(endsAt: Date, now: Date, isToday: boolean) {
  // Today's bookings stay confirmed, so there is something to mark as completed.
  if (endsAt > now || isToday) return "confirmed";
  const luck = random();
  return luck < 0.82 ? "completed" : luck < 0.91 ? "no_show" : "cancelled";
}

seed()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  // The open connection pool would keep the script running.
  .finally(() => db.$client.end());

import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it, vi } from "vitest";

import { db } from "@/db";
import { bookingEvents, bookings, customers } from "@/db/schema";
import { ANY_STAFF } from "@/lib/validations/booking";
import { createPublicBooking } from "@/server/actions/public-bookings";
import { moveBooking, saveBooking } from "@/server/bookings";
import { getBooking } from "@/server/queries/bookings";

import { createSalon, inThreeDays } from "./factory";

// Everything here is real, including Postgres. Only what needs a running Next.js
// server is replaced.
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  // Like the real ones, these stop the action by throwing.
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`);
  },
  notFound: () => {
    throw new Error("not found");
  },
}));
vi.mock("@/server/email/send-booking-email", () => ({
  sendBookingEmail: async () => true,
}));
vi.mock("@/server/rate-limit", () => ({ isRateLimited: async () => false }));

type Salon = Awaited<ReturnType<typeof createSalon>>;

/** Books like a customer would, and returns the address they are sent to. */
async function book(
  { business, service }: Salon,
  startsAt: Date,
  customer: number,
  staffId: string = ANY_STAFF,
) {
  const form = new FormData();
  form.set("name", `Customer ${customer}`);
  form.set("email", `customer${customer}@example.com`);
  try {
    const result = await createPublicBooking(
      {
        slug: business.slug,
        serviceId: service.id,
        staffId,
        startsAt: startsAt.toISOString(),
      },
      null,
      form,
    );
    return JSON.stringify(result);
  } catch (error) {
    return (error as Error).message;
  }
}

const findBookings = ({ business }: Salon) =>
  db.select().from(bookings).where(eq(bookings.businessId, business.id));

afterAll(() => db.$client.end());

describe("booking the same time at the same moment", () => {
  it("gives it to exactly one of five customers", async () => {
    const salon = await createSalon();
    const results = await Promise.all(
      [1, 2, 3, 4, 5].map((n) => book(salon, inThreeDays("11:00"), n)),
    );

    expect(results.filter((url) => url.includes("/manage/"))).toHaveLength(1);
    expect(results.filter((url) => url.includes("taken="))).toHaveLength(4);

    const saved = await findBookings(salon);
    expect(saved).toHaveLength(1);
    // The four that failed left nothing behind, not even a customer.
    const people = await db
      .select()
      .from(customers)
      .where(eq(customers.businessId, salon.business.id));
    expect(people).toHaveLength(1);
    const events = await db
      .select()
      .from(bookingEvents)
      .where(eq(bookingEvents.bookingId, saved[0].id));
    expect(events.map(({ type }) => type)).toEqual(["created"]);
  });

  it("uses everyone who is free when the customer doesn't choose", async () => {
    const salon = await createSalon({ staff: 2 });
    await Promise.all(
      [1, 2, 3, 4, 5].map((n) => book(salon, inThreeDays("11:00"), n)),
    );

    const saved = await findBookings(salon);
    expect(new Set(saved.map(({ membershipId }) => membershipId)).size).toBe(2);
    expect(saved).toHaveLength(2);
  });

  // The free times are checked before saving too, so the tests above could pass
  // without the constraint if one request finished first. This one skips that check.
  it("is refused by Postgres itself", async () => {
    const { business, service, members } = await createSalon();
    const save = (n: number) =>
      saveBooking({
        businessId: business.id,
        serviceId: service.id,
        staffIds: [members[0].id],
        startsAt: new Date(inThreeDays("11:00").getTime() + n * 15 * 60_000),
        customer: { name: "A", email: `a${n}@example.com`, phone: null },
        notes: null,
        source: "manual",
        actor: members[0].id,
      });

    const results = await Promise.all([0, 1, 2, 3].map(save));
    expect(results.filter(Boolean)).toHaveLength(1);
    // Two hours later, that person is free again.
    expect(await save(8)).not.toBeNull();
  });
});

describe("what a customer may book", () => {
  it.each([
    ["at night", "03:00"],
    ["when it would end after closing time", "17:30"],
    ["between two start times", "11:07"],
  ])("refuses a time %s", async (_, time) => {
    const salon = await createSalon();
    expect(await book(salon, inThreeDays(time), 1)).toContain("taken=");
    expect(await findBookings(salon)).toHaveLength(0);
  });

  it("refuses someone from another business", async () => {
    const salon = await createSalon();
    const other = await createSalon();
    const time = inThreeDays("11:00");
    expect(await book(salon, time, 1, other.members[0].id)).toContain("taken=");
    expect(await findBookings(other)).toHaveLength(0);
  });
});

describe("moving a booking", () => {
  it("gives one free time to exactly one of three moves", async () => {
    const salon = await createSalon();
    await Promise.all(
      ["10:00", "12:00", "14:00"].map((time, n) =>
        book(salon, inThreeDays(time), n),
      ),
    );
    const results = await Promise.all(
      (await findBookings(salon)).map(({ id }) =>
        moveBooking({
          where: eq(bookings.id, id),
          startsAt: inThreeDays("16:00"),
          actor: "customer",
        }),
      ),
    );
    expect(results.filter((result) => result === "taken")).toHaveLength(2);
  });

  it("keeps the old time when the new one is taken", async () => {
    const salon = await createSalon();
    await book(salon, inThreeDays("11:00"), 1);
    await book(salon, inThreeDays("14:00"), 2);
    const first = (await findBookings(salon)).find(
      ({ startsAt }) => startsAt.getTime() === inThreeDays("11:00").getTime(),
    )!;

    const move = (time: string) =>
      moveBooking({
        where: eq(bookings.id, first.id),
        startsAt: inThreeDays(time),
        actor: "customer",
      });
    expect(await move("14:30")).toBe("taken");
    const [unchanged] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, first.id));
    expect(unchanged.startsAt).toEqual(first.startsAt);

    // Moving to a time that overlaps the booking's own old time is fine.
    expect(await move("11:30")).toEqual({ id: first.id });
  });
});

describe("who can open a booking", () => {
  it("is the business, and only the right person among its staff", async () => {
    const salon = await createSalon({ staff: 3 });
    const other = await createSalon();
    const [owner, staff, colleague] = salon.members;
    await book(salon, inThreeDays("11:00"), 1, staff.id);
    const [{ id }] = await findBookings(salon);

    const open = async (
      business: Salon["business"],
      membership: typeof owner,
    ) => (await getBooking({ business, membership }, id))?.id;
    expect(await open(salon.business, owner)).toBe(id);
    expect(await open(salon.business, staff)).toBe(id);
    expect(await open(salon.business, colleague)).toBeUndefined();
    expect(await open(other.business, other.members[0])).toBeUndefined();
  });
});

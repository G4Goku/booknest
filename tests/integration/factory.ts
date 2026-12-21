import { randomUUID } from "node:crypto";

import { db } from "@/db";
import {
  businesses,
  memberships,
  services,
  staffServices,
  user,
  weeklyHours,
} from "@/db/schema";
import { addDays, toInstant, toLocalDate } from "@/lib/time";

export const TIME_ZONE = "Asia/Kolkata";

/** A start in three days, so notice rules don't matter, at a time of day in India. */
export function inThreeDays(time: string) {
  const date = addDays(toLocalDate(new Date(), TIME_ZONE), 3);
  return toInstant(date, time, TIME_ZONE);
}

/** A business with one 60-minute service and people who are free 10:00-18:00 every day. */
export async function createSalon({ staff = 1 } = {}) {
  const [business] = await db
    .insert(businesses)
    .values({
      name: "Test Salon",
      slug: `salon-${randomUUID()}`, // each test gets its own business
      timezone: TIME_ZONE,
    })
    .returning();
  const [service] = await db
    .insert(services)
    .values({
      businessId: business.id,
      name: "Haircut",
      durationMinutes: 60,
      pricePaise: 50_000,
    })
    .returning();

  const members = [];
  for (let i = 0; i < staff; i++) {
    const id = randomUUID();
    await db
      .insert(user)
      .values({ id, name: `Person ${i}`, email: `${id}@example.com` });
    const [member] = await db
      .insert(memberships)
      .values({
        businessId: business.id,
        userId: id,
        role: i === 0 ? "owner" : "staff",
        displayName: `Person ${i}`,
      })
      .returning();
    await db
      .insert(staffServices)
      .values({ membershipId: member.id, serviceId: service.id });
    await db.insert(weeklyHours).values(
      [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
        membershipId: member.id,
        weekday,
        startTime: "10:00",
        endTime: "18:00",
      })),
    );
    members.push(member);
  }
  return { business, service, members };
}

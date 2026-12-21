import "server-only";

import { revalidatePath } from "next/cache";

/** Refreshes every page that shows bookings, after one changes. */
export function revalidateBookings() {
  revalidatePath("/dashboard");
  revalidatePath("/calendar");
  revalidatePath("/analytics");
  // "layout" also covers the pages below: /bookings/[id] and /customers/[id].
  revalidatePath("/(dashboard)/bookings", "layout");
  revalidatePath("/(dashboard)/customers", "layout");
}

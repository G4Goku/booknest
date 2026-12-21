import { expect, test, type Page } from "@playwright/test";

import { readValue, signInAs, signUpWithBusiness } from "./helpers";

const bookingOf = (name: string) =>
  readValue(
    `select b.id from bookings b
     join memberships m on m.id = b.membership_id
     where m.display_name = $1 limit 1`,
    [name],
  );
const customerIn = (slug: string) =>
  readValue(
    `select c.id from customers c
     join businesses b on b.id = c.business_id
     where b.slug = $1 limit 1`,
    [slug],
  );

async function expectNotFound(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByText("Page not found")).toBeVisible();
}

test("staff only see their own work", async ({ browser }) => {
  const arjun = await signInAs(browser, "arjun");
  const count = await readValue(
    `select count(*) from bookings b
     join memberships m on m.id = b.membership_id
     where m.display_name = 'Arjun'`,
  );

  await arjun.goto("/bookings");
  await expect(arjun.getByText(`${count} bookings`)).toBeVisible();
  await arjun.goto(`/bookings/${await bookingOf("Arjun")}`);
  await expect(arjun.getByRole("heading", { name: "History" })).toBeVisible();

  await expectNotFound(arjun, `/bookings/${await bookingOf("Meera")}`);
  await expectNotFound(arjun, "/analytics");
  await expectNotFound(arjun, "/settings");
  await expectNotFound(arjun, "/services/new");
  await expectNotFound(arjun, "/team");
});

test("a business can't see another one", async ({ browser }) => {
  const { page } = await signUpWithBusiness(browser, "Other Salon");

  await page.goto("/bookings");
  await expect(page.getByText("0 bookings")).toBeVisible();
  await page.goto("/customers");
  await expect(page.getByText("No customers yet")).toBeVisible();

  await expectNotFound(page, `/bookings/${await bookingOf("Priya")}`);
  await expectNotFound(page, `/customers/${await customerIn("glow-demo")}`);
});

test("signed-out visitors are sent to the sign-in page", async ({ page }) => {
  for (const path of ["/dashboard", "/bookings", "/analytics", "/settings"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/sign-in/);
  }
});

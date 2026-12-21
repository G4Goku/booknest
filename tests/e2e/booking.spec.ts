import { expect, test, type Page } from "@playwright/test";

import { newVisitor, signUpWithBusiness } from "./helpers";

// The first day in the list is today, and by the evening that has no times left.
async function chooseTomorrow(page: Page) {
  await page
    .getByRole("region", { name: "Which day?" })
    .getByRole("listitem")
    .nth(1)
    .getByRole("link")
    .click();
}

test("an owner sets up a business and a customer books it", async ({
  browser,
}) => {
  test.setTimeout(60_000);
  const { page: owner, slug } = await signUpWithBusiness(browser, "Olive Spa");

  await test.step("add a service", async () => {
    await owner.goto("/services/new");
    await owner.getByLabel("Name").fill("Massage");
    await owner.getByLabel("Duration (minutes)").fill("60");
    await owner.getByLabel("Price (₹)").fill("1499.50");
    await owner.getByRole("button", { name: "Add service" }).click();
    await expect(
      owner.getByRole("link", { name: "Edit Massage" }),
    ).toBeVisible();
  });

  await test.step("choose who does it", async () => {
    await owner.goto("/team");
    await owner.getByRole("main").getByRole("link", { name: "Olivia" }).click();
    await owner.getByRole("checkbox", { name: "Massage" }).check();
    await owner.getByRole("button", { name: "Save changes" }).click();
    await expect(owner.getByText("Changes saved")).toBeVisible();
  });

  await test.step("set working hours for every day", async () => {
    await owner.goto("/availability");
    for (const button of await owner
      .getByRole("button", { name: /^Add hours/ })
      .all()) {
      await button.click();
    }
    await owner.getByRole("button", { name: "Save hours" }).click();
    await expect(owner.getByText("Hours saved")).toBeVisible();
  });

  const customer = await newVisitor(browser);
  await test.step("the customer books tomorrow", async () => {
    await customer.goto(`/b/${slug}`);
    await customer.getByRole("link", { name: "Book Massage" }).click();
    await chooseTomorrow(customer);
    await customer.getByRole("link", { name: "11:00 am" }).click();
    await customer.getByLabel("Your name").fill("Asha Nair");
    await customer.getByLabel("Email").fill("asha@example.com");
    await customer.getByRole("button", { name: "Book this time" }).click();
    await expect(customer).toHaveURL(/\/manage\//);
    await expect(customer.getByText("11:00 am").first()).toBeVisible();
  });

  await test.step("the time is gone for the next customer", async () => {
    const next = await newVisitor(browser);
    await next.goto(`/b/${slug}`);
    await next.getByRole("link", { name: "Book Massage" }).click();
    await chooseTomorrow(next);
    await expect(next.getByRole("link", { name: "12:00 pm" })).toBeVisible();
    await expect(next.getByRole("link", { name: "11:00 am" })).toHaveCount(0);
  });

  await test.step("the owner sees the booking", async () => {
    await owner.goto("/bookings");
    await owner.getByRole("link", { name: "Asha Nair" }).click();
    await expect(owner.getByText("₹1,499.50")).toBeVisible();
    await expect(owner.getByText("Booked online")).toBeVisible();
  });

  await test.step("the customer cancels and the owner sees that", async () => {
    await customer.getByRole("button", { name: "Cancel booking" }).click();
    const dialog = customer.getByRole("dialog");
    await dialog.getByLabel(/Reason/).fill("I'm ill");
    await dialog.getByRole("button", { name: "Cancel booking" }).click();
    await expect(customer.getByText("Reason: I'm ill")).toBeVisible();

    await owner.reload();
    await expect(owner.getByText("Cancelled").first()).toBeVisible();
  });
});

import { randomUUID } from "node:crypto";

import { expect, type Browser } from "@playwright/test";
import { Client } from "pg";

import { PASSWORD } from "../../src/db/seed-data";
import { getTestDatabaseUrl } from "../test-database";

/**
 * Someone else at their own computer: separate cookies, and their own IP address, so
 * the limit on sign-ups doesn't see all tests as one visitor.
 */
export async function newVisitor(browser: Browser) {
  const part = () => Math.floor(Math.random() * 250) + 1;
  const context = await browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": `10.${part()}.${part()}.${part()}` },
  });
  return context.newPage();
}

/** Signs in as someone from the demo business: "priya", "arjun" or "meera". */
export async function signInAs(browser: Browser, name: string) {
  const page = await newVisitor(browser);
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(`${name}.demo@example.com`);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/dashboard/);
  return page;
}

/** Creates an account and a business, and ends on the dashboard. */
export async function signUpWithBusiness(browser: Browser, business: string) {
  const page = await newVisitor(browser);
  const slug = `test-${randomUUID().slice(0, 8)}`;

  await page.goto("/sign-up");
  await page.getByLabel("Your name").fill("Olivia");
  await page.getByLabel("Email").fill(`${slug}@example.com`);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/onboarding/);
  await page.getByLabel("Business name").fill(business);
  await page.getByLabel("Booking link").fill(slug);
  await page.getByLabel("Time zone").selectOption("Asia/Kolkata");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL(/dashboard/);
  return { page, slug };
}

/** Reads one value from the test database. */
export async function readValue(query: string, values: unknown[] = []) {
  const client = new Client({ connectionString: getTestDatabaseUrl() });
  await client.connect();
  const { rows } = await client.query({
    text: query,
    values,
    rowMode: "array",
  });
  await client.end();
  return String(rows[0][0]);
}

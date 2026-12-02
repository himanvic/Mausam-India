import { test, expect } from "@playwright/test";

test("Vayunel homepage renders cleanly across desktop and mobile viewports", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));

  await page.goto("/index.html");
  await expect(page).toHaveTitle(/Vayunel/i);
  await expect(page.locator("#q")).toBeVisible();
  await expect(page.locator("#cmdOpenBtn")).toBeVisible();

  // Verify no horizontal overflow
  const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  expect(hasOverflow).toBe(false);
  expect(errors).toEqual([]);
});

test("Command Palette opens on button click and closes on Escape", async ({ page }) => {
  await page.goto("/index.html");
  await page.click("#cmdOpenBtn");
  await expect(page.locator("#cmdModal")).toBeVisible();
  await expect(page.locator("#cmdInput")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator("#cmdModal")).toBeHidden();
});

test("Credits and Widget pages render without page errors", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));

  await page.goto("/credits.html");
  await expect(page.locator("h1")).toContainText("Credits & Data Sources");

  await page.goto("/widget.html?city=London&theme=dark");
  await expect(page.locator("#widgetCard")).toBeVisible();
  expect(errors).toEqual([]);
});

import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) test(`showcase root cold-starts at #/ at ${width}px`, async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/#/");
  await expect(page.locator("#root h1")).toHaveText("Button");
  await expect(page.getByRole("tab", { name: "Configuration", exact: true })).toBeVisible();
  await expect(page.locator(".demo-primary button").first()).toBeVisible();
  expect(await page.locator("#root").innerHTML()).not.toBe("");
  expect(errors).toEqual([]);
});

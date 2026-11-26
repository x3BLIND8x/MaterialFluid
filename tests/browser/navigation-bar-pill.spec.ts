import { test, expect } from "@playwright/test";
import type { NavigationBarHandle } from "../../src/kit/navigation-bar";

test("floating Navigation Bar moves one pill and commits drag selection once", async ({ page }) => {
  await page.goto("/#/components/navigation-bar");
  const bar = page.locator(".showcase-canvas .mf-navigation-bar");
  const items = bar.locator("[data-id]");
  const pill = bar.locator(".mf-navigation-bar-selection");
  await expect(pill).toHaveCount(1);
  expect(await bar.evaluate(el => el.clientWidth < el.parentElement!.clientWidth)).toBe(true);
  await bar.evaluate(el => {
    const events: string[] = [];
    (window as unknown as { barPillEvents: string[] }).barPillEvents = events;
    (el as NavigationBarHandle).on("select", event => events.push(event.value));
  });
  const first = (await items.first().boundingBox())!;
  const last = (await items.last().boundingBox())!;
  const initial = await bar.evaluate(el => (el as NavigationBarHandle).getActive());
  await page.mouse.move(first.x + first.width / 2, first.y + first.height / 2);
  await page.mouse.down();
  await page.mouse.move(last.x + last.width / 2, last.y + last.height / 2, { steps: 5 });
  expect(await bar.evaluate(el => (el as NavigationBarHandle).getActive())).toBe(initial);
  await expect(items.last()).toHaveAttribute("aria-current", "page");
  await page.mouse.up();
  await expect.poll(() => bar.evaluate(el => (el as NavigationBarHandle).getActive())).toBe(await items.last().getAttribute("data-id"));
  expect(await page.evaluate(() => (window as unknown as { barPillEvents: string[] }).barPillEvents.length)).toBe(1);
  await expect.poll(async () => {
    const a = (await pill.boundingBox())!, b = (await items.last().boundingBox())!;
    return Math.abs(a.x - b.x) + Math.abs(a.width - b.width);
  }).toBeLessThan(1);
  await expect(pill).toHaveCount(1);
  await items.first().focus();
  await page.keyboard.press("Enter");
  await expect(items.first()).toHaveAttribute("aria-current", "page");
});

test("reduced motion keeps the compact pill aligned after keyboard selection", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/components/navigation-bar");
  const bar = page.locator(".showcase-canvas .mf-navigation-bar");
  const items = bar.locator("[data-id]");
  await items.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(items.nth(1)).toHaveAttribute("aria-current", "page");
  const pill = (await bar.locator(".mf-navigation-bar-selection").boundingBox())!;
  const item = (await items.nth(1).boundingBox())!;
  expect(Math.abs(pill.x - item.x)).toBeLessThan(1);
  expect(Math.abs(pill.width - item.width)).toBeLessThan(1);
});

test("all Navigation Bar sizes contain their artwork and match the capsule inset", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/components/navigation-bar");
  const bar = page.locator(".showcase-canvas .mf-navigation-bar");
  for (const layout of ["vertical", "horizontal"]) {
    await page.locator("#bar-appearance").getByRole("button", { name: layout, exact: true }).click();
    const heights: number[] = [];
    for (const size of ["sm", "md", "lg"]) {
      await page.locator("#bar-appearance").getByRole("button", { name: size, exact: true }).click();
      const geometry = await bar.evaluate(el => {
        const item = el.querySelector<HTMLElement>("[data-id]")!;
        const box = item.getBoundingClientRect();
        const pill = el.querySelector<HTMLElement>(".mf-navigation-bar-selection")!;
        const children = Array.from(item.querySelectorAll(".mf-rail-icon,.mf-rail-label"));
        return {
          height: box.height,
          contained: children.every(child => { const rect = child.getBoundingClientRect(); return rect.top >= box.top && rect.bottom <= box.bottom; }),
          pillHeight: pill.getBoundingClientRect().height,
          radius: parseFloat(getComputedStyle(pill).borderRadius),
        };
      });
      heights.push(geometry.height);
      expect(geometry.contained, `${layout}/${size} artwork`).toBe(true);
      expect(geometry.pillHeight).toBeCloseTo(geometry.height, 0);
      expect(geometry.radius).toBeCloseTo(geometry.height / 2, 0);
    }
    expect(heights[0]).toBeLessThan(heights[1]);
    expect(heights[1]).toBeLessThan(heights[2]);
  }
});

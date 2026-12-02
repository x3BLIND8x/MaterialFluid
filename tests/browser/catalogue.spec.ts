import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
const { catalogue } = JSON.parse(readFileSync(new URL("../../src/showcase/catalogue.json", import.meta.url), "utf8")) as { catalogue: { id: string }[] };

const pages = ["card", "split-button", "fab-menu", "chips", "navigation-bar", "toolbar", "carousel", "code-block", "side-sheet"];

test("catalogue navigation exposes every component once", async ({ page }) => {
  await page.goto("/");
  const links = page.locator('a[role="treeitem"][href^="#/components/"]');
  await expect(links).toHaveCount(catalogue.length);
  for (const id of ["sidebar", "time-picker", "date-picker", "search-field", "notification-center"]) {
    await expect(page.locator(`a[role="treeitem"][href="#/components/${id}"]`)).toHaveCount(1);
  }
});

for (const config of [
  { locale: "en", theme: "light", width: 1440 },
  { locale: "fa", theme: "dark", width: 1440 },
  { locale: "en", theme: "dark", width: 390 },
  { locale: "fa", theme: "light", width: 390 },
]) {
  test(`catalogue previews ${config.locale} ${config.theme} ${config.width}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.setViewportSize({ width: config.width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(value => localStorage.setItem("materialfluid.showcase.display", JSON.stringify(value)), { ...config, layout: "inset", seed: "#eedd96" });
    for (const id of pages) {
      await page.goto(`/#/components/${id}`);
      await expect(page.locator(".stage")).toBeVisible();
      await expect(page.locator(".stage > *")).not.toHaveCount(0);
      await expect(page.getByRole("alert")).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    }
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(result.violations).toEqual([]);
    expect(errors).toEqual([]);
  });
}
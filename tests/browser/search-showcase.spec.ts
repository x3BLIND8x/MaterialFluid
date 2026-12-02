import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("Search family configuration, selection and Documentation use the current controls", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto("/#/components/text-field");
  await page.locator('#text-field-appearance .mf-toggle-group[aria-label="Type"] button[data-value="search"]').click();
  await expect(page.locator(".search-configuration h2")).toHaveText(["Example Presets", "Appearance", "Content", "Behavior"]);
  const input = page.locator(".search-preview").getByRole("combobox");
  await input.fill("City"); await input.press("ArrowDown"); await input.press("Enter");
  await expect(input).toHaveValue("library");
  await expect(page.locator(".search-preview output")).toContainText("library");
  await page.locator('#example-presets button[data-value="actions"]').click();
  await expect(page.locator(".search-preview").getByRole("button", { name: "Filters", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Documentation", exact: true }).click();
  await expect(page.locator(".usage-code")).toContainText("trailingItems");
  await expect(page.locator(".props-table")).toContainText("SearchHandle");
  await page.getByRole("button", { name: "Web Components", exact: true }).click();
  await expect(page.locator(".usage-code")).toContainText('trailing-label="Filters"');
  await expect(page.locator(".usage-code")).toContainText("<mf-search-suggestion");
  expect(errors).toEqual([]);
});

for (const config of [
  { locale: "en", theme: "light", width: 1440 }, { locale: "fa", theme: "dark", width: 1440 },
  { locale: "en", theme: "dark", width: 390 }, { locale: "fa", theme: "light", width: 390 },
]) test(`Search preview ${config.locale} ${config.theme} ${config.width}`, async ({ page }) => {
  await page.setViewportSize({ width: config.width, height: 950 });
  await page.addInitScript(config => localStorage.setItem("materialfluid.preferences", JSON.stringify({ ...config, motion: "expressive" })), config);
  await page.goto("/#/components/search-field");
  const input = page.locator(".search-preview").getByRole("combobox");
  await expect(input).toBeVisible(); await input.focus();
  await expect(input).toHaveAttribute("aria-expanded", "true");
  await input.press("ArrowDown");
  await expect(page.locator('.search-preview [role="option"][aria-selected="true"]')).toBeVisible();
  const option = page.locator('.search-preview [role="option"][aria-selected="true"]');
  expect(await option.evaluate(node => ({ alignment: getComputedStyle(node).justifyContent, sameInk: getComputedStyle(node.querySelector("svg")!).color === getComputedStyle(node).color }))).toEqual({ alignment: "flex-start", sameInk: true });
  expect((await new AxeBuilder({ page }).include(".search-preview").analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: `reports/search-2026-11-11/${config.locale}-${config.theme}-${config.width}.png` });
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await page.locator(".mf-search-results").evaluate(node => getComputedStyle(node).animationName)).toBe("none");
  await input.press("Escape"); await expect(input).toHaveAttribute("aria-expanded", "false");
});

test("all Search Web recipes execute with native forms and declared suggestions", async ({ page }) => {
  await page.goto("/#/components/search-field");
  await expect(page.locator(".search-preview").getByRole("combobox")).toBeVisible();
  const results = await page.evaluate(async () => {
    const { applySearchPreset, searchPresets, searchExampleCode } = await import(/* @vite-ignore */ String("/tests/fixtures/legacy-recipes/search-playground-model.ts"));
    const results = [];
    for (const preset of searchPresets) {
      const config = applySearchPreset(preset), code = searchExampleCode(config, "web");
      const host = document.createElement("div"); host.innerHTML = code; document.body.append(host);
      for (const script of Array.from(host.querySelectorAll("script"))) {
        const source = script.textContent!.replace('import "materialfluid/styles.css";', "").replaceAll('"materialfluid/elements"', JSON.stringify(location.origin + "/src/kit/elements.tsx")).replaceAll('"materialfluid/icons"', JSON.stringify(location.origin + "/src/kit/material-icons.ts")).replaceAll('"materialfluid"', JSON.stringify(location.origin + "/src/kit/index.ts"));
        const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
        try { await import(/* @vite-ignore */ url); } finally { URL.revokeObjectURL(url); }
      }
      const element = host.querySelector("mf-search") as HTMLElement & { updateComplete: Promise<void>; input: HTMLInputElement; getSuggestions(): unknown[]; };
      await element.updateComplete;
      results.push({ preset, value: element.input.value, expected: config.query, disabled: element.input.disabled, expectedDisabled: config.disabled, suggestions: element.getSuggestions().length, expectedSuggestions: config.suggestions.length, owner: element.input.form === host.querySelector("form") });
      host.remove();
    }
    return results;
  });
  for (const result of results) { expect(result.value, result.preset).toBe(result.expected); expect(result.disabled).toBe(result.expectedDisabled); expect(result.suggestions).toBe(result.expectedSuggestions); expect(result.owner).toBe(true); }
});

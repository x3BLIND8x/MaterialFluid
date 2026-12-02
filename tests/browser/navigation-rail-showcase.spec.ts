import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("Rail configuration has four groups and selected controls drive both recipes", async ({ page }) => {
  await page.goto("/#/components/navigation-rail");
  for (const name of ["Example Presets", "Appearance", "Content", "Behavior"]) await expect(page.getByRole("heading", { name, exact: true })).toHaveCount(1);
  await expect(page.locator(".props-table")).not.toBeVisible();
  await page.locator('#example-presets button[data-value="badges"]').click();
  const preview = page.locator(".navigation-rail-preview"); await preview.getByRole("button", { name: "Saved, New notification", exact: true }).click();
  await expect(preview.locator("output")).toHaveText("saved");
  await page.getByRole("tab", { name: "Documentation", exact: true }).click();
  await expect(page.locator(".usage-code")).toContainText('useState("saved")'); await expect(page.locator(".props-table")).toContainText("NavigationRailHandle");
  await page.getByRole("button", { name: "Web Components", exact: true }).click(); await expect(page.locator(".usage-code")).toContainText('value="saved"');
});
test("selected rail pill waits briefly before growing into the expanded rail", async ({ page }) => {
  await page.addInitScript(()=>localStorage.setItem("materialfluid.preferences",JSON.stringify({locale:"en",motion:"expressive"})));
  await page.goto("/#/components/navigation-rail");
  const preview=page.locator(".navigation-rail-preview"),rail=preview.locator(".mf-rail");
  const toggle=preview.getByRole("button",{name:"Expand navigation",exact:true});
  await expect(rail).toHaveAttribute("data-expanded","false");
  await toggle.click();
  await expect(rail).toHaveAttribute("data-expanded","true");
  const selection=rail.locator(".mf-rail-selection");
  await expect(selection).toHaveAttribute("data-transition-delay","0.14");
});
test("all Rail Web recipes run against the exported adapter", async ({ page }) => {
  await page.goto("/#/components/navigation-rail");
  const results = await page.evaluate(async () => {
    const { railPresets, applyRailPreset, railExampleCode } = await import(/* @vite-ignore */ String("/tests/fixtures/legacy-recipes/navigation-rail-playground-model.ts")); const results = [];
    for (const preset of railPresets) {
      const config = applyRailPreset(preset), wrapper = document.createElement("div"); wrapper.innerHTML = railExampleCode(config, "web"); document.body.append(wrapper);
      for (const script of Array.from(wrapper.querySelectorAll("script"))) {
        const source = script.textContent!.replace('import "materialfluid/styles.css";', "").replaceAll('"materialfluid/elements"', JSON.stringify(location.origin + "/src/kit/elements.tsx")).replaceAll('"materialfluid/icons"', JSON.stringify(location.origin + "/src/kit/material-icons.ts")).replaceAll('"materialfluid"', JSON.stringify(location.origin + "/src/kit/index.ts"));
        const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" })); try { await import(/* @vite-ignore */ url); } finally { URL.revokeObjectURL(url); }
      }
      const rail = wrapper.querySelector("mf-navigation-rail")!; await rail.updateComplete;
      if (config.layout === "modal" || config.hideWhenCollapsed) { wrapper.querySelector<HTMLButtonElement>("#open-navigation")!.click(); await rail.updateComplete; }
      results.push({ preset, value: rail.value, count: rail.getItems().length, expanded: rail.isExpanded(), expected: config.expanded || config.layout === "modal" || config.hideWhenCollapsed });
      wrapper.remove(); await Promise.resolve();
    } return results;
  });
  for (const result of results) { expect(result.value, result.preset).toBe("inbox"); expect(result.count, result.preset).toBe(3); expect(result.expanded, result.preset).toBe(result.expected); }
});
for (const config of [{ locale: "en", theme: "light", width: 1440, preset: "badges" }, { locale: "fa", theme: "dark", width: 1440, preset: "expanded" }, { locale: "en", theme: "dark", width: 390, preset: "modal" }, { locale: "fa", theme: "light", width: 390, preset: "header" }]) test(`Rail preview ${config.locale} ${config.theme} ${config.width}`, async ({ page }) => {
  await page.setViewportSize({ width: config.width, height: 950 }); await page.addInitScript(config => localStorage.setItem("materialfluid.preferences", JSON.stringify({ ...config, motion: "expressive" })), config); await page.goto("/#/components/navigation-rail");
  await page.locator(`#example-presets button[data-value="${config.preset}"]`).click(); const preview = page.locator(".navigation-rail-preview");
  if (config.preset === "modal") await preview.locator(":scope > button").first().click();
  await expect(preview.locator(".mf-rail")).toBeVisible(); await page.waitForTimeout(700);
  expect(await preview.locator('[aria-current="page"] .mf-rail-icon').evaluate(node => getComputedStyle(node.querySelector(".mf-animated-icon")!).color === getComputedStyle(node).color)).toBe(true);
  if (config.preset === "modal") expect(await preview.locator("dialog").evaluate(node => node.getBoundingClientRect().height)).toBeGreaterThan(900);
  expect((await new AxeBuilder({ page }).include(".navigation-rail-preview").analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.mouse.move(380, 930); if (config.preset !== "modal") await preview.scrollIntoViewIfNeeded(); await page.screenshot({ path: `reports/navigation-rail-2026-11-11/${config.locale}-${config.theme}-${config.width}.png` });
  await page.emulateMedia({ reducedMotion: "reduce" }); expect(await preview.locator(".mf-rail").evaluate(node => getComputedStyle(node).animationName)).toBe("none");
  if (config.preset === "modal") await page.keyboard.press("Escape");
});

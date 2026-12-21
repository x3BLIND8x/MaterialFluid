import { test, expect, type Page } from "@playwright/test";
async function mountToggle(page: Page, props: Record<string, unknown> = {}) {
  await page.goto("/#/components/toggle-group");
  await page.evaluate(async props => {
    const { default: React } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react.js"));
    const { default: { createRoot } } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react-dom_client.js"));
    const { MaterialFluidProvider, ToggleGroup } = await import(/* @vite-ignore */ String("/src/kit/index.ts"));
    const host = document.createElement("div"); host.id = "toggle-return-fixture"; document.body.prepend(host);
    createRoot(host).render(React.createElement(MaterialFluidProvider, { motion: "expressive" }, React.createElement(ToggleGroup, { label: "Fallback", options: [{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }, { value: "c", label: "Disabled", disabled: true }], required: false, ...props })));
  }, props);
  const group = page.locator("#toggle-return-fixture").getByRole("group", { name: "Fallback", exact: true }); await expect(group).toBeVisible(); return group;
}
test("optional Toggle Group retains its selection for a smooth fade, then removes it", async ({ page }) => {
  const group = await mountToggle(page); const alpha = group.getByRole("button", { name: "Alpha", exact: true });
  await alpha.click(); await expect(alpha).toHaveAttribute("aria-pressed", "true"); await page.waitForTimeout(600);
  const opacity = await alpha.evaluate(async element => { (element as HTMLElement).click(); await new Promise(resolve => setTimeout(resolve, 60)); const pill = element.closest(".mf-toggle-group")!.querySelector(".mf-toggle-group-selection"); return pill ? Number(getComputedStyle(pill).opacity) : -1; });
  expect(opacity).toBeGreaterThan(0); expect(opacity).toBeLessThan(1); await expect(alpha).toHaveAttribute("aria-pressed", "false"); await expect(group.locator(".mf-toggle-group-selection")).toHaveCount(0);
});
test("Required Toggle Group retains its selection on repeated pointer and keyboard activation", async ({ page }) => {
  const group = await mountToggle(page, { defaultValue: "a", required: true }), alpha = group.getByRole("button", { name: "Alpha", exact: true }), beta = group.getByRole("button", { name: "Beta", exact: true });
  await expect(alpha).toHaveAttribute("aria-pressed", "true"); await beta.click(); await beta.click(); await expect(beta).toHaveAttribute("aria-pressed", "true");
  await beta.focus(); await beta.press("Space"); await expect(beta).toHaveAttribute("aria-pressed", "true"); await beta.press("Enter"); await expect(beta).toHaveAttribute("aria-pressed", "true");
  await beta.press("Home"); await expect(alpha).toHaveAttribute("aria-pressed", "true");
});
test("disabled defaults cannot be selected and reduced motion clears immediately", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); const group = await mountToggle(page, { defaultValue: "c" }), beta = group.getByRole("button", { name: "Beta", exact: true });
  await beta.click(); await beta.click(); await expect(group.locator('[aria-pressed="true"]')).toHaveCount(0); await expect(group.locator(".mf-toggle-group-selection")).toHaveCount(0);
});
test("Web Toggle Group retains its required selection with a separate default value", async ({ page }) => {
  await page.goto("/#/components/toggle-group"); await page.evaluate(async () => {
    const { defineMaterialFluidToggleGroup } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx")); defineMaterialFluidToggleGroup();
    const host = document.createElement("mf-toggle-group"); host.id = "web-return-fixture"; host.setAttribute("label", "Web fallback"); host.setAttribute("value", "b"); host.setAttribute("default-value", "a"); host.options = [{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }]; document.body.prepend(host); await host.updateComplete;
  });
  const host = page.locator("#web-return-fixture"); await host.getByRole("button", { name: "Beta", exact: true }).click(); await expect(host.getByRole("button", { name: "Beta", exact: true })).toHaveAttribute("aria-pressed", "true");
});
for (const preset of ["favorite"]) test(`IconButton ${preset} uses shared parameters and retains its preset on activation`, async ({ page }) => {
  await page.goto("/#/components/icon-button"); await page.locator(`#example-presets button[data-value="${preset}"]`).click();
  const button = page.locator(".icon-button-preview-form > .mf-icon-button"); await expect(button).toHaveAttribute("data-toggle", "true");
  await button.click(); await page.waitForTimeout(250);
  await expect(button).toHaveAttribute("aria-pressed", "true"); await expect(page.locator(`#example-presets button[data-value="${preset}"]`)).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("tab", { name: "Documentation", exact: true }).click(); await expect(page.locator(".usage-code")).toContainText("toggle");
});

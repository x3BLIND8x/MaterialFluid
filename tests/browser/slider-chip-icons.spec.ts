import { expect, test } from "@playwright/test";

for (const settings of [
  { theme: "light", locale: "en", width: 1440 },
  { theme: "dark", locale: "fa", width: 390 },
] as const) test(`Slider inset clearance and filled icon ink ${settings.theme} ${settings.locale}`, async ({ page }) => {
  await page.setViewportSize({ width: settings.width, height: 1000 });
  await page.goto("/#/");
  await expect(page.locator("#root h1")).toBeVisible();
  await page.evaluate(async settings => {
    const { default: React } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react.js"));
    const { default: { createRoot } } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react-dom_client.js"));
    const { MaterialFluidProvider, Slider, Chip } = await import(/* @vite-ignore */ String("/src/kit/index.ts"));
    document.querySelector<HTMLElement>("#root")!.hidden = true;
    const fixture = document.createElement("div"); fixture.id = "icon-fixture";
    fixture.style.cssText = "width:min(500px,calc(100% - 32px));margin:16px";
    document.body.append(fixture);
    const h = React.createElement;
    createRoot(fixture).render(h(MaterialFluidProvider, { ...settings, motion: "expressive" },
      h(Slider, { label: "Filled", defaultValue: 65, step: 5, mode: "stepped", ticks: true, insetIcon: "check" }),
      h(Slider, { label: "Empty", defaultValue: 0, step: 5, mode: "stepped", ticks: true, insetIcon: "check" }),
      h(Chip, { label: "Selected", type: "filter", selected: true, leadingIcon: "check" }),
    ));
  }, settings);
  const fields = page.locator("#icon-fixture .mf-slider-field");
  await expect(fields).toHaveCount(2);
  for (const [index, position] of [[0, "5%"], [1, "95%"]] as const) {
    const field = fields.nth(index), inset = field.locator(".mf-slider-inset-icon");
    await expect(inset.locator(".mf-animated-icon")).toBeVisible();
    await expect.poll(() => inset.locator(".mf-animated-icon").evaluate(node => getComputedStyle(node).color)).toBe(await inset.evaluate(node => getComputedStyle(node).color));
    const mark = field.locator(".mf-slider-tick");
    await expect.poll(() => mark.evaluateAll((nodes, position) => nodes.find(node => (node as HTMLElement).style.insetInlineStart === position)?.getAttribute("data-covered"), position)).toBe("true");
  }
  const chip = page.locator("#icon-fixture .mf-chip-primary");
  await expect(chip.locator(".mf-animated-icon")).toBeVisible();
  await expect.poll(() => chip.locator(".mf-animated-icon").evaluate(node => getComputedStyle(node).color)).toBe(await chip.evaluate(node => getComputedStyle(node).color));
  await page.screenshot({ path: `.cache/slider-chip-icons-${settings.theme}.png` });
});

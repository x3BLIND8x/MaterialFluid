import { expect, test } from "@playwright/test";

for (const settings of [
  { locale: "en", theme: "light", width: 1440 },
  { locale: "fa", theme: "dark", width: 1440 },
  { locale: "en", theme: "dark", width: 390 },
  { locale: "fa", theme: "light", width: 390 },
]) test(`Slider surface ${settings.locale} ${settings.theme} ${settings.width}`, async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: settings.width, height: 1000 });
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto("/#/");
  await expect(page.locator("#root h1")).toHaveText("Button");
  await page.evaluate(async settings => {
    const { default: React } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react.js"));
    const { default: { createRoot } } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react-dom_client.js"));
    // Use one entry graph so Vite HMR timestamps cannot split the context module.
    const { MaterialFluidProvider, Slider } = await import(/* @vite-ignore */ String("/src/kit/index.ts"));
    document.querySelector<HTMLElement>("#root")!.hidden = true;
    const fixture = document.createElement("div"); fixture.id = "slider-fixture";
    fixture.style.cssText = "width:min(500px,calc(100% - 32px));margin:16px;";
    document.body.append(fixture);
    const h = React.createElement;
    createRoot(fixture).render(h(MaterialFluidProvider, { locale: settings.locale, theme: settings.theme, motion: "expressive" },
      h("form", { style: { padding: 16, display: "grid", gap: 24 } },
        ...["md", "lg", "xl"].map(size => h(Slider, { key: size, label: size, size, name: size, defaultValue: [40] })),
        h(Slider, { label: "Balance", min: 10, max: 30, defaultValue: [14], centered: true, step: 1, ticks: true, tickLabels: { 10: "Low", 20: "Center", 30: "High" }, valueFormatter: (value: number) => `${value} dB` }),
        h(Slider, { label: "Vertical", orientation: "vertical", topToBottom: true, defaultValue: [40], step: 5, color: "tertiary" }),
        h(Slider, { label: "Volume", defaultValue: [65], color: "secondary", insetIcon: h("svg", { viewBox: "0 0 24 24" }, h("path", { d: "M4 9h4l5-4v14l-5-4H4z", fill: "currentColor" })) }),
      ),
    ));
  }, settings);
  const fixture = page.locator("#slider-fixture");
  await expect(fixture.locator(".mf-root")).toHaveAttribute("dir", settings.locale === "fa" ? "rtl" : "ltr");
  await expect(fixture.locator(".mf-slider").first()).toHaveAttribute("dir", settings.locale === "fa" ? "rtl" : "ltr");
  for (const [size, track, handle, length] of [["md", 16, 4, 44], ["lg", 24, 6, 52], ["xl",32,8,64]] as const) {
    const thumb = fixture.getByRole("slider", { name: size, exact: true });
    await expect(thumb).toBeVisible();
    const field = thumb.locator("xpath=ancestor::div[contains(@class,'mf-slider-field')]");
    expect(await field.locator(".mf-slider-track").evaluate(node => parseFloat(getComputedStyle(node).height))).toBe(track);
    expect(await thumb.locator(".mf-slider-handle").evaluate(node => [parseFloat(getComputedStyle(node).width), parseFloat(getComputedStyle(node).height)] )).toEqual([handle, length]);
    expect((await thumb.boundingBox())!.width).toBeGreaterThanOrEqual(44);
    await thumb.focus(); await thumb.press("ArrowUp");
    await expect(thumb).toHaveAttribute("aria-valuenow", "40.01");
  }
  const balance = fixture.getByRole("slider", { name: "Balance", exact: true });
  await balance.focus(); await balance.press("End"); await expect(balance).toHaveAttribute("aria-valuenow", "30");
  await expect(balance).toHaveAttribute("aria-valuetext", "30 dB");
  const balanceField = balance.locator("xpath=ancestor::div[contains(@class,'mf-slider-field')]");
  await expect(balanceField.locator("output")).toHaveText("30 dB");
  await expect(balanceField.locator(".mf-slider-tick-label")).toHaveCount(3);
  const vertical = fixture.getByRole("slider", { name: "Vertical", exact: true });
  await vertical.focus(); await vertical.press("ArrowDown"); await expect(vertical).toHaveAttribute("aria-valuenow", "45");
  const volumeField = fixture.getByRole("slider", { name: "Volume", exact: true }).locator("xpath=ancestor::div[contains(@class,'mf-slider-field')]");
  const paired = await volumeField.evaluate(node => {
    const piece = node.querySelector(".mf-slider-range .mf-slider-piece")!;
    const probe = document.createElement("span"); probe.style.color = "var(--mf-slider-fill)"; node.append(probe);
    const resolved = getComputedStyle(probe).color; probe.remove();
    return [resolved, getComputedStyle(piece).backgroundColor];
  });
  expect(paired[0]).toBe(paired[1]); expect(paired[1]).not.toBe("rgba(0, 0, 0, 0)");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  expect(errors).toEqual([]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `reports/slider-2026-11-10/${settings.locale}-${settings.theme}-${settings.width}.png`, fullPage: true });
});

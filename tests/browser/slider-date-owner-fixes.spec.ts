import { test, expect } from "@playwright/test";
test("centered slider masks the entire track gap at -1, zero and +1 with no endpoint dots", async ({ page }) => {
  await page.goto("/#/components/slider");
  const results = await page.evaluate(async () => {
    const { default: React } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react.js"));
    const { default: { createRoot } } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react-dom_client.js"));
    const { Slider, MaterialFluidProvider } = await import(/* @vite-ignore */ String("/src/kit/index.ts"));
    const root = document.createElement("div"); root.id = "center-gap-fixture"; root.style.width = "400px"; document.body.prepend(root);
    createRoot(root).render(React.createElement(MaterialFluidProvider, { motion: "expressive" }, ...[-1, 0, 1].flatMap(value => ["horizontal", "vertical"].map(orientation => React.createElement(Slider, { key: `${value}-${orientation}`, label: `${value}-${orientation}`, centered: true, value, min: -50, max: 50, step: 1, orientation })))));
    await new Promise(resolve => setTimeout(resolve, 100));
    return [...root.querySelectorAll(".mf-slider-track")].map(track => ({ mask: getComputedStyle(track).maskImage, dots: track.querySelectorAll(".mf-slider-stop").length }));
  });
  expect(results).toHaveLength(6); for (const result of results) { expect(result.dots).toBe(0); expect(result.mask).toContain("rgba(0, 0, 0, 0)"); expect(result.mask).toMatch(/calc\(\d+% [+-] \d+px\)/); }
});
test("Persian language localizes Gregorian Date Picker text and digits without changing ISO dates", async ({ page }) => {
  await page.goto("/#/components/date-picker");
  await page.evaluate(async () => {
    const { default: React } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react.js"));
    const { default: { createRoot } } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react-dom_client.js"));
    const { DatePicker, MaterialFluidProvider } = await import(/* @vite-ignore */ String("/src/kit/index.ts"));
    const root = document.createElement("div"); root.id = "persian-date-fixture"; document.body.prepend(root);
    createRoot(root).render(React.createElement(MaterialFluidProvider, { locale: "fa", motion: "expressive" }, React.createElement(DatePicker, { calendar: "gregorian", variant: "modal", defaultValue: "2026-09-10", name: "departure" })));
  });
  const root = page.locator("#persian-date-fixture"); await expect(root.getByRole("textbox")).toHaveValue(/[۰-۹]/); await root.getByRole("button", { name: "انتخاب تاریخ", exact: true }).click();
  const dialog = root.getByRole("dialog", { name: "انتخاب تاریخ", exact: true }); await expect(dialog.getByRole("button", { name: "انصراف", exact: true })).toBeVisible();
  await expect(dialog.locator('[data-date="2026-09-10"]')).toContainText("۱۰"); await expect(dialog.locator('[data-date="2026-09-10"]')).toHaveAttribute("aria-label", /۲۰۲۶/);
  await expect(root.locator('[data-date-picker-value]')).toHaveValue("2026-09-10"); await expect(dialog.locator(".mf-calendar-caption")).toContainText("۲۰۲۶");
});

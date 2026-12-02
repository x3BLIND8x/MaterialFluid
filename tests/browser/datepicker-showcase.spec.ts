import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("Date Picker grouped configuration and both recipes follow the selected preset", async ({ page }) => {
  await page.goto("/#/components/date-picker");
  await expect(page.locator(".datepicker-configuration h2")).toHaveText(["Example Presets", "Appearance", "Content", "Behavior"]);
  await page.locator('#example-presets button[data-value="modal"]').click();
  const preview = page.locator(".datepicker-preview");
  await preview.getByRole("button", { name: "Choose date", exact: true }).click();
  await preview.locator('[data-date="2026-09-15"]:visible').click(); await preview.getByRole("button", { name: "OK", exact: true }).click();
  await expect(preview.locator("output")).toContainText("2026-09-15");
  await page.getByRole("tab", { name: "Documentation", exact: true }).click();
  await expect(page.locator(".usage-code")).toContainText('variant="modal"'); await expect(page.locator(".props-table")).toContainText("DatePickerHandle");
  await page.getByRole("button", { name: "Web Components", exact: true }).click(); await expect(page.locator(".usage-code")).toContainText('value="2026-09-15"');
});

test("all Date Picker Web recipes execute against the exported adapter", async ({ page }) => {
  await page.goto("/#/components/date-picker");
  const results = await page.evaluate(async () => {
    const { applyDatePickerPreset, datePickerPresets, datePickerIso, datePickerExampleCode } = await import(/* @vite-ignore */ String("/tests/fixtures/legacy-recipes/datepicker-playground-model.ts"));
    const results = [];
    for (const preset of datePickerPresets) {
      const config = applyDatePickerPreset(preset), code = datePickerExampleCode(config, "web"), wrapper = document.createElement("div"); wrapper.innerHTML = code; document.body.append(wrapper);
      for (const script of Array.from(wrapper.querySelectorAll("script"))) {
        const source = script.textContent!.replace('import "materialfluid/styles.css";', "").replaceAll('"materialfluid/elements"', JSON.stringify(location.origin + "/src/kit/elements.tsx")).replaceAll('"materialfluid/icons"', JSON.stringify(location.origin + "/src/kit/material-icons.ts")).replaceAll('"materialfluid"', JSON.stringify(location.origin + "/src/kit/index.ts"));
        const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" })); try { await import(/* @vite-ignore */ url); } finally { URL.revokeObjectURL(url); }
      }
      const picker = wrapper.querySelector("mf-datepicker")!; await picker.updateComplete;
      results.push({ preset, value: picker.value, expected: datePickerIso(config), disabled: picker.input!.disabled, expectedDisabled: config.disabled, formValue: new FormData(picker.form!).get(config.name), valid: picker.checkValidity(), expectedValid: !config.required || !!config.value });
      wrapper.remove();
    }
    return results;
  });
  for (const result of results) { expect(result.value, result.preset).toBe(result.expected); expect(result.disabled).toBe(result.expectedDisabled); expect(result.formValue).toBe(result.disabled ? null : result.expected); expect(result.valid).toBe(result.expectedValid); }
});

for (const config of [
  { locale: "en", theme: "light", width: 1440 }, { locale: "fa", theme: "dark", width: 1440 },
  { locale: "en", theme: "dark", width: 390 }, { locale: "fa", theme: "light", width: 390 },
]) test(`Date Picker preview ${config.locale} ${config.theme} ${config.width}`, async ({ page }) => {
  await page.setViewportSize({ width: config.width, height: 950 });
  await page.addInitScript(config => localStorage.setItem("materialfluid.preferences", JSON.stringify({ ...config, motion: "expressive" })), config);
  await page.goto("/#/components/date-picker");
  const preview = page.locator(".datepicker-preview");
  if (config.width < 600) await page.locator('#example-presets button[data-value="range"]').click();
  await preview.getByRole("button", { name: config.locale === "fa" ? "انتخاب تاریخ" : "Choose date", exact: true }).click();
  await expect(preview.locator("dialog")).toBeVisible();
  expect((await new AxeBuilder({ page }).include(".datepicker-preview").analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: `reports/datepicker-2026-11-11/${config.locale}-${config.theme}-${config.width}.png` });
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await preview.locator("dialog").evaluate(node => getComputedStyle(node).animationName)).toBe("none");
  await page.keyboard.press("Escape"); await expect(preview.locator("dialog")).not.toBeVisible();
});

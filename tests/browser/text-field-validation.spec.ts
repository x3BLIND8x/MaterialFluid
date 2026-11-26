import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
for (const config of [{ preset: "email", invalid: "wrong", valid: "alex@example.com" }, { preset: "website", invalid: "example", valid: "https://example.com" }, { preset: "phone", invalid: "123", valid: "+12025550123" }]) test(`${config.preset} preset validates by default and keeps its live input editable`, async ({ page }) => {
  await page.goto("/#/components/text-field"); await page.locator(`#example-presets button[data-value="${config.preset}"]`).click();
  const form = page.locator(".text-field-preview"), input = form.locator('input.mf-input:not([type="hidden"])').first();
  await input.fill(config.invalid); await input.blur(); await expect(input).toHaveAttribute("aria-invalid", "true"); expect(await input.evaluate(node => (node as HTMLInputElement).checkValidity())).toBe(false);
  await input.fill(config.valid); await input.blur(); await expect(input).not.toHaveAttribute("aria-invalid", "true"); expect(await input.evaluate(node => (node as HTMLInputElement).checkValidity())).toBe(true);
  if (config.preset === "phone") {
    const selector = form.getByRole("combobox", { name: "Country calling code", exact: true }); await expect(selector).toHaveValue("+1"); await expect(selector).not.toContainText("United States"); const triggerBox = await selector.boundingBox(); const fieldBox = await form.locator(".mf-input-wrap").first().boundingBox(); expect(triggerBox!.width).toBeLessThan(115); expect(triggerBox!.y).toBeGreaterThanOrEqual(fieldBox!.y); expect(triggerBox!.y + triggerBox!.height).toBeLessThanOrEqual(fieldBox!.y + fieldBox!.height); await selector.click();
    const iran = page.getByRole("option", { name: "Iran +98", exact: true }); await expect(iran.locator("svg")).toHaveCount(1); await expect(iran).toHaveText("Iran +98"); await iran.click();
    await expect(input).toHaveValue("20 2555 0123"); await input.fill("+989121234567"); await input.blur(); expect(await input.evaluate(node => (node as HTMLInputElement).checkValidity())).toBe(true);
  }
  await page.getByRole("tab", { name: "Documentation", exact: true }).click(); await expect(page.locator(".usage-code")).toContainText("validate");
  await page.getByRole("button", { name: "Web Components", exact: true }).click(); await expect(page.locator(".usage-code")).toContainText("validate"); if (config.preset === "phone") await expect(page.locator(".usage-code")).toContainText("country-select");
});
test("phone Web adapter exposes country selection and validity", async ({ page }) => {
  await page.goto("/#/components/text-field"); await page.evaluate(async () => {
    const { defineMaterialFluidTextField } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx")); defineMaterialFluidTextField();
    const field = document.createElement("mf-text-field"); field.id = "web-phone"; field.setAttribute("type", "tel"); field.setAttribute("label", "Phone"); field.setAttribute("validate", ""); field.setAttribute("country-select", ""); field.setAttribute("country", "IR"); field.value = "+989121234567"; document.body.prepend(field); await field.updateComplete;
  });
  const field = page.locator("#web-phone"); await expect(field.getByRole("combobox", { name: "Country calling code", exact: true })).toBeVisible(); expect(await field.evaluate(node => (node as HTMLElementTagNameMap["mf-text-field"]).checkValidity())).toBe(true);
  await field.locator("input.mf-input").fill("1"); await field.locator("input.mf-input").blur(); expect(await field.evaluate(node => (node as HTMLElementTagNameMap["mf-text-field"]).checkValidity())).toBe(false);
});
for (const config of [{ locale: "en", theme: "light", width: 1440 }, { locale: "fa", theme: "dark", width: 390 }]) test(`phone field layout ${config.locale} ${config.width}`, async ({ page }) => {
  await page.setViewportSize({ width: config.width, height: 950 }); await page.addInitScript(config => localStorage.setItem("materialfluid.preferences", JSON.stringify(config)), config); await page.goto("/#/components/text-field"); await page.locator('#example-presets button[data-value="phone"]').click();
  const form = page.locator(".text-field-preview"); await expect(form.getByRole("combobox")).toBeVisible(); await form.scrollIntoViewIfNeeded();
  expect((await new AxeBuilder({ page }).include(".text-field-preview").analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await form.screenshot({ path: `reports/field-validation-2026-11-11/phone-${config.locale}-${config.width}.png` });
});

test("multiline belongs to Text Field and has one outer surface",async({page})=>{
  await page.goto('/#/components/text-field');
  await expect(page.locator('.catalogue-tree a[href="#/components/textarea"]')).toHaveCount(0);
  await page.locator('#example-presets button[data-value="multiline"]').click();
  const textarea=page.locator('.demo-primary textarea');
  await textarea.fill('First line\nAnother line');
  await textarea.focus();
  const paint=await textarea.evaluate(element=>({border:getComputedStyle(element).borderTopWidth,outline:getComputedStyle(element).outlineWidth,background:getComputedStyle(element).backgroundColor}));
  expect(paint).toEqual({border:'0px',outline:'0px',background:'rgba(0, 0, 0, 0)'});
  await page.getByRole('tab',{name:'Documentation',exact:true}).click();
  await page.getByRole('button',{name:'React',exact:true}).click();
  await expect(page.locator('.usage-code')).toContainText('multiline');
  await expect(page.locator('.usage-code')).not.toContainText('Textarea');
});

test("search uses one clear action and suppresses the native duplicate",async({page})=>{
  await page.goto('/#/components/text-field');
  await page.locator('#example-presets button[data-value="search"]').click();
  const form=page.locator('.text-field-preview');
  const input=form.locator('input[type=search]');
  await input.fill('Project');
  expect(await page.evaluate(()=>Array.from(document.styleSheets).some(sheet=>{
    try { return Array.from(sheet.cssRules).some(rule=>rule.cssText.includes('input[type="search"]::-webkit-search-cancel-button') && rule.cssText.includes('display: none')); }
    catch { return false; }
  }))).toBe(true);
  await expect(form.getByRole('button',{name:'Clear text',exact:true})).toHaveCount(1);
  await form.getByRole('button',{name:'Clear text',exact:true}).click();
  await expect(input).toHaveValue('');
});

test('Text Field loses its caret when clicking outside, including grouped controls',async({page})=>{
  await page.goto('/#/components/text-field');
  const input=page.locator('.text-field-preview input.mf-input').first();
  await input.focus();await expect(input).toBeFocused();
  await page.locator('#text-field-appearance button[data-value="sm"]').click();
  await expect(input).not.toBeFocused();
  expect(await input.evaluate(element=>getComputedStyle(element).caretColor)).toBe('rgba(0, 0, 0, 0)');
  await input.focus();await input.fill('Alex');await expect(input).toBeFocused();
  expect(await input.evaluate(element=>getComputedStyle(element).caretColor)).not.toBe('rgba(0, 0, 0, 0)');
  await page.locator('h1').click();await expect(input).not.toBeFocused();
});

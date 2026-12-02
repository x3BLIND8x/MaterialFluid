import { expect, test } from "@playwright/test";
import type { MaterialFluidTextFieldElement } from "../../src/kit/text-field-elements";

test("Text Field Web native input events, quiet setters, defaults, reset, multiline and reconnect", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto("/#/components/text-field");
  await page.evaluate(async () => {
    const { defineMaterialFluidTextField } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx")); defineMaterialFluidTextField();
    const form = document.createElement("form"); form.id = "field-web-fixture";
    form.innerHTML = '<mf-text-field label="Name" name="name" value="Alex" maxlength="30" supporting-text="Normal help" prefix-text="@" trailing-icon="close" trailing-icon-label="Clear name" motion="expressive"></mf-text-field>';
    document.body.append(form);
    const field = form.querySelector("mf-text-field")!;
    Object.assign(window, { fieldEvents: [] });
    for (const type of ["input", "change", "trailing"]) field.addEventListener(type, event => {
      (window as unknown as { fieldEvents: unknown[] }).fieldEvents.push({ type, target: event.target === field, detail: (event as CustomEvent).detail });
    });
  });
  const fixture = page.locator("#field-web-fixture"), field = fixture.locator("mf-text-field"), input = fixture.getByRole("textbox", { name: "Name", exact: true });
  await expect(input).toHaveValue("Alex"); await input.fill("Ada"); await input.press("Tab");
  expect(await page.evaluate(() => (window as unknown as { fieldEvents: unknown[] }).fieldEvents)).toEqual([
    { type: "input", target: true, detail: { value: "Ada", isEmpty: false, isAutofilled: false } },
    { type: "change", target: true, detail: { value: "Ada", isEmpty: false, isAutofilled: false } },
  ]);
  await field.evaluate(async node => {
    const host = node as MaterialFluidTextFieldElement;
    host.setValue("Quiet"); host.defaultValue = "Reset value"; await host.updateComplete;
  });
  await expect(input).toHaveValue("Quiet"); await expect(fixture.getByLabel("5 of 30 characters")).toBeVisible();
  expect(await field.evaluate(node => { const host = node as MaterialFluidTextFieldElement; host.select(); return [host.input!.selectionStart, host.input!.selectionEnd]; })).toEqual([0, 5]);

  expect(await fixture.evaluate(node => new FormData(node as HTMLFormElement).get("name"))).toBe("Quiet");
  await fixture.evaluate(node => { node.addEventListener("reset", event => event.preventDefault(), { once: true }); (node as HTMLFormElement).reset(); });
  await expect(input).toHaveValue("Quiet");
  await fixture.evaluate(node => (node as HTMLFormElement).reset()); await expect(input).toHaveValue("Reset value");
  await field.evaluate(async node => { const host = node as MaterialFluidTextFieldElement; host.type = "multiline"; await host.updateComplete; host.setValue("Line one\nLine two"); await host.updateComplete; });
  await expect(fixture.locator("textarea")).toHaveValue("Line one\nLine two");
  expect(await fixture.locator("textarea").evaluate(node => getComputedStyle(node).borderTopWidth)).toBe("0px");
  const action = fixture.getByRole("button", { name: "Clear name" }); await action.focus(); await action.press("Space");
  expect(await page.evaluate(() => (window as unknown as { fieldEvents: { type: string; detail: { value: string } }[] }).fieldEvents.filter(event => event.type === "trailing").map(event => event.detail.value))).toEqual(["Line one\nLine two"]);
  await field.evaluate(async node => { node.remove(); await new Promise(resolve => setTimeout(resolve, 0)); document.querySelector("#field-web-fixture")!.append(node); await (node as MaterialFluidTextFieldElement).updateComplete; });
  await expect(fixture.locator("textarea")).toHaveValue("Line one\nLine two");
  await field.evaluate(async node => { const host = node as MaterialFluidTextFieldElement; host.type = "hidden"; await host.updateComplete; host.type = "text"; await host.updateComplete; });
  await expect(input).toHaveValue("Line oneLine two"); await input.fill("Editable again"); await expect(input).toHaveValue("Editable again");
  expect(errors).toEqual([]);
});

test("Text Field native validation, hidden values, fieldset disabling and restored/autofilled values", async ({ page }) => {
  await page.goto("/#/components/text-field");
  await page.evaluate(async () => {
    const { defineMaterialFluidTextField } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx")); defineMaterialFluidTextField();
    const form = document.createElement("form"); form.id = "field-validation-fixture";
    form.innerHTML = '<fieldset><mf-text-field label="Email" type="email" name="email" required maxlength="60" supporting-text="Email address" motion="expressive"></mf-text-field></fieldset>';
    document.body.append(form);
  });
  const field = page.locator("#field-validation-fixture mf-text-field"), input = field.getByRole("textbox", { name: "Email" });
  await expect(input).toBeVisible(); expect(await field.evaluate(node => (node as MaterialFluidTextFieldElement).checkValidity())).toBe(false);
  await input.fill("user@example.com"); expect(await field.evaluate(node => (node as MaterialFluidTextFieldElement).checkValidity())).toBe(true);
  expect(await field.evaluate(node => { const host = node as MaterialFluidTextFieldElement; host.setCustomValidity("Custom error"); const invalid = !host.checkValidity() && host.validationMessage === "Custom error" && !!host.validity?.customError; host.setCustomValidity(""); return invalid && host.checkValidity() && host.name === "email" && host.form?.id === "field-validation-fixture"; })).toBe(true);

  await field.evaluate(async node => { const host = node as MaterialFluidTextFieldElement; host.setError(true, "Try again"); await host.updateComplete; });
  await expect(field.getByRole("alert")).toHaveText("Try again");
  await field.evaluate(async node => { const host = node as MaterialFluidTextFieldElement; host.setError(false); await host.updateComplete; });
  await expect(field.locator(".mf-field-hint")).toHaveText("Email address");
  const restored = await field.evaluate(async node => {
    const host = node as MaterialFluidTextFieldElement, details: unknown[] = [];
    host.addEventListener("input", event => details.push((event as CustomEvent).detail));
    host.input!.value = "Restored"; window.dispatchEvent(new PageTransitionEvent("pageshow"));
    await new Promise(resolve => setTimeout(resolve, 30));
    const count = host.querySelector(".mf-character-count")?.getAttribute("aria-label");
    host.input!.value = "Autofilled";
    for (let i = 0; i < 2; i++) host.input!.dispatchEvent(new AnimationEvent("animationstart", { animationName: "mf-field-autofill" }));
    return { count, details };
  });
  expect(restored).toEqual({ count: "8 of 60 characters", details: [{ value: "Autofilled", isEmpty: false, isAutofilled: true }] });
  await field.evaluate(async node => { const host = node as MaterialFluidTextFieldElement; host.input!.value = "Restored again"; window.dispatchEvent(new PageTransitionEvent("pageshow")); host.setLabel("Restored email"); await host.updateComplete; });
  await expect(field.locator("input")).toHaveValue("Restored again");

  await field.evaluate(async node => { const host = node as MaterialFluidTextFieldElement; host.type = "hidden"; host.setValue("saved"); await host.updateComplete; });
  await expect(field.locator(".mf-field")).toBeHidden();
  expect(await page.locator("#field-validation-fixture").evaluate(node => new FormData(node as HTMLFormElement).get("email"))).toBe("saved");
  await page.locator("#field-validation-fixture fieldset").evaluate(node => { (node as HTMLFieldSetElement).disabled = true; });
  expect(await field.evaluate(node => (node as MaterialFluidTextFieldElement).isDisabled())).toBe(true);
  expect(await page.locator("#field-validation-fixture").evaluate(node => new FormData(node as HTMLFormElement).has("email"))).toBe(false);
});

for (const config of [
  { locale: "en", theme: "light", width: 1440 }, { locale: "fa", theme: "dark", width: 1440 },
  { locale: "en", theme: "dark", width: 390 }, { locale: "fa", theme: "light", width: 390 },
]) test(`Text Field configuration ${config.locale} ${config.theme} ${config.width}`, async ({ page }) => {
  test.setTimeout(90000);
  const fa = config.locale === "fa", errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.setViewportSize({ width: config.width, height: 1000 });
  await page.addInitScript(config => localStorage.setItem("materialfluid.preferences", JSON.stringify({ ...config, motion: "expressive" })), config);
  await page.goto("/#/components/text-field");
  const preview = page.locator(".text-field-preview");
  await expect(preview.getByRole("textbox")).toBeVisible();
  await preview.getByRole("textbox").fill("Alex"); await expect(preview.getByRole("textbox")).toHaveValue("Alex");
  await preview.getByRole("button", { name: fa ? "ارسال" : "Submit", exact: true }).click(); await expect(preview.locator("output")).toContainText("Alex");

  await expect(page.locator(".text-field-configuration section")).toHaveCount(4);
  await expect(page.locator(".usage-code")).toHaveCount(0);
  for (const size of ["sm", "md", "lg"]) {
    await page.locator(`#text-field-appearance button[data-value="${size}"]`).click();
    await expect(preview.locator(".mf-field")).toHaveClass(new RegExp(`mf-scale--${size}`));
  }
  await page.locator('#example-presets button[data-value="amount"]').click();
  await expect(preview.locator("input")).toHaveValue("25");
  expect(await preview.evaluate(node => new FormData(node as HTMLFormElement).get("amount"))).toBe("25");
  await expect(preview.locator("[data-field-prefix]")).toHaveText("$");
  await expect(preview.locator("[data-field-suffix]")).toHaveText("USD");
  await page.locator('#example-presets button[data-value="multiline"]').click();
  await expect(preview.locator("textarea")).toBeVisible(); await preview.locator("textarea").fill("Two\nLines");
  await expect(preview.locator("textarea")).toHaveValue("Two\nLines");
  await expect(preview.getByLabel(fa ? "9 از 200 نویسه" : "9 of 200 characters")).toBeVisible();
  expect(await preview.locator("textarea").evaluate(node => getComputedStyle(node).borderTopWidth)).toBe("0px");
  await page.locator('#example-presets button[data-value="required"]').click();
  await expect(preview.locator("input")).toHaveAttribute("required", "");
  await page.locator("#text-field-behavior").getByRole("switch", { name: fa ? "پنهان کردن ستاره الزام" : "Hide required asterisk" }).click();
  await expect(preview.locator("input")).toHaveAttribute("required", "");
  expect(await preview.locator("label").textContent()).not.toContain("*");
  await page.locator('#example-presets button[data-value="counter"]').click();
  const clear = preview.getByRole("button", { name: fa ? "پاک کردن متن" : "Clear text", exact: true });
  await clear.focus(); await clear.press("Space"); await expect(preview.getByRole("textbox")).toHaveValue("");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  expect((await new AxeBuilder({ page }).include(".text-field-preview").analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: `reports/text-field-2026-11-10/${config.locale}-${config.theme}-${config.width}.png`, fullPage: true });
  await page.getByRole("tab", { name: fa ? "مستندات" : "Documentation", exact: true }).click();
  await expect(page.locator(".usage-code")).toContainText("TextField");
  await page.getByRole("button", { name: "Web Components", exact: true }).click();
  await expect(page.locator(".usage-code")).toContainText("mf-text-field");
  await expect(page.locator(".usage-code")).toContainText('maxlength="20"');
  expect(errors).toEqual([]);
});

test("every Text Field Web recipe executes with native values and working named trailing actions", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/#/components/text-field"); await expect(page.locator(".text-field-preview")).toBeVisible();
  for (const preset of ["standard", "email", "password", "amount", "phone", "website", "search", "multiline", "counter", "error", "readonly", "disabled", "required", "hidden"]) {
    const result = await page.evaluate(async preset => {
      document.querySelector("#field-recipe-fixture")?.remove();
      const { applyTextFieldPreset, textFieldExampleCode } = await import(/* @vite-ignore */ String("/tests/fixtures/legacy-recipes/text-field-playground-model.ts"));
      const value = applyTextFieldPreset(preset), code = textFieldExampleCode(value, "web");
      const template = document.createElement("template"); template.innerHTML = code;
      const scripts = Array.from(template.content.querySelectorAll("script")); const modules = scripts.map(script => script.textContent ?? ""); scripts.forEach(script => script.remove());
      const form = document.createElement("form"); form.id = "field-recipe-fixture"; form.append(template.content); document.body.append(form);
      for (const body of modules) {
        const source = body.replace('import "materialfluid/styles.css";', '')
          .replaceAll('"materialfluid/elements"', JSON.stringify(location.origin + "/src/kit/elements.tsx"))
          .replaceAll('"materialfluid/icons"', JSON.stringify(location.origin + "/src/kit/material-icons.ts"))
          .replaceAll('"materialfluid"', JSON.stringify(location.origin + "/src/kit/index.ts"));
        const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
        try { await import(/* @vite-ignore */ url); } finally { URL.revokeObjectURL(url); }
      }
      const field = form.querySelector("mf-text-field") as MaterialFluidTextFieldElement; await field.updateComplete;
      const before = field.getValue(), formValue = new FormData(form).get(value.name), multiline = field.input instanceof HTMLTextAreaElement;
      if (value.trailingIcon && value.trailingIconLabel) { (field.trailingIcon as HTMLButtonElement).click(); await field.updateComplete; }
      return { before, after: field.getValue(), formValue, multiline, expected: value.value, name: value.name, disabled: value.disabled, trailing: !!(value.trailingIcon && value.trailingIconLabel) };
    }, preset);
    expect(result.before, preset).toBe(result.expected);
    expect(result.formValue, preset).toBe(result.disabled ? null : result.expected);
    expect(result.multiline, preset).toBe(preset === "multiline");
    expect(result.after, preset).toBe(result.trailing ? "" : result.expected);
  }
});

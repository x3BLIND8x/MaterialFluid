import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { applySelectPreset, selectExampleCode, selectPresets } from "../../src/showcase/select-playground-model";

test("Select keeps trigger focus, skips disabled options, commits Tab and submits ids", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto("/#/components/select");
  await page.evaluate(async () => {
    const { default: React } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react.js"));
    const { default: { createRoot } } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react-dom_client.js"));
    const { Select, SelectOption, MaterialFluidProvider } = await import(/* @vite-ignore */ String("/src/kit/index.ts"));
    const mount = document.createElement("div"); mount.id = "select-fixture"; document.body.append(mount);
    createRoot(mount).render(React.createElement(MaterialFluidProvider, { motion: "expressive" }, React.createElement("form", null,
      React.createElement(Select, { label: "Fruit", name: "fruit", defaultValue: "apple", menu: { container: document.body, maxHeight: "240px" }, options: [{ id: "apple", text: "Apple" }, { id: "banana", text: "Banana", disabled: true }, { id: "cherry", text: "Cherry" }] }),
      React.createElement(Select, { label: "Meal", name: "meal", menu: { container: document.body, maxHeight: "240px" } }, React.createElement(SelectOption, { value: "fruit", label: "Fruit category" }, React.createElement(SelectOption, { value: "pear", label: "Pear" }, "Other text"), React.createElement(SelectOption, { value: "plum" }, "Plum"))),
      React.createElement("button", { type: "button" }, "Next field"))));
  });
  const fixture = page.locator("#select-fixture"), select = fixture.getByRole("combobox", { name: "Fruit", exact: true });
  await select.focus(); await select.press("ArrowDown");
  await expect(select).toBeFocused(); await expect(page.getByRole("listbox", { name: "Fruit", exact: true })).toBeVisible();
  expect(await page.getByRole("listbox", { name: "Fruit", exact: true }).evaluate(node => !!node.closest("[data-mf-portal-scope].mf-root"))).toBe(true);
  await select.press("ArrowDown");
  await expect(page.getByRole("option", { name: "Cherry", exact: true })).toHaveAttribute("data-highlighted");
  await expect(page.getByRole("option", { name: "Cherry", exact: true })).toHaveAttribute("data-keyboard-active", "true");
  await page.getByRole("option", { name: "Apple", exact: true }).evaluate(node => { (node as HTMLElement).style.display = "none"; });
  await select.press("Home");
  await expect(page.getByRole("option", { name: "Cherry", exact: true })).toHaveAttribute("data-highlighted");
  await select.press("Tab");
  await expect(fixture.getByRole("button", { name: "Meal", exact: true })).toBeFocused();
  await expect(select).toContainText("Cherry");
  await select.press("Home");
  await expect(page.getByRole("option", { name: "Apple", exact: true })).toHaveAttribute("data-highlighted");
  await select.press("Escape"); await expect(select).toContainText("Cherry");
  await select.press("End");
  await expect(page.getByRole("option", { name: "Cherry", exact: true })).toHaveAttribute("data-highlighted");
  await select.press("Escape");
  expect(await fixture.locator("form").evaluate(node => new FormData(node as HTMLFormElement).get("fruit"))).toBe("cherry");
  const lifecycle = await select.evaluate(node => {
    const api = node as unknown as import("../../src/kit/select-api").SelectHandle;
    const states: boolean[] = [];
    api.on("open", event => states.push(event.select === api && api.isOpen()));
    api.on("close", event => states.push(event.select === api && !api.isOpen()));
    api.open("keyboard"); const expanded = api.getAttribute("aria-expanded");
    api.close().open(); const reopened = api.isOpen();
    api.disable().open(); const blocked = !api.isOpen();
    api.enable();
    let removed = 0;
    const handler = () => { removed++; };
    api.on("open", handler).on("open", handler).off("open", handler);
    api.open().close();
    return { states: states.slice(0, 4), expanded, reopened, blocked, removed };
  });
  expect(lifecycle).toEqual({ states: [true, true, true, true], expanded: "true", reopened: true, blocked: true, removed: 0 });
  const meal = fixture.getByRole("button", { name: "Meal", exact: true });
  await meal.click();
  await expect(page.getByRole("menuitem", { name: "Fruit category", exact: true })).toBeVisible();
  await page.getByRole("menuitem", { name: "Fruit category", exact: true }).focus();
  await page.getByRole("menuitem", { name: "Fruit category", exact: true }).press("ArrowRight");
  expect(await page.getByRole("menuitem", { name: "Pear", exact: true }).evaluate(node => !!node.closest("[data-mf-portal-scope]"))).toBe(true);
  await page.getByRole("menuitem", { name: "Pear", exact: true }).click();
  await expect(meal).toContainText("Pear");
  expect(await fixture.locator("form").evaluate(node => new FormData(node as HTMLFormElement).get("meal"))).toBe("pear");
  expect(errors).toEqual([]);
});

test("Select Web declarative options, quiet methods, native reset and reconnect", async ({ page }) => {
  await page.goto("/#/components/select");
  await page.evaluate(async () => {
    const { defineMaterialFluidSelect } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx")); defineMaterialFluidSelect(); defineMaterialFluidSelect("mf-choice");
    const form = document.createElement("form"); form.id = "web-select-fixture";
    form.innerHTML = '<mf-select style="width:280px" label="Calendar" name="calendar" value="gregorian" motion="expressive"><mf-select-option value="gregorian" label="Gregorian">Other text</mf-select-option><mf-select-option value="persian">Persian</mf-select-option><mf-select-option><strong>Fallback</strong></mf-select-option></mf-select><button type="reset">Reset calendar</button>';
    document.body.append(form);
    const custom = document.createElement("mf-choice"); custom.setAttribute("label", "Custom choice"); custom.setAttribute("value", "Custom"); custom.style.width = "240px";
    custom.innerHTML = '<mf-choice-option label="Custom">Other text</mf-choice-option>'; form.append(custom);
  });
  const fixture = page.locator("#web-select-fixture"), host = fixture.locator("mf-select"), trigger = fixture.getByRole("combobox", { name: "Calendar", exact: true });
  await expect(trigger).toContainText("Gregorian");
  await expect(fixture.getByRole("combobox", { name: "Custom choice", exact: true })).toContainText("Custom");
  expect(await host.evaluate(node => {
    const field = node as import("../../src/kit/select-elements").MaterialFluidSelectElement;
    return { fallback: field.getOptions().at(-1)?.id, width: Math.round(node.getBoundingClientRect().width), fieldWidth: Math.round(field.element!.getBoundingClientRect().width) };
  })).toEqual({ fallback: "Fallback", width: 280, fieldWidth: 280 });
  await host.evaluate(async node => { node.setAttribute("layer", "top"); const field = node as import("../../src/kit/select-elements").MaterialFluidSelectElement; await field.updateComplete; field.open("keyboard"); });
  await expect(page.getByRole("listbox", { name: "Calendar", exact: true })).toBeVisible();
  expect(await page.getByRole("listbox", { name: "Calendar", exact: true }).evaluate(node => !!node.closest(":popover-open"))).toBe(true);
  await trigger.press("Escape");
  await trigger.click(); await page.getByRole("option", { name: "Persian", exact: true }).click();
  await expect(trigger).toContainText("Persian");
  expect(await fixture.evaluate(node => new FormData(node as HTMLFormElement).get("calendar"))).toBe("persian");
  await fixture.getByRole("button", { name: "Reset calendar", exact: true }).click();
  await expect(trigger).toContainText("Gregorian");
  const nativeEvents = await host.evaluate(async node => {
    const events: { value: string }[] = [];
    node.addEventListener("change", event => events.push((event as CustomEvent).detail));
    const native = node.querySelector("select")!; native.value = "persian"; native.dispatchEvent(new Event("change", { bubbles: true }));
    await (node as import("../../src/kit/select-elements").MaterialFluidSelectElement).updateComplete;
    native.value = "gregorian"; window.dispatchEvent(new PageTransitionEvent("pageshow"));
    node.setAttribute("supporting-text", "Restored help");
    await (node as import("../../src/kit/select-elements").MaterialFluidSelectElement).updateComplete;
    return events;
  });
  expect(nativeEvents).toHaveLength(1); expect(nativeEvents[0].value).toBe("persian");
  await expect(trigger).toContainText("Gregorian");
  await host.evaluate(async node => {
    const field = node as import("../../src/kit/select-elements").MaterialFluidSelectElement;
    field.setOptions([{ id: "a", text: "Alpha" }, { id: "b", text: "Beta" }]).setValue("b");
    await field.updateComplete;
  });
  await expect(trigger).toContainText("Beta");
  await host.evaluate(async node => {
    const parent = node.parentElement!; node.remove(); await Promise.resolve(); parent.prepend(node);
  });
  await expect(trigger).toContainText("Beta");
});

for (const [locale, theme, width] of [["en", "light", 1440], ["en", "dark", 390], ["fa", "dark", 1440], ["fa", "light", 390]] as const) {
  test(`Select configuration ${locale} ${theme} ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/#/components/select");
    await page.evaluate(settings => localStorage.setItem("materialfluid.preferences", JSON.stringify({ ...settings, motion: "expressive" })), { locale, theme });
    await page.reload();
    const preview = page.locator(".select-preview");
    await expect(preview.getByRole("combobox")).toBeVisible();
    await expect(page.locator(".select-configuration > section")).toHaveCount(4);
    await preview.getByRole("combobox").click();
    await page.getByRole("option", { name: locale === "fa" ? "سیب" : "Apple", exact: true }).click();
    await expect(preview.getByRole("combobox")).toContainText(locale === "fa" ? "سیب" : "Apple");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).include(".select-preview").analyze()).violations).toEqual([]);
    await page.screenshot({ path: `reports/select-2026-11-10/${locale}-${theme}-${width}.png`, fullPage: false });
  });
}

test("all Select Web preset recipes render their selected configuration", async ({ page }) => {
  await page.goto("/#/components/select");
  await page.evaluate(async () => {
    const { defineMaterialFluidSelect } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx")); defineMaterialFluidSelect();
  });
  for (const preset of selectPresets) {
    const example = applySelectPreset(preset);
    await page.evaluate(async recipe => {
      document.querySelector("#select-recipe")?.remove();
      const parsed = new DOMParser().parseFromString(recipe, "text/html").querySelector("mf-select")!;
      const host = document.importNode(parsed, true) as import("../../src/kit/select-elements").MaterialFluidSelectElement;
      host.id = "select-recipe"; document.body.append(host); await host.updateComplete;
    }, selectExampleCode(example, "web"));
    const host = page.locator("#select-recipe");
    await expect(host.locator(".mf-select-trigger")).toBeVisible();
    if (example.disabled) await expect(host.locator(".mf-select-trigger")).toBeDisabled();
    else await expect(host.locator(".mf-select-trigger")).toBeEnabled();
    expect(await host.evaluate(node => (node as import("../../src/kit/select-elements").MaterialFluidSelectElement).getOptions().length)).toBe(example.options.length);
  }
});

test("Select keeps expressive settings while honoring system reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/components/select");
  await page.evaluate(() => localStorage.setItem("materialfluid.preferences", JSON.stringify({ locale: "en", theme: "light", motion: "expressive" })));
  await page.reload();
  await page.locator(".select-preview").getByRole("combobox").click();
  const option = page.getByRole("option", { name: "Apple", exact: true });
  await expect(option).toBeVisible();
  expect(await option.evaluate(node => {
    const style = getComputedStyle(node);
    return style.animationName === "none" || parseFloat(style.animationDuration) <= .01;
  })).toBe(true);
  await option.click(); await expect(page.locator(".select-preview").getByRole("combobox")).toContainText("Apple");
});

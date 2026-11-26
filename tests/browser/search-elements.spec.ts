import { expect, test } from "@playwright/test";
import type { MaterialFluidSearchElement } from "../../src/kit/search-elements";

test("Search Web query events, suggestion selection, forms, defaults and runtime API", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 950 }); await page.goto("/#/components/text-field");
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.evaluate(async () => {
    const { defineMaterialFluidSearch } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx")); defineMaterialFluidSearch();
    const form = document.createElement("form"); form.id = "web-search-fixture"; form.style.cssText = "width:480px;margin:20px";
    form.innerHTML = '<mf-search name="query" value="Initial" aria-label="Notes" placeholder="Search notes" motion="expressive" no-collapse-on-blur trailing-icon="tune" trailing-label="Filters"><mf-search-suggestion label="Chosen note" value="chosen" group="recent" supporting-text="One">Other text</mf-search-suggestion><mf-search-suggestion group="other">Travel</mf-search-suggestion></mf-search><button type="reset">Reset search</button>';
    Object.assign(window, { webSearchEvents: [], rawSearchEvents: [] });
    const host = form.querySelector("mf-search")!;
    for (const name of ["input", "change", "select", "open", "close", "action"]) host.addEventListener(name, event => (window as unknown as { webSearchEvents: unknown[] }).webSearchEvents.push({ type: name, host: event.target === host, detail: (event as CustomEvent).detail }));
    host.on("input", event => (window as unknown as { rawSearchEvents: unknown[] }).rawSearchEvents.push({ value: event.value, same: event.component === host.input }));
    document.body.prepend(form);
  });
  const fixture = page.locator("#web-search-fixture"), host = fixture.locator("mf-search"), input = host.getByRole("combobox", { name: "Notes", exact: true });
  await expect(input).toHaveValue("Initial");
  await host.evaluate(async node => { const api = node as MaterialFluidSearchElement; api.setValue("Quiet").clear(); await api.updateComplete; });
  await expect(input).toHaveValue("");
  expect(await page.evaluate(() => (window as unknown as { webSearchEvents: { type: string }[] }).webSearchEvents.filter(event => event.type === "input"))).toEqual([]);
  await input.fill("Typed"); await input.press("Enter");
  expect(await fixture.evaluate(node => new FormData(node as HTMLFormElement).getAll("query"))).toEqual(["Typed"]);
  expect(await fixture.evaluate(node => (node as HTMLFormElement).elements.namedItem("query") instanceof HTMLInputElement)).toBe(true);
  await input.press("ArrowDown"); await input.press("Enter");
  await expect(input).toHaveValue("chosen"); await expect(host).not.toHaveAttribute("open");
  const events = await page.evaluate(() => (window as unknown as { webSearchEvents: { type: string; host: boolean; detail: { value?: string } | null }[] }).webSearchEvents);
  expect(events.filter(event => event.type === "input").map(event => event.detail?.value)).toEqual(["Typed"]);
  expect(events.filter(event => event.type === "change").map(event => event.detail?.value)).toEqual(["Typed"]);
  expect(events.filter(event => event.type === "select").map(event => event.detail?.value)).toEqual(["chosen"]);
  expect(events.every(event => event.host)).toBe(true);
  expect(await page.evaluate(() => (window as unknown as { rawSearchEvents: unknown[] }).rawSearchEvents)).toEqual([{ value: "Typed", same: true }]);
  await host.getByRole("button", { name: "Filters", exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as { webSearchEvents: { type: string; detail: unknown }[] }).webSearchEvents.filter(event => event.type === "action").at(-1)?.detail)).toEqual({ value: "trailing-icon" });
  await host.evaluate(async node => { const api = node as MaterialFluidSearchElement; api.addTrailingItem({ id: "extra", type: "icon", content: "info", ariaLabel: "Extra" }); api.setValue("Loud", true); await api.updateComplete; });
  await expect(host.getByRole("button", { name: "Filters", exact: true })).toBeVisible(); await expect(host.getByRole("button", { name: "Extra", exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { rawSearchEvents: { value: string }[] }).rawSearchEvents.map(event => event.value))).toEqual(["Typed", "Loud"]);
  await fixture.getByRole("button", { name: "Reset search", exact: true }).click(); await expect(input).toHaveValue("Initial");
  await host.evaluate(async node => { node.setAttribute("value", "New default"); await (node as MaterialFluidSearchElement).updateComplete; });
  await expect(input).toHaveValue("New default");
  expect(errors).toEqual([]);
});

test("Search Web custom names, fieldset disable and same-turn reconnection preserve a real top layer", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 950 }); await page.goto("/#/components/text-field");
  await page.evaluate(async () => {
    const { defineMaterialFluidSearch } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx")); defineMaterialFluidSearch("mf-find");
    const fieldset = document.createElement("fieldset"); fieldset.id = "search-fieldset"; fieldset.style.width = "480px";
    fieldset.innerHTML = '<mf-find name="find" aria-label="Find" motion="expressive"><mf-find-suggestion label="One" value="one"></mf-find-suggestion></mf-find>';
    document.body.prepend(fieldset);
  });
  const fieldset = page.locator("#search-fieldset"), host = fieldset.locator("mf-find"), input = host.getByRole("combobox", { name: "Find", exact: true });
  await input.focus(); await expect(input).toHaveAttribute("aria-expanded", "true");
  await host.evaluate(node => { const parent = node.parentElement!; node.remove(); parent.append(node); });
  await expect.poll(() => input.evaluate(node => !!node.closest(":popover-open"))).toBe(true);
  await fieldset.evaluate(node => { (node as HTMLFieldSetElement).disabled = true; });
  await expect(input).toBeDisabled(); await expect(input).toHaveAttribute("aria-expanded", "false");
  expect(await host.evaluate(node => (node as MaterialFluidSearchElement).isDisabled())).toBe(true);
  await fieldset.evaluate(node => { (node as HTMLFieldSetElement).disabled = false; });
  await expect(input).toBeEnabled(); await input.focus(); await expect(page.getByRole("option", { name: "One", exact: true })).toBeVisible();
  await page.getByRole("option", { name: "One", exact: true }).click(); await expect(input).toHaveValue("one");
  await host.evaluate(async node => { const parent = node.parentElement!; node.remove(); await new Promise(resolve => setTimeout(resolve, 0)); parent.append(node); await (node as MaterialFluidSearchElement).updateComplete; });
  await expect(input).toHaveValue("one");
});

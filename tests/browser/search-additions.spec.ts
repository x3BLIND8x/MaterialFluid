import { expect, test } from "@playwright/test";

async function mountSearch(page: import("@playwright/test").Page, width = 1440) {
  await page.setViewportSize({ width, height: 950 }); await page.goto("/#/components/text-field");
  await page.evaluate(async () => {
    const { default: React } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react.js"));
    const { default: { createRoot } } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react-dom_client.js"));
    const { Search, SearchSuggestion, MaterialFluidProvider } = await import(/* @vite-ignore */ String("/src/kit/index.ts"));
    const mount = document.createElement("div"); mount.id = "search-fixture"; mount.style.cssText = "position:relative;width:min(480px,calc(100vw - 40px));margin:20px"; document.body.prepend(mount);
    const record = (type: string) => (event: { value?: string; state?: string }) => {
      const state = window as unknown as { searchEvents: unknown[] }; state.searchEvents.push({ type, value: event.value, state: event.state });
    };
    Object.assign(window, { searchEvents: [] });
    createRoot(mount).render(React.createElement(MaterialFluidProvider, { motion: "expressive" }, React.createElement("form", { id: "search-form" },
      React.createElement(Search, { label: "Find messages", placeholder: "Search messages", name: "query", onInput: record("input"), onSubmit: record("submit"), onClear: record("clear"), onSuggestionSelect: record("select"), onExpand: record("open"), onCollapse: record("close") },
        React.createElement(SearchSuggestion, { group: "recent", supportingText: "Finance" }, "Invoices"), React.createElement(SearchSuggestion, { value: "Trip", group: "other" }, "Travel")),
      React.createElement("button", { type: "reset" }, "Reset query"), React.createElement("button", { type: "button" }, "Outside"))));
  });
  const input = page.locator("#search-fixture").getByRole("combobox", { name: "Find messages", exact: true });
  await expect(input).toBeVisible(); return input;
}

test("Search docked view keeps one input, keyboard selection, forms and clear event order", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  const input = await mountSearch(page);
  const identity = await input.evaluate(node => { Object.assign(window, { originalSearchInput: node }); return node.id; });
  await input.focus(); await expect(input).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("listbox", { name: "Search suggestions", exact: true })).toBeVisible();
  expect(await input.evaluate(node => !!node.closest(":popover-open"))).toBe(true);
  await input.fill("Tra"); await input.press("ArrowDown"); await input.press("Enter");
  await expect(input).toHaveValue("Trip"); await expect(input).toHaveAttribute("aria-expanded", "false");
  expect(await input.evaluate(node => node === (window as unknown as { originalSearchInput: Element }).originalSearchInput && node.id)).toBe(identity);
  expect(await page.locator("#search-form").evaluate(node => new FormData(node as HTMLFormElement).get("query"))).toBe("Trip");
  const events = await page.evaluate(() => (window as unknown as { searchEvents: { type: string }[] }).searchEvents);
  expect(events.some(event => event.type === "select")).toBe(true); expect(events.some(event => event.type === "submit")).toBe(false);
  await input.click(); await page.locator("#search-fixture").getByRole("button", { name: "Clear search", exact: true }).click();
  await expect(input).toHaveValue("");
  expect(await page.evaluate(() => (window as unknown as { searchEvents: { type: string }[] }).searchEvents.filter(event => ["input", "clear"].includes(event.type)).slice(-2).map(event => event.type))).toEqual(["input", "clear"]);
  await input.press("Escape"); await expect(input).toHaveAttribute("aria-expanded", "false");
  expect(errors).toEqual([]);
});

test("Search compact view is modal, preserves form ownership and cancels deferred focus", async ({ page }) => {
  const input = await mountSearch(page, 390); await input.focus();
  await expect(page.getByRole("dialog", { name: "Find messages", exact: true })).toBeVisible();
  expect(await input.evaluate(node => !!node.closest(":modal"))).toBe(true);
  await input.fill("Invoices"); await input.press("Enter");
  expect(await page.locator("#search-form").evaluate(node => new FormData(node as HTMLFormElement).get("query"))).toBe("Invoices");
  await page.getByRole("button", { name: "Go back", exact: true }).click();
  await expect(input).toHaveAttribute("aria-expanded", "false");
  await input.evaluate(node => {
    const api = node as unknown as import("../../src/kit/search-types").SearchHandle;
    api.expand().collapse();
  });
  await page.waitForTimeout(100); await expect(input).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator('#search-fixture .mf-search-surface')).toHaveJSProperty('open',false);
  await page.locator("#search-fixture").getByRole("button", { name: "Outside", exact: true }).focus();
  await expect(page.locator("#search-fixture").getByRole("button", { name: "Outside", exact: true })).toBeFocused();
});

import { expect, test, type Page } from "@playwright/test";
import type { DatePickerHandle } from "../../src/kit/datepicker";
type Fixture = { picker: { current: DatePickerHandle }; dateEvents: { type: string; iso?: string }[] };
async function mount(page: Page, config: Record<string, unknown> = {}) {
  await page.goto("/#/components/button");
  await page.evaluate(async config => {
    const { default: React } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react.js"));
    const { default: { createRoot } } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react-dom_client.js"));
    const { DatePicker, MaterialFluidProvider } = await import(/* @vite-ignore */ String("/src/kit/index.ts"));
    const target = document.createElement("div"); target.id = "date-fixture"; target.style.cssText = "position:relative;width:min(420px,calc(100vw - 32px));margin:16px"; document.body.prepend(target);
    const picker = React.createRef(); Object.assign(window, { picker, dateEvents: [] });
    const record = (type: string) => (event: { iso?: string }) => (window as unknown as Fixture).dateEvents.push({ type, iso: event.iso });
    createRoot(target).render(React.createElement(MaterialFluidProvider, { motion: "expressive", locale: config.calendar === "persian" ? "fa" : "en" }, React.createElement("form", { id: "date-form", onSubmit: (event: Event) => event.preventDefault() },
      React.createElement(DatePicker, { ref: picker, label: "Departure", name: "departure", defaultValue: "2026-09-10", onChange: record("change"), onOpen: record("open"), onClose: record("close"), ...config }),
      React.createElement("button", { type: "reset" }, "Reset date"), React.createElement("button", { type: "button" }, "Outside"))));
  }, config);
  await expect(page.locator("#date-fixture").getByRole("textbox", { name: "Departure", exact: true })).toBeVisible();
  return page.locator("#date-fixture");
}
test("Date Picker docked entry, complete selection, forms, quiet native API and reset", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  const fixture = await mount(page, { specialDates: [{ date: "2026-09-12", disabled: true }, { date: "2026-09-13", highlight: true, tooltip: "Holiday" }] });
  const input = fixture.getByRole("textbox", { name: "Departure", exact: true });
  await fixture.getByRole("button", { name: "Choose date", exact: true }).click();
  await expect(fixture.locator("dialog")).toHaveJSProperty("popover", "manual");
  await expect(fixture.locator('[data-date="2026-09-12"]:visible')).toBeDisabled();
  await expect(fixture.locator('[data-date="2026-09-13"]:visible')).toHaveAttribute("title", "Holiday");
  await fixture.locator('[data-date="2026-09-15"]:visible').click(); await expect(input).toHaveValue("2026/09/15");
  expect(await fixture.locator("form").evaluate(node => new FormData(node as HTMLFormElement).get("departure"))).toBe("2026-09-15");
  await page.keyboard.press("Escape"); await expect(fixture.getByRole("button", { name: "Choose date", exact: true })).toBeFocused();
  const result = await page.evaluate(() => { const { picker, dateEvents } = window as unknown as Fixture; const before = dateEvents.filter(e => e.type === "change").length; const api = picker.current; return { chain: api.setValue("2026-09-16") === api, count: dateEvents.filter(e => e.type === "change").length - before, native: api.input instanceof HTMLInputElement, expanded: api.isOpen() }; });
  expect(result).toEqual({ chain: true, count: 0, native: true, expanded: false });
  await expect(input).toHaveValue("2026/09/16");
  await fixture.getByRole("button", { name: "Choose date", exact: true }).click();
  await fixture.getByRole("button", { name: "Input mode", exact: true }).click();
  const entry=fixture.locator("[data-entry]");
  await entry.fill("2026/02/30"); await expect(entry).toHaveAttribute("aria-invalid", "true");
  await entry.fill("2026/09/17"); await entry.press("Enter"); await expect(input).toHaveValue("2026/09/17");
  await fixture.getByRole("button", { name: "Reset date", exact: true }).click(); await expect(input).toHaveValue("2026/09/10");
  expect(errors).toEqual([]);
});
test("Date Picker modal drafts cancel, confirm once and restore the actual opener", async ({ page }) => {
  const fixture = await mount(page, { variant: "modal" });
  const input = fixture.getByRole("textbox", { name: "Departure", exact: true });
  await fixture.getByRole("button", { name: "Choose date", exact: true }).click(); await expect(fixture.locator("dialog")).toHaveJSProperty("open", true);
  expect(await fixture.locator("dialog").evaluate(node => node.matches(":modal"))).toBe(true);
  await fixture.locator('[data-date="2026-09-15"]:visible').click(); await expect(input).toHaveValue("2026/09/10");
  await fixture.getByRole("button", { name: "Cancel", exact: true }).click(); await expect(fixture.getByRole("button", { name: "Choose date", exact: true })).toBeFocused();
  await fixture.getByRole("button", { name: "Choose date", exact: true }).click(); await fixture.locator('[data-date="2026-09-16"]:visible').click();
  await fixture.getByRole("button", { name: "OK", exact: true }).click(); await expect(input).toHaveValue("2026/09/16");
  expect(await page.evaluate(() => (window as unknown as Fixture).dateEvents.filter(event => event.type === "change").map(event => event.iso))).toEqual(["2026-09-16"]);
});
test("Date Picker input-mode button validates complete ranges and supports Persian entry", async ({ page }) => {
  const fixture = await mount(page, { variant: "fullscreen", selectionMode: "range", calendar: "persian", dateFormat: "YYYY/MM/DD", defaultValue: "2026-03-21/2026-03-22" });
  await fixture.getByRole("button", { name: "انتخاب تاریخ", exact: true }).click();
  await fixture.getByRole("button", { name: "حالت تایپ", exact: true }).click();
  const entries = fixture.locator("[data-entry]"); await expect(entries).toHaveCount(2);
  await entries.nth(0).fill("۱۴۰۵/۰۱/۰۳"); await entries.nth(1).fill("۱۴۰۵/۰۱/۰۱");
  await expect(fixture.getByRole("button", { name: "ذخیره", exact: true })).toBeDisabled();
  await entries.nth(1).fill("۱۴۰۵/۰۱/۰۴"); await fixture.getByRole("button", { name: "تأیید", exact: true }).click();
  expect(await fixture.locator("form").evaluate(node => new FormData(node as HTMLFormElement).get("departure"))).toBe("2026-03-23/2026-03-24");
});
test("Date Picker fullscreen commits a complete range on Save and required/read-only preserve form values", async ({ page }) => {
  const fixture = await mount(page, { variant: "fullscreen", selectionMode: "range", defaultValue: null, minDate: "2026-09-01", maxDate: "2026-09-30", required: true });
  expect(await page.evaluate(() => (window as unknown as Fixture).picker.current.checkValidity())).toBe(false);
  await fixture.getByRole("button", { name: "Choose date", exact: true }).click();
  await fixture.locator('[data-date="2026-09-10"]:visible').click(); await expect(fixture.getByRole("button", { name: "Save", exact: true })).toBeDisabled();
  await fixture.locator('[data-date="2026-09-15"]:visible').click(); await fixture.getByRole("button", { name: "Save", exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as Fixture).picker.current.checkValidity())).toBe(true);
  await page.evaluate(() => { (window as unknown as Fixture).picker.current.setReadOnly(true).open(); });
  await expect(fixture.locator("dialog")).not.toBeVisible();
  expect(await fixture.locator("form").evaluate(node => new FormData(node as HTMLFormElement).get("departure"))).toBe("2026-09-10/2026-09-15");
});

test("Date Picker locale, synchronous setters, calendar navigation and keyboard acceptance", async ({ page }) => {
  const fixture = await mount(page, { locale: "fr-FR", initialView: "month" });
  const result = await page.evaluate(() => {
    const api = (window as unknown as Fixture).picker.current;
    api.setValue("2026-10-02");
    const immediate = { input: api.input.value, form: new FormData(api.input.closest("form")!).get("departure") };
    api.calendar.goToDate("2026-09-10"); api.open();
    return immediate;
  });
  expect(result).toEqual({ input: "2026/10/02", form: "2026-10-02" });
  await expect(fixture.getByRole("group", { name: "Choose month", exact: true })).toBeVisible();
  await expect(fixture.getByRole("button", { name: "septembre, 9", exact: true })).toBeVisible();
  await page.evaluate(() => (window as unknown as Fixture).picker.current.calendar.showDayView());
  const day = fixture.locator('[data-date="2026-09-10"]:visible');
  await day.focus(); await day.press("Enter");
  await expect(fixture.locator("dialog")).not.toBeVisible();
  expect(await fixture.locator("form").evaluate(node => new FormData(node as HTMLFormElement).get("departure"))).toBe("2026-09-10");
});

for (const size of ["sm", "md", "lg"]) test(`Date Picker ${size} fullscreen paginates a single calendar`, async ({ page }) => {
  const fixture = await mount(page, { variant: "fullscreen", size });
  await fixture.getByRole("button", { name: "Choose date", exact: true }).click();
  const calendar = fixture.locator(".mf-datepicker-full-calendar .mf-calendar");
  await expect(calendar).toHaveCount(1);
  await expect(fixture.locator(".mf-datepicker-month-list")).toHaveCount(0);
  await expect(fixture.getByRole("button", { name: "September", exact: true })).toBeVisible();
  await fixture.getByRole("button", { name: "Go to the Next Month", exact: true }).click();
  await expect(fixture.getByRole("button", { name: "October", exact: true })).toBeVisible();
  await expect(calendar).toHaveCount(1);
  await expect(fixture.locator('[data-date="2026-09-10"]')).toHaveCount(0);
  await fixture.getByRole("button", { name: "Go to the Previous Month", exact: true }).click();
  await expect(fixture.getByRole("button", { name: "September", exact: true })).toBeVisible();
  const geometry = await fixture.locator("dialog").evaluate(element => ({ width:element.getBoundingClientRect().width, viewport:innerWidth, overflow:element.scrollWidth > element.clientWidth }));
  expect(geometry.width).toBeLessThanOrEqual(geometry.viewport); expect(geometry.overflow).toBe(false);
  await page.keyboard.press("Escape");
});

test("year wheel virtualizes one column, scrolls, drags and accepts with the keyboard", async ({ page }) => {
  const fixture = await mount(page, { initialView: "year" });
  await fixture.getByRole("button", { name: "Choose date", exact: true }).click();
  const wheel = fixture.getByRole("listbox", { name: "Choose year" });
  await expect(wheel).toBeVisible();
  expect(await wheel.getByRole("option").count()).toBeLessThanOrEqual(9);
  await expect(wheel.getByRole("option", { name: "2026", exact: true })).toHaveAttribute("aria-selected", "true");
  await wheel.evaluate(element => { element.scrollTop += 48 * 20; });
  await expect(wheel.getByRole("option", { name: "2046", exact: true })).toHaveAttribute("aria-selected", "true");
  const box = (await wheel.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 120); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2, box.y + 24, { steps: 8 }); await page.mouse.up();
  await expect(wheel.getByRole("option", { name: "2048", exact: true })).toHaveAttribute("aria-selected", "true");
  await wheel.focus(); await wheel.press("ArrowDown");
  await expect(wheel.getByRole("option", { name: "2049", exact: true })).toHaveAttribute("aria-selected", "true");
  expect(await wheel.getByRole("option").count()).toBeLessThanOrEqual(9);
  await page.screenshot({ path: "reports/datepicker-2026-11-11/year-wheel.png" });
  await wheel.press("Enter"); await expect(fixture.getByRole("group", { name: "Choose month" })).toBeVisible();
});

test("Date Picker restores the browser form value quietly on pageshow", async ({ page }) => {
  const fixture = await mount(page);
  await fixture.locator("[data-date-picker-value]").evaluate((element: HTMLInputElement) => { element.value = "2027-02-12"; window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })); });
  await expect(fixture.getByRole("textbox", { name: "Departure", exact: true })).toHaveValue("2027/02/12");
  const result = await page.evaluate(() => { const { picker, dateEvents } = window as unknown as Fixture; return { year: (picker.current.getValue() as Date).getFullYear(), changes: dateEvents.filter(event => event.type === "change").length }; });
  expect(result).toEqual({ year: 2027, changes: 0 });
});

test("year wheel mouse scrolling keeps the calendar month unchanged and uses larger text", async ({ page }) => {
  const fixture = await mount(page, { initialView: "year" });
  await fixture.getByRole("button", { name: "Choose date", exact: true }).click();
  const wheel = fixture.getByRole("listbox", { name: "Choose year" });
  const caption = await fixture.locator(".mf-calendar-caption").innerText();
  await wheel.hover(); await page.mouse.wheel(0, 144);
  await expect(wheel.getByRole("option", { name: "2029", exact: true })).toHaveAttribute("aria-selected", "true");
  expect(await fixture.locator(".mf-calendar-caption").innerText()).toBe(caption);
  expect(await wheel.getByRole("option", { name: "2029", exact: true }).evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(24);
  await page.screenshot({ path: "reports/datepicker-2026-11-11/year-wheel.png" });
});

test("readonly date text is selectable and has no expand action",async({page})=>{
  const fixture=await mount(page,{readOnly:true});
  const input=fixture.getByRole('textbox',{name:'Departure',exact:true});
  await expect(fixture.getByRole('button',{name:'Choose date',exact:true})).toHaveCount(0);
  await input.selectText();
  expect(await input.evaluate((element:HTMLInputElement)=>element.value.slice(element.selectionStart!,element.selectionEnd!))).toBe('2026/09/10');
  await input.press('ArrowDown');
  await expect(fixture.locator('dialog')).not.toBeVisible();
});

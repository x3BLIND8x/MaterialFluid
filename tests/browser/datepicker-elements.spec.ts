import { expect, test } from "@playwright/test";
import type { MaterialFluidDatePickerElement } from "../../src/kit/datepicker-elements";
test("Date Picker Web adapter keeps live/default values, native forms, quiet setters and one commit event", async ({ page }) => {
  await page.goto("/#/components/button");
  await page.evaluate(async () => {
    const { defineMaterialFluidDatePicker } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx")); defineMaterialFluidDatePicker();
    const form = document.createElement("form"); form.id = "web-date"; form.innerHTML = '<mf-datepicker name="departure" label="Departure" value="2026-09-10" variant="modal"></mf-datepicker><button type="reset">Reset date</button>'; document.body.prepend(form);
    const picker = form.querySelector("mf-datepicker")!; Object.assign(window, { dateChanges: [] });
    picker.addEventListener("change", event => (window as unknown as { dateChanges: unknown[] }).dateChanges.push((event as CustomEvent).detail));
    await picker.updateComplete;
  });
  const picker = page.locator("#web-date mf-datepicker"), input = picker.getByRole("textbox", { name: "Departure", exact: true });
  await expect(input).toHaveValue("2026/09/10");
  await picker.evaluate(async (node: MaterialFluidDatePickerElement) => { node.value = "2026-09-12"; await node.updateComplete; node.setAttribute("value", "2026-09-13"); await node.updateComplete; });
  await expect(input).toHaveValue("2026/09/12");
  await picker.getByRole("button", { name: "Choose date", exact: true }).click();
  await picker.locator('[data-date="2026-09-15"]:visible').click(); await picker.getByRole("button", { name: "OK", exact: true }).click();
  await expect(input).toHaveValue("2026/09/15");
  expect(await page.evaluate(() => (window as unknown as { dateChanges: { value: string }[] }).dateChanges.map(event => event.value))).toEqual(["2026-09-15"]);
  expect(await picker.evaluate(node => new FormData((node as MaterialFluidDatePickerElement).form!).getAll("departure"))).toEqual(["2026-09-15"]);
  expect(await picker.evaluate(node => (node as MaterialFluidDatePickerElement).form!.elements.namedItem("departure") instanceof HTMLInputElement)).toBe(true);
  await page.locator("#web-date").getByRole("button", { name: "Reset date", exact: true }).click(); await expect(input).toHaveValue("2026/09/13");
  await picker.evaluate(async (node: MaterialFluidDatePickerElement) => { node.value = "2026-02-30"; await node.updateComplete; }); await expect(input).toHaveValue("");
});
test("Date Picker Web custom registration, quiet open reflection, fieldsets and reconnect", async ({ page }) => {
  await page.goto("/#/components/button");
  await page.evaluate(async () => {
    const { defineMaterialFluidDatePicker } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx")); defineMaterialFluidDatePicker("mf-booking-date");
    const wrapper = document.createElement("fieldset"); wrapper.id = "booking"; wrapper.innerHTML = '<mf-booking-date label="Booking" value="2026-09-10" required></mf-booking-date>'; document.body.prepend(wrapper);
    const picker = wrapper.firstElementChild as MaterialFluidDatePickerElement; await picker.updateComplete;
    let events = 0; picker.addEventListener("open", () => events++); picker.open = true; await picker.updateComplete;
    Object.assign(window, { quietDateOpen: events });
  });
  const picker = page.locator("mf-booking-date");
  expect(await page.evaluate(() => (window as unknown as { quietDateOpen: number }).quietDateOpen)).toBe(0);
  expect(await picker.locator("dialog").evaluate(node => node.matches(":popover-open"))).toBe(true);
  await picker.evaluate(async (node: MaterialFluidDatePickerElement) => { const owner = node.parentElement!; node.remove(); owner.append(node); await node.updateComplete; });
  expect(await picker.locator("dialog").evaluate(node => node.matches(":popover-open"))).toBe(true);
  await page.locator("#booking").evaluate(node => { (node as HTMLFieldSetElement).disabled = true; }); await expect(picker.getByRole("textbox", { name: "Booking", exact: true })).toBeDisabled();
  await expect(picker.locator("dialog")).not.toBeVisible();
  await page.locator("#booking").evaluate(node => { (node as HTMLFieldSetElement).disabled = false; }); await expect(picker.getByRole("textbox", { name: "Booking", exact: true })).toBeEnabled();
  await picker.evaluate(async (node: MaterialFluidDatePickerElement) => { node.value = "2026-09-16"; await node.updateComplete; const owner = node.parentElement!; node.remove(); await new Promise(resolve => setTimeout(resolve, 0)); owner.append(node); await node.updateComplete; });
  await expect(picker.getByRole("textbox", { name: "Booking", exact: true })).toHaveValue("2026/09/16");
});

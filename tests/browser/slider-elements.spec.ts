import { expect, test } from "@playwright/test";
import type { MaterialFluidSliderElement } from "../../src/kit/slider-elements";

test("Slider Web values, events, native forms and dirty defaults survive reset and reconnect", async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto("/#/"); await expect(page.locator("#root h1")).toHaveText("Button");
  await page.evaluate(async () => {
    const { defineMaterialFluidSlider } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx"));
    defineMaterialFluidSlider();
    const fixture = document.createElement("div"); fixture.id = "web-slider-fixture";
    fixture.innerHTML = '<form id="slider-form"><mf-slider id="budget" label="Budget" aria-label="Price" name="budget" range value="20" second-value="80" step="5" show-value></mf-slider></form>';
    document.body.prepend(fixture);
    const host = document.querySelector("#budget") as MaterialFluidSliderElement;
    await host.updateComplete;
    (window as unknown as { sliderEvents: { type: string; value: number; secondValue?: number }[] }).sliderEvents = [];
    for (const type of ["input", "change"]) host.addEventListener(type, event => {
      const detail = (event as CustomEvent).detail;
      (window as unknown as { sliderEvents: unknown[] }).sliderEvents.push({ type, ...detail });
    });
  });
  const host = page.locator("#budget"), thumbs = host.getByRole("slider");
  await expect(thumbs).toHaveCount(2); await expect(thumbs.first()).toHaveAttribute("aria-label", "Price minimum");
  await thumbs.first().focus(); await thumbs.first().press("ArrowRight");
  expect(await page.evaluate(() => (window as unknown as { sliderEvents: unknown[] }).sliderEvents)).toEqual([{ type: "input", value: 25, secondValue: 80 }, { type: "change", value: 25, secondValue: 80 }]);
  await expect.poll(() => page.evaluate(() => [...new FormData(document.querySelector<HTMLFormElement>("#slider-form")!)])).toEqual([["budget", "25"], ["budget", "80"]]);
  const values = () => page.evaluate(() => { const slider = document.querySelector("#budget") as MaterialFluidSliderElement; return [slider.value, slider.secondValue]; });
  await page.evaluate(async () => { const slider = document.querySelector("#budget") as MaterialFluidSliderElement; slider.setAttribute("value", "40"); slider.setAttribute("second-value", "90"); await slider.updateComplete; });
  expect(await values()).toEqual([25, 90]);
  await page.evaluate(async () => { const slider = document.querySelector("#budget") as MaterialFluidSliderElement; slider.value = 35; slider.secondValue = 75; await slider.updateComplete; });
  expect(await values()).toEqual([35, 75]);
  expect(await page.evaluate(() => (window as unknown as { sliderEvents: unknown[] }).sliderEvents.length)).toBe(2);
  await page.evaluate(async () => { const slider = document.querySelector("#budget") as MaterialFluidSliderElement; document.querySelector<HTMLFormElement>("#slider-form")!.reset(); await slider.updateComplete; });
  await expect.poll(values).toEqual([40, 90]);
  expect(await page.evaluate(() => (window as unknown as { sliderEvents: unknown[] }).sliderEvents.length)).toBe(2);
  await page.evaluate(async () => {
    const slider = document.querySelector("#budget") as MaterialFluidSliderElement; slider.value = 45;
    document.querySelector("#slider-form")!.addEventListener("reset", event => event.preventDefault(), { once: true });
    document.querySelector<HTMLFormElement>("#slider-form")!.reset(); await slider.updateComplete;
  });
  expect(await values()).toEqual([45, 90]);
  await page.evaluate(async () => {
    const slider = document.querySelector("#budget") as MaterialFluidSliderElement;
    const form = document.querySelector("#slider-form")!; slider.remove(); await Promise.resolve(); form.append(slider); await slider.updateComplete;
    slider.valueFormatter = value => `$${value}`; slider.tickLabels = { 0: "Low", 50: "Mid", 100: "High" }; slider.ticks = true; await slider.updateComplete;
  });
  expect(await values()).toEqual([45, 90]); await expect(thumbs.first()).toHaveAttribute("aria-valuetext", "$45");
  await expect(host.locator(".mf-slider-tick-label")).toHaveCount(3);
  await page.evaluate(async () => { const slider = document.querySelector("#budget") as MaterialFluidSliderElement; slider.formStateRestoreCallback("85 95"); await slider.updateComplete; });
  expect(await values()).toEqual([85, 95]);
  expect(errors).toEqual([]);
});

test("Slider Web external forms, fieldset disabling, declarations and safe catalogue artwork", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/#/"); await expect(page.locator("#root h1")).toHaveText("Button");
  await page.evaluate(async () => {
    const { defineMaterialFluidSlider } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx")); defineMaterialFluidSlider("demo-slider");
    const fixture = document.createElement("div"); fixture.id = "web-external-fixture";
    fixture.innerHTML = '<form id="external-slider"></form><fieldset id="slider-fieldset"><demo-slider id="level" form="external-slider" name="level" label="Level" value="30" inset-icon="volume_up" inset-icon-at-min="volume_off"></demo-slider></fieldset>';
    document.body.prepend(fixture); await (document.querySelector("#level") as MaterialFluidSliderElement).updateComplete;
  });
  const host = page.locator("#level"), thumb = host.getByRole("slider");
  await expect(thumb).toHaveAttribute("aria-valuenow", "30"); await expect(host.locator("output")).toHaveCount(0);
  expect(await page.evaluate(() => [...new FormData(document.querySelector<HTMLFormElement>("#external-slider")!)])).toEqual([["level", "30"]]);
  await page.evaluate(async () => { (document.querySelector("#slider-fieldset") as HTMLFieldSetElement).disabled = true; await (document.querySelector("#level") as MaterialFluidSliderElement).updateComplete; });
  await expect(thumb).toHaveAttribute("aria-disabled", "true");
  expect(await page.evaluate(() => [...new FormData(document.querySelector<HTMLFormElement>("#external-slider")!)])).toEqual([]);
  await page.evaluate(async () => {
    const slider = document.querySelector("#level") as MaterialFluidSliderElement;
    (document.querySelector("#slider-fieldset") as HTMLFieldSetElement).disabled = false;
    slider.min = 10; slider.max = 90; slider.step = 5; slider.value = 53; slider.setColor("error").setSize("lg").showCurrentValue(true); await slider.updateComplete;
  });
  await expect(thumb).toHaveAttribute("aria-valuenow", "55"); await expect(thumb).not.toHaveAttribute("aria-disabled", "true");
  await expect(host.locator(".mf-slider-field")).toHaveAttribute("data-slider-color", "error");
  expect(await page.evaluate(() => { const slider = document.querySelector("#level") as MaterialFluidSliderElement; return [slider.getValue(), slider.getMin(), slider.getMax(), slider.getStep(), slider.isDisabled()]; })).toEqual([55, 10, 90, 5, false]);
  await page.evaluate(() => { (document.querySelector("#level") as MaterialFluidSliderElement).destroy(); });
  await expect(host).toHaveCount(0);
});

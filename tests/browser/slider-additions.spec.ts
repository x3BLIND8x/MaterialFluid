import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { MaterialFluidSliderElement } from "../../src/kit/slider-elements";

for (const config of [
  { locale: "en", theme: "light", width: 1440 }, { locale: "fa", theme: "dark", width: 1440 },
  { locale: "en", theme: "dark", width: 390 }, { locale: "fa", theme: "light", width: 390 },
]) test(`Slider configuration ${config.locale} ${config.theme} ${config.width}`, async ({ page }) => {
  test.setTimeout(120000);
  const fa = config.locale === "fa", errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: config.width, height: 1000 });
  await page.addInitScript(config => localStorage.setItem("materialfluid.preferences", JSON.stringify({ ...config, motion: "expressive" })), config);
  await page.goto("/#/components/slider");
  const preview = page.locator(".slider-preview"), thumb = preview.getByRole("slider").first();
  await expect(thumb).toHaveAttribute("aria-valuenow", "40");
  await expect(page.locator(".slider-configuration section")).toHaveCount(4);
  await expect(page.locator(".usage-code")).toHaveCount(0);
  await expect(preview.locator(".mf-slider")).toHaveAttribute("dir", fa ? "rtl" : "ltr");
  for (const size of ["md", "lg", "xl"]) {
    await page.locator(`#slider-appearance button[data-value="${size}"]`).click();
    await expect(preview.locator(".mf-slider-field")).toHaveClass(new RegExp(`mf-scale--${size}`));
  }
  await page.locator('#example-presets button[data-value="range"]').click();
  await expect(preview.getByRole("slider")).toHaveCount(2);
  await thumb.focus(); await thumb.press(fa ? "ArrowLeft" : "ArrowRight"); await expect(thumb).toHaveAttribute("aria-valuenow", "25");
  await expect(preview.locator("output")).toContainText("25");
  await expect(thumb).toHaveAttribute("aria-valuemax", "80");
  await page.locator('#example-presets button[data-value="centered"]').click();
  await expect(preview.locator(".mf-slider")).toHaveAttribute("data-centered", "true");
  await expect(preview.locator(".mf-slider-tick")).toHaveCount(21);
  await page.locator('#example-presets button[data-value="vertical"]').click();
  await expect(thumb).toHaveAttribute("aria-orientation", "vertical");
  await thumb.focus(); await thumb.press("ArrowUp"); await expect(thumb).toHaveAttribute("aria-valuenow", "41");
  await page.locator('#slider-behavior .mf-choice').filter({ hasText: fa ? "بالا به پایین" : "Top to bottom" }).getByRole("switch").click();
  await thumb.focus(); await thumb.press("ArrowDown"); await expect(thumb).toHaveAttribute("aria-valuenow", "42");
  await page.locator('#example-presets button[data-value="volume"]').click();
  await expect(preview.locator(".mf-slider-inset-icon svg")).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  const accessibility = await new AxeBuilder({ page }).include(".slider-preview").analyze(); expect(accessibility.violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0)); await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.screenshot({ path: `reports/slider-2026-11-10/configuration-${config.locale}-${config.theme}-${config.width}.png`, fullPage: true });
  await page.getByRole("tab", { name: fa ? "مستندات" : "Documentation", exact: true }).click();
  await expect(page.locator(".usage-code")).toContainText("Slider");
  await page.getByRole("button", { name: "Web Components", exact: true }).click();
  await expect(page.locator(".usage-code")).toContainText("mf-slider");
  await expect(page.locator(".usage-code")).toContainText("volume_up");
  expect(errors).toEqual([]);
});

test("every generated Slider Web preset executes against the optional adapter", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/#/components/slider"); await expect(page.locator(".slider-preview")).toBeVisible();
  for (const preset of ["standard", "volume", "centered", "range", "stepped", "vertical", "disabled"]) {
    await page.evaluate(async preset => {
      const { sliderDefaults, applySliderPreset, sliderExampleCode } = await import(/* @vite-ignore */ String("/tests/fixtures/legacy-recipes/slider-playground-model.ts"));
      const code = sliderExampleCode(applySliderPreset(preset, sliderDefaults), "web");
      const [markup, module] = code.split('<script type="module">');
      const fixture = document.createElement("div"); fixture.id = "slider-generated"; fixture.innerHTML = markup; document.body.prepend(fixture);
      let script = module.split("</script>")[0];
      for (const [name, path] of [["materialfluid/elements", "/src/kit/elements.tsx"], ["materialfluid/icons", "/src/kit/material-icons.ts"], ["materialfluid", "/src/kit/index.ts"]]) script = script.replaceAll(`'${name}'`, JSON.stringify(location.origin + path));
      const url = URL.createObjectURL(new Blob([script], { type: "text/javascript" }));
      try { await import(/* @vite-ignore */ url); } finally { URL.revokeObjectURL(url); }
      await (document.querySelector("#level") as MaterialFluidSliderElement).updateComplete;
    }, preset);
    const host = page.locator("#level"), handles = host.getByRole("slider");
    await expect(handles).toHaveCount(preset === "range" ? 2 : 1);
    if (preset === "disabled") await expect(handles.first()).toHaveAttribute("aria-disabled", "true");
    else { const before = await handles.first().getAttribute("aria-valuenow"); await handles.first().focus(); await handles.first().press("ArrowUp"); await expect(handles.first()).not.toHaveAttribute("aria-valuenow", before!); }
    if (preset === "volume" || preset === "vertical") await expect(host.locator(".mf-slider-inset-icon svg")).toBeVisible();
    await page.evaluate(() => { (document.querySelector("#level") as MaterialFluidSliderElement).destroy(); document.querySelector("#slider-generated")?.remove(); });
  }
});


test.describe("coarse Slider interaction", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("touch, pointer spring/radius feedback and keyboard focus keep owner behavior", async ({ page }) => {
    test.setTimeout(90000);
    await page.addInitScript(() => localStorage.setItem("materialfluid.preferences", JSON.stringify({ locale: "en", theme: "light", motion: "expressive" })));
    await page.goto("/#/components/slider");
    const preview = page.locator(".slider-preview"), thumb = preview.getByRole("slider"), track = preview.locator(".mf-slider-track");
    await expect(thumb).toHaveAttribute("aria-valuenow", "40");
    expect((await thumb.boundingBox())!.width).toBeGreaterThanOrEqual(44);
    const bounds = await track.boundingBox();
    await track.tap({ position: { x: bounds!.width * .75, y: bounds!.height / 2 } });
    await expect.poll(async () => Number(await thumb.getAttribute("aria-valuenow"))).toBeGreaterThan(65);
    await expect(preview.locator(".mf-slider")).toHaveAttribute("data-pointer-focus", "true");
    const box = await thumb.boundingBox(), handle = thumb.locator(".mf-slider-handle");
    const resting = await handle.evaluate(node => parseFloat(getComputedStyle(node).width));
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2); await page.mouse.down();
    await expect.poll(() => handle.evaluate(node => parseFloat(getComputedStyle(node).width))).toBeLessThan(resting);
    await page.mouse.up(); await thumb.press("Home"); await expect(thumb).toHaveAttribute("aria-valuenow", "0");
    await expect(preview.locator(".mf-slider")).not.toHaveAttribute("data-pointer-focus", "true");
    await page.emulateMedia({ reducedMotion: "reduce" }); await thumb.press("End"); await expect(thumb).toHaveAttribute("aria-valuenow", "100");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
});

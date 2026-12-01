import { test, expect } from "@playwright/test";

test("Google Sans Flex defaults to ROND 100", async ({ page }) => {
  await page.goto("/#/components/button");
  await expect(page.locator(".mf-root").first()).toBeVisible();
  const state = await page.evaluate(async () => {
    await document.fonts.load('400 52px "Google Sans Flex"', "Google Sans Flex roundness");
    const root = document.querySelector(".mf-root")!;
    const sample = document.createElement("div");
    sample.id = "font-rond-sample";
    sample.textContent = "Google Sans Flex: Roundness 100";
    sample.style.cssText = 'box-sizing:border-box;display:block;width:820px;height:84px;overflow:hidden;padding:0;background:#fff;color:#111;font-family:"Google Sans Flex";font-size:52px;font-weight:400;line-height:84px;';
    root.append(sample);
    const button = document.createElement("button");
    button.textContent = "Button inherits Google Sans roundness";
    root.append(button);
    await document.fonts.ready;
    return {
      loaded: document.fonts.check('400 52px "Google Sans Flex"', "Google Sans Flex roundness"),
      sampleAxis: getComputedStyle(sample).fontVariationSettings,
      buttonAxis: getComputedStyle(button).fontVariationSettings,
    };
  });
  const sample = page.locator("#font-rond-sample");
  const paint = async (value?: string) => {
    await sample.evaluate((element, setting) => {
      if (setting) (element as HTMLElement).style.fontVariationSettings = setting;
      else (element as HTMLElement).style.removeProperty("font-variation-settings");
    }, value);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    return sample.screenshot({ animations: "disabled" });
  };
  const defaultImage = await paint();
  const fullImage = await paint('"ROND" 100');
  const zeroImage = await paint('"ROND" 0');
  expect(state.loaded).toBe(true);
  expect(state.sampleAxis).toBe('"ROND" 100');
  expect(state.buttonAxis).toBe('"ROND" 100');
  expect(defaultImage.equals(fullImage), "the default Google Sans face should render ROND=100").toBe(true);
  expect(defaultImage.equals(zeroImage), "ROND=100 should visibly differ from the zero-roundness design").toBe(false);
});

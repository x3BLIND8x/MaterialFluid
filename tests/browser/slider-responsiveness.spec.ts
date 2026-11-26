import { expect, test } from "@playwright/test";

test("Slider drag updates its preview without rerendering configuration on every move", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("materialfluid.preferences", JSON.stringify({ locale: "en", theme: "light", motion: "expressive" })));
  await page.goto("/#/components/slider");
  const preview = page.locator(".slider-preview"), thumb = preview.getByRole("slider");
  await expect(thumb).toHaveAttribute("aria-valuenow", "40");
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const configuration = document.querySelector(".slider-configuration")!;
    configuration.setAttribute("data-drag-mutations", "0");
    const observer = new MutationObserver(records => {
      const count = Number(configuration.getAttribute("data-drag-mutations"));
      const changes = records.filter(record => record.attributeName !== "data-drag-mutations").length;
      if (changes) configuration.setAttribute("data-drag-mutations", String(count + changes));
    });
    observer.observe(configuration, { subtree: true, attributes: true, childList: true, characterData: true });
    // Disconnect before recording the count, avoiding self-generated observer work.
    Object.assign(window, { stopSliderObservation: () => observer.disconnect() });
  });
  const track = (await preview.locator(".mf-slider-track").boundingBox())!;
  await page.mouse.move(track.x + track.width * .2, track.y + track.height / 2);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width * .8, track.y + track.height / 2, { steps: 30 });
  await expect(thumb).toHaveAttribute("aria-valuenow", "80");
  await page.evaluate(() => (window as unknown as { stopSliderObservation: () => void }).stopSliderObservation());
  expect(Number(await page.locator(".slider-configuration").getAttribute("data-drag-mutations"))).toBeLessThan(10);
  await page.mouse.up();
  await expect(page.locator("#slider-content").getByRole("spinbutton", { name: "Value", exact: true })).toHaveValue("80");
  await expect(preview.locator(".mf-slider")).not.toHaveAttribute("data-pointer-motion", "true");
  await thumb.press("ArrowRight");
  await expect(page.locator("#slider-content").getByRole("spinbutton", { name: "Value", exact: true })).toHaveValue("81");
  await page.locator('#example-presets button[data-value="stepped"]').click();
  await expect(preview.locator(".mf-slider-tick")).toHaveCount(11);
  await page.locator('#slider-behavior button[data-value="continuous"]').click();
  await expect(preview.locator(".mf-slider-tick")).toHaveCount(0);
  await expect(preview.locator(".mf-slider-tick-label")).toHaveCount(0);
  await expect(page.locator("#slider-appearance").getByRole("switch", { name: "Ticks", exact: true })).toBeDisabled();
});

test("Slider endpoint motion stays stopped after first contact, held or clicked", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("materialfluid.preferences", JSON.stringify({ locale: "en", motion: "expressive" })));
  await page.goto("/#/components/slider");
  const preview = page.locator(".slider-preview"), thumb = preview.getByRole("slider");
  await expect(thumb).toBeVisible();
  for (const held of [true, false]) for (const endpoint of [0, 100]) {
    const track = (await preview.locator(".mf-slider-track").boundingBox())!;
    await page.mouse.click(track.x + track.width / 2, track.y + track.height / 2);
    await page.waitForTimeout(600);
    await page.mouse.move(track.x + (endpoint ? track.width : 0), track.y + track.height / 2);
    await page.mouse.down();
    if (!held) await page.mouse.up();
    await expect(thumb).toHaveAttribute("aria-valuenow", String(endpoint));
    const offsets = await thumb.evaluate(async node => {
      const values: number[] = [], start = performance.now();
      await new Promise<void>(resolve => {
        const sample = () => {
          values.push(Math.abs(parseFloat(getComputedStyle(node).translate) || 0));
          if (performance.now() - start < 800) requestAnimationFrame(sample); else resolve();
        };
        requestAnimationFrame(sample);
      });
      return values;
    });
    const landed = offsets.findIndex(offset => offset < .1);
    expect(landed).toBeGreaterThanOrEqual(0);
    expect(Math.max(...offsets.slice(landed))).toBeLessThan(.1);
    if (held) await page.mouse.up();
  }
});

import { expect, test } from "@playwright/test";

test("checked glyph clicks toggle off once even when the owner commits before bubbling finishes", async ({ page }) => {
  await page.goto("/#/");
  await expect(page.locator("#root h1")).toBeVisible();
  await page.evaluate(async () => {
    const { default: React } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react.js"));
    const { default: { createRoot } } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react-dom_client.js"));
    const { default: { flushSync } } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react-dom.js"));
    const { MaterialFluidProvider, Checkbox } = await import(/* @vite-ignore */ String("/src/kit/index.ts"));
    document.querySelector<HTMLElement>("#root")!.hidden = true;
    const fixture = document.createElement("div"); fixture.id = "checkbox-activation"; document.body.append(fixture);
    const h = React.createElement;
    function Controlled({ mode }: { mode: string }) {
      const [checked, setChecked] = React.useState(true), [events, setEvents] = React.useState(0);
      return h(MaterialFluidProvider, { motion: mode }, h("form", { "data-mode": mode, "data-events": events, style: { padding: 24 } },
        h(Checkbox, { label: mode, checked, name: "choice", value: "yes", onCheckedChange: (next: boolean) => flushSync(() => { setChecked(next); setEvents((count: number) => count + 1); }) })));
    }
    createRoot(fixture).render(h(React.Fragment, null, ...["minimal", "expressive"].map(mode => h(Controlled, { key: mode, mode }))));
  });
  for (const mode of ["minimal", "expressive"]) {
    const form = page.locator(`#checkbox-activation form[data-mode="${mode}"]`), box = form.getByRole("checkbox");
    await expect(box).toHaveAttribute("aria-checked", "true");
    await box.click();
    await expect(form).toHaveAttribute("data-events", "1");
    await expect(box).toHaveAttribute("aria-checked", "false");
    expect(await form.evaluate(node => new FormData(node as HTMLFormElement).get("choice"))).toBeNull();
    await form.locator(".mf-checkbox-label").click();
    await expect(box).toHaveAttribute("aria-checked", "false");
    await box.click();
    await expect(box).toHaveAttribute("aria-checked", "true");
    await box.click();
    await expect(box).toHaveAttribute("aria-checked", "false");
    await expect(form).toHaveAttribute("data-events", "3");
    await box.press("Space");
    await expect(box).toHaveAttribute("aria-checked", "true");
    await expect(form).toHaveAttribute("data-events", "4");
  }
});

test("holding through the check-mark press animation still clicks single, parent and child OFF", async ({ page }) => {
  test.setTimeout(60000);
  await page.addInitScript(() => localStorage.setItem("materialfluid.preferences", JSON.stringify({ locale: "en", motion: "expressive" })));
  await page.goto("/#/components/checkbox");
  await page.locator('#example-presets button[data-value="checked"]').click();
  const boxes = page.locator(".checkbox-preview").getByRole("checkbox");
  await page.evaluate(() => document.fonts.ready);
  const press = async (index: number, duration: number) => {
    const box = boxes.nth(index); await box.hover();
    const bounds = (await box.boundingBox())!;
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.down(); await page.waitForTimeout(duration); await page.mouse.up();
  };
  await press(0, 120);
  await expect(boxes.first()).toHaveAttribute("aria-checked", "false");
  await expect.poll(() => boxes.first().locator(".mf-choice-fill").evaluate(node => getComputedStyle(node).clipPath)).toBe("circle(0% at 50% 50%)");
  await page.locator('#example-presets button[data-value="parent"]').click();
  await press(0, 120); // mixed -> all selected
  for (const box of await boxes.all()) await expect(box).toHaveAttribute("aria-checked", "true");
  await press(0, 120); // all selected -> all cleared
  for (const box of await boxes.all()) await expect(box).toHaveAttribute("aria-checked", "false");
  for (const index of [1, 2, 3]) {
    await press(index, 80); await expect(boxes.nth(index)).toHaveAttribute("aria-checked", "true");
    await press(index, 180); await expect(boxes.nth(index)).toHaveAttribute("aria-checked", "false");
    await expect(boxes.first()).toHaveAttribute("aria-checked", "false");
  }
});

test("parent checkbox selects and clears all children with one click each", async ({ page }) => {
  await page.goto("/#/components/checkbox");
  await page.locator('#example-presets button[data-value="parent"]').click();
  const boxes = page.locator(".checkbox-preview").getByRole("checkbox"), parent = boxes.first();
  await expect(parent).toHaveAttribute("aria-checked", "mixed");
  for (let index = 0; index < 6; index++) {
    const selected = index % 2 === 0;
    await parent.click();
    await expect(parent).toHaveAttribute("aria-checked", String(selected));
    for (const child of await boxes.all()) await expect(child).toHaveAttribute("aria-checked", String(selected));
  }
});

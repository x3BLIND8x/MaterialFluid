import { expect, test } from "@playwright/test";

test("FAB Menu keeps Primary fill closed and open and offers no Tertiary", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/components/fab-menu");
  const menu = page.locator(".fab-menu-preview .mf-fab-menu"), trigger = menu.locator(".mf-fab-menu-trigger");
  await expect(trigger).toHaveAttribute("data-fab-color", "primary");
  await expect(page.locator('#fab-menu-appearance button[data-value="tertiary"]')).toHaveCount(0);
  const fill = await menu.evaluate(node => {
    const probe = document.createElement("span"); probe.style.backgroundColor = "var(--mf-palette-primary-fill)"; node.append(probe);
    const color = getComputedStyle(probe).backgroundColor; probe.remove(); return color;
  });
  await page.mouse.move(0, 0);
  await expect.poll(() => trigger.evaluate(node => getComputedStyle(node).backgroundColor)).toBe(fill);
  await page.locator('#fab-menu-appearance button[data-value="list"]').click();
  await trigger.click(); await page.mouse.move(0, 0);
  await expect(trigger).toHaveAttribute("data-fab-color", "primary");
  await expect.poll(() => menu.locator(".mf-fab-menu-item").last().evaluate(node => getComputedStyle(node).backgroundColor)).toBe(fill);
  await page.goto("/#/components/fab");
  await expect(page.locator('#fab-appearance button[data-value="tertiary"], #fab-appearance button[data-value="tertiary-container"]')).toHaveCount(0);
});

test("Toggle Group is listed in Actions and opens its shared interactive example", async ({ page }) => {
  await page.goto("/#/components/toggle-group");
  await expect(page.locator('.catalogue-tree a[href="#/components/toggle-group"]')).toBeVisible();
  await expect(page.locator(".catalogue-tree a[role=treeitem]")).toHaveCount(46);
  await expect(page.locator("h1")).toContainText(/Toggle\s*Group/);
  const group = page.locator(".showcase-canvas .mf-toggle-group").first();
  await expect(group).toBeVisible();
  const choice = group.getByRole("button").nth(1);
  await choice.click();
  await expect(choice).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("tab", { name: "Documentation", exact: true }).click();
  await expect(page.locator(".usage-code")).toContainText("ToggleGroup");
});

test("chip width grows on the first selection and shrinks on deselection", async ({ page }) => {
  await page.goto("/#/components/chips");
  const chip = page.locator(".chips-preview .mf-chip-control").first();
  await page.evaluate(() => document.fonts.ready); await chip.hover();
  await expect(chip).toHaveAttribute("aria-selected", "false");
  const width = (await chip.boundingBox())!.width;
  await chip.click();
  await expect(chip).toHaveAttribute("aria-selected", "true");
  await expect.poll(async () => (await chip.boundingBox())!.width).toBeGreaterThan(width + 15);
  await chip.click();
  await expect(chip).toHaveAttribute("aria-selected", "false");
  await expect.poll(async () => Math.abs((await chip.boundingBox())!.width - width)).toBeLessThan(1);
});

test("connected chips retain a small gap between their two actions", async ({ page }) => {
  await page.goto("/#/components/chips");
  await page.locator('#example-presets button[data-value="input"]').click();
  const chip = page.locator(".chips-preview .mf-chip-control[data-compound]").first();
  await expect(chip).toBeVisible();
  expect(await chip.evaluate(node => getComputedStyle(node).columnGap)).toBe("2px");
});

test("centered slider retains its right track when settling at center and group deselection eases its radius", async ({ page }) => {
  await page.goto("/#/");
  await expect(page.locator("#root h1")).toBeVisible();
  await page.evaluate(async () => {
    const { default: React } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react.js"));
    const { default: { createRoot } } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react-dom_client.js"));
    const { MaterialFluidProvider, Slider, ButtonGroup } = await import(/* @vite-ignore */ String("/src/kit/index.ts"));
    document.querySelector<HTMLElement>("#root")!.hidden = true;
    const fixture = document.createElement("div"); fixture.id = "selection-motion"; fixture.style.cssText = "width:500px;margin:20px";
    document.body.append(fixture);
    const h = React.createElement;
    createRoot(fixture).render(h(MaterialFluidProvider, { motion: "expressive" },
      h(Slider, { label: "Balance", defaultValue: 70, step: 5, centered: true }),
      h(ButtonGroup, { label: "Actions", size: "md", kind: "connected", selection: "single", defaultValue: "first", buttons: [{ value: "first", children: "First" }, { value: "second", children: "Second" }] }),
    ));
  });
  const fixture = page.locator("#selection-motion"), slider = fixture.getByRole("slider");
  await expect(slider).toHaveAttribute("aria-valuenow", "70");
  await page.evaluate(() => Object.assign(window, { savedRightTrack: document.querySelector("#selection-motion .mf-slider-segment:last-child") }));
  const track = (await fixture.locator(".mf-slider-track").boundingBox())!;
  await page.mouse.click(track.x + track.width / 2, track.y + track.height / 2);
  await expect(slider).toHaveAttribute("aria-valuenow", "50");
  await expect(fixture.locator(".mf-slider")).not.toHaveAttribute("data-pointer-motion", "true");
  await expect(fixture.locator(".mf-slider-segment")).toHaveCount(3);
  expect(await page.evaluate(() => (window as unknown as { savedRightTrack: Element }).savedRightTrack === document.querySelector("#selection-motion .mf-slider-segment:last-child"))).toBe(true);
  const first = fixture.getByRole("button", { name: "First", exact: true }), second = fixture.getByRole("button", { name: "Second", exact: true });
  await expect(first).toHaveAttribute("aria-pressed", "true");
  const radius = () => first.evaluate(node => parseFloat(getComputedStyle(node).borderTopRightRadius));
  await expect.poll(radius).toBeGreaterThan(20);
  await page.evaluate(() => {
    const samples: number[] = [];
    Object.assign(window, { radiusSamples: samples });
    const start = performance.now();
    requestAnimationFrame(function sample() {
      samples.push(parseFloat(getComputedStyle(document.querySelector('#selection-motion button[data-group-value="first"]')!).borderTopRightRadius));
      if (performance.now() - start < 700) requestAnimationFrame(sample);
    });
  });
  await second.click();
  await expect.poll(radius).toBeCloseTo(8, 0);
  const samples = await page.evaluate(() => (window as unknown as { radiusSamples: number[] }).radiusSamples);
  expect(samples.some(value => Math.abs(value - 8) > .2 && Math.abs(value - 24) > .2)).toBe(true);
});

test("checkbox toggles once for every surface, mark and label click", async ({ page }) => {
  await page.goto("/#/components/checkbox");
  const box = page.locator(".checkbox-preview").getByRole("checkbox").first();
  const label = page.locator(".checkbox-preview .mf-checkbox-label").first();
  await page.evaluate(() => document.fonts.ready); await box.hover();
  let checked = (await box.getAttribute("aria-checked")) === "true";
  for (let i = 0; i < 12; i++) {
    if (i % 3 === 2) await label.click();
    else if (checked) await box.click();
    else await box.click();
    checked = !checked;
    await expect(box).toHaveAttribute("aria-checked", String(checked));
  }
});

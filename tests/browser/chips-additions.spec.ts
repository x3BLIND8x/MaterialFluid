import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { MaterialFluidChipsElement } from "../../src/kit/chips-elements";

test("generated Chips Web recipes execute menu actions, avatars and full catalogue icons", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/#/components/chips");
  for (const preset of ["menu", "avatars", "icons"]) {
    await page.evaluate(async preset => {
      const { chipsDefaults, applyChipsPreset, chipsExampleCode } = await import(/* @vite-ignore */ String("/tests/fixtures/legacy-recipes/chips-playground-model.ts"));
      const value = preset === "icons" ? { ...chipsDefaults, leading: "rocket_launch", trailing: "close" } : applyChipsPreset(preset, chipsDefaults);
      const code = chipsExampleCode(value, "web");
      const [markup, module] = code.split('<script type="module">');
      const fixture = document.createElement("div"); fixture.id = "generated-chips"; fixture.innerHTML = markup;
      document.body.append(fixture);
      let script = module.split("</script>")[0];
      for (const [name, path] of [["materialfluid/elements", "/src/kit/chips-elements.tsx"], ["materialfluid/icons", "/src/kit/material-icons.ts"], ["materialfluid", "/src/kit/icons.tsx"]]) {
        script = script.replaceAll(`'${name}'`, JSON.stringify(location.origin + path));
      }
      const url = URL.createObjectURL(new Blob([script], { type: "text/javascript" }));
      try { await import(/* @vite-ignore */ url); } finally { URL.revokeObjectURL(url); }
      await (document.querySelector("#choices") as MaterialFluidChipsElement).updateComplete;
    }, preset);
    const host = page.locator("#choices");
    if (preset === "menu") {
      await host.getByRole("button", { name: "Design options", exact: true }).click();
      await page.getByRole("menuitem", { name: "Select Design", exact: true }).click();
      expect(await host.evaluate(node => (node as MaterialFluidChipsElement).getValue())).toEqual(["design"]);
      await host.getByRole("button", { name: "Design options", exact: true }).click();
      await page.getByRole("menuitem", { name: "Clear selection", exact: true }).click();
      expect(await host.evaluate(node => (node as MaterialFluidChipsElement).getValue())).toEqual([]);
    } else if (preset === "avatars") {
      await expect(host.locator(".mf-chip-avatar")).toHaveCount(3);
      await host.getByRole("button", { name: "Remove Alex Morgan", exact: true }).click();
      await expect(host.getByRole("checkbox")).toHaveCount(2);
    } else {
      await expect(host.locator('.mf-chip-art [data-icon-name="rocket_launch"]')).toHaveCount(3);
      const paths = await host.locator('.mf-chip-art [data-icon-name="rocket_launch"] svg').first().innerHTML();
      expect(paths).toContain("path");
    }
    await page.locator("#generated-chips").evaluate(node => node.remove());
  }
});

test.describe("Chips coarse pointer", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("Chips coarse targets, authored press feedback and reduced motion", async ({ page }) => {
    test.setTimeout(90000);
    await page.addInitScript(() => localStorage.setItem("materialfluid.preferences", JSON.stringify({ locale: "en", theme: "light", motion: "expressive" })));
    await page.goto("/#/components/chips");
    const cell = page.locator(".chips-preview").getByRole("gridcell", { name: "Music", exact: true });
    const primary = cell.locator(".mf-chip-primary");
    const dimensions = await primary.boundingBox(); expect(dimensions!.height).toBeGreaterThanOrEqual(44);
    await cell.tap(); await expect(cell).toHaveAttribute("aria-selected", "true");
    const content = primary.locator(".mf-button-content");
    const before = await content.boundingBox();
    const box = await primary.boundingBox();
    const radiusBefore = await primary.evaluate(node => parseFloat(getComputedStyle(node).borderTopLeftRadius));
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2); await page.mouse.down();
    await expect.poll(() => primary.evaluate(node => parseFloat(getComputedStyle(node).borderTopLeftRadius))).not.toBe(radiusBefore);
    const pressed = await content.boundingBox();
    expect(Math.abs(pressed!.height - before!.height)).toBeLessThan(1);
    await page.mouse.up();
    await expect(cell).toHaveAttribute("aria-selected", "false");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await cell.press("Space"); await expect(cell).toHaveAttribute("aria-selected", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
});

for (const config of [
  { locale: "en", theme: "light", width: 1440 }, { locale: "fa", theme: "dark", width: 1440 },
  { locale: "en", theme: "dark", width: 390 }, { locale: "fa", theme: "light", width: 390 },
]) test(`Chips configuration ${config.locale} ${config.theme} ${config.width}`, async ({ page }) => {
  test.setTimeout(90000);
  const fa = config.locale === "fa";
  await page.setViewportSize({ width: config.width, height: 1000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(config => localStorage.setItem("materialfluid.preferences", JSON.stringify({ ...config, motion: "expressive" })), config);
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto("/#/components/chips");
  const preview = page.locator(".chips-preview"), cells = preview.getByRole("gridcell");
  await expect(cells).toHaveCount(3);
  await expect(page.locator(".chips-configuration section")).toHaveCount(4);
  await expect(page.locator(".usage-code")).toHaveCount(0);
  await cells.nth(1).click(); await expect(cells.nth(1)).toHaveAttribute("aria-selected", "true");
  await cells.nth(1).focus(); await page.keyboard.press(fa ? "ArrowLeft" : "ArrowRight");
  await expect(cells.nth(2)).toBeFocused(); await expect(cells.nth(2)).toHaveAttribute("aria-selected", "false");
  await page.keyboard.press("Space"); await expect(cells.nth(2)).toHaveAttribute("aria-selected", "true");
  for (const size of ["sm", "md", "lg"]) {
    await page.locator(`#chips-appearance button[data-value="${size}"]`).click();
    await expect(cells.first().locator(".mf-chip-primary")).toHaveClass(new RegExp(`mf-scale--${size}`));
  }
  await page.locator('#example-presets button[data-value="avatars"]').click();
  await expect(preview.getByRole("checkbox")).toHaveCount(3);
  await expect(preview.locator(".mf-chip-avatar")).toHaveCount(3);
  await preview.getByRole("button", { name: fa ? /حذف علی/ : /Remove Alex/ }).click();
  await expect(preview.getByRole("checkbox")).toHaveCount(2);
  await page.locator('#example-presets button[data-value="menu"]').click();
  const trailing = preview.locator('.mf-chip-secondary[aria-haspopup="menu"]').first();
  await trailing.focus(); await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(trailing).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("menuitem").first().click();
  await expect(preview.getByRole("checkbox").first()).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await page.locator('#example-presets button[data-value="filters"]').click();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  expect(overflow).toBe(false);
  const accessibility = await new AxeBuilder({ page }).include(".chips-preview").analyze();
  expect(accessibility.violations).toEqual([]);
  await page.evaluate(() => window.scrollTo(0, 0)); await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.screenshot({ path: `reports/chips-2026-11-10/${config.locale}-${config.theme}-${config.width}.png`, fullPage: true });
  await page.getByRole("tab", { name: fa ? "مستندات" : "Documentation", exact: true }).click();
  await expect(page.locator(".usage-code")).toContainText("Chips");
  await page.getByRole("button", { name: "Web Components", exact: true }).click();
  await expect(page.locator(".usage-code")).toContainText("mf-chips");
  expect(errors).toEqual([]);
});

test("Chips Web Component preserves defaults, declarations, source APIs and native forms", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/#/components/chips");
  await page.evaluate(async () => {
    const { defineMaterialFluidChips } = await import(/* @vite-ignore */ String("/src/kit/chips-elements.tsx"));
    defineMaterialFluidChips();
    const form = document.createElement("form");
    form.id = "chips-form";
    form.innerHTML = '<mf-chips id="web-chips" label="Interests" name="interest" value="b" motion="expressive"><mf-chip value="a">Alpha</mf-chip><mf-chip value="b">Beta</mf-chip><mf-chip value="c" variant="input">Gamma</mf-chip><mf-chip value="d" disabled>Disabled</mf-chip></mf-chips><button type="reset">Reset chips</button>';
    document.body.append(form);
    const host = document.querySelector("#web-chips") as MaterialFluidChipsElement;
    host.addEventListener("change", event => {
      const events = JSON.parse(host.dataset.events ?? "[]"); events.push((event as CustomEvent).detail);
      host.dataset.events = JSON.stringify(events);
    });
    host.addEventListener("remove", event => { host.dataset.removed = JSON.stringify((event as CustomEvent).detail.chipValue); });
    await host.updateComplete;
  });
  const host = page.locator("#web-chips");
  await expect(host.getByRole("grid", { name: "Interests" })).toBeVisible();
  await expect(host.locator("mf-chip").first()).toBeHidden();
  await expect(host.getByRole("gridcell", { name: "Beta", exact: true })).toHaveAttribute("aria-selected", "true");
  expect(await page.evaluate(() => new FormData(document.querySelector("#chips-form") as HTMLFormElement).getAll("interest"))).toEqual(["b"]);
  await host.getByRole("gridcell", { name: "Alpha", exact: true }).click();
  expect(await host.evaluate(element => (element as MaterialFluidChipsElement).value)).toEqual(["a", "b"]);
  expect(await host.evaluate(element => JSON.parse((element as HTMLElement).dataset.events!))).toEqual([
    { value: ["a", "b"], selected: ["a", "b"], changed: "a" },
  ]);
  await host.evaluate(async element => {
    element.setAttribute("value", "a"); await (element as MaterialFluidChipsElement).updateComplete;
  });
  expect(await host.evaluate(element => (element as MaterialFluidChipsElement).value)).toEqual(["a", "b"]);
  await page.getByRole("button", { name: "Reset chips", exact: true }).click();
  await expect(host.getByRole("gridcell", { name: "Beta", exact: true })).toHaveAttribute("aria-selected", "false");
  expect(await host.evaluate(element => (element as MaterialFluidChipsElement).value)).toEqual(["a"]);
  await host.evaluate(async element => {
    element.setAttribute("value", "b"); await (element as MaterialFluidChipsElement).updateComplete;
  });
  expect(await host.evaluate(element => (element as MaterialFluidChipsElement).value)).toEqual(["b"]);
  await host.evaluate(async element => {
    const chip = element.querySelector('mf-chip[value="a"]')!;
    chip.textContent = "Audio"; chip.setAttribute("icon", "music");
    await new Promise<void>(resolve => queueMicrotask(resolve));
    await (element as MaterialFluidChipsElement).updateComplete;
  });
  await expect(host.getByRole("gridcell", { name: "Audio", exact: true })).toBeVisible();
  await host.evaluate(element => { (element as MaterialFluidChipsElement).setValue(["b"]); });
  expect(await host.evaluate(element => (element as MaterialFluidChipsElement).getValue())).toEqual(["b"]);
  expect(await host.evaluate(element => JSON.parse((element as HTMLElement).dataset.events!).length)).toBe(1);
  await host.getByRole("button", { name: "Remove Gamma", exact: true }).click();
  await expect(host.getByRole("checkbox", { name: "Gamma", exact: true })).toHaveCount(0);
  await expect(host).toHaveAttribute("data-removed", '"c"');
  await host.evaluate(async element => {
    element.setAttribute("size", "lg"); await (element as MaterialFluidChipsElement).updateComplete;
  });
  await expect(host.getByRole("checkbox", { name: "Gamma", exact: true })).toHaveCount(0);
  await host.evaluate(async element => {
    element.querySelector('mf-chip[value="c"]')!.remove();
    await new Promise(resolve => setTimeout(resolve, 0)); await (element as MaterialFluidChipsElement).updateComplete;
    const child = document.createElement("mf-chip"); child.value = "c"; child.variant = "input"; child.textContent = "Gamma";
    element.append(child); await new Promise(resolve => setTimeout(resolve, 0)); await (element as MaterialFluidChipsElement).updateComplete;
  });
  await expect(host.getByRole("checkbox", { name: "Gamma", exact: true })).toBeVisible();
  await host.evaluate(async element => {
    const chips = element as MaterialFluidChipsElement;
    chips.selection = "single"; chips.selectionRequired = true;
    await chips.updateComplete; chips.setValue("b");
  });
  await host.getByRole("gridcell", { name: "Beta", exact: true }).click();
  expect(await host.evaluate(element => (element as MaterialFluidChipsElement).value)).toBe("b");
  await host.getByRole("gridcell", { name: "Audio", exact: true }).focus();
  await page.keyboard.press("End");
  await expect(host.getByRole("button", { name: "Remove Gamma", exact: true })).toBeFocused();
  await page.keyboard.press("Delete");
  await expect(host.getByRole("gridcell", { name: "Beta", exact: true })).toBeFocused();
  await host.evaluate(async element => {
    const chips = element as MaterialFluidChipsElement;
    chips.disabled = true; await chips.updateComplete;
  });
  await expect(host.getByRole("gridcell", { name: "Audio", exact: true })).toHaveAttribute("aria-disabled", "true");
  await host.evaluate(async element => {
    const chips = element as MaterialFluidChipsElement; chips.disabled = false; await chips.updateComplete;
  });
  await expect(host.getByRole("gridcell", { name: "Disabled", exact: true })).toHaveAttribute("aria-disabled", "true");
  await host.evaluate(async element => {
    const chips = element as MaterialFluidChipsElement;
    chips.addChip({ type: "assist", label: "Help", value: "help" }); await chips.updateComplete;
  });
  await expect(host.getByRole("gridcell", { name: "Help", exact: true })).toBeVisible();
  await host.evaluate(async element => {
    const chips = element as MaterialFluidChipsElement;
    chips.getChips()[0].setSelected(true);
    const expected = chips.getValue(), parent = chips.parentElement!;
    chips.remove(); await new Promise(resolve => setTimeout(resolve, 0));
    parent.append(chips); await chips.updateComplete;
    if (JSON.stringify(chips.getValue()) !== JSON.stringify(expected)) throw new Error("Silent child selection was lost on reconnect");
  });
  await host.evaluate(element => {
    const chips = element as MaterialFluidChipsElement;
    const retained = chips.getChips()[0]; chips.destroy(); retained.action.click();
    if (chips.isConnected) throw new Error("Chips destroy did not remove the host");
  });
  await expect(host).toHaveCount(0);
});

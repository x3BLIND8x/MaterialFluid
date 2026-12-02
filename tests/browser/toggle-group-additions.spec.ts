import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("Toggle Group configuration, drag, keyboard and both recipes follow the new API", async ({ page }) => {
  await page.goto("/#/components/toggle-group");
  const preview = page.locator(".toggle-group-preview");
  await expect(page.locator(".toggle-group-configuration h2")).toHaveText(["Example Presets", "Appearance", "Content", "Behavior"]);
  await expect(preview.getByRole("button", { name: "Gregorian", exact: true })).toHaveAttribute("aria-pressed", "true");
  await preview.getByRole("button", { name: "Persian", exact: true }).click();
  await expect(preview.getByRole("button", { name: "Persian", exact: true })).toHaveAttribute("aria-pressed", "true");
  await preview.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(preview.locator("output")).toContainText('"calendar":"persian"');
  await page.locator('#example-presets button[data-value="views"]').click();
  const first = preview.getByRole("button", { name: "List", exact: true }), last = preview.getByRole("button", { name: "Table", exact: true });
  await expect(last).toBeVisible();
  await page.waitForTimeout(500);
  const a = (await first.boundingBox())!, b = (await last.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 }); await page.mouse.up();
  await expect(last).toHaveAttribute("aria-pressed", "true");
  await last.press("Home"); await expect(first).toBeFocused(); await expect(first).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("tab", { name: "Documentation", exact: true }).click();
  await expect(page.locator(".usage-code")).toContainText("<ToggleGroup");
  await page.getByRole("button", { name: "Web Components", exact: true }).click();
  await expect(page.locator(".usage-code")).toContainText("defineMaterialFluidToggleGroup");
});

test("Toggle Group Web adapter executes the recipe, keeps quiet setters and native form reset", async ({ page }) => {
  await page.goto("/#/components/toggle-group");
  await page.evaluate(async () => {
    const { toggleGroupDefaults, toggleGroupExampleCode } = await import(/* @vite-ignore */ String("/tests/fixtures/legacy-recipes/toggle-group-playground-model.ts"));
    const code = toggleGroupExampleCode(toggleGroupDefaults, "web");
    const script = code.split('<script type="module">')[1].split("</script>")[0].replace('import "materialfluid/styles.css";', '').replace('"materialfluid/elements"', JSON.stringify(location.origin + "/src/kit/elements.tsx"));
    const form = document.createElement("form"); form.id = "web-toggle-fixture"; form.innerHTML = code.split("</script>")[1]; document.body.append(form);
    const url = URL.createObjectURL(new Blob([script], { type: "text/javascript" }));
    try { await import(/* @vite-ignore */ url); } finally { URL.revokeObjectURL(url); }
  });
  const form = page.locator("#web-toggle-fixture");
  await form.getByRole("button", { name: "Persian", exact: true }).click();
  expect(await form.evaluate(node => new FormData(node as HTMLFormElement).get("calendar"))).toBe("persian");
  const result = await form.evaluate(async node => {
    type Group = HTMLElement & { updateComplete: Promise<void>; setValue(value: string): Group; getValue(): string; };
    const group = node.querySelector("mf-toggle-group") as Group;
    let events = 0; group.addEventListener("change", () => events++);
    group.setValue("gregorian"); await group.updateComplete;
    const value = group.getValue();
    (node as HTMLFormElement).reset(); await new Promise(resolve => setTimeout(resolve, 100));
    return { value, events, reset: group.getValue(), formValue: new FormData(node as HTMLFormElement).get("calendar") };
  });
  expect(result).toEqual({ value: "gregorian", events: 0, reset: "gregorian", formValue: "gregorian" });
});

for (const config of [
  { locale: "en", theme: "light", width: 1440 }, { locale: "fa", theme: "dark", width: 1440 },
  { locale: "en", theme: "dark", width: 390 }, { locale: "fa", theme: "light", width: 390 },
]) test(`Toggle Group layout ${config.locale} ${config.theme} ${config.width}`, async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  const fa = config.locale === "fa";
  await page.setViewportSize({ width: config.width, height: 1000 });
  await page.addInitScript(config => localStorage.setItem("materialfluid.preferences", JSON.stringify({ ...config, motion: "expressive" })), config);
  await page.goto("/#/components/toggle-group");
  const preview = page.locator(".toggle-group-preview");
  await expect(preview.getByRole("group")).toBeVisible();
  for (const size of ["sm", "md", "lg"]) {
    await page.locator(`#toggle-group-appearance button[data-value="${size}"]`).click();
    await expect(preview.locator(".mf-segment").first()).toHaveClass(new RegExp(`mf-scale--${size}`));
  }
  await page.locator('#example-presets button[data-value="vertical"]').click();
  await expect(preview.locator(".mf-toggle-group")).toHaveAttribute("data-orientation", "vertical");
  await expect(preview.locator(".mf-toggle-group")).toHaveAttribute("data-equal-width", "true");
  const equalControl = page.locator("#toggle-group-appearance").getByRole("switch", { name: fa ? "عرض برابر" : "Equal widths", exact: true });
  await expect(equalControl).toBeChecked(); await expect(equalControl).toBeDisabled();
  const verticalLayout = await preview.locator(".mf-toggle-group").evaluate(node => {
    const style = getComputedStyle(node);
    const available = node.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    return Array.from(node.querySelectorAll<HTMLElement>(".mf-segment")).map(item => ({ width: item.getBoundingClientRect().width, available, alignment: getComputedStyle(item).justifyContent }));
  });
  for (const item of verticalLayout) { expect(Math.abs(item.width - item.available)).toBeLessThan(1); expect(item.alignment).toBe("left"); }

  await preview.getByRole("button", { name: "List", exact: true }).press("ArrowDown");
  await expect(preview.getByRole("button", { name: "Grid", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.locator('#example-presets button[data-value="views"]').click();
  await preview.getByRole("button", { name: "List", exact: true }).press(fa ? "ArrowLeft" : "ArrowRight");
  await expect(preview.getByRole("button", { name: "Grid", exact: true })).toHaveAttribute("aria-pressed", "true");
  const selectedButton = preview.getByRole("button", { name: "Grid", exact: true });
  await expect.poll(() => selectedButton.evaluate(button => {
    const icon = button.querySelector("svg")!;
    return getComputedStyle(icon).color === getComputedStyle(button).color;
  })).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect((await new AxeBuilder({ page }).include(".toggle-group-preview").analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: `reports/toggle-group-2026-11-10/${config.locale}-${config.theme}-${config.width}.png`, fullPage: true });
  expect(errors).toEqual([]);
});

test("held pill preview keeps the previous and incoming labels readable", async ({ page }) => {
  for (const theme of ["light", "dark"]) {
    await page.goto("/#/components/toggle-group");
    await page.evaluate(theme => localStorage.setItem("materialfluid.preferences", JSON.stringify({ locale: "en", theme, motion: "expressive" })), theme);
    await page.reload();
    await page.locator('#example-presets button[data-value="views"]').click();
    const preview = page.locator(".toggle-group-preview"), old = preview.getByRole("button", { name: "List", exact: true }), next = preview.getByRole("button", { name: "Grid", exact: true });
    await expect(next.locator("svg")).toBeVisible(); await page.waitForTimeout(500);
    const a = (await old.boundingBox())!, b = (await next.boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });
    await expect(old).toHaveAttribute("data-preview-selected", "false");
    await expect(old).toHaveAttribute("aria-pressed", "true");
    await expect(next).toHaveAttribute("data-preview-selected", "true");
    await expect(preview.locator(".mf-toggle-group")).toHaveAttribute("data-previewing", "true");
    expect(await old.evaluate(node => getComputedStyle(node).transitionProperty)).not.toContain("color");
    await page.waitForTimeout(500);
    const contrasts = await preview.evaluate(node => {
      const group = node.querySelector(".mf-toggle-group")!, pill = group.querySelector(".mf-selection")!;
      const old = group.querySelector('[data-value="list"]')!, next = group.querySelector('[data-value="grid"]')!;
      const light = (color: string) => {
        const channels = color.match(/[\d.]+/g)!.slice(0, 3).map(Number).map(value => { const s = value / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; });
        return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
      };
      const contrast = (ink: string, fill: string) => { const a = light(ink), b = light(fill); return (Math.max(a,b) + .05) / (Math.min(a,b) + .05); };
      return [old, next].flatMap((button, index) => {
        const fill = getComputedStyle(index === 0 ? group : pill).backgroundColor;
        return [button, button.querySelector(".mf-segment-label")!, button.querySelector("svg")!]
          .map(part => contrast(getComputedStyle(part).color, fill));
      });
    });
    for (const contrast of contrasts) expect(contrast).toBeGreaterThanOrEqual(4.5);
    await page.mouse.up(); await expect(next).toHaveAttribute("aria-pressed", "true");
  }
});

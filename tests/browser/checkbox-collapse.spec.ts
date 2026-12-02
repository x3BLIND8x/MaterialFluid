import { expect, test } from "@playwright/test";

test("collapsed children do not reopen a sliver during spring settling", async ({ page }) => {
  await page.goto("/#/components/checkbox");
  await page.locator('#example-presets button[data-value="parent"]').click();
  const panel = page.locator(".checkbox-preview .mf-checkbox-group-children");
  await expect(panel).toBeVisible();
  const heights = await panel.evaluate(async node => {
    const samples: number[] = [];
    (node.parentElement!.querySelector("button[aria-controls]") as HTMLButtonElement).click();
    const start = performance.now();
    await new Promise<void>(resolve => {
      const sample = () => {
        samples.push(node.getBoundingClientRect().height);
        if (performance.now() - start < 900) requestAnimationFrame(sample); else resolve();
      };
      requestAnimationFrame(sample);
    });
    return samples;
  });
  const closed = heights.findIndex(height => height < 0.1);
  expect(closed).toBeGreaterThanOrEqual(0);
  expect(Math.max(...heights.slice(closed))).toBeLessThan(0.1);
});

test("parent disclosure is keyboard accessible and keeps form values with the Tree guide", async ({ page }) => {
  await page.goto("/#/components/checkbox");
  await page.locator('#example-presets button[data-value="parent"]').click();
  const preview = page.locator(".checkbox-preview"), disclosure = preview.locator(".mf-checkbox-group-parent button[aria-controls]");
  const parent = preview.getByRole("checkbox", { name: "All notifications", exact: true });
  const panel = preview.locator(".mf-checkbox-group-children");
  await expect(disclosure).toHaveAttribute("aria-controls", (await panel.getAttribute("id"))!);
  expect(await panel.evaluate(node => getComputedStyle(node, "::before").borderInlineStartWidth)).toBe("1px");
  const parentBox = await parent.boundingBox();
  const childBoxes = await preview.locator(".mf-checkbox-group-items button[role=checkbox]").all();
  for (const child of childBoxes) expect(Math.abs((await child.boundingBox())!.x - parentBox!.x)).toBeLessThan(1);
  const values = () => preview.evaluate(node => new FormData(node as HTMLFormElement).getAll("updates"));
  const selected = await values();
  await disclosure.focus(); await disclosure.press("Space");
  await expect(disclosure).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toHaveAttribute("inert", "");
  await expect(preview.getByRole("checkbox")).toHaveCount(1);
  expect(await values()).toEqual(selected);
  await disclosure.press("Tab"); await expect(parent).toBeFocused();
  await parent.press("Tab"); await expect(preview.getByRole("button", { name: "Submit", exact: true })).toBeFocused();
  await parent.click(); expect(await values()).toEqual(["email", "sms", "push"]);
  await parent.click(); expect(await values()).toEqual([]);
  await disclosure.press("Enter"); await expect(preview.getByRole("checkbox")).toHaveCount(4);
});

test("generated collapsible Web recipe expands without changing selection", async ({ page }) => {
  await page.goto("/#/components/checkbox");
  await page.evaluate(async () => {
    const { checkboxDefaults, applyCheckboxPreset, checkboxExampleCode } = await import(/* @vite-ignore */ String("/tests/fixtures/legacy-recipes/checkbox-playground-model.ts"));
    const value = applyCheckboxPreset("parent", checkboxDefaults);
    const code = checkboxExampleCode({ ...value, expanded: false }, "web");
    const [markup, body] = code.split('<script type="module">');
    const form = document.createElement("form"); form.id = "web-checkbox-collapse"; form.innerHTML = markup; document.body.append(form);
    const source = body.split("</script>")[0].replaceAll('"materialfluid/elements"', JSON.stringify(location.origin + "/src/kit/elements.tsx"));
    const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
    try { await import(/* @vite-ignore */ url); } finally { URL.revokeObjectURL(url); }
  });
  const form = page.locator("#web-checkbox-collapse"), panel = form.locator("#checkbox-children");
  const disclosure = form.getByRole("button", { name: "Expand children", exact: true });
  await expect(panel).toBeHidden();
  const before = await form.evaluate(node => new FormData(node as HTMLFormElement).getAll("updates"));
  await disclosure.click(); await expect(panel).toBeVisible();
  await expect(form.getByRole("button", { name: "Collapse children" })).toHaveAttribute("aria-expanded", "true");
  expect(await form.evaluate(node => new FormData(node as HTMLFormElement).getAll("updates"))).toEqual(before);
});

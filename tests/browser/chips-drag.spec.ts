import { expect, test } from "@playwright/test";
test.use({ hasTouch: true });

for (const direction of ["ltr", "rtl", "vertical"] as const) test(`pointer sorting follows the chip and retains ${direction} order`, async ({ page }) => {
  await page.addInitScript(direction => localStorage.setItem("materialfluid.preferences", JSON.stringify({ locale: direction === "rtl" ? "fa" : "en", motion: "expressive" })), direction);
  await page.goto("/#/components/chips");
  await page.locator('#example-presets button[data-value="draggable"]').click();
  if (direction === "vertical") await page.getByRole("switch", { name: "Vertical layout", exact: true }).click();
  const chips = page.locator(".chips-preview .mf-chip-control");
  await page.evaluate(() => document.fonts.ready);
  await chips.first().hover();
  const original = await chips.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-value")));
  const source = chips.first(), start = (await source.boundingBox())!, destination = (await chips.last().boundingBox())!;
  const moved = page.locator(`.chips-preview .mf-chip-control[data-value="${original[0]}"]`);
  await expect(source).toHaveAttribute("draggable", "false");
  await page.evaluate(() => { document.addEventListener("dragstart", () => document.body.dataset.nativeDrag = "true"); });
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + start.width / 2 + 10, start.y + start.height / 2 + 10);
  await expect(moved).toHaveAttribute("data-sorting", "");
  const following = (await moved.boundingBox())!;
  expect(Math.abs(following.x - start.x - 10)).toBeLessThan(2);
  expect(Math.abs(following.y - start.y - 10)).toBeLessThan(2);
  await page.mouse.move(destination.x + destination.width / 2, destination.y + destination.height / 2, { steps: 20 });
  await expect.poll(() => chips.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-value")))).toEqual([...original.slice(1), original[0]]);
  await page.mouse.up();
  await expect(moved).not.toHaveAttribute("data-sorting");
  await expect(page.locator("body")).not.toHaveAttribute("data-native-drag");
  await expect(moved).toHaveAttribute("aria-selected", "false");
  await page.waitForTimeout(650);
  await moved.click(); await expect(moved).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => chips.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-value")))).toEqual([...original.slice(1), original[0]]);
  await moved.press(direction === "rtl" ? "ArrowRight" : direction === "vertical" ? "ArrowUp" : "ArrowLeft");
  await expect(chips.nth(original.length - 2)).toBeFocused();
  // Escape restores the exact original order of the next gesture.
  const beforeCancel = await chips.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-value")));
  const next = (await chips.first().boundingBox())!, last = (await chips.last().boundingBox())!;
  await page.mouse.move(next.x + next.width / 2, next.y + next.height / 2); await page.mouse.down();
  await page.mouse.move(last.x + last.width / 2, last.y + last.height / 2, { steps: 20 });
  await page.keyboard.press("Escape"); await page.mouse.up();
  await expect.poll(() => chips.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-value")))).toEqual(beforeCancel);
});

test("touch sorts directly with reduced motion and disabled chips stay put", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/components/chips");
  await page.locator('#example-presets button[data-value="draggable"]').click();
  const chips = page.locator(".chips-preview .mf-chip-control");
  await page.evaluate(() => document.fonts.ready); await chips.first().hover();
  const original = await chips.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-value")));
  const session = await page.context().newCDPSession(page);
  const drag = async () => {
    const a = (await chips.first().boundingBox())!, b = (await chips.last().boundingBox())!;
    const x = a.x + a.width / 2, y = a.y + a.height / 2;
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
    for (let i = 1; i <= 20; i++) await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (b.x + b.width / 2 - x) * i / 20, y: y + (b.y + b.height / 2 - y) * i / 20, id: 1 }] });
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  await drag();
  const reordered = [...original.slice(1), original[0]];
  await expect.poll(() => chips.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-value")))).toEqual(reordered);
  await expect(page.locator(".chips-preview [data-sorting]")).toHaveCount(0);
  await page.getByRole("switch", { name: "Disabled", exact: true }).click();
  await expect(chips.first()).toHaveAttribute("aria-disabled", "true");
  await drag();
  await expect.poll(() => chips.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-value")))).toEqual(reordered);
  await session.detach();
});

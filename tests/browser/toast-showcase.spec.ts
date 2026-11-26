import { test, expect } from "@playwright/test";
test("Toast grouped layout, actions, history and synchronized recipes", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/#/components/toast");
  for (const id of [
    "example-presets",
    "toast-appearance",
    "toast-content",
    "toast-behavior",
  ])
    await expect(page.locator(`#${id}`)).toBeVisible();
  await page.locator('#example-presets button[data-value="action"]').click();
  await page.getByRole("button", { name: "Show toast", exact: true }).click();
  const toast = page.locator(".mf-toast:visible");
  await expect(toast).toContainText("Project saved");
  await expect(toast.locator(".mf-notification-actions")).toHaveText("Undo");
  await toast.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Action completed" }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Hide", exact: true }).click();
  await expect(toast).toHaveCount(0);
  await page
    .getByRole("button", { name: "Notification history", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Project saved");
  await expect(page.getByRole("dialog").locator(".mf-notification-actions")).toHaveText("Undo");
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: "Documentation", exact: true }).click();
  await expect(page.locator("pre").first()).toContainText("apiRef");
  await page
    .getByRole("button", { name: "Web Components", exact: true })
    .click();
  await expect(page.locator("pre").first()).toContainText("mf-toast");
  expect(errors).toEqual([]);
});
test("Toast Web lifecycle and narrow RTL preview", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.addInitScript(() =>
    localStorage.setItem(
      "materialfluid.preferences",
      JSON.stringify({ locale: "fa", theme: "dark" }),
    ),
  );
  await page.goto("/#/components/toast");
  await page.getByRole("button", { name: "نمایش اعلان", exact: true }).click();
  const toast = page.locator(".mf-toast:visible");
  await expect(toast).toBeVisible();
  const box = (await toast.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await page.screenshot({ path: ".work/toast-rtl.png" });
  await page.getByRole("button", { name: "پنهان کردن", exact: true }).click();
  const result = await page.evaluate(async () => {
    const { defineMaterialFluidToast } = await import(
      /* @vite-ignore */ String("/src/kit/toast-elements.tsx")
    );
    defineMaterialFluidToast();
    const host = document.createElement("mf-toast");
    host.setTitle("Web toast").setDuration(0);
    document.body.append(host);
    await host.updateComplete;
    const events: string[] = [];
    host.addEventListener("open", () => events.push("open"));
    host.addEventListener("close", () => events.push("close"));
    host.show();
    await host.updateComplete;
    const open = host.isOpen(),
      text = host.element?.textContent;
    host.hide();
    await host.updateComplete;
    host.remove();
    await Promise.resolve();
    document.body.append(host);
    await host.updateComplete;
    host.show();
    await host.updateComplete;
    const reconnected = host.element?.textContent;
    host.destroy();
    host.remove();
    return { open, text, events, reconnected };
  });
  expect(result.open).toBe(true);
  expect(result.text).toContain("Web toast");
  expect(result.events).toEqual(["open", "close", "open"]);
  expect(result.reconnected).toContain("Web toast");
});

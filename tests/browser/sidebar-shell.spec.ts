import { test, expect } from "@playwright/test";

test("sidebar example synchronizes its layout and usage", async ({page}) => {
  await page.goto("/#/components/sidebar");
  const preview = page.locator(".sidebar-preview > .mf-sidebar-layout");
  await expect(page.getByRole("heading", {name:"Your workspace"})).toBeVisible();
  for (const [label, value] of [["Sidebar", "sidebar"], ["Floating", "floating"], ["Inset", "inset"]]) {
    await page.getByText(label, {exact:true}).last().click();
    await expect(preview).toHaveAttribute("data-variant", value);
  }
  await page.getByText("End", {exact:true}).last().click();
  await expect(preview).toHaveAttribute("data-side", "end");
  await page.getByText("Off canvas", {exact:true}).last().click();
  await page.getByRole("switch", {name:"Collapsed"}).click();
  await expect(preview).toHaveAttribute("data-collapsed", "true");
  await expect(preview.locator(".mf-sidebar-panel")).toBeHidden();
  await page.getByRole("tab", {name:"Documentation"}).click();
  await expect(page.locator(".usage-code")).toContainText('side="end" collapsible="offcanvas"');
});

test("shell offers three persistent workspace layouts and keyboard collapse", async ({page}) => {
  await page.goto("/#/components/button");
  await page.getByRole("button", {name:"Showcase preferences"}).click();
  for (const [label, value] of [["Sidebar", "sidebar"], ["Floating", "floating"], ["Inset", "inset"]]) {
    await page.getByText(label, {exact:true}).last().click();
    await expect(page.locator(".showcase-shell")).toHaveAttribute("data-variant", value);
  }
  await page.reload();
  await expect(page.locator(".showcase-shell")).toHaveAttribute("data-variant", "inset");
  await page.keyboard.press("Control+b");
  await expect(page.getByRole("button", {name:"Expand navigation"})).toBeVisible();
});

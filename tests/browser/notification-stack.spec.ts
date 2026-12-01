import { test, expect } from "@playwright/test";

test("notification count and height limits work in the showcase", async ({
  page,
}) => {
  await page.goto("/#/components/toast");
  await page
    .getByLabel("Duration (ms; 0 = indefinite)", { exact: true })
    .fill("0");
  for (let i = 0; i < 5; i++)
    await page.getByRole("button", { name: "Show toast", exact: true }).click();
  const toasts = page.locator(".mf-toast:visible");
  await expect(toasts).toHaveCount(3);
  await expect(page.locator(".mf-toast-overflow")).toContainText("+2");
  const overflowMetrics=await page.locator('.mf-toast-overflow button').evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {hit:!!hit&&el.contains(hit),button:r.toJSON()};});expect(overflowMetrics.hit).toBe(true);
  await page
    .getByLabel("Maximum visible notifications", { exact: true })
    .fill("1");
  await expect(toasts).toHaveCount(1);
  await expect(page.locator(".mf-toast-overflow")).toContainText("+4");
  await page
    .getByLabel("Maximum visible notifications", { exact: true })
    .fill("4");
  await expect(toasts).toHaveCount(4);
  await page
    .getByLabel("Maximum stack height (px)", { exact: true })
    .fill("200");
  await expect(toasts).toHaveCount(1);
  expect(
    (await page.locator(".mf-toast-viewport").boundingBox())!.height,
  ).toBeLessThanOrEqual(200);
  await page.getByLabel("Maximum stack height (px)",{exact:true}).fill("120");
  await expect(toasts).toHaveCount(0);
  await expect(page.locator(".mf-toast-overflow")).toContainText("+5");
  expect((await page.locator(".mf-toast-viewport").boundingBox())!.height).toBeLessThanOrEqual(120);
  await page.getByRole("button", { name: "Hide", exact: true }).click();
  await expect(toasts).toHaveCount(0);
});

test("feedback actions use full Material interaction targets", async ({
  page,
}) => {
  await page.goto("/#/components/toast");
  await page.locator('#example-presets button[data-value="action"]').click();
  await page.getByRole("button", { name: "Show toast", exact: true }).click();
  const undo = page
    .locator(".mf-toast:visible")
    .getByRole("button", { name: "Undo" });
  await expect(undo).toBeVisible();
  await expect.poll(async()=>(await undo.boundingBox())?.height??0).toBeGreaterThanOrEqual(47.9);
  await page.goto("/#/components/alert");
  await page.locator('#example-presets button[data-value="actions"]').click();
  const retry = page
    .locator(".demo-primary")
    .getByRole("button", { name: "Try again" });
  expect((await retry.boundingBox())!.height).toBeGreaterThanOrEqual(47.9);
  await page.goto("/#/components/code-block");
  const copy = page
    .locator(".mf-code-block")
    .getByRole("button", { name: "Copy code" });
  expect((await copy.boundingBox())!.height).toBeGreaterThanOrEqual(47.9);
});

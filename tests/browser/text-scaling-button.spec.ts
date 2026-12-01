import { test, expect } from "@playwright/test";
for (const locale of ["en", "fa"] as const) {
  test(`button responds to browser text scaling in ${locale}`, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.addInitScript(locale => localStorage.setItem("materialfluid.preferences",JSON.stringify({locale,theme:"light",motion:"expressive"})),locale);
    await page.goto("/#/components/button");
    const button=page.locator(".button-preview-form > button");
    await expect(button).toBeVisible();
    await expect(button).toHaveCSS("font-size", "14px");
    await page.evaluate(() => {document.documentElement.style.fontSize="32px";});
    await expect(button).toHaveCSS("font-size", "28px");
    await expect(button).toHaveCSS("line-height", "40px");
    const geometry=await button.evaluate(node=>{const box=node.getBoundingClientRect();const content=node.querySelector<HTMLElement>(".mf-button-content")!;const label=content.getBoundingClientRect();return {height:box.height,contentHeight:label.height,scroll:document.documentElement.scrollWidth,viewport:innerWidth};});
    expect(geometry.height).toBeGreaterThanOrEqual(geometry.contentHeight);
    expect(geometry.scroll).toBeLessThanOrEqual(geometry.viewport+1);
    await page.evaluate(() => {document.documentElement.style.fontSize="16px";});
    await expect(button).toHaveCSS("font-size", "14px");
    await button.evaluate(node => (node.closest(".mf-root") as HTMLElement).style.setProperty("--mf-type-label-large-size", "1.25rem"));
    await expect(button).toHaveCSS("font-size", "20px");
  });
}

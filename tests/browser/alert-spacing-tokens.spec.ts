import { test, expect } from "@playwright/test";
for(const width of [390,1440]) test(`Alert applies shared spacing tokens at ${width}px`, async ({page}) => {
 await page.setViewportSize({width,height:900});await page.goto("/#/components/alert");
 const alert=page.locator('.live-stage .mf-alert-source').first();await expect(alert).toBeVisible();
 await expect(alert).toHaveCSS('gap',width===390?'8px':'16px');
 await expect(alert).toHaveCSS('padding-left',width===390?'16px':'24px');
 await alert.evaluate(node=>{const root=node.closest<HTMLElement>('.mf-root')!;root.style.setProperty('--mf-space-100','12px');root.style.setProperty('--mf-space-200','20px');root.style.setProperty('--mf-space-300','28px');});
 await expect(alert).toHaveCSS('gap',width===390?'12px':'20px');
 await expect(alert).toHaveCSS('padding-left',width===390?'20px':'28px');
});

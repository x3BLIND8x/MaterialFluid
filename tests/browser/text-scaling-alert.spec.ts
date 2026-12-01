import { test, expect } from "@playwright/test";
for (const locale of ["en","fa"]) test(`alert text scales without clipping in ${locale}`,async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(locale=>localStorage.setItem("materialfluid.preferences",JSON.stringify({locale,theme:"light"})),locale);
 await page.goto("/#/components/alert");
 const alert=page.locator(".live-stage .mf-alert-source").first();const title=alert.locator(".mf-alert-message > strong");const description=alert.locator(".mf-alert-description");
 await expect(title).toBeVisible();await expect(title).toHaveCSS("font-size","16px");await expect(description).toHaveCSS("font-size","14px");
 await page.evaluate(()=>document.documentElement.style.fontSize="32px");await expect(title).toHaveCSS("font-size","32px");await expect(description).toHaveCSS("font-size","28px");
 const fits=await alert.evaluate(node=>{const box=node.getBoundingClientRect();return [...node.querySelectorAll<HTMLElement>('.mf-alert-message, .mf-alert-actions')].every(child=>{const r=child.getBoundingClientRect();return r.left>=box.left-1&&r.right<=box.right+1&&r.bottom<=box.bottom+1;}) && node.scrollWidth<=node.clientWidth+1;});expect(fits).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
});

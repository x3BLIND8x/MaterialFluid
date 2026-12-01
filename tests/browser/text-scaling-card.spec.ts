import { test, expect } from "@playwright/test";
for(const locale of ['en','fa'])test(`card text reflows at 200% in ${locale}`,async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.addInitScript(locale=>localStorage.setItem('materialfluid.preferences',JSON.stringify({locale,theme:'light'})),locale);
 await page.goto('/#/components/card');const card=page.locator('.live-stage .mf-card').first();const title=card.locator('.mf-card__header-title');const body=card.locator('.mf-card__content');await expect(title).toBeVisible();await expect(title).toHaveCSS('font-size','22px');await expect(body).toHaveCSS('font-size','14px');
 await page.evaluate(()=>document.documentElement.style.fontSize='32px');await expect(title).toHaveCSS('font-size','44px');await expect(body).toHaveCSS('font-size','28px');
 const fit=await card.evaluate(node=>{const box=node.getBoundingClientRect();return [...node.querySelectorAll<HTMLElement>('.mf-card__header-title,.mf-card__header-subtitle,.mf-card__content')].every(el=>{const r=el.getBoundingClientRect();return r.left>=box.left-1&&r.right<=box.right+1&&r.bottom<=box.bottom+1&&el.scrollWidth<=el.clientWidth+1;});});expect(fit).toBe(true);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
});

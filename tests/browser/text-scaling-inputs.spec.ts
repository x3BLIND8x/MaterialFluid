import { test, expect } from "@playwright/test";
const cases=[{id:'multi-select',selector:'.live-stage .mf-multi-chip-label',start:'12px',large:'24px'},{id:'file-input',selector:'.live-stage .mf-file-prompt',start:'16px',large:'32px'},{id:'file-input',selector:'.live-stage .mf-file-types',start:'12px',large:'24px'},{id:'stepper',selector:'.live-stage .mf-step-label',start:'14px',large:'28px'}];
for(const {id,selector,start,large} of cases)for(const locale of ['en','fa'])test(`${id} ${selector} text grows in ${locale}`,async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.addInitScript(locale=>localStorage.setItem('materialfluid.preferences',JSON.stringify({locale,theme:'light'})),locale);await page.goto(`/#/components/${id}`);const text=page.locator(selector).first();await expect(text).toBeVisible();await expect(text).toHaveCSS('font-size',start);await page.evaluate(()=>document.documentElement.style.fontSize='32px');await expect(text).toHaveCSS('font-size',large);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
 if(id==='multi-select'){const box=await text.evaluate(node=>{const r=node.getBoundingClientRect(),parent=node.closest('.mf-multi-chip')!.getBoundingClientRect();return {height:r.height,available:parent.height,width:r.width,availableWidth:parent.width};});expect(box.height).toBeLessThanOrEqual(box.available+1);expect(box.width).toBeLessThanOrEqual(box.availableWidth+1);}
});


test('scaled step labels keep words legible and remain reachable',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/#/components/stepper');const labels=page.locator('.live-stage .mf-step-label');await expect(labels).toHaveCount(3);
 await page.evaluate(()=>document.documentElement.style.fontSize='32px');await expect(labels.first()).toHaveCSS('font-size','28px');
 const rects=await labels.first().evaluate(node=>{const range=document.createRange();range.selectNodeContents(node);return range.getClientRects().length;});expect(rects).toBe(1);
 const button=page.locator('.live-stage .mf-stepper button').last();await button.focus();await expect(button).toBeFocused();
 const visible=await button.evaluate(node=>{const r=node.getBoundingClientRect(),parent=node.closest('.mf-stepper')!.getBoundingClientRect();return r.left>=parent.left-1&&r.right<=parent.right+1;});expect(visible).toBe(true);
});

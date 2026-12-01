import { test, expect } from "@playwright/test";
const cases = [
  {id:"text-field", selector:".demo-primary .mf-field-label", initial:"12px", scaled:"24px"},
  {id:"search-field", selector:".demo-primary .mf-search-input", initial:"16px", scaled:"32px"},
  {id:"tabs", selector:".live-stage .mf-tab", initial:"14px", scaled:"28px"},
  {id:"accordion", selector:".live-stage .mf-accordion-trigger", initial:"16px", scaled:"32px"},
];
for(const {id,selector,initial,scaled} of cases) test(`${id} text follows browser text size`,async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto(`/#/components/${id}`);const text=page.locator(selector).first();await expect(text).toBeVisible();await expect(text).toHaveCSS("font-size",initial);
 await page.evaluate(()=>document.documentElement.style.fontSize="32px");await expect(text).toHaveCSS("font-size",scaled);
 const bounds=await text.evaluate(node=>{const box=node.getBoundingClientRect();return {height:box.height,line:parseFloat(getComputedStyle(node).lineHeight),scroll:document.documentElement.scrollWidth,viewport:innerWidth};});
 expect(bounds.height).toBeGreaterThanOrEqual(bounds.line);expect(bounds.scroll).toBeLessThanOrEqual(bounds.viewport+1);
});

for (const locale of ["en", "fa"]) test(`scaled tab labels remain keyboard reachable in ${locale}`, async ({page}) => {
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(locale=>localStorage.setItem("materialfluid.preferences",JSON.stringify({locale,theme:"light"})), locale);
 await page.goto("/#/components/tabs");
 const tabs=page.locator(".live-stage .mf-tab");await expect(tabs).toHaveCount(3);
 await page.evaluate(()=>document.documentElement.style.fontSize="32px");
 await expect(tabs.first()).toHaveCSS("font-size","28px");
 await tabs.first().focus();await page.keyboard.press("End");
 await expect(tabs.last()).toBeFocused();
 const clipped=await tabs.last().evaluate(node=>{const box=node.getBoundingClientRect();const parent=node.closest(".mf-tab-list")!.getBoundingClientRect();return box.left<parent.left-1 || box.right>parent.right+1;});
 expect(clipped).toBe(false);
});

for(const {id,selector} of [
 {id:"radio-group",selector:".demo-primary .mf-radio-label"},
 {id:"switch",selector:".demo-primary .mf-switch-label"},
 {id:"pagination",selector:".live-stage .mf-page-button"},
]) test(`${id} labels scale and remain visible`, async ({page}) => {
 await page.setViewportSize({width:390,height:844});
 await page.goto(`/#/components/${id}`);const text=page.locator(selector).first();
 await expect(text).toBeVisible();await expect(text).toHaveCSS("font-size","16px");
 await page.evaluate(()=>document.documentElement.style.fontSize="32px");await expect(text).toHaveCSS("font-size","32px");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
});

test("small action text follows browser scaling without losing its label", async ({page}) => {
 await page.goto("/#/components/radio-group");
 const action=page.locator(".demo-primary .mf-button.mf-scale--sm").first();await expect(action).toBeVisible();
 await expect(action).toHaveCSS("font-size","12px");
 await page.evaluate(()=>document.documentElement.style.fontSize="32px");
 await expect(action).toHaveCSS("font-size","24px");
 const fit=await action.evaluate(node=>{const box=node.getBoundingClientRect(), content=node.querySelector(".mf-button-content")!.getBoundingClientRect();return content.width<=box.width+1&&content.height<=box.height+1;});expect(fit).toBe(true);
});

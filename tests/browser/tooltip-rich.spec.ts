import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for(const locale of ['en','fa'])test(`Rich Tooltip content and accessibility in ${locale}`,async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.setViewportSize({width:locale==='fa'?390:1280,height:900});
 await page.addInitScript(locale=>localStorage.setItem('materialfluid.preferences',JSON.stringify({locale,theme:locale==='fa'?'dark':'light'})),locale);
 await page.goto('/#/components/tooltip');await page.locator('#example-presets button[data-value="rich"]').click();
 const target=page.locator('.demo-primary').getByRole('button',{name:locale==='fa'?'اعلان‌ها':'Notifications',exact:true});
 await target.focus();const tip=page.locator('.mf-tooltip-native:visible');
 await expect(tip.locator('.mf-tooltip-content')).toHaveCSS('font-size','14px');
 await expect(tip.locator('.mf-tooltip-title')).toHaveText(locale==='fa'?'از تازه‌ها باخبر بمانید':'Stay up to date');await expect(tip.getByRole('listitem')).toHaveCount(2);await expect(tip.locator('kbd')).toHaveText('Ctrl + Shift + N');
 await expect(target).toHaveAccessibleDescription(/Ctrl \+ Shift \+ N/);
 await expect(tip).toHaveCSS('opacity','1');const box=(await tip.boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(locale==='fa'?390:1280);
 expect((await new AxeBuilder({page}).include('.mf-tooltip-native').analyze()).violations).toEqual([]);
 await page.screenshot({path:`.work/tooltip-rich-${locale}.png`});
 await page.keyboard.press('Escape');await expect(tip).toHaveCount(0);await expect(target).toBeFocused();
 const content=page.locator('#tooltip-content');await content.getByLabel(locale==='fa'?'عنوان':'Title',{exact:true}).fill('Updated heading');await content.getByLabel(locale==='fa'?'نکته‌ها (هر خط یک مورد)':'Bullet points (one per line)',{exact:true}).fill('One\nTwo\nThree');
 await page.getByRole('button',{name:locale==='fa'?'نمایش راهنما':'Show tooltip',exact:true}).click();await expect(tip.locator('strong')).toHaveText('Updated heading');await expect(tip.getByRole('listitem')).toHaveCount(3);
 expect(errors).toEqual([]);
});

test('Rich Web Tooltip setters update visible content and accessible descriptions',async({page})=>{
 await page.goto('/#/components/tooltip');
 const result=await page.evaluate(async()=>{
  const {defineMaterialFluidTooltip}=await import(/* @vite-ignore */ String('/src/kit/tooltip-elements.ts'));defineMaterialFluidTooltip();
  const target=document.createElement('button'),host=document.createElement('mf-tooltip');target.textContent='Web rich';host.target=target;host.text='Body';host.setAttribute('variant','rich');host.setTitle('Heading').setItems(['First','Second']).setShortcut('Ctrl + K');document.body.append(target,host);await host.updateComplete;host.show(true);
  const first=host.getText(),description=host.getAttribute('aria-label'),items=host.element?.querySelectorAll('li').length;
  host.setTitle('<b>Updated</b>').setItems(['Replacement']).setShortcut('Alt + N');await host.updateComplete;
  const updated=host.getText(),literal=host.element?.querySelector('b')===null,updatedDescription=host.getAttribute('aria-label');host.setAttribute('items','invalid JSON');await host.updateComplete;const invalid=host.element?.querySelectorAll('li').length;
  host.destroy();host.remove();target.remove();return{first,description,items,updated,literal,updatedDescription,invalid};
 });
 expect(result.first).toContain('Heading\nBody\nFirst\nSecond\nCtrl + K');expect(result.description).toBe(result.first);expect(result.items).toBe(2);expect(result.updated).toContain('<b>Updated</b>\nBody\nReplacement\nAlt + N');expect(result.updatedDescription).toBe(result.updated);expect(result.literal).toBe(true);expect(result.invalid).toBe(0);
});

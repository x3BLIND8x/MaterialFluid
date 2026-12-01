import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Tooltip source API renders literal text, supports focus and dismisses without changing focus',async({page})=>{
 await page.goto('/#/components/tooltip');
 const target=page.locator('.demo-primary').getByRole('button',{name:'Notifications',exact:true});
 await target.focus();const tip=page.locator('.mf-tooltip-native:visible');
 await expect(tip.locator('.mf-tooltip-content')).toHaveCSS('font-size','12px');
 await expect(tip).toHaveText('Notifications');await expect(tip).toHaveAttribute('role','tooltip');
 await page.keyboard.press('Escape');await expect(tip).toHaveCount(0);await expect(target).toBeFocused();
 await page.locator('#tooltip-content').getByLabel('Text',{exact:true}).fill('<strong>Literal hint</strong>');
 await page.getByRole('button',{name:'Show tooltip',exact:true}).click();
 await expect(tip).toHaveText('<strong>Literal hint</strong>');await expect(tip.locator('strong')).toHaveCount(0);
 await page.getByRole('button',{name:'Hide',exact:true}).click();await expect(tip).toHaveCount(0);
});

for(const config of [{locale:'en',theme:'light',width:1440},{locale:'fa',theme:'dark',width:1440},{locale:'en',theme:'dark',width:390},{locale:'fa',theme:'light',width:390}])test(`Tooltip presentation ${config.locale} ${config.theme} ${config.width}`,async({page})=>{
 await page.setViewportSize({width:config.width,height:900});await page.addInitScript(config=>localStorage.setItem('materialfluid.preferences',JSON.stringify(config)),config);await page.goto('/#/components/tooltip');
 await page.locator('#example-presets button[data-value="rich"]').click();await page.getByRole('button',{name:config.locale==='fa'?'نمایش راهنما':'Show tooltip',exact:true}).click();
 const tip=page.locator('.mf-tooltip-native:visible');await expect(tip).toBeVisible();await expect(tip).toHaveCSS('opacity','1');
 const box=(await tip.boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(config.width);expect(box.y+box.height).toBeLessThanOrEqual(900);
 expect((await new AxeBuilder({page}).include('.mf-tooltip-native').analyze()).violations).toEqual([]);
 await page.screenshot({path:`reports/tooltip-2026-11-15/${config.locale}-${config.theme}-${config.width}.png`});
});

test('Tooltip Web adapter shares target binding, preserves descriptions and supports reconnect',async({page})=>{
 await page.goto('/#/components/tooltip');
 const result=await page.evaluate(async()=>{
  const {defineMaterialFluidTooltip}=await import(/* @vite-ignore */ String('/src/kit/tooltip-elements.ts'));defineMaterialFluidTooltip();
  const target=document.createElement('button');target.id='native-tooltip-target';target.setAttribute('aria-describedby','existing');target.textContent='Target';document.body.append(target);
  const host=document.createElement('mf-tooltip');host.setAttribute('for',target.id);host.setAttribute('show-delay','0');host.textContent='Native hint';document.body.append(host);await host.updateComplete;
  host.show(true);const visible=host.isVisible(),text=host.getText(),described=target.getAttribute('aria-describedby');
  host.remove();const cleaned=target.getAttribute('aria-describedby');document.body.append(host);await host.updateComplete;host.show(true);const reconnected=host.isVisible();host.destroy();host.remove();target.remove();
  return{visible,text,described,cleaned,reconnected};
 });
 expect(result.visible).toBe(true);expect(result.text).toBe('Native hint');expect(result.described).toMatch(/^existing mf-tooltip-description-/);expect(result.cleaned).toBe('existing');expect(result.reconnected).toBe(true);
});

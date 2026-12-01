import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Snackbar uses grouped configuration, shared actions, F8 and both Documentation recipes',async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));await page.addInitScript(()=>{const original=Element.prototype.animate;Element.prototype.animate=function(frames,options){const animation=original.call(this,frames,options);if(this.classList?.contains('mf-snackbar'))(window as Window&{snackbarFrames?:Keyframe[]}).snackbarFrames=(animation.effect as KeyframeEffect|null)?.getKeyframes()??[];return animation;};});await page.goto('/#/components/snackbar');
 for(const id of ['example-presets','snackbar-appearance','snackbar-content','snackbar-behavior'])await expect(page.locator(`#${id}`)).toBeVisible();
 await page.locator('#example-presets button[data-value="action"]').click();const show=page.getByRole('button',{name:'Show snackbar',exact:true});await show.click();
 const snackbar=page.locator('.mf-snackbar:visible');await expect(snackbar).toContainText('Message sent');await expect(snackbar.getByRole('button',{name:'Undo',exact:true})).toBeVisible();await expect.poll(()=>page.evaluate(()=>(window as Window&{snackbarFrames?:Keyframe[]}).snackbarFrames?.some(frame=>String(frame.transform).includes('24px'))??false)).toBe(true);
 await show.focus();await page.keyboard.press('F8');await expect(snackbar.getByRole('button',{name:'Undo',exact:true})).toBeFocused();await page.keyboard.press('Escape');await expect(snackbar).toHaveCount(0);await expect(show).toBeFocused();
 await expect(page.locator('#example-presets button[data-value="action"]')).toHaveAttribute('aria-pressed','true');
 await page.getByRole('tab',{name:'Documentation',exact:true}).click();await expect(page.locator('pre').first()).toContainText('Snackbar');expect(errors).toEqual([]);
});

for(const config of [{locale:'en',theme:'light',width:1440},{locale:'fa',theme:'dark',width:1440},{locale:'en',theme:'dark',width:390},{locale:'fa',theme:'light',width:390}])test(`Snackbar accessibility ${config.locale} ${config.theme} ${config.width}`,async({page})=>{
 await page.setViewportSize({width:config.width,height:900});await page.addInitScript(config=>localStorage.setItem('materialfluid.preferences',JSON.stringify(config)),config);await page.goto('/#/components/snackbar');
 await page.locator('#example-presets button[data-value="dismissible"]').click();await page.locator('#snackbar-behavior button[data-value="indefinite"]').click();await page.getByRole('button',{name:config.locale==='fa'?'نمایش پیام':'Show snackbar',exact:true}).click();
 const bar=page.locator('.mf-snackbar:visible');await expect(bar).toBeVisible();await expect.poll(async()=>{const rect=(await bar.boundingBox())!;return rect.y+rect.height;}).toBeLessThanOrEqual(900);const box=(await bar.boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(config.width);expect(box.y+box.height).toBeLessThanOrEqual(900);
 expect((await new AxeBuilder({page}).include('.mf-snackbar').analyze()).violations).toEqual([]);
 await page.screenshot({path:`reports/snackbar-2026-11-15/${config.locale}-${config.theme}-${config.width}.png`});
 await bar.getByRole('button').click();await expect(bar).toHaveCount(0);
});

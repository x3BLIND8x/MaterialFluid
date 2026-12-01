import AxeBuilder from '@axe-core/playwright';
import {test,expect} from '@playwright/test';
test('Badge exposes grouped configuration and current framework recipes',async({page})=>{
 test.setTimeout(90000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));await page.goto('/#/components/badge');
 await expect(page.locator('#badge-appearance')).toBeVisible();await expect(page.locator('#badge-content')).toBeVisible();await expect(page.locator('#badge-behavior')).toBeVisible();
 await expect(page.locator('#example-presets button[data-value="attached"]')).toHaveAttribute('aria-pressed','true');await expect(page.locator('.live-stage .mf-badge-wrapper')).toBeVisible();
 await page.locator('#example-presets').getByRole('button',{name:'attached',exact:true}).click();await expect(page.locator('.live-stage .mf-badge-wrapper')).toBeVisible();
 await page.locator('#example-presets').getByRole('button',{name:'count',exact:true}).click();await expect(page.locator('.live-stage .mf-badge-wrapper')).toHaveCount(0);expect(errors).toEqual([]);
});

for(const config of [{locale:'en',theme:'light',width:1440},{locale:'fa',theme:'dark',width:1440},{locale:'en',theme:'dark',width:390},{locale:'fa',theme:'light',width:390}])test(`Badge accessibility ${config.locale} ${config.theme} ${config.width}`,async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width:config.width,height:900});await page.addInitScript(config=>localStorage.setItem('materialfluid.preferences',JSON.stringify(config)),config);await page.goto('/#/components/badge');
 await page.locator('#example-presets button[data-value="attached"]').click();const stage=page.locator('#examples .demo-primary');await expect(stage.locator('.mf-badge-wrapper')).toBeVisible();
 const badge=stage.locator('.mf-badge-source'),target=stage.locator('button'),box=(await badge.boundingBox())!,anchor=(await target.boundingBox())!;
 expect(Math.abs(box.y-(anchor.y+4))).toBeLessThan(1);expect(Math.abs(config.locale==='fa'?box.x-(anchor.x+4):box.x+box.width-(anchor.x+anchor.width-4))).toBeLessThan(1);
 expect((await new AxeBuilder({page}).include('#examples .demo-primary').analyze()).violations).toEqual([]);
 await page.locator('.live-stage').screenshot({path:`reports/badge-2026-11-15/${config.locale}-${config.theme}-${config.width}.png`});
});

test('all Badge Web recipes execute the selected configuration',async({page})=>{
 test.setTimeout(120000);await page.goto('/#/components/badge');
 const results=await page.evaluate(async()=>{const {badgePresets,applyBadgePreset,badgeExampleCode}=await import(/* @vite-ignore */ String('/src/showcase/badge-playground-model.ts'));const results=[];for(const preset of badgePresets){const wrapper=document.createElement('div');wrapper.innerHTML=badgeExampleCode(applyBadgePreset(preset),'web');document.body.append(wrapper);for(const script of wrapper.querySelectorAll('script')){const source=script.textContent!.replace('import "materialfluid/styles.css";','').replaceAll('"materialfluid/elements"',JSON.stringify(location.origin+'/src/kit/elements.tsx'));const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));try{await import(/* @vite-ignore */ url);}finally{URL.revokeObjectURL(url);}}const host=wrapper.querySelector('mf-badge')!;await host.updateComplete;results.push({preset,text:host.element?.textContent,variant:host.element?.dataset.badgeVariant,attached:!!host.element?.wrapper});host.element?.detach();host.destroy();wrapper.remove();}return results;});
 for(const result of results){expect(result.text,result.preset).toBe(result.preset==='dot'?'':result.preset==='maximum'?'99+':result.preset==='label'?'New':'3');expect(result.attached,result.preset).toBe(result.preset==='attached');expect(result.variant,result.preset).toBe(result.preset==='dot'?'small':'large');}
});

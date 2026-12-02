import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Tabs configuration follows live selection in both recipes and retains its preset',async({page})=>{
  await page.goto('/#/components/tabs');for(const name of ['Example Presets','Appearance','Content','Behavior'])await expect(page.getByRole('heading',{name,exact:true})).toHaveCount(1);
  await page.locator('#example-presets button[data-value="badges"]').click();await page.locator('.tabs-preview').getByRole('tab',{name:'Saved, 8',exact:true}).click();
  await expect(page.locator('#example-presets button[data-value="badges"]')).toHaveAttribute('aria-pressed','true');await page.getByRole('tab',{name:'Documentation',exact:true}).click();
  await expect(page.locator('.usage-code')).toContainText('useState<string | null>("saved")');await page.getByRole('button',{name:'Web Components',exact:true}).click();await expect(page.locator('.usage-code')).toContainText('value="saved"');await expect(page.locator('.props-table')).toContainText('getIndicator');
});

test('vertical Tabs stack equal-width rows and use vertical manual keyboard navigation',async({page})=>{
  await page.goto('/#/components/tabs');await page.locator('#example-presets button[data-value="vertical"]').click();const tabs=page.locator('.tabs-preview').getByRole('tab');await expect(tabs).toHaveCount(3);const boxes=await tabs.evaluateAll(nodes=>nodes.map(node=>{const box=node.getBoundingClientRect();return {x:box.x,y:box.y,width:box.width,height:box.height};}));expect(boxes[1].y).toBeGreaterThanOrEqual(boxes[0].y+boxes[0].height);expect(Math.abs(boxes[0].width-boxes[2].width)).toBeLessThan(1);await tabs.first().focus();await page.keyboard.press('ArrowDown');await expect(tabs.nth(1)).toBeFocused();await expect(tabs.first()).toHaveAttribute('aria-selected','true');await page.keyboard.press('Enter');await expect(tabs.nth(1)).toHaveAttribute('aria-selected','true');
});

test('all Tabs Web recipes render shared tabs and scoped external panels',async({page})=>{
  test.setTimeout(60000);await page.goto('/#/components/tabs');const results=await page.evaluate(async()=>{
    const {tabsPresets,applyTabsPreset,tabsExampleCode}=await import(/* @vite-ignore */ String('/tests/fixtures/legacy-recipes/tabs-playground-model.ts'));const results=[];
    for(const preset of tabsPresets){const config=applyTabsPreset(preset),wrapper=document.createElement('div');wrapper.innerHTML=tabsExampleCode(config,'web');document.body.prepend(wrapper);
      for(const script of wrapper.querySelectorAll('script')){const source=script.textContent!.replace('import "materialfluid/styles.css";','').replaceAll('"materialfluid/elements"',JSON.stringify(location.origin+'/src/kit/elements.tsx')).replaceAll('"materialfluid/icons"',JSON.stringify(location.origin+'/src/kit/material-icons.ts')).replaceAll('"materialfluid"',JSON.stringify(location.origin+'/src/kit/index.ts'));const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));try{await import(/* @vite-ignore */ url);}finally{URL.revokeObjectURL(url);}}
      const host=wrapper.querySelector('mf-tabs')!;await host.updateComplete;await new Promise(resolve=>requestAnimationFrame(resolve));results.push({preset,value:host.value,count:host.getTabs().length,visiblePanels:wrapper.querySelectorAll('[role=tabpanel]:not([hidden])').length,linked:host.getTabs().every(tab=>!!document.getElementById(tab.element.getAttribute('aria-controls')??''))});wrapper.remove();await Promise.resolve();
    }return results;
  });for(const result of results){expect(result.value,result.preset).toBe(result.preset==='unselected'?null:'all');expect(result.count,result.preset).toBe(result.preset==='scrollable'?8:3);expect(result.visiblePanels,result.preset).toBe(result.preset==='unselected'?0:1);expect(result.linked,result.preset).toBe(true);}
});

for(const config of [{locale:'en',theme:'light',width:1440},{locale:'fa',theme:'dark',width:1440},{locale:'en',theme:'dark',width:390},{locale:'fa',theme:'light',width:390}])test(`Tabs preview ${config.locale} ${config.theme} ${config.width}`,async({page})=>{
  await page.setViewportSize({width:config.width,height:950});await page.addInitScript(config=>localStorage.setItem('materialfluid.preferences',JSON.stringify({...config,motion:'expressive'})),config);await page.goto('/#/components/tabs');const preview=page.locator('.tabs-preview');await expect(preview.getByRole('tab')).toHaveCount(3);
  await page.locator('#example-presets button[data-value="badges"]').click();await page.waitForTimeout(600);expect((await new AxeBuilder({page}).include('.tabs-preview').analyze()).violations).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);await preview.screenshot({path:`reports/tabs-2026-11-11/${config.locale}-${config.theme}-${config.width}.png`});
  await page.emulateMedia({reducedMotion:'reduce'});await preview.getByRole('tab').nth(1).click();await expect(preview.getByRole('tab').nth(1)).toHaveAttribute('aria-selected','true');
});

import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('Bar configuration updates its preview and React example', async ({page}) => {
  await page.goto('/#/components/navigation-bar');
  await expect(page.getByRole('heading', {name:'Navigation Bar', level:1})).toBeVisible();
  const preview = page.locator('.stage nav');
  await expect(preview).toBeVisible();
  await page.getByRole('combobox', {name:'variant', exact:true}).click();
  await page.getByRole('option', {name:'tonal', exact:true}).click();
  await expect(preview).toHaveClass(/mf-variant--tonal/);
  await page.getByRole('tab', {name:'Documentation', exact:true}).click();
  await expect(page.locator('.mf-code-block')).toContainText('"variant":"tonal"');
});
test('all Bar Web recipes execute against the exported adapter',async({page})=>{
  test.setTimeout(60000);await page.goto('/#/components/navigation-bar');
  const results=await page.evaluate(async()=>{
    const {barPresets,applyBarPreset,barExampleCode}=await import(/* @vite-ignore */ String('/tests/fixtures/legacy-recipes/navigation-bar-playground-model.ts'));
    const results=[];
    for(const preset of barPresets){
      const config=applyBarPreset(preset),wrapper=document.createElement('div');wrapper.innerHTML=barExampleCode(config,'web');document.body.append(wrapper);
      for(const script of wrapper.querySelectorAll('script')){
        const source=script.textContent!.replace('import "materialfluid/styles.css";','').replaceAll('"materialfluid/elements"',JSON.stringify(location.origin+'/src/kit/elements.tsx')).replaceAll('"materialfluid/icons"',JSON.stringify(location.origin+'/src/kit/material-icons.ts')).replaceAll('"materialfluid"',JSON.stringify(location.origin+'/src/kit/index.ts'));
        const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));try{await import(/* @vite-ignore */ url);}finally{URL.revokeObjectURL(url);}
      }
      const host=wrapper.querySelector('mf-navigation-bar')!;await host.updateComplete;
      results.push({preset,value:host.value,count:host.getItems().length,layout:host.itemLayout,scroll:host.hideOnScroll});wrapper.remove();await Promise.resolve();
    }return results;
  });
  for(const result of results){expect(result.value,result.preset).toBe('inbox');expect(result.count,result.preset).toBe(3);expect(result.layout).toBe(result.preset==='horizontal'?'horizontal':'auto');expect(result.scroll).toBe(result.preset==='scroll');}
});
for(const config of [{locale:'en',theme:'light',width:1440},{locale:'fa',theme:'dark',width:1440},{locale:'en',theme:'dark',width:390},{locale:'fa',theme:'light',width:390}])test(`Bar preview ${config.locale} ${config.theme} ${config.width}`,async({page})=>{
  await page.setViewportSize({width:config.width,height:950});
  await page.addInitScript(config=>localStorage.setItem('materialfluid.preferences',JSON.stringify({...config,motion:'expressive'})),config);
  await page.goto('/#/components/navigation-bar');
  const preview=page.locator('.demo-primary');await expect(preview.locator('nav')).toBeVisible();
  await page.locator('#example-presets button[data-value="badges"]').click();
  await page.waitForTimeout(600);
  expect((await new AxeBuilder({page}).include('.demo-primary').analyze()).violations).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await preview.screenshot({path:`reports/navigation-bar-2026-11-11/${config.locale}-${config.theme}-${config.width}.png`});
  await page.emulateMedia({reducedMotion:'reduce'});
  expect(await preview.locator('nav').evaluate(node=>getComputedStyle(node).transitionDuration)).toBe('0s');
});

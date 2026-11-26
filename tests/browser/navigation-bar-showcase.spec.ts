import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('Bar configuration drives React and Web recipes without resetting its preset',async({page})=>{
  await page.goto('/#/components/navigation-bar');
  for(const name of ['Example Presets','Appearance','Content','Behavior'])await expect(page.getByRole('heading',{name,exact:true})).toHaveCount(1);
  await page.locator('#example-presets button[data-value="badges"]').click();
  await page.locator('.demo-primary [data-id="saved"]').click();
  await expect(page.locator('#example-presets button[data-value="badges"]')).toHaveAttribute('aria-pressed','true');
  await page.getByRole('tab',{name:'Documentation',exact:true}).click();
  await expect(page.locator('.usage-code')).toContainText('useState("saved")');
  await page.getByRole('button',{name:'Web Components',exact:true}).click();
  await expect(page.locator('.usage-code')).toContainText('value="saved"');
});
test('all Bar Web recipes execute against the exported adapter',async({page})=>{
  test.setTimeout(60000);await page.goto('/#/components/navigation-bar');
  const results=await page.evaluate(async()=>{
    const {barPresets,applyBarPreset,barExampleCode}=await import(/* @vite-ignore */ String('/src/showcase/navigation-bar-playground-model.ts'));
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

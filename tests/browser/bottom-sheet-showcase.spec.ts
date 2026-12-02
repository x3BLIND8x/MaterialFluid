import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Bottom Sheet showcase opens and documents its current example', async ({page}) => {
  await page.goto('/#/components/bottom-sheet');
  const trigger = page.locator('.stage').getByRole('button', {name:'Open example'});
  await trigger.click();
  const sheet = page.getByRole('dialog', {name:'Choose an action'});
  await expect(sheet).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.getByRole('tab', {name:'Documentation', exact:true}).click();
  await expect(page.locator('.mf-code-block')).toContainText('BottomSheet');
});

test('Bottom Sheet presets open their matching standard and modal surfaces', async ({page}) => {
  await page.goto('/#/components/bottom-sheet');
  for (const variant of ['standard', 'modal']) {
    await page.getByRole('button', {name:variant, exact:true}).click();
    await page.locator('.stage').getByRole('button', {name:'Open example'}).click();
    const sheet = page.getByRole(variant === 'standard' ? 'region' : 'dialog', {name:'Choose an action'});
    await expect(sheet).toBeVisible();
    if (variant === 'standard') {
      await sheet.getByRole('button', {name:'Expand sheet'}).focus();
      await page.keyboard.press('ArrowDown');
    } else await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
  }
});
for (const config of [{locale:'en',theme:'light',width:1440},{locale:'fa',theme:'dark',width:1440},{locale:'en',theme:'dark',width:390},{locale:'fa',theme:'light',width:390}]) {
  test(`Bottom Sheet accessibility ${config.locale} ${config.theme} ${config.width}`, async ({page}) => {
    await page.setViewportSize({width:config.width,height:900});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.addInitScript(value => localStorage.setItem('materialfluid.showcase.display', JSON.stringify(value)), config);
    await page.goto('/#/components/bottom-sheet');
    await page.locator('.stage button').click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    const box = (await sheet.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(config.width + 1);
    expect(box.y).toBeGreaterThanOrEqual(-1);
    expect(box.y + box.height).toBeLessThanOrEqual(901);
    expect((await new AxeBuilder({page}).include('[role="dialog"]').analyze()).violations).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
  });
}
test('all Bottom Sheet Web recipes execute their shared controls and selected configuration',async({page})=>{test.setTimeout(120000);await page.goto('/#/components/bottom-sheet');const result=await page.evaluate(async()=>{const {bottomSheetPresets,applyBottomSheetPreset,bottomSheetExampleCode}=await import(/* @vite-ignore */ String('/tests/fixtures/legacy-recipes/bottom-sheet-playground-model.ts'));const results=[];for(const preset of bottomSheetPresets){const wrapper=document.createElement('div');wrapper.innerHTML=bottomSheetExampleCode(applyBottomSheetPreset(preset),'web');document.body.append(wrapper);for(const script of wrapper.querySelectorAll('script')){const source=script.textContent!.replace('import "materialfluid/styles.css";','').replaceAll('"materialfluid/elements"',JSON.stringify(location.origin+'/src/kit/elements.tsx'));const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));try{await import(/* @vite-ignore */ url);}finally{URL.revokeObjectURL(url);}}const host=wrapper.querySelector('mf-bottom-sheet')!,trigger=wrapper.querySelector('mf-button')!;await host.updateComplete;await trigger.updateComplete;if(!host.open)trigger.querySelector('button')!.click();await new Promise(resolve=>setTimeout(resolve,600));const panel=host.element!;results.push({preset,state:panel.getState(),role:panel.getAttribute('role'),handles:panel.querySelectorAll('.mf-bottom-sheet-handle').length});const done=panel.querySelector('mf-button')!;await done.updateComplete;done.querySelector('button')!.click();await new Promise(resolve=>setTimeout(resolve,600));if(host.open)throw Error('Recipe failed to close '+preset);host.destroy();wrapper.remove();}return results;});for(const item of result){expect(item.state,item.preset).toBe(item.preset==='expanded'?'expanded':'partial');expect(item.role,item.preset).toBe(item.preset==='standard'?'region':'dialog');expect(item.handles,item.preset).toBe(item.preset==='persistent'?0:1);}});

test('controlled Bottom Sheet returns focus to the external opener', async ({page}) => {
  await page.goto('/#/components/bottom-sheet');
  await page.evaluate(async () => {
    const {default: React} = await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
    const {default: {createRoot}} = await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
    const {BottomSheet, MaterialFluidProvider} = await import(/* @vite-ignore */ String('/src/kit/index.ts'));
    const stage = document.createElement('div');
    stage.id = 'controlled-fixture';
    document.body.prepend(stage);
    function Example() {
      const [open, setOpen] = React.useState(false);
      return React.createElement(MaterialFluidProvider, null,
        React.createElement('button', {onClick:() => setOpen(true)}, 'Open controlled sheet'),
        React.createElement(BottomSheet, {title:'Controlled sheet', open, onOpenChange:setOpen}, 'Content'));
    }
    createRoot(stage).render(React.createElement(Example));
  });
  const trigger = page.getByRole('button', {name:'Open controlled sheet'});
  await trigger.click();
  const sheet = page.getByRole('dialog', {name:'Controlled sheet'});
  await expect(sheet).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();
});

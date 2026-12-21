import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

test('Badge showcase configures the example and produces a React recipe', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/#/components/badge');
  const badge = page.locator('.stage .mf-badge');
  await expect(badge).toBeVisible();
  await page.getByRole('combobox', { name: 'variant', exact: true }).click();
  await page.getByRole('option', { name: 'small', exact: true }).click();
  await expect(badge).toHaveAttribute('data-badge-variant', 'small');
  await page.getByRole('tab', { name: 'Documentation', exact: true }).click();
  await expect(page.locator('.mf-code-block')).toContainText('variant="small"');
  expect(errors).toEqual([]);
});

for (const config of [{locale:'en',theme:'light',width:1440},{locale:'fa',theme:'dark',width:1440},{locale:'en',theme:'dark',width:390},{locale:'fa',theme:'light',width:390}]) {
  test(`Badge attachment accessibility ${config.locale} ${config.theme} ${config.width}`, async ({ page }) => {
    await page.setViewportSize({ width: config.width, height: 900 });
    await page.goto('/#/components/badge');
    await page.evaluate(async ({ locale, theme }) => {
      const {default: React} = await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
      const {default: {createRoot}} = await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
      const {Badge, MaterialFluidProvider} = await import(/* @vite-ignore */ String('/src/kit/index.ts'));
      const stage = document.querySelector('.stage')!;
      stage.replaceChildren();
      const ref = React.createRef();
      function Example() {
        React.useLayoutEffect(() => { ref.current.attachTo(document.querySelector('#badge-target')); }, []);
        return React.createElement(MaterialFluidProvider, {locale, theme}, React.createElement('button', {id:'badge-target'}, 'Inbox'), React.createElement(Badge, {ref, label:3}));
      }
      createRoot(stage).render(React.createElement(Example));
    }, config);
    const stage = page.locator('.stage');
    const badge = stage.locator('.mf-badge-source');
    const target = stage.locator('#badge-target');
    await expect(badge).toBeVisible();
    await expect(badge).toHaveAttribute('data-positioned', 'true');
    await expect(stage.locator('.mf-badge-wrapper #badge-target')).toBeVisible();
    const box = (await badge.boundingBox())!, anchor = (await target.boundingBox())!;
    expect(Math.abs(box.y - (anchor.y + 4))).toBeLessThan(1);
    expect(Math.abs(config.locale === 'fa' ? box.x - (anchor.x + 4) : box.x + box.width - (anchor.x + anchor.width - 4))).toBeLessThan(1);
    expect((await new AxeBuilder({page}).include('.stage').analyze()).violations).toEqual([]);
  });
}
test('all Badge Web recipes execute the selected configuration',async({page})=>{
 test.setTimeout(120000);await page.goto('/#/components/badge');
 const results=await page.evaluate(async()=>{const {badgePresets,applyBadgePreset,badgeExampleCode}=await import(/* @vite-ignore */ String('/tests/fixtures/legacy-recipes/badge-playground-model.ts'));const results=[];for(const preset of badgePresets){const wrapper=document.createElement('div');wrapper.innerHTML=badgeExampleCode(applyBadgePreset(preset),'web');document.body.append(wrapper);for(const script of wrapper.querySelectorAll('script')){const source=script.textContent!.replace('import "materialfluid/styles.css";','').replaceAll('"materialfluid/elements"',JSON.stringify(location.origin+'/src/kit/elements.tsx'));const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));try{await import(/* @vite-ignore */ url);}finally{URL.revokeObjectURL(url);}}const host=wrapper.querySelector('mf-badge')!;await host.updateComplete;results.push({preset,text:host.element?.textContent,variant:host.element?.dataset.badgeVariant,attached:!!host.element?.wrapper});host.element?.detach();host.destroy();wrapper.remove();}return results;});
 for(const result of results){expect(result.text,result.preset).toBe(result.preset==='dot'?'':result.preset==='maximum'?'99+':result.preset==='label'?'New':'3');expect(result.attached,result.preset).toBe(result.preset==='attached');expect(result.variant,result.preset).toBe(result.preset==='dot'?'small':'large');}
});

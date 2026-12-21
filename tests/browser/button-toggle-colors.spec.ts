import {test, expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const config of [{locale:'en',theme:'light',width:1440},{locale:'fa',theme:'dark',width:1440},{locale:'en',theme:'dark',width:390},{locale:'fa',theme:'light',width:390}]) test(`Button toggle treatments ${config.locale} ${config.theme} ${config.width}`, async ({page}) => {
  await page.setViewportSize({width:config.width,height:1000});
  await page.addInitScript(prefs => localStorage.setItem('materialfluid.showcase.display', JSON.stringify(prefs)), config);
  await page.goto('/#/components/button');
  const preview=page.locator('.stage button.mf-button');
  const choose=async (label:string,value:string) => {
    await page.getByRole('combobox',{name:label,exact:true}).click();
    await page.getByRole('option',{name:value,exact:true}).click();
  };
  await choose('toggle','true');
  for (const variant of ['tonal','outlined','ghost']) {
    await choose('variant',variant);
    await expect(preview).toHaveAttribute('aria-pressed','false');
    await page.mouse.move(0,0);
    await page.waitForTimeout(350);
    const off=await preview.evaluate(node => ({background:getComputedStyle(node).backgroundColor,foreground:getComputedStyle(node).color}));
    await preview.click();
    await expect(preview).toHaveAttribute('aria-pressed','true');
    const primary=await preview.evaluate(node => {
      const probe=document.createElement('span');probe.style.cssText='background:var(--mf-primary-fill);color:var(--mf-on-primary-fill)';node.closest('.mf-root')!.append(probe);
      const css=getComputedStyle(probe), result={background:css.backgroundColor,foreground:css.color};probe.remove();return result;
    });
    await expect(preview).toHaveCSS('background-color',primary.background);
    await expect(preview).toHaveCSS('color',primary.foreground);
    await preview.click();
    await expect(preview).toHaveAttribute('aria-pressed','false');
    await page.mouse.move(0,0);
    await expect(preview).toHaveCSS('background-color',off.background);
    await expect(preview).toHaveCSS('color',off.foreground);
  }
  expect((await new AxeBuilder({page}).include('.content').withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
});

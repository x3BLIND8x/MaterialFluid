import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('Drawer has grouped configuration and selected controls drive both recipes',async({page})=>{
  await page.goto('/#/components/navigation-drawer');
  for(const name of ['Example Presets','Appearance','Content','Behavior'])await expect(page.getByRole('heading',{name,exact:true})).toHaveCount(1);
  await expect(page.locator('.props-table')).not.toBeVisible();
  await page.locator('#example-presets button[data-value="badges"]').click();
  await page.locator('.navigation-drawer-preview [data-id="saved"]').click();
  await expect(page.locator('#example-presets button[data-value="badges"]')).toHaveAttribute('aria-pressed','true');
  await page.getByRole('tab',{name:'Documentation',exact:true}).click();
  await expect(page.locator('.usage-code')).toContainText('useState("saved")');await expect(page.locator('.props-table')).toContainText('NavigationDrawerHandle');
  await page.getByRole('button',{name:'Web Components',exact:true}).click();await expect(page.locator('.usage-code')).toContainText('value="saved"');
});
for(const config of [{locale:'en',theme:'light',width:1440,preset:'sections'},{locale:'fa',theme:'dark',width:1440,preset:'end'},{locale:'en',theme:'dark',width:390,preset:'modal'},{locale:'fa',theme:'light',width:390,preset:'dense'}])test(`Drawer preview ${config.locale} ${config.theme} ${config.width}`,async({page})=>{
  await page.setViewportSize({width:config.width,height:950});await page.addInitScript(config=>localStorage.setItem('materialfluid.preferences',JSON.stringify({...config,motion:'expressive'})),config);
  await page.goto('/#/components/navigation-drawer');await page.locator(`#example-presets button[data-value="${config.preset}"]`).click();
  const preview=page.locator('.navigation-drawer-preview');if(config.preset==='modal')await preview.locator('.demo-actions button').first().click();
  await expect(preview.locator(config.preset==='modal'?'.mf-navigation-drawer-modal':'.mf-navigation-drawer')).toBeVisible();await page.waitForTimeout(700);
  expect((await new AxeBuilder({page}).include('.navigation-drawer-preview').analyze()).violations).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.screenshot({path:`reports/drawer-2026-11-11/${config.locale}-${config.theme}-${config.width}.png`});
  await page.emulateMedia({reducedMotion:'reduce'});expect(await preview.locator('.mf-navigation-drawer').evaluate(node=>getComputedStyle(node).transitionDuration)).toBe('0s');
  if(config.preset==='modal')await page.keyboard.press('Escape');
});

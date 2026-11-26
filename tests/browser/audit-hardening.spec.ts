import {test,expect} from '@playwright/test';
for(const config of [{locale:'en',theme:'light',width:1440},{locale:'fa',theme:'dark',width:1440},{locale:'en',theme:'dark',width:390},{locale:'fa',theme:'light',width:390}])test(`kit isolation and tooltip persistence ${config.locale} ${config.theme} ${config.width}`,async({page})=>{
 await page.setViewportSize({width:config.width,height:900});await page.addInitScript(c=>localStorage.setItem('materialfluid.preferences',JSON.stringify(c)),config);
 await page.goto('/#/components/tooltip');
 await page.evaluate(()=>{const button=document.createElement('button');button.id='external-disabled';button.setAttribute('aria-disabled','true');button.textContent='External';document.body.append(button);});
 await expect(page.locator('#external-disabled')).toHaveCSS('opacity','1');
 const target=page.locator('.demo-primary button').first();
 await target.focus();await expect(page.locator('.mf-tooltip-native:visible')).toBeVisible();
 await target.dispatchEvent('mouseenter');await target.dispatchEvent('mouseleave');await page.waitForTimeout(200);
 await expect(target).toBeFocused();await expect(page.locator('.mf-tooltip-native:visible')).toBeVisible();
 await page.keyboard.press('Escape');await expect(page.locator('.mf-tooltip-native:visible')).toHaveCount(0);
});

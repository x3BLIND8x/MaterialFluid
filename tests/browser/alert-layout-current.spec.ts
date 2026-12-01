import {test,expect} from '@playwright/test';
for(const width of [390,1280])test(`Alert keeps actions and close control inside the surface at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/#/components/alert');
 await page.locator('#example-presets button[data-value="actions"]').click();
 const alert=page.locator('.mf-alert-source:visible');
 await expect(alert.locator('.mf-alert-actions button')).toHaveCount(1);
 await expect(alert.getByRole('button',{name:'Dismiss alert'})).toHaveCount(1);
 await expect(alert.locator('.mf-alert-actions')).toContainText('Try again');
 for(const noIcon of [false,true]){
  if(noIcon)await page.getByRole('switch',{name:'Leading icon'}).uncheck();
  const boxes=await alert.evaluate(el=>{const rect=(selector:string)=>el.querySelector(selector)?.getBoundingClientRect().toJSON();return {root:el.getBoundingClientRect().toJSON(),message:rect('.mf-alert-message'),actions:rect('.mf-alert-actions'),dismiss:rect('.mf-alert-dismiss')};});
  expect(boxes.actions).toBeTruthy();
  expect(boxes.actions.top).toBeLessThan(boxes.message.bottom);
  expect(boxes.actions.bottom).toBeGreaterThan(boxes.message.top);
  expect(boxes.actions.right).toBeLessThanOrEqual(boxes.root.right+1);
  expect(boxes.actions.left).toBeGreaterThanOrEqual(boxes.root.left-1);
  if(boxes.dismiss)expect(boxes.dismiss.left).toBeGreaterThanOrEqual(boxes.actions.right-1);
 }
});

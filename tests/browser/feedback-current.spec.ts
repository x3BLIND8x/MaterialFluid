import {test,expect} from '@playwright/test';

test('rich tooltip action works with keyboard and retains focus',async({page})=>{
 await page.goto('/#/components/tooltip');
 await page.locator('#example-presets button[data-value="action"]').click();
 const trigger=page.locator('.demo-primary').getByRole('button',{name:'Notifications',exact:true});
 await trigger.focus();
 const tip=page.getByRole('dialog',{name:'Stay up to date'});
 await expect(tip).toBeVisible();
 await page.keyboard.press('Tab');
 await expect(tip.getByRole('button',{name:'Manage notifications'})).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(page.getByRole('status')).toHaveText('Action completed');
 await expect(tip).toBeHidden();
});

test('toast stack position and overflow stays below notifications',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/#/components/toast');
 await page.getByLabel('Duration (ms; 0 = indefinite)',{exact:true}).fill('0');
 for(let i=0;i<4;i++)await page.getByRole('button',{name:'Show toast',exact:true}).click();
 const stack=page.locator('.mf-toast-viewport'),overflow=page.locator('.mf-toast-overflow');
 await expect(stack).toHaveAttribute('data-position','bottom-right');await expect(overflow).toContainText('+1');
 const bounds=await stack.evaluate(el=>({stack:el.getBoundingClientRect().toJSON(),toast:el.querySelector('.mf-toast')!.getBoundingClientRect().toJSON(),overflow:el.querySelector('.mf-toast-overflow')!.getBoundingClientRect().toJSON()}));
 expect(bounds.overflow.top).toBeGreaterThan(bounds.toast.bottom);expect(bounds.stack.right).toBeGreaterThan(1100);
 await page.locator('#toast-appearance button[data-value="top-left"]').click();await expect(stack).toHaveAttribute('data-position','top-left');
 await overflow.getByRole('button').click();const center=page.getByRole('dialog',{name:'Notification center'});await expect(center).toBeVisible();const centerBounds=(await center.boundingBox())!;expect(centerBounds.x).toBeGreaterThan((await page.evaluate(()=>innerWidth))/2);
 await expect(center.getByRole('button',{name:/mark.*read/i})).toHaveCount(0);await center.getByText('Project saved').first().click();await expect(center).toBeVisible();
 await center.getByRole('button',{name:'Clear all'}).click();await expect(center).toBeVisible();
});

test('Web rich tooltip emits its application action',async({page})=>{
 await page.goto('/#/components/tooltip');
 await page.evaluate(async()=>{const {defineMaterialFluidTooltip}=await import(/* @vite-ignore */ String('/src/kit/tooltip-elements.ts'));defineMaterialFluidTooltip();const button=document.createElement('button');button.id='custom-tooltip-target';button.textContent='Help';const tip=document.createElement('mf-tooltip');tip.setAttribute('for',button.id);tip.setAttribute('text','More details');tip.setAttribute('title','Help');tip.setAttribute('variant','rich');tip.setAttribute('action-label','Continue');tip.addEventListener('action',()=>document.body.dataset.actionDone='yes');document.body.append(button,tip);await tip.updateComplete;tip.show(true);});
 const tip=page.getByRole('dialog',{name:'Help'});await tip.getByRole('button',{name:'Continue'}).click();await expect(page.locator('body')).toHaveAttribute('data-action-done','yes');
});

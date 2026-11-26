import {test,expect} from '@playwright/test';
for(const [preset,role] of [['checkboxes','checkbox'],['radios','radio'],['switches','switch']] as const)test(`List row press animates its ${role} before release`,async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('materialfluid.preferences',JSON.stringify({locale:'en',theme:'light',motion:'expressive'})));
 await page.goto('/#/components/list');await page.locator(`#example-presets button[data-value="${preset}"]`).click();
 const row=page.locator('.list-preview [data-list-id="0"]'),control=row.getByRole(role),art=role==='switch'?control.locator('.mf-switch-thumb'):control;
 await expect(control).toHaveAttribute('aria-checked','false');const rest=await art.evaluate(node=>getComputedStyle(node).transform);
 const box=await row.boundingBox();await page.mouse.move(box!.x+box!.width/2,box!.y+box!.height/2);await page.mouse.down();
 await expect.poll(()=>art.evaluate(node=>getComputedStyle(node).transform)).not.toBe(rest);await expect(control).toHaveAttribute('aria-checked','false');
 await page.mouse.up();await expect(control).toHaveAttribute('aria-checked','true');
 await expect.poll(()=>art.evaluate(node=>getComputedStyle(node).transform)).toBe(role==='switch'?'matrix(1, 0, 0, 1, 20, 0)':'matrix(1, 0, 0, 1, 0, 0)');
});

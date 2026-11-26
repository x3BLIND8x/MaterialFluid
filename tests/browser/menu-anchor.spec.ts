import {test,expect} from '@playwright/test';

test('grouped preset separates semantic groups and preserves keyboard navigation',async({page})=>{
  await page.goto('/#/components/menu');
  await page.locator('#example-presets button[data-value="groups"]').click();
  await page.locator('.menu-preview .mf-menu-opener button').click();
  const menu=page.getByRole('menu'),groups=menu.getByRole('group');
  await expect(groups).toHaveCount(2);
  await expect(groups.first().getByRole('menuitem')).toHaveCount(2);
  await expect(groups.last().getByRole('menuitem')).toHaveCount(1);
  await expect(groups.last()).toHaveCSS('border-top-width','1px');
  const previous=await groups.first().getByRole('menuitem').last().boundingBox();
  const next=await groups.last().getByRole('menuitem').boundingBox();
  expect(next!.y-(previous!.y+previous!.height)).toBeLessThanOrEqual(6);
  await groups.first().getByRole('menuitem').last().focus();
  await page.keyboard.press('ArrowDown');
  await expect(groups.last().getByRole('menuitem')).toBeFocused();
});

test('showcase menu stays anchored throughout Button press release',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('materialfluid.preferences',JSON.stringify({motion:'expressive',locale:'en'})));
  await page.goto('/#/components/menu');
  const button=page.locator('.menu-preview .mf-menu-opener button');
  await expect(button).toBeVisible();await button.hover();
  await page.mouse.down();await page.waitForTimeout(100);
  const recording=page.evaluate(()=>new Promise<{mx:number;my:number;wx:number;wy:number;scale:number}[]>(resolve=>{
    const samples:{mx:number;my:number;wx:number;wy:number;scale:number}[]=[],start=performance.now();
    const frame=()=>{
      const button=document.querySelector<HTMLElement>('.menu-preview .mf-menu-opener button')!;
      const menu=document.querySelector<HTMLElement>('[role="menu"]');
      const wrapper=menu?.closest<HTMLElement>('[data-radix-popper-content-wrapper]');
      if(menu&&wrapper&&!wrapper.style.transform.includes('-200%')){
        const b=button.getBoundingClientRect(),m=menu.getBoundingClientRect(),w=wrapper.getBoundingClientRect();
        samples.push({mx:m.x,my:m.y,wx:w.x,wy:w.y,scale:b.width/button.offsetWidth});
      }
      if(performance.now()-start<700)requestAnimationFrame(frame);else resolve(samples);
    };requestAnimationFrame(frame);
  }));
  await page.mouse.up();const samples=await recording;
  expect(samples.length).toBeGreaterThan(5);
  expect(samples.some(s=>Math.abs(s.scale-1)>.005)).toBe(true);
  expect(Math.max(...samples.map(s=>s.mx))-Math.min(...samples.map(s=>s.mx))).toBeLessThan(1);
  expect(Math.max(...samples.map(s=>s.my))-Math.min(...samples.map(s=>s.my))).toBeLessThan(1);
  expect(Math.max(...samples.map(s=>s.wx))-Math.min(...samples.map(s=>s.wx))).toBeLessThan(1);
  expect(Math.max(...samples.map(s=>s.wy))-Math.min(...samples.map(s=>s.wy))).toBeLessThan(1);
});

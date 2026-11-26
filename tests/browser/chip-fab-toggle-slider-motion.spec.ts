import {test,expect} from '@playwright/test';
test('showcase chip paints its starting width before growing and shrinking',async({page})=>{
 test.setTimeout(90000);await page.goto('/#/components/chips');const chip=page.locator('.chips-preview .mf-chip-primary').last();await expect(chip).toBeVisible();await page.waitForTimeout(800);
 for(let round=0;round<2;round++){const frames=await chip.evaluate(async e=>{const values=[e.getBoundingClientRect().width];(e as HTMLButtonElement).click();for(let i=0;i<40;i++){await new Promise(requestAnimationFrame);values.push(e.getBoundingClientRect().width);}return values;});const delta=frames.at(-1)!-frames[0];expect(Math.abs(delta)).toBeGreaterThan(12);expect(Math.abs(frames[1]-frames[0])).toBeLessThan(Math.abs(delta)*.2);expect(frames.filter(w=>delta>0?w>frames[0]+2&&w<frames.at(-1)!-2:w<frames[0]-2&&w>frames.at(-1)!+2).length).toBeGreaterThan(1);}
});
for(const locale of ['en','fa'])test(`FAB resize, vertical widths and responsive ticks ${locale}`,async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width:locale==='fa'?390:1100,height:900});await page.goto('/#/components/button');
 await page.evaluate(async locale=>{
 const rm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react.js')),R=rm.default??rm;
 const cm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom_client.js')),C=cm.default??cm;
 const {MaterialFluidProvider}=await import(/* @vite-ignore */String('/src/kit/provider.tsx'));
 const {FABMenu}=await import(/* @vite-ignore */String('/src/kit/fab-menu.tsx'));
 const {ToggleGroup}=await import(/* @vite-ignore */String('/src/kit/controls.tsx'));
 const {Slider}=await import(/* @vite-ignore */String('/src/kit/slider.tsx'));
 document.getElementById('root')!.hidden=true;const host=document.createElement('div');document.body.append(host);
 C.createRoot(host).render(R.createElement(MaterialFluidProvider,{locale,theme:locale==='fa'?'dark':'light'},R.createElement('div',{style:{padding:24,width:300}},
 R.createElement(FABMenu,{label:'Actions',size:'medium',items:[{id:'a',text:'One'}]}),
 R.createElement(ToggleGroup,{id:'vertical-test',label:'Vertical',orientation:'vertical',defaultValue:'a',options:[{value:'a',label:'Short'},{value:'b',label:'A significantly longer item'},{value:'c',label:'Other'}]}),
 R.createElement('div',{id:'slider-test',style:{width:280}},R.createElement(Slider,{label:'Ticks',min:0,max:100,step:1,ticks:true,defaultValue:50}))
 )));
 },locale);
 const trigger=page.locator('.mf-fab-menu-trigger');await expect(trigger).toBeVisible();await page.waitForTimeout(700);const before=(await trigger.boundingBox())!.width;await trigger.click();await page.waitForTimeout(700);expect((await trigger.boundingBox())!.width).toBeLessThan(before-15);await trigger.click();await page.waitForTimeout(700);expect((await trigger.boundingBox())!.width).toBeCloseTo(before,0);
 const group=page.locator('#vertical-test');for(const item of await group.locator('.mf-segment').all()){await item.click();await page.waitForTimeout(650);const widths=await group.locator('.mf-segment').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().width));expect(Math.max(...widths)-Math.min(...widths)).toBeLessThan(1);const pill=(await group.locator('.mf-selection').boundingBox())!;expect(pill.width).toBeCloseTo(widths[0],0);}
 const ticks=page.locator('#slider-test .mf-slider-tick');const wide=await ticks.count();await page.locator('#slider-test').evaluate(e=>{(e as HTMLElement).style.width='100px';});await page.waitForTimeout(700);expect(await ticks.count()).toBeLessThan(wide);
});

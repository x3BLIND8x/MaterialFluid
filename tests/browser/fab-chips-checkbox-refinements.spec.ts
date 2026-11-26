import {test,expect} from '@playwright/test';
for(const locale of ['en','fa'])test(`FAB list, chip sizing and checked errors ${locale}`,async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width:locale==='fa'?390:1100,height:850});await page.goto('/#/components/button');
 await page.evaluate(async locale=>{
 const rm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react.js')),R=rm.default??rm;
 const cm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom_client.js')),C=cm.default??cm;
 const {MaterialFluidProvider}=await import(/* @vite-ignore */String('/src/kit/provider.tsx'));
 const {FABMenu}=await import(/* @vite-ignore */String('/src/kit/fab-menu.tsx'));
 const {Chips}=await import(/* @vite-ignore */String('/src/kit/chips.tsx'));
 const {CheckboxGroup}=await import(/* @vite-ignore */String('/src/kit/checkbox-group.tsx'));
 const {Avatar}=await import(/* @vite-ignore */String('/src/kit/surfaces.tsx'));
 const {Checkbox}=await import(/* @vite-ignore */String('/src/kit/controls.tsx'));
 document.getElementById('root')!.hidden=true;const host=document.createElement('div');document.body.append(host);
 C.createRoot(host).render(R.createElement(MaterialFluidProvider,{locale,theme:locale==='fa'?'dark':'light'},R.createElement('div',{style:{padding:24,width:300}},
 R.createElement(FABMenu,{label:'Actions',presentation:'list',items:[{id:'a',text:'First'},{id:'b',text:'Second'},{id:'c',text:'Third'}]}),
 R.createElement(Chips,{id:'filters',label:'Filters',selection:'multiple',chips:[{value:'a',label:'Choose me',type:'filter'}]}),
 R.createElement(Chips,{id:'scroll-chips',label:'Scrollable',scrollable:true,chips:Array.from({length:10},(_,i)=>({value:String(i),label:'Long option '+i,type:'suggestion'}))}),
 R.createElement(Chips,{id:'vertical-chips',label:'Vertical',vertical:true,align:'right',chips:[{value:'a',label:'Avatar chip',type:'input',avatar:R.createElement(Avatar,{name:'Alice'})},{value:'b',label:'Short',type:'input'}]}),
 R.createElement(CheckboxGroup,{id:'tree-checks',label:'Parent',items:[{id:'a',label:'Child'}]}),
 R.createElement(Checkbox,{label:'Required',required:true,error:true})
 )));
 },locale);
 const trigger=page.locator('.mf-fab-menu-trigger');await expect(trigger).toBeVisible();expect(await trigger.evaluate(e=>e.classList.contains('mf-fab'))).toBe(true);await trigger.click();
 await expect(trigger).toHaveAttribute('aria-expanded','true');await expect(trigger).toHaveAttribute('data-active','true');
 await page.waitForTimeout(650);
 const list=page.locator('.mf-fab-menu-list');expect(await list.evaluate(e=>e.scrollHeight-e.clientHeight)).toBeLessThanOrEqual(2);
 const chip=page.locator('#filters .mf-chip-primary');const before=await chip.evaluate(e=>e.getBoundingClientRect().width);await chip.click();await page.waitForTimeout(600);expect(await chip.evaluate(e=>e.getBoundingClientRect().width)).toBeGreaterThan(before+5);
 const row=page.locator('#scroll-chips .mf-chip-row');expect(await row.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeGreaterThan(30);
 const avatar=page.locator('#vertical-chips .mf-avatar');expect(await avatar.evaluate(e=>e.getBoundingClientRect().height)).toBeLessThan(34);
 const aligned=await page.locator('#vertical-chips .mf-chip-control').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().right));expect(Math.abs(aligned[0]-aligned[1])).toBeLessThan(2);
 const positions=await page.locator('#tree-checks [role="checkbox"]').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().x));expect(Math.abs(positions[1]-positions[0])).toBeGreaterThan(15);
 const box=page.getByRole('checkbox',{name:'Required'});await expect(box).toHaveAttribute('aria-invalid','true');await box.click();await expect(box).toHaveAttribute('aria-checked','true');await expect(box).not.toHaveAttribute('aria-invalid','true');await box.click();await expect(box).toHaveAttribute('aria-invalid','true');
});

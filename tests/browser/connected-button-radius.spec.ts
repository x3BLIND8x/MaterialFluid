import {test,expect} from '@playwright/test';
for(const config of [{orientation:'horizontal',dir:'ltr'},{orientation:'vertical',dir:'rtl'}] as const)test(`connected press matches standalone radius: ${config.orientation} ${config.dir}`,async({page})=>{
 test.setTimeout(90000);await page.goto('/#/components/button');await page.evaluate(async config=>{
 const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
 const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
 const {MaterialFluidProvider,Button,ButtonGroup,SplitButton}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
 const root=document.createElement('div');root.id='connected-radius-test';document.body.prepend(root);
 const h=React.createElement;createRoot(root).render(h(MaterialFluidProvider,{motion:'expressive',dir:config.dir},h('div',{style:{padding:16}},...['xs','sm','md','lg','xl'].map(size=>h('section',{key:size,'data-size':size,style:{marginBottom:16}},h(Button,{size,style:config.orientation==='vertical'?{width:'100%',paddingInline:'calc(var(--mf-ui-x) + 2px)'}:undefined},'Standalone action'),h(ButtonGroup,{kind:'connected',selection:'none',size,orientation:config.orientation,ariaLabel:'Connected '+size,buttons:[{text:'First action'},{text:'Middle action'},{text:'Last action'}]}))),h(SplitButton,{size:'md',label:'Split action',menuLabel:'Open actions',items:[{id:'save',label:'Save'}]}))));
 },config);
 const root=page.locator('#connected-radius-test'),radii=(button:import('@playwright/test').Locator)=>button.evaluate(node=>{const s=getComputedStyle(node);return [s.borderTopLeftRadius,s.borderTopRightRadius,s.borderBottomRightRadius,s.borderBottomLeftRadius].map(parseFloat);});
 for(const size of ['xs','sm','md','lg','xl']){
 const row=root.locator(`section[data-size="${size}"]`),normal=row.getByRole('button',{name:'Standalone action',exact:true}),group=row.getByRole('group');
 await normal.hover();await page.mouse.down();await page.waitForTimeout(500);const target=(await radii(normal))[0];await page.mouse.up();
 for(const button of await group.locator(':scope > button').all()){
 const rest=await radii(button);
 await button.hover();
 await expect.poll(async()=>Math.min(...await radii(button))).toBeGreaterThan(Math.min(...rest) + 1);
 if (Math.max(...rest) > Math.min(...rest)) {
   await expect.poll(async()=>Math.abs(Math.max(...await radii(button)) - Math.max(...rest))).toBeLessThan(.35);
 }
 await page.mouse.down();await expect.poll(async()=>Math.max(...(await radii(button)).map(radius=>Math.abs(radius-target)))).toBeLessThan(.35);
 await page.mouse.up();
 await expect.poll(async()=>Math.min(...await radii(button))).toBeGreaterThan(Math.min(...rest) + 1);
 await page.mouse.move(0,0);
 await expect.poll(async()=>Math.max(...(await radii(button)).map((radius,index)=>Math.abs(radius-rest[index])))).toBeLessThan(.35);
 }
 }
 const split=root.getByRole('button',{name:'Split action',exact:true});await split.hover();await page.mouse.down();await expect.poll(async()=>{const values=await radii(split);return Math.max(...values)-Math.min(...values);}).toBeLessThan(.35);await page.mouse.up();
});

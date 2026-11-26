import {test,expect} from '@playwright/test';
for(const locale of ['en','fa'])test(`Button radius follows resizing ${locale}`,async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width:locale==='fa'?390:1100,height:800});await page.goto('/#/components/button');
 await page.evaluate(async locale=>{
 const rm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react.js')),R=rm.default??rm;
 const cm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom_client.js')),C=cm.default??cm;
 const dm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom.js')),D=dm.default??dm;
 const {Button}=await import(/* @vite-ignore */String('/src/kit/controls.tsx'));
 const {MaterialFluidProvider}=await import(/* @vite-ignore */String('/src/kit/provider.tsx'));
 document.getElementById('root')!.hidden=true;const host=document.createElement('div');document.body.append(host);
 function Demo(){const [size,set]=R.useState('lg');(window as unknown as {resizeButton:(s:string)=>void}).resizeButton=s=>D.flushSync(()=>set(s));return R.createElement(MaterialFluidProvider,{locale,theme:locale==='fa'?'dark':'light'},R.createElement('div',{},R.createElement(Button,{id:'radius-button',size,variant:'tonal',icon:'plus'},locale==='fa'?'ذخیره تغییرات':'Save changes'),R.createElement(Button,{id:'progress-button',size,variant:'tonal',loading:true},'Loading'),R.createElement(Button,{id:'trailing-button',size,variant:'tonal',icon:'plus',iconPosition:'end'},'Trailing')));}
 C.createRoot(host).render(R.createElement(Demo));
 },locale);
 await expect(page.locator('#radius-button')).toBeVisible();await page.waitForTimeout(700);
 for(const size of ['sm','lg']){const frames=await page.evaluate(async size=>{const b=document.querySelector('#radius-button')!;const read=()=>({r:parseFloat(getComputedStyle(b).borderTopLeftRadius),h:b.getBoundingClientRect().height,i:b.querySelector('.mf-action-icon')!.getBoundingClientRect().width,p:document.querySelector('#progress-button .mf-button-loader')!.getBoundingClientRect().width,t:document.querySelector('#trailing-button .mf-action-icon')!.getBoundingClientRect().width});const values=[read()];(window as unknown as {resizeButton:(s:string)=>void}).resizeButton(size);for(let i=0;i<60;i++){await new Promise(requestAnimationFrame);values.push(read());}return values;},size);const first=frames[0].r,last=frames.at(-1)!.r;expect(last).toBeCloseTo(size==='sm'?14:29,0);expect(Math.abs(frames[1].r-first)).toBeLessThan(Math.abs(last-first)*.25);expect(frames.filter(f=>f.r>Math.min(first,last)+1&&f.r<Math.max(first,last)-1).length).toBeGreaterThan(1);for(const key of ['i','p','t'] as const){const start=frames[0][key],end=frames.at(-1)![key];expect(Math.abs(end-start)).toBeGreaterThan(2);expect(Math.abs(frames[1][key]-start)).toBeLessThan(Math.abs(end-start)*.25);expect(frames.filter(f=>f[key]>Math.min(start,end)+.2&&f[key]<Math.max(start,end)-.2).length).toBeGreaterThan(1);}} 
});

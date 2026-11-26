import {test,expect} from '@playwright/test';

for(const config of [{locale:'en',theme:'light',width:1440},{locale:'fa',theme:'dark',width:320}])test(`Button lifecycle, responsive layout and native events ${config.locale}`,async({page})=>{
 await page.setViewportSize({width:config.width,height:900});
 await page.goto('/#/components/button');
 await page.evaluate(async config=>{
  const reactModule=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react.js')),React=reactModule.default??reactModule;
  const clientModule=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom_client.js')),client=clientModule.default??clientModule;
  const domModule=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom.js')),dom=domModule.default??domModule;
  const {Button}=await import(/* @vite-ignore */String('/src/kit/controls.tsx'));
  const {MaterialFluidProvider}=await import(/* @vite-ignore */String('/src/kit/provider.tsx'));
  document.getElementById('root')!.hidden=true;
  const host=document.createElement('div');document.body.append(host);
  function Demo(){const [props,setProps]=React.useState({});(window as unknown as {patch:(props:object)=>void}).patch=props=>dom.flushSync(()=>setProps(props));return React.createElement(MaterialFluidProvider,{locale:config.locale,theme:config.theme,motion:'expressive'},React.createElement('div',{id:'button-parent',style:{position:'relative',width:250}},React.createElement(Button,{id:'isolated-button',...props},(props as {children?:string}).children??'Save')));}
  dom.flushSync(()=>client.createRoot(host).render(React.createElement(Demo)));
 },config);
 const button=page.locator('#isolated-button');
 await page.evaluate(()=>document.fonts.ready);
 const patch=(props:object)=>page.evaluate(props=>(window as unknown as {patch:(props:object)=>void}).patch(props),props);
 const scale=()=>button.evaluate(n=>new DOMMatrixReadOnly(getComputedStyle(n).transform).a);
 await patch({success:true});await page.waitForTimeout(30);await patch({success:false});
 await expect.poll(scale).toBeCloseTo(1,3);
 await patch({success:true});await page.waitForTimeout(30);await patch({loading:true});
 await expect.poll(scale).toBeCloseTo(1,3);
 await patch({});await button.hover();await page.mouse.down();await page.waitForTimeout(180);
 await patch({success:true});await page.waitForTimeout(30);await patch({success:false});await page.waitForTimeout(220);
 expect(await scale()).toBeLessThan(.97);
 await page.mouse.up();await expect.poll(scale).toBeCloseTo(1,3);
 await patch({style:{width:'100%'}});
 await page.evaluate(()=>document.getElementById('button-parent')!.style.width='280px');
 await expect.poll(()=>button.evaluate(n=>(n as HTMLElement).offsetWidth)).toBe(280);
 await page.evaluate(()=>document.getElementById('button-parent')!.style.width='200px');
 await expect.poll(()=>button.evaluate(n=>(n as HTMLElement).offsetWidth)).toBe(200);
 await patch({size:'xs'});await page.waitForTimeout(700);
 const typography=await page.evaluate(async()=>{
  (window as unknown as {patch:(props:object)=>void}).patch({size:'xl'});
  const samples:number[]=[];const end=performance.now()+1000;
  while(performance.now()<end){samples.push(parseFloat(getComputedStyle(document.getElementById('isolated-button')!).fontSize));await new Promise(requestAnimationFrame);}
  return samples;
 });
 expect(Math.max(...typography)).toBeLessThanOrEqual(24.01);
 expect(typography.at(-1)).toBeCloseTo(24,1);
 for(let i=1;i<typography.length;i++)expect(typography[i]).toBeGreaterThanOrEqual(typography[i-1]-.01);
 // A smooth font tween must not reflow when the outer spring undershoots.
 await page.evaluate(()=>document.getElementById('button-parent')!.style.width='280px');
 for(const [from,to] of [['xs','xl'],['xl','md'],['md','lg'],['sm','xl']]){
  await patch({size:from,children:config.locale==='fa'?'ذخیره کن':'Save now'});await page.waitForTimeout(700);
  const lines=await page.evaluate(async to=>{
   (window as unknown as {patch:(props:object)=>void}).patch({size:to,children:document.getElementById('isolated-button')!.textContent});
   let max=0;const end=performance.now()+850;
   while(performance.now()<end){const content=document.querySelector<HTMLElement>('#isolated-button > .mf-button-content')!;if(getComputedStyle(content).whiteSpace!=="nowrap")throw new Error("Single-line content lost its wrap guard");max=Math.max(max,content.getBoundingClientRect().height/parseFloat(getComputedStyle(content).lineHeight));await new Promise(requestAnimationFrame);}
   return max;
  },to);
  expect(lines).toBeLessThan(1.1);
 }
 await page.evaluate(()=>document.getElementById('button-parent')!.style.width='200px');
 await page.evaluate(()=>{
  const counts={animation:0,drag:0,start:0,end:0};(window as unknown as {nativeCounts:typeof counts}).nativeCounts=counts;
  (window as unknown as {patch:(props:object)=>void}).patch({draggable:true,onAnimationStart:()=>counts.animation++,onDrag:()=>counts.drag++,onDragStart:()=>counts.start++,onDragEnd:()=>counts.end++});
 });
 for(const event of ['animationstart','dragstart','drag','dragend'])await button.dispatchEvent(event);
 expect(await page.evaluate(()=>(window as unknown as {nativeCounts:object}).nativeCounts)).toEqual({animation:1,drag:1,start:1,end:1});
 await patch({});await page.waitForTimeout(800);
 await button.evaluate(n=>{const clone=n.cloneNode.bind(n);(window as unknown as {buttonClones:number}).buttonClones=0;n.cloneNode=(deep?:boolean)=>{(window as unknown as {buttonClones:number}).buttonClones++;return clone(deep);};});
 await button.click();await page.waitForTimeout(900);
 expect(await page.evaluate(()=>(window as unknown as {buttonClones:number}).buttonClones)).toBe(0);
 await patch({children:'This is a long translated action that needs to remain readable'});
 await expect.poll(()=>button.evaluate(n=>(n as HTMLElement).offsetWidth)).toBeLessThanOrEqual(200);
 await page.waitForTimeout(700);
 expect(await button.evaluate(n=>n.querySelector('.mf-button-content')!.scrollWidth)).toBeLessThanOrEqual(200);
 const box=await button.evaluate(n=>{const outer=n.getBoundingClientRect(),inner=n.querySelector('.mf-button-content')!.getBoundingClientRect();return {outerTop:outer.top,outerBottom:outer.bottom,innerTop:inner.top,innerBottom:inner.bottom};});
 expect(box.innerTop).toBeGreaterThanOrEqual(box.outerTop);
 expect(box.innerBottom).toBeLessThanOrEqual(box.outerBottom);
 await page.screenshot({path:`reports/button-fixes-2026-11-16/${config.locale}.png`});
});

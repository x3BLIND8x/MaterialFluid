import {test,expect} from '@playwright/test';
test('picker batches anchor measurements and skips closed/modal placement',async({page})=>{
 test.setTimeout(90000);await page.goto('/#/components/date-picker');
 await page.evaluate(async locale=>{
 const rm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react.js')),R=rm.default??rm,cm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom_client.js')),C=cm.default??cm,dm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom.js')),D=dm.default??dm;
 const {DatePicker}=await import(/* @vite-ignore */String('/src/kit/datepicker.tsx'));const {MaterialFluidProvider}=await import(/* @vite-ignore */String('/src/kit/provider.tsx'));
 document.getElementById('root')!.hidden=true;const host=document.createElement('div');host.id='overhaul';host.style.cssText='width:min(360px,calc(100vw - 32px));margin:16px';document.body.append(host);
 function Demo(){const [props,set]=R.useState({variant:'docked',presentation:'button',selectionMode:'range',value:'2026-09-10/2026-09-10'});(window as unknown as {patchDates:(p:object)=>void}).patchDates=p=>D.flushSync(()=>set((old:object)=>({...old,...p})));return R.createElement(MaterialFluidProvider,{locale,theme:locale==='fa'?'dark':'light'},R.createElement('form',null,R.createElement(DatePicker,{...props,label:'Departure',name:'date',calendar:'gregorian',locale:locale==='fa'?'fa-IR':'en-US',onValueChange:(value:string)=>set((old:object)=>({...old,value:value??''}))})));}C.createRoot(host).render(R.createElement(Demo));
 },"en");
 const host=page.locator('#overhaul'),button=host.locator('.mf-datepicker-button-trigger button'),dialog=host.locator('dialog');
 await button.click();await expect(dialog).toBeVisible();
 await dialog.evaluate(async e=>{await Promise.allSettled(e.getAnimations({subtree:true}).map(a=>a.finished));});
 await page.evaluate(()=>{const original=Element.prototype.getBoundingClientRect;Object.assign(window,{anchorReads:0});Element.prototype.getBoundingClientRect=function(){if(this.matches('.mf-datepicker-button-trigger button'))(window as unknown as {anchorReads:number}).anchorReads++;return original.call(this);};});
 const burst=()=>page.evaluate(async()=>{const state=window as unknown as {anchorReads:number};state.anchorReads=0;for(let i=0;i<100;i++)window.dispatchEvent(new Event('scroll'));await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);return state.anchorReads;});
 const dockedReads=await burst();expect(dockedReads).toBeLessThanOrEqual(1);expect(dockedReads).toBeGreaterThan(0);
 await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();const closedReads=await burst();expect(closedReads).toBe(0);
 await page.evaluate(()=>(window as unknown as {patchDates:(p:object)=>void}).patchDates({variant:'modal'}));await button.click();await expect(dialog).toBeVisible();const modalReads=await burst();expect(modalReads).toBe(0);
 console.log(JSON.stringify({scrollEvents:100,dockedReads,closedReads,modalReads}));
});

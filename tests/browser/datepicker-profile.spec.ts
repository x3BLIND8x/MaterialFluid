import {test,expect} from '@playwright/test';
test('profiles repeated date selections and month changes',async({page})=>{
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
 const cdp=await page.context().newCDPSession(page);await cdp.send('Profiler.enable');await cdp.send('Profiler.start');
 for(let i=0;i<5;i++){await host.locator('[data-date="2026-09-'+(12+i)+'"]').click();}
 for(let i=0;i<4;i++)await host.locator('.mf-calendar-header .rdp-button_next').click();
 const {profile}=await cdp.send('Profiler.stop');const rows=profile.nodes.filter(n=>n.hitCount).sort((a,b)=>(b.hitCount??0)-(a.hitCount??0)).slice(0,22).map(n=>({name:n.callFrame.functionName,url:n.callFrame.url.split('/').slice(-2).join('/'),hits:n.hitCount}));console.log(JSON.stringify(rows));
});

import {test,expect,type Locator} from '@playwright/test';
async function segmentPoint(input:Locator,start:number,end:number){return input.evaluate((element,[start,end])=>{
 const input=element as HTMLInputElement,css=getComputedStyle(input),span=document.createElement('span');span.style.cssText='position:fixed;white-space:pre;visibility:hidden';
 for(const property of ['font-family','font-size','font-weight','font-style','font-stretch','font-variation-settings','font-feature-settings','letter-spacing','font-variant-numeric','direction'])span.style.setProperty(property,css.getPropertyValue(property));span.textContent=input.value;document.body.append(span);
 const range=document.createRange();range.setStart(span.firstChild!,start);range.setEnd(span.firstChild!,end);const part=range.getBoundingClientRect(),all=span.getBoundingClientRect(),box=input.getBoundingClientRect(),scale=box.width/input.offsetWidth;const result={x:box.left+(parseFloat(css.borderLeftWidth)+parseFloat(css.paddingLeft)+(part.left-all.left)+part.width/2-input.scrollLeft)*scale,y:box.top+box.height/2};span.remove();return result;
 },[start,end]);}
const selection=(input:Locator)=>input.evaluate(e=>[(e as HTMLInputElement).selectionStart,(e as HTMLInputElement).selectionEnd]);
for(const locale of ['en','fa'])test(`numeric main field and real date segment selection ${locale}`,async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width:locale==='fa'?390:1100,height:950});await page.goto('/#/components/date-picker');
 await page.evaluate(async locale=>{
 const rm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react.js')),R=rm.default??rm,cm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom_client.js')),C=cm.default??cm;
 const {DatePicker}=await import(/* @vite-ignore */String('/src/kit/datepicker.tsx'));const {MaterialFluidProvider}=await import(/* @vite-ignore */String('/src/kit/provider.tsx'));
 document.getElementById('root')!.hidden=true;const host=document.createElement('div');host.id='segments';host.style.cssText='width:320px;padding:16px';document.body.append(host);
 C.createRoot(host).render(R.createElement(MaterialFluidProvider,{locale},R.createElement(R.Fragment,null,R.createElement(DatePicker,{label:'Date',variant:'fullscreen',locale:locale==='fa'?'fa-IR':'en-US',calendar:'gregorian',defaultValue:'2026-11-17'}),R.createElement(DatePicker,{label:'ISO',dateFormat:'YYYY-MM-DD',calendar:'gregorian',defaultValue:'2026-11-17'}),R.createElement(DatePicker,{label:'Named',dateFormat:'D MMMM YYYY',defaultValue:'2026-11-17',calendar:'gregorian'}))));
 },locale);
 const host=page.locator('#segments'),main=host.locator('.mf-datepicker-field input').first(),named=host.locator('.mf-datepicker-field input').nth(2);await expect(main).toBeEditable();await expect(named).not.toBeEditable();const original=await named.inputValue();await named.click();await named.press('ControlOrMeta+A');expect(await selection(named)).toEqual([0,original.length]);await named.pressSequentially('123');await expect(named).toHaveValue(original);
 for(const input of [main,host.locator('.mf-datepicker-field input').nth(1)]){
 await input.press('ControlOrMeta+A');await input.press('Backspace');await input.pressSequentially('2026');
 for(const index of [4,7]){await input.evaluate(e=>e.addEventListener('mouseup',()=>{(e as HTMLInputElement).dataset.separatorSelection=JSON.stringify([(e as HTMLInputElement).selectionStart,(e as HTMLInputElement).selectionEnd]);},{once:true}));const point=await segmentPoint(input,index,index+1);await page.mouse.click(point.x,point.y);expect(await selection(input),'separator preserves the native caret').toEqual(await input.evaluate(e=>JSON.parse((e as HTMLInputElement).dataset.separatorSelection!)));}
 await input.press('ControlOrMeta+A');await input.pressSequentially('20261117');await input.press('Enter');
 }
 for(const location of ['main','dialog']){
 if(location==='dialog'){await host.locator('.mf-datepicker-field button').first().click();await host.locator('.mf-datepicker-heading button:visible').first().click();}
 const input=location==='main'?main:host.locator('[data-entry]');await expect(input).toBeVisible();
 for(const contents of ['20261117','2026','']){await input.press('ControlOrMeta+A');await input.press('Backspace');if(contents)await input.pressSequentially(contents);
 for(const [start,end] of [[0,4],[5,7],[8,10]]){const point=await segmentPoint(input,start,end);await page.mouse.click(point.x,point.y);expect(await selection(input),`${locale} ${location} ${contents} segment ${start}`).toEqual([start,end]);}
 }
 await input.press('ControlOrMeta+A');await input.pressSequentially('20261117');const month=await segmentPoint(input,5,7);await page.mouse.click(month.x,month.y);await input.pressSequentially('09');await expect(input).toHaveValue(locale==='fa'?'۲۰۲۶/۰۹/۱۷':'2026/09/17');
 await input.evaluate(e=>e.addEventListener('mouseup',()=>{(e as HTMLInputElement).dataset.nativeSelection=JSON.stringify([(e as HTMLInputElement).selectionStart,(e as HTMLInputElement).selectionEnd]);},{once:true}));const start=await segmentPoint(input,0,1),end=await segmentPoint(input,8,9);await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:8});await page.mouse.up();expect(await selection(input)).toEqual(await input.evaluate(e=>JSON.parse((e as HTMLInputElement).dataset.nativeSelection!)));
 await input.evaluate(e=>e.addEventListener('click',event=>{if((event as MouseEvent).detail>1)(e as HTMLInputElement).dataset.nativeSelection=JSON.stringify([(e as HTMLInputElement).selectionStart,(e as HTMLInputElement).selectionEnd]);},true));await page.mouse.click(month.x,month.y,{clickCount:2});expect(await selection(input)).toEqual(await input.evaluate(e=>JSON.parse((e as HTMLInputElement).dataset.nativeSelection!)));
 await input.evaluate(e=>{(e as HTMLInputElement).style.transform='scale(.9)';});const day=await segmentPoint(input,8,10);await page.mouse.click(day.x,day.y);expect(await selection(input)).toEqual([8,10]);await input.evaluate(e=>{(e as HTMLInputElement).style.transform='';});
 await input.press('ControlOrMeta+A');await input.pressSequentially('20261119');await input.press('Enter');await expect(host.locator('[data-date-picker-value]').first()).toHaveValue('2026-11-19');
 }
});

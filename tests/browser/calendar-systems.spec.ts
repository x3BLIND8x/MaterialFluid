import {test,expect} from '@playwright/test';
test('date picker disables individual dates and inclusive ranges',async({page})=>{
 await page.goto('/#/components/button');
 await page.evaluate(async()=>{
  const {mountDisabledDates}=await import(/* @vite-ignore */String('/tests/browser/date-disabled-fixture.tsx'));
  const host=document.createElement('div');host.id='disabled-dates-fixture';document.body.append(host);
  mountDisabledDates(host);
 });
 const host=page.locator('#disabled-dates-fixture');await host.getByRole('button',{name:'Choose date'}).click();
 for(const day of [11,12,13,14])await expect(host.getByRole('button',{name:new RegExp(`September ${day}, 2026`)})).toBeDisabled();
 await expect(host.getByRole('button',{name:/September 15, 2026/})).toBeEnabled();
});
for(const locale of ['en','fa'])test(`calendar systems and button-only entry ${locale}`,async({page})=>{
 test.setTimeout(120000);await page.setViewportSize({width:locale==='fa'?390:1100,height:1000});await page.goto('/#/components/button');
 await page.evaluate(async locale=>{
 const rm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react.js')),R=rm.default??rm;
 const cm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom_client.js')),C=cm.default??cm;
 const dm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom.js')),D=dm.default??dm;
 const {DatePicker}=await import(/* @vite-ignore */String('/src/kit/datepicker.tsx'));
 const {MaterialFluidProvider}=await import(/* @vite-ignore */String('/src/kit/provider.tsx'));
 document.getElementById('root')!.hidden=true;const host=document.createElement('div');host.id='calendars-fixture';document.body.append(host);
 function Demo(){const [props,set]=R.useState({calendar:'gregorian',allowInput:true,variant:'docked',dateFormat:'D MMMM YYYY'});(window as unknown as {patchCalendars:(p:object)=>void}).patchCalendars=next=>D.flushSync(()=>set((old:object)=>({...old,...next})));return R.createElement(MaterialFluidProvider,{locale,theme:locale==='fa'?'dark':'light'},R.createElement('div',{style:{width:320,padding:16}},R.createElement(DatePicker,{...props,label:'Travel',ariaLabel:'Travel',locale:locale==='fa'?'fa-IR':'en-US',defaultValue:'2026-11-17'})));}
 C.createRoot(host).render(R.createElement(Demo));
 },locale);
 const host=page.locator('#calendars-fixture'),display=host.getByRole('textbox',{name:'Travel',exact:true}),trigger=host.locator('.mf-datepicker-field button');await expect(display).toHaveAttribute('readonly','');const initial=await display.inputValue();await display.click();await display.press('ControlOrMeta+A');expect(await display.evaluate(e=>(e as HTMLInputElement).selectionEnd)).toBe(initial.length);await display.pressSequentially('123');await expect(display).toHaveValue(initial);await expect(host.locator('dialog')).not.toBeVisible();
 for(const calendar of ['gregorian','persian','buddhist','hebrew','ethiopic','hijri']){
 await page.evaluate(calendar=>(window as unknown as {patchCalendars:(p:object)=>void}).patchCalendars({calendar}),calendar);await trigger.click();await expect(host.locator('.mf-calendar')).toBeVisible();
 if(calendar==='persian'){const first=await host.locator('.rdp-weeks tr').first().evaluate(row=>{const cells=Array.from(row.querySelectorAll('td'));const index=cells.findIndex(cell=>cell.querySelector('[data-date]'));return {index,iso:cells[index]?.querySelector<HTMLElement>('[data-date]')?.dataset.date};});expect(first.iso).toBeTruthy();expect(new Date(first.iso!+'T12:00:00').getDay()).toBe((6+first.index)%7);}
 await host.locator('.mf-calendar-caption button').first().click();await expect(host.locator('.mf-calendar-month')).toHaveCount(calendar==='hebrew'||calendar==='ethiopic'?13:12);await host.locator('.mf-calendar-month[aria-pressed="true"]').click();await trigger.click();
 }
 await page.evaluate(()=>(window as unknown as {patchCalendars:(p:object)=>void}).patchCalendars({calendar:'gregorian',dateFormat:'YYYY/MM/DD'}));await trigger.click();await host.locator('.mf-datepicker-entry-toolbar button').click();const entry=host.locator('.mf-datepicker-entries input');await expect(entry).not.toHaveAttribute('readonly');await entry.click();await entry.press('ControlOrMeta+A');await entry.pressSequentially('20261119');await host.locator('.mf-datepicker-footer button').last().click();await expect(host.locator('[data-date-picker-value]')).toHaveValue('2026-11-19');await expect(display).not.toHaveAttribute('readonly');
 await page.evaluate(()=>(window as unknown as {patchCalendars:(p:object)=>void}).patchCalendars({allowInput:false,variant:'modal'}));await trigger.click();await expect(host.locator('.mf-calendar')).toBeVisible();await expect(host.locator('.mf-datepicker-entries input')).toHaveCount(0);await expect(host.locator('.mf-datepicker-heading button')).toHaveCount(1);
});

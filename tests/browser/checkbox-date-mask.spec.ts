import {test,expect} from '@playwright/test';
for(const locale of ['en','fa'])test(`checkbox hit target and masked date entry ${locale}`,async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width:locale==='fa'?390:1100,height:900});await page.goto('/#/components/date-picker');
 await page.evaluate(async locale=>{
 const rm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react.js')),R=rm.default??rm;
 const cm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom_client.js')),C=cm.default??cm;
 const {MaterialFluidProvider}=await import(/* @vite-ignore */String('/src/kit/provider.tsx'));
 const {DatePicker}=await import(/* @vite-ignore */String('/src/kit/datepicker.tsx'));
 const {Checkbox}=await import(/* @vite-ignore */String('/src/kit/controls.tsx'));
 const {CheckboxGroup}=await import(/* @vite-ignore */String('/src/kit/checkbox-group.tsx'));
 document.getElementById('root')!.hidden=true;const host=document.createElement('div');host.id='date-fixture';document.body.append(host);
 C.createRoot(host).render(R.createElement(MaterialFluidProvider,{locale,theme:locale==='fa'?'dark':'light'},R.createElement('div',{style:{padding:16,width:320}},
 R.createElement(Checkbox,{label:'Terms'}),R.createElement(CheckboxGroup,{label:'Parent',items:[{id:'a',label:'Child'}]}),
 R.createElement(DatePicker,{label:'Travel',ariaLabel:'Travel',calendar:'gregorian',locale:locale==='fa'?'fa-IR':'en-US'}),
 R.createElement(DatePicker,{label:'Alternate',ariaLabel:'Alternate',calendar:'gregorian',locale:locale==='fa'?'fa-IR':'en-US',dateFormat:'DD/MM/YYYY',defaultValue:'2026-11-17'}),
 R.createElement(DatePicker,{label:'Dialog date',ariaLabel:'Dialog date',calendar:'gregorian',locale:locale==='fa'?'fa-IR':'en-US',variant:'fullscreen'})
 )));
 },locale);
 const digits=(s:string)=>locale==='fa'?s.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]):s;
 const checkbox=page.getByRole('checkbox',{name:'Terms'});await expect(checkbox).toBeVisible();await page.getByText('Terms',{exact:true}).click();await expect(checkbox).toHaveAttribute('aria-checked','false');await checkbox.click();await expect(checkbox).toHaveAttribute('aria-checked','true');await page.getByText('Terms',{exact:true}).click();await expect(checkbox).toHaveAttribute('aria-checked','true');await checkbox.press('Space');await expect(checkbox).toHaveAttribute('aria-checked','false');
 await page.getByText('Parent',{exact:true}).click();await expect(page.getByRole('checkbox',{name:'Parent'})).toHaveAttribute('aria-checked','false');await page.getByRole('checkbox',{name:'Parent'}).click();await expect(page.getByRole('checkbox',{name:'Child'})).toHaveAttribute('aria-checked','true');
 const display=page.getByRole('textbox',{name:'Travel',exact:true});await expect(display).not.toHaveAttribute('readonly');await display.locator('..').locator('button').click();await page.locator('#date-fixture .mf-datepicker-entry-toolbar button:visible').click();const date=page.locator('.mf-datepicker-entries input');await expect(date).toHaveAttribute('placeholder','----/--/--');await date.click({position:{x:(await date.boundingBox())!.width-3,y:12}});await expect(date).toHaveValue('----/--/--');expect(await date.evaluate(e=>(e as HTMLInputElement).selectionStart)).toBe(0);
 await date.pressSequentially('2026');await expect(date).toHaveValue(digits('2026/--/--'));await date.press('/');expect(await date.evaluate(e=>(e as HTMLInputElement).selectionStart)).toBe(5);await date.pressSequentially('1117');await expect(date).toHaveValue(digits('2026/11/17'));await date.pressSequentially('abc/');await expect(date).toHaveValue(digits('2026/11/17'));await date.click({position:{x:(await date.boundingBox())!.width-3,y:12}});expect(await date.evaluate(e=>(e as HTMLInputElement).selectionStart)).toBe(10);
 await date.evaluate(e=>{(e as HTMLInputElement).setSelectionRange(5,7);});await date.pressSequentially('09');await expect(date).toHaveValue(digits('2026/09/17'));await date.press('Backspace');await expect(date).toHaveValue(digits('2026/0-/17'));await date.click({position:{x:(await date.boundingBox())!.width-3,y:12}});expect(await date.evaluate(e=>(e as HTMLInputElement).selectionStart)).toBe(6);
 await date.evaluate(e=>{const input=e as HTMLInputElement;for(const detail of [2,3]){input.setSelectionRange(1,3);input.dispatchEvent(new MouseEvent('click',{bubbles:true,detail,clientX:input.getBoundingClientRect().right-3}));if(input.selectionStart!==1||input.selectionEnd!==3)throw Error('Multiple-click selection was overridden');}});
 await expect(page.getByRole('textbox',{name:'Alternate',exact:true})).toHaveValue(digits('17/11/2026'));
 await date.press('ControlOrMeta+A');await date.pressSequentially('20261117');await date.press('Enter');await expect(page.locator('#date-fixture [data-date-picker-value]').first()).toHaveValue('2026-11-17');await page.getByRole('textbox',{name:'Dialog date',exact:true}).locator('..').locator('button').click();await page.locator('#date-fixture .mf-datepicker-heading button:visible').first().click();const entry=page.locator('.mf-datepicker-entries input');await expect(entry).toBeVisible();await entry.click({position:{x:190,y:10}});await entry.pressSequentially('20261117');await expect(entry).toHaveValue(digits('2026/11/17'));
});

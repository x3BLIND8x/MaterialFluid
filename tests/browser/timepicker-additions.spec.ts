import { test, expect, type Page } from "@playwright/test";
import type { TimePickerHandle } from "../../src/kit/timepicker";
type Fixture = { time: { current:TimePickerHandle }; timeEvents: {type:string; value?:string; draftValue?:string; open:boolean}[] };
async function mount(page:Page,config:Record<string,unknown>={},locale="en") {
  await page.goto("/#/components/button");
  await page.evaluate(async ({config,locale})=>{
    const {default:React}=await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react.js"));
    const {default:{createRoot}}=await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react-dom_client.js"));
    const {TimePicker,MaterialFluidProvider}=await import(/* @vite-ignore */ String("/src/kit/index.ts"));
    const root=document.createElement("div");root.id="time-fixture";document.body.prepend(root);
    const time=React.createRef();Object.assign(window,{time,timeEvents:[]});
    const on=Object.fromEntries(["input","change","confirm","cancel","open","close"].map(type=>[type,(event?:{value?:string;draftValue?:string})=>(window as unknown as Fixture).timeEvents.push({type,...event,open:time.current!.isOpen()})]));
    createRoot(root).render(React.createElement(MaterialFluidProvider,{motion:"minimal",locale},React.createElement("form",{id:"time-form",onSubmit:(event:Event)=>event.preventDefault()},
      React.createElement(TimePicker,{ref:time,label:"Meeting",name:"meeting",defaultValue:"09:30",on,...config}),React.createElement("button",{type:"button",onClick:()=>time.current!.open()},"Open time"),React.createElement("button",{type:"reset"},"Reset time"))));
  },{config,locale});
  await expect(page.locator("#time-fixture").getByRole("button",{name:"Open time",exact:true})).toBeVisible();
  return page.locator("#time-fixture");
}
test("Time Picker retains the native field ref, commits once and cancels drafts",async({page})=>{
  const fixture=await mount(page);
  await fixture.getByRole("button",{name:"Choose time",exact:true}).click();
  const dialog=fixture.getByRole("dialog",{name:"Set time",exact:true});await expect(dialog).toBeVisible();
  await dialog.getByRole("spinbutton",{name:"Hours",exact:true}).fill("10");await dialog.getByRole("spinbutton",{name:"Minutes",exact:true}).fill("45");
  expect(await page.evaluate(()=>(window as unknown as Fixture).time.current.getValue())).toBe("09:30");
  await dialog.getByRole("button",{name:"Apply time",exact:true}).click();
  expect(await fixture.locator("form").evaluate(form=>new FormData(form as HTMLFormElement).getAll("meeting"))).toEqual(["10:45"]);
  const changes=await page.evaluate(()=>(window as unknown as Fixture).timeEvents.filter(event=>event.type==="change"||event.type==="confirm"));
  expect(changes).toEqual([{type:"change",value:"10:45",open:true},{type:"confirm",value:"10:45",open:true}]);
  await fixture.getByRole("button",{name:"Choose time",exact:true}).click();await dialog.getByRole("spinbutton",{name:"Hours",exact:true}).fill("11");await page.keyboard.press("Escape");
  expect(await page.evaluate(()=>(window as unknown as Fixture).time.current.getValue())).toBe("10:45");
  await expect(fixture.getByRole("button",{name:"Choose time",exact:true})).toBeFocused();
  await fixture.getByRole("button",{name:"Reset time",exact:true}).click();expect(await page.evaluate(()=>(window as unknown as Fixture).time.current.getValue())).toBe("09:30");
});
test("Time Picker modal supports both 24-hour dial rings and pointer auto-advance",async({page})=>{
  const fixture=await mount(page,{presentation:"dialog",type:"dial",format:"24h"});
  await fixture.getByRole("button",{name:"Open time",exact:true}).click();
  const dialog=fixture.getByRole("dialog");const hours=dialog.getByRole("listbox",{name:"Hour",exact:true});await expect(hours.getByRole("option")).toHaveCount(24);
  await hours.getByRole("option",{name:"13 o'clock",exact:true}).click();
  const minutes=dialog.getByRole("listbox",{name:"Minute",exact:true});await expect(minutes).toBeVisible();
  await minutes.getByRole("option",{name:"15 minutes",exact:true}).focus();await page.keyboard.press("Enter");
  expect(await page.evaluate(()=>(window as unknown as Fixture).time.current.getValue())).toBe("09:30");
  await dialog.getByRole("button",{name:"OK",exact:true}).click();expect(await page.evaluate(()=>(window as unknown as Fixture).time.current.getValue())).toBe("13:15");
  await expect(fixture.getByRole("button",{name:"Open time",exact:true})).toBeFocused();
});
test("Time Picker source setters are quiet, synchronous and preserve canonical seconds",async({page})=>{
  const fixture=await mount(page,{showSeconds:true});
  const result=await page.evaluate(()=>{const {time,timeEvents}=window as unknown as Fixture,api=time.current;return {native:api instanceof HTMLInputElement,chain:api.setValue("23:12:45").setFormat("12h").setType("dial").setOrientation("horizontal").setTitle("Alarm")===api,value:api.value,form:new FormData(document.querySelector<HTMLFormElement>("#time-form")!).get("meeting"),events:timeEvents.length};});
  expect(result).toEqual({native:true,chain:true,value:"11:12:45 PM",form:"23:12:45",events:0});
  await fixture.getByRole("button",{name:"Open time",exact:true}).click();await expect(fixture.getByRole("dialog",{name:"Alarm"})).toBeVisible();
  await page.evaluate(()=>(window as unknown as Fixture).time.current.disable());await expect(fixture.getByRole("dialog")).not.toBeVisible();
});
test("Time Picker limits disable unreachable periods, dial hours and off-step minutes",async({page})=>{
  const fixture=await mount(page,{presentation:"dialog",type:"dial",format:"12h",defaultValue:"14:30",minTime:"13:00",maxTime:"17:00",minuteStep:15});
  await fixture.getByRole("button",{name:"Open time",exact:true}).click();const dialog=fixture.getByRole("dialog");
  await expect(dialog.getByRole("option",{name:"12 o'clock",exact:true})).toHaveAttribute("aria-disabled","true");
  await expect(dialog.getByRole("option",{name:"1 o'clock",exact:true})).not.toHaveAttribute("aria-disabled");
  await dialog.getByRole("radio",{name:"Minutes",exact:true}).click();await expect(dialog.getByRole("option",{name:"5 minutes",exact:true})).toHaveAttribute("aria-disabled","true");
  await expect(dialog.getByRole("option",{name:"15 minutes",exact:true})).not.toHaveAttribute("aria-disabled");
});

for(const size of ["sm","md","lg"])test(`Time Picker ${size} input with seconds fits a narrow viewport`,async({page})=>{
  await page.setViewportSize({width:390,height:800});const fixture=await mount(page,{presentation:"dialog",type:"input",showSeconds:true,defaultValue:"13:20:45",size});await fixture.getByRole("button",{name:"Open time",exact:true}).click();
  const dialog=fixture.getByRole("dialog");await expect(dialog.getByRole("spinbutton",{name:"Seconds",exact:true})).toBeVisible();
  expect(await dialog.evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);await expect(dialog.getByRole("button",{name:"OK",exact:true})).toBeInViewport();
});
test("Time Picker pointer drag emits one draft input and does not commit",async({page})=>{
  const fixture=await mount(page,{presentation:"dialog",type:"dial",format:"24h"});await fixture.getByRole("button",{name:"Open time",exact:true}).click();const dial=fixture.getByRole("listbox",{name:"Hour",exact:true}),box=(await dial.boundingBox())!,x=box.x+box.width/2,y=box.y+box.height/2;
  await page.mouse.move(x+50,y-86.6);await page.mouse.down();await page.mouse.move(x+50,y+86.6,{steps:12});await page.mouse.up();
  await expect(fixture.getByRole("listbox",{name:"Minute",exact:true})).toBeVisible();const result=await page.evaluate(()=>{const {time,timeEvents}=window as unknown as Fixture;return{value:time.current.getValue(),inputs:timeEvents.filter(event=>event.type==="input"),changes:timeEvents.filter(event=>event.type==="change").length};});
  expect(result).toEqual({value:"09:30",inputs:[{type:"input",value:"09:30",draftValue:"05:30",open:true}],changes:0});
});

for (const format of ["12h", "24h"]) test(`period is stacked after minutes and clock selection paints above numbers (${format})`,async({page})=>{
  const fixture=await mount(page,{presentation:"dialog",type:"dial",format});
  await fixture.getByRole("button",{name:"Open time",exact:true}).click();
  const dialog=fixture.getByRole("dialog");
  const minute=await dialog.locator('[data-unit="minute"]').boundingBox();
  const period=dialog.locator('.mf-time-period');
  if (format === "12h") {
    const am=await period.getByRole("button",{name:"AM",exact:true}).boundingBox();
    const pm=await period.getByRole("button",{name:"PM",exact:true}).boundingBox();
    expect(am!.x).toBeGreaterThanOrEqual(minute!.x+minute!.width);
    expect(Math.abs(am!.x-pm!.x)).toBeLessThan(1);
    expect(pm!.y).toBeGreaterThan(am!.y);
  } else await expect(period).toHaveCount(0);
  const layers=await dialog.locator('.mf-time-dial').evaluate(dial=>({hand:Number(getComputedStyle(dial.querySelector('.mf-time-dial-hand')!).zIndex),numbers:Number(getComputedStyle(dial.querySelector('.mf-time-dial-numbers')!).zIndex)}));
  expect(layers.hand).toBeGreaterThan(layers.numbers);
});

for (const type of ["dial","input"]) test(`period height stays within time fields (${type})`,async({page})=>{
  const fixture=await mount(page,{presentation:"dialog",type,format:"12h"});
  await fixture.getByRole("button",{name:"Open time",exact:true}).click();
  const dialog=fixture.getByRole("dialog");
  await dialog.evaluate(node=>Promise.all(node.getAnimations().map(animation=>animation.finished)));
  const fields=await dialog.locator(type === 'input' ? '.mf-timepicker-unit .mf-input-wrap' : '.mf-timepicker-unit-button').first().boundingBox();
  const period=await dialog.locator('.mf-time-period').boundingBox();
  expect(Math.abs(period!.height-fields!.height)).toBeLessThan(1);
  expect(Math.abs(period!.y-fields!.y)).toBeLessThan(1);
  if (type === 'input') {
    const stepper=dialog.locator('.mf-number-stepper').first();
    for (const button of await stepper.getByRole('button').all()) {
      const box=await button.boundingBox();expect(box!.height).toBeGreaterThanOrEqual(28);expect(box!.width).toBeGreaterThanOrEqual(28);
    }
    const buttons=await stepper.getByRole('button').all();
    const first=await buttons[0].boundingBox(),second=await buttons[1].boundingBox();
    expect(Math.abs(first!.y-second!.y)).toBeLessThan(1);
    expect(second!.x).toBeGreaterThanOrEqual(first!.x+first!.width);
  }
  for (const button of await dialog.locator('.mf-time-period > button').all()) {
    const box=await button.boundingBox();
    expect(box!.y).toBeGreaterThanOrEqual(period!.y);
    expect(box!.y+box!.height).toBeLessThanOrEqual(period!.y+period!.height+1);
    const offset=await button.evaluate(node=>{
      const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
      let text:Node|null;
      while((text=walker.nextNode())) if (/^(AM|PM)$/.test(text.textContent??'')) {
        const range=document.createRange();range.selectNodeContents(text);
        const label=range.getBoundingClientRect(),control=node.getBoundingClientRect();
        return Math.abs(label.x+label.width/2-control.x-control.width/2);
      }
      return Infinity;
    });
    expect(offset).toBeLessThan(1);
  }
  await dialog.screenshot({path:`.work/time-controls-${type}.png`});
});

test("readonly time text can be selected without an expand action",async({page})=>{
  const fixture=await mount(page,{readOnly:true,format:"12h"});
  const input=fixture.locator('input[type=text]');
  await expect(input).toHaveValue("09:30 AM");
  await expect(fixture.getByRole('button',{name:'Choose time',exact:true})).toHaveCount(0);
  await input.selectText();
  expect(await input.evaluate((element:HTMLInputElement)=>element.value.slice(element.selectionStart!,element.selectionEnd!))).toBe('09:30 AM');
  await expect(fixture.getByRole('dialog')).not.toBeVisible();
});

for(const width of [1280,390])test(`input time with seconds keeps all numbers visible ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});
 const fixture=await mount(page,{presentation:'dialog',type:'input',format:'24h',showSeconds:true,defaultValue:'09:30:45'});
 await fixture.getByRole('button',{name:'Open time',exact:true}).click();
 const dialog=fixture.getByRole('dialog');await dialog.evaluate(node=>Promise.all(node.getAnimations().map(a=>a.finished)));
 for(const [label,value] of [['Hours','09'],['Minutes','30'],['Seconds','45']]){
  const input=dialog.getByRole('spinbutton',{name:label,exact:true});await expect(input).toHaveValue(value);
  const visible=await input.evaluate((node:HTMLInputElement)=>{
   const wrap=node.closest('.mf-input-value-wrap')!,overlay=wrap.querySelector('.mf-number-value')!,text=overlay.querySelector('.mf-number-measure')!;
   const box=wrap.getBoundingClientRect(),glyphs=text.getBoundingClientRect();
   return glyphs.width<=box.width+1 && glyphs.width>0;
  });expect(visible).toBe(true);
 }
 await expect(dialog.locator('.mf-time-period')).toHaveCount(0);
 await dialog.screenshot({path:`.work/time-seconds-${width}.png`});
});

for(const locale of ['en','fa'])test(`field uses editable time segments ${locale}`,async({page})=>{
 const fixture=await mount(page,{presentation:'field',format:'24h',showSeconds:true,defaultValue:''},locale);
 const input=fixture.getByRole('textbox',{name:'Meeting',exact:true});
 const digits=(text:string)=>locale==='fa'?text.replace(/\d/g,n=>'۰۱۲۳۴۵۶۷۸۹'[Number(n)]):text;
 await expect(input).toHaveAttribute('placeholder','--:--:--');await input.focus();await expect(input).toHaveValue('--:--:--');
 await input.pressSequentially(digits('235907'));await expect(input).toHaveValue(digits('23:59:07'));await input.press('Enter');
 expect(await fixture.locator('form').evaluate(node=>new FormData(node as HTMLFormElement).get('meeting'))).toBe('23:59:07');
 await expect(fixture.getByRole('dialog')).not.toBeVisible();
 const x=await input.evaluate((node:HTMLInputElement)=>{
  const style=getComputedStyle(node),mirror=document.createElement('span');mirror.style.cssText='position:fixed;white-space:pre;visibility:hidden';mirror.style.font=style.font;mirror.textContent=node.value;document.body.append(mirror);
  const range=document.createRange();range.setStart(mirror.firstChild!,3);range.setEnd(mirror.firstChild!,5);const text=range.getBoundingClientRect(),box=mirror.getBoundingClientRect();mirror.remove();return text.x-box.x+text.width/2+(parseFloat(style.paddingLeft)||0);
 });await input.click({position:{x,y:12}});
 expect(await input.evaluate((node:HTMLInputElement)=>[node.selectionStart,node.selectionEnd])).toEqual([3,5]);
 await input.press('Delete');await expect(input).toHaveValue(digits('23:--:07'));await input.press('Enter');await expect(input).toHaveAttribute('aria-invalid','true');expect(await input.evaluate((node:HTMLInputElement)=>node.checkValidity())).toBe(false);
 await input.evaluate((node:HTMLInputElement)=>node.setSelectionRange(3,5));await input.pressSequentially(digits('45'));await input.press('Enter');
 expect(await page.evaluate(()=>(window as unknown as Fixture).time.current.getValue())).toBe('23:45:07');
 await input.press('Home');expect(await input.evaluate((node:HTMLInputElement)=>[node.selectionStart,node.selectionEnd])).toEqual([0,2]);await input.press('ArrowRight');expect(await input.evaluate((node:HTMLInputElement)=>[node.selectionStart,node.selectionEnd])).toEqual([3,5]);
 await input.press('ArrowUp');await expect(input).toHaveValue(digits('23:46:07'));await input.press('Escape');await expect(input).toHaveValue(digits('23:45:07'));
 await input.evaluate((node:HTMLInputElement)=>{node.select();const clipboard=new DataTransfer();clipboard.setData('text','10:15:30');node.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:clipboard}));});await input.blur();
 expect(await page.evaluate(()=>(window as unknown as Fixture).time.current.getValue())).toBe('10:15:30');
 await input.focus();await input.press('ControlOrMeta+A');await input.press('Backspace');await input.blur();expect(await page.evaluate(()=>(window as unknown as Fixture).time.current.getValue())).toBe('');
});

test('12-hour masked field commits its period and quiet setters refresh the display',async({page})=>{
 const fixture=await mount(page,{presentation:'field',format:'12h',defaultValue:''});const input=fixture.getByRole('textbox',{name:'Meeting',exact:true});
 await input.focus();await input.press('p');await input.pressSequentially('1130');await input.press('Enter');
 expect(await page.evaluate(()=>(window as unknown as Fixture).time.current.getValue())).toBe('23:30');await expect(input).toHaveValue('11:30 PM');
 await page.evaluate(()=>(window as unknown as Fixture).time.current.setValue('07:15'));await expect(input).toHaveValue('07:15 AM');
 await input.focus();await input.press('ControlOrMeta+A');await input.press('1');await fixture.locator('form').evaluate(form=>(form as HTMLFormElement).reset());await expect(input).toHaveValue('');
});

test("12-hour entry selects the editable period after the minutes",async({page})=>{
  const fixture=await mount(page,{format:"12h",defaultValue:""});
  const field=fixture.getByRole("textbox",{name:"Meeting",exact:true});
  await expect(field).toHaveAttribute("placeholder","--:-- --");
  await field.focus();
  await field.pressSequentially("0945");
  await expect(field).toHaveValue("09:45 --");
  expect(await field.evaluate(input=>[(input as HTMLInputElement).selectionStart,(input as HTMLInputElement).selectionEnd])).toEqual([6,8]);
  await field.press("p");
  await expect(field).toHaveValue("09:45 PM");
  await field.press("Enter");
  await expect(fixture.locator("[data-time-picker-value]")).toHaveValue("21:45");
});

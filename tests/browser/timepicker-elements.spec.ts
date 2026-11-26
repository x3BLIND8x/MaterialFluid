import {test,expect} from "@playwright/test";
import type {MaterialFluidTimePickerElement} from "../../src/kit/timepicker-elements";
test("Time Picker Web native forms, live/default/empty values, label activation and commit events",async({page})=>{
  await page.goto("/#/components/button");await page.evaluate(async()=>{
    const {defineMaterialFluidTimePicker}=await import(/* @vite-ignore */String("/src/kit/elements.tsx"));defineMaterialFluidTimePicker();
    const form=document.createElement("form");form.id="web-time";form.innerHTML='<label for="alarm-time">Choose alarm</label><mf-timepicker id="alarm-time" name="alarm" label="Alarm" type="input" format="24h" required></mf-timepicker><button type="reset">Reset alarm</button>';document.body.prepend(form);
    const picker=form.querySelector("mf-timepicker")!;await picker.updateComplete;Object.assign(window,{webTimes:[]});for(const type of ["input","change","confirm"])picker.addEventListener(type,event=>(window as unknown as {webTimes:unknown[]}).webTimes.push({type,detail:(event as CustomEvent).detail}));
  });const picker=page.locator("mf-timepicker");expect(await picker.evaluate((node:MaterialFluidTimePickerElement)=>node.checkValidity())).toBe(false);
  await page.getByText("Choose alarm",{exact:true}).click();await expect(picker.getByRole("dialog",{name:"Alarm",exact:true})).toBeVisible();
  await picker.getByRole("spinbutton",{name:"Hours",exact:true}).fill("10");await picker.getByRole("spinbutton",{name:"Minutes",exact:true}).fill("45");
  expect(await picker.evaluate((node:MaterialFluidTimePickerElement)=>node.value)).toBe("");await picker.getByRole("button",{name:"OK",exact:true}).click();
  expect(await picker.evaluate((node:MaterialFluidTimePickerElement)=>new FormData(node.form!).getAll("alarm"))).toEqual(["10:45"]);
  const commits=await page.evaluate(()=>(window as unknown as {webTimes:{type:string;detail:unknown}[]}).webTimes.filter(event=>event.type==="change"||event.type==="confirm"));expect(commits).toEqual([{type:"change",detail:{value:"10:45"}},{type:"confirm",detail:{value:"10:45"}}]);
  await picker.evaluate(async(node:MaterialFluidTimePickerElement)=>{node.defaultValue="11:15";await node.updateComplete;});expect(await picker.evaluate((node:MaterialFluidTimePickerElement)=>node.value)).toBe("10:45");
  await page.getByRole("button",{name:"Reset alarm",exact:true}).click();await expect.poll(()=>picker.evaluate((node:MaterialFluidTimePickerElement)=>node.value)).toBe("11:15");
  await picker.evaluate(async(node:MaterialFluidTimePickerElement)=>{node.value="25:99";await node.updateComplete;});expect(await picker.evaluate((node:MaterialFluidTimePickerElement)=>node.value)).toBe("");
});
test("Time Picker Web quiet reflection, synchronous native modal, fieldsets, reconnect and seconds",async({page})=>{
  await page.goto("/#/components/button");await page.evaluate(async()=>{
    const {defineMaterialFluidTimePicker}=await import(/* @vite-ignore */String("/src/kit/elements.tsx"));defineMaterialFluidTimePicker("mf-alarm-time");
    const owner=document.createElement("fieldset");owner.id="alarm-owner";owner.innerHTML='<mf-alarm-time label="Alarm" value="13:20:45" format="24h" step="15"></mf-alarm-time>';document.body.prepend(owner);const picker=owner.firstElementChild as MaterialFluidTimePickerElement;await picker.updateComplete;
    let opens=0;picker.addEventListener("open",()=>opens++);picker.open=true;await picker.updateComplete;Object.assign(window,{quietTimeOpens:opens});
  });const picker=page.locator("mf-alarm-time");expect(await page.evaluate(()=>(window as unknown as {quietTimeOpens:number}).quietTimeOpens)).toBe(0);
  expect(await picker.evaluate((node:MaterialFluidTimePickerElement)=>node.value)).toBe("13:20:45");await expect(picker.getByRole("dialog")).toBeVisible();
  await picker.evaluate(async(node:MaterialFluidTimePickerElement)=>{const owner=node.parentElement!;node.remove();owner.append(node);await node.updateComplete;});await expect(picker.getByRole("dialog")).toBeVisible();expect(await picker.locator("dialog").evaluate(node=>node.matches(":modal"))).toBe(true);
  await page.locator("#alarm-owner").evaluate(node=>{(node as HTMLFieldSetElement).disabled=true;});await expect(picker.getByRole("dialog")).not.toBeVisible();
  await page.locator("#alarm-owner").evaluate(node=>{(node as HTMLFieldSetElement).disabled=false;});await expect.poll(()=>picker.evaluate((node:MaterialFluidTimePickerElement)=>node.isDisabled())).toBe(false);
  const synchronous=await picker.evaluate((node:MaterialFluidTimePickerElement)=>{node.show();return node.dialogElement!.open&&node.isOpen();});expect(synchronous).toBe(true);
  await picker.evaluate(async(node:MaterialFluidTimePickerElement)=>{node.close();node.value="14:30:15";await node.updateComplete;const owner=node.parentElement!;node.remove();await new Promise(resolve=>setTimeout(resolve,0));owner.append(node);await node.updateComplete;});expect(await picker.evaluate((node:MaterialFluidTimePickerElement)=>node.value)).toBe("14:30:15");
});

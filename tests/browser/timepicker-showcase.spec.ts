import {test,expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("Time Picker configuration is grouped and both recipes track the selected preset",async({page})=>{
  await page.goto("/#/components/time-picker");
  for(const label of ["Example Presets","Appearance","Content","Behavior"])await expect(page.getByRole("heading",{name:label,exact:true})).toHaveCount(1);
  await expect(page.locator(".props-table")).not.toBeVisible();
  await page.locator('#example-presets button[data-value="input"]').click();
  const preview=page.locator(".timepicker-preview");await preview.getByRole("button",{name:"09:30",exact:true}).click();
  await preview.getByRole("spinbutton",{name:"Minutes",exact:true}).fill("45");await preview.getByRole("button",{name:"OK",exact:true}).click();await expect(preview.locator("output")).toHaveText("09:45");
  await page.getByRole("tab",{name:"Documentation",exact:true}).click();await expect(page.locator(".usage-code")).toContainText('type="input"');await expect(page.locator(".props-table")).toContainText("TimePickerHandle");
  await page.getByRole("button",{name:"Web Components",exact:true}).click();await expect(page.locator(".usage-code")).toContainText('value="09:45"');
});
test("all Time Picker Web recipes run against the exported adapter",async({page})=>{
  await page.goto("/#/components/time-picker");const results=await page.evaluate(async()=>{
    const {timePickerPresets,applyTimePickerPreset,timePickerExampleCode,timePickerValue}=await import(/* @vite-ignore */String("/tests/fixtures/legacy-recipes/timepicker-playground-model.ts"));const results=[];
    for(const preset of timePickerPresets){const config=applyTimePickerPreset(preset),wrapper=document.createElement("div");wrapper.innerHTML=timePickerExampleCode(config,"web");document.body.append(wrapper);
      for(const script of Array.from(wrapper.querySelectorAll("script"))){const source=script.textContent!.replace('import "materialfluid/styles.css";',"").replaceAll('"materialfluid/elements"',JSON.stringify(location.origin+"/src/kit/elements.tsx")).replaceAll('"materialfluid/icons"',JSON.stringify(location.origin+"/src/kit/material-icons.ts")).replaceAll('"materialfluid"',JSON.stringify(location.origin+"/src/kit/index.ts"));const url=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));try{await import(/* @vite-ignore */url);}finally{URL.revokeObjectURL(url);}}
      const picker=wrapper.querySelector("mf-timepicker")!;await picker.updateComplete;results.push({preset,value:picker.value,expected:timePickerValue(config),valid:picker.checkValidity(),expectedValid:!config.required||!!config.value,form:new FormData(picker.form!).get(config.name),disabled:config.disabled,field:!!wrapper.querySelector('.mf-time-field:not([hidden])'),expectedField:config.presentation==="field"});wrapper.remove();
    }return results;
  });for(const result of results){expect(result.value,result.preset).toBe(result.expected);expect(result.valid,result.preset).toBe(result.expectedValid);expect(result.form,result.preset).toBe(result.disabled?null:result.expected);}
});
for(const config of [{locale:"en",theme:"light",width:1440,preset:"standard"},{locale:"fa",theme:"dark",width:1440,preset:"horizontal"},{locale:"en",theme:"dark",width:390,preset:"seconds"},{locale:"fa",theme:"light",width:390,preset:"input"}])test(`Time Picker preview ${config.locale} ${config.theme} ${config.width}`,async({page})=>{
  await page.setViewportSize({width:config.width,height:950});await page.addInitScript(config=>localStorage.setItem("materialfluid.preferences",JSON.stringify({...config,motion:"expressive"})),config);await page.goto("/#/components/time-picker");
  if(config.preset!=="standard")await page.locator(`#example-presets button[data-value="${config.preset}"]`).click();
  const preview=page.locator(".timepicker-preview");await preview.locator(":scope > button").first().click();const dialog=preview.getByRole("dialog");await expect(dialog).toBeVisible();
  expect((await new AxeBuilder({page}).include(".timepicker-preview").analyze()).violations).toEqual([]);
  expect(await dialog.evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.screenshot({path:`reports/timepicker-2026-11-11/${config.locale}-${config.theme}-${config.width}.png`});
  await page.emulateMedia({reducedMotion:"reduce"});expect(await dialog.evaluate(node=>getComputedStyle(node).animationName)).toBe("none");
  await page.keyboard.press("Escape");await expect(dialog).not.toBeVisible();
});

import {test,expect} from '@playwright/test';
test('Snackbar direct imports load its surface styles and F8 takes precedence over legacy Toast',async({page})=>{
 await page.goto('/#/components/snackbar');await page.locator('#example-presets button[data-value="action"]').click();const show=page.getByRole('button',{name:'Show snackbar',exact:true});await show.click();await show.focus();
 const bar=page.locator('.mf-snackbar:visible');await expect(bar).toHaveCSS('display','flex');await expect(bar).toHaveCSS('min-width','320px');await expect(bar).toHaveCSS('position','fixed');
 await page.keyboard.press('F8');await expect(bar.getByRole('button',{name:'Undo',exact:true})).toBeFocused();await page.keyboard.press('F8');await expect(bar.getByRole('button',{name:'Undo',exact:true})).toBeFocused();await page.keyboard.press('Escape');await expect(bar).toHaveCount(0);await expect(show).toBeFocused();
});

test('every generated Snackbar Web recipe executes its selected shared API behavior',async({page})=>{
 await page.goto('/#/components/snackbar');
 const results=await page.evaluate(async()=>{
  const {snackbarPresets,applySnackbarPreset,snackbarExampleCode}=await import(/* @vite-ignore */ String('/tests/fixtures/legacy-recipes/snackbar-playground-model.ts'));
  const results=[];
  for(const preset of snackbarPresets){
   const wrapper=document.createElement('div');wrapper.innerHTML=snackbarExampleCode(applySnackbarPreset(preset),'web');document.body.append(wrapper);
   for(const script of wrapper.querySelectorAll('script')){const source=script.textContent!.replace('import "materialfluid/styles.css";','').replaceAll('"materialfluid/elements"',JSON.stringify(location.origin+'/src/kit/elements.tsx'));const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));try{await import(/* @vite-ignore */ url);}finally{URL.revokeObjectURL(url);}}
   const host=wrapper.querySelector('mf-snackbar')!;await host.updateComplete;wrapper.querySelector<HTMLButtonElement>('#show-snackbar')!.click();await host.updateComplete;
   const element=host.element!;results.push({preset,open:host.open,message:element.textContent,action:!!element.querySelector('.mf-snackbar-action'),dismissible:element.querySelectorAll('button').length,position:getComputedStyle(element).position});
   host.destroy();wrapper.remove();
  }
  return results;
 });
 for(const result of results){expect(result.open,result.preset).toBe(true);expect(result.message,result.preset).toContain(result.preset==='long-message'?'Your changes have been saved.':'Message sent');expect(result.action,result.preset).toBe(result.preset==='action');expect(result.dismissible,result.preset).toBe(['action','dismissible'].includes(result.preset)?1:0);expect(result.position,result.preset).toBe('fixed');}
});

test('Snackbar transient feedback is omitted from print output',async({page})=>{
 await page.goto('/#/components/snackbar');await page.locator('#example-presets button[data-value="action"]').click();await page.getByRole('button',{name:'Show snackbar',exact:true}).click();const bar=page.locator('.mf-snackbar[data-state="visible"]');await expect(bar).toBeVisible();await page.emulateMedia({media:'print'});await expect(bar).toBeHidden();
});

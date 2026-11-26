import {test,expect} from '@playwright/test';

test('Snackbar queue cancels waiting requests silently, promotes FIFO and replaces immediately',async({page})=>{
 await page.goto('/#/components/snackbar');
 const result=await page.evaluate(async()=>{
  const {defineMaterialFluidSnackbar}=await import(/* @vite-ignore */ String('/src/kit/snackbar-elements.tsx'));const {clearSnackbars}=await import(/* @vite-ignore */ String('/src/kit/snackbar-state.ts'));defineMaterialFluidSnackbar();
  const hosts=['First','Second','Third','Replacement'].map(message=>{const host=document.createElement('mf-snackbar');host.message=message;host.setAttribute('duration','indefinite');host.setAttribute('motion','expressive');document.body.append(host);return host;});
  await Promise.all(hosts.map(host=>host.updateComplete));const events:string[]=[];hosts.forEach((host,index)=>{host.addEventListener('open',()=>events.push(`open:${index}`));host.addEventListener('close',event=>events.push(`close:${index}:${(event as CustomEvent).detail.reason}`));});
  for(const host of hosts.slice(0,3)){host.show();await host.updateComplete;}
  const waiting=hosts[1].open&&hosts[1].element!.hidden;hosts[1].hide();await hosts[1].updateComplete;hosts[0].hide();await hosts[0].updateComplete;await new Promise(resolve=>setTimeout(resolve,230));
  const promoted=hosts[2].open&&!hosts[2].element!.hidden;hosts[1].show();await hosts[1].updateComplete;hosts[3].setAttribute('queue-behavior','replace');hosts[3].show();await hosts[3].updateComplete;
  const replaced=hosts[3].open&&!hosts[3].element!.hidden&&!hosts[1].open;clearSnackbars();const cleared=hosts.every(host=>!host.open);hosts.forEach(host=>host.destroy());return {waiting,promoted,replaced,cleared,events};
 });
 expect(result).toEqual({waiting:true,promoted:true,replaced:true,cleared:true,events:['open:0','close:0:api','open:2','close:2:queue','open:3','close:3:queue']});
});

test('Snackbar countdown pauses independently for hover and focus in reduced motion',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/#/components/snackbar');
 await page.evaluate(async()=>{const {defineMaterialFluidSnackbar}=await import(/* @vite-ignore */ String('/src/kit/snackbar-elements.tsx'));defineMaterialFluidSnackbar();const host=document.createElement('mf-snackbar');host.id='timed-snackbar';host.message='Timed message';host.setAttribute('duration','1000');host.setAttribute('action','Undo');document.body.append(host);await host.updateComplete;host.show();await host.updateComplete;});
 const bar=page.locator('.mf-snackbar:visible');await bar.hover();await bar.getByRole('button',{name:'Undo',exact:true}).focus();await page.mouse.move(1,1);await page.waitForTimeout(1200);await expect(bar).toBeVisible();
 await page.getByRole('button',{name:'Show snackbar',exact:true}).focus();await expect(bar).toHaveCount(0,{timeout:2500});
 expect(await page.evaluate(()=>document.querySelector('mf-snackbar')!.open)).toBe(false);
});

for(const shadow of [false,true])test(`Snackbar stays actionable inside a native modal${shadow?' in an open shadow root':''}`,async({page})=>{
 await page.goto('/#/components/snackbar');
 await page.evaluate(async shadow=>{
  const {defineMaterialFluidSnackbar}=await import(/* @vite-ignore */ String('/src/kit/snackbar-elements.tsx'));defineMaterialFluidSnackbar();
  const owner=document.createElement('div');owner.id='native-modal-owner';document.body.append(owner);const destination=shadow?owner.attachShadow({mode:'open'}):owner;
  const dialog=document.createElement('dialog'),button=document.createElement('button');button.textContent='Modal task';dialog.append(button);destination.append(dialog);dialog.showModal();
  const host=document.createElement('mf-snackbar');host.id='modal-snackbar';host.message='Saved inside modal';host.setAttribute('action','Undo saved');host.setAttribute('duration','indefinite');document.body.append(host);await host.updateComplete;host.show();await host.updateComplete;
 },shadow);
 const dialog=page.locator('#native-modal-owner dialog'),bar=dialog.locator('.mf-snackbar');await expect(bar).toBeVisible();await expect(bar).toHaveCSS('display','flex');await expect(bar).toHaveCSS('min-width','320px');await expect(bar).toHaveCSS('position','fixed');
 await bar.getByRole('button',{name:'Undo saved',exact:true}).click();await expect(bar).toBeHidden();await expect(dialog.getByRole('button',{name:'Modal task',exact:true})).toBeFocused();
 await page.evaluate(async()=>{const host=document.querySelector('mf-snackbar')!;host.show();await host.updateComplete;const owner=document.querySelector('#native-modal-owner')!,dialog=(owner.shadowRoot??owner).querySelector('dialog')!;dialog.close();});
 await expect(page.locator('body > .mf-snackbar-scope > .mf-snackbar').filter({hasText:'Saved inside modal'})).toBeVisible();
});

test('Snackbar follows the shared MaterialFluid Dialog inert boundary',async({page})=>{
 await page.goto('/#/components/snackbar');await page.evaluate(async()=>{
  const {defineMaterialFluidDialog,defineMaterialFluidSnackbar}=await import(/* @vite-ignore */ String('/src/kit/elements.tsx'));defineMaterialFluidDialog();defineMaterialFluidSnackbar();
  const dialog=document.createElement('mf-dialog');dialog.headline='Owned modal task';dialog.setAttribute('motion','expressive');const input=document.createElement('input');input.setAttribute('aria-label','Task input');dialog.append(input);document.body.append(dialog);await dialog.updateComplete;dialog.show();await new Promise(requestAnimationFrame);input.focus();
  const snackbar=document.createElement('mf-snackbar');snackbar.message='Saved in owned dialog';snackbar.setAttribute('action','Undo save');snackbar.setAttribute('duration','indefinite');document.body.append(snackbar);await snackbar.updateComplete;snackbar.show();await snackbar.updateComplete;
 });
 const dialog=page.getByRole('alertdialog',{name:'Owned modal task'}),bar=dialog.locator('.mf-snackbar');await expect(bar).toBeVisible();await page.keyboard.press('F8');await expect(bar.getByRole('button',{name:'Undo save',exact:true})).toBeFocused();await page.keyboard.press('Enter');await expect(bar).toBeHidden();await expect(dialog.getByRole('textbox',{name:'Task input'})).toBeFocused();
});

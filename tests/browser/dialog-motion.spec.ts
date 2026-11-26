import {test,expect} from '@playwright/test';
import type {DialogHandle} from '../../src/kit/dialog';
test('showcase Dialog action sizes stay stable when opening',async({page})=>{
 await page.goto('/#/components/dialog');await page.getByRole('button',{name:'Open dialog',exact:true}).waitFor();
 const samples=await page.evaluate(async()=>{const opener=[...document.querySelectorAll<HTMLButtonElement>('button')].find(button=>button.textContent==='Open dialog')!;opener.click();const samples=[];for(let i=0;i<55;i++){await new Promise(resolve=>requestAnimationFrame(resolve));const panel=document.querySelector<HTMLElement>('.mf-dialog-source[data-state="open"]'),button=panel?.querySelector<HTMLButtonElement>('.mf-dialog-footer button:last-child');if(button){const css=getComputedStyle(button),rect=button.getBoundingClientRect();samples.push({width:parseFloat(css.width),height:parseFloat(css.height),rectWidth:rect.width,rectHeight:rect.height,transform:css.transform,panelTransform:getComputedStyle(panel!).transform,content:button.querySelector('.mf-button-content')?.getBoundingClientRect().width});}}return samples;});
 expect(samples.length).toBeGreaterThan(10);for(const axis of ['width','height'] as const){const values=samples.map(sample=>sample[axis]??0);expect(Math.max(...values)-Math.min(...values),axis).toBeLessThan(1);}
});
test('Dialog actions have their final layout size throughout scale opening',async({page})=>{
 await page.goto('/#/components/button');
 const samples=await page.evaluate(async()=>{
  const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js')),{default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js')),{MaterialFluidProvider,Dialog}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
  const host=document.createElement('div');document.body.append(host);const ref=React.createRef() as import("react").RefObject<DialogHandle | null>;createRoot(host).render(React.createElement(MaterialFluidProvider,{motion:'expressive'},React.createElement(Dialog,{ref,title:'Stable actions',size:'medium',animation:'scale',className:'stable-dialog-actions',buttons:[{text:'Cancel'},{text:'Save',variant:'filled'}]},'Content')));
  const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));while(!ref.current)await frame();await frame();await frame();ref.current.open();const samples=[];
  for(let i=0;i<40;i++){await frame();const button=document.querySelector<HTMLButtonElement>('.stable-dialog-actions .mf-dialog-footer button:last-child')!;if(button.getClientRects().length){const css=getComputedStyle(button);samples.push({width:parseFloat(css.width),height:parseFloat(css.height)});}}
  return samples;
 });
 expect(samples.length).toBeGreaterThan(10);expect(samples[0].height).toBeGreaterThan(32);for(const axis of ['width','height'] as const){const values=samples.map(sample=>sample[axis]);expect(Math.max(...values)-Math.min(...values),axis).toBeLessThan(1);}
});
for(const mode of ['legacy','modal','top'] as const)test(`Dialog ${mode} shares navigation motion and releases the page throughout exit`,async({page})=>{
 page.setDefaultTimeout(6000);await page.goto('/#/components/button');await page.evaluate(async mode=>{
 const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js')),{default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js')),{MaterialFluidProvider,Dialog,Button}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
 const host=document.createElement('div');host.id='sheet-motion-test';document.body.append(host);const ref=React.createRef();Object.assign(window,{sheetMotionRef:ref});createRoot(host).render(React.createElement(MaterialFluidProvider,{motion:'expressive'},React.createElement(Dialog,{ref,...(mode==='legacy'?{}:{size:'medium',closeButton:true}),...(mode==='top'?{layer:'top'}:{}),className:'dialog-motion-fixture',title:'Motion details',trigger:React.createElement(Button,{style:{position:'fixed',top:16,left:16}},'Open motion sheet')},'Dialog content')));
 const background=document.createElement('button');background.textContent='Sheet background action';background.style.cssText='position:fixed;left:16px;bottom:16px;z-index:9999';background.onclick=()=>{background.dataset.duringExit=String(getComputedStyle(document.querySelector('.dialog-motion-fixture.mf-dialog-source')!).animationName==='mf-navigation-modal-exit');};document.body.append(background);
 },mode);
 const opener=page.getByRole('button',{name:'Open motion sheet',exact:true}),sheet=page.locator('.dialog-motion-fixture.mf-dialog-source'),background=page.getByRole('button',{name:'Sheet background action',exact:true});await opener.click();await expect(sheet).toHaveCSS('animation-name','mf-navigation-modal-enter');
 const wrapper=sheet.locator('..');expect(await wrapper.evaluate(node=>getComputedStyle(node).getPropertyValue('--mf-navigation-modal-offset').trim())).toBe('0px');
 {const scrim=await wrapper.evaluate((node,top)=>{const css=getComputedStyle(node,top?'::backdrop':'::before');return {color:css.backgroundColor,animation:css.animationName};},mode==='top');expect(scrim).toEqual({color:'rgba(0, 0, 0, 0.32)',animation:'mf-navigation-scrim-enter'});}
 await sheet.getByRole('button',{name:'Close dialog',exact:true}).click();await expect(sheet).toHaveCSS('animation-name','mf-navigation-modal-exit');await expect(sheet).toHaveAttribute('inert');expect(await page.evaluate(()=>document.body.style.overflow)).not.toBe('hidden');
 if(mode==='top')expect(await wrapper.evaluate(node=>node.matches(':popover-open')&&!node.matches(':modal'))).toBe(true);
 await background.click();await expect(background).toBeFocused();await expect(background).toHaveAttribute('data-during-exit','true');
 await opener.click();await expect(sheet).toHaveAttribute('data-state','open');if(mode==='top')expect(await wrapper.evaluate(node=>node.matches(':modal'))).toBe(true);
 await page.emulateMedia({reducedMotion:'reduce'});await expect(sheet).toHaveCSS('animation-name','none');await page.evaluate(()=>(window as unknown as {sheetMotionRef:{current:DialogHandle}}).sheetMotionRef.current.close());await expect(sheet).toBeHidden();if(mode==='top')expect(await wrapper.evaluate(node=>!node.matches(':modal')&&!node.matches(':popover-open'))).toBe(true);
});

import {test,expect} from '@playwright/test';
import type {MaterialFluidTopAppBarElement} from '../../src/kit/top-app-bar-elements';

test('Web Top App Bar keeps slotted nodes, fallback, methods and native actions across type changes and reconnect',async({page})=>{
 await page.goto('/#/components/button');await page.evaluate(async()=>{const {defineMaterialFluidTopAppBar}=await import(/* @vite-ignore */ String('/src/kit/elements.tsx'));defineMaterialFluidTopAppBar();const host=document.createElement('mf-top-app-bar');host.id='web-topbar';host.setAttribute('headline','Inbox');host.setAttribute('type','large');host.setAttribute('motion','expressive');host.setAttribute('no-scroll','');host.style.cssText='display:block;position:relative;z-index:200';host.innerHTML='<button slot="leading">Back</button> <button slot="trailing">More</button>';let clicks=0;host.querySelector('button')!.addEventListener('click',()=>{clicks++;Object.assign(window,{barWebClicks:clicks});});document.body.prepend(host);Object.assign(window,{savedBarLeading:host.querySelector('button')});});
 const host=page.locator('#web-topbar'),bar=host.getByRole('banner');await expect(bar.getByRole('heading',{name:'Inbox',level:1})).toBeVisible();await expect(bar).toHaveCSS('height','152px');
 await host.evaluate(async node=>{const api=node as MaterialFluidTopAppBarElement;api.setScrollState(true).setType('medium');await api.updateComplete;});await expect(bar).toHaveCSS('height','64px');
 expect(await host.evaluate(node=>{const api=node as MaterialFluidTopAppBarElement;return api.getLeadingContainer()?.contains((window as unknown as {savedBarLeading:Node}).savedBarLeading);})).toBe(true);
 await host.getByRole('button',{name:'Back',exact:true}).click();expect(await page.evaluate(()=>(window as unknown as {barWebClicks:number}).barWebClicks)).toBe(1);
 await host.evaluate(async node=>{const api=node as MaterialFluidTopAppBarElement;api.setTitle('Sent');await api.updateComplete;node.remove();await new Promise(resolve=>setTimeout(resolve,0));document.body.prepend(node);await api.updateComplete;});await expect(bar.getByRole('heading',{name:'Sent',level:1})).toBeVisible();
 await host.getByRole('button',{name:'Back',exact:true}).click();expect(await page.evaluate(()=>(window as unknown as {barWebClicks:number}).barWebClicks)).toBe(2);
 await host.evaluate(async node=>{const text=document.createElement('span');text.textContent='Custom headline';node.append(text);await new Promise(resolve=>setTimeout(resolve,0));await (node as MaterialFluidTopAppBarElement).updateComplete;});await expect(bar.getByRole('heading',{name:'Custom headline',level:1})).toBeVisible();
 await host.evaluate(node=>(node as MaterialFluidTopAppBarElement).destroy());await expect(bar).toHaveCount(0);
});

test('custom Web Top App Bar follows a late container and honors no-compress/no-scroll',async({page})=>{
 await page.goto('/#/components/button');await page.evaluate(async()=>{const {defineMaterialFluidTopAppBar}=await import(/* @vite-ignore */ String('/src/kit/elements.tsx'));defineMaterialFluidTopAppBar('demo-topbar');const host=document.createElement('demo-topbar');host.id='custom-topbar';host.setAttribute('headline','Container');host.setAttribute('type','large');host.setAttribute('scroll-target','late-web-scroller');host.setAttribute('motion','expressive');document.body.prepend(host);});
 const host=page.locator('#custom-topbar'),bar=host.getByRole('banner');await expect(bar).toHaveCSS('height','152px');
 await page.evaluate(()=>{const target=document.createElement('div');target.id='late-web-scroller';target.style.cssText='height:80px;overflow:auto';target.innerHTML='<div style="height:800px">Scrollable</div>';document.body.append(target);target.scrollTop=100;});await expect(bar).toHaveCSS('height','64px');
 await host.evaluate(async node=>{node.setAttribute('no-compress','');await (node as MaterialFluidTopAppBarElement).updateComplete;});await expect(bar).toHaveCSS('height','152px');
 await host.evaluate(async node=>{node.setAttribute('no-scroll','');await (node as MaterialFluidTopAppBarElement).updateComplete;});await page.locator('#late-web-scroller').evaluate(node=>{node.scrollTop=0;});expect(await host.evaluate(node=>(node as MaterialFluidTopAppBarElement).isScrolled())).toBe(true);
});

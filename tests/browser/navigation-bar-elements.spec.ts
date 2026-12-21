import {test,expect} from '@playwright/test';
import type {MaterialFluidNavigationBarElement} from '../../src/kit/navigation-bar-elements';

test('Web bar keeps live selection, dynamic declarations and quiet setters',async({page})=>{
  await page.goto('/#/components/navigation-bar');
  await page.evaluate(async()=>{
    const {defineMaterialFluidNavigationBar}=await import(/* @vite-ignore */ String('/src/kit/elements.tsx'));
    defineMaterialFluidNavigationBar();
    const host=document.createElement('mf-navigation-bar');host.id='bar-test';host.style.width='680px';
    host.setAttribute('value','home');host.setAttribute('motion','expressive');host.setAttribute('dir','rtl');
    host.innerHTML='<mf-navigation-bar-item value="home" icon="home">Home</mf-navigation-bar-item><mf-navigation-bar-item value="mail" icon="mail">Mail</mf-navigation-bar-item>';
    document.body.prepend(host);await host.updateComplete;
  });
  const bar=page.locator('#bar-test');
  await expect.poll(()=>bar.locator('nav').evaluate(node=>Math.round(node.getBoundingClientRect().width))).toBe(680);
  await expect.poll(()=>bar.locator('.mf-rail-icon').first().evaluate(node=>getComputedStyle(node).position)).toBe('relative');
  await bar.evaluate(node=>{(node as HTMLElement).style.width='320px';});
  await expect.poll(()=>bar.locator('.mf-rail-icon').first().evaluate(node=>getComputedStyle(node).position)).toBe('absolute');
  await expect.poll(()=>bar.locator('.mf-rail-item').first().evaluate(node=>{
    const item=node.getBoundingClientRect(),icon=node.querySelector('.mf-rail-icon')!.getBoundingClientRect(),pill=node.closest('.mf-navigation-bar-items')!.querySelector('.mf-navigation-bar-selection')!.getBoundingClientRect();
    return {icon:Math.abs(icon.x+icon.width/2-item.x-item.width/2),pill:Math.abs(pill.x+pill.width/2-item.x-item.width/2)};
  })).toEqual({icon:expect.closeTo(0,0),pill:expect.closeTo(0,0)});
  await expect(bar.getByRole('button',{name:'Home',exact:true})).toHaveAttribute('aria-current','page');
  await bar.getByRole('button',{name:'Mail',exact:true}).click();
  await bar.evaluate(async(node:MaterialFluidNavigationBarElement)=>{node.defaultValue='home';node.setBadge('mail',true,'Unread');await node.updateComplete;});
  expect(await bar.evaluate((node:MaterialFluidNavigationBarElement)=>node.value)).toBe('mail');
  await bar.evaluate(async(node:MaterialFluidNavigationBarElement)=>{
    const item=document.createElement('mf-navigation-bar-item');item.value='saved';item.icon='star';item.textContent='Saved';node.append(item);
    await new Promise(resolve=>setTimeout(resolve,50));await node.updateComplete;
  });
  await expect(bar.getByRole('button',{name:'Saved',exact:true})).toBeVisible();
  const result=await bar.evaluate(async(node:MaterialFluidNavigationBarElement)=>{
    let changes=0;node.addEventListener('change',()=>changes++);
    node.setActive(null).hide().hide().show();await node.updateComplete;
    return {active:node.getActive(),hidden:node.isHidden(),changes};
  });
  expect(result).toEqual({active:null,hidden:false,changes:0});
  const reconnect=await bar.evaluate(async(node:MaterialFluidNavigationBarElement)=>{
    const parent=node.parentElement!;let notifications=0;node.on('select',()=>notifications++);node.setActive('mail');node.remove();
    await new Promise(resolve=>setTimeout(resolve,20));parent.prepend(node);await node.updateComplete;
    node.querySelector<HTMLButtonElement>('[data-id="home"]')!.click();
    return {value:node.value,notifications};
  });
  expect(reconnect).toEqual({value:'home',notifications:1});
});

test('hide on scroll follows direction and keyboard focus reveals the bar',async({page})=>{
  await page.goto('/#/components/navigation-bar');
  await page.evaluate(async()=>{
    const {defineMaterialFluidNavigationBar}=await import(/* @vite-ignore */ String('/src/kit/elements.tsx'));defineMaterialFluidNavigationBar();
    const host=document.createElement('mf-navigation-bar');host.id='scroll-bar';host.hideOnScroll=true;host.setAttribute('motion','expressive');
    host.innerHTML='<mf-navigation-bar-item value="home" icon="home">Home</mf-navigation-bar-item><mf-navigation-bar-item value="mail" icon="mail">Mail</mf-navigation-bar-item>';
    document.body.prepend(host);await host.updateComplete;
    Object.assign(window,{barScrollPosition:0});
    Object.defineProperty(window,'scrollY',{configurable:true,get:()=> (window as unknown as {barScrollPosition:number}).barScrollPosition});
    window.dispatchEvent(new Event('scroll'));
  });
  const bar=page.locator('#scroll-bar nav');
  const scroll=async(position:number)=>page.evaluate(position=>{Object.assign(window,{barScrollPosition:position});window.dispatchEvent(new Event('scroll'));},position);
  await scroll(9);await expect(bar).not.toHaveAttribute('data-hidden');
  await scroll(30);await expect(bar).toHaveAttribute('data-hidden');
  await bar.getByRole('button',{name:'Home',exact:true}).focus();await expect(bar).not.toHaveAttribute('data-hidden');
  await scroll(60);await expect(bar).toHaveAttribute('data-hidden');
  await scroll(20);await expect(bar).not.toHaveAttribute('data-hidden');
});

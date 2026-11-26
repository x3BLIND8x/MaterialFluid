import {test,expect} from '@playwright/test';

import type {MaterialFluidMenuElement} from '../../src/kit/menu-elements';



test('Web Menu reflects user state, applies attributes quietly and preserves cancellable selection',async({page})=>{

  await page.goto('/#/components/button');await page.evaluate(async()=>{

    const {defineMaterialFluidMenu,defineMaterialFluidSplitButton}=await import(/* @vite-ignore */ String('/src/kit/elements.tsx'));defineMaterialFluidSplitButton();defineMaterialFluidMenu();

    const fixture=document.createElement('div');fixture.id='web-menu-fixture';fixture.style.cssText='position:relative;z-index:200;padding:20px';fixture.innerHTML='<button id="web-menu-opener">Web actions</button><mf-menu anchor="web-menu-opener" aria-label="Web menu" motion="expressive"><mf-menu-item value="copy" shortcut="Ctrl+C">Copy</mf-menu-item><mf-menu-item divider></mf-menu-item><mf-menu-item value="paste">Paste</mf-menu-item></mf-menu>';document.body.prepend(fixture);const host=fixture.querySelector('mf-menu')!;Object.assign(window,{webMenuEvents:[],webMenuStateReads:[]});host.on('open',()=>{(window as unknown as {webMenuStateReads:boolean[]}).webMenuStateReads.push(host.isOpen());}).on('close',()=>{(window as unknown as {webMenuStateReads:boolean[]}).webMenuStateReads.push(host.isOpen());});for(const type of ['open','close','select'])host.addEventListener(type,event=>{(window as unknown as {webMenuEvents:unknown[]}).webMenuEvents.push({type,detail:(event as CustomEvent).detail});if(type==='select')event.preventDefault();});

  });

  const host=page.locator('#web-menu-fixture mf-menu'),opener=page.getByRole('button',{name:'Web actions',exact:true});await expect(opener).toHaveAttribute('aria-haspopup','menu');await opener.click();const menu=page.getByRole('menu',{name:'Web menu',exact:true});await expect(menu).toBeVisible();await expect(host).toHaveAttribute('open','');await menu.getByRole('menuitem',{name:'Copy',exact:true}).click();await expect(menu).toBeVisible();

  await host.evaluate(async node=>{const host=node as MaterialFluidMenuElement;host.open=false;await host.updateComplete;});await expect(menu).toHaveCount(0);expect(await page.evaluate(()=>(window as unknown as {webMenuEvents:unknown[]}).webMenuEvents)).toEqual([{type:'open',detail:{}},{type:'select',detail:{value:'copy'}}]);

  await host.evaluate(async node=>{const host=node as MaterialFluidMenuElement;host.open=true;await host.updateComplete;});await expect(menu).toBeVisible();expect(await page.evaluate(()=>(window as unknown as {webMenuEvents:unknown[]}).webMenuEvents)).toHaveLength(2);await page.keyboard.press('Escape');await expect(menu).toHaveCount(0);await expect(host).not.toHaveAttribute('open');await expect(opener).toBeFocused();

  await host.evaluate(node=>{const host=node as MaterialFluidMenuElement;host.show();host.hide();host.show();});await expect(menu).toBeVisible();expect(await host.evaluate(node=>(node as MaterialFluidMenuElement).isOpen())).toBe(true);expect(await page.evaluate(()=>(window as unknown as {webMenuStateReads:boolean[]}).webMenuStateReads)).toEqual([true,false,true,false,true]);

});



test('Web Menu updates nested declarations, resolves a late anchor and reconnects with its APIs',async({page})=>{

  await page.goto('/#/components/button');await page.evaluate(async()=>{

    const {defineMaterialFluidMenu}=await import(/* @vite-ignore */ String('/src/kit/elements.tsx'));defineMaterialFluidMenu('demo-menu');

    const fixture=document.createElement('div');fixture.id='custom-menu-fixture';fixture.innerHTML='<demo-menu anchor="late-menu-opener" aria-label="Late menu" motion="expressive"><demo-menu-item value="export">Export<demo-menu-item value="pdf">PDF</demo-menu-item></demo-menu-item><demo-menu-item gap></demo-menu-item><demo-menu-item value="copy">Copy</demo-menu-item></demo-menu>';document.body.prepend(fixture);

  });const host=page.locator('#custom-menu-fixture demo-menu');await host.evaluate(async node=>{await (node as MaterialFluidMenuElement).updateComplete;const button=document.createElement('button');button.id='late-menu-opener';button.textContent='Late opener';node.parentElement!.prepend(button);});const opener=page.getByRole('button',{name:'Late opener',exact:true});await expect(opener).toHaveAttribute('aria-haspopup','menu');await opener.click();const menu=page.getByRole('menu',{name:'Late menu',exact:true});await expect(menu).toBeVisible();await expect(menu.locator('.mf-menu-group')).toHaveCount(2);

  await host.evaluate(async node=>{node.querySelector('demo-menu-item[value="copy"]')!.setAttribute('label','Copy link');await new Promise(resolve=>setTimeout(resolve,0));await (node as MaterialFluidMenuElement).updateComplete;});await expect(menu.getByRole('menuitem',{name:'Copy link',exact:true})).toBeVisible();await menu.getByRole('menuitem',{name:'Export',exact:true}).focus();await page.keyboard.press('ArrowRight');await expect(page.getByRole('menuitem',{name:'PDF',exact:true})).toBeVisible();await page.keyboard.press('Escape');await page.keyboard.press('Escape');await expect(menu).toHaveCount(0);

  await host.evaluate(async node=>{const host=node as MaterialFluidMenuElement;host.setSelected('copy');host.remove();await new Promise(resolve=>setTimeout(resolve,0));document.querySelector('#custom-menu-fixture')!.append(host);await host.updateComplete;host.show();});await expect(menu.getByRole('menuitem',{name:'Copy link',exact:true})).toHaveAttribute('aria-current','true');await host.evaluate(node=>(node as MaterialFluidMenuElement).destroy());await expect(menu).toHaveCount(0);

});



test('Web Menu inherits live owner palette and Persian direction from its opener',async({page})=>{
  await page.goto('/#/components/button');await page.evaluate(async()=>{
    const {defineMaterialFluidMenu}=await import(/* @vite-ignore */ String('/src/kit/elements.tsx'));defineMaterialFluidMenu();
    const root=document.createElement('div');root.className='mf-root';root.id='menu-palette-owner';root.lang='fa';root.dir='rtl';root.dataset.theme='dark';root.style.cssText='position:relative;z-index:300;--mf-primary-container:rgb(60, 80, 100);--mf-on-primary-container:rgb(250, 250, 250)';root.innerHTML='<button id="palette-opener">Palette actions</button><mf-menu anchor="palette-opener" color="vibrant" aria-label="Palette menu" motion="expressive"><mf-menu-item value="copy">Copy</mf-menu-item></mf-menu>';document.body.prepend(root);
  });
  await page.getByRole('button',{name:'Palette actions',exact:true}).click();const menu=page.getByRole('menu',{name:'Palette menu',exact:true});await expect(menu).toBeVisible();
  await expect(menu).toHaveCSS('direction','rtl');await expect(menu).toHaveCSS('background-color','rgb(60, 80, 100)');
  await page.locator('#menu-palette-owner').evaluate(node=>(node as HTMLElement).style.setProperty('--mf-primary-container','rgb(70, 90, 110)'));
  await expect(menu).toHaveCSS('background-color','rgb(70, 90, 110)');
});

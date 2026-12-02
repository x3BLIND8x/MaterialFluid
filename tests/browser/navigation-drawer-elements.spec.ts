import {test,expect,type Page} from '@playwright/test';
import type {MaterialFluidNavigationDrawerElement} from '../../src/kit/navigation-drawer-elements';
async function mount(page:Page,modal=false){
  await page.goto('/#/components/navigation-drawer');
  await page.evaluate(async modal=>{
    const {defineMaterialFluidNavigationDrawer}=await import(/* @vite-ignore */ String('/src/kit/elements.tsx'));defineMaterialFluidNavigationDrawer();
    const fixture=document.createElement('div');fixture.id='web-drawer-test';fixture.innerHTML=`<button id="open-web-drawer">Open drawer</button><mf-navigation-drawer value="inbox" headline="Mail" motion="expressive" ${modal?'modal':'open'}><mf-navigation-drawer-item type="section">Folders</mf-navigation-drawer-item><mf-navigation-drawer-item value="inbox" icon="mail" badge="24">Inbox</mf-navigation-drawer-item><mf-navigation-drawer-item type="divider"></mf-navigation-drawer-item><mf-navigation-drawer-item value="saved" icon="star">Saved</mf-navigation-drawer-item></mf-navigation-drawer>`;
    document.body.prepend(fixture);const host=fixture.querySelector('mf-navigation-drawer')!;await host.updateComplete;
    Object.assign(window,{webDrawerEvents:[]});for(const type of ['change','open','close'])host.addEventListener(type,event=>(window as unknown as {webDrawerEvents:unknown[]}).webDrawerEvents.push({type,detail:(event as CustomEvent).detail}));
    fixture.querySelector('#open-web-drawer')!.addEventListener('click',()=>host.show());
  },modal);
  return page.locator('#web-drawer-test');
}
test('Web Drawer retains defaults, live selection, declarations, badges and quiet attributes',async({page})=>{
  const fixture=await mount(page),host=fixture.locator('mf-navigation-drawer');
  await expect(host.getByRole('navigation',{name:'Mail',exact:true})).toBeVisible();await expect(host.getByRole('separator')).toHaveCount(1);
  await host.getByRole('button',{name:'Saved',exact:true}).click();
  await host.evaluate(async(node:MaterialFluidNavigationDrawerElement)=>{node.defaultValue='inbox';node.setBadge('saved','12000');await node.updateComplete;});
  expect(await host.evaluate((node:MaterialFluidNavigationDrawerElement)=>node.value)).toBe('saved');await expect(host.getByRole('button',{name:'Saved, 12000',exact:true})).toHaveAttribute('aria-current','page');
  await host.evaluate(async(node:MaterialFluidNavigationDrawerElement)=>{const item=document.createElement('mf-navigation-drawer-item');item.value='new';item.textContent='New folder';node.append(item);await new Promise(resolve=>setTimeout(resolve,40));await node.updateComplete;});
  await expect(host.getByRole('button',{name:'New folder',exact:true})).toBeVisible();
  await host.evaluate(async(node:MaterialFluidNavigationDrawerElement)=>{node.setActive(null);node.open=false;await node.updateComplete;node.open=true;await node.updateComplete;});
  await expect(host.locator('[aria-current="page"]')).toHaveCount(0);
  expect(await page.evaluate(()=>(window as unknown as {webDrawerEvents:unknown[]}).webDrawerEvents)).toEqual([{type:'change',detail:{value:'saved'}}]);
});
test('Web modal independently blocks Escape/backdrop, reflects close and restores opener',async({page})=>{
  const fixture=await mount(page,true),host=fixture.locator('mf-navigation-drawer');
  await host.evaluate(node=>{node.setAttribute('no-close-on-escape','');node.setAttribute('no-close-on-scrim-click','');});
  const opener=fixture.getByRole('button',{name:'Open drawer',exact:true});await opener.click();
  const dialog=host.getByRole('dialog',{name:'Mail',exact:true});await expect(dialog).toBeVisible();await expect(host).toHaveAttribute('open');
  await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
  await dialog.click({position:{x:900,y:300}});await expect(dialog).toBeVisible();
  await host.evaluate(async(node:MaterialFluidNavigationDrawerElement)=>{node.removeAttribute('no-close-on-escape');await node.updateComplete;});
  await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();await expect(host).not.toHaveAttribute('open');await expect(opener).toBeFocused();
  expect(await page.evaluate(()=>(window as unknown as {webDrawerEvents:unknown[]}).webDrawerEvents)).toEqual([{type:'open',detail:null},{type:'close',detail:null}]);
});
test('custom Drawer tags retain live state and raw subscriptions after reconnect and mode changes',async({page})=>{
  await mount(page);
  const result=await page.evaluate(async()=>{
    const {defineMaterialFluidNavigationDrawer}=await import(/* @vite-ignore */ String('/src/kit/elements.tsx'));defineMaterialFluidNavigationDrawer('test-navigation-drawer');
    const host=document.createElement('test-navigation-drawer') as MaterialFluidNavigationDrawerElement;
    host.innerHTML='<test-navigation-drawer-item value="a">Alpha</test-navigation-drawer-item><test-navigation-drawer-item value="b">Beta</test-navigation-drawer-item>';host.open=true;host.setAttribute('motion','expressive');document.body.prepend(host);await host.updateComplete;
    let selected=0;host.on('select',()=>selected++);host.setActive('b');host.remove();await new Promise(resolve=>setTimeout(resolve,20));document.body.prepend(host);await host.updateComplete;
    const retained=host.value;host.querySelector<HTMLButtonElement>('[data-id="a"]')!.click();
    host.modal=true;host.setAttribute('no-close-on-escape','');await host.updateComplete;
    const event=new Event('cancel',{cancelable:true});host.dialogElement!.dispatchEvent(event);const held=host.isOpen();host.hide();await host.updateComplete;
    const result={retained,selected,value:host.value,held,cancelled:event.defaultPrevented};host.destroy();host.remove();return result;
  });
  expect(result).toEqual({retained:'b',selected:1,value:'a',held:true,cancelled:true});
});
test('all Drawer Web recipes execute the shared adapter',async({page})=>{
  await page.goto('/#/components/navigation-drawer');
  const results=await page.evaluate(async()=>{
    const {drawerPresets,applyDrawerPreset,drawerExampleCode}=await import(/* @vite-ignore */ String('/tests/fixtures/legacy-recipes/navigation-drawer-playground-model.ts'));
    const results=[];
    for(const preset of drawerPresets){const config=applyDrawerPreset(preset),wrapper=document.createElement('div');wrapper.innerHTML=drawerExampleCode(config,'web');document.body.append(wrapper);
      for(const script of wrapper.querySelectorAll('script')){const source=script.textContent!.replace('import "materialfluid/styles.css";','').replaceAll('"materialfluid/elements"',JSON.stringify(location.origin+'/src/kit/elements.tsx'));const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));try{await import(/* @vite-ignore */ url);}finally{URL.revokeObjectURL(url);}}
      const host=wrapper.querySelector('mf-navigation-drawer')!;await host.updateComplete;results.push({preset,value:host.value,count:host.getItems().length,open:host.isOpen(),modal:host.modal});wrapper.remove();await Promise.resolve();
    }return results;
  });
  for(const result of results){expect(result.value,result.preset).toBe('inbox');expect(result.count,result.preset).toBe(result.preset==='sections'?6:3);expect(result.open,result.preset).toBe(result.preset!=='modal');expect(result.modal,result.preset).toBe(result.preset==='modal');}
});

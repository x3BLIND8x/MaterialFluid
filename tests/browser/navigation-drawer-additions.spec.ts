import {test,expect,type Page} from '@playwright/test';
import type {NavigationDrawerHandle} from '../../src/kit/navigation-drawer';
async function mount(page:Page,modal=false,dismissible=true){
  await page.goto('/#/components/navigation-drawer');
  await page.evaluate(async({modal,dismissible})=>{
    const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
    const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
    const {NavigationDrawer,MaterialFluidProvider,Button}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
    const host=document.createElement('div');host.id='drawer-test';document.body.prepend(host);const ref=React.createRef();Object.assign(window,{drawerApi:ref,drawerEvents:[],drawerForwarded:[],drawerOpened:0,drawerOpen:()=>{const state=window as unknown as {drawerOpened:number};state.drawerOpened++;}});
    createRoot(host).render(React.createElement(MaterialFluidProvider,{motion:'expressive'},React.createElement(Button,{onClick:()=>ref.current.open()},'Open drawer'),React.createElement(NavigationDrawer,{ref,variant:modal?'modal':'standard',defaultOpen:!modal,dismissible,onOpen:(window as unknown as {drawerOpen:()=>void}).drawerOpen,headline:'Mail',items:[{type:'section',label:'Folders'},{id:'inbox',label:'Inbox',icon:'mail',badge:'24',active:true},{type:'divider'},{id:'disabled',label:'Unavailable',disabled:true},{id:'saved',label:'Saved',icon:'star'}],on:{click:(event:{event:MouseEvent;originalEvent:MouseEvent;element:HTMLElement})=>(window as unknown as {drawerForwarded:unknown[]}).drawerForwarded.push({type:event.event.type,same:event.event===event.originalEvent,root:event.element.classList.contains("mf-navigation-drawer")}),keydown:(event:{event:KeyboardEvent;originalEvent:KeyboardEvent;element:HTMLElement})=>(window as unknown as {drawerForwarded:unknown[]}).drawerForwarded.push({type:event.event.type,same:event.event===event.originalEvent,root:event.element.classList.contains("mf-navigation-drawer")})},onSelect:(event:{value:string;index:number})=>(window as unknown as {drawerEvents:unknown[]}).drawerEvents.push({value:event.value,index:event.index})})));
  },{modal,dismissible});
  await expect(page.locator('#drawer-test').getByRole('button',{name:'Open drawer',exact:true})).toBeVisible();
  return page.locator('#drawer-test');
}
test('standard drawer uses navigation semantics and shared destination motion/API',async({page})=>{
  const fixture=await mount(page),drawer=fixture.getByRole('navigation',{name:'Mail',exact:true});
  await expect(drawer).toBeVisible();await expect(drawer.getByRole('separator')).toHaveCount(1);
  const inbox=drawer.getByRole('button',{name:'Inbox, 24',exact:true});await inbox.focus();await page.keyboard.press('ArrowDown');await expect(drawer.getByRole('button',{name:'Saved',exact:true})).toBeFocused();await expect(inbox).toHaveAttribute('aria-current','page');
  await page.keyboard.press('Enter');expect(await page.evaluate(()=>(window as unknown as {drawerEvents:unknown[]}).drawerEvents)).toEqual([{value:'saved',index:2}]);
  const forwarded=await page.evaluate(()=>(window as unknown as {drawerForwarded:{type:string;same:boolean;root:boolean}[]}).drawerForwarded);
  expect(forwarded.some(event=>event.type==='click')).toBe(true);expect(forwarded.some(event=>event.type==='keydown')).toBe(true);expect(forwarded.every(event=>event.same&&event.root)).toBe(true);
  await page.evaluate(()=>{const api=(window as unknown as {drawerApi:{current:NavigationDrawerHandle}}).drawerApi.current;api.setActive('inbox').setBadge('inbox','12000').setHeadline('Folders');});
  await expect(fixture.getByRole('button',{name:'Inbox, 12000',exact:true})).toHaveAttribute('aria-current','page');
  expect(await fixture.locator('.mf-navigation-drawer').evaluate(node=>{const api=node as NavigationDrawerHandle;return {native:api instanceof HTMLElement,headline:api.getHeadline(),active:api.getValue()};})).toEqual({native:true,headline:'Folders',active:'inbox'});
  expect(await page.evaluate(()=>{const state=window as unknown as {drawerApi:{current:NavigationDrawerHandle};drawerOpen:()=>void;drawerOpened:number};state.drawerApi.current.off('open',state.drawerOpen).close().open();return state.drawerOpened;})).toBe(0);
});
test('modal drawer traps focus, locks scrolling, respects dismissibility and restores opener',async({page})=>{
  const fixture=await mount(page,true,false),opener=fixture.getByRole('button',{name:'Open drawer',exact:true});await opener.click();
  const dialog=fixture.getByRole('dialog',{name:'Mail',exact:true});await expect(dialog).toBeVisible();expect(await dialog.evaluate(node=>node.matches(':modal'))).toBe(true);
  await expect(dialog.getByRole('button',{name:'Inbox, 24',exact:true})).toBeFocused();expect(await page.evaluate(()=>document.body.style.overflow)).toBe('hidden');
  await page.keyboard.press('Escape');await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
  await page.keyboard.press('Shift+Tab');await expect(dialog.getByRole('button',{name:'Saved',exact:true})).toBeFocused();
  await page.evaluate(()=>(window as unknown as {drawerApi:{current:NavigationDrawerHandle}}).drawerApi.current.close());
  await expect(dialog).not.toBeVisible();await expect(opener).toBeFocused();expect(await page.evaluate(()=>document.body.style.overflow)).not.toBe('hidden');
});

test('drawer shares rail motion and scrim while releasing background interaction during exit',async({page})=>{
 const fixture=await mount(page,true),opener=fixture.getByRole('button',{name:'Open drawer',exact:true});
 await fixture.evaluate(node=>{const button=document.createElement('button');button.textContent='Background action';button.style.cssText='position:fixed;right:16px;bottom:16px;z-index:9999';button.onclick=()=>{button.dataset.duringExit=String(node.querySelector('dialog')!.matches(':popover-open'));};node.append(button);});
 await opener.click();const dialog=fixture.locator('dialog'),sheet=dialog.locator('.mf-navigation-drawer-sheet');
 await expect(sheet).toHaveCSS('animation-name','mf-navigation-modal-enter');
 expect(await dialog.evaluate(node=>getComputedStyle(node,'::backdrop').backgroundColor)).toBe('rgba(0, 0, 0, 0.32)');
 await page.keyboard.press('Escape');await expect(dialog).toHaveAttribute('data-closing','true');
 expect(await dialog.evaluate(node=>node.matches(':popover-open')&&!node.matches(':modal'))).toBe(true);
 await expect(sheet).toHaveCSS('animation-name','mf-navigation-modal-exit');await expect(opener).toBeFocused();
 const background=fixture.getByRole('button',{name:'Background action',exact:true});await background.click();await expect(background).toBeFocused();await expect(background).toHaveAttribute('data-during-exit','true');
 await opener.click();expect(await dialog.evaluate(node=>node.matches(':modal'))).toBe(true);
 const directions=await fixture.locator('.mf-navigation-drawer').evaluate(node=>{const root=node as HTMLElement,values=[];for(const dir of ['ltr','rtl'])for(const position of ['start','end']){root.dir=dir;root.dataset.position=position;values.push(getComputedStyle(root).getPropertyValue('--mf-navigation-modal-offset').trim());}return values;});
 expect(directions).toEqual(['-24px','24px','24px','-24px']);
 await page.emulateMedia({reducedMotion:'reduce'});await expect(sheet).toHaveCSS('animation-name','none');await page.keyboard.press('Escape');
 expect(await dialog.evaluate(node=>!(node as HTMLDialogElement).open&&!node.matches(':popover-open'))).toBe(true);
});

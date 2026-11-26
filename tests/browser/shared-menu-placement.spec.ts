import {test,expect} from '@playwright/test';
import type {Root} from 'react-dom/client';

for(const kind of ['Menu','Select','Combobox','MultiSelect','SplitButton','Chip'])test(`${kind} forwards shared automatic placement and top layer`,async({page})=>{
 await page.setViewportSize({width:1100,height:700});await page.goto('/#/components/button');
 for(const automatic of [true,false]){
  await page.evaluate(async({kind,automatic})=>{
   const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
   const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
   const kit=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
   (window as unknown as {placementRoot?:Root}).placementRoot?.unmount();document.querySelector('#placement-fixture')?.remove();
   const host=document.createElement('div');host.id='placement-fixture';host.style.cssText='position:fixed;bottom:12px;left:20px;width:260px;z-index:9999';document.body.append(host);
   const items=[{id:'one',label:'One'},{id:'two',label:'Two'}],placement={autoFlip:automatic,layer:automatic?'top':undefined};
   const props=kind==='Menu'?{trigger:React.createElement(kit.Button,null,'Open menu'),items}:kind==='Select'?{label:'Pick',options:items.map(item=>({id:item.id,text:item.label}))}:kind==='Combobox'||kind==='MultiSelect'?{label:'Pick',options:items.map(item=>({value:item.id,label:item.label}))}:kind==='SplitButton'?{text:'Save',trailingLabel:'More',items}:{label:'Filter',type:'filter',trailingMenu:true,menuItems:items};
   const root=createRoot(host);(window as unknown as {placementRoot?:Root}).placementRoot=root;
   root.render(React.createElement(kit.MaterialFluidProvider,null,React.createElement(kit[kind],{...props,...placement})));
  },{kind,automatic});
  const host=page.locator('#placement-fixture');
  const trigger=kind==='Combobox'?host.getByRole('combobox'):kind==='MultiSelect'?host.getByRole('button',{name:'Pick: Choose options',exact:true}):kind==='Select'?host.getByRole('combobox'):kind==='SplitButton'?host.getByRole('button',{name:'More',exact:true}):kind==='Chip'?host.getByRole('button',{name:'Filter options',exact:true}):host.getByRole('button',{name:'Open menu',exact:true});
  await trigger.click();
  const surface=page.locator('[data-radix-popper-content-wrapper] > .mf-menu-surface');await expect(surface).toHaveCount(1);
  await expect(surface).toHaveAttribute('data-side',automatic?'top':'bottom');
  expect(await surface.evaluate(node=>!!node.closest(':popover-open'))).toBe(automatic);
 }
});

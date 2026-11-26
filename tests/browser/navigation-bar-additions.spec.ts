import {test,expect} from '@playwright/test';
import type {NavigationBarHandle} from '../../src/kit/navigation-bar';
test('Navigation Bar selection and focus are independent',async({page})=>{
  await page.goto('/#/components/navigation-bar');
  const preview=page.locator('.demo-primary');
  await expect(preview.locator('nav')).toBeVisible();
  const items=preview.locator('[data-id]');await expect(items).toHaveCount(3);
  await items.first().focus();await page.keyboard.press('ArrowRight');await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press('Enter');await expect(items.nth(1)).toHaveAttribute('aria-current','page');
});

test('React bar exposes native API, source events and quiet destination mutations',async({page})=>{
  await page.goto('/#/components/navigation-bar');
  await page.evaluate(async()=>{
    const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
    const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
    const {NavigationBar,MaterialFluidProvider}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
    const host=document.createElement('div');host.id='bar-api';document.body.prepend(host);
    const ref=React.createRef();Object.assign(window,{barApi:ref,barEvents:[]});
    const onSelect=(event:{value:string;originalEvent:MouseEvent})=>{event.originalEvent.preventDefault();(window as unknown as {barEvents:string[]}).barEvents.push(event.value);};Object.assign(window,{barSelect:onSelect});
    createRoot(host).render(React.createElement(MaterialFluidProvider,{motion:'expressive'},React.createElement(NavigationBar,{ref,ariaLabel:'Destinations',items:[{id:'home',label:'Home',icon:'home',active:true},{id:'off',label:'Disabled',disabled:true},{id:'mail',label:'Mail',href:'#mail',icon:'mail'}],onSelect})));
  });
  const bar=page.locator('#bar-api nav');await expect(bar).toBeVisible();
  await bar.getByRole('link',{name:'Mail',exact:true}).click({modifiers:['Control']});
  await expect(bar.getByRole('button',{name:'Home',exact:true})).toHaveAttribute('aria-current','page');
  await bar.getByRole('link',{name:'Mail',exact:true}).click();
  const result=await page.evaluate(()=>{
    const api=(window as unknown as {barApi:{current:NavigationBarHandle}}).barApi.current;
    api.setActive('home').setActive('off').setBadge('home',12,'Unread');
    const current=api.getActive(),copy=api.getItems();copy[0].label='Mutation';
    const classes=[api.getClass('navigation-bar'),api.getClass('navigation-bar__items'),api.getClass('navigation-bar__item')];
    api.setActive(null);
    return {native:api instanceof HTMLElement,element:api.element===api,current,label:api.getItems()[0].label,cleared:api.getValue(),events:(window as unknown as {barEvents:string[]}).barEvents,classes};
  });
  expect(result).toEqual({native:true,element:true,current:'home',label:'Home',cleared:null,events:['mail'],classes:['mf-navigation-bar','mf-navigation-bar-items','mf-rail-item']});
  await expect(bar.getByRole('button',{name:'Home, Unread',exact:true})).not.toHaveAttribute('aria-current');
  await page.evaluate(()=>{
    const state=window as unknown as {barApi:{current:NavigationBarHandle};barSelect:(event:import('../../src/kit/navigation-bar-state').NavigationBarSelectEvent)=>void};
    state.barApi.current.off('select',state.barSelect);
  });
  await bar.getByRole('button',{name:'Home, Unread',exact:true}).click();
  expect(await page.evaluate(()=>(window as unknown as {barEvents:string[]}).barEvents)).toEqual(['mail']);
});

import {test,expect} from '@playwright/test';
import type {MaterialFluidTabsElement} from '../../src/kit/tabs-elements';

test('Web Tabs keeps live values, native focus and handles while declarations change',async({page})=>{
  await page.goto('/#/components/tabs');
  await page.evaluate(async()=>{
    const {defineMaterialFluidTabs}=await import(/* @vite-ignore */ String('/src/kit/elements.tsx'));defineMaterialFluidTabs();
    const host=document.createElement('mf-tabs');host.id='web-views';host.setAttribute('value','one');host.setAttribute('aria-label','Views');host.setAttribute('motion','expressive');
    host.innerHTML='<mf-tab value="one">First</mf-tab><mf-tab value="two" badge="3">Second</mf-tab><mf-tab value="off" disabled>Unavailable</mf-tab>';
    document.body.prepend(host);Object.assign(window,{webTabsChanges:[]});host.addEventListener('change',event=>(window as unknown as {webTabsChanges:unknown[]}).webTabsChanges.push({value:(event as CustomEvent).detail.value,tab:(event as CustomEvent).detail.tab.getValue()}));
  });
  const host=page.locator('#web-views'),first=host.getByRole('tab',{name:'First',exact:true}),second=host.getByRole('tab',{name:'Second, 3',exact:true});
  await expect(first).toHaveAttribute('aria-selected','true');await second.click();await expect(second).toHaveAttribute('aria-selected','true');
  await host.evaluate(async node=>{const element=node as MaterialFluidTabsElement;element.defaultValue='one';await element.updateComplete;});
  await expect(second).toHaveAttribute('aria-selected','true');
  await second.focus();
  await host.evaluate(async node=>{const declaration=node.querySelector('mf-tab[value="two"]')!;declaration.setAttribute('label','Updated');declaration.setAttribute('badge','8');await new Promise(resolve=>setTimeout(resolve,0));await (node as MaterialFluidTabsElement).updateComplete;});
  const updated=host.getByRole('tab',{name:'Updated, 8',exact:true});await expect(updated).toBeFocused();await expect(updated).toHaveAttribute('aria-selected','true');
  await host.evaluate(async node=>{node.insertBefore(node.querySelector('mf-tab[value="two"]')!,node.firstChild);await new Promise(resolve=>setTimeout(resolve,0));await (node as MaterialFluidTabsElement).updateComplete;});
  await expect(updated).toBeFocused();await expect(host.getByRole('tab').first()).toHaveText('Updated8');
  expect(await page.evaluate(()=>(window as unknown as {webTabsChanges:unknown[]}).webTabsChanges)).toEqual([{value:'two',tab:'two'}]);
  await host.evaluate(async node=>{const element=node as MaterialFluidTabsElement;element.setActiveTab('off');element.getTabs()[0].setText('Saved label');element.remove();await new Promise(resolve=>setTimeout(resolve,0));document.body.prepend(element);await element.updateComplete;});
  await expect(host.getByRole('tab',{name:'Unavailable',exact:true})).toHaveAttribute('aria-selected','true');await expect(host.getByRole('tab',{name:'Saved label, 8',exact:true})).toBeVisible();
  await host.evaluate(node=>(node as MaterialFluidTabsElement).setActiveTab('unknown'));await expect(host.locator('[aria-selected="true"]')).toHaveCount(0);
});

test('custom Web tag uses the shared API, source manual keyboard and independent indicator',async({page})=>{
  await page.goto('/#/components/tabs');
  await page.evaluate(async()=>{
    const {defineMaterialFluidTabs}=await import(/* @vite-ignore */ String('/src/kit/elements.tsx'));defineMaterialFluidTabs('demo-tabs');
    const host=document.createElement('demo-tabs');host.id='custom-views';host.setAttribute('motion','expressive');host.setAttribute('dir','rtl');host.innerHTML='<demo-tab value="one">One</demo-tab><demo-tab value="off" disabled>Off</demo-tab><demo-tab value="two">Two</demo-tab>';document.body.prepend(host);
  });
  const host=page.locator('#custom-views'),one=host.getByRole('tab',{name:'One',exact:true}),two=host.getByRole('tab',{name:'Two',exact:true});
  await expect(one).toBeVisible();await expect(host.locator('[aria-selected="true"]')).toHaveCount(0);await one.focus();await page.keyboard.press('ArrowLeft');await expect(two).toBeFocused();await expect(host.locator('[aria-selected="true"]')).toHaveCount(0);await page.keyboard.press('Enter');await expect(two).toHaveAttribute('aria-selected','true');
  await host.evaluate(node=>{const element=node as MaterialFluidTabsElement;element.getIndicator()!.hide();element.addTab({value:'three',text:'Three'});});await expect(host.locator('[data-mf-tabs-indicator]')).toHaveCSS('opacity','0');await expect(host.getByRole('tab',{name:'Three',exact:true})).toBeVisible();
  await host.evaluate(async node=>{const element=node as MaterialFluidTabsElement;element.variant='ghost';await element.updateComplete;});await expect(host.getByRole('tab')).toHaveCount(4);await expect(two).toHaveAttribute('aria-selected','true');
  await host.evaluate(node=>(node as MaterialFluidTabsElement).destroy());await expect(host.getByRole('tab')).toHaveCount(0);
});

import {test,expect} from '@playwright/test';
import type {TabsHandle} from '../../src/kit/tabs-api';
test('source Tabs supports manual focus, quiet APIs, dynamic tabs and badges',async({page})=>{
  await page.goto('/#/components/tabs');
  await page.evaluate(async()=>{
    const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
    const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
    const {Tabs,MaterialFluidProvider}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
    const host=document.createElement('div');host.id='tabs-source-test';document.body.prepend(host);const ref=React.createRef();Object.assign(window,{tabsApi:ref,tabsChanges:[]});
    createRoot(host).render(React.createElement(MaterialFluidProvider,{motion:'expressive'},React.createElement(Tabs,{ref,variant:'primary',ariaLabel:'Views',tabs:[{value:'flights',text:'Flights',content:'Flights panel'},{value:'off',text:'Disabled',disabled:true,content:'Disabled panel'},{value:'trips',text:'Trips',badge:3,content:'Trips panel'}],on:{change:(event:{value:string;tab:{getValue():string}})=>(window as unknown as {tabsChanges:unknown[]}).tabsChanges.push({value:event.value,tab:event.tab.getValue()})}})));
  });
  const fixture=page.locator('#tabs-source-test'),tabs=fixture.getByRole('tab');await expect(tabs).toHaveCount(3);await expect(fixture.locator('[aria-selected="true"]')).toHaveCount(0);
  await tabs.first().focus();await page.keyboard.press('ArrowRight');await expect(tabs.nth(2)).toBeFocused();await expect(fixture.locator('[aria-selected="true"]')).toHaveCount(0);
  await page.keyboard.press('Enter');await expect(tabs.nth(2)).toHaveAttribute('aria-selected','true');await expect(fixture.getByRole('tabpanel')).toHaveText('Trips panel');
  expect(await page.evaluate(()=>(window as unknown as {tabsChanges:unknown[]}).tabsChanges)).toEqual([{value:'trips',tab:'trips'}]);
  await page.evaluate(()=>{const api=(window as unknown as {tabsApi:{current:TabsHandle}}).tabsApi.current;api.setActiveTab('off');api.getTabs()[0].setBadge('New').setText('Air travel');api.addTab({value:'stays',text:'Stays',content:'Stays panel'});});
  await expect(fixture.getByRole('tab',{name:'Disabled',exact:true})).toHaveAttribute('aria-selected','true');await expect(fixture.getByRole('tab',{name:'Air travel, New',exact:true})).toBeVisible();await expect(fixture.getByRole('tab',{name:'Stays',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>(window as unknown as {tabsChanges:unknown[]}).tabsChanges)).toHaveLength(1);
  await fixture.getByRole('tab',{name:'Stays',exact:true}).click();await expect(fixture.getByRole('tabpanel')).toHaveText('Stays panel');
  const events=await page.evaluate(()=>{
    const api=(window as unknown as {tabsApi:{current:TabsHandle}}).tabsApi.current,tab=api.getTabs()[0],seen:{type:string;native:boolean}[]=[];
    const focus=(event:FocusEvent)=>seen.push({type:event.type,native:event instanceof FocusEvent}),click=(event:{event:MouseEvent;originalEvent:MouseEvent;element:HTMLElement})=>seen.push({type:event.event.type,native:event.event===event.originalEvent&&event.element===tab.element});
    tab.on('focus',focus).on('blur',focus).on('click',click);tab.element.focus();api.getTabs()[3].element.focus();tab.element.click();tab.off('focus',focus).off('blur',focus).off('click',click);tab.element.click();return seen;
  });
  expect(events).toEqual([{type:'focus',native:true},{type:'blur',native:true},{type:'click',native:true}]);
  await page.evaluate(()=>{const api=(window as unknown as {tabsApi:{current:TabsHandle}}).tabsApi.current;api.getIndicator().hide();});
  await expect(fixture.locator('[data-mf-tabs-indicator]')).toHaveCSS('opacity','0');
  await page.evaluate(()=>{const api=(window as unknown as {tabsApi:{current:TabsHandle}}).tabsApi.current;api.getIndicator().show();api.getIndicator().setColor('rgb(128, 0, 0)');api.getIndicator().moveToTab(api.getTabs()[2],true);api.getIndicator().update();api.getTabs()[0].getBadgeComponent()!.hide();});
  await expect(fixture.locator('[data-mf-tabs-indicator]')).toHaveCSS('opacity','1');await expect(fixture.locator('[data-mf-tabs-indicator]')).toHaveCSS('height','3px');await expect(fixture.locator('[data-mf-tabs-indicator]')).toHaveCSS('background-color','rgb(128, 0, 0)');
  expect(await page.evaluate(()=>{const api=(window as unknown as {tabsApi:{current:TabsHandle}}).tabsApi.current;return {value:api.getValue(),badgeVisible:api.getTabs()[0].getBadgeComponent()!.isVisible(),target:api.getTabs()[2].element.contains(api.getIndicator().element)};})).toEqual({value:'flights',badgeVisible:false,target:true});
  await page.evaluate(()=>{const api=(window as unknown as {tabsApi:{current:TabsHandle}}).tabsApi.current;api.getTabs()[0].getBadgeComponent()!.setContent(7).show();api.getTabs()[0].button.setText('Air');api.getTabs()[0].updateLayoutStyle();});
  await expect(fixture.getByRole('tab',{name:'Air, 7',exact:true})).toBeVisible();
  await page.evaluate(()=>{const api=(window as unknown as {tabsApi:{current:TabsHandle}}).tabsApi.current;api.getTabs()[0].getBadgeComponent()!.setLabel(1250).setMax(99).setColor('primary').setPosition('bottom-left');});
  await expect(fixture.getByRole('tab',{name:'Air, 99+',exact:true})).toBeVisible();await expect(tabs.first().locator('.mf-tab-badge')).toHaveAttribute('data-badge-position','bottom-left');
  await page.evaluate(()=>{const api=(window as unknown as {tabsApi:{current:TabsHandle}}).tabsApi.current;api.getTabs()[0].getBadgeComponent()!.setVariant('small').setContent(0).toggle(false).toggle(true);});
  await expect(tabs.first().locator('.mf-tab-badge')).toHaveAttribute('data-presentation','dot');await expect(tabs.first().locator('.mf-tab-badge')).toBeVisible();
});
test('legacy Tabs keeps the showcase configuration and documentation panels working',async({page})=>{
  await page.goto('/#/components/button');await expect(page.locator('#example-presets')).toBeVisible();
  await page.getByRole('tab',{name:'Documentation',exact:true}).click();await expect(page.locator('.props-table')).toBeVisible();
  await page.getByRole('tab',{name:'Configuration',exact:true}).click();await expect(page.locator('#example-presets')).toBeVisible();
});
test('primary and explicit indicator geometry follow the source API',async({page})=>{
  await page.goto('/#/components/tabs');
  await page.evaluate(async()=>{
    const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
    const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
    const {Tabs,MaterialFluidProvider}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
    const host=document.createElement('div');host.id='tabs-geometry-test';document.body.prepend(host);
    createRoot(host).render(React.createElement(MaterialFluidProvider,{motion:'expressive'},...['primary','custom'].map(variant=>React.createElement(Tabs,{key:variant,ariaLabel:variant,variant:'primary',indicator:variant==='custom'?{height:5,widthStrategy:'fixed',fixedWidth:44}:undefined,tabs:[{value:'a',text:'Related content',state:'active'},{value:'b',text:'Other view'}]}))));
  });
  const fixture=page.locator('#tabs-geometry-test'),primary=fixture.getByRole('tablist',{name:'primary',exact:true}),custom=fixture.getByRole('tablist',{name:'custom',exact:true});
  await expect(primary.locator('[data-mf-tabs-indicator]')).toHaveCSS('height','3px');await expect(custom.locator('[data-mf-tabs-indicator]')).toHaveCSS('height','5px');await expect(custom.locator('[data-mf-tabs-indicator]')).toHaveCSS('width','44px');
});

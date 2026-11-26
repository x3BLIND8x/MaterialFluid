import {test,expect} from '@playwright/test';

for(const config of [{locale:'en',theme:'light',width:1440},{locale:'fa',theme:'dark',width:390}])test(`large collection windows ${config.locale} ${config.theme}`,async({page})=>{
 await page.setViewportSize({width:config.width,height:900});
 await page.goto('/#/components/list');
 await page.evaluate(async config=>{
  const reactModule=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react.js'));
  const React=reactModule.default??reactModule;
  const client=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom_client.js'));
  const {createRoot}=client.default??client;
  const {MaterialFluidProvider,List,Tree,Select,Search}=await import(/* @vite-ignore */String('/src/kit/index.ts'));
  const host=document.createElement('div');host.id='window-fixture';host.style.cssText='position:relative;min-height:100vh';document.getElementById('root')?.setAttribute('hidden','');document.body.append(host);
  createRoot(host).render(React.createElement(MaterialFluidProvider,{locale:config.locale,theme:config.theme,motion:'expressive'},
   React.createElement('div',{},
    React.createElement(List,{virtualized:true,ariaLabel:'Large list',items:Array.from({length:10000},(_,i)=>({id:String(i),headline:`List ${i}`}))}),
    React.createElement(Tree,{virtualized:true,label:'Large tree',showExpandControls:false,items:Array.from({length:10000},(_,i)=>({value:String(i),label:`Tree ${i}`}))}),
    React.createElement(Select,{virtualized:true,label:'Large select',options:Array.from({length:10000},(_,i)=>({id:String(i),text:`Option ${i}`}))}),
    React.createElement(Search,{virtualized:true,label:'Large search',suggestions:Array.from({length:10000},(_,i)=>({text:`Suggestion ${i}`}))})
   )));
 },config);
 const fixture=page.locator('#window-fixture');
 await expect(fixture.locator('[data-list-id]').first()).toBeVisible();
 expect(await fixture.locator('[data-list-id]').count()).toBeLessThan(40);
 const listFirst=fixture.locator('[data-list-primary]').first();await listFirst.focus();await listFirst.press('End');
 await expect(fixture.getByRole('button',{name:'List 9999',exact:true})).toBeFocused();
 expect(await fixture.locator('[data-list-id]').count()).toBeLessThan(40);
 const treeFirst=fixture.getByRole('treeitem',{name:'Tree 0',exact:true});await treeFirst.focus();await treeFirst.press('End');
 await expect(fixture.getByRole('treeitem',{name:'Tree 9999',exact:true})).toBeFocused();
 expect(await fixture.getByRole('treeitem').count()).toBeLessThan(40);
 const select=fixture.getByRole('combobox',{name:'Large select',exact:true});await select.click();await select.press('End');
 await expect(page.getByRole('option',{name:'Option 9999',exact:true})).toBeVisible();
 expect(await page.locator('.mf-select-viewport [role="option"]').count()).toBeLessThan(40);
 await select.press('Enter');await expect(select).toContainText('Option 9999');
 const search=fixture.getByRole('combobox',{name:'Large search',exact:true});await search.click();await search.press('ArrowDown');
 await expect(page.locator('.mf-search-suggestions [role="option"]').first()).toBeVisible();
 expect(await page.locator('.mf-search-suggestions [role="option"]').count()).toBeLessThan(40);
 await page.screenshot({path:`reports/optimization-implementation-2026-11-16/window-${config.locale}.png`});
});

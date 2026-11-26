import {test,expect,type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
async function mount(page:Page,locale='en',theme='light') {
  await page.goto('/#/components/button');
  await page.evaluate(async({locale,theme})=>{
    const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
    const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
    const {MaterialFluidProvider,Menu,Button,Select,Search}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
    const node=document.createElement('div');node.id='menu-fixture';node.style.cssText='width:min(420px,calc(100vw - 32px));margin:16px';document.body.prepend(node);
    createRoot(node).render(React.createElement(MaterialFluidProvider,{locale,theme,motion:'expressive'},
      React.createElement('div',{style:{display:'flex',flexDirection:'column',gap:20,padding:16}},
        React.createElement(Menu,{label:'Document actions',trigger:React.createElement(Button,null,'Open menu'),items:[{id:'edit',label:'Edit',icon:'edit_note',shortcut:'Ctrl+E'},{id:'copy',label:'Copy link',icon:'copy',supportingText:'Anyone with the link'},{id:'divider',kind:'separator',label:''},{id:'more',label:'More',items:[{id:'rename',label:'Rename'}]},{id:'delete',label:'Delete',disabled:true,destructive:true}]}),
        React.createElement(Select,{label:'Destination',defaultValue:'inbox',options:[{id:'inbox',text:'Inbox',icon:'mail'},{id:'sent',text:'Sent',icon:'send'},{id:'saved',text:'Saved',icon:'star'}]}),
        React.createElement(Search,{label:'Find',suggestions:[{text:'Library',supportingText:'Books and study',icon:'search'},{text:'Museum',supportingText:'Arts and history',icon:'star'}]}))));
  },{locale,theme});
  await expect(page.locator('#menu-fixture').getByRole('button',{name:'Open menu',exact:true})).toBeVisible();
  return page.locator('#menu-fixture');
}

test('menu anchor stays fixed while its shared Button releases a press',async({page})=>{
  const fixture=await mount(page),button=fixture.getByRole('button',{name:'Open menu',exact:true});
  const resting=await button.boundingBox();
  await button.hover();await page.mouse.down();await page.waitForTimeout(100);
  const recording=page.evaluate(()=>new Promise<{x:number;y:number;scale:number}[]>(resolve=>{
    const samples:{x:number;y:number;scale:number}[]=[],start=performance.now();
    const sample=()=>{
      const button=document.querySelector<HTMLElement>('#menu-fixture .mf-menu-opener button');
      const menu=document.querySelector<HTMLElement>('[role="menu"][aria-label="Document actions"]');
      const wrapper=menu?.closest<HTMLElement>('[data-radix-popper-content-wrapper]');
      if(button&&wrapper&&wrapper.style.transform&&!wrapper.style.transform.includes('-200%')){
        const rect=wrapper.getBoundingClientRect(),transform=getComputedStyle(button).transform;
        samples.push({x:rect.x,y:rect.y,scale:transform==='none'?1:new DOMMatrixReadOnly(transform).a});
      }
      if(performance.now()-start<600)requestAnimationFrame(sample);else resolve(samples);
    };requestAnimationFrame(sample);
  }));
  await page.mouse.up();const samples=await recording;
  expect(samples.length).toBeGreaterThan(5);
  expect(samples.some(sample=>Math.abs(sample.scale-1)>.001)).toBe(true);
  for(const sample of samples){
    expect(Math.abs(sample.x-resting!.x)).toBeLessThan(1);
    expect(Math.abs(sample.y-(resting!.y+resting!.height+4))).toBeLessThan(1);
  }
  await page.keyboard.press('Escape');await expect(button).toBeFocused();
});

test('standard menu rows align icons, labels and shortcuts and share surface motion',async({page})=>{
  const fixture=await mount(page);await fixture.getByRole('button',{name:'Open menu',exact:true}).click();
  const menu=page.getByRole('menu',{name:'Document actions',exact:true});await expect(menu).toBeVisible();
  const edit=menu.getByRole('menuitem',{name:'Edit',exact:true}),copy=menu.getByRole('menuitem',{name:'Copy link Anyone with the link',exact:true});
  await expect(edit.locator('.mf-menu-shortcut')).toHaveText('Ctrl+E');
  const label=await edit.locator('.mf-menu-text').boundingBox(),second=await copy.locator('.mf-menu-text').boundingBox();expect(Math.abs(label!.x-second!.x)).toBeLessThan(1);
  expect(await menu.evaluate(element=>getComputedStyle(element).transform)).toBe('none');
  expect(await menu.locator('.mf-menu-body').evaluate(element=>getComputedStyle(element).paddingTop)).toBe('8px');
  await edit.focus();await page.keyboard.press('ArrowDown');await expect(copy).toBeFocused();
  await menu.getByRole('menuitem',{name:'More',exact:true}).focus();await page.keyboard.press('ArrowRight');
  const rename=page.getByRole('menuitem',{name:'Rename',exact:true});await expect(rename).toBeVisible();
  await page.keyboard.press('Escape');await expect(rename).toHaveCount(0);
  await page.keyboard.press('Escape');await expect(menu).toHaveCount(0);await expect(fixture.getByRole('button',{name:'Open menu',exact:true})).toBeFocused();
});

test('Select uses an independent standard option surface with no stagger or merged field',async({page})=>{
  const fixture=await mount(page),trigger=fixture.getByRole('combobox',{name:'Destination',exact:true});await trigger.click();
  const list=page.getByRole('listbox',{name:'Destination',exact:true});await expect(list).toBeVisible();
  expect(await list.evaluate(element=>getComputedStyle(element).gap)).toBe('0px');
  expect(await list.getByRole('option').first().evaluate(element=>getComputedStyle(element).animationName)).toBe('none');
  expect(await trigger.evaluate(element=>getComputedStyle(element).borderTopColor)).not.toBe('rgba(0, 0, 0, 0)');
  await trigger.press('ArrowDown');await trigger.press('Enter');await expect(trigger).toContainText('Sent');
});

for(const config of [{locale:'en',theme:'light',width:1440},{locale:'fa',theme:'dark',width:390}]) test(`standard menu visual ${config.locale} ${config.width}`,async({page})=>{
  await page.setViewportSize({width:config.width,height:900});const fixture=await mount(page,config.locale,config.theme);
  await fixture.getByRole('button',{name:'Open menu',exact:true}).click();const menu=page.getByRole('menu',{name:'Document actions',exact:true});await expect(menu).toBeVisible();
  await expect(menu).toHaveCSS('height',/px$/);await page.waitForTimeout(600);
  expect((await new AxeBuilder({page}).include('[role=menu]').analyze()).violations).toEqual([]);
  await menu.screenshot({path:`reports/menu-refinement-2026-11-11/menu-${config.locale}-${config.width}.png`});
  await page.keyboard.press('Escape');const search=fixture.getByRole('combobox',{name:'Find',exact:true});await search.focus();
  await expect(fixture.locator('.mf-search-surface')).not.toHaveAttribute('data-surface-motion','true');
  await fixture.locator('.mf-search-surface').screenshot({path:`reports/menu-refinement-2026-11-11/search-${config.locale}-${config.width}.png`});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

import {test,expect} from '@playwright/test';
import type {TopAppBarHandle} from '../../src/kit/top-app-bar';

test('Top App Bar source API preserves containers, native actions and quiet setters through all layouts',async({page})=>{
  await page.goto('/#/components/button');await page.evaluate(async()=>{
    const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));const {MaterialFluidProvider,TopAppBar,IconButton}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
    const host=document.createElement('div');host.id='topbar-fixture';host.style.cssText='position:relative;z-index:200;padding:16px;max-width:600px';document.body.prepend(host);const ref=React.createRef();Object.assign(window,{barRef:ref,barScroll:[]});
    createRoot(host).render(React.createElement(MaterialFluidProvider,{motion:'expressive'},React.createElement(TopAppBar,{ref,type:'large',headline:'Messages','aria-label':'Messages navigation',leading:React.createElement(IconButton,{ariaLabel:'Back',icon:'arrow_back'}),actions:React.createElement(IconButton,{ariaLabel:'Search messages',icon:'search'}),onScroll:(value:boolean)=>(window as unknown as {barScroll:boolean[]}).barScroll.push(value)})));
  });
  const bar=page.getByRole('banner',{name:'Messages navigation',exact:true});await expect(bar).toBeVisible();await expect(bar).toHaveCSS('height','152px');await expect(bar.getByRole('heading',{name:'Messages',level:1})).toBeVisible();
  expect(await page.evaluate(()=>{const api=(window as unknown as {barRef:{current:TopAppBarHandle}}).barRef.current;const headline=api.getHeadlineElement(),leading=api.getLeadingContainer(),trailing=api.getTrailingContainer();const button=document.createElement('button');button.textContent='Appended action';let clicks=0;button.onclick=()=>clicks++;api.addTrailingElement(button);for(const type of ['small','center','medium','large'] as const)api.setType(type);button.click();api.setTitle('Updated').setScrollState(true);return {same:headline===api.getHeadlineElement()&&leading===api.getLeadingContainer()&&trailing===api.getTrailingContainer(),retained:trailing.contains(button),clicks,title:api.getTitle(),type:api.getType(),scrolled:api.isScrolled()};})).toEqual({same:true,retained:true,clicks:1,title:'Updated',type:'large',scrolled:true});
  await expect(bar).toHaveCSS('height','64px');expect(await page.evaluate(()=>(window as unknown as {barScroll:boolean[]}).barScroll)).toEqual([]);
  await bar.getByRole('button',{name:'Back',exact:true}).focus();await page.keyboard.press('Tab');await expect(bar.getByRole('button',{name:'Search messages',exact:true})).toBeFocused();
  await page.evaluate(()=>(window as unknown as {barRef:{current:TopAppBarHandle}}).barRef.current.destroy());await expect(bar).toHaveCount(0);
  await expect(page.locator('.showcase-topbar')).toBeVisible();
});

test('Top App Bar follows window transitions once and an independent late scroll target quietly',async({page})=>{
  await page.goto('/#/components/button');await page.evaluate(async()=>{
    const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));const {MaterialFluidProvider,TopAppBar}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));const host=document.createElement('div');host.id='bar-scroll-fixture';host.style.cssText='position:relative;z-index:200;height:3000px';document.body.prepend(host);Object.assign(window,{windowBarChanges:[]});createRoot(host).render(React.createElement(MaterialFluidProvider,{motion:'expressive'},React.createElement(TopAppBar,{type:'medium',headline:'Window','aria-label':'Window bar',onScroll:(value:boolean)=>(window as unknown as {windowBarChanges:boolean[]}).windowBarChanges.push(value)}),React.createElement(TopAppBar,{type:'large',headline:'Container','aria-label':'Container bar',scrollTarget:'late-bar-scroll'})));
  });
  const bar=page.getByRole('banner',{name:'Window bar',exact:true}),targetBar=page.getByRole('banner',{name:'Container bar',exact:true});await expect(bar).toHaveCSS('height','112px');
  await page.evaluate(()=>window.scrollTo(0,100));await expect(bar).toHaveAttribute('data-compressed','true');await expect(targetBar).not.toHaveAttribute('data-compressed');
  await page.evaluate(()=>window.scrollTo(0,0));await expect(bar).not.toHaveAttribute('data-compressed');expect(await page.evaluate(()=>(window as unknown as {windowBarChanges:boolean[]}).windowBarChanges)).toEqual([true,false]);
  await page.evaluate(()=>{const target=document.createElement('div');target.id='late-bar-scroll';target.style.cssText='height:80px;overflow:auto';target.innerHTML='<div style="height:800px">Scrollable</div>';document.body.append(target);target.scrollTop=100;});await expect(targetBar).toHaveCSS('height','64px');
});


test('native refs and title setters follow a changed root tag and new declarative headline',async({page})=>{
 await page.goto('/#/components/button');await page.evaluate(async()=>{
 const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));const {MaterialFluidProvider,TopAppBar}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));const host=document.createElement('div');host.id='bar-tag-fixture';document.body.prepend(host);const root=createRoot(host),ref=React.createRef();const render=(tag:string,headline:string)=>root.render(React.createElement(MaterialFluidProvider,{motion:'expressive'},React.createElement(TopAppBar,{ref,tag,headline,type:'small','aria-label':'Rerender bar'})));Object.assign(window,{changedTagBar:ref,renderTagBar:render});render('header','First');
 });
 await expect(page.locator('#bar-tag-fixture').getByRole('banner',{name:'Rerender bar'})).toBeVisible();
 await page.evaluate(()=>{const scope=window as unknown as {changedTagBar:{current:TopAppBarHandle};renderTagBar:(tag:string,headline:string)=>void;previousBar?:HTMLElement};scope.previousBar=scope.changedTagBar.current;scope.changedTagBar.current.setTitle('Quiet');scope.renderTagBar('nav','Second');});
 await expect(page.locator('#bar-tag-fixture').getByRole('navigation',{name:'Rerender bar'})).toBeVisible();await expect.poll(()=>page.evaluate(()=>{const scope=window as unknown as {changedTagBar:{current:TopAppBarHandle};previousBar:HTMLElement};return {tag:scope.changedTagBar.current.tagName,title:scope.changedTagBar.current.getTitle(),oldConnected:scope.previousBar.isConnected};})).toEqual({tag:'NAV',title:'Second',oldConnected:false});
});

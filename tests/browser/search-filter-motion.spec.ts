import {test,expect} from '@playwright/test';
type SearchMotionWindow = Window & {
 showcaseOverflow: Promise<unknown[]>;
 originalThird: HTMLElement;
 horizontalOverflows: unknown[];
 filterFrames: Promise<{y:number;opacity:number;connected:boolean}[]>;
 restoringWidths: number[];
 restoringFrames: Promise<number[]>;
};
test.use({launchOptions:{ignoreDefaultArgs:['--hide-scrollbars']}});

for(const config of [{locale:'en',width:1100},{locale:'fa',width:390}])test(`Search showcase has no horizontal scrollbar during filtering and restoration ${config.locale}`,async({page})=>{
 await page.setViewportSize({width:config.width,height:700});
 await page.addInitScript(config=>localStorage.setItem('materialfluid.preferences',JSON.stringify({...config,motion:'expressive'})),config);
 await page.goto('/#/components/search-field');
 const input=page.locator('.search-preview .mf-search-surface input[type="search"]');await input.focus();
 const label=await page.locator('.search-preview .mf-search-option .mf-search-suggestion-label > span:first-child').nth(2).innerText();
 await page.evaluate(()=>{
  (window as unknown as SearchMotionWindow).showcaseOverflow=new Promise<unknown[]>(resolve=>{
   const found:unknown[]=[],start=performance.now();
   const frame=()=>{for(const node of document.querySelectorAll<HTMLElement>('.search-preview *')){const css=getComputedStyle(node);if(['auto','scroll'].includes(css.overflowX)&&node.scrollWidth>node.clientWidth+1)found.push({class:node.className,width:node.clientWidth,scrollWidth:node.scrollWidth});}
    if(performance.now()-start<1200)requestAnimationFrame(frame);else resolve(found);};frame();
  });
 });
 await input.fill(label);await page.waitForTimeout(300);await input.fill('');
 expect(await page.evaluate(async()=>await (window as unknown as SearchMotionWindow).showcaseOverflow)).toEqual([]);
});

test('Search fades removed rows and moves the same third result to the top',async({page})=>{
 await page.setViewportSize({width:1000,height:700});
 await page.goto('/#/components/search');
 await page.evaluate(async()=>{
  const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
  const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
  const {Search,MaterialFluidProvider}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
  const host=document.createElement('div');host.id='filter-motion';host.style.cssText='position:fixed;inset:20px auto auto 20px;width:480px;z-index:9999';document.body.append(host);
  createRoot(host).render(React.createElement(MaterialFluidProvider,{motion:'expressive'},React.createElement(Search,{label:'Filter test',suggestions:['Apple','Banana','Cherry','Date']})));
 });
 const input=page.locator('#filter-motion').getByRole('combobox');await input.focus();
 const options=page.locator('#filter-motion').getByRole('option');await expect(options).toHaveCount(4);
 await page.waitForTimeout(200);
 await page.evaluate(()=>{
  const host=document.querySelector('#filter-motion')!,third=host.querySelectorAll<HTMLElement>('.mf-search-result')[2],first=host.querySelector<HTMLElement>('.mf-search-result')!,list=host.querySelector('.mf-search-suggestions')!;
  (window as unknown as SearchMotionWindow).originalThird=third;
  (window as unknown as SearchMotionWindow).horizontalOverflows=[];
  (window as unknown as SearchMotionWindow).filterFrames=new Promise<{y:number;opacity:number;connected:boolean}[]>(resolve=>{
   const samples:{y:number;opacity:number;connected:boolean}[]=[],start=performance.now();
   const frame=()=>{for(const node of host.querySelectorAll<HTMLElement>('*')){const css=getComputedStyle(node);if(['auto','scroll'].includes(css.overflowX)&&node.scrollWidth>node.clientWidth+1)(window as unknown as SearchMotionWindow).horizontalOverflows.push({class:node.className,width:node.clientWidth,scrollWidth:node.scrollWidth,overflow:css.overflow});}samples.push({y:third.getBoundingClientRect().top-list.getBoundingClientRect().top,opacity:Number(getComputedStyle(first).opacity),connected:first.isConnected});
    if(performance.now()-start<500)requestAnimationFrame(frame);else resolve(samples);};frame();
  });
 });
 await input.fill('Cherry');
 const frames=await page.evaluate(async()=>await (window as unknown as SearchMotionWindow).filterFrames) as {y:number;opacity:number;connected:boolean}[];
 expect(await page.evaluate(()=>(window as unknown as SearchMotionWindow).horizontalOverflows)).toEqual([]);
 expect(frames[0].y-frames.at(-1)!.y).toBeGreaterThan(50);
 expect(new Set(frames.map(f=>Math.round(f.y))).size).toBeGreaterThan(3);
 expect(frames.some(f=>f.connected&&f.opacity>0&&f.opacity<1)).toBe(true);
 expect(await page.evaluate(()=>document.querySelector('#filter-motion .mf-search-result')===(window as unknown as SearchMotionWindow).originalThird)).toBe(true);
 await expect(options).toHaveCount(1);await expect(options).toHaveText('Cherry');
 await input.press('ArrowDown');
 expect(await input.getAttribute('aria-activedescendant')).toBe(await options.first().getAttribute('id'));
 await page.evaluate(()=>{
  (window as unknown as SearchMotionWindow).restoringWidths=[];
  (window as unknown as SearchMotionWindow).restoringFrames=new Promise<number[]>(resolve=>{
   const samples:number[]=[],start=performance.now();
   const frame=()=>{(window as unknown as SearchMotionWindow).restoringWidths.push(document.querySelector('#filter-motion .mf-search-suggestions')!.getBoundingClientRect().width);for(const node of document.querySelectorAll<HTMLElement>('#filter-motion *')){const css=getComputedStyle(node);if(['auto','scroll'].includes(css.overflowX)&&node.scrollWidth>node.clientWidth+1)(window as unknown as SearchMotionWindow).horizontalOverflows.push({class:node.className,width:node.clientWidth,scrollWidth:node.scrollWidth,overflow:css.overflow});}const row=Array.from(document.querySelectorAll<HTMLElement>('#filter-motion .mf-search-result')).find(node=>node.textContent==='Apple');
    if(row)samples.push(Number(getComputedStyle(row).opacity));
    if(performance.now()-start<400)requestAnimationFrame(frame);else resolve(samples);};requestAnimationFrame(frame);
  });
 });
 await input.fill('');await expect(options).toHaveCount(4);
 const restoring=await page.evaluate(async()=>await (window as unknown as SearchMotionWindow).restoringFrames) as number[];
 expect(restoring.some(opacity=>opacity>0&&opacity<1)).toBe(true);
 expect(restoring.at(-1)).toBe(1);
 const widths=await page.evaluate(()=>(window as unknown as SearchMotionWindow).restoringWidths) as number[];
 expect(Math.max(...widths)-Math.min(...widths)).toBeLessThan(1);
 const scroller=page.locator('#filter-motion .mf-search-results');
 await expect(scroller).toHaveCSS('scrollbar-gutter','auto');
 expect(await scroller.evaluate(node=>node.getBoundingClientRect().width-node.clientWidth)).toBeLessThan(1);
 expect(await page.evaluate(()=>(window as unknown as SearchMotionWindow).horizontalOverflows)).toEqual([]);
 await page.emulateMedia({reducedMotion:'reduce'});await input.fill('Banana');await expect(options).toHaveCount(1);
 await input.press('ArrowDown');await input.press('Enter');await expect(input).toHaveValue('Banana');
});

test('Search and TextField appearance omit the page-switching Type control',async({page})=>{
 for(const [route,name] of [['search-field','search'],['text-field','text-field']]){
  await page.goto(`/#/components/${route}`);
  await expect(page.locator(`#${name}-appearance`)).toBeVisible();
  await expect(page.locator(`#${name}-appearance`).getByText('Type',{exact:true})).toHaveCount(0);
 }
});

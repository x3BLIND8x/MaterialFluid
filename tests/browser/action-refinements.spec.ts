import {test,expect} from '@playwright/test';
for(const locale of ['en','fa'])test(`action resizing, layout and glyph fades ${locale}`,async({page})=>{
 await page.setViewportSize({width:locale==='fa'?390:1280,height:1000});
 await page.goto('/#/components/button');
 await page.evaluate(async locale=>{
  const rm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react.js')),R=rm.default??rm;
  const cm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom_client.js')),C=cm.default??cm;
  const dm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom.js')),D=dm.default??dm;
  const K=await import(/* @vite-ignore */String('/src/kit/controls.tsx'));
  const {SplitButton}=await import(/* @vite-ignore */String('/src/kit/split-button.tsx'));
  const {MaterialFluidProvider}=await import(/* @vite-ignore */String('/src/kit/provider.tsx'));
  document.getElementById('root')!.hidden=true;const host=document.createElement('div');document.body.append(host);
  function Demo(){const [p,set]=R.useState({size:'sm',align:'left',density:'default'});(window as unknown as {patch:(p:object)=>void}).patch=next=>D.flushSync(()=>set((old:{size:string;align:string;density:string})=>({...old,...next})));
   const options=[{value:'a',label:locale==='fa'?'انتخاب نخست':'First choice'},{value:'b',label:locale==='fa'?'انتخاب دیگر':'Other choice'}];
   return R.createElement(MaterialFluidProvider,{locale,theme:locale==='fa'?'dark':'light'},R.createElement('div',{id:'action-fixture',style:{width:280}},
    R.createElement(K.Button,{id:'grow-button',variant:'tonal',toggle:true,expandOnSelect:true},'Save'),
    R.createElement(K.IconButton,{id:'grow-icon',label:'Grow icon',variant:'tonal',toggle:true,expandOnSelect:true,icon:'heart'}),
    R.createElement(K.ButtonGroup,{label:'Media actions',kind:'standard',variant:'tonal',buttons:[{value:'prev',icon:'chevron-left',ariaLabel:'Previous'},{value:'play',icon:'play_arrow',selectedIcon:'pause',ariaLabel:'Play',toggle:true,emphasize:true,expandOnSelect:true},{value:'next',icon:'chevron-right',ariaLabel:'Next'}]}),
    R.createElement(K.IconButton,{id:'resize-icon',label:'Favorite',variant:'tonal',toggle:true,emphasize:true,icon:'heart',selectedIcon:'check',size:p.size}),
    R.createElement(SplitButton,{id:'resize-split',text:'Save',size:p.size,items:[{id:'copy',label:'Copy'}]}),
    R.createElement(K.ToggleGroup,{label:'Vertical options',options,defaultValue:'a',orientation:'vertical',align:p.align,size:p.size}),
    R.createElement(K.ButtonGroup,{label:'Vertical actions',buttons:options.map(o=>({value:o.value,text:o.label})),kind:'connected',selection:'single',defaultValue:'a',orientation:'vertical',align:p.align,variant:'tonal',size:p.size}),
    R.createElement(K.ButtonGroup,{label:'Equal actions',buttons:[{text:'One',value:'a'},{text:'Two',value:'b'}],kind:'standard',equalWidth:true,density:p.density,size:p.size}),
    R.createElement(K.ButtonGroup,{label:'Selected labels',buttons:[{text:'One',icon:'heart',value:'a'},{text:'Second label',icon:'check',value:'b'}],kind:'standard',selection:'single',defaultValue:'a',labels:'selected',size:'md'})
   ));}
  D.flushSync(()=>C.createRoot(host).render(R.createElement(Demo)));
 },locale);
 await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(700);
 const sample=()=>page.evaluate(()=>{
  const root=document.getElementById('action-fixture')!;
  const icon=document.getElementById('resize-icon')!,split=root.querySelector('.mf-split-button')!,toggle=root.querySelector('.mf-toggle-group')!;
  return {icon:icon.getBoundingClientRect().height,split:split.getBoundingClientRect().height,toggle:toggle.getBoundingClientRect().height,min:parseFloat((root.querySelector('[aria-label="Equal actions"]') as HTMLElement).style.getPropertyValue('--mf-group-equal-min'))};
 });
 const initial=await sample();
 const frames=await page.evaluate(async()=>{(window as unknown as {patch:(p:object)=>void}).patch({size:'lg'});const samples:{icon:number,split:number,toggle:number}[]=[];const end=performance.now()+900;while(performance.now()<end){const root=document.getElementById('action-fixture')!;samples.push({icon:document.getElementById('resize-icon')!.getBoundingClientRect().height,split:root.querySelector('.mf-split-button')!.getBoundingClientRect().height,toggle:root.querySelector('.mf-toggle-group')!.getBoundingClientRect().height});await new Promise(requestAnimationFrame);}return samples;});
 const final=await sample();
 for(const key of ['icon','split','toggle'] as const){expect(final[key]).toBeGreaterThan(initial[key]+5);expect(frames.some(f=>f[key]>initial[key]+1&&f[key]<final[key]-1)).toBe(true);}
 expect(final.min).toBeGreaterThan(initial.min);
 for(const name of ['Vertical options','Vertical actions']){const group=page.getByRole('group',{name,exact:true});expect(await group.evaluate(n=>n.getBoundingClientRect().width)).toBeCloseTo(280,0);const widths=await group.locator('button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width));expect(widths[0]).toBeCloseTo(widths[1],0);}
 await page.evaluate(()=>(window as unknown as {patch:(p:object)=>void}).patch({align:'right'}));
 for(const name of ['Vertical options','Vertical actions'])await expect(page.getByRole('group',{name,exact:true}).locator('.mf-button-content').first()).toHaveCSS('justify-content','right');
 const selected=page.getByRole('group',{name:'Selected labels',exact:true});const widths=await selected.locator('button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width));expect(widths[1]).toBeLessThan(widths[0]);expect(widths[1]).toBeCloseTo(await selected.locator("button").last().evaluate(n=>n.getBoundingClientRect().height),0);
 const gapBefore=await page.getByRole('group',{name:'Equal actions',exact:true}).evaluate(n=>parseFloat(getComputedStyle(n).gap));
 await page.evaluate(()=>(window as unknown as {patch:(p:object)=>void}).patch({density:'compact'}));
 expect(await page.getByRole('group',{name:'Equal actions',exact:true}).evaluate(n=>parseFloat(getComputedStyle(n).gap))).toBeLessThan(gapBefore);
 const segments=page.getByRole('group',{name:'Vertical options',exact:true}).locator('button');
 await segments.first().hover();await page.mouse.down();await segments.last().hover();
 expect(await segments.first().evaluate(n=>getComputedStyle(n).transitionDuration)).toContain('0.1s');await page.mouse.up();
 const offColor=await page.locator('#resize-icon').evaluate(n=>getComputedStyle(n).backgroundColor);
 await expect(page.locator('#resize-icon')).toHaveAttribute('data-emphasize','true');
 const fades=await page.locator('#resize-icon').evaluate(async n=>{(n as HTMLElement).click();const samples:number[]=[];let layers=0;const end=performance.now()+250;while(performance.now()<end){const svgs=n.querySelectorAll('svg');layers=Math.max(layers,svgs.length);svgs.forEach(svg=>samples.push(parseFloat(getComputedStyle(svg).opacity)));await new Promise(requestAnimationFrame);}return {layers,samples};});
 expect(fades.layers).toBeGreaterThanOrEqual(2);expect(fades.samples.some(o=>o>0&&o<1)).toBe(true);
 await expect(page.locator('#resize-icon')).toHaveCSS('background-color',offColor);
 for(const id of ['grow-button','grow-icon']){const b=page.locator('#'+id);const before=await b.evaluate(n=>({width:n.getBoundingClientRect().width,font:getComputedStyle(n).fontSize}));await b.evaluate(n=>(n as HTMLElement).click());await page.waitForTimeout(650);const after=await b.evaluate(n=>({width:n.getBoundingClientRect().width,font:getComputedStyle(n).fontSize}));expect(after.width).toBeGreaterThan(before.width+3);expect(after.font).toBe(before.font);await b.evaluate(n=>(n as HTMLElement).click());await expect.poll(()=>b.evaluate(n=>n.getBoundingClientRect().width)).toBeCloseTo(before.width,0);}
 const media=page.getByRole('group',{name:'Media actions',exact:true});const beforeWidths=await media.locator('button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width));const play=media.getByRole('button',{name:'Play',exact:true});const primary=await play.evaluate(n=>getComputedStyle(n).backgroundColor);await play.click();await page.waitForTimeout(650);const afterWidths=await media.locator('button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width));expect(afterWidths[1]).toBeGreaterThan(beforeWidths[1]+3);expect(afterWidths[0]).toBeCloseTo(beforeWidths[0],0);expect(afterWidths[2]).toBeCloseTo(beforeWidths[2],0);await expect(play).toHaveCSS('background-color',primary);
 await page.screenshot({path:`.cache/action-refinements-${locale}.png`});
});

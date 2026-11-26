import {test,expect} from '@playwright/test';
test.use({launchOptions:{ignoreDefaultArgs:['--hide-scrollbars']}});

test('showcase scrollbars use the left navigation color',async({page})=>{
 await page.goto('/#/components/search-field');
 await expect(page.locator('.catalogue-navigation > nav')).toBeVisible();
 await page.locator('.search-preview .mf-search-input').focus();
 const colors=await page.evaluate(()=>[document.documentElement,document.querySelector('.catalogue-navigation > nav')!,document.querySelector('.mf-search-results')!].map(node=>({tag:node.tagName,class:node.className,color:getComputedStyle(node,'::-webkit-scrollbar-thumb').backgroundColor,token:getComputedStyle(node).getPropertyValue('--mf-scrollbar-thumb')})));
 expect(colors.every(item=>item.color===colors[1].color)).toBe(true);
 await expect(page.locator('#search-appearance').getByText('Style',{exact:true})).toHaveCount(0);
 await expect(page.locator('#search-content').getByText('Avatar',{exact:true})).toHaveCount(0);
 await expect(page.locator('#example-presets').getByText('Divided',{exact:true})).toHaveCount(0);
});

for(const theme of ['light','dark'])test(`neutral inset scrollbars ${theme}`,async({page})=>{
 await page.goto('/#/components/button');
 await page.evaluate(async(theme)=>{
  const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
  const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
  const {MaterialFluidProvider}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
  const host=document.createElement('div');host.id='scrollbar-fixture';host.style.cssText='position:fixed;inset:20px auto auto 20px;z-index:9999';document.body.append(host);
  createRoot(host).render(React.createElement(MaterialFluidProvider,{theme,accentSeed:'#ff0000'},React.createElement('div',{id:'rounded-scroll',style:{width:220,height:160,borderRadius:32,'--mf-ui-radius':'32px',border:'2px solid var(--mf-outline)',overflow:'auto',background:'var(--mf-surface)',color:'var(--mf-on-surface)'}},React.createElement('div',{style:{width:420,height:480,padding:12,boxSizing:'border-box'}},'Scrollable content'))));
 },theme);
 const frame=page.locator('#rounded-scroll');await expect(frame).toBeVisible();
 const data=await frame.evaluate(node=>{
  const css=getComputedStyle(node),thumb=getComputedStyle(node,'::-webkit-scrollbar-thumb'),track=getComputedStyle(node,'::-webkit-scrollbar-track');
  const probe=document.createElement('span');node.append(probe);probe.style.color='var(--mf-outline)';const outline=getComputedStyle(probe).color;probe.style.color='var(--mf-primary-fill)';const primary=getComputedStyle(probe).color;probe.remove();
  return {thumb:thumb.backgroundColor,outline,primary,gutter:css.scrollbarGutter,track:track.backgroundColor};
 });
 expect(data.thumb).toBe(data.outline);expect(data.thumb).not.toBe(data.primary);expect(data.track).toBe('rgba(0, 0, 0, 0)');expect(data.gutter).toBe('auto');
 await frame.screenshot({path:`.work/scrollbar-${theme}.png`});
 const box=(await frame.boundingBox())!;
 await page.mouse.move(box.x+box.width-8,box.y+30);await page.mouse.down();
 const held=await frame.evaluate(node=>{const css=getComputedStyle(node,'::-webkit-scrollbar-thumb');return {color:css.backgroundColor,border:css.borderLeftWidth};});
 expect(held.color).toBe(data.thumb);expect(held.border).toBe('3px');await page.mouse.up();
 await frame.evaluate(node=>{node.scrollTop=100;node.scrollLeft=80;});
 expect(await frame.evaluate(node=>node.scrollTop)).toBe(100);expect(await frame.evaluate(node=>node.scrollLeft)).toBe(80);
});

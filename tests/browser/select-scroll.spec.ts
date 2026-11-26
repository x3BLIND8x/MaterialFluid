import {test,expect} from '@playwright/test';
test.use({launchOptions:{ignoreDefaultArgs:['--hide-scrollbars']}});
for(const count of [3,60])test(`Select has one scroll viewport and no reserved gap (${count} options)`,async({page})=>{
 await page.goto('/#/components/select');
 await page.evaluate(async(count)=>{
  const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
  const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
  const {Select,MaterialFluidProvider}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
  const host=document.createElement('div');host.id='select-scroll';host.style.cssText='position:fixed;left:20px;top:20px;width:300px;z-index:9999';document.body.append(host);
  createRoot(host).render(React.createElement(MaterialFluidProvider,null,React.createElement(Select,{label:'Scroll test',menu:{maxHeight:'160px'},options:Array.from({length:count},(_,i)=>({id:String(i),text:`Option ${i+1}`}))})));
 },count);
 await page.locator('#select-scroll').getByRole('combobox').click();const list=page.getByRole('listbox',{name:'Scroll test'});await expect(list).toBeVisible();
 await expect(list).toHaveCSS('scrollbar-gutter','auto');
 const metrics=await list.evaluate(node=>{const surface=node.closest('.mf-menu-surface')!,body=node.closest('.mf-menu-body')!;return {scrollable:Array.from(surface.querySelectorAll<HTMLElement>('*')).filter(element=>['auto','scroll'].includes(getComputedStyle(element).overflowY)&&element.scrollHeight>element.clientHeight+1).length,bodyOverflow:getComputedStyle(body).overflowY,client:node.clientWidth,width:node.getBoundingClientRect().width};});
 expect(metrics.bodyOverflow).toBe('hidden');expect(metrics.scrollable).toBe(count>3?1:0);
 if(count===3)expect(metrics.width-metrics.client).toBeLessThan(1);
 if(count>3){await list.evaluate(node=>node.scrollTop=1000);expect(await list.evaluate(node=>node.scrollTop)).toBeGreaterThan(0);}
});

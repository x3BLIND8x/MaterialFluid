import {test,expect,type Locator} from '@playwright/test';

test('wide Search rows keep their content inside the pressed surface',async({page})=>{
 await page.setViewportSize({width:1200,height:900});await page.goto('/#/components/search');
 await page.evaluate(async()=>{
  const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
  const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
  const {MaterialFluidProvider,Search,Button,useMaterialFluid}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
  const {boundedMotionCurve}=await import(/* @vite-ignore */ String('/src/kit/bounded-motion.ts'));
  function OriginalDepth(){const {buttonMotion}=useMaterialFluid();return React.createElement('span',{'data-original-min':1-buttonMotion.pressDepth/100*Math.max(...boundedMotionCurve('feedback').points.map(([,value]:[number,number])=>value))});}
  const host=document.createElement('div');host.id='press-width-fixture';host.style.cssText='position:fixed;inset:20px auto auto 20px;width:900px;z-index:9999';document.body.append(host);
  createRoot(host).render(React.createElement(MaterialFluidProvider,{motion:'expressive'},React.createElement('div',null,
   React.createElement(Button,{style:{width:48},'data-compact':true},'Go'),
   React.createElement(Button,{style:{width:160,paddingInline:24},'data-ordinary':true},'Save changes'),
   React.createElement(OriginalDepth),
   React.createElement(Search,{label:'Width test',fullWidth:true,suggestions:[{text:'A long suggestion that stays within the Search row',supportingText:'Supporting text stays inside too'}]}))));
 });
 const sample=async(target:Locator)=>{
  await target.hover();await page.mouse.down();
  const result=await target.evaluate(element=>new Promise<{minScale:number;minCssScale:number;minInset:number}>(resolve=>{
   const button=element as HTMLElement,start=performance.now();let minScale=1,minCssScale=1,minInset=Infinity;
   const frame=()=>{const rect=button.getBoundingClientRect(),content=button.querySelector('.mf-button-content')!.getBoundingClientRect();
    const transform=getComputedStyle(button).transform;
    minScale=Math.min(minScale,transform==='none'?1:new DOMMatrixReadOnly(transform).a);
    const cssScale=getComputedStyle(button).scale;minCssScale=Math.min(minCssScale,cssScale==='none'?1:Number(cssScale));
    minInset=Math.min(minInset,content.left-rect.left,rect.right-content.right);
    if(performance.now()-start<800)requestAnimationFrame(frame);else resolve({minScale,minCssScale,minInset});
   };requestAnimationFrame(frame);
  }));await page.mouse.up();return result;
 };
 const compact=await sample(page.locator('#press-width-fixture [data-compact]'));
 const ordinary=await sample(page.locator('#press-width-fixture [data-ordinary]'));
 const originalMin=Number(await page.locator('#press-width-fixture [data-original-min]').getAttribute('data-original-min'));
 expect(Math.abs(ordinary.minScale-originalMin)).toBeLessThan(.004);
 expect(Math.abs(compact.minScale-originalMin)).toBeLessThan(.004);
 await page.locator('#press-width-fixture').getByRole('combobox',{name:'Width test'}).focus();
 const row=page.locator('#press-width-fixture .mf-search-option');await expect(row).toBeVisible();
 const wide=await sample(row);
 expect(wide.minScale).toBeLessThan(.999);
 expect(wide.minCssScale).toBeLessThan(.999);
 expect(wide.minInset).toBeGreaterThan(0);
 expect(compact.minScale).toBeLessThan(.98);
 expect(wide.minScale).toBeGreaterThan(compact.minScale);
});

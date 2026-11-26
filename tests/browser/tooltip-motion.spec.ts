import {test,expect} from '@playwright/test';

for(const dir of ['ltr','rtl'])test(`Tooltip pops quickly with fixed layout and spring overshoot in ${dir}`,async({page})=>{
 await page.goto('/#/components/tooltip');
 const result=await page.evaluate(async dir=>{
  const {TooltipController}=await import(/* @vite-ignore */ String('/src/kit/tooltip-controller.ts'));
  const root=document.querySelector<HTMLElement>('.mf-root')!;root.dir=dir;
  const target=document.createElement('button');target.textContent='Motion target';target.style.cssText='position:fixed;left:30px;top:350px';root.append(target);
  const tooltip=new TooltipController(document,{target,text:'A complete hint from the first frame',position:'bottom',showDelay:0});tooltip.show(true);
  const surface=tooltip.element,frame=surface.firstElementChild as HTMLElement;
  const widths:number[]=[],lefts:number[]=[],scales:number[]=[];const started=performance.now();
  await new Promise<void>(resolve=>{const sample=()=>{widths.push(frame.offsetWidth);lefts.push(surface.offsetLeft);const matrix=new DOMMatrixReadOnly(getComputedStyle(surface).transform);scales.push(matrix.a);if(performance.now()-started<320)requestAnimationFrame(sample);else resolve();};sample();});
  const finalOpacity=getComputedStyle(surface).opacity;tooltip.hide(true);await new Promise(resolve=>setTimeout(resolve,120));const hidden=surface.style.display==='none';tooltip.destroy();target.remove();
  return {widths,lefts,scales,finalOpacity,hidden};
 },dir);
 expect(Math.min(...result.widths)).toBeGreaterThan(150);expect(new Set(result.widths).size).toBe(1);expect(new Set(result.lefts).size).toBe(1);
 expect(Math.min(...result.scales)).toBeLessThan(.98);expect(Math.max(...result.scales)).toBeGreaterThan(1.001);expect(result.scales.at(-1)).toBeCloseTo(1,3);expect(result.finalOpacity).toBe('1');expect(result.hidden).toBe(true);
});

test('Tooltip reduced motion is immediate and keeps its full size',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/#/components/tooltip');
 await page.getByRole('button',{name:'Show tooltip',exact:true}).click();const tip=page.locator('.mf-tooltip-native:visible');
 await expect(tip).toHaveCSS('opacity','1');await expect(tip).toHaveCSS('transform','none');
});

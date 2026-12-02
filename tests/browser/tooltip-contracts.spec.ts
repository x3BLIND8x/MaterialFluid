import {test,expect} from '@playwright/test';
import type {TooltipHandle} from '../../src/kit/tooltip';

test('React native handle retains imperative retargeting across unrelated DOM mutations',async({page})=>{
 await page.goto('/#/components/tooltip');
 const result=await page.evaluate(async()=>{
  const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
  const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
  const {SourceTooltip}=await import(/* @vite-ignore */ String('/src/kit/tooltip.tsx'));
  const mount=document.createElement('div'),first=document.createElement('button'),second=document.createElement('button'),unrelated=document.createElement('div');document.body.append(mount,first,second);
  const root=createRoot(mount);let api:TooltipHandle|undefined;
  await new Promise<void>(resolve=>root.render(React.createElement(SourceTooltip,{text:'Hint',target:first,layer:'top',ref:(node:TooltipHandle|null)=>{if(node){api=node;resolve();}}})));
  if(!api)throw Error('Missing native handle');const native=api instanceof HTMLDivElement,initial=api.target===first;
  api.setTarget(second);document.body.append(unrelated);api.setText('Retargeted');await Promise.resolve();await Promise.resolve();
  api.show(true);const retained=api.target===second,text=api.getText(),firstDescription=first.getAttribute('aria-describedby'),secondDescription=second.getAttribute('aria-describedby'),id=api.element.id;
  root.unmount();const cleaned=second.hasAttribute('aria-describedby');mount.remove();first.remove();second.remove();unrelated.remove();
  return{native,initial,retained,text,firstDescription,secondDescription,id,cleaned};
 });
 expect(result.native).toBe(true);expect(result.initial).toBe(true);expect(result.retained).toBe(true);expect(result.text).toBe('Retargeted');expect(result.firstDescription).toBeNull();expect(result.secondDescription).toBe(result.id);expect(result.cleaned).toBe(false);
});

test('all Tooltip Web recipes execute through exported adapters',async({page})=>{
 await page.goto('/#/components/tooltip');
 const results=await page.evaluate(async()=>{
  const {tooltipPresets,applyTooltipPreset,tooltipExampleCode}=await import(/* @vite-ignore */ String('/tests/fixtures/legacy-recipes/tooltip-playground-model.ts'));
  const results=[];
  for(const preset of tooltipPresets){
   const wrapper=document.createElement('div');wrapper.innerHTML=tooltipExampleCode(applyTooltipPreset(preset),'web');document.body.append(wrapper);
   for(const script of wrapper.querySelectorAll('script')){
    const source=script.textContent!.replace('import "materialfluid/styles.css";','').replaceAll('"materialfluid/elements"',JSON.stringify(location.origin+'/src/kit/elements.tsx')).replaceAll('"materialfluid/icons"',JSON.stringify(location.origin+'/src/kit/material-icons.ts')).replaceAll('"materialfluid"',JSON.stringify(location.origin+'/src/kit/index.ts'));
    const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));try{await import(/* @vite-ignore */ url);}finally{URL.revokeObjectURL(url);}
   }
   const host=wrapper.querySelector('mf-tooltip')!;await host.updateComplete;await new Promise(resolve=>requestAnimationFrame(resolve));host.show(true);
   results.push({preset,visible:host.isVisible(),text:host.getText(),variant:host.element?.dataset.variant,target:host.target?.id});
   host.destroy();wrapper.remove();
  }
  return results;
 });
 for(const result of results){expect(result.visible,result.preset).toBe(true);expect(result.text,result.preset).toContain(result.preset==='profile'?'Nora Chen':'Notifications');expect(result.variant).toBe(['rich','profile','image'].includes(result.preset)?'rich':'plain');expect(result.target).toBe('tooltip-target');}
});

test('Tooltip remains usable inside a shadow-root modal and cleans its host description',async({page})=>{
 await page.goto('/#/components/tooltip');
 const result=await page.evaluate(async()=>{
  const {defineMaterialFluidTooltip}=await import(/* @vite-ignore */ String('/src/kit/tooltip-elements.ts'));defineMaterialFluidTooltip();
  const mount=document.createElement('div');document.body.append(mount);const shadow=mount.attachShadow({mode:'open'});
  const modal=document.createElement('dialog'),button=document.createElement('button'),host=document.createElement('mf-tooltip');
  button.id='shadow-target';button.textContent='Target';host.setAttribute('for',button.id);host.text='Shadow hint';modal.append(button,host);shadow.append(modal);modal.showModal();await host.updateComplete;button.focus();host.show(true);
  const visible=host.isVisible(),element=host.element!,styled=getComputedStyle(element).position,description=button.getAttribute('aria-describedby'),sameTree=element.getRootNode()===shadow;
  const event=new KeyboardEvent('keydown',{key:'Escape',bubbles:true,composed:true,cancelable:true});button.dispatchEvent(event);
  const dismissed=!host.isVisible(),stillOpen=modal.open;host.destroy();const cleaned=button.hasAttribute('aria-describedby');modal.close();mount.remove();
  return{visible,styled,description,sameTree,dismissed,stillOpen,cleaned};
 });
 expect(result.visible).toBe(true);expect(result.styled).toBe('fixed');expect(result.description).toMatch(/^mf-tooltip-description-/);expect(result.sameTree).toBe(true);expect(result.dismissed).toBe(true);expect(result.stillOpen).toBe(true);expect(result.cleaned).toBe(false);
});

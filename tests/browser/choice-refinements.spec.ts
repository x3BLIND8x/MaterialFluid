import {test,expect} from '@playwright/test';
test('checkbox mark stays visible at the spring endpoint and radio labels are passive',async({page})=>{
 test.setTimeout(60000);await page.goto('/#/components/checkbox');
 await page.evaluate(async()=>{const rm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react.js')),R=rm.default??rm,cm=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom_client.js')),C=cm.default??cm;const {Checkbox,RadioGroup}=await import(/* @vite-ignore */String('/src/kit/controls.tsx'));const {MaterialFluidProvider}=await import(/* @vite-ignore */String('/src/kit/provider.tsx'));document.getElementById('root')!.hidden=true;const host=document.createElement('div');host.id='choice-regression';document.body.append(host);C.createRoot(host).render(R.createElement(MaterialFluidProvider,{motion:'expressive'},R.createElement(Checkbox,{label:'Check me'}),R.createElement(RadioGroup,{defaultValue:'a',options:[{value:'a',label:'Alpha'},{value:'b',label:'Beta'}]})));});
 const root=page.locator('#choice-regression'),box=root.getByRole('checkbox');
 for(let repeat=0;repeat<3;repeat++){
 await box.click();await expect(box).toHaveAttribute('aria-checked','true');
 const result=await box.evaluate(async node=>{let revealed=false,flashes=0,frames=0;const start=performance.now();while(performance.now()-start<900){await new Promise(requestAnimationFrame);const mark=node.querySelector('.mf-checkbox-mark')!,opacity=parseFloat(getComputedStyle(mark).opacity);if(opacity>=.99)revealed=true;else if(revealed)flashes++;frames++;}return {revealed,flashes,frames};});
 expect(result.revealed).toBe(true);expect(result.flashes).toBe(0);await box.click();await expect(box).toHaveAttribute('aria-checked','false');
 }
 const radios=root.getByRole('radio');await root.locator('.mf-radio-label').nth(1).click();await expect(radios.first()).toHaveAttribute('aria-checked','true');await radios.nth(1).click();await expect(radios.nth(1)).toHaveAttribute('aria-checked','true');await radios.nth(1).press('ArrowLeft');await expect(radios.first()).toHaveAttribute('aria-checked','true');
});

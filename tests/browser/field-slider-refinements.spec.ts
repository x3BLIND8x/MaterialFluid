import {test,expect} from '@playwright/test';

async function fixture(page:import('@playwright/test').Page){
 await page.goto('/#/components/button');await page.evaluate(async()=>{
  const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
  const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
  const {MaterialFluidProvider,TextField,Select,Search,Slider}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
  const host=document.createElement('div');host.id='refinements';host.style.cssText='position:fixed;inset:20px auto auto 20px;width:450px;z-index:9999';document.body.append(host);
  createRoot(host).render(React.createElement(MaterialFluidProvider,{motion:'expressive'},React.createElement('div',null,
   React.createElement(TextField,{label:'Text',defaultValue:'Test'}),React.createElement(TextField,{label:'Multiline',multiline:true,defaultValue:'Test'}),React.createElement(Select,{label:'Select',options:[{id:'one',text:'One'}]}),React.createElement(Search,{label:'Search',expandOnFocus:false}),
   React.createElement(Slider,{label:'XL',size:'xl',defaultValue:50,insetIcon:'volume_up',disabled:true}),React.createElement(Slider,{label:'Icon',size:'lg',defaultValue:5,insetIcon:'volume_up',showValue:false}))));
 });await expect(page.locator('#refinements input').first()).toBeVisible();
}
test('shared fields preserve width and text insets on focus',async({page})=>{
 await fixture(page);
 for(const label of ['Text','Multiline','Select','Search']){
  const target=page.locator('#refinements').getByRole(label==='Select'||label==='Search'?'combobox':'textbox',{name:label,exact:true});
  const before=await target.evaluate(node=>{const c=getComputedStyle(node);return {width:node.getBoundingClientRect().width,left:c.paddingLeft,right:c.paddingRight};});
  await target.focus();await page.waitForTimeout(250);
  expect(await target.evaluate(node=>{const c=getComputedStyle(node);return {width:node.getBoundingClientRect().width,left:c.paddingLeft,right:c.paddingRight};})).toEqual(before);
  await page.keyboard.press('Escape');
 }
});
test('Slider XL, disabled visibility and start-anchored inset icon',async({page})=>{
 await fixture(page);
 const xl=page.locator('#refinements .mf-slider-field').filter({has:page.getByRole('slider',{name:'XL',exact:true})});
 await expect(xl.locator('.mf-slider')).toHaveCSS('--mf-slider-track-size','32px');await expect(xl.locator('.mf-slider')).toHaveCSS('opacity','0.72');
 const slider=page.getByRole('slider',{name:'Icon',exact:true}),field=slider.locator('xpath=ancestor::div[contains(@class,"mf-slider-field")]'),icon=field.locator('.mf-slider-inset-icon');
 const start=await icon.boundingBox();await slider.focus();await slider.press('End');await page.waitForTimeout(600);const end=await icon.boundingBox();
 expect(Math.abs(start!.x-end!.x)).toBeLessThan(1);await expect(icon).toHaveCSS('z-index','2');
});

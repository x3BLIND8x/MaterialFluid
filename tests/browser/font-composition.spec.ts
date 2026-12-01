import { test, expect } from "@playwright/test";

test("bundled font roles resolve actual local glyphs", async ({page}) => {
 const external:string[]=[];page.on('request',request=>{if(/^https?:/.test(request.url())&&!request.url().startsWith('http://127.0.0.1:'))external.push(request.url());});
 await page.goto('/#/components/button');await expect(page.locator('.mf-root').first()).toBeVisible();
 await page.evaluate(async()=>{
  const root=document.querySelector('.mf-root')!;
  for(const [id,value,tag,lang] of [
   ['latin','MaterialFluid Design','span','en'],['persian','سلام دنیای زیبا','span','fa'],['greek','Καλημέρα κόσμε','span','el'],
   ['devanagari','नमस्ते दुनिया','span','hi'],['emoji','😀🎉','span','en'],['symbols','⚙☑','span','en'],
   ['latin-code','const value = 42;','code','en'],['persian-code','سلام جهان','code','fa'],['math','∑∫√∞','math','en'],
   ['ja','文字','span','ja'],['ko','文字','span','ko'],['zh-Hant','文字','span','zh-Hant'],['zh-Hans','文字','span','zh-Hans']
  ]){const e=document.createElement(tag);e.id=`font-test-${id}`;e.textContent=value;e.lang=lang;e.style.cssText='display:block;font-size:32px';root.append(e);}
  await document.fonts.ready;
 });
 const cdp=await page.context().newCDPSession(page);await cdp.send('DOM.enable');await cdp.send('CSS.enable');const doc=await cdp.send('DOM.getDocument',{depth:-1});
 const expected:Record<string,string[]>={latin:['Google Sans Flex'],persian:['Vazirmatn Soft'],greek:['Noto Sans'],devanagari:['Noto Sans'],emoji:['Noto Color Emoji'],symbols:['Noto Sans Symbols','Noto Sans Symbols 2'], 'latin-code':['Google Sans Code'],'persian-code':['Vazir Code'],math:['Noto Sans Math'],ja:['Noto Sans JP'],ko:['Noto Sans KR'],'zh-Hant':['Noto Sans TC'],'zh-Hans':['Noto Sans SC']};
 for(const [id,names] of Object.entries(expected)){
  const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:`#font-test-${id}`});const result=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
  for(const name of names)expect(result.fonts.some(font=>font.isCustomFont&&font.familyName.includes(name)&&font.glyphCount>0),`${id} should use ${name}`).toBe(true);
 }
 expect(external).toEqual([]);
});

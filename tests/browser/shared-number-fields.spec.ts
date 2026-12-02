import {test,expect} from '@playwright/test';
for(const locale of ['en','fa'])test(`all numeric fields share animated controls ${locale}`,async({page})=>{
 await page.goto('/#/components/text-field');
 await page.evaluate(async locale=>{
  const {default:React}=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react.js'));
  const {default:{createRoot}}=await import(/* @vite-ignore */String('/node_modules/.vite/deps/react-dom_client.js'));
  const {MaterialFluidProvider,TextField,NumberField}=await import(/* @vite-ignore */String('/src/kit/index.ts'));
  const host=document.createElement('div');host.id='numeric-fixture';host.style.cssText='position:fixed;inset:20px auto auto 20px;width:350px;z-index:99999';document.body.append(host);
  createRoot(host).render(React.createElement(MaterialFluidProvider,{locale,motion:'expressive'},React.createElement('form',null,
   React.createElement(TextField,{type:'number',label:'Currency',name:'currency',prefixText:'$',suffixText:'USD',defaultValue:12.5,min:0,max:13,step:.25}),
   React.createElement(NumberField,{label:'Weight',name:'weight',unit:'kg',trailingIcon:'check',defaultValue:70,min:1,max:1000}),
   React.createElement(TextField,{type:'number',label:'Readonly',defaultValue:5,readOnly:true}),React.createElement('button',{type:'reset'},'Reset'))));
 },locale);
 const fixture=page.locator('#numeric-fixture'),currency=fixture.getByRole('spinbutton',{name:'Currency'}),field=currency.locator('xpath=ancestor::div[contains(@class,"mf-field")][1]');
 await expect(currency).toHaveValue('12.5');await expect(field.locator('.mf-rolling-number')).toBeVisible();
 const up=field.getByRole('button',{name:locale==='fa'?'افزایش':'Increase',exact:true}),down=field.getByRole('button',{name:locale==='fa'?'کاهش':'Decrease',exact:true});
 expect((await up.boundingBox())!.y).toBeLessThan((await down.boundingBox())!.y);
 expect(await up.locator('svg').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).scale))).toEqual(await down.locator('svg').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).scale)));
 expect(await currency.evaluate(e=>getComputedStyle(e).appearance)).toBe('textfield');
 await up.click();await expect(currency).toHaveValue('12.75');await up.click();await expect(currency).toHaveValue('13');await expect(up).toBeDisabled();
 await currency.hover();await page.mouse.wheel(0,100);await expect(currency).toHaveValue('12.75');
 await currency.focus();await currency.press('ArrowDown');await expect(currency).toHaveValue('12.5');
 await currency.fill('11.25');await currency.blur();await expect(currency).toHaveValue('11.25');
 expect(await fixture.locator('form').evaluate(e=>new FormData(e as HTMLFormElement).get('currency'))).toBe('11.25');
 await fixture.getByRole('button',{name:'Reset',exact:true}).click();await expect(currency).toHaveValue('12.5');
 await expect(field.locator('.mf-number-value')).toContainText(locale==='fa'?'۱۲.۵':'12.5');
 const read=fixture.getByRole('spinbutton',{name:'Readonly'}).locator('xpath=ancestor::div[contains(@class,"mf-field")][1]');await expect(read.getByRole('button')).toHaveCount(2);for(const button of await read.getByRole('button').all())await expect(button).toBeDisabled();
 const weight=fixture.getByRole('spinbutton',{name:'Weight'}),weightField=weight.locator('xpath=ancestor::div[contains(@class,"mf-field")][1]');
 const heldUp=weightField.getByRole('button',{name:locale==='fa'?'افزایش':'Increase',exact:true});
 await heldUp.hover();await page.mouse.down();await page.waitForTimeout(700);const first=Number(await weight.inputValue());await page.waitForTimeout(700);const second=Number(await weight.inputValue());await page.mouse.up();
 expect(first).toBeGreaterThan(70);expect(second-first).toBeGreaterThan(first-70);
 const released=await weight.inputValue();await page.waitForTimeout(250);await expect(weight).toHaveValue(released);
 const heldDown=weightField.getByRole('button',{name:locale==='fa'?'کاهش':'Decrease',exact:true});await heldDown.hover();await page.mouse.down();await page.waitForTimeout(550);await page.mouse.up();expect(Number(await weight.inputValue())).toBeLessThan(Number(released));
 await fixture.screenshot({path:`.work/number-controls-${locale}.png`});
});

test('number bounds configure the preview and recipes; multiline remains editable',async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/#/components/text-field');await page.locator('#example-presets button[data-value="amount"]').click();
 await page.getByRole('spinbutton',{name:'Minimum number',exact:true}).fill('10');
 await page.getByRole('spinbutton',{name:'Maximum number',exact:true}).fill('30');
 const amount=page.locator('.text-field-preview input[type="number"]');await expect(amount).toHaveAttribute('min','10');await expect(amount).toHaveAttribute('max','30');
 await amount.fill('30');await expect(page.locator('.text-field-preview').getByRole('button',{name:'Increase',exact:true})).toBeDisabled();
 const recipes=await page.evaluate(async()=>{
  const {applyTextFieldPreset,textFieldExampleCode}=await import(/* @vite-ignore */String('/tests/fixtures/legacy-recipes/text-field-playground-model.ts'));
  const value={...applyTextFieldPreset('amount'),min:'10',max:'30'};return [textFieldExampleCode(value,'react'),textFieldExampleCode(value,'web')];
 });expect(recipes[0]).toContain('min={10}');expect(recipes[0]).toContain('max={30}');expect(recipes[1]).toContain('min="10"');expect(recipes[1]).toContain('max="30"');
 await page.getByRole('spinbutton',{name:'Minimum number',exact:true}).fill('');await expect(amount).not.toHaveAttribute('min');
 await page.locator('#example-presets button[data-value="multiline"]').click();
 const textarea=page.locator('.text-field-preview textarea');await expect(textarea).toBeVisible();await textarea.fill('First line\nSecond line');await expect(textarea).toHaveValue('First line\nSecond line');
 await expect(page.locator('.text-field-preview .mf-character-count')).toBeVisible();expect(errors).toEqual([]);
});

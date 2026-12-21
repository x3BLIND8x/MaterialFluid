import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { MaterialFluidButtonGroupElement } from "../../src/kit/elements";
const preview=(page:Page)=>page.locator('.stage .mf-button-group');
const pick=async(page:Page,name:string,value:string)=>{await page.getByRole('combobox',{name,exact:true}).click();await page.getByRole('option',{name:value,exact:true}).click();};
for (const config of [{locale:"en",theme:"light",width:1440},{locale:"fa",theme:"dark",width:1440},{locale:"en",theme:"dark",width:390},{locale:"fa",theme:"light",width:390}]) {
  test(`ButtonGroup configuration ${config.locale} ${config.theme} ${config.width}`, async ({page}) => {
    test.setTimeout(90000);
    await page.setViewportSize({width:config.width,height:1000});
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.addInitScript(value => localStorage.setItem("materialfluid.showcase.display", JSON.stringify(value)), config);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/#/components/button-group');
    const group = page.locator('.stage .mf-button-group');
    const buttons = group.locator(':scope > button');
    await expect(buttons).toHaveCount(3);
    const choose = async (label:string, value:string) => {
      await page.getByRole('combobox', {name:label,exact:true}).click();
      await page.getByRole('option', {name:value,exact:true}).click();
    };
    for (const kind of ['standard','connected']) {
      await choose('kind',kind);
      await expect(group).toHaveAttribute('data-kind',kind);
      for (const [size,height] of [['xs',24],['sm',28],['md',48],['lg',58],['xl',96]] as const) {
        await choose('size',size);
        await expect.poll(() => buttons.first().evaluate(node => node.getBoundingClientRect().height)).toBeCloseTo(height,0);
      }
    }
    await choose('size','md');
    await choose('equalWidth','true');
    await expect.poll(async () => {
      const widths = await buttons.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().width));
      return Math.max(...widths)-Math.min(...widths);
    }).toBeLessThan(1);
    const positions = await buttons.evaluateAll(nodes => nodes.map(node => { const rect = node.getBoundingClientRect(); return {x:rect.x, y:rect.y}; }));
    for (let index = 1; index < positions.length; index++) {
      const previous = positions[index-1], current = positions[index];
      expect(current.y > previous.y + 1 || (Math.abs(current.y - previous.y) <= 1 && (config.locale === 'fa' ? current.x < previous.x : current.x > previous.x))).toBe(true);
    }
    if (positions[2].y > positions[1].y + 1) {
      await expect.poll(async () => buttons.nth(2).evaluate(node => {
        const style = getComputedStyle(node);
        const corners = [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius].map(parseFloat);
        return Math.max(...corners) - Math.min(...corners);
      })).toBeLessThan(1);
    }
    await buttons.first().click();
    await expect(buttons.first()).toHaveAttribute('aria-pressed','true');
    expect((await new AxeBuilder({page}).include('.content').withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
    await page.getByRole('tab', {name:config.locale === 'fa' ? 'مستندات' : 'Documentation',exact:true}).click();
    await expect(page.locator('.mf-code-block')).toContainText('ButtonGroupItem');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
    expect(errors).toEqual([]);
  });
}test('connected equal-width row corners update when the container resizes', async ({page}) => {
  await page.setViewportSize({width:390,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#/components/button-group');
  for (const [label, value] of [['size','md'],['equalWidth','true']]) {
    await page.getByRole('combobox', {name:label,exact:true}).click();
    await page.getByRole('option', {name:value,exact:true}).click();
  }
  const buttons = page.locator('.stage .mf-button-group > button');
  const cornerDifference = () => buttons.nth(2).evaluate(node => {
    const style = getComputedStyle(node);
    const corners = [style.borderTopLeftRadius,style.borderTopRightRadius,style.borderBottomRightRadius,style.borderBottomLeftRadius].map(parseFloat);
    return Math.max(...corners) - Math.min(...corners);
  });
  await expect.poll(cornerDifference).toBeLessThan(1);
  await page.setViewportSize({width:1440,height:900});
  await expect.poll(cornerDifference).toBeGreaterThan(8);
  await page.setViewportSize({width:390,height:900});
  await expect.poll(cornerDifference).toBeLessThan(1);
});
test('Emphasize configuration follows the component and item APIs',async({page})=>{
 for(const route of ['button','icon-button']){
   await page.goto('/#/components/'+route);
   await page.getByRole('tab',{name:'Configuration',exact:true}).click();
   const emphasize=page.getByRole('combobox',{name:'emphasize',exact:true});
   await expect(emphasize).toBeVisible();
   await emphasize.click();
   await page.getByRole('option',{name:'true',exact:true}).click();
   await page.getByRole('tab',{name:'Documentation',exact:true}).click();
   await expect(page.locator('.mf-code-block')).toContainText('emphasize');
 }
 await page.goto('/#/components/button-group');
 await expect(page.getByRole('combobox',{name:'emphasize',exact:true})).toHaveCount(0);
 await page.getByRole('tab',{name:'Documentation',exact:true}).click();
 await expect(page.locator('.docs')).toContainText('item.emphasize');
});

test('standard presses retain layout and change radius, keyboard works and connected selected labels animate',async({page})=>{
  await page.goto('/#/components/button-group');const group=preview(page),buttons=group.locator(':scope > button');await expect(buttons).toHaveCount(3);
  const before=await buttons.evaluateAll(nodes=>nodes.map(node=>({width:(node as HTMLElement).offsetWidth,radius:parseFloat(getComputedStyle(node).borderTopLeftRadius),content:node.querySelector('.mf-button-content')!.getBoundingClientRect().width})));
  await buttons.nth(1).hover();await page.mouse.down();
  await expect.poll(()=>buttons.nth(1).evaluate(node=>parseFloat(getComputedStyle(node).borderTopLeftRadius))).toBeLessThan(before[1].radius-1);expect(await buttons.nth(1).evaluate(node=>(node as HTMLElement).offsetWidth)).toBe(before[1].width);
  const content=await buttons.nth(1).locator('.mf-button-content').boundingBox();expect(content!.width).toBeCloseTo(before[1].content,0);
  await page.mouse.up();await expect.poll(()=>buttons.nth(1).evaluate(el=>(el as HTMLElement).style.width)).toBe('');
  await pick(page,'selection','multi');
  await buttons.first().focus();await page.keyboard.press('Space');await expect(buttons.first()).toHaveAttribute('aria-pressed','true');
  await page.keyboard.press('Tab');await expect(buttons.nth(1)).toBeFocused();await page.keyboard.press('Enter');await expect(buttons.nth(1)).toHaveAttribute('aria-pressed','false');
  await pick(page,'selection','single');
  await pick(page,'labels','selected');
  await expect(buttons.first().locator('.mf-animated-icon')).toBeVisible();
  await expect.poll(()=>buttons.first().locator('.mf-group-label').evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(20);
  await expect(buttons.first()).toHaveAccessibleName('Day');await buttons.nth(1).click();
  await expect.poll(()=>buttons.first().locator('.mf-group-label').evaluate(el=>el.getBoundingClientRect().width)).toBeLessThan(1);
  await expect.poll(()=>buttons.nth(1).locator('.mf-group-label').evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(20);
  await page.emulateMedia({reducedMotion:'reduce'});await buttons.nth(2).click();await expect(buttons.nth(2)).toHaveAttribute('aria-pressed','true');
});
test('ButtonGroup Web Component methods, events, disabled items, content updates and native forms',async({page})=>{
  await page.goto('/#/components/button-group');await page.evaluate(async()=>{
    const {defineMaterialFluidButtonGroup}=await import(/* @vite-ignore */ String('/src/kit/elements.tsx'));defineMaterialFluidButtonGroup();
    const form=document.createElement('form');form.id='group-web-form';form.innerHTML='<mf-button-group id="group-web" aria-label="Web actions" kind="connected" selection="multi" required value=\'["a"]\'><mf-button-group-item value="a">A</mf-button-group-item><mf-button-group-item value="b" name="action" type="submit">B</mf-button-group-item><mf-button-group-item value="c" disabled>C</mf-button-group-item></mf-button-group>';
    form.addEventListener('submit',event=>{event.preventDefault();form.dataset.submitted=String(new FormData(form,(event as SubmitEvent).submitter).get('action'));});document.body.append(form);
    const group=document.querySelector<MaterialFluidButtonGroupElement>('#group-web')!;await group.updateComplete;
    const events:string[]=[];group.addEventListener('action',event=>{events.push('action');form.dataset.action=JSON.stringify((event as CustomEvent).detail);});group.addEventListener('change',event=>{events.push('change');form.dataset.change=JSON.stringify((event as CustomEvent).detail.value);form.dataset.order=events.join(',');});
  });
  const host=page.locator('#group-web');await expect(host.getByRole('button',{name:'A',exact:true})).toHaveAttribute('aria-pressed','true');await host.getByRole('button',{name:'B',exact:true}).click();
  await expect(page.locator('#group-web-form')).toHaveAttribute('data-order','action,change');await expect(page.locator('#group-web-form')).toHaveAttribute('data-submitted','b');
  expect(await host.evaluate(async node=>{const group=node as MaterialFluidButtonGroupElement;group.deselect('a').deselect('b');await group.updateComplete;return group.getSelected();})).toEqual(['b']);
  await host.evaluate(async node=>{const group=node as MaterialFluidButtonGroupElement;group.disable();await group.updateComplete;group.enable().disableButton(0).setDensity('compact').setOrientation('vertical').setVariant('tonal');await group.updateComplete;});
  await expect(host.getByRole('button',{name:'A',exact:true})).toBeDisabled();await expect(host.getByRole('button',{name:'C',exact:true})).toBeDisabled();await expect(host.getByRole('button',{name:'B',exact:true})).toBeEnabled();
  await host.evaluate(async node=>{const group=node as MaterialFluidButtonGroupElement;group.enableButton(2);group.querySelector('mf-button-group-item[value="c"]')!.textContent='Changed';await group.updateComplete;});await expect(host.getByRole('button',{name:'Changed',exact:true})).toBeEnabled();
  expect((await new AxeBuilder({page}).include('#group-web-form').withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
  await host.evaluate(async node=>{const group=node as MaterialFluidButtonGroupElement;const parent=group.parentElement!;group.remove();await Promise.resolve();parent.append(group);await group.updateComplete;});await expect(host.getByRole('button',{name:'B',exact:true})).toHaveAttribute('aria-pressed','true');
});

for(const width of [1440,390])test(`API-driven selected labels and connected shape remain stable at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:1000});
  await page.addInitScript(()=>localStorage.setItem('materialfluid.showcase.display',JSON.stringify({locale:'en',theme:'light'})));
  await page.goto('/#/components/button-group');
  const group=preview(page),buttons=group.locator(':scope > button');await expect(buttons).toHaveCount(3);
  await pick(page,'kind','standard');await pick(page,'labels','selected');await pick(page,'equalWidth','true');
  await expect(buttons.nth(1).locator('.mf-animated-icon')).toBeVisible();
  const before=await buttons.evaluateAll(nodes=>nodes.map(node=>(node as HTMLElement).offsetWidth));
  const trace=await buttons.nth(1).evaluate(async node=>{
    (node as HTMLButtonElement).click();const frames:{widths:number[];bars:boolean;pageOverflow:boolean}[]=[];const root=node.parentElement!;const end=performance.now()+700;
    while(performance.now()<end){frames.push({widths:Array.from(root.children).map(el=>(el as HTMLElement).offsetWidth),bars:root.offsetHeight-root.clientHeight>0||root.offsetWidth-root.clientWidth>0,pageOverflow:document.documentElement.scrollWidth>innerWidth});await new Promise(requestAnimationFrame);}
    return frames;
  });
  expect(trace.every(frame=>frame.widths.every((value,index)=>Math.abs(value-before[index])<=1))).toBe(true);
  expect(trace.some(frame=>frame.bars||frame.pageOverflow)).toBe(false);
  await expect(buttons.nth(1)).toHaveAttribute('aria-pressed','true');
  await expect.poll(()=>buttons.nth(1).locator('.mf-group-label').evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(20);
  expect(await buttons.evaluateAll(nodes=>nodes.map(node=>(node as HTMLElement).offsetWidth))).toEqual(before);
  await pick(page,'kind','connected');await pick(page,'equalWidth','false');
  await expect(group).toHaveAttribute('data-kind','connected');
  const radius=await buttons.first().evaluate(el=>{const css=getComputedStyle(el);return {outer:parseFloat(css.borderTopLeftRadius),inner:parseFloat(css.borderTopRightRadius)};});
  expect(radius.outer).toBeGreaterThan(8);expect(radius.inner).toBeLessThan(radius.outer);
  await buttons.first().hover();await page.mouse.down();await page.mouse.up();
  await expect(buttons.first()).toHaveAttribute('aria-pressed','true');
});

test('group spring overshoot has painting room in both orientations',async({page})=>{
  await page.goto('/#/components/button-group');const group=preview(page),buttons=group.locator(':scope > button');await expect(buttons).toHaveCount(3);
  for(const orientation of ['horizontal','vertical']){
    await pick(page,'orientation',orientation);
    const css=await group.evaluate(el=>{const css=getComputedStyle(el);return {overflow:css.overflow,margin:parseFloat(css.overflowClipMargin)};});expect(css.overflow).toBe('clip');expect(css.margin).toBeGreaterThanOrEqual(16);
    await buttons.first().hover();await page.mouse.down();await page.mouse.up();
    const frames=await group.evaluate(async el=>{const samples:boolean[]=[];const until=performance.now()+700;while(performance.now()<until){const group=el.getBoundingClientRect(),room=parseFloat(getComputedStyle(el).overflowClipMargin);samples.push(Array.from(el.children).every(node=>{const button=node.getBoundingClientRect();return button.left>=group.left-room&&button.right<=group.right+room&&button.top>=group.top-room&&button.bottom<=group.bottom+room;}));await new Promise(requestAnimationFrame);}return samples;});expect(frames.every(Boolean)).toBe(true);
  }
});

test('connected selected-label growth keeps the existing ripple covering the button',async({page})=>{
  await page.setViewportSize({width:390,height:1000});
  await page.addInitScript(()=>localStorage.setItem('materialfluid.showcase.display',JSON.stringify({locale:'en',theme:'light'})));
  await page.goto('/#/components/button-group');await pick(page,'labels','selected');const button=preview(page).locator(':scope > button').first();await expect(button.locator('.mf-animated-icon')).toBeVisible();
  await button.hover();await page.mouse.down();const ripple=button.locator('.mf-button-ripple');await expect.poll(()=>ripple.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(1,3);
  const before=await ripple.evaluate(el=>parseFloat(getComputedStyle(el).width));await button.evaluate((el:HTMLButtonElement)=>el.click());await expect(button).toHaveAttribute('aria-pressed','true');
  await expect.poll(()=>ripple.evaluate(el=>parseFloat(getComputedStyle(el).width))).toBeGreaterThan(before+20);
  await expect.poll(()=>ripple.evaluate(el=>{const css=getComputedStyle(el),size=parseFloat(css.width),x=parseFloat(css.left)+size/2,y=parseFloat(css.top)+size/2,button=el.closest('button')!;return Math.abs(size-2*Math.hypot(Math.max(x,button.offsetWidth-x),Math.max(y,button.offsetHeight-y)));})).toBeLessThan(1);
  await page.mouse.up();await expect(ripple).toHaveCount(0);
});

for(const locale of ['en','fa'])test(`group selection remains current after cached configuration edits ${locale}`,async({page})=>{
  await page.setViewportSize({width:locale==='fa'?390:1440,height:1000});
  await page.addInitScript(value=>localStorage.setItem('materialfluid.showcase.display',JSON.stringify({locale:value,theme:'light'})),locale);
  await page.goto('/#/components/button-group');await pick(page,'selection','multi');const buttons=preview(page).locator(':scope > button');
  await buttons.first().click();await expect(buttons.first()).toHaveAttribute('aria-pressed','true');
  await pick(page,'variant','tonal');await expect(buttons.first()).toHaveAttribute('aria-pressed','true');await expect(buttons.nth(1)).toHaveAttribute('aria-pressed','true');
  await page.getByRole('tab',{name:locale==='fa'?'مستندات':'Documentation',exact:true}).click();await expect(page.locator('.mf-code-block')).toContainText('variant="tonal"');
  await page.getByRole('tab',{name:locale==='fa'?'پیکربندی':'Configuration',exact:true}).click();await expect(buttons.nth(1)).toHaveAttribute('aria-pressed','true');
  const search=page.getByRole('searchbox',{name:locale==='fa'?'جستجوی کامپوننت‌ها و بنیان‌ها':'Search components and foundations',exact:true});
  if(await search.isVisible()){await search.fill('Button Group');await expect(page.getByRole('tree',{name:locale==='fa'?'پیمایش کتابخانه':'Library navigation'})).toContainText(locale==='fa'?'گروه دکمه':'Button Group');await search.clear();}
});

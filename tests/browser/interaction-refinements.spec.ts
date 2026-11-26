import {test,expect,type Page} from '@playwright/test';
async function fixture(page:Page) {
  await page.goto('/#/components/button');
  await page.evaluate(async()=>{
    const {default:React}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
    const {default:{createRoot}}=await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
    const {MaterialFluidProvider,Calendar,Slider,TextField,Search}=await import(/* @vite-ignore */ String('/src/kit/index.ts'));
    const host=document.createElement('div');host.id='interaction-fixture';document.body.prepend(host);
    createRoot(host).render(React.createElement(MaterialFluidProvider,{motion:'expressive'},
      React.createElement(Calendar,{defaultValue:'2026-09-10'}),
      React.createElement(Slider,{label:'Wheel value',defaultValue:50,min:0,max:100,step:1,mode:'stepped'}),
      React.createElement(TextField,{multiline:true,label:'Notes',defaultValue:'First line\nSecond line'}),
      React.createElement(Search,{label:'Find',suggestions:['Library','Museum']})));
  });
  await expect(page.locator('#interaction-fixture .mf-calendar')).toBeVisible();
  return page.locator('#interaction-fixture');
}

test('calendar pagination and slider wheel measurements',async({page},info)=>{
  const root=await fixture(page);
  const metrics=await root.evaluate(async root=>{
    const samples:number[]=[];let constructors=0;
    const Original=Intl.DateTimeFormat;
    Intl.DateTimeFormat=new Proxy(Original,{construct(target,args){constructors++;return Reflect.construct(target,args);}});
    try {
      for(let i=0;i<6;i++){
        const start=performance.now();
        root.querySelector<HTMLButtonElement>('.rdp-button_next')!.click();
        await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
        samples.push(performance.now()-start);
      }
    }finally{Intl.DateTimeFormat=Original;}
    return {monthFrameMs:samples,dateFormatConstructors:constructors};
  });
  expect(metrics.dateFormatConstructors).toBe(0); await expect(root.locator('.rdp-month_grid')).toHaveCount(1); console.log(JSON.stringify(metrics));await info.attach('pagination-metrics',{body:JSON.stringify(metrics),contentType:'application/json'});
  const slider=root.getByRole('slider');const before=Number(await slider.getAttribute('aria-valuenow'));
  await slider.dispatchEvent('wheel',{deltaY:-40,bubbles:true,cancelable:true});
  await expect(slider).toHaveAttribute('aria-valuenow',String(before+1));
});

test('wheel retargets live geometry and commits after the gesture',async({page})=>{
  const root=await fixture(page),slider=root.getByRole('slider');
  await slider.dispatchEvent('wheel',{deltaY:-40,bubbles:true,cancelable:true});
  await expect(slider).toHaveAttribute('aria-valuenow','51');
  await expect(root.locator('.mf-slider')).toHaveAttribute('data-pointer-motion','true');
  expect(await root.locator('.mf-slider-segment').first().evaluate(element=>getComputedStyle(element).transitionProperty)).toBe('none');
  await slider.dispatchEvent('wheel',{deltaY:-20,bubbles:true,cancelable:true});
  await slider.dispatchEvent('wheel',{deltaY:-20,bubbles:true,cancelable:true});
  await expect(slider).toHaveAttribute('aria-valuenow','52');
});

test('multiline resizes its outer field and keeps text inside',async({page})=>{
  const root=await fixture(page),textarea=root.locator('textarea'),wrapper=root.locator('.mf-textarea-wrap');
  expect(await wrapper.evaluate(element=>getComputedStyle(element).resize)).toBe('vertical');
  expect(await textarea.evaluate(element=>getComputedStyle(element).resize)).toBe('none');
  await wrapper.evaluate(element=>{element.style.height=`${element.getBoundingClientRect().height+60}px`;});
  const outer=(await wrapper.boundingBox())!,inner=(await textarea.boundingBox())!;
  expect(inner.y+inner.height).toBeLessThanOrEqual(outer.y+outer.height);
  expect(Math.abs(inner.height-outer.height)).toBeLessThan(6);
  await textarea.fill('Notes remain editable after resizing'); await wrapper.screenshot({path:'reports/interaction-refinements-2026-11-11/multiline-resize.png'});
});

test('Search morphs its resident surface with shared motion and preserves focus',async({page})=>{
  const root=await fixture(page),input=root.getByRole('combobox',{name:'Find',exact:true}),surface=root.locator('.mf-search-surface');
  await input.evaluate(element=>element.setAttribute('data-original-input','true'));
  await input.focus();
  await expect(surface).toHaveAttribute('data-surface-motion','true');
  const frames=await surface.evaluate(element=>(element.getAnimations()[0].effect as KeyframeEffect).getKeyframes());
  expect(frames[0].height).not.toBe(frames.at(-1)!.height);
  expect(frames.some(frame=>String(frame.transform).includes('scale'))).toBe(false);
  await expect(surface).not.toHaveAttribute('data-surface-motion','true');
  await input.fill('Lib');
  await expect(input).toHaveAttribute('data-original-input','true');
  await expect(input).toBeFocused();
  await input.press('Escape');
  await input.press('Escape');
  await expect(surface).toHaveAttribute('data-surface-motion','true');
  await expect(surface).toHaveAttribute('data-presentation','bar');
  await expect(input).toBeFocused();
});

test('Date Picker defaults to ISO and exposes alternate display formats',async({page})=>{
  await page.goto('/#/components/date-picker');
  const preview=page.locator('.datepicker-preview');
  await expect(preview.getByRole('textbox')).toHaveValue('2026-09-10');
  await expect(page.locator('.catalogue-tree a[href="#/components/calendar"]')).toHaveCount(0);
  await page.locator('#datepicker-content button[data-value="DD/MM/YYYY"]').click();
  await expect(preview.getByRole('textbox')).toHaveValue('10/09/2026');
  await expect(preview.locator('[data-date-picker-value]')).toHaveValue('2026-09-10');
  await page.getByRole('tab',{name:'Documentation',exact:true}).click();
  await expect(page.locator('.usage-code')).toContainText('DD/MM/YYYY');
});

test('wheel updates the Slider immediately without rebuilding configuration per tick',async({page})=>{
  await page.goto('/#/components/slider');
  const preview=page.locator('.slider-preview'),thumb=preview.getByRole('slider');
  await expect(thumb).toHaveAttribute('aria-valuenow','40');
  // Let the configuration's initial size animations settle before observing wheel work.
  await page.waitForTimeout(1500);
  const changes=await page.evaluate(async()=>{
    let mutations=0;
    const configuration=document.querySelector('.slider-configuration')!;
    const observer=new MutationObserver(records=>{mutations+=records.length;});
    observer.observe(configuration,{subtree:true,attributes:true,childList:true,characterData:true});
    const thumb=document.querySelector('.slider-preview [role=slider]')!;
    for(let i=0;i<6;i++){
      thumb.dispatchEvent(new WheelEvent('wheel',{deltaY:-40,bubbles:true,cancelable:true}));
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
    }
    observer.disconnect();return mutations;
  });
  await expect(thumb).toHaveAttribute('aria-valuenow','70');
  expect(changes).toBeLessThan(10);
  await expect(page.locator('#slider-content').getByRole('spinbutton',{name:'Value',exact:true})).toHaveValue('70');
});

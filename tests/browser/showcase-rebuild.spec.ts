import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
const catalogue: { catalogue: { id:string; name:string }[] } = JSON.parse(readFileSync(new URL('../../src/showcase/catalogue.json', import.meta.url), 'utf8'));

const displayName = (name:string) => name.replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').replace(/([a-z])([A-Z])/g, '$1 $2');
async function choose(page: import('@playwright/test').Page, label:string, option:string) {
  await page.getByRole('combobox', { name:label, exact:true }).click();
  await page.getByRole('option', { name:option, exact:true }).click();
}

test('all catalogue examples render without a page or preview error', async ({page}) => {
  test.setTimeout(300000);
  const errors:string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  for (const entry of catalogue.catalogue) {
    await page.evaluate(id => { location.hash = `/components/${id}`; }, entry.id);
    await expect(page.getByRole('heading', { level:1, name:displayName(entry.name), exact:true })).toBeVisible();
    const stage = page.locator('.stage');
    await expect(stage).toBeVisible();
    await expect(stage.getByRole('alert').filter({ hasText:'This example could not be displayed.' })).toHaveCount(0);
    expect(await stage.locator(':scope > *').count(), entry.id).toBeGreaterThan(0);
  }
  expect(errors).toEqual([]);
});

test('configuration changes the demonstrated component and reset restores defaults', async ({page}) => {
  await page.goto('/#/components/button');
  const button = page.locator('.stage button').first();
  await choose(page, 'variant', 'tonal');
  await expect(button).toHaveClass(/mf-button--tonal/);
  await page.getByRole('tab', { name:'Documentation', exact:true }).click();
  await expect(page.locator('.mf-code-block')).toContainText('"variant":"tonal"');
  await page.getByRole('tab', { name:'Configuration', exact:true }).click();
  await page.getByRole('button', { name:'Reset', exact:true }).click();
  await expect(button).toHaveClass(/mf-button--filled/);
  await page.goto('/#/components/sidebar');
  const layout = page.locator('.stage .mf-sidebar-layout');
  await choose(page, 'variant', 'floating');
  await choose(page, 'side', 'end');
  await choose(page, 'collapsed', 'true');
  await expect(layout).toHaveAttribute('data-variant','floating');
  await expect(layout).toHaveAttribute('data-side','end');
  await expect(layout).toHaveAttribute('data-collapsed','true');
});

test('foundations use real tokens and navigation moves focus to the new heading', async ({page}) => {
  await page.goto('/#/foundations/color');
  const sample = page.locator('.color-swatch').first();
  const before = await sample.innerText();
  await page.getByRole('textbox', { name:'Accent color' }).fill('#008080');
  await page.getByRole('button', { name:'Apply', exact:true }).click();
  await expect(sample).not.toHaveText(before);
  await page.getByRole('treeitem', { name:/Typography/ }).click();
  const heading = page.getByRole('heading', { level:1, name:'Typography' });
  await expect(heading).toBeFocused();
  await page.getByRole('textbox', { name:'Sample text' }).fill('My type');
  await expect(page.locator('.type-specimen')).toContainText('My type');
  await page.getByRole('switch', { name:'Emphasized' }).click();
  await expect(page.locator('.type-specimen p')).toHaveCSS('font-weight','500');
});

test('mobile Persian navigation persists and the sidebar example fits at 200% text', async ({browser}) => {
  const context = await browser.newContext({ viewport:{ width:390, height:844 }, hasTouch:true, isMobile:true });
  const page = await context.newPage();
  await page.goto('/#/components/sidebar');
  await page.getByRole('button', { name:'فا', exact:true }).click();
  await expect(page.locator('html')).toHaveAttribute('dir','rtl');
  await page.getByRole('button', { name:'باز کردن پیمایش' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('treeitem', { name:/تایپوگرافی/ }).click();
  await expect(page.getByRole('heading', { level:1, name:'تایپوگرافی' })).toBeFocused();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang','fa');
  await page.goto('/#/components/sidebar');
  await page.evaluate(() => { document.documentElement.style.fontSize = '32px'; });
  await expect(page.getByRole('region', { name:'نمونه قابل پیمایش نوار کناری' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true);
  await context.close();
});
import AxeBuilder from '@axe-core/playwright';
for (const config of [{ locale:'en', theme:'light', width:1440 }, { locale:'fa', theme:'dark', width:390 }]) {
  test(`shell and component configuration accessibility ${config.locale}`, async ({page}) => {
    await page.setViewportSize({width:config.width,height:900});
    await page.addInitScript(config => localStorage.setItem('materialfluid.showcase.display', JSON.stringify({ ...config, layout:'inset', seed:'#eedd96' })), config);
    await page.goto('/#/components/button');
    await expect(page.locator('.configuration-controls').first()).toBeVisible();
    const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    expect(result.violations).toEqual([]);
  });
}
test('icon picker loads the local Material Symbols pack and updates the sample and recipe', async ({page}) => {
  const external:string[] = [];
  page.on('request', request => { if (/^https?:/.test(request.url()) && !request.url().startsWith('http://127.0.0.1:')) external.push(request.url()); });
  await page.goto('/#/components/button');
  await page.getByRole('button', { name:'icon: Component default', exact:true }).click();
  const dialog = page.getByRole('dialog', { name:'Choose an icon' });
  await dialog.getByRole('searchbox', { name:'Search icons' }).fill('emergency_home');
  await dialog.getByRole('button', { name:'emergency_home', exact:true }).click();
  await expect(page.getByRole('button', { name:'icon: emergency_home', exact:true })).toBeVisible();
  await expect(page.locator('.stage .mf-animated-icon')).toBeVisible();
  await page.getByRole('tab', { name:'Documentation', exact:true }).click();
  await expect(page.locator('.mf-code-block')).toContainText('emergency_home');
  expect(external).toEqual([]);
});

test('choice options validate and update the preview and recipe', async ({page}) => {
  await page.goto('/#/components/select');
  const editor = page.getByRole('textbox', {name:'Options, one value | label per line'});
  await editor.fill('design | Design\nbuild | Build');
  await page.getByRole('button', {name:'Apply options'}).click();
  await expect(page.locator('.stage').getByRole('combobox')).toContainText('Design');
  await page.locator('.stage').getByRole('combobox').click();
  await expect(page.getByRole('option', {name:'Design'})).toBeVisible();
  await expect(page.getByRole('option', {name:'Build'})).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('tab', {name:'Documentation'}).click();
  await expect(page.locator('.mf-code-block')).toContainText('"value":"design"');
  await expect(page.locator('.mf-code-block')).toContainText('"defaultValue":"design"');
  await page.getByRole('tab', {name:'Configuration'}).click();
  await page.getByRole('button', {name:'Reset', exact:true}).click();
  await expect(editor).toHaveValue('');
  await editor.fill('design | Design');
  await page.getByRole('button', {name:'Apply options'}).click();
  await page.getByRole('button', {name:'Default', exact:true}).click();
  await expect(editor).toHaveValue('');
  await editor.fill('bad option');
  await page.getByRole('button', {name:'Apply options'}).click();
  await expect(page.getByText('Enter a unique value and label for each option.')).toBeVisible();
});
test('structured choices work across supported controls', async ({page}) => {
  for (const id of ['radio-group', 'combobox', 'multi-select']) {
    await page.goto(`/#/components/${id}`);
    await page.getByRole('textbox', {name:'Options, one value | label per line'}).fill('alpha | Alpha\nbeta | Beta');
    await page.getByRole('button', {name:'Apply options'}).click();
    const stage = page.locator('.stage');
    if (id === 'radio-group') {
      await expect(stage.getByRole('radio', {name:'Alpha'})).toBeVisible();
      await expect(stage.getByRole('radio', {name:'Beta'})).toBeVisible();
    } else {
      if (id === 'multi-select') await stage.getByRole('button', {name:/Skills/}).click();
      else await stage.getByRole('combobox').click();
      await expect(page.getByRole('option', {name:'Alpha'})).toBeVisible();
      await expect(page.getByRole('option', {name:'Beta'})).toBeVisible();
    }
    await expect(stage.getByRole('alert')).toHaveCount(0);
  }
});
test('multiple selection controls retain valid defaults in preview and recipe', async ({page}) => {
  for (const [id, control] of [['accordion','type'], ['card-group','selectionMode']] as const) {
    await page.goto(`/#/components/${id}`);
    await page.getByRole('tab', {name:'Configuration'}).click();
    await choose(page, control, 'multiple');
    await expect(page.locator('.stage').getByRole('alert')).toHaveCount(0);
    if (id === 'accordion') await expect(page.locator('.stage').getByRole('button', {name:'Details'})).toHaveAttribute('aria-expanded', 'true');
    else await expect(page.locator('.stage').getByRole('checkbox', {name:'Design'})).toBeChecked();
    await page.getByRole('tab', {name:'Documentation'}).click();
    await expect(page.locator('.mf-code-block')).toContainText('"defaultValue":[');
  }
});
test('Accordion items can be edited with matching initial selection', async ({page}) => {
  await page.goto('/#/components/accordion');
  await page.getByRole('textbox', {name:'Items, one value | title | content per line'}).fill('first | First | First content\nsecond | Second | Second content');
  await page.getByRole('button', {name:'Apply items'}).click();
  await expect(page.locator('.stage').getByRole('button', {name:'First'})).toHaveAttribute('aria-expanded','true');
  await page.locator('.stage').getByRole('button', {name:'Second'}).click();
  await expect(page.locator('.stage')).toContainText('Second content');
  await choose(page, 'type', 'multiple');
  await expect(page.locator('.stage').getByRole('button', {name:'First'})).toHaveAttribute('aria-expanded','true');
  await page.getByRole('tab', {name:'Documentation'}).click();
  await expect(page.locator('.mf-code-block')).toContainText('"defaultValue":["first"]');
});
test('Accordion item editor rejects incomplete and duplicate entries', async ({page}) => {
  await page.goto('/#/components/accordion');
  const editor = page.getByRole('textbox', {name:'Items, one value | title | content per line'});
  await editor.fill('first | First');
  await page.getByRole('button', {name:'Apply items'}).click();
  await expect(page.getByText('Enter a unique value, title, and content for each item.')).toBeVisible();
  await expect(page.locator('.stage').getByRole('button', {name:'Details'})).toBeVisible();
  await editor.fill('first | First | Content\nfirst | Again | More');
  await page.getByRole('button', {name:'Apply items'}).click();
  await expect(page.getByText('Enter a unique value, title, and content for each item.')).toBeVisible();
  await page.getByRole('button', {name:'Reset', exact:true}).click();
  await expect(editor).toHaveValue('');
});
test('navigation destinations update compatible previews', async ({page}) => {
  for (const id of ['navigation-bar', 'navigation-drawer', 'navigation-rail', 'side-navigation', 'stepper']) {
    await page.goto(`/#/components/${id}`);
    await page.getByRole('tab', {name:'Configuration'}).click();
    await page.getByRole('textbox', {name:'Destinations, one value | label per line'}).fill('alpha | Alpha\nbeta | Beta');
    await page.getByRole('button', {name:'Apply destinations'}).click();
    await expect(page.locator('.stage')).toContainText('Alpha');
    await expect(page.locator('.stage')).toContainText('Beta');
    await expect(page.locator('.stage').getByRole('alert')).toHaveCount(0);
    await page.getByRole('tab', {name:'Documentation'}).click();
    await expect(page.locator('.mf-code-block')).toContainText('"defaultValue":"alpha"');
  }
});
test('tab items update the preview and example', async ({page}) => {
  await page.goto('/#/components/tabs');
  await page.getByRole('textbox', {name:'Tabs, one value | label | content per line'}).fill('alpha | Alpha | First content\nbeta | Beta | Second content');
  await page.getByRole('button', {name:'Apply tabs'}).click();
  const stage = page.locator('.stage');
  await expect(stage.getByRole('tab', {name:'Alpha'})).toHaveAttribute('aria-selected','true');
  await stage.getByRole('tab', {name:'Beta'}).click();
  await expect(stage).toContainText('Second content');
  await page.getByRole('tab', {name:'Documentation', exact:true}).click();
  await expect(page.locator('.mf-code-block')).toContainText('"defaultValue":"alpha"');
});
test('table rows update the preview and example', async ({page}) => {
  await page.goto('/#/components/table');
  await page.getByRole('textbox', {name:'Rows, one ID | name per line'}).fill('1 | Mina\n2 | Arman');
  await page.getByRole('button', {name:'Apply rows'}).click();
  await expect(page.locator('.stage').getByRole('cell', {name:'Mina'})).toBeVisible();
  await expect(page.locator('.stage').getByRole('cell', {name:'Arman'})).toBeVisible();
  await page.getByRole('tab', {name:'Documentation'}).click();
  await expect(page.locator('.mf-code-block')).toContainText('"name":"Mina"');
});
test('table row editor rejects invalid IDs and resets', async ({page}) => {
  await page.goto('/#/components/table');
  const editor = page.getByRole('textbox', {name:'Rows, one ID | name per line'});
  await editor.fill('1 | Mina\n1 | Arman');
  await page.getByRole('button', {name:'Apply rows'}).click();
  await expect(page.getByText('Enter a unique ID and name for each row.')).toBeVisible();
  await expect(page.locator('.stage').getByRole('cell', {name:'Nora'})).toBeVisible();
  await page.getByRole('button', {name:'Reset', exact:true}).click();
  await expect(editor).toHaveValue('');
});
test('carousel slides update as literal text and appear in the recipe', async ({page}) => {
  await page.goto('/#/components/carousel');
  await page.getByRole('textbox', {name:'Slides, one text per line'}).fill('First slide\n<script>literal</script>');
  await page.getByRole('button', {name:'Apply slides'}).click();
  const stage = page.locator('.stage');
  await expect(stage).toContainText('First slide');
  await expect(stage).toContainText('<script>literal</script>');
  await expect(stage.locator('script')).toHaveCount(0);
  await page.getByRole('tab', {name:'Documentation'}).click();
  await expect(page.locator('.mf-code-block')).toContainText('"content":"First slide"');
});
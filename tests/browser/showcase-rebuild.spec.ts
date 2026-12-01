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

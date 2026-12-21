import { test, expect, type Page } from '@playwright/test';

async function choose(page: Page, label: string, value: string) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: value, exact: true }).click();
}

test('sidebar example synchronizes its layout and usage', async ({ page }) => {
  await page.goto('/#/components/sidebar');
  const preview = page.locator('.stage .mf-sidebar-layout');
  for (const variant of ['sidebar', 'floating', 'inset']) {
    await choose(page, 'variant', variant);
    await expect(preview).toHaveAttribute('data-variant', variant);
  }
  await choose(page, 'side', 'end');
  await choose(page, 'collapsible', 'offcanvas');
  await choose(page, 'collapsed', 'true');
  await expect(preview).toHaveAttribute('data-side', 'end');
  await expect(preview).toHaveAttribute('data-collapsed', 'true');
  await expect(preview.locator('.mf-sidebar-panel')).toBeHidden();
  await page.getByRole('tab', { name: 'Documentation', exact: true }).click();
  await expect(page.locator('.mf-code-block')).toContainText('side="end"');
  await expect(page.locator('.mf-code-block')).toContainText('collapsible="offcanvas"');
});

test('shell offers three persistent workspace layouts and keyboard collapse', async ({ page }) => {
  await page.goto('/#/components/button');
  for (const [label, value] of [['Sidebar', 'sidebar'], ['Floating', 'floating'], ['Inset', 'inset']]) {
    await choose(page, 'Layout', label);
    await expect(page.locator('.shell')).toHaveAttribute('data-variant', value);
  }
  await page.reload();
  await expect(page.locator('.shell')).toHaveAttribute('data-variant', 'inset');
  await page.keyboard.press('Control+b');
  await expect(page.getByRole('button', { name: 'Expand navigation' })).toBeVisible();
});

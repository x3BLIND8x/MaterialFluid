import { test, expect } from '@playwright/test';

for (const theme of ['light', 'dark'] as const) {
  test(`sidebar surfaces are borderless and floating panel is distinct in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(theme => localStorage.setItem('materialfluid.preferences', JSON.stringify({ locale: 'en', theme, sidebarVariant: 'floating' })), theme);
    await page.goto('/#/components/sidebar');
    const preview = page.locator('.sidebar-preview .mf-sidebar-layout');
    await expect(preview).toBeVisible();
    const variantChoice = page.locator('#examples fieldset').filter({ has: page.locator('legend', { hasText: /^Variant$/ }) });
    for (const variant of ['sidebar', 'floating', 'inset']) {
      await variantChoice.locator(`button[data-value="${variant}"]`).click();
      await expect(preview).toHaveAttribute('data-variant', variant);
      const surfaces = await preview.evaluate(layout => {
        const panel = layout.querySelector<HTMLElement>('.mf-sidebar-panel')!;
        const workspace = layout.querySelector<HTMLElement>('.mf-sidebar-workspace')!;
        return [layout, panel, workspace].map(element => {
          const style = getComputedStyle(element);
          return { color: style.backgroundColor, borders: [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth], shadow: style.boxShadow };
        });
      });
      for (const surface of surfaces) {
        expect(surface.borders).toEqual(['0px', '0px', '0px', '0px']);
        expect(surface.shadow).toBe('none');
      }
      if (variant === 'floating') {
        expect(surfaces[1].color).not.toBe(surfaces[2].color);
        expect(surfaces[0].color).toBe(surfaces[2].color);
      }
    }
    const shell = page.locator('.showcase-shell');
    await expect(shell).toHaveAttribute('data-variant', 'floating');
    const shellColors = await shell.evaluate(element => {
      const panel = element.querySelector<HTMLElement>('.showcase-sidebar')!;
      return { panel: getComputedStyle(panel).backgroundColor, shell: getComputedStyle(element).backgroundColor, border: getComputedStyle(panel).borderTopWidth };
    });
    expect(shellColors.panel).not.toBe(shellColors.shell);
    expect(shellColors.border).toBe('0px');
  });
}

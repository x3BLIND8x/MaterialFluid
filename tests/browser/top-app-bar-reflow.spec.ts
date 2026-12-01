import { test, expect } from '@playwright/test';

for (const locale of ['en', 'fa'] as const) {
  test(`legacy top app bar reflows enlarged title and action in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(locale => localStorage.setItem('materialfluid.preferences', JSON.stringify({ locale, theme: 'light' })), locale);
    await page.goto('/#/components/button');
    await expect(page.locator('.mf-root').first()).toBeVisible();
    await page.evaluate(async locale => {
      document.documentElement.style.fontSize = '32px';
      const reactUrl = '/node_modules/.vite/deps/react.js';
      const clientUrl = '/node_modules/.vite/deps/react-dom_client.js';
      const barUrl = '/src/kit/top-app-bar.tsx';
      const controlsUrl = '/src/kit/controls.tsx';
      const React = (await import(reactUrl)).default;
      const { createRoot } = (await import(clientUrl)).default;
      const { TopAppBar } = await import(barUrl);
      const { Button } = await import(controlsUrl);
      const host = document.createElement('div');
      host.id = 'topbar-reflow-test';
      host.style.cssText = 'width:250px; margin:16px;';
      document.querySelector('.mf-root')!.append(host);
      createRoot(host).render(React.createElement(TopAppBar, {
        title: locale === 'fa' ? 'فضای کاری شما' : 'Your workspace',
        actions: React.createElement(Button, { onClick: () => { host.dataset.activated = 'yes'; } }, locale === 'fa' ? 'ایجاد' : 'Create'),
      }));
    }, locale);
    const bar = page.locator('#topbar-reflow-test .mf-appbar');
    const title = bar.locator('.mf-appbar-title');
    const button = bar.getByRole('button');
    await expect(button).toBeVisible();
    await expect.poll(async () => button.evaluate(element => element.getBoundingClientRect().width)).toBeGreaterThan(48);
    const bounds = await bar.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, bottom: rect.bottom, children: [...element.querySelectorAll<HTMLElement>('.mf-appbar-title, button')].map(child => { const r = child.getBoundingClientRect(); return { left: r.left, right: r.right, bottom: r.bottom, top: r.top, scroll: child.scrollWidth, client: child.clientWidth }; }) };
    });
    for (const child of bounds.children) {
      expect(child.left).toBeGreaterThanOrEqual(bounds.left - 1);
      expect(child.right).toBeLessThanOrEqual(bounds.right + 1);
      expect(child.bottom).toBeLessThanOrEqual(bounds.bottom + 1);
      expect(child.scroll).toBeLessThanOrEqual(child.client + 1);
    }
    await expect(title).toBeVisible();
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#topbar-reflow-test')).toHaveAttribute('data-activated', 'yes');
  });
}

import { test, expect } from '@playwright/test';

for (const width of [390, 1280]) {
  for (const icon of [true, false]) {
    test(`Alert keeps actions and dismiss control inside the surface at ${width}px, icon ${icon}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/#/components/alert');
      await page.evaluate(async (showIcon) => {
        const { default: React } = await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'));
        const { default: { createRoot } } = await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'));
        const { Alert } = await import(/* @vite-ignore */ String('/src/kit/alert.tsx'));
        const stage = document.querySelector('.stage')!;
        stage.replaceChildren();
        createRoot(stage).render(React.createElement(Alert, {
          title: 'Unable to save',
          actions: [{ text: 'Try again' }],
          dismissible: true,
          icon: showIcon ? undefined : null,
        }, 'Check your connection.'));
      }, icon);
      const alert = page.locator('.stage .mf-alert-source');
      await expect(alert.locator('.mf-alert-actions button')).toHaveText('Try again');
      await expect(alert.getByRole('button', { name: 'Dismiss alert' })).toBeVisible();
      const boxes = await alert.evaluate(el => {
        const rect = (selector: string) => el.querySelector(selector)?.getBoundingClientRect().toJSON();
        return { root: el.getBoundingClientRect().toJSON(), message: rect('.mf-alert-message'), actions: rect('.mf-alert-actions'), dismiss: rect('.mf-alert-dismiss') };
      });
      expect(boxes.actions.top).toBeLessThan(boxes.message.bottom);
      expect(boxes.actions.bottom).toBeGreaterThan(boxes.message.top);
      expect(boxes.actions.right).toBeLessThanOrEqual(boxes.root.right + 1);
      expect(boxes.actions.left).toBeGreaterThanOrEqual(boxes.root.left - 1);
      expect(boxes.dismiss.left).toBeGreaterThanOrEqual(boxes.actions.right - 1);
    });
  }
}

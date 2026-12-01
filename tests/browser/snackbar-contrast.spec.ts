import {test, expect} from '@playwright/test';

for (const theme of ['light', 'dark']) for (const colorPreset of ['neutral', 'standard']) {
  test(`Snackbar controls contrast on inverse surface: ${theme} ${colorPreset}`, async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.addInitScript(preferences => localStorage.setItem('materialfluid.preferences', JSON.stringify(preferences)), {theme, colorPreset, locale: 'en'});
    await page.goto('/#/components/snackbar');
    await page.locator('#example-presets button[data-value="action"]').click();
    await page.getByRole('switch', {name: 'Dismissible', exact: true}).check();
    await page.getByRole('button', {name: 'Show snackbar', exact: true}).click();
    const bar = page.locator('.mf-snackbar:visible');
    await expect(bar).toBeVisible();
    // Both color designs must respect the local inverse surface.
    for (const design of ['material', 'previous']) {
      await page.locator('.mf-snackbar-scope').evaluate((el, design) => el.setAttribute('data-color-design', design), design);
      for (const button of [bar.getByRole('button', {name: 'Undo', exact: true}), bar.getByRole('button', {name: 'Dismiss', exact: true})]) {
        for (const state of ['rest', 'hover', 'focus', 'pressed']) {
          await page.mouse.move(0, 0);
          await button.blur();
          if (state === 'hover' || state === 'pressed') await button.hover();
          if (state === 'focus') await button.focus();
          if (state === 'pressed') await page.mouse.down();
          const contrast = await button.evaluate(el => {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 1;
            const context = canvas.getContext('2d')!;
            const rgb = (color: string) => {
              context.clearRect(0, 0, 1, 1);
              context.fillStyle = color;
              context.fillRect(0, 0, 1, 1);
              const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
              return [r, g, b, a / 255];
            };
            const luminance = (channels: number[]) => channels.slice(0, 3).map(value => {
              value /= 255;
              return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
            }).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
            const ratio = (foreground: number[], background: number[]) => {
              const a = luminance(foreground), b = luminance(background);
              return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
            };
            const surface = rgb(getComputedStyle(el.closest('.mf-snackbar')!).backgroundColor);
            const style = getComputedStyle(el), fill = rgb(style.backgroundColor);
            const alpha = fill[3] ?? 1;
            const background = surface.map((value, index) => value * (1 - alpha) + fill[index] * alpha);
            const icon = el.querySelector('svg');
            return {text: ratio(rgb(style.color), background), icon: icon ? ratio(rgb(getComputedStyle(icon).color), background) : 21};
          });
          expect(contrast.text, `${design}/${state}/text`).toBeGreaterThanOrEqual(4.5);
          expect(contrast.icon, `${design}/${state}/icon`).toBeGreaterThanOrEqual(3);
          // Release away from the control to avoid invoking the action.
          if (state === 'pressed') {await page.mouse.move(0, 0); await page.mouse.up();}
        }
      }
    }
  });
}

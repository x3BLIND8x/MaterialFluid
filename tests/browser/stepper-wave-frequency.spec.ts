import { test, expect } from '@playwright/test';

test('Wavy Progress uses a steady Material wave that moves smoothly', async ({ page }) => {
  await page.goto('/#/components/progress');
  await page.locator('#example-presets').getByRole('button', { name: 'wavy', exact: true }).click();
  const progress = page.locator('.demo-primary .mf-progress-source');
  await expect(progress).toHaveAttribute('aria-valuenow', '45');
  const canvas = progress.locator('canvas');
  await expect(canvas).toBeVisible();
  await page.waitForTimeout(650);
  const profile = await canvas.evaluate(node => {
    const surface = node as HTMLCanvasElement;
    const context = surface.getContext('2d')!;
    const center = surface.height / 2;
    const centroid = (fraction: number) => {
      const x = Math.round(surface.width * fraction);
      const pixels = context.getImageData(x, 0, 1, surface.height).data;
      let alpha = 0;
      let weightedY = 0;
      for (let y = 0; y < surface.height; y++) {
        const weight = pixels[y * 4 + 3];
        alpha += weight;
        weightedY += y * weight;
      }
      return alpha ? weightedY / alpha : center;
    };
    return { center, start: centroid(.05), tip: [.36, .40, .43].map(centroid) };
  });
  expect(Math.abs(profile.start - profile.center)).toBeLessThan(1);
  expect(Math.max(...profile.tip.map(position => Math.abs(position - profile.center)))).toBeGreaterThan(.5);
});

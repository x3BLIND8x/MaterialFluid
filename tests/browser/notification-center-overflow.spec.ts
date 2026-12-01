import { test, expect } from "@playwright/test";


for (const width of [1280, 390])
  test(`Notification center clears without a horizontal scrollbar at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/#/components/toast");
    await page.getByRole("button", { name: "Show toast", exact: true }).click();
    await page.getByRole("button", { name: "Hide", exact: true }).click();
    await page
      .getByRole("button", { name: "Notification history", exact: true })
      .click();
    const center = page.locator(".mf-notification-center");
    await expect(center.locator(".mf-notification-card")).toHaveCount(1);
    await expect
      .poll(() =>
        center.evaluate((element) =>
          element.getAnimations().every((animation) => animation.playState === "finished"),
        ),
      )
      .toBe(true);
    const panelBounds = await center.evaluate((element) => {
      const { top, right, bottom } = element.getBoundingClientRect();
      return { top, right, bottom };
    });
    expect(panelBounds.top).toBe(0);
    expect(panelBounds.right).toBe(width);
    expect(panelBounds.bottom).toBe(850);
    const frames = page.evaluate(
      () =>
        new Promise<
          { overflow: string; scrollWidth: number; clientWidth: number }[]
        >((resolve) => {
          const samples: {
              overflow: string;
              scrollWidth: number;
              clientWidth: number;
            }[] = [],
            start = performance.now();
          const frame = () => {
            const body = document.querySelector<HTMLElement>(
              ".mf-notification-center .mf-dialog-body",
            )!;
            samples.push({
              overflow: getComputedStyle(body).overflowX,
              scrollWidth: body.scrollWidth,
              clientWidth: body.clientWidth,
            });
            if (performance.now() - start < 650) requestAnimationFrame(frame);
            else resolve(samples);
          };
          requestAnimationFrame(frame);
        }),
    );
    await center
      .getByRole("button", { name: "Clear all", exact: true })
      .click();
    await expect(center).toContainText("You're all caught up");
    const samples = await frames;
    expect(samples.length).toBeGreaterThan(5);
    expect(
      samples.every(
        (s) =>
          s.overflow === "hidden" ||
          s.overflow === "clip" ||
          s.scrollWidth <= s.clientWidth,
      ),
    ).toBe(true);
  });

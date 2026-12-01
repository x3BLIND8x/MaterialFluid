import { test, expect } from "@playwright/test";
import type { NavigationRailHandle } from "../../src/kit/navigation-rail";
import type { NavigationDrawerHandle } from "../../src/kit/navigation-drawer";
import type { PaginationHandle } from "../../src/kit/pagination";
import type { MaterialFluidPaginationElement } from "../../src/kit/pagination-elements";

for (const component of ["navigation-rail", "navigation-drawer"]) test(`${component} shares one travelling selection pill`, async ({ page }) => {
  await page.goto(`/#/components/${component}`);
  const root = page.locator(component === "navigation-rail" ? ".navigation-rail-preview .mf-rail" : ".navigation-drawer-preview .mf-navigation-drawer").first();
  await expect(root).toBeVisible();
  const pill = root.locator(".mf-destination-selection"), items = root.locator("[data-id]");
  await expect(pill).toHaveCount(1);
  const element = await pill.elementHandle();
  await items.nth(1).click(); await expect(items.nth(1)).toHaveAttribute("aria-current", "page");
  expect(await pill.evaluate((el, original) => el === original, element)).toBe(true);
  expect(await root.locator(".mf-rail-indicator").count()).toBe(0);
  await expect.poll(async () => { const p = (await pill.boundingBox())!, i = (await items.nth(1).boundingBox())!; return Math.abs((p.y + p.height / 2) - (i.y + (component === "navigation-rail" ? 20 : i.height / 2))); }).toBeLessThan(1);
  const selected = await root.evaluate(el => (el as NavigationRailHandle | NavigationDrawerHandle).getActive());
  await items.nth(1).focus(); await page.keyboard.press("ArrowDown");
  expect(await root.evaluate(el => (el as NavigationRailHandle | NavigationDrawerHandle).getActive())).toBe(selected);
  if (component === "navigation-rail") {
    await root.getByRole("button", { name: "Expand navigation", exact: true }).click();
    await expect.poll(async () => (await pill.boundingBox())!.height).toBeGreaterThan(40);
  }
});

test("Pagination has quiet native API, user changes and synchronized documentation", async ({ page }) => {
  await page.goto("/#/components/pagination");
  const root = page.locator(".showcase-canvas .mf-pagination"); await expect(root).toBeVisible();
  await root.evaluate(el => { const events: number[] = []; Object.assign(window, { paginationEvents: events }); const api = el as PaginationHandle; api.on("change", event => events.push(event.page)); api.setTotalPages(5).setPage(99).setPage(2); });
  expect(await root.evaluate(el => (el as PaginationHandle).getPage())).toBe(2);
  expect(await page.evaluate(() => (window as unknown as { paginationEvents: number[] }).paginationEvents)).toEqual([]);
  await root.getByRole("button", { name: "Next page", exact: true }).click();
  await expect(root.getByRole("button", { name: "Page 3", exact: true })).toHaveAttribute("aria-current", "page");
  expect(await page.evaluate(() => (window as unknown as { paginationEvents: number[] }).paginationEvents)).toEqual([3]);
  await root.evaluate(el => (el as PaginationHandle).setDisabled(true));
  expect(await root.locator("button:not(:disabled)").count()).toBe(0);
  await page.getByRole("tab", { name: "Documentation", exact: true }).click();
  await expect(page.locator(".props-table")).toContainText("PaginationHandle");
  await page.getByRole("button", { name: "Web Components", exact: true }).click();
  await expect(page.locator(".usage-code")).toContainText("defineMaterialFluidPagination");
});

test("Pagination Web Component exposes quiet updates, events and reconnect", async ({ page }) => {
  await page.goto("/#/components/pagination");
  await page.evaluate(async () => {
    const { defineMaterialFluidPagination } = await import(/* @vite-ignore */ String("/src/kit/pagination-elements.tsx"));
    defineMaterialFluidPagination("mf-test-pagination");
    const el = document.createElement("mf-test-pagination") as MaterialFluidPaginationElement;
    el.id = "web-pagination"; el.totalPages = 20; el.defaultPage = 3;
    const events: number[] = []; Object.assign(window, { webPageEvents: events }); el.on("change", event => events.push(event.detail.page));
    document.body.prepend(el); await el.updateComplete; el.setPage(6); await el.updateComplete;
  });
  const element = page.locator("#web-pagination"); await expect(element.getByRole("button", { name: "Page 6", exact: true })).toHaveAttribute("aria-current", "page");
  await element.getByRole("button", { name: "Next page", exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as { webPageEvents: number[] }).webPageEvents)).toEqual([7]);
  const result = await element.evaluate(async el => { const api = el as MaterialFluidPaginationElement; api.setTotalPages(4); await api.updateComplete; api.remove(); await Promise.resolve(); document.body.prepend(api); await api.updateComplete; return { page: api.getPage(), total: api.getTotalPages(), native: api.element instanceof HTMLElement }; });
  expect(result).toEqual({ page: 4, total: 4, native: true });
});

test("Cards Tabs uses rounded cards connected to the active panel", async ({ page }) => {
  await page.goto("/#/components/tabs");
  const tabs = page.locator(".tabs-preview .mf-tabs"); await expect(tabs).toHaveAttribute("data-hierarchy", "cards");
  const tab = tabs.getByRole("tab", { name: "Saved", exact: true }); await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  const shape = await tab.evaluate(el => { const s = getComputedStyle(el), indicator = el.querySelector(".mf-selection")!, panel = el.closest(".mf-tabs")!.querySelector('[role="tabpanel"][data-state="active"]')!; return { radius: s.borderTopLeftRadius, bottom: s.borderBottomLeftRadius, sameSurface: getComputedStyle(indicator).backgroundColor === getComputedStyle(panel).backgroundColor }; });
  expect(shape).toEqual({ radius: "14px", bottom: "0px", sameSurface: true });
  await expect(tabs.locator(":scope > .mf-tab-list")).toHaveCSS("border-top-width", "1px");
  await expect(tab.locator(".mf-selection")).toHaveCSS("border-top-width", "1px");
  await expect(tab.locator(".mf-selection")).toHaveCSS("border-bottom-width", "0px");
  await expect(tabs.locator('[role="tabpanel"][data-state="active"]')).toHaveCSS("border-top-width", "0px");
  await tab.focus(); await page.keyboard.press("ArrowRight"); await expect(tabs.getByRole("tab", { name: "Recent", exact: true })).toBeFocused();
  await page.keyboard.press("Enter"); await expect(tabs.getByRole("tabpanel")).toContainText("recently");
});

test("Pagination adapts its page window and restores it after resize", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/#/components/pagination");
  const root = page.locator(".showcase-canvas .mf-pagination"); await expect(root).toBeVisible();
  const pages = root.locator(".mf-page-button"), original = await pages.count();
  await page.getByRole("button", { name: "Switch to Persian", exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => root.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await pages.count()).toBeLessThan(original);
  const paired = await root.locator('.mf-page-button[aria-current="page"]').evaluate(el => {
    const probe = document.createElement("span"); probe.style.color = "var(--mf-on-primary-fill)"; el.append(probe);
    const expected = getComputedStyle(probe).color; probe.remove(); return getComputedStyle(el).color === expected;
  });
  expect(paired).toBe(true);
  await expect(root.getByRole("button", { name: "صفحه بعد", exact: true })).toBeInViewport();
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(pages).toHaveCount(original);
});

test("Cards Tabs is available through the Web Component API", async ({ page }) => {
  await page.goto("/#/components/tabs");
  await page.evaluate(async () => {
    const { defineMaterialFluidTabs } = await import(/* @vite-ignore */ String("/src/kit/tabs-elements.tsx"));
    defineMaterialFluidTabs();
    const host = document.createElement("mf-tabs"); host.id = "web-card-tabs"; host.setAttribute("variant", "cards"); host.setAttribute("value", "one");
    host.innerHTML = '<mf-tab value="one">One</mf-tab><mf-tab value="two">Two</mf-tab>';
    document.body.prepend(host);
  });
  const tabs = page.locator("#web-card-tabs .mf-tabs"); await expect(tabs).toHaveAttribute("data-hierarchy", "cards");
  await tabs.getByRole("tab", { name: "Two", exact: true }).click();
  await expect(tabs.getByRole("tab", { name: "Two", exact: true })).toHaveAttribute("aria-selected", "true");
});

test("card transitions keep every tab label above the moving surface", async ({ page }) => {
  await page.goto("/#/components/tabs");
  const tabs = page.locator(".tabs-preview .mf-tabs");
  await expect(tabs).toHaveAttribute("data-variant", "cards");
  await page.addStyleTag({content: '.tabs-preview .mf-selection { pointer-events:auto !important; }'});
  const result = await tabs.evaluate(async root => {
    const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    let obscured = 0;
    for (const target of [buttons[1], buttons[0], buttons[2]]) {
      target.click();
      for (let frame = 0; frame < 24; frame++) {
        await new Promise(requestAnimationFrame);
        for (const button of buttons) {
          const label = button.querySelector<HTMLElement>('.mf-tab-text')!;
          const box = label.getBoundingClientRect();
          const stack = document.elementsFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          const ink = stack.indexOf(label), surface = stack.findIndex(node => node.matches('.mf-selection'));
          if (ink < 0 || surface >= 0 && surface < ink || getComputedStyle(label).opacity === '0') obscured++;
        }
      }
    }
    const list = root.querySelector<HTMLElement>('[role="tablist"]')!;
    return {obscured, padding: parseFloat(getComputedStyle(list).paddingInlineStart)};
  });
  expect(result.obscured).toBe(0);
  expect(result.padding).toBeGreaterThanOrEqual(12);
});

test("Tabs clips spring overflow while keeping long lists scrollable", async ({ page }) => {
  await page.goto("/#/components/tabs");
  const shell = page.locator('.component-view-tabs');
  await expect(shell).toBeVisible();
  const scrollbars = await shell.evaluate(async root => {
    const list = root.querySelector<HTMLElement>(':scope > [role="tablist"]')!;
    const buttons = list.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    let framesWithScrollbar = 0;
    for (const index of [1, 0]) {
      buttons[index].click();
      for (let frame = 0; frame < 30; frame++) {
        await new Promise(requestAnimationFrame);
        const style = getComputedStyle(list);
        if (style.overflowX === 'auto' && list.scrollWidth > list.clientWidth || style.overflowY === 'auto' && list.scrollHeight > list.clientHeight) framesWithScrollbar++;
      }
    }
    return framesWithScrollbar;
  });
  expect(scrollbars).toBe(0);
  await page.locator('#example-presets').getByRole('button', {name:'scrollable',exact:true}).click();
  const list = page.locator('.tabs-preview [role="tablist"]');
  await expect(list).toHaveAttribute('data-content-overflow','true');
  await expect(list).toHaveCSS('overflow-x','auto');
  expect(await list.evaluate(el => {el.scrollLeft = 100; return el.scrollLeft;})).toBeGreaterThan(0);
  await page.locator('#example-presets').getByRole('button', {name:'standard',exact:true}).click();
  await expect(list).toHaveAttribute('data-content-overflow','false');
  await expect(list).toHaveCSS('overflow-x','hidden');
});

test("Tabs changes selection only on pointer release", async ({ page }) => {
  await page.goto("/#/components/tabs");
  // The shell uses automatic activation; the preview uses manual keyboard activation.
  for (const selector of ['.component-view-tabs', '.tabs-preview .mf-tabs']) {
    const root = page.locator(selector);
    const tabs = root.locator(':scope > [role="tablist"] > [role="tab"]');
    const first = tabs.nth(0), second = tabs.nth(1);
    await expect(first).toHaveAttribute('aria-selected','true');
    const panel = root.locator(':scope > [role="tabpanel"][data-state="active"]');
    const initialContent = await panel.textContent();
    const target = await second.boundingBox();
    await page.mouse.move(target!.x + target!.width / 2, target!.y + target!.height / 2);
    await page.mouse.down();
    await expect(first).toHaveAttribute('aria-selected','true');
    await expect(second).toHaveAttribute('aria-selected','false');
    await expect(second.locator('.mf-selection')).toHaveCount(1);
    await expect(first.locator('.mf-selection')).toHaveCount(0);
    expect(await panel.textContent()).toBe(initialContent);
    await page.mouse.up();
    await expect(second).toHaveAttribute('aria-selected','true');
    await first.click();
    await expect(first).toHaveAttribute('aria-selected','true');
    await page.mouse.move(target!.x + target!.width / 2, target!.y + target!.height / 2);
    await page.mouse.down();
    await expect(second.locator('.mf-selection')).toHaveCount(1);
    await page.mouse.move(0,0);
    await expect(first.locator('.mf-selection')).toHaveCount(1);
    await page.mouse.up();
    await expect(first).toHaveAttribute('aria-selected','true');
  }
});

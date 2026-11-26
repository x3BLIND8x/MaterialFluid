import { test, expect, type Page } from "@playwright/test";
import type { NavigationRailHandle } from "../../src/kit/navigation-rail";
type Fixture = { rail: { current: NavigationRailHandle }; railEvents: { type: string; value?: string; expanded?: boolean }[] };
async function mount(page: Page, props: Record<string, unknown> = {}) {
  await page.goto("/#/components/navigation-rail");
  await page.evaluate(async props => {
    const { default: React } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react.js"));
    const { default: { createRoot } } = await import(/* @vite-ignore */ String("/node_modules/.vite/deps/react-dom_client.js"));
    const { MaterialFluidProvider, NavigationRail, Button } = await import(/* @vite-ignore */ String("/src/kit/index.ts"));
    const root = document.createElement("div"); root.id = "rail-fixture"; document.body.prepend(root);
    const rail = React.createRef(); Object.assign(window, { rail, railEvents: [] });
    const events = (window as unknown as Fixture).railEvents;
    createRoot(root).render(React.createElement(MaterialFluidProvider, { motion: "expressive" },
      React.createElement(Button, { onClick: () => rail.current.expand() }, "Open navigation"),
      React.createElement(NavigationRail, {
        ref: rail, ariaLabel: "Workspace", items: [
          { id: "home", label: "Home", icon: "home", active: true },
          { id: "disabled", label: "Unavailable", icon: "close", disabled: true },
          { id: "mail", label: "Mail", icon: "mail", href: "#mail", badge: 24, badgeLabel: "24 unread" },
          { id: "saved", label: "Saved", icon: "star", badge: true },
        ],
        onSelect: (event: { value: string; originalEvent: MouseEvent }) => { event.originalEvent.preventDefault(); events.push({ type: "select", value: event.value }); },
        onExpand: (event: { expanded: boolean }) => events.push({ type: "expand", ...event }),
        onCollapse: (event: { expanded: boolean }) => events.push({ type: "collapse", ...event }),
        ...props,
      })));
  }, props);
  await expect(page.locator("#rail-fixture").getByRole("button", { name: "Open navigation", exact: true })).toBeVisible();
  return page.locator("#rail-fixture");
}
test("rail retains native ref, stable destinations and keyboard focus through expansion", async ({ page }) => {
  const fixture = await mount(page), rail = fixture.getByRole("navigation", { name: "Workspace", exact: true });
  expect(await rail.evaluate(node => ["sm", "md", "lg"].every(size => {
    node.classList.remove("mf-scale--sm", "mf-scale--md", "mf-scale--lg"); node.classList.add(`mf-scale--${size}`);
    const fits = [...node.querySelectorAll<HTMLElement>(".mf-rail-item")].every(item => { const box = item.getBoundingClientRect(), label = item.querySelector(".mf-rail-label")!.getBoundingClientRect(); return label.top >= box.top && label.bottom <= box.bottom + 1; });
    node.classList.remove(`mf-scale--${size}`); return fits;
  }))).toBe(true);
  const home = rail.getByRole("button", { name: "Home", exact: true }); await home.focus();
  await page.keyboard.press("ArrowDown"); await expect(rail.getByRole("link", { name: "Mail, 24 unread", exact: true })).toBeFocused();
  await expect(home).toHaveAttribute("aria-current", "page");
  await page.evaluate(() => { const api = (window as unknown as Fixture).rail.current; Object.assign(window, { savedDestination: api.querySelector('[data-id="mail"]') }); api.expand().expand(); });
  await expect(rail.getByRole("link", { name: "Mail, 24 unread", exact: true })).toBeFocused();
  expect(await page.evaluate(() => { const api = (window as unknown as Fixture).rail.current; return { native: api instanceof HTMLElement, stable: api.querySelector('[data-id="mail"]') === (window as unknown as { savedDestination: Element }).savedDestination, expanded: api.isExpanded() }; })).toEqual({ native: true, stable: true, expanded: true });
  await page.keyboard.press("End"); await expect(rail.getByRole("button", { name: "Saved, New notification", exact: true })).toBeFocused();
  await page.keyboard.press("Home"); await expect(home).toBeFocused();
  expect(await page.evaluate(() => (window as unknown as Fixture).railEvents)).toEqual([{ type: "expand", expanded: true }]);
});
test("rail modified links and quiet setters preserve source event sequencing and badges", async ({ page }) => {
  const fixture = await mount(page), rail = fixture.getByRole("navigation", { name: "Workspace", exact: true });
  await rail.getByRole("link", { name: "Mail, 24 unread", exact: true }).click({ modifiers: ["Control"] });
  expect(await page.evaluate(() => (window as unknown as Fixture).rail.current.getActive())).toBe("home");
  await rail.getByRole("link", { name: "Mail, 24 unread", exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as Fixture).railEvents)).toEqual([{ type: "select", value: "mail" }]);
  await page.evaluate(() => { const api = (window as unknown as Fixture).rail.current; api.setActive("home").setBadge("home", 10000); });
  await expect(rail.getByRole("button", { name: "Home, 999+", exact: true })).toHaveAttribute("aria-current", "page");
  expect(await page.evaluate(() => (window as unknown as Fixture).railEvents)).toHaveLength(1);
});
test("modal rail uses real modal containment, Escape and opener focus restoration", async ({ page }) => {
  const fixture = await mount(page, { layout: "modal" }), opener = fixture.getByRole("button", { name: "Open navigation", exact: true });
  await opener.click(); const dialog = fixture.locator("dialog.mf-rail"); await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(node => node.matches(":modal"))).toBe(true);
  await expect(dialog.locator('.mf-rail-label').first()).toHaveCSS('animation-name','none');
  await expect(dialog).toHaveCSS('font-size','15px');
  expect(await dialog.evaluate(node=>Math.abs(node.getBoundingClientRect().height-innerHeight))).toBeLessThan(1);
  await expect(dialog).toHaveCSS('border-start-start-radius','0px');
  const toggle = dialog.getByRole("button", { name: "Collapse navigation", exact: true }); await toggle.focus(); await page.keyboard.press("Shift+Tab"); await expect(dialog.getByRole("button", { name: "Saved, New notification", exact: true })).toBeFocused();
  await page.keyboard.press("Tab"); await expect(toggle).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveAttribute('data-closing','true');
  await expect(dialog).not.toHaveAttribute('open','');
  expect(await dialog.evaluate(node=>node.matches(':popover-open')&&!node.matches(':modal'))).toBe(true);
  await expect(opener).toBeFocused();
  await expect(dialog).toHaveAttribute('data-expanded','true');
  await expect(dialog).not.toBeVisible(); await expect(opener).toBeFocused();
  expect(await page.evaluate(() => (window as unknown as Fixture).railEvents)).toEqual([{ type: "expand", expanded: true }, { type: "collapse", expanded: false }]);
});
test("hidden standard rail is inert until expanded, item replacement normalizes selection", async ({ page }) => {
  const fixture = await mount(page, { hideWhenCollapsed: true, showToggle: false });
  await expect(fixture.locator("nav.mf-rail")).toHaveAttribute("inert", "");
  await fixture.getByRole("button", { name: "Open navigation", exact: true }).click();
  await expect(fixture.getByRole("navigation", { name: "Workspace", exact: true })).toBeVisible();
  await page.evaluate(() => (window as unknown as Fixture).rail.current.setItems([{ id: "first", label: "First", icon: "home", active: true, disabled: true }, { id: "next", label: "Next", icon: "mail", active: true }]));
  await expect(fixture.getByRole("button", { name: "Next", exact: true })).toHaveAttribute("aria-current", "page");
});

test("closing rail releases background focus and clicks while its full exit plays",async({page})=>{
 const fixture=await mount(page,{layout:'modal'});
 await fixture.evaluate(node=>{const button=document.createElement('button');button.textContent='Background action';button.style.cssText='position:fixed;right:16px;bottom:16px;z-index:9999';button.onclick=()=>{button.dataset.duringExit=String(node.querySelector('dialog')!.matches(':popover-open'));};node.append(button);});
 await fixture.getByRole('button',{name:'Open navigation',exact:true}).click();
 const dialog=fixture.locator('dialog.mf-rail');await expect(dialog).toHaveAttribute('open','');
 await page.keyboard.press('Escape');
 await expect(dialog).toHaveAttribute('data-closing','true');
 expect(await dialog.evaluate(node=>node.matches(':popover-open')&&!node.matches(':modal'))).toBe(true);
 expect(await dialog.evaluate(node=>parseFloat(getComputedStyle(node).animationDuration))).toBeGreaterThan(.4);
 const background=fixture.getByRole('button',{name:'Background action',exact:true});await background.click();
 await expect(background).toBeFocused();await expect(background).toHaveAttribute('data-during-exit','true');
 await fixture.getByRole('button',{name:'Open navigation',exact:true}).click();
 expect(await dialog.evaluate(node=>node.matches(':modal'))).toBe(true);
 await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();
});

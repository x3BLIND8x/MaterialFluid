import { test, expect, type Page } from "@playwright/test";
import type { MaterialFluidNavigationRailElement } from "../../src/kit/navigation-rail-elements";
async function mount(page: Page, attributes = "") {
  await page.goto("/#/components/navigation-rail");
  await page.evaluate(async attributes => {
    const { defineMaterialFluidNavigationRail } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx")); defineMaterialFluidNavigationRail();
    const root = document.createElement("div"); root.id = "rail-web-fixture";
    root.innerHTML = `<button id="open-web-rail">Open web rail</button><mf-navigation-rail aria-label="Web workspace" value="home" motion="expressive" ${attributes}><mf-navigation-rail-item value="home" icon="home">Home</mf-navigation-rail-item><mf-navigation-rail-item value="mail" icon="mail" href="#mail" badge="12">Mail</mf-navigation-rail-item><button slot="header" id="compose-web">Compose</button></mf-navigation-rail>`;
    document.body.prepend(root);
    const rail = root.querySelector("mf-navigation-rail")!; await rail.updateComplete;
    Object.assign(window, { webRailEvents: [] });
    for (const type of ["change", "expand", "collapse"]) rail.addEventListener(type, event => (window as unknown as { webRailEvents: unknown[] }).webRailEvents.push({ type, detail: (event as CustomEvent).detail }));
    root.querySelector("#open-web-rail")!.addEventListener("click", () => rail.expand());
  }, attributes);
  return page.locator("#rail-web-fixture");
}
test("Web rail preserves defaults, quiet setters, dynamic declarations, badges and app-owned header", async ({ page }) => {
  const fixture = await mount(page), rail = fixture.locator("mf-navigation-rail");
  await expect(rail.getByRole("button", { name: "Home", exact: true })).toHaveAttribute("aria-current", "page");
  await rail.getByRole("button", { name: "Expand navigation", exact: true }).click();
  await expect(rail).toHaveAttribute("expanded", ""); await expect(fixture.locator("#compose-web")).toBeVisible();
  await rail.getByRole("button", { name: "Home", exact: true }).click();
  await rail.getByRole("link", { name: "Mail, 12", exact: true }).click();
  expect(await rail.evaluate((node: MaterialFluidNavigationRailElement) => node.value)).toBe("mail");
  await rail.evaluate(async (node: MaterialFluidNavigationRailElement) => { node.setAttribute("value", "home"); await node.updateComplete; });
  expect(await rail.evaluate((node: MaterialFluidNavigationRailElement) => node.value)).toBe("mail");
  await rail.evaluate(async (node: MaterialFluidNavigationRailElement) => { node.setActive("home").setBadge("home", true, "Unread"); await node.updateComplete; });
  await expect(rail.getByRole("button", { name: "Home, Unread", exact: true })).toHaveAttribute("aria-current", "page");
  await rail.evaluate(async (node: MaterialFluidNavigationRailElement) => { const child = document.createElement("mf-navigation-rail-item"); child.value = "saved"; child.icon = "star"; child.textContent = "Saved"; node.append(child); await new Promise(resolve => setTimeout(resolve, 50)); await node.updateComplete; });
  await expect(rail.getByRole("button", { name: "Saved", exact: true })).toBeVisible();
  await rail.evaluate(async (node: MaterialFluidNavigationRailElement) => { node.querySelector('mf-navigation-rail-item[value="saved"]')!.removeAttribute("icon"); await new Promise(resolve => setTimeout(resolve, 50)); await node.updateComplete; });
  await expect(rail.getByRole("button", { name: "Saved", exact: true })).toBeVisible();
  await expect(rail.locator(":scope > mf-navigation-rail-item")).toHaveCount(3);
});
test("Web modal attribute changes are quiet and reconnect retains real modality and live selection", async ({ page }) => {
  const fixture = await mount(page, 'layout="modal"'), rail = fixture.locator("mf-navigation-rail");
  await rail.evaluate(async (node: MaterialFluidNavigationRailElement) => { node.expanded = true; await node.updateComplete; });
  await expect(rail.getByRole("dialog", { name: "Web workspace", exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { webRailEvents: unknown[] }).webRailEvents)).toEqual([]);
  await rail.evaluate(async (node: MaterialFluidNavigationRailElement) => { node.setActive("mail"); const parent = node.parentElement!; node.remove(); parent.append(node); await node.updateComplete; });
  expect(await rail.evaluate((node: MaterialFluidNavigationRailElement) => ({ modal: node.dialogElement?.matches(":modal"), value: node.value }))).toEqual({ modal: true, value: "mail" });
  await page.keyboard.press("Escape"); await expect(rail).not.toHaveAttribute("expanded");
  expect(await page.evaluate(() => (window as unknown as { webRailEvents: unknown[] }).webRailEvents)).toEqual([{ type: "collapse", detail: null }]);
});
test("rail header compacts a projected Extended FAB quietly and keeps explicit child behavior", async ({ page }) => {
  await mount(page);
  const result = await page.evaluate(async () => {
    const { defineMaterialFluidExtendedFAB } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx")); defineMaterialFluidExtendedFAB();
    const rail = document.querySelector("mf-navigation-rail")!;
    const fab = document.createElement("mf-extended-fab"); fab.slot = "header"; fab.setAttribute("icon", "plus"); fab.textContent = "Compose message";
    document.querySelector("#compose-web")!.replaceWith(fab); await new Promise(resolve => setTimeout(resolve, 80)); await rail.updateComplete; await fab.updateComplete;
    const events: string[] = []; fab.addEventListener("expand", () => events.push("expand")); fab.addEventListener("collapse", () => events.push("collapse"));
    const read = () => { const button = fab.querySelector("button")!, label = fab.querySelector(".mf-extended-fab-label")!; return { width: button.getBoundingClientRect().width, height: button.getBoundingClientRect().height, label: label.getBoundingClientRect().width }; };
    await new Promise(resolve => setTimeout(resolve, 700)); const collapsed = read();
    rail.expand(); await rail.updateComplete; await new Promise(resolve => setTimeout(resolve, 700)); const expanded = read();
    rail.collapse(); await rail.updateComplete; await new Promise(resolve => setTimeout(resolve, 700)); const collapsedAgain = read();
    const quiet = events.length; fab.collapse(); fab.expand(); await fab.updateComplete;
    const sameNode = rail.contains(fab); document.body.append(fab); await fab.updateComplete; await new Promise(resolve => setTimeout(resolve, 700)); const detached = read(); fab.remove();
    return { collapsed, expanded, collapsedAgain, quiet, events, sameNode, detached };
  });
  expect(result.collapsed.width).toBeCloseTo(56, 0); expect(result.collapsed.label).toBe(0); expect(result.expanded.width).toBeGreaterThan(100); expect(result.expanded.label).toBeGreaterThan(50); expect(result.collapsedAgain.width).toBeCloseTo(56, 0); expect(result.quiet).toBe(0); expect(result.events).toEqual(["collapse", "expand"]); expect(result.sameNode).toBe(true);
  expect(result.detached.label).toBeGreaterThan(50);
});
test("prefixed rail retains header, dirty selection and raw listeners after a full disconnect", async ({ page }) => {
  await mount(page);
  const result = await page.evaluate(async () => {
    const { defineMaterialFluidNavigationRail } = await import(/* @vite-ignore */ String("/src/kit/elements.tsx")); defineMaterialFluidNavigationRail("test-navigation-rail");
    const host = document.createElement("test-navigation-rail") as MaterialFluidNavigationRailElement;
    host.innerHTML = '<test-navigation-rail-item value="home" icon="home">Home</test-navigation-rail-item><test-navigation-rail-item value="mail" icon="mail">Mail</test-navigation-rail-item><button slot="header">Create</button>';
    host.defaultValue = "home"; document.body.append(host); await host.updateComplete;
    const header = host.querySelector('[slot="header"]'), selected: string[] = []; const listener = (event: { value: string }) => selected.push(event.value);
    host.on("select", listener); host.setActive("mail"); host.expand(); await host.updateComplete; host.defaultValue = "home";
    host.remove(); await new Promise(resolve => setTimeout(resolve, 30)); const retainedDetached = host.contains(header);
    document.body.append(host); await host.updateComplete; host.querySelector<HTMLButtonElement>('[data-id="home"]')!.click(); await host.updateComplete;
    const response = { retainedDetached, sameHeader: host.contains(header), active: host.value, selected, expanded: host.isExpanded() };
    host.off("select", listener); host.destroy(); return response;
  });
  expect(result).toEqual({ retainedDetached: true, sameHeader: true, active: "home", selected: ["home"], expanded: true });
});

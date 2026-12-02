import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { MaterialFluidButtonElement } from "../../src/kit/elements";
async function choose(page: import("@playwright/test").Page, label: string, option: string) {
  await page.getByRole("combobox", {name:label, exact:true}).click();
  await page.getByRole("option", {name:option, exact:true}).click();
}

test("Button configuration updates sizes, icons, loading, and the React recipe", async ({page}) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/#/components/button");
  const preview = page.locator(".stage button.mf-button");
  await expect(preview).toHaveText("Save changes");
  await choose(page, "size", "xs");
  await expect.poll(() => preview.evaluate(element => element.getBoundingClientRect().height)).toBeCloseTo(24, 0);
  await choose(page, "size", "xl");
  await expect.poll(() => preview.evaluate(element => element.getBoundingClientRect().height)).toBeCloseTo(96, 0);
  await choose(page, "size", "md");
  await page.getByRole("button", {name:"icon: Component default", exact:true}).click();
  const picker = page.getByRole("dialog", {name:"Choose an icon"});
  await picker.getByRole("searchbox", {name:"Search icons"}).fill("rocket_launch");
  await picker.getByRole("button", {name:"rocket_launch", exact:true}).click();
  await expect(preview.locator('[data-icon-name="rocket_launch"]')).toBeVisible();
  await choose(page, "iconPosition", "end");
  await page.getByRole("textbox", {name:"text", exact:true}).fill("Launch");
  await expect(preview).toHaveText("Launch");
  await choose(page, "loading", "true");
  await expect(preview).toBeDisabled();
  await choose(page, "loading", "false");
  await expect(preview).toBeEnabled();
  await page.getByRole("tab", {name:"Documentation", exact:true}).click();
  await expect(page.locator(".mf-code-block")).toContainText('"icon":"rocket_launch"');
  await expect(page.locator(".mf-code-block")).toContainText('"iconPosition":"end"');
  expect(errors).toEqual([]);
});
test("Web Component uses the real Button API, emits selection and retains native form behavior",async({page})=>{
  await page.goto("/#/components/button");
  await page.evaluate(async()=>{
    const {defineMaterialFluidButton}=await import(/* @vite-ignore */ String("/src/kit/elements.tsx"));defineMaterialFluidButton();
    const form=document.createElement("form");form.id="element-test";form.innerHTML='<input name="project" value="Original" aria-label="Project"><mf-button id="web-example" variant="tonal" toggle value="favorite">Favorite</mf-button>';
    document.body.append(form);const element=document.querySelector<MaterialFluidButtonElement>("#web-example")!;await element.updateComplete;
    element.addEventListener("change",event=>{form.dataset.selection=JSON.stringify((event as CustomEvent).detail);});
    form.addEventListener("submit",event=>{event.preventDefault();form.dataset.submitted=String(new FormData(form,(event as SubmitEvent).submitter).get("action"));});
  });
  const host=page.locator("#web-example"),button=host.getByRole("button",{name:"Favorite",exact:true});
  expect(await host.evaluate(node => {
    let focused = 0, blurred = 0;
    node.addEventListener("focus", () => focused++, { once: true });
    node.addEventListener("blur", () => blurred++, { once: true });
    (node as MaterialFluidButtonElement).focus();
    document.querySelector<HTMLInputElement>("#element-test input")!.focus();
    return { focused, blurred };
  })).toEqual({ focused: 1, blurred: 1 });
  await button.click();await expect(button).toHaveAttribute("aria-pressed","true");await expect(page.locator("#element-test")).toHaveAttribute("data-selection",JSON.stringify({selected:true,value:"favorite"}));
  await host.evaluate(async(node)=>{const element=node as MaterialFluidButtonElement;await element.setLoading(true,"Saving");});await expect(host.getByRole("button",{name:"Saving",exact:true})).toBeDisabled();
  await host.evaluate(async(node)=>{const element=node as MaterialFluidButtonElement;await element.setLoading(false);await element.setProgress(42);});await expect(host.getByRole("progressbar")).toHaveAttribute("aria-valuenow","42");await expect(host.getByRole("button",{name:"Favorite",exact:true})).toBeEnabled();
  await host.evaluate(async(node)=>{const element=node as MaterialFluidButtonElement;await element.hideProgress();element.toggle=false;element.type="submit";element.name="action";element.value="save";element.text="Submit";await element.updateComplete;});
  await host.getByRole("button",{name:"Submit",exact:true}).click();await expect(page.locator("#element-test")).toHaveAttribute("data-submitted","save");
  await page.locator('#element-test input').fill("Changed");await host.evaluate(async(node)=>{const element=node as MaterialFluidButtonElement;element.type="reset";element.text="Reset";await element.updateComplete;});await host.getByRole("button",{name:"Reset",exact:true}).click();await expect(page.locator('#element-test input')).toHaveValue("Original");
  await host.evaluate(async(node)=>{const element=node as MaterialFluidButtonElement;element.setAttribute("aria-label","Icon action");element.text="";element.icon="check";await element.updateComplete;});await expect(host.getByRole("button",{name:"Icon action",exact:true})).toBeVisible();
  expect((await new AxeBuilder({page}).include("#element-test").withTags(["wcag2a","wcag2aa"]).analyze()).violations).toEqual([]);
  await host.evaluate(async node => {
    const element = node as MaterialFluidButtonElement;
    const parent = element.parentElement!;
    element.remove(); await Promise.resolve();
    element.removeAttribute("text"); element.removeAttribute("icon"); element.removeAttribute("aria-label");
    parent.append(element); await element.updateComplete;
  });
  await expect(host.getByRole("button", {name:"Favorite",exact:true})).toBeVisible();
});
for (const config of [{locale:"en",theme:"light",width:1440},{locale:"fa",theme:"dark",width:1440},{locale:"en",theme:"dark",width:390},{locale:"fa",theme:"light",width:390}]) {
  test(`Button configuration ${config.locale} ${config.theme} ${config.width}`, async ({page}) => {
    await page.setViewportSize({width:config.width,height:900});
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.addInitScript(value => localStorage.setItem("materialfluid.showcase.display", JSON.stringify(value)), config);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/#/components/button");
    await expect(page.locator(".configuration-groups")).toBeVisible();
    await expect(page.locator(".stage button.mf-button")).toHaveText(config.locale === "fa" ? "ذخیره تغییرات" : "Save changes");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    expect((await new AxeBuilder({page}).include(".content").withTags(["wcag2a","wcag2aa"]).analyze()).violations).toEqual([]);
    expect(errors).toEqual([]);
  });
}
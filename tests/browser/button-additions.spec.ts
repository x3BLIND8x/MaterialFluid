import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { MaterialFluidButtonElement } from "../../src/kit/elements";
async function choose(page: import("@playwright/test").Page, label: string, option: string) {
  await page.getByRole("combobox", {name:label, exact:true}).click();
  await page.getByRole("option", {name:option, exact:true}).click();
}

test("Button playground applies reference options to the preview and React recipe", async ({page}) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/#/components/button");
  const preview = page.locator(".button-playground-stage .button-preview-form > button");
  const stage = page.locator(".button-playground-stage");
  const group = (name: string) => page.getByRole("group", {name, exact:true});
  const option = (name: string, value: string) => group(name).getByRole("button", {name:value, exact:true});
  const width = () => preview.evaluate(element => element.getBoundingClientRect().width);
  const height = () => preview.evaluate(element => element.getBoundingClientRect().height);
  await expect(preview).toHaveText("Create item");
  await expect(stage.getByRole("status")).toHaveText("Ready");
  await preview.focus();
  await page.keyboard.press("Space");
  await expect(stage.getByRole("status")).toContainText("1");

  const size = page.getByRole("slider", {name:"Size", exact:true});
  await expect(size).toHaveAttribute("aria-valuetext", "Medium");
  await expect.poll(height).toBeCloseTo(56, 0);
  await size.focus();
  await page.keyboard.press("Home");
  await expect.poll(height).toBeCloseTo(32, 0);
  await page.keyboard.press("ArrowRight");
  await expect.poll(height).toBeCloseTo(40, 0);
  await page.keyboard.press("End");
  await expect.poll(height).toBeCloseTo(136, 0);
  await page.keyboard.press("ArrowLeft");
  await expect(size).toHaveAttribute("aria-valuetext", "Large");
  await expect.poll(height).toBeCloseTo(96, 0);

  for (const [name, className] of [["Tonal","tonal"], ["Outlined","outlined"], ["Text","text"], ["Filled","filled"]]) {
    await option("Appearance", name).click();
    await expect(preview).toHaveClass(new RegExp("mf-button--" + className));
  }
  await option("Color", "Error").click();
  await expect(preview).toHaveClass(/mf-button--danger/);
  await option("Appearance", "Elevated").click();
  await expect(preview).not.toHaveCSS("box-shadow", "none");
  await option("Shape", "Square").click();
  await expect(preview).toHaveCSS("border-top-left-radius", "16px");
  const normalWidth = await width();
  await option("Width", "Narrow").click();
  await expect.poll(width).toBeLessThan(normalWidth);
  await option("Width", "Wide").click();
  await expect.poll(width).toBeGreaterThan(normalWidth);

  await choose(page, "Leading icon", "None");
  await expect(preview.locator(".mf-action-icon")).toHaveCount(0);
  const iconSelect = page.getByRole("combobox", {name:"Leading icon", exact:true});
  await iconSelect.click();
  const favorite = page.getByRole("option", {name:"Favorite", exact:true});
  await expect(favorite.locator('[data-icon-name="heart"]')).toBeVisible();
  await favorite.click();
  await expect(iconSelect.locator('[data-icon-name="heart"]')).toBeVisible();
  await expect(preview.locator('[data-icon-name="heart"]')).toBeVisible();
  await choose(page, "Leading icon", "Arrow");
  await expect(preview.locator('[data-icon-name="arrow-right"]')).toBeVisible();
  await option("Direction", "RTL").click();
  await expect(preview).toHaveCSS("direction", "rtl");
  await page.getByRole("textbox", {name:"Label", exact:true}).fill("Launch");
  await expect(preview).toHaveText("Launch");

  const selected = page.getByRole("switch", {name:"Selected", exact:true});
  await expect(selected).toBeDisabled();
  await option("Behavior", "Toggle").click();
  await expect(option("Color", "Error")).toBeDisabled();
  await selected.click();
  await expect(preview).toHaveAttribute("aria-pressed", "true");
  await preview.click();
  await expect(selected).not.toBeChecked();

  const disabled = page.getByRole("switch", {name:"Disabled", exact:true});
  await disabled.click();
  await expect(preview).toBeDisabled();
  await disabled.click();
  await expect(preview).toBeEnabled();

  const expand = page.getByRole("button", {name:"Expand preview", exact:true});
  await expand.click();
  const dialog = page.getByRole("dialog", {name:"Button preview", exact:true});
  await expect(dialog.getByRole("button", {name:"Launch", exact:true})).toBeVisible();
  await expect(dialog.getByRole("button", {name:"Launch", exact:true})).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(expand).toBeFocused();

  await expect(page.getByText("More Button properties", {exact:true})).toHaveCount(0);
  await page.getByRole("tab", {name:"Documentation / API", exact:true}).click();
  const recipe = page.locator(".mf-code-block");
  await expect(recipe).toContainText('icon="arrow-right"');
  await expect(recipe).toContainText('dir="rtl"');
  await expect(recipe).toContainText('toggle={true}');
  await expect(recipe).toContainText('"--mf-ui-radius":"16px"');
  await expect(recipe).not.toContainText('variant="elevated"');

  await page.getByRole("tab", {name:"Preview", exact:true}).click();
  await page.getByRole("button", {name:"Reset", exact:true}).click();
  await expect(preview).toHaveText("Create item");
  await expect(size).toHaveAttribute("aria-valuetext", "Medium");
  expect(errors).toEqual([]);
});
test("Button toggle colors and icon-only widths follow the showcase controls", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/#/components/button");
  const option = (group: string, value: string) => page.getByRole("group", {name:group, exact:true})
    .getByRole("button", {name:value, exact:true});
  const sample = page.locator(".button-playground-stage .button-preview-form > button");
  const color = () => sample.evaluate(button => getComputedStyle(button).backgroundColor);
  const primary = await color();
  await expect(page.getByRole("group", {name:"Appearance", exact:true})).toHaveAttribute("data-kind", "connected");
  await expect(option("Appearance", "Filled")).toHaveCSS("background-color", primary);
  await option("Behavior", "Toggle").focus();
  await page.keyboard.press("Space");
  for (const variant of ["Filled", "Tonal", "Elevated", "Outlined", "Text"]) {
    await option("Appearance", variant).click();
    await expect(sample).toHaveAttribute("aria-pressed", "false");
    if (variant === "Filled") await expect(sample).not.toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
    const off = await color();
    await sample.click();
    await page.mouse.move(0, 0);
    await expect(sample).toHaveAttribute("aria-pressed", "true");
    if (variant === "Text") {
      await expect(sample).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    } else {
      await expect(sample).not.toHaveCSS("background-color", off);
      if (variant === "Filled") {
        await expect(sample).toHaveCSS("background-color", primary);
        await expect(sample).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
      }
    }
    await sample.click();
  }

  await option("Appearance", "Filled").click();
  await choose(page, "Leading icon", "None");
  await page.getByRole("textbox", {name:"Label", exact:true}).fill("  ");
  await expect(sample).toHaveAccessibleName("Add");
  await expect(sample).toHaveText("");
  await expect(page.getByRole("combobox", {name:"Leading icon"})).toContainText("Add");
  const size = page.getByRole("slider", {name:"Size", exact:true});
  const box = () => sample.evaluate((button: HTMLButtonElement) => ({width:button.offsetWidth, height:button.offsetHeight}));
  await size.focus();
  await page.keyboard.press("Home");
  await expect.poll(box).toEqual({width:32, height:32});
  await page.keyboard.press("End");
  await expect.poll(box).toEqual({width:136, height:136});
  await option("Width", "Narrow").click();
  await expect.poll(async () => (await box()).width).toBeLessThan(136);
  await option("Width", "Wide").click();
  await expect.poll(async () => (await box()).width).toBeGreaterThan(136);
  await expect.poll(async () => (await box()).height).toBe(136);

  await page.getByRole("tab", {name:"Documentation / API", exact:true}).click();
  const recipe = page.locator(".mf-code-block");
  await expect(recipe).toContainText("<IconButton");
  await expect(recipe).toContainText('width="wide"');
  await expect(recipe).toContainText('label="Add"');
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
for (const config of [{locale:"en",theme:"light",width:1440},{locale:"fa",theme:"dark",width:1440},{locale:"en",theme:"dark",width:390},{locale:"fa",theme:"light",width:320}]) {
  test(`Button configuration ${config.locale} ${config.theme} ${config.width}`, async ({page}) => {
    await page.setViewportSize({width:config.width,height:900});
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.addInitScript(value => localStorage.setItem("materialfluid.showcase.display", JSON.stringify(value)), config);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/#/components/button");
    await expect(page.locator(".button-playground-controls")).toBeVisible();
    await expect(page.locator(".button-playground-stage .button-preview-form > button")).toHaveText(config.locale === "fa" ? "ایجاد مورد" : "Create item");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    expect((await new AxeBuilder({page}).include(".content").withTags(["wcag2a","wcag2aa"]).analyze()).violations).toEqual([]);
    if (config.width === 320) {
      await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
      const size = page.getByRole("slider", {name:"اندازه", exact:true});
      await size.focus();
      await page.keyboard.press("End");
      await page.getByRole("textbox", {name:"برچسب", exact:true}).fill("باز کردن تنظیمات پیشرفته حساب کاربری");
      const fits = await page.locator(".button-preview-form > button").evaluate(button => {
        const sample = button.getBoundingClientRect();
        const stage = button.closest(".button-playground-stage")!.getBoundingClientRect();
        return sample.left >= stage.left && sample.right <= stage.right &&
          document.documentElement.scrollWidth <= window.innerWidth + 1;
      });
      expect(fits).toBe(true);
    }
    expect(errors).toEqual([]);
  });
}

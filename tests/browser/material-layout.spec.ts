import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
const { catalogue } = JSON.parse(readFileSync(new URL("../../src/showcase/catalogue.json", import.meta.url), "utf8")) as { catalogue: { id: string; name: string; family: string }[] };

for (const viewport of [
  { width: 1440, height: 1000 },
  { width: 390, height: 844 },
])
  test(`all catalogue components and appearance variants fit at ${viewport.width}px`, async ({
    page,
  }) => {
    test.setTimeout(300000);
    page.setDefaultTimeout(8000);
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(
      (theme) =>
        localStorage.setItem(
          "materialfluid.preferences",
          JSON.stringify({ theme, locale: "en" }),
        ),
      viewport.width === 390 ? "dark" : "light",
    );
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    let checked = 0;
    for (const entry of catalogue) {
      await page.goto(`/#/components/${entry.id}`);
      const name =
        entry.name === "AnimatedIcon"
          ? "Icons"
          : entry.name
              .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
              .replace(/([a-z])([A-Z])/g, "$1 $2");
      await expect(
        page.getByRole("heading", { level: 1, name, exact: true }),
      ).toBeVisible();
      await expect(page.locator('[aria-label="Loading example"]')).toHaveCount(0);
      const medium = page
        .locator(".button-configuration:visible fieldset")
        .filter({ has: page.locator("legend").filter({ hasText: /^Size$/ }) })
        .locator('button[data-value="md"]');
      if ((await medium.count()) === 1) await medium.click();
      expect
        .soft(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          entry.name,
        )
        .toBe(true);
      const groups = await page
        .locator(".button-configuration:visible fieldset.foundation-control-group")
        .evaluateAll((fields) =>
          fields.flatMap((field) => {
            const name =
              field.querySelector(":scope > legend")?.textContent?.trim() ?? "";
            return /^(variant|treatment|presentation|style|layout|type|input mode|selection mode|calendar mode|shape|tone|orientation)$/i.test(
              name,
            )
              ? [
                  {
                    name,
                    values: [
                      ...field.querySelectorAll<HTMLButtonElement>(
                        "button[data-value]",
                      ),
                    ]
                      .filter((button) => !button.disabled)
                      .map((button) => button.dataset.value!),
                  },
                ]
              : [];
          }),
        );
      for (const group of groups) {
        for (const value of group.values) {
          const choice = page
            .locator(".button-configuration:visible fieldset.foundation-control-group")
            .filter({
              has: page.locator("legend").filter({hasText:new RegExp(`^${group.name}$`)}),
            })
            .locator(`button[data-value="${value}"]`);
          if ((await choice.count()) !== 1) continue;
          await test.step(`${entry.name}/${group.name}/${value}`, () =>
            choice.click());
          await page.keyboard.press("Escape");
          await expect(
            page.locator(".button-configuration").first(),
          ).toBeVisible();
          expect
            .soft(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth + 1,
              ),
              `${entry.name}/${value}`,
            )
            .toBe(true);
          checked++;
        }
      }
    }
    expect(errors).toEqual([]);
    expect(checked).toBeGreaterThan(30);
    console.log(
      `${catalogue.length} components, ${checked} appearance variants at ${viewport.width}px`,
    );
  });

test("Material Medium action and field metrics stay consistent across treatments", async ({
  page,
}) => {
  await page.goto("/#/components/button");
  for (const value of ["filled", "tonal", "outlined", "ghost", "danger"]) {
    const choice = page.locator(
      '#button-appearance button[data-value="' + value + '"]',
    );
    if (await choice.count()) await choice.click();
    const button = page.locator(".button-preview-form > button");
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(47.9);
    await expect(button).toHaveCSS("font-size", "14px");
  }
  for (const id of ["text-field", "select", "combobox", "multi-select"]) {
    await page.goto(`/#/components/${id}`);
    const field = page.locator(".demo-primary .mf-field.mf-scale--md").first();
    await expect(field).toBeVisible();
    const control = field.locator(".mf-input-wrap,.mf-select-trigger").first();
    await expect(control).toHaveCSS("min-height", "56px");
  }
});

test('coarse pointer RTL layouts keep Material targets and fit the viewport',async({browser})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const page=await context.newPage();
 await page.emulateMedia({reducedMotion:'reduce'});await page.addInitScript(()=>localStorage.setItem('materialfluid.preferences',JSON.stringify({locale:'fa',theme:'dark'})));
 for(const id of ['button','text-field','toast','table','time-picker']){
  await page.goto(`/#/components/${id}`);await expect(page.locator('h1')).toBeVisible();await expect(page.locator('[aria-label="بارگیری نمونه"]')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id).toBe(true);
  const dimensions=await page.locator('.demo-primary button.mf-scale--md:visible,.timepicker-preview button.mf-scale--md:visible').evaluateAll(buttons=>buttons.map(button=>(button as HTMLElement).offsetHeight));
  for(const height of dimensions)expect(height,id).toBeGreaterThanOrEqual(48);
 }
 await context.close();
});

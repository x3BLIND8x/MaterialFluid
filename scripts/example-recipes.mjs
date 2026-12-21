import { catalogue } from "../src/showcase/catalogue.ts";
import { reactRecipe } from "../src/showcase/recipe.ts";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const folder = ".cache/package-smoke/examples-current";
await rm(folder, { recursive: true, force: true });
await mkdir(folder, { recursive: true });
for (const entry of catalogue) {
  for (const locale of ["en", "fa"]) {
    await writeFile(`${folder}/${entry.id}-${locale}.tsx`, reactRecipe(entry, {}, locale === "fa"));
  }
}
let variantCount = 0;
for (const entry of catalogue) {
  const controls = (await import("../src/showcase/generated-controls.json", { with: { type: "json" } })).default[entry.id] ?? [];
  const variant = controls.find(property => property.name === "variant");
  if (!variant) continue;
  const values = variant.type.split("|").map(value => value.trim().replace(/^['"]|['"]$/g, ""));
  if (values.length < 2 || values.some(value => !/^[a-z][a-z0-9-]*$/.test(value))) continue;
  for (const value of values) {
    await writeFile(`${folder}/${entry.id}-variant-${value}.tsx`, reactRecipe(entry, {variant:value}, false));
    variantCount++;
  }
}
let scalarCount = 0;
for (const entry of catalogue) {
  const controls = (await import("../src/showcase/generated-controls.json", { with: { type: "json" } })).default[entry.id] ?? [];
  for (const property of controls) {
    if (property.name === "variant" || !/^[a-zA-Z][\w]*$/.test(property.name)) continue;
    const type = property.type.trim();
    const values = type === "boolean" ? [true, false] : type === "true" ? [true] : type === "false" ? [false] : type === "number" ? [1] : type === "string" ? ["Example"] : type.split("|").map(value => value.trim().replace(/^['"]|['"]$/g, ""));
    if (!values.length || values.length > 12 || values.some(value => typeof value === "string" && type !== "string" && (!/^[a-z][a-z0-9-]*$/.test(value) || ["string","number","boolean","undefined","null"].includes(value)))) continue;
    for (const [index, value] of values.entries()) {
      await writeFile(`${folder}/${entry.id}-scalar-${property.name}-${index}.tsx`, reactRecipe(entry, {[property.name]:value}, false));
      scalarCount++;
    }
  }
}
for (const id of ["radio-group", "select", "multi-select", "combobox"]) {
  const entry = catalogue.find(item => item.id === id);
  if (!entry) throw Error(`Missing choice component ${id}`);
  const options = [{value:"alpha",label:"Alpha"},{value:"beta",label:"Beta"}];
  const overrides = id === "combobox" ? {options} : {options, defaultValue:id === "multi-select" ? ["alpha"] : "alpha"};
  await writeFile(`${folder}/${id}-configured.tsx`, reactRecipe(entry, overrides, false));
}
for (const id of ["navigation-bar", "navigation-drawer", "navigation-rail", "side-navigation", "stepper"]) {
  const entry = catalogue.find(item => item.id === id);
  if (!entry) throw Error(`Missing navigation component ${id}`);
  await writeFile(`${folder}/${id}-destinations-configured.tsx`, reactRecipe(entry, {items:[{value:"alpha",label:"Alpha"},{value:"beta",label:"Beta"}], defaultValue:"alpha"}, false));
}
const carousel = catalogue.find(item => item.id === "carousel");
if (!carousel) throw Error("Missing Carousel");
await writeFile(`${folder}/carousel-slides-configured.tsx`, reactRecipe(carousel, {slides:[{content:"First slide"},{content:"Second slide"}]}, false));
const table = catalogue.find(item => item.id === "table");
if (!table) throw Error("Missing Table");
await writeFile(`${folder}/table-rows-configured.tsx`, reactRecipe(table, {data:[{id:"1",name:"Mina"},{id:"2",name:"Arman"}]}, false));
const tabs = catalogue.find(item => item.id === "tabs");
if (!tabs) throw Error("Missing Tabs");
await writeFile(`${folder}/tabs-items-configured.tsx`, reactRecipe(tabs, {items:[{value:"alpha",label:"Alpha",content:"Content"}], defaultValue:"alpha"}, false));
const accordion = catalogue.find(item => item.id === "accordion");
if (!accordion) throw Error("Missing Accordion");
await writeFile(`${folder}/accordion-items-configured.tsx`, reactRecipe(accordion, {type:"multiple", items:[{value:"first",title:"First",content:"Content"}], defaultValue:["first"]}, false));
await writeFile(".cache/package-smoke/tsconfig.examples.json", JSON.stringify({
  compilerOptions: { target: "ES2022", module: "ESNext", moduleResolution: "Bundler", jsx: "react-jsx", strict: true, skipLibCheck: true, noEmit: true, esModuleInterop: true },
  include: ["examples-current/*.tsx"]
}));
const result = spawnSync(process.execPath, ["node_modules/typescript/bin/tsc", "-p", ".cache/package-smoke/tsconfig.examples.json"], { encoding: "utf8" });
if (result.status !== 0) throw Error(result.stdout || result.stderr);
console.log(`${catalogue.length * 2} default, ${variantCount} variant, ${scalarCount} scalar, and 4 configured choice recipes typecheck against the installed package.`);

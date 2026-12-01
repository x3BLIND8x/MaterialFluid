import { spawnSync } from "node:child_process";
import { mkdir, writeFile, readFile, cp } from "node:fs/promises";
import { resolve, join, dirname } from "node:path";
import { createHash } from "node:crypto";
import { existsSync, realpathSync } from "node:fs";
const root = process.cwd();
const npmCLI = process.env.npm_execpath ?? [
  join(dirname(process.execPath), "node_modules/npm/bin/npm-cli.js"),
  join(dirname(process.execPath), "../lib/node_modules/npm/bin/npm-cli.js"),
].find(existsSync);
if (!npmCLI) throw Error("Run this check with npm run smoke so npm can be located.");
const npmEntry = realpathSync(npmCLI);
const run = (args, cwd = root) => {
  const r = spawnSync(
    process.execPath,
    [npmEntry, ...args, "--cache", join(root, ".cache/npm")],
    { cwd, encoding: "utf8" },
  );
  if (r.status !== 0) throw Error(r.stderr || r.stdout);
  if (!r.stdout.trim() && args.includes("--json")) throw Error("npm returned no package metadata; check npm cache permissions.");
  return r.stdout;
};
const packDirectory = resolve(".cache/smoke-packs");
await mkdir(packDirectory, { recursive: true });
const packResult = JSON.parse(run(["pack", "--json", "--offline", "--ignore-scripts", "--pack-destination", packDirectory]));
const packed = Array.isArray(packResult) ? packResult[0] : Object.values(packResult)[0];
const packedFile = join(packDirectory, packed.filename);
const packageFiles = new Set(packed.files.map(file => file.path));
const allowedRoots = new Set(["dist", "licenses", "README.md", "THIRD_PARTY_NOTICES.md", "LICENSE", "package.json"]);
for (const file of packageFiles) {
  if (!allowedRoots.has(file.split("/")[0]) || /\.(?:tsbuildinfo|log|tgz|zip|tar)$/.test(file))
    throw Error(`Unexpected file in published package: ${file}`);
}
const metadata = JSON.parse(await readFile("package.json", "utf8"));
function checkExport(target) {
  if (typeof target === "string") {
    const path = target.replace(/^\.\//, "");
    if (path.includes("*")) {
      const [prefix, suffix] = path.split("*");
      if (![...packageFiles].some(file => file.startsWith(prefix) && file.endsWith(suffix)))
        throw Error(`Empty package export: ${target}`);
    } else if (!packageFiles.has(path)) throw Error(`Missing package export: ${target}`);
  } else for (const value of Object.values(target)) checkExport(value);
}
checkExport(metadata.exports);
for (const file of metadata.files.filter(file => file !== "dist" && file !== "licenses/provenance"))
  if (!packageFiles.has(file)) throw Error(`Missing package asset or license: ${file}`);
console.log(`${packageFiles.size} package files checked; all exports and required assets are present`);
const digest = createHash("sha256")
  .update(await readFile(packedFile))
  .digest("hex")
  .slice(0, 16);
const tarball = resolve(".cache/smoke-packs", `materialfluid-${digest}.tgz`);
await mkdir(dirname(tarball), { recursive: true });
await cp(packedFile, tarball);
const dir = resolve(".cache/package-smoke");
await mkdir(dir, { recursive: true });
await writeFile(
  join(dir, "package.json"),
  JSON.stringify({
    name: "materialfluid-smoke",
    private: true,
    type: "module",
    dependencies: {
      materialfluid: `file:${tarball.replaceAll("\\", "/")}`,
      react: "^19.0.0",
      "react-dom": "^19.0.0",
    },
  }),
);
run(["install", "--prefer-offline", "--ignore-scripts", "--no-audit", "--no-fund"], dir);
await writeFile(
  join(dir, "smoke.mjs"),
  `import React from 'react';import { renderToStaticMarkup } from 'react-dom/server';import * as kit from 'materialfluid';const html=renderToStaticMarkup(React.createElement(kit.Button,null,'Working'));if(!html.includes('Working'))throw Error('Render failed');const fab=renderToStaticMarkup(React.createElement(kit.FAB,{ariaLabel:'Create',color:'primary-container',size:'default',icon:'plus'}));if(!fab.includes('data-fab-size="default"')||!fab.includes('aria-label="Create"'))throw Error('FAB render failed');const extended=renderToStaticMarkup(React.createElement(kit.ExtendedFAB,{text:'Compose',icon:'plus'}));if(!extended.includes('mf-extended-fab-label')||!extended.includes('Compose')||extended.includes('aria-label='))throw Error('Extended FAB render/name failed');const switchMarkup=renderToStaticMarkup(React.createElement(kit.MaterialFluidProvider,{motion:'expressive'},React.createElement(kit.Switch,{label:'Sync',supportingText:'Uses data',defaultChecked:true,error:true,required:true,name:'sync',value:'yes'})));if(!switchMarkup.includes('role="switch"')||!switchMarkup.includes('mf-switch-supporting')||!switchMarkup.includes('type="checkbox"')||!switchMarkup.includes('aria-invalid="true"'))throw Error('Switch render/forms failed');const radiosMarkup=renderToStaticMarkup(React.createElement(kit.Radios,{ariaLabel:'Plan',name:'plan',value:'a',required:true},React.createElement(kit.Radio,{value:'a'},'Alpha'),React.createElement(kit.Radio,{value:'b'},'Beta')));if(!radiosMarkup.includes('role="radiogroup"')||!radiosMarkup.includes('type="radio"')||!radiosMarkup.includes('Alpha'))throw Error('Radios declaration render failed');const searchMarkup=renderToStaticMarkup(React.createElement(kit.Search,{name:'query',defaultValue:'City',placeholder:'Find'},React.createElement(kit.SearchSuggestion,{value:'museum',supportingText:'History'},'City Museum')));if(!searchMarkup.includes('role="combobox"')||!searchMarkup.includes('Museum')||!searchMarkup.includes('History')||!searchMarkup.includes('name="query"'))throw Error('Search declaration/form render failed');const dateMarkup=renderToStaticMarkup(React.createElement(kit.DatePicker,{label:'Departure',name:'departure',defaultValue:'2026-09-10',required:true}));if(!dateMarkup.includes('mf-datepicker-field')||!dateMarkup.includes('name="departure"')||!dateMarkup.includes('value="2026-09-10"'))throw Error('Date Picker native/form SSR failed');const timeMarkup=renderToStaticMarkup(React.createElement(kit.TimePicker,{label:'Meeting',name:'meeting',defaultValue:'13:20:45',showSeconds:true,type:'dial',format:'24h'}));if(!timeMarkup.includes('mf-timepicker-dialog')||!timeMarkup.includes('name="meeting"')||!timeMarkup.includes('value="13:20:45"'))throw Error('Time Picker native/form SSR failed');const expected=${JSON.stringify(["Foundations", "fabColors", "fabSizes", "ExtendedFAB", "extendedFABSizes", "buttonSizes", "normalizeButtonSize", "SplitButton", "SplitButtonItem", "FABMenu", "FABMenuItem", "Chips", "Chip", "NavigationBar", "NavigationDrawer", "Breadcrumb", "Toolbar", "Carousel", "CodeBlock", "SideSheet", "Table", "Loading", "Button", "ButtonGroup", "ButtonGroupItem", "IconButton", "FAB", "Toggle", "ToggleGroup", "Checkbox", "RadioGroup", "Radios", "Radio", "Switch", "Slider", "TextField", "Textarea", "PasswordField", "NumberField", "SearchField", "Search", "SearchSuggestion", "Select", "SelectOption", "Combobox", "MultiSelect", "OTPInput", "FileInput", "FormField", "Calendar", "DatePicker", "DateRangePicker", "TimePicker", "Tabs", "Breadcrumbs", "Pagination", "TopAppBar", "NavigationRail", "NavigationRailItem", "SideNavigation", "Tree", "TableOfContents", "Stepper", "Link", "Card", "CardGroup", "List", "Avatar", "AvatarGroup", "Badge", "Accordion", "Divider", "DataTable", "Alert", "Toast", "Snackbar", "NotificationCenter", "useNotifications", "Progress", "LoadingIndicator", "Spinner", "Skeleton", "EmptyState", "Dialog", "Drawer", "BottomSheet", "Popover", "Menu", "Tooltip", "AnimatedIcon"])};for(const name of expected)if(!kit[name])throw Error('Missing '+name);if('Sidebar' in kit)throw Error('Retired Sidebar export remains');console.log(expected.length+' exports and server render passed');`,
);
const result = spawnSync(process.execPath, ["smoke.mjs"], {
  cwd: dir,
  encoding: "utf8",
});
if (result.status !== 0) throw Error(result.stderr);
console.log(result.stdout.trim());
const chipsSmoke=spawnSync(process.execPath,["--input-type=module","-e",`import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {Chips,Chip} from 'materialfluid';let added=0;const html=renderToStaticMarkup(React.createElement(Chips,{chips:[{label:'Alpha',value:'a'},{label:'Beta',value:'b'}],defaultValue:['b'],name:'tag',on:{add:()=>added++}}));if((html.match(/role="gridcell"/g)||[]).length!==2||!html.includes('aria-selected="true"')||!html.includes('name="tag" value="b"')||added!==0)throw Error('Chips SSR/default form state mismatch');const chip=renderToStaticMarkup(React.createElement(Chip,{type:'input',label:'Alex'}));if((chip.match(/<button/g)||[]).length!==2||!chip.includes('Remove Alex'))throw Error('Input Chip sibling actions mismatch');console.log('Chips SSR, complete initial set, form values and Input Chip actions passed');`],{cwd:dir,encoding:"utf8"});
if(chipsSmoke.status!==0)throw Error(chipsSmoke.stderr||chipsSmoke.stdout);
console.log(chipsSmoke.stdout.trim());
const sliderSmoke=spawnSync(process.execPath,["--input-type=module","-e",`import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {Slider} from 'materialfluid';const html=renderToStaticMarkup(React.createElement(Slider,{label:'Budget',defaultValue:20,range:true,secondValue:80,name:'budget',valueFormatter:v=>'$'+v}));if((html.match(/role="slider"/g)||[]).length!==2||!html.includes('name="budget" value="20"')||!html.includes('name="budget-end" value="80"')||!html.includes('aria-valuetext="$20"'))throw Error('Slider SSR/source range forms mismatch');console.log('Slider SSR, range form names and formatted accessible values passed');`],{cwd:dir,encoding:"utf8"});
if(sliderSmoke.status!==0)throw Error(sliderSmoke.stderr||sliderSmoke.stdout);console.log(sliderSmoke.stdout.trim());
const railSmoke=spawnSync(process.execPath,["--input-type=module","-e",`import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {NavigationRail,NavigationRailItem} from 'materialfluid';const html=renderToStaticMarkup(React.createElement(NavigationRail,{ariaLabel:'Workspace',defaultValue:'mail'},React.createElement(NavigationRailItem,{value:'mail',icon:'mail',badge:12},'Mail')));if(!html.includes('aria-current="page"')||!html.includes('aria-label="Mail, 12"')||html.includes('role="tab"'))throw Error('Navigation Rail declarations/landmark SSR failed');console.log('Navigation Rail SSR, declarations, selection and badges passed');`],{cwd:dir,encoding:"utf8"});
if(railSmoke.status!==0)throw Error(railSmoke.stderr||railSmoke.stdout);console.log(railSmoke.stdout.trim());
const barSmoke=spawnSync(process.execPath,["--input-type=module","-e",`import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {NavigationBar,NavigationBarItem} from 'materialfluid';import {defineMaterialFluidNavigationBar,MaterialFluidNavigationBarElement} from 'materialfluid/elements';const html=renderToStaticMarkup(React.createElement(NavigationBar,{ariaLabel:'Destinations',defaultValue:'mail',itemLayout:'horizontal'},React.createElement(NavigationBarItem,{value:'mail',icon:'mail',badge:8},'Mail')));if(!html.includes('aria-current="page"')||!html.includes('aria-label="Mail, 8"')||!html.includes('data-item-layout="horizontal"')||typeof defineMaterialFluidNavigationBar!=='function'||typeof MaterialFluidNavigationBarElement!=='function')throw Error('Navigation Bar package API/SSR failed');console.log('Navigation Bar declarations, selection, badges and server-safe Web exports passed');`],{cwd:dir,encoding:"utf8"});
if(barSmoke.status!==0)throw Error(barSmoke.stderr||barSmoke.stdout);console.log(barSmoke.stdout.trim());
const drawerSmoke=spawnSync(process.execPath,["--input-type=module","-e",`import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {NavigationDrawer,NavigationDrawerItem,SideNavigation,Drawer} from 'materialfluid';import {defineMaterialFluidNavigationDrawer,MaterialFluidNavigationDrawerElement} from 'materialfluid/elements';const html=renderToStaticMarkup(React.createElement(NavigationDrawer,{defaultOpen:true,headline:'Folders',defaultValue:'mail'},React.createElement(NavigationDrawerItem,{type:'section'},'Mail'),React.createElement(NavigationDrawerItem,{value:'mail',icon:'mail',badge:'12000'},'Inbox'),React.createElement(NavigationDrawerItem,{type:'divider'})));if(!html.includes('role="navigation"')||!html.includes('aria-current="page"')||!html.includes('aria-label="Inbox, 12000"')||!html.includes('12000')||!html.includes('<hr')||typeof defineMaterialFluidNavigationDrawer!=='function'||typeof MaterialFluidNavigationDrawerElement!=='function'||!SideNavigation||!Drawer)throw Error('Navigation Drawer package/SSR/compatibility failed');console.log('Navigation Drawer declarations, raw badges, section/divider semantics and server-safe Web exports passed');`],{cwd:dir,encoding:"utf8"});
if(drawerSmoke.status!==0)throw Error(drawerSmoke.stderr||drawerSmoke.stdout);console.log(drawerSmoke.stdout.trim());
const tabsSmoke=spawnSync(process.execPath,["--input-type=module","-e",`import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {Tabs,Tab} from 'materialfluid';import {defineMaterialFluidTabs,MaterialFluidTabsElement} from 'materialfluid/elements';const html=renderToStaticMarkup(React.createElement(Tabs,{defaultValue:'one'},React.createElement(Tab,{value:'one',badge:8},'First'),React.createElement(Tab,{value:'two',disabled:true},'Second')));if(!html.includes('role="tab"')||!html.includes('aria-selected="true"')||!html.includes('First, 8')||typeof defineMaterialFluidTabs!=='function'||typeof MaterialFluidTabsElement!=='function')throw Error('Tabs declarations/SSR/Web exports failed');console.log('Tabs declarations, selection, badges and server-safe Web exports passed');`],{cwd:dir,encoding:"utf8"});
if(tabsSmoke.status!==0)throw Error(tabsSmoke.stderr||tabsSmoke.stdout);console.log(tabsSmoke.stdout.trim());
const foundationSmoke = spawnSync(process.execPath, ["--input-type=module", "-e", "const {Foundations:f}=await import('materialfluid'); const tokens=f.createFoundationTheme({colorPreset:'neutral'}); if(tokens['--mf-corner-md']!=='24px'||tokens['--mf-depth-shadow']!=='none'||f.shapeNames.length!==35||f.foundationMotion.press.mass!==1.5)throw Error('Owner foundation mismatch'); console.log('Foundation namespace, owner tokens and 35 shapes passed');"], {cwd:dir,encoding:"utf8"});
if(foundationSmoke.status!==0)throw Error(foundationSmoke.stderr);
console.log(foundationSmoke.stdout.trim());
const elementsSmoke = spawnSync(process.execPath, ["--input-type=module", "-e", "const api = await import('materialfluid/elements'); if(typeof api.defineMaterialFluidNavigationRail !== 'function' || typeof api.MaterialFluidNavigationRailElement !== 'function') throw Error('Navigation Rail Web exports missing'); if (typeof api.defineMaterialFluidTimePicker !== 'function' || typeof api.MaterialFluidTimePickerElement !== 'function') throw Error('Time Picker Web exports missing'); if (typeof api.defineMaterialFluidDatePicker !== 'function' || typeof api.MaterialFluidDatePickerElement !== 'function') throw Error('Date Picker Web exports missing'); if (typeof api.defineMaterialFluidSearch !== 'function' || typeof api.MaterialFluidSearchElement !== 'function') throw Error('Search Web exports missing'); if (typeof api.defineMaterialFluidTextField !== 'function' || typeof api.MaterialFluidTextFieldElement !== 'function' || typeof api.defineMaterialFluidToggleGroup !== 'function' || typeof api.MaterialFluidToggleGroupElement !== 'function' || typeof api.defineMaterialFluidSlider !== 'function' || typeof api.MaterialFluidSliderElement !== 'function' || typeof api.defineMaterialFluidButton !== 'function' || typeof api.MaterialFluidButtonElement !== 'function' || typeof api.defineMaterialFluidSwitch !== 'function' || typeof api.MaterialFluidSwitchElement !== 'function' || typeof api.defineMaterialFluidRadios !== 'function' || typeof api.MaterialFluidRadioElement !== 'function') throw Error('Missing Web Component entry'); console.log('Optional Web Component entry imports safely on the server');"], { cwd: dir, encoding: "utf8" });
if (elementsSmoke.status !== 0) throw Error(elementsSmoke.stderr);
console.log(elementsSmoke.stdout.trim());

await writeFile(
  join(dir, "icons-smoke.mjs"),
  `
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AnimatedIcon, MaterialFluidProvider, registerMaterialIcons } from 'materialfluid';
import { materialIcons } from 'materialfluid/icons';
if (Object.keys(materialIcons).length !== 4322) throw Error('Incomplete icon pack');
registerMaterialIcons({ rocket_launch: materialIcons.rocket_launch });
const html = renderToStaticMarkup(React.createElement(MaterialFluidProvider, null,
  React.createElement(AnimatedIcon, {name:'rocket_launch'})));
if (!html.includes(materialIcons.rocket_launch.paths[0])) throw Error('Optional icon registration failed');
console.log('Complete optional icon pack and registered icon render passed');
`,
);
const iconSmoke = spawnSync(process.execPath, ["icons-smoke.mjs"], {
  cwd: dir,
  encoding: "utf8",
});
if (iconSmoke.status !== 0) throw Error(iconSmoke.stderr);
console.log(iconSmoke.stdout.trim());
const installedEntry = await readFile(
  join(dir, "node_modules/materialfluid/dist/index.js"),
);
const currentEntry = await readFile("dist/index.js");
if (!installedEntry.equals(currentEntry))
  throw Error("Consumer installed a stale package build.");
for (const path of [
  "dist/index.d.ts",
  "dist/styles.css",
  "dist/fonts.css",
  "dist/fonts/vazirmatn-rd.woff2",
])
  await readFile(path);
await cp(packedFile, join(dir, packed.filename));
console.log("Package assets present:", packed.filename);
await writeFile(join(dir,"menu-smoke.mjs"), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {Menu,MenuItem,createDeferredMenu} from 'materialfluid';
import {createDeferredMenu as optional} from 'materialfluid/menu-deferred';
import {defineMaterialFluidMenu,MaterialFluidMenuElement} from 'materialfluid/elements';
if(typeof Menu!=='object'&&typeof Menu!=='function')throw Error('Missing Menu');
if(typeof MenuItem!=='function'||typeof optional!=='function'||typeof createDeferredMenu!=='function'||typeof defineMaterialFluidMenu!=='function'||!MaterialFluidMenuElement)throw Error('Missing Menu exports');
const html=renderToStaticMarkup(React.createElement(Menu,{ariaLabel:'Actions',trigger:React.createElement('button',null,'Open')},React.createElement(MenuItem,{id:'copy',text:'Copy'})));
if(!html.includes('Open')||!html.includes('mf-menu-opener'))throw Error('Menu SSR trigger failed');
console.log('Menu SSR and optional deferred/Web exports passed');
`);
const menuSmoke=spawnSync(process.execPath,["menu-smoke.mjs"],{cwd:dir,encoding:"utf8"});
if(menuSmoke.status!==0)throw Error(menuSmoke.stderr||menuSmoke.stdout);
console.log(menuSmoke.stdout.trim());
const deferredGraph=new Set();
async function checkDeferredGraph(path){
 if(deferredGraph.has(path))return;deferredGraph.add(path);
 const source=await readFile(path,"utf8");
 for(const match of source.matchAll(/^import[^\n]*?from ["']([^"']+)["']/gm)){
  const dependency=match[1];
  if(dependency.startsWith("."))await checkDeferredGraph(resolve(dirname(path),dependency));
  else if(dependency!=="react")throw Error("Deferred entry eagerly loads "+dependency);
 }
}
await checkDeferredGraph(join(dir,"node_modules/materialfluid/dist/menu-deferred.js"));
console.log("Optional deferred entry static graph excludes renderer and React DOM");
await writeFile(join(dir,"topbar-smoke.mjs"), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {TopAppBar,IconButton} from 'materialfluid';
import {defineMaterialFluidTopAppBar,MaterialFluidTopAppBarElement} from 'materialfluid/elements';
for(const type of ['small','center','medium','large']){
 const html=renderToStaticMarkup(React.createElement(TopAppBar,{type,headline:'Inbox'},React.createElement(IconButton,{slot:'leading',ariaLabel:'Back',icon:'arrow_back'})));
 if(!html.includes('data-appbar-type="'+type+'"')||!html.includes('<h1')||!html.includes('Inbox')||!html.includes('aria-label="Back"'))throw Error('Top App Bar SSR failed: '+type);
}
if(typeof defineMaterialFluidTopAppBar!=='function'||!MaterialFluidTopAppBarElement)throw Error('Missing Top App Bar Web exports');
console.log('Four Top App Bar SSR layouts, source slots and server-safe Web exports passed');
`);
const topBarSmoke=spawnSync(process.execPath,["topbar-smoke.mjs"],{cwd:dir,encoding:"utf8"});
if(topBarSmoke.status!==0)throw Error(topBarSmoke.stderr||topBarSmoke.stdout);
console.log(topBarSmoke.stdout.trim());
await writeFile(join(dir,"toolbar-smoke.mjs"), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {Toolbar} from 'materialfluid';import {defineMaterialFluidToolbar,MaterialFluidToolbarElement} from 'materialfluid/elements';
for(const variant of ['docked','floating'])for(const color of ['standard','vibrant']){
 const html=renderToStaticMarkup(React.createElement(Toolbar,{variant,color,ariaLabel:'Tools',items:[{icon:'search',ariaLabel:'Search'},{text:'Save'}]}));
 if(!html.includes('role="toolbar"')||!html.includes('data-toolbar-color="'+color+'"')||!html.includes('aria-label="Search"')||!html.includes('Save'))throw Error('Toolbar SSR failed');
}
if(typeof defineMaterialFluidToolbar!=='function'||!MaterialFluidToolbarElement)throw Error('Missing Toolbar Web exports');
console.log('Toolbar four paired layouts SSR and server-safe Web exports passed');
`);
const toolbarSmoke=spawnSync(process.execPath,["toolbar-smoke.mjs"],{cwd:dir,encoding:"utf8"});
if(toolbarSmoke.status!==0)throw Error(toolbarSmoke.stderr||toolbarSmoke.stdout);
console.log(toolbarSmoke.stdout.trim());
await writeFile(join(dir,"card-smoke.mjs"), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {Card,createCardHeader,createCardContent,createCardMedia,createCardActions} from 'materialfluid';import {defineMaterialFluidCard,MaterialFluidCardElement} from 'materialfluid/elements';
for(const variant of ['outlined','filled'])for(const clickable of [false,true]){
 const html=renderToStaticMarkup(React.createElement(Card,{variant,clickable,header:{title:'A card'},content:{text:'Body <literal>'},media:{src:'image.png',alt:'Artwork',aspectRatio:'4:3'},buttons:clickable?undefined:[{text:'Save'}]}));
 if(!html.includes('role="'+(clickable?'button':'article')+'"')||!html.includes('aria-labelledby=')||!html.includes('data-card-variant="'+variant+'"')||!html.includes('Body &lt;literal&gt;')||!html.includes('alt="Artwork"'))throw Error('Card SSR failed');
}
for(const helper of [createCardHeader,createCardContent,createCardMedia,createCardActions])if(typeof helper!=='function')throw Error('Missing Card helper');
if(typeof defineMaterialFluidCard!=='function'||!MaterialFluidCardElement)throw Error('Missing Card Web exports');
console.log('Card four semantic layouts SSR, safe literal text, helper exports and server-safe Web imports passed');
`);
const cardSmoke=spawnSync(process.execPath,["card-smoke.mjs"],{cwd:dir,encoding:"utf8"});
if(cardSmoke.status!==0)throw Error(cardSmoke.stderr||cardSmoke.stdout);
console.log(cardSmoke.stdout.trim());
await writeFile(join(dir,"list-smoke.mjs"), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {List,ListItem} from 'materialfluid';import {defineMaterialFluidList,MaterialFluidListElement,MaterialFluidListItemElement} from 'materialfluid/elements';
for(const variant of ['standard','segmented']){
 const html=renderToStaticMarkup(React.createElement(List,{variant,ariaLabel:'People',items:[{id:'a',headline:'Alpha <literal>'},{kind:'divider'},{id:'b',headline:'Beta',disabled:true}],initialSelection:['a']}));
 if(!html.includes('role="list"')||!html.includes('Alpha &lt;literal&gt;')||!html.includes('data-list-id="a"')||!html.includes('data-selected="true"'))throw Error('List SSR failed');
}
const declaration=renderToStaticMarkup(React.createElement(List,{ariaLabel:'Declared'},React.createElement(ListItem,{value:'a',headline:'Declared item'})));
if(!declaration.includes('Declared item'))throw Error('Missing List declarations');
if(typeof defineMaterialFluidList!=='function'||!MaterialFluidListElement||!MaterialFluidListItemElement)throw Error('Missing List Web exports');
console.log('List four semantic layouts SSR, literal text, declarations, enhancer and server-safe Web exports passed');
`);
const listSmoke=spawnSync(process.execPath,["list-smoke.mjs"],{cwd:dir,encoding:"utf8"});
if(listSmoke.status!==0)throw Error(listSmoke.stderr||listSmoke.stdout);
console.log(listSmoke.stdout.trim());
await writeFile(join(dir,"carousel-smoke.mjs"), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {Carousel,CarouselItem} from 'materialfluid';import {defineMaterialFluidCarousel,MaterialFluidCarouselElement,MaterialFluidCarouselItemElement} from 'materialfluid/elements';
for(const variant of ['multi-browse','uncontained','hero','hero-center','full-screen']){
 const html=renderToStaticMarkup(React.createElement(Carousel,{variant,ariaLabel:'Places',slides:[{title:'First',content:'<literal>'},{title:'Second',image:'image.png',alt:'Landscape'}]}));
 if(!html.includes('aria-roledescription="carousel"')||!html.includes('aria-label="First"')||!html.includes('&lt;literal&gt;')||!html.includes('data-carousel-variant="'+variant+'"'))throw Error('Carousel SSR failed');
}
const declaration=renderToStaticMarkup(React.createElement(Carousel,{ariaLabel:'Declared'},React.createElement(CarouselItem,{label:'Named',src:'image.png'})));
if(!declaration.includes('aria-label="Named"'))throw Error('Missing Carousel declaration');
if(typeof defineMaterialFluidCarousel!=='function'||!MaterialFluidCarouselElement||!MaterialFluidCarouselItemElement)throw Error('Missing Carousel Web exports');
console.log('Carousel five layouts SSR, literal content, declarations and server-safe Web exports passed');
`);
const carouselSmoke=spawnSync(process.execPath,["carousel-smoke.mjs"],{cwd:dir,encoding:"utf8"});
if(carouselSmoke.status!==0)throw Error(carouselSmoke.stderr||carouselSmoke.stdout);
console.log(carouselSmoke.stdout.trim());
await writeFile(join(dir,"divider-smoke.mjs"), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {Divider} from 'materialfluid';import {defineMaterialFluidDivider,MaterialFluidDividerElement} from 'materialfluid/elements';
for(const orientation of ['horizontal','vertical'])for(const variant of ['full-width','inset','middle-inset']){
 const html=renderToStaticMarkup(React.createElement(Divider,{orientation,variant,thickness:2,'aria-label':'Boundary'}));
 if(!html.includes('<hr')||!html.includes('data-divider-variant="'+variant+'"')||!html.includes('aria-label="Boundary"')||(orientation==='vertical'&&!html.includes('aria-orientation="vertical"')))throw Error('Divider SSR failed');
}
const legacy=renderToStaticMarkup(React.createElement(Divider,{variant:'outline',decorative:true}));
if(!legacy.includes('role="none"')||legacy.includes('mf-divider-source'))throw Error('Divider compatibility failed');
if(typeof defineMaterialFluidDivider!=='function'||!MaterialFluidDividerElement)throw Error('Missing Divider Web exports');
console.log('Divider six layouts SSR, legacy decorative semantics and server-safe Web exports passed');
`);
const dividerSmoke=spawnSync(process.execPath,["divider-smoke.mjs"],{cwd:dir,encoding:"utf8"});
if(dividerSmoke.status!==0)throw Error(dividerSmoke.stderr||dividerSmoke.stdout);
console.log(dividerSmoke.stdout.trim());
await writeFile(join(dir,"dialog-smoke.mjs"), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {Dialog} from 'materialfluid';import {defineMaterialFluidDialog,MaterialFluidDialogElement} from 'materialfluid/elements';
for(const size of ['small','medium','large','fullwidth','fullscreen']){const html=renderToStaticMarkup(React.createElement(Dialog,{size,title:'Task',buttons:[{text:'Save'}],trigger:React.createElement('button',null,'Open task')}));if(!html.includes('Open task'))throw Error('Dialog trigger SSR failed');}
if(typeof defineMaterialFluidDialog!=='function'||!MaterialFluidDialogElement)throw Error('Missing Dialog Web exports');
console.log('Dialog five size trigger SSR and server-safe Web exports passed');
`);
const dialogSmoke=spawnSync(process.execPath,["dialog-smoke.mjs"],{cwd:dir,encoding:"utf8"});
if(dialogSmoke.status!==0)throw Error(dialogSmoke.stderr||dialogSmoke.stdout);
console.log(dialogSmoke.stdout.trim());
await writeFile(join(dir,"bottom-sheet-smoke.mjs"), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {BottomSheet} from 'materialfluid';import {defineMaterialFluidBottomSheet,MaterialFluidBottomSheetElement} from 'materialfluid/elements';
for(const variant of ['standard','modal'])for(const state of ['hidden','partial','expanded']){const html=renderToStaticMarkup(React.createElement(BottomSheet,{variant,state,title:'Task',trigger:React.createElement('button',null,'Open sheet')}));if(!html.includes('Open sheet'))throw Error('Bottom Sheet trigger SSR failed');}
if(typeof defineMaterialFluidBottomSheet!=='function'||!MaterialFluidBottomSheetElement)throw Error('Missing Bottom Sheet Web exports');
console.log('Bottom Sheet six state/variant trigger SSR and server-safe Web exports passed');
`);
const bottomSheetSmoke=spawnSync(process.execPath,["bottom-sheet-smoke.mjs"],{cwd:dir,encoding:"utf8"});
if(bottomSheetSmoke.status!==0)throw Error(bottomSheetSmoke.stderr||bottomSheetSmoke.stdout);
console.log(bottomSheetSmoke.stdout.trim());
await writeFile(join(dir,"side-sheet-smoke.mjs"), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {SideSheet} from 'materialfluid';import {defineMaterialFluidSideSheet,MaterialFluidSideSheetElement} from 'materialfluid/elements';
for(const variant of ['standard','modal'])for(const position of ['start','end']){const html=renderToStaticMarkup(React.createElement(SideSheet,{variant,position,title:'Details',trigger:React.createElement('button',null,'Open details')}));if(!html.includes('Open details'))throw Error('Side Sheet trigger SSR failed');}
if(typeof defineMaterialFluidSideSheet!=='function'||!MaterialFluidSideSheetElement)throw Error('Missing Side Sheet Web exports');
console.log('Side Sheet four variant/position trigger SSR and server-safe Web exports passed');
`);
const sideSheetSmoke=spawnSync(process.execPath,["side-sheet-smoke.mjs"],{cwd:dir,encoding:"utf8"});
if(sideSheetSmoke.status!==0)throw Error(sideSheetSmoke.stderr||sideSheetSmoke.stdout);
console.log(sideSheetSmoke.stdout.trim());
await writeFile(join(dir,"badge-smoke.mjs"), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {Badge,MaterialFluidProvider} from 'materialfluid';import {defineMaterialFluidBadge,MaterialFluidBadgeElement} from 'materialfluid/elements';
for(const color of ['error','primary','secondary','success','warning','info']){const html=renderToStaticMarkup(React.createElement(MaterialFluidProvider,null,React.createElement(Badge,{label:1200,max:99,color})));if(!html.includes('99+')||!html.includes('role="status"'))throw Error('Badge SSR failed '+color);}
const dot=renderToStaticMarkup(React.createElement(MaterialFluidProvider,null,React.createElement(Badge,{variant:'small',label:'New messages'})));if(!dot.includes('aria-label="New messages"'))throw Error('Badge dot name failed');
if(typeof defineMaterialFluidBadge!=='function'||!MaterialFluidBadgeElement)throw Error('Missing Badge Web exports');
console.log('Badge six paired roles, named dot SSR and server-safe Web exports passed');
`);
const badgeSmoke=spawnSync(process.execPath,["badge-smoke.mjs"],{cwd:dir,encoding:"utf8"});
if(badgeSmoke.status!==0)throw Error(badgeSmoke.stderr||badgeSmoke.stdout);
console.log(badgeSmoke.stdout.trim());
await writeFile(join(dir,"progress-smoke.mjs"), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {Progress,MaterialFluidProvider} from 'materialfluid';import {defineMaterialFluidProgress,MaterialFluidProgressElement} from 'materialfluid/elements';
for(const variant of ['linear','circular'])for(const shape of ['flat','wavy']){const html=renderToStaticMarkup(React.createElement(MaterialFluidProvider,null,React.createElement(Progress,{variant,shape,value:45,showLabel:true,ariaLabel:'Transfer'})));if(!html.includes('aria-valuenow="45"')||!html.includes('45%')||!html.includes('data-progress-variant="'+variant+'"'))throw Error('Progress SSR failed '+variant+' '+shape);}
if(typeof defineMaterialFluidProgress!=='function'||!MaterialFluidProgressElement)throw Error('Missing Progress Web exports');
console.log('Progress four geometry SSR cases and server-safe Web exports passed');
`);
const progressSmoke=spawnSync(process.execPath,["progress-smoke.mjs"],{cwd:dir,encoding:"utf8"});
if(progressSmoke.status!==0)throw Error(progressSmoke.stderr||progressSmoke.stdout);
console.log(progressSmoke.stdout.trim());
await writeFile(join(dir,"loading-indicator-smoke.mjs"), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {LoadingIndicator,Loading,MaterialFluidProvider} from 'materialfluid';import {defineMaterialFluidLoadingIndicator,MaterialFluidLoadingIndicatorElement} from 'materialfluid/elements';
for(const contained of [false,true])for(const value of [null,0,.5,1]){const html=renderToStaticMarkup(React.createElement(MaterialFluidProvider,null,React.createElement(LoadingIndicator,{contained,value,ariaLabel:'Articles'})));if(!html.includes('height="48"')||!html.includes('role="progressbar"')||!html.includes('aria-label="Articles"'))throw Error('Loading SSR box/name failed');if(value===null?html.includes('aria-valuenow'):!html.includes('aria-valuenow="'+Math.round(value*100)+'"'))throw Error('Loading SSR mode failed');}
if(Loading!==LoadingIndicator||typeof defineMaterialFluidLoadingIndicator!=='function'||!MaterialFluidLoadingIndicatorElement)throw Error('Loading compatibility/Web exports failed');
console.log('Loading indicator eight mode/container SSR cases, initial box, retained alias and server-safe Web exports passed');
`);
const loadingIndicatorSmoke=spawnSync(process.execPath,["loading-indicator-smoke.mjs"],{cwd:dir,encoding:"utf8"});
if(loadingIndicatorSmoke.status!==0)throw Error(loadingIndicatorSmoke.stderr||loadingIndicatorSmoke.stdout);
console.log(loadingIndicatorSmoke.stdout.trim());
await writeFile(join(dir,'snackbar-smoke.mjs'), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {Snackbar,clearSnackbars,MaterialFluidProvider} from 'materialfluid';import {defineMaterialFluidSnackbar,MaterialFluidSnackbarElement} from 'materialfluid/elements';
for(const position of ['start','center','end'])for(const action of ['', 'Undo']){const html=renderToStaticMarkup(React.createElement(MaterialFluidProvider,null,React.createElement(Snackbar,{message:'Saved',action,position,dismissible:true})));if(!html.includes('role="status"')||!html.includes('Saved')||!html.includes('data-position="'+position+'"')||!html.includes('hidden=""'))throw Error('Snackbar SSR failed '+position);}
renderToStaticMarkup(React.createElement(MaterialFluidProvider,null,React.createElement(Snackbar,{title:'Legacy notification'})));
if(typeof clearSnackbars!=='function'||typeof defineMaterialFluidSnackbar!=='function'||!MaterialFluidSnackbarElement)throw Error('Snackbar source/Web exports missing');
console.log('Snackbar six source SSR cases, title compatibility and server-safe Web exports passed');
`);
const snackbarSmoke=spawnSync(process.execPath,['snackbar-smoke.mjs'],{cwd:dir,encoding:'utf8'});
if(snackbarSmoke.status!==0)throw Error(snackbarSmoke.stderr||snackbarSmoke.stdout);
console.log(snackbarSmoke.stdout.trim());
await writeFile(join(dir,'tooltip-smoke.mjs'), `
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {Tooltip,Button,MaterialFluidProvider} from 'materialfluid';import {defineMaterialFluidTooltip,MaterialFluidTooltipElement} from 'materialfluid/elements';
for(const variant of ['default','plain','rich']){const html=renderToStaticMarkup(React.createElement(MaterialFluidProvider,null,React.createElement(Tooltip,{text:'Hint',variant},React.createElement(Button,null,'Target'))));if(!html.includes('Target'))throw Error('Tooltip SSR lost trigger');}
renderToStaticMarkup(React.createElement(MaterialFluidProvider,null,React.createElement(Tooltip,{content:'Legacy hint'},React.createElement(Button,null,'Target'))));
if(typeof defineMaterialFluidTooltip!=='function'||!MaterialFluidTooltipElement)throw Error('Missing Tooltip Web exports');
console.log('Tooltip three source SSR variants, legacy content and server-safe Web exports passed');
`);
const tooltipSmoke=spawnSync(process.execPath,['tooltip-smoke.mjs'],{cwd:dir,encoding:'utf8'});
if(tooltipSmoke.status!==0)throw Error(tooltipSmoke.stderr||tooltipSmoke.stdout);
console.log(tooltipSmoke.stdout.trim());
const examples = spawnSync(
  process.execPath,
  ["scripts/check-examples.mjs"],
  { encoding: "utf8" },
);
if (examples.status !== 0) throw Error(examples.stderr || examples.stdout);
console.log(examples.stdout.trim());

import {additionalDefinitions,additionalExample,localizeAdditional} from "../src/showcase/additional-component-model.ts";
import {additionalExampleCode} from "../src/showcase/additional-component-recipes.ts";
import {alertPresets,applyAlertPreset,alertExampleCode} from "../src/showcase/alert-playground-model.ts";
import {loadingIndicatorPresets,applyLoadingIndicatorPreset,localizeLoadingIndicator,loadingIndicatorExampleCode} from "../src/showcase/loading-indicator-playground-model.ts";
import {snackbarPresets,applySnackbarPreset,localizeSnackbar,snackbarExampleCode} from "../src/showcase/snackbar-playground-model.ts";
import {tooltipPresets,applyTooltipPreset,localizeTooltip,tooltipExampleCode} from "../src/showcase/tooltip-playground-model.ts";
import {progressPresets,applyProgressPreset,localizeProgress,progressExampleCode} from "../src/showcase/progress-playground-model.ts";
import {badgePresets,applyBadgePreset,localizeBadge,badgeExampleCode} from "../src/showcase/badge-playground-model.ts";
import {sideSheetPresets,applySideSheetPreset,localizeSideSheet,sideSheetExampleCode} from "../src/showcase/side-sheet-playground-model.ts";
import {bottomSheetPresets,applyBottomSheetPreset,localizeBottomSheet,bottomSheetExampleCode} from "../src/showcase/bottom-sheet-playground-model.ts";
import {dialogPresets,applyDialogPreset,localizeDialog,dialogExampleCode} from "../src/showcase/dialog-playground-model.ts";
import {dividerPresets,applyDividerPreset,localizeDivider,dividerExampleCode} from "../src/showcase/divider-playground-model.ts";
import {carouselPresets,applyCarouselPreset,localizeCarousel,carouselExampleCode} from "../src/showcase/carousel-playground-model.ts";
import {listPresets,applyListPreset,localizeList,listExampleCode} from "../src/showcase/list-playground-model.ts";
import {cardPresets,applyCardPreset,localizeCard,cardExampleCode} from "../src/showcase/card-playground-model.ts";
import {toolbarPresets,applyToolbarPreset,localizeToolbar,toolbarExampleCode} from "../src/showcase/toolbar-playground-model.ts";
import {topBarPresets,applyTopBarPreset,localizeTopBar,topBarExampleCode} from "../src/showcase/top-app-bar-playground-model.ts";
import {menuPresets,applyMenuPreset,localizeMenu,menuExampleCode} from "../src/showcase/menu-playground-model.ts";
import {tabsPresets,applyTabsPreset,localizeTabs,tabsExampleCode} from "../src/showcase/tabs-playground-model.ts";
import { railPresets, applyRailPreset, localizeRail, railExampleCode } from "../src/showcase/navigation-rail-playground-model.ts";
import {barPresets,applyBarPreset,localizeBar,barExampleCode} from "../src/showcase/navigation-bar-playground-model.ts";
import {drawerPresets,applyDrawerPreset,localizeDrawer,drawerExampleCode} from "../src/showcase/navigation-drawer-playground-model.ts";
import {timePickerPresets,applyTimePickerPreset,timePickerExampleCode,localizeTimePicker} from "../src/showcase/timepicker-playground-model.ts";
import { datePickerPresets, applyDatePickerPreset, datePickerExampleCode, localizeDatePicker } from "../src/showcase/datepicker-playground-model.ts";
import { searchPresets, applySearchPreset, searchExampleCode, localizeSearch } from "../src/showcase/search-playground-model.ts";
import { textFieldDefaults, textFieldPresets, applyTextFieldPreset, textFieldExampleCode, localizeTextField } from "../src/showcase/text-field-playground-model.ts";
import { selectDefaults, selectPresets, applySelectPreset, selectExampleCode, localizeSelect } from "../src/showcase/select-playground-model.ts";
import { toggleGroupDefaults, toggleGroupPresets, applyToggleGroupPreset, toggleGroupExampleCode } from "../src/showcase/toggle-group-playground-model.ts";
import {sliderDefaults,sliderPresets,applySliderPreset,sliderExampleCode} from "../src/showcase/slider-playground-model.ts";
import {chipsDefaults,chipsPresets,applyChipsPreset,chipsExampleCode} from "../src/showcase/chips-playground-model.ts";
import {radiosDefaults,radiosPresets,radiosOptions,applyRadiosPreset,radiosExampleCode} from "../src/showcase/radios-playground-model.ts";
import {switchDefaults,switchPresets,applySwitchPreset,switchExampleCode} from "../src/showcase/switch-playground-model.ts";
import {checkboxDefaults,checkboxPresets,applyCheckboxPreset,checkboxExampleCode} from "../src/showcase/checkbox-playground-model.ts";
import {extendedFABDefaults,extendedFABPresets,applyExtendedFABPreset,extendedFABExampleCode} from "../src/showcase/extended-fab-playground-model.ts";
import {fabMenuDefaults,fabMenuPresets,applyFABMenuPreset,fabMenuExampleCode} from "../src/showcase/fab-menu-playground-model.ts";
import {fabDefaults,fabPresets,applyFABPreset,fabExampleCode} from "../src/showcase/fab-playground-model.ts";
import { mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { catalogue } from "../src/showcase/catalogue.ts";
import { usageFor } from "../src/showcase/usage.ts";
import { buttonExampleDefaults, applyButtonPreset, buttonPresetNames, buttonExampleCode } from "../src/showcase/button-playground-model.ts";
import { iconButtonExampleDefaults, applyIconButtonPreset, iconButtonPresetNames, iconButtonExampleCode } from "../src/showcase/icon-button-playground-model.ts";
import { buttonGroupDefaults, applyButtonGroupPreset, buttonGroupPresets, buttonGroupExampleCode } from "../src/showcase/button-group-playground-model.ts";
import { splitButtonDefaults, applySplitButtonPreset, splitButtonPresets, splitButtonExampleCode } from "../src/showcase/split-button-playground-model.ts";
import { spawnSync } from "node:child_process";
const folder = ".cache/package-smoke/examples";
await rm(folder, { recursive: true, force: true });
await mkdir(folder, { recursive: true });
for (const entry of catalogue) {
  await writeFile(`${folder}/${entry.id}.tsx`, usageFor(entry));
  await writeFile(`${folder}/${entry.id}-appearance.tsx`, usageFor(entry, {variant:"tertiary", size:"sm"}));
}
for (const definition of additionalDefinitions) for (const fa of [false,true]) {
  const example=localizeAdditional(additionalExample(definition.id),fa);
  await writeFile(`${folder}/${definition.id}-${fa}-api.tsx`,additionalExampleCode(definition.id,example,"react",fa));
  await writeFile(`${folder}/${definition.id}-${fa}-api.html`,additionalExampleCode(definition.id,example,"web",fa));
}
const buttonExamples = [
  ...buttonPresetNames.map(([preset]) => applyButtonPreset(preset, buttonExampleDefaults)),
  ...["xs", "sm", "md", "lg", "xl"].map(size => ({ ...buttonExampleDefaults, size })),
  { ...buttonExampleDefaults, toggle: true, selected: true, progressMode: "determinate", progress: 75 },
  { ...buttonExampleDefaults, icon: "rocket_launch", iconPosition: "end", loading: true, loadingText: "Launching", progressMode: "indeterminate" },
  { ...buttonExampleDefaults, type: "submit", name: 'action "name"', value: '<save & "confirm">', loadingText: 'Saving "draft"' }, { ...buttonExampleDefaults, type: "reset" },
];
for (const [index, example] of buttonExamples.entries()) {
  await writeFile(`${folder}/button-api-${index}.tsx`, buttonExampleCode(example, "react"));
  await writeFile(`${folder}/button-api-${index}.html`, buttonExampleCode(example, "web"));
}
const iconButtonExamples=[
  ...iconButtonPresetNames.map(([preset])=>applyIconButtonPreset(preset,iconButtonExampleDefaults)),
  ...["xs","sm","md","lg","xl"].flatMap(size=>["narrow","default","wide"].map(width=>({...iconButtonExampleDefaults,size,width}))),
  {...applyIconButtonPreset("favorite",iconButtonExampleDefaults),selected:true},
  {...iconButtonExampleDefaults,label:'Save "draft" <now>',preset:"custom",icon:"rocket_launch",type:"submit",name:'action "name"'},
  {...iconButtonExampleDefaults,type:"reset",progressMode:"determinate",progress:42},
  {...applyIconButtonPreset(iconButtonExampleDefaults),selected:true},
];
for(const [index,example] of iconButtonExamples.entries()){
  await writeFile(`${folder}/icon-button-api-${index}.tsx`,iconButtonExampleCode(example,"react"));
  await writeFile(`${folder}/icon-button-api-${index}.html`,iconButtonExampleCode(example,"web"));
}
const groupExamples=[...buttonGroupPresets.map(([preset])=>applyButtonGroupPreset(preset,buttonGroupDefaults)),...["xs","sm","md","lg","xl"].flatMap(size=>["default","comfortable","compact"].flatMap(density=>["standard","connected"].map(kind=>({...buttonGroupDefaults,size,density,kind})))),{...applyButtonGroupPreset("multi",buttonGroupDefaults),equalWidth:true}];
for(const [index,example]of groupExamples.entries()){
  await writeFile(`${folder}/button-group-api-${index}.tsx`,buttonGroupExampleCode(example,"react"));
  await writeFile(`${folder}/button-group-api-${index}.html`,buttonGroupExampleCode(example,"web"));
}
const fabMenuExamples=[...fabMenuPresets.map(([preset])=>applyFABMenuPreset(preset,fabMenuDefaults)),...["primary","secondary","tertiary"].flatMap(color=>["default","medium","large"].flatMap(size=>["auto","list","menu"].map(presentation=>({...fabMenuDefaults,color,size,presentation})))),...["none","bottom-start","bottom-end"].map(placement=>({...fabMenuDefaults,placement,open:true})),{...fabMenuDefaults,label:'Create "draft" <now>',icon:'rocket_launch',items:[{id:'a "b"',text:'A & "B" <C>',icon:'rocket_launch',disabled:true},{id:'next',text:'Next',icon:'',disabled:false}]},{...fabMenuDefaults,disabled:true,active:true,icon:'',closeIcon:''}];
for(const [index,example]of fabMenuExamples.entries()){
  await writeFile(`${folder}/fab-menu-api-${index}.tsx`,fabMenuExampleCode(example,"react"));
  await writeFile(`${folder}/fab-menu-api-${index}.html`,fabMenuExampleCode(example,"web"));
}
await writeFile(`${folder}/fab-menu-methods.tsx`, `
import {createRef} from "react";
import {FABMenu,FABMenuItem,type FABMenuHandle,type FABMenuSurface,type FABMenuEvents} from "materialfluid";
import {defineMaterialFluidFABMenu,type MaterialFluidFABMenuElement} from "materialfluid/elements";
const ref=createRef<FABMenuHandle>();const callback:FABMenuEvents['select']=event=>console.log(event.id,event.value);
const example=<FABMenu ref={ref} ariaLabel="Compose" color="secondary" size="large" presentation="list" placement="bottom-end"><FABMenuItem value="reply" icon="reply">Reply</FABMenuItem><FABMenuItem value="forward">Forward</FABMenuItem></FABMenu>;
ref.current?.open().close().toggle().on("select",callback).off("select",callback).setItems([{id:"archive",text:"Archive"}]).disable().enable().addClass("my-menu");ref.current?.isOpen();ref.current?.getPresentation();ref.current?.getItems();ref.current?.getClass("item");ref.current?.element;ref.current?.fab;ref.current?.list;
const actions:FABMenuItem[]=[{id:"copy",text:"Copy"},{id:"paste",label:"Paste"}];
const native=<FABMenu label="Create" items={actions} size="sm" />;
const customMenu=(opener:HTMLElement,items:FABMenuItem[]):FABMenuSurface=>{let opened=false;const element=document.createElement("div");return {element,open(event,interaction){opened=true;console.log(opener,items,event,interaction);},close(){opened=false;},isOpen(){return opened;},on(event,callback){console.log(event,callback);},destroy(){element.remove();}};};
const custom=<FABMenu label="Actions" items={actions} presentation="menu" menu={customMenu}/>;
defineMaterialFluidFABMenu();const element:MaterialFluidFABMenuElement=document.createElement("mf-fab-menu");element.setAriaLabel("Create").setIcon("plus").setCloseIcon("close").setSize("medium").setColor("tertiary").setPresentation("auto").setPlacement("bottom-start").setItems(actions).show().hide().toggle().disable().enable();element.open=true;element.getPresentation();void element.updateComplete;element.menu=customMenu;
// @ts-expect-error Elevated is excluded.
const elevated=<FABMenu variant="elevated"/>;
// @ts-expect-error Square is excluded.
const square=<FABMenu shape="square"/>;
// @ts-expect-error Icon sizes are authored for the appearance size/state.
const iconSize=<FABMenu iconSize={30}/>;
// @ts-expect-error Ripple controls remain private.
const ripple=<FABMenu ripple={false}/>;
// @ts-expect-error Timing controls remain private.
const timing=<FABMenu pressMotion={{scale:.8}}/>;
// @ts-expect-error Event names are checked.
ref.current?.on("opne",()=>{});
void [example,native,custom,elevated,square,iconSize,ripple,timing];
`);
const extendedExamples=[...extendedFABPresets.map(([preset])=>applyExtendedFABPreset(preset,extendedFABDefaults)),...["primary-container","secondary-container","tertiary-container","primary","secondary","tertiary"].flatMap(color=>["small","medium","large"].flatMap(size=>["fixed","fluid"].map(width=>({...extendedFABDefaults,color,size,width})))),...["none","top-start","top-end","bottom-start","bottom-end"].map(placement=>({...extendedFABDefaults,placement,collapsed:true})),{...extendedFABDefaults,text:'Create "draft" <now>',label:'New & "now"',icon:'rocket_launch',iconPosition:'end',type:'submit',name:'action "name"',value:'<save & "confirm">'},{...extendedFABDefaults,icon:'',type:'reset',disabled:true,active:true}];
for(const [index,example]of extendedExamples.entries()){
 await writeFile(`${folder}/extended-fab-api-${index}.tsx`,extendedFABExampleCode(example,"react"));
 await writeFile(`${folder}/extended-fab-api-${index}.html`,extendedFABExampleCode(example,"web"));
}
await writeFile(`${folder}/extended-fab-methods.tsx`, `
import {createRef} from "react";
import {ExtendedFAB,extendedFABSizes,type ExtendedFABHandle,type ExtendedFABEvents} from "materialfluid";
import {defineMaterialFluidExtendedFAB,type MaterialFluidExtendedFABElement} from "materialfluid/elements";
const ref=createRef<ExtendedFABHandle>();const native=createRef<HTMLButtonElement>();
const example=<ExtendedFAB ref={ref} text="Create" variant="primary-container" icon="plus" size="small" collapseOnScroll/>;
const rich=<ExtendedFAB ref={native}><em>Create</em></ExtendedFAB>;
const callback:ExtendedFABEvents['click']=event=>console.log(event.originalEvent.clientX,event.event.clientY,event.element);
ref.current?.setText("Publish").setIcon("check").setValue("publish").setSize("large").setWidth("fluid").setColor("tertiary").setVariant("secondary-container").setPosition("bottom-right").setPlacement("none").collapse().expand().disable().enable().on("click",callback).off("click",callback);
ref.current?.getText();ref.current?.getIcon();ref.current?.getValue();ref.current?.getSize();ref.current?.getWidth();ref.current?.getColor();ref.current?.getVariant();ref.current?.getPosition();ref.current?.getPlacement();ref.current?.isCollapsed();ref.current?.isDisabled();ref.current?.element;
defineMaterialFluidExtendedFAB();const element:MaterialFluidExtendedFABElement=document.createElement("mf-extended-fab");element.setText("Create").setIcon("plus").setSize("medium").setWidth("fluid").setColor("primary").collapse().expand().setPosition("top-right").setPlacement("none").disable().enable();void element.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<ExtendedFAB variant="elevated"/>;
// @ts-expect-error Square is excluded.
const square=<ExtendedFAB shape="square"/>;
// @ts-expect-error Icon sizing follows appearance.
const iconSize=<ExtendedFAB iconSize={30}/>;
// @ts-expect-error Ripple overrides remain private.
const ripple=<ExtendedFAB ripple={false}/>;
// @ts-expect-error Public motion tuning is excluded.
const timing=<ExtendedFAB pressMotion={{scale:.8}}/>;
// @ts-expect-error Elevation is excluded.
ref.current?.lower();
void [example,rich,elevated,square,iconSize,ripple,timing,extendedFABSizes];
`);
const radiosExamples=[...radiosPresets.map(([preset])=>applyRadiosPreset(preset,radiosDefaults)),...["sm","md","lg"].flatMap(size=>["horizontal","vertical"].flatMap(direction=>["start","end"].map(labelPosition=>({...radiosDefaults,size,direction,labelPosition})))),...Object.entries(radiosOptions).map(([options,items])=>({...radiosDefaults,options,items,selected:items[0].value})),{...radiosDefaults,label:'A "B" <C>',name:'name "test"',selected:null,required:true},{...radiosDefaults,items:radiosDefaults.items.map((item,index)=>({...item,labelBefore:index%2===0,disabled:index===1}))}];
for(const[index,example]of radiosExamples.entries()){await writeFile(`${folder}/radios-api-${index}.tsx`,radiosExampleCode(example,"react"));await writeFile(`${folder}/radios-api-${index}.html`,radiosExampleCode(example,"web"));}
await writeFile(`${folder}/radios-methods.tsx`, `
import {createRef} from "react";
import {RadioGroup,Radios,Radio,type RadioGroupHandle,type RadiosChangePayload} from "materialfluid";
import {defineMaterialFluidRadios,type MaterialFluidRadiosElement} from "materialfluid/elements";
const ref=createRef<RadioGroupHandle>(),native=createRef<HTMLDivElement>();
const callback=(event:RadiosChangePayload)=>console.log(event.value,event.option,event.originalEvent);
const source=<Radios ref={ref} ariaLabel="Choice" required onChange={callback} onValueChange={(value:string|null)=>console.log(value)}><><Radio value="a" labelBefore>Alpha</Radio><Radio value="b" label="Beta" disabled/></></Radios>;
const compatible=<RadioGroup ref={native} label="Choice" options={[{value:"a",label:"Alpha"}]} orientation="horizontal" onValueChange={(value:string)=>console.log(value)}/>;
ref.current?.setValue("a").setValue(null).addOption({value:"b",label:"Beta",labelBefore:true}).disable().enableOption("b").enable().disableOption("a").removeOption("b").on("change",callback).off("change",callback);
ref.current?.radios[0].input.checkValidity();ref.current?.getSelected();ref.current?.getValue();ref.current?.element;ref.current?.getClass("label");ref.current?.lifecycle.destroy();
defineMaterialFluidRadios();const host:MaterialFluidRadiosElement=document.createElement("mf-radios");host.options=[{value:"a",label:"Alpha"}];host.value="a";host.defaultValue="a";host.setValue(null).addOption({value:"b",label:"Beta"}).disable().enableOption("b").enable().disableOption("a").removeOption("b");host.checkValidity();host.reportValidity();host.radios[0]?.input.focus();void host.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<Radios variant="elevated"/>;
// @ts-expect-error Square is excluded.
const square=<RadioGroup shape="square"/>;
// @ts-expect-error Ripple options are private defaults.
const ripple=<Radios ripple={false}/>;
// @ts-expect-error The private model bridge is not public API.
const bridge=<RadioGroup onNullableValueChange={console.log}/>;
// @ts-expect-error Only change is emitted; native focus listeners belong on inputs.
ref.current?.on("focus",console.log);
void[source,compatible,elevated,square,ripple,bridge];
`);
const switchExamples=[...switchPresets.map(([preset])=>applySwitchPreset(preset,switchDefaults)),...["sm","md","lg"].flatMap(size=>["start","end"].flatMap(labelPosition=>[false,true].map(checked=>({...switchDefaults,size,labelPosition,checked})))),{...switchDefaults,label:'A "B" <C>',name:'name "test"',value:'<yes & "ok">',ariaLabel:'Switch "one"',disabled:true},{...switchDefaults,glyphs:"none"},{...switchDefaults,glyphs:"custom",icon:"rocket_launch",unselectedIcon:""}];
for(const[index,example]of switchExamples.entries()){await writeFile(`${folder}/switch-api-${index}.tsx`,switchExampleCode(example,"react"));await writeFile(`${folder}/switch-api-${index}.html`,switchExampleCode(example,"web"));}
await writeFile(`${folder}/switch-methods.tsx`, `
import {createRef} from "react";
import {Switch,type SwitchHandle,type SwitchChangePayload} from "materialfluid";
import {defineMaterialFluidSwitch,type MaterialFluidSwitchElement} from "materialfluid/elements";
const ref=createRef<SwitchHandle>();const native=createRef<HTMLButtonElement>();
const callback=(event:SwitchChangePayload)=>console.log(event.checked,event.value,event.valueAttribute,event.nativeEvent);
const item=<Switch ref={ref} label="Sync" labelPosition="start" supportingText="Uses data" error required onChange={callback}/>;
const compatible=<Switch ref={native} label="Sync" icon="wifi" onCheckedChange={console.log}/>;
ref.current?.check().uncheck().toggle().setValue("true").setValueAttribute("yes").setLabel("New").setSupportingText("Offline",true).removeSupportingText().setError(false).disable().enable().on("change",callback).off("change",callback);
ref.current?.input?.checkValidity();ref.current?.element;ref.current?.supportingTextElement;ref.current?.isError();
defineMaterialFluidSwitch();const host:MaterialFluidSwitchElement=document.createElement("mf-switch");host.checked=true;host.defaultChecked=false;host.setSupportingText("Help",true).removeSupportingText().check().uncheck().toggle().setValue("1");host.checkValidity();host.reportValidity();void host.updateComplete;
// @ts-expect-error Action appearances are excluded.
const elevated=<Switch variant="elevated"/>;
// @ts-expect-error Square is excluded.
const square=<Switch shape="square"/>;
// @ts-expect-error Public animation overrides are excluded.
const animation=<Switch transition={{duration:1}}/>;
// @ts-expect-error Checked value is boolean.
const wrong:SwitchChangePayload={checked:true,value:"yes",valueAttribute:"yes"};
// @ts-expect-error Misspelled event name.
ref.current?.on("chnage",callback);
void[item,compatible,elevated,square,animation,wrong];
`);
const checkboxExamples=[...checkboxPresets.map(([preset])=>applyCheckboxPreset(preset,checkboxDefaults)),...["sm","md","lg"].flatMap(size=>["start","end"].flatMap(labelPosition=>["unchecked","checked","mixed"].map(state=>({...checkboxDefaults,size,labelPosition,state})))),{...applyCheckboxPreset("parent",checkboxDefaults),error:true,required:true},{...checkboxDefaults,label:'A "B" <C>',name:'name "test"',value:'<yes & "ok">',ariaLabel:'Choice "one"',disabled:true}];
for(const[index,example]of checkboxExamples.entries()){await writeFile(`${folder}/checkbox-api-${index}.tsx`,checkboxExampleCode(example,"react"));await writeFile(`${folder}/checkbox-api-${index}.html`,checkboxExampleCode(example,"web"));}
await writeFile(`${folder}/checkbox-methods.tsx`, `
import {createRef} from "react";
import {Checkbox,type CheckboxHandle,type CheckboxChangePayload} from "materialfluid";
import {defineMaterialFluidCheckbox,type MaterialFluidCheckboxElement} from "materialfluid/elements";
const ref=createRef<CheckboxHandle>();const native=createRef<HTMLButtonElement>();
const callback=(event:CheckboxChangePayload)=>console.log(event.checked,event.value,event.valueAttribute,event.nativeEvent);
const item=<Checkbox ref={ref} label="Choice" indeterminate labelPosition="start" error required onChange={callback}/>;
const compatible=<Checkbox ref={native} label="Choice" checked="indeterminate" onCheckedChange={console.log}/>;
ref.current?.check().uncheck().toggle().setValue("true").setValueAttribute("yes").setLabel("New").setIndeterminate(true).setError(false).disable().enable().on("change",callback).off("change",callback);
ref.current?.input?.checkValidity();ref.current?.element;ref.current?.getValue();ref.current?.getValueAttribute();ref.current?.getLabel();ref.current?.isChecked();ref.current?.isDisabled();
defineMaterialFluidCheckbox();const host:MaterialFluidCheckboxElement=document.createElement("mf-checkbox");host.checked=true;host.indeterminate=true;host.defaultChecked=false;host.check().uncheck().toggle().setValue("1").setValueAttribute("yes").setLabel("Choice").setIndeterminate(false).setError(true).disable().enable();host.checkValidity();host.reportValidity();void host.updateComplete;
// @ts-expect-error Action treatments do not belong to Checkbox.
const elevated=<Checkbox variant="elevated"/>;
// @ts-expect-error Square variant is excluded.
const square=<Checkbox shape="square"/>;
// @ts-expect-error Source payload value is boolean.
const wrong:CheckboxChangePayload={checked:true,value:"yes",valueAttribute:"yes"};
// @ts-expect-error Misspelled event names do not subscribe silently.
ref.current?.on("chnage",callback);
void[item,compatible,elevated,square,wrong];
`);
const fabExamples=[...fabPresets.map(([preset])=>applyFABPreset(preset,fabDefaults)),...["primary-container","secondary-container","tertiary-container","primary","secondary","tertiary"].flatMap(color=>["default","medium","large"].map(size=>({...fabDefaults,color,size}))),...["none","top-start","top-end","bottom-start","bottom-end"].map(placement=>({...fabDefaults,placement})),...["top-left","top-right","bottom-left","bottom-right"].map(position=>({...fabDefaults,physical:true,position})),{...fabDefaults,label:'Save "draft" <now>',icon:'rocket_launch',type:"submit",name:'action "name"',value:'<save & "confirm">'},{...fabDefaults,icon:"",disabled:true,active:true}];
for(const [index,example]of fabExamples.entries()){
  await writeFile(`${folder}/fab-api-${index}.tsx`,fabExampleCode(example,"react"));
  await writeFile(`${folder}/fab-api-${index}.html`,fabExampleCode(example,"web"));
}
await writeFile(`${folder}/fab-methods.tsx`, `
import {createRef} from "react";
import {FAB,fabColors,fabSizes,type FABHandle,type FABEvent} from "materialfluid";
import {defineMaterialFluidFAB,type MaterialFluidFABElement} from "materialfluid/elements";
const ref=createRef<FABHandle>();const native=createRef<HTMLButtonElement>();
const source=<FAB ref={ref} color="primary-container" size="large" icon="plus" ariaLabel="Create" placement="bottom-end"/>;
const legacy=<FAB ref={native} size="sm" variant="tonal">Create</FAB>;
const callback=(event:FABEvent)=>console.log(event.originalEvent,event.element);
ref.current?.setValue("save").setIcon("check").setSize("medium").setColor("tertiary").setVariant("tonal").setPosition("top-right").setPlacement("none").disable().enable().on("click",callback).off("click",callback);
ref.current?.getValue();ref.current?.getIcon();ref.current?.getPosition();ref.current?.getPlacement();ref.current?.getColor();ref.current?.getSize();ref.current?.getVariant();ref.current?.isDisabled();ref.current?.element;
defineMaterialFluidFAB();const element:MaterialFluidFABElement=document.createElement("mf-fab");element.setIcon("check").setAriaLabel("Done").setSize("large").setColor("secondary").setPlacement("none").setPosition("bottom-right").setValue("save").disable().enable();void element.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<FAB variant="elevated"/>;
// @ts-expect-error Square is excluded.
const square=<FAB shape="square"/>;
// @ts-expect-error Icon size is derived from appearance.
const iconSize=<FAB iconSize={30}/>;
// @ts-expect-error Ripple tuning is excluded.
const ripple=<FAB ripple={false}/>;
// @ts-expect-error Elevation is excluded.
ref.current?.lower();
// @ts-expect-error Motion tuning stays private.
const motion=<FAB pressMotion={{scale:.8}}/>;
void [source,legacy,elevated,square,iconSize,ripple,motion,fabColors,fabSizes];
`);
const splitExamples=[...splitButtonPresets.map(([preset])=>applySplitButtonPreset(preset,splitButtonDefaults)),...["xs","sm","md","lg","xl"].flatMap(size=>["filled","tonal","outlined","ghost"].map(variant=>({...splitButtonDefaults,size,variant}))),{...splitButtonDefaults,layer:"top",expanded:true},{...splitButtonDefaults,type:"submit",name:'action "name"',value:'<save & "confirm">'},{...splitButtonDefaults,type:"reset"},{...splitButtonDefaults,preset:"custom",text:'Save "draft" <now>',icon:"rocket_launch",disabled:true}];
for(const [index,example]of splitExamples.entries()){
  await writeFile(`${folder}/split-button-api-${index}.tsx`,splitButtonExampleCode(example,"react"));
  await writeFile(`${folder}/split-button-api-${index}.html`,splitButtonExampleCode(example,"web"));
}
await writeFile(`${folder}/split-button-methods.tsx`, `
import {createRef} from "react";
import {SplitButton,SplitButtonItem,type SplitButtonHandle,type SplitButtonEvent} from "materialfluid";
import {defineMaterialFluidSplitButton,type MaterialFluidSplitButtonElement} from "materialfluid/elements";
const ref=createRef<SplitButtonHandle>();const native=createRef<HTMLButtonElement>();
const component=<SplitButton ref={ref} text="Save" trailingLabel="Save options" items={[{id:"copy",text:"Copy"}]}/>;
const compatible=<SplitButton ref={native} label="Save" menuLabel="Options" items={[{id:"copy",label:"Copy"}]}/>;
const callback=(event:SplitButtonEvent)=>console.log(event.expanded);
ref.current?.setText("Publish").setIcon("check").setItems([{id:"draft",text:"Draft"}]).expand().collapse().disable().enable().on("expand",callback).off("expand",callback);
ref.current?.getText();ref.current?.getItems();ref.current?.isExpanded();ref.current?.isDisabled();ref.current?.element;ref.current?.leadingElement;ref.current?.trailingElement;
defineMaterialFluidSplitButton();const element:MaterialFluidSplitButtonElement=document.createElement("mf-split-button");element.setText("Save").setIcon("check").setItems([{id:"draft",text:"Draft"}]).setSize("xl").setVariant("tonal").expand().collapse().disable().enable();element.getText();element.getItems();element.isExpanded();element.isDisabled();void element.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<SplitButton text="Save" variant="elevated"/>;
// @ts-expect-error Square is excluded.
const square=<SplitButton text="Save" shape="square"/>;
// @ts-expect-error Motion tuning stays private.
const motion=<SplitButton text="Save" pressMotion={{scale:.8}}/>;
const declarative=<SplitButton text="Save"><SplitButtonItem value="copy">Copy</SplitButtonItem></SplitButton>;
const nested=<SplitButton text="Export" items={[{id:"formats",text:"Formats",items:[{id:"pdf",text:"PDF"}]}]}/>;
void [component,compatible,declarative,nested,elevated,square,motion];
`);
await writeFile(`${folder}/button-group-methods.tsx`, `
import {createRef} from "react";
import {ButtonGroup, ButtonGroupItem, type ButtonGroupHandle, Button, IconButton} from "materialfluid";
import {defineMaterialFluidButtonGroup, type MaterialFluidButtonGroupElement} from "materialfluid/elements";
const ref=createRef<ButtonGroupHandle>();
const group=<ButtonGroup ref={ref} kind="connected" selection="single" required defaultValue="a"><ButtonGroupItem value="a">A</ButtonGroupItem><ButtonGroupItem value="b" icon="check" ariaLabel="Done" /></ButtonGroup>;
ref.current?.select("b").deselect("a").toggle("b").disableButton(0).enable().setDensity("compact").setOrientation("vertical").setVariant("tonal");
ref.current?.getSelected();ref.current?.getButtonById("a");
const legacyRef=createRef<HTMLDivElement>();
const legacy=<ButtonGroup ref={legacyRef} label="Existing"><Button>Action</Button></ButtonGroup>;
const emphasized=<IconButton label="Favorite" variant="tonal" toggle icon="heart"/>;
// @ts-expect-error Emphasize is behavior, not an appearance variant.
const wrong=<Button variant="emphasize">Action</Button>;
defineMaterialFluidButtonGroup();
const element:MaterialFluidButtonGroupElement=document.createElement("mf-button-group");
element.select("a").toggle("b").disableButton(1).setDensity("comfortable").setVariant("outlined");
element.getButtonById("a"); void element.updateComplete;
const text=<ButtonGroup kind="standard" variant="text" buttons={[{text:"Copy"}]} />;
// @ts-expect-error Elevated is excluded.
const elevated=<ButtonGroup kind="connected" variant="elevated" />;
// @ts-expect-error Square is excluded.
const square=<ButtonGroup kind="connected" shape="square" />;
void [group,legacy,emphasized,wrong,text,elevated,square];
`);
await writeFile(`${folder}/icon-button-element-api.tsx`, `
import { IconButton } from "materialfluid";
import { defineMaterialFluidIconButton, MaterialFluidIconButtonElement } from "materialfluid/elements";
defineMaterialFluidIconButton();
const button: MaterialFluidIconButtonElement = document.createElement("mf-icon-button");
button.toggle = true;
button.setIcon("heart").setSelectedIcon("check").setAriaLabel("Favorite").setVariant("tonal").setSize("xl").setWidth("wide").select();
button.toggleSelected().deselect().removeClass("example");
button.getSelectedIcon(); button.getWidth(); button.getAriaLabel(); button.isToggle();
void button.updateComplete;
const alternate = <IconButton ariaLabel="Edit" icon="edit" width="narrow" size="xs" />;
// @ts-expect-error An accessible name is required.
const unnamed = <IconButton icon="edit" />;
// @ts-expect-error Square is excluded.
const square = <IconButton label="Edit" shape="square" />;
// @ts-expect-error Elevated is excluded.
const elevated = <IconButton label="Edit" variant="elevated" />;
// @ts-expect-error Authored ripple is not a public tuning option.
const ripple = <IconButton label="Edit" ripple={false} />;
`);
await writeFile(`${folder}/button-element-api.tsx`, `
import { defineMaterialFluidButton, MaterialFluidButtonElement } from "materialfluid/elements";
defineMaterialFluidButton();
const button: MaterialFluidButtonElement = document.createElement("mf-button");
button.setText("Save").setIcon("check").setSize("xl").setVariant("tonal").setSelected(true);
void button.setLoading(true, "Saving");
void button.setProgress(60);
void button.updateComplete;
`);
await writeFile(`${folder}/foundation-api.tsx`, `
import { Foundations, MaterialFluidProvider } from "materialfluid";
const css = Foundations.foundationThemeToCss({colorPreset:"neutral",colorScheme:"expressive"});
const theme = Foundations.createFoundationTheme({seed:"#eedd96",colorScheme:"tonalSpot"});
const palette = Foundations.generateScheme({seed:"#7d9dff",variant:"fidelity"});
const image = <svg viewBox="0 0 100 100"><path d={Foundations.shapePaths.flower}/></svg>;
const screen = <MaterialFluidProvider colorScheme="vibrant"><p className="mf-type-body-large">Foundation</p>{image}</MaterialFluidProvider>;
void [css,theme,palette,screen];
`);
const shadcnExamples = JSON.parse(await readFile("src/showcase/shadcn/usage.json", "utf8"));
for (const [id, source] of Object.entries(shadcnExamples)) await writeFile(`${folder}/shadcn-${id}.tsx`, source);
await writeFile(`${folder}/presentation-policy.tsx`, `
import { Accordion, Dialog, Menu, AnimatedIcon, Switch, Button, Progress, FileInput, MaterialFluidProvider, Badge, createNeutralTheme, type NeutralColorSettings, type ProgressWaveOptions } from "materialfluid";
// @ts-expect-error Button icons follow the appearance size.
const iconSizeOverride = <Button iconSize={30} />;
// @ts-expect-error Ripple is fixed to the authored default.
const rippleOverride = <Button ripple={false} />;
// @ts-expect-error Button tuning is internal.
const pressOverride = <Button pressMotion={{ scale: .8 }} />;
// @ts-expect-error Button tuning is internal.
const sizeOverride = <Button sizeMotion={false} />;
// @ts-expect-error Button tuning is internal.
const colorOverride = <Button colorMotion={false} />;
// @ts-expect-error Provider tuning is internal.
const providerOverride = <MaterialFluidProvider buttonMotion={{ pressDepth: 20 }} />;
// @ts-expect-error Shared text morph uses its authored defaults.
const textOverride = <MaterialFluidProvider textMorph={{ duration: 500 }} />;
void [iconSizeOverride, rippleOverride, pressOverride, sizeOverride, colorOverride, providerOverride, textOverride];
// @ts-expect-error Icon timing uses authored defaults.
const iconTimingOverride = <AnimatedIcon duration={2} />;
// @ts-expect-error Switch glyph timing uses authored defaults.
const switchTimingOverride = <Switch label="Connection" iconMotion={{ duration: 2 }} />;
void [iconTimingOverride, switchTimingOverride];
// @ts-expect-error Accordion physics are fixed defaults.
const accordionOverride = <Accordion items={[]} motionSettings={{ stiffness: 900 }} />;
// @ts-expect-error Dialog physics are fixed defaults.
const dialogOverride = <Dialog title="Details" motionSettings={{ stiffness: 900 }} />;
// @ts-expect-error Menu motion is fixed to the authored defaults.
const menuOverride = <Menu label="Actions" items={[]} motionSettings={{ scale: .8 }} />;
void [accordionOverride, dialogOverride, menuOverride];
const neutral: NeutralColorSettings = { surfaceTint: 0, accentStrength: 100 };
void createNeutralTheme("#7d9dff", false, undefined, neutral);
const palettePreview = <MaterialFluidProvider colorPreset="neutral" neutralColors={neutral}><Badge presentation="dot" size="sm" aria-label="Unread messages" /></MaterialFluidProvider>;
void palettePreview;
const wave: ProgressWaveOptions = { waveLength: 60, waveHeight: 20, waveVelocity: 31, direction: "tail", waveThickness: 5, trackThickness: 20, incremental: true };
// @ts-expect-error FileInput intentionally has no Large variant.
const unsupported = <FileInput label="Attachment" size="lg" />;
void unsupported;
export default function Presentations() { return <>
  <Progress label="Upload" value={65} wave={wave} />
  <Progress label="Upload" value={30} presentation="segmented" segments={8} />
  <Progress label="Update" value={30} presentation="wavy" showStatus status="Updating" remaining="8s left" />
  <FileInput label="Attachment" size="sm" />
  <FileInput label="Attachment" size="md" />
</>; }
`);
const chipsExamples=[...chipsPresets.map(([preset])=>applyChipsPreset(preset,chipsDefaults)),...["sm","md","lg"].flatMap(size=>["assist","filter","input","suggestion"].map(type=>({...chipsDefaults,size,type}))),{...chipsDefaults,label:'A "B" <C>',leading:'rocket_launch',trailing:'close',draggable:true},{...chipsDefaults,type:'input',avatar:true}];
for(const[index,example]of chipsExamples.entries()){await writeFile(`${folder}/chips-api-${index}.tsx`,chipsExampleCode(example,"react"));await writeFile(`${folder}/chips-api-${index}.html`,chipsExampleCode(example,"web"));}
await writeFile(`${folder}/chips-methods.tsx`, `
import {createRef,useState} from 'react';
import {Chips,Chip,type ChipsHandle,type ChipHandle,type ChipConfig,type ChipsChangePayload} from 'materialfluid';
import {defineMaterialFluidChips,type MaterialFluidChipsElement} from 'materialfluid/elements';
const ref=createRef<ChipsHandle>(), chipRef=createRef<ChipHandle>();
const config:ChipConfig={type:'input',label:'Alpha',value:'a',onRemove:chip=>chip.getValue(),onChange:event=>{const value:string|null=event.value;void value;}};
const view=<Chips ref={ref} chips={[config]} selection='single' onChange={(event:ChipsChangePayload)=>event.selected}/>;
const standalone=<Chip ref={chipRef} type='filter' label='Alpha'/>;
const declarations=<Chips ref={ref}><Chip type='assist' value='a'>Alpha</Chip></Chips>;
function Legacy(){const[value,setValue]=useState<string[]>([]);return <Chips label='Choices' options={[{value:'a',label:'Alpha'}]} value={value} onValueChange={setValue}/>;}
ref.current?.setValue(null).addChip(config).selectByValue('a',true).setVertical(true).setScrollable(true).setLabel('Tags').setLabelPosition('end').clearSelection();
ref.current?.getChips()[0]?.setSelected(true).setIcon('music').setText('Audio').setTrailingIcon('close').focus();
ref.current?.keyboard.disable();ref.current?.enableKeyboardNavigation().scrollToChip(0);ref.current?.getSelectedValues();
chipRef.current?.disable().enable().setValue('a').toggleSelected().addClass('custom');
defineMaterialFluidChips();const host:MaterialFluidChipsElement=document.createElement('mf-chips');host.value=['a'];host.setValue(null).addChip(config).selectByValue('a').clearSelection();void host.updateComplete;
// @ts-expect-error Elevated treatments are excluded.
const elevated=<Chip elevated label='Unsupported'/>;
// @ts-expect-error Public ripple tuning is excluded.
const ripple=<Chip ripple={false} label='Unsupported'/>;
void [view,standalone,declarations,Legacy,elevated,ripple];
`);
const sliderExamples=[...sliderPresets.map(([preset])=>applySliderPreset(preset,sliderDefaults)),...["md","lg","xl"].flatMap(size=>["primary","secondary","tertiary","error"].map(color=>({...sliderDefaults,size,color}))),{...sliderDefaults,preset:"custom",label:'A "B" <C>',icon:'rocket_launch',insetIcon:'volume_up',insetIconAtMin:'volume_off',ticks:true,tickLabels:true,format:'decibels'}, {...sliderDefaults,kind:'range',min:-40,max:60,value:-10,secondValue:45,orientation:'vertical',topToBottom:true,snapToSteps:false,mode:'stepped',step:5}];
for(const[index,example]of sliderExamples.entries()){await writeFile(`${folder}/slider-api-${index}.tsx`,sliderExampleCode(example,"react"));await writeFile(`${folder}/slider-api-${index}.html`,sliderExampleCode(example,"web"));}
await writeFile(`${folder}/slider-methods.tsx`, `
import {createRef} from 'react';
import {Slider,type SliderHandle,type SliderEvent} from 'materialfluid';
import {defineMaterialFluidSlider,type MaterialFluidSliderElement} from 'materialfluid/elements';
const ref=createRef<SliderHandle>();
const numeric=<Slider ref={ref} defaultValue={20} range secondValue={80} onInput={(event:SliderEvent)=>console.log(event.value,event.detail.secondValue)} onValueChange={value=>value.toFixed(0)}/>;
const legacy=<Slider defaultValue={[40]} onValueChange={values=>values.map(value=>value.toFixed(0))}/>;
ref.current?.setValue(30,true).setSecondValue(70).setMin(0).setMax(100).setStep(5).disable().enable().setColor('secondary').setSize('lg').setLabel('Budget').setIcon('volume_up').setInsetIcon('volume_up','volume_off').showTicks(true).showCurrentValue(true);
ref.current?.on('change',event=>event.slider.getValue());ref.current?.focus();
defineMaterialFluidSlider();const host:MaterialFluidSliderElement=document.createElement('mf-slider');host.value=20;host.range=true;host.secondValue=80;host.tickLabels={0:'Low',100:'High'};host.valueFormatter=value=>String(value);void host.updateComplete;
// @ts-expect-error Elevated treatments are excluded.
const elevated=<Slider elevated/>;
// @ts-expect-error Square treatments are excluded.
const square=<Slider shape='square'/>;
// @ts-expect-error Public ripple/motion tuning is excluded.
const ripple=<Slider ripple={false}/>;
void[numeric,legacy,elevated,square,ripple];
`);
await writeFile(
  ".cache/package-smoke/tsconfig.examples.json",
  JSON.stringify({
    compilerOptions: {
      target: "ES2022",
      module: "ESNext",
      moduleResolution: "Bundler",
      jsx: "react-jsx",
      strict: true,
      skipLibCheck: true,
      noEmit: true,
      esModuleInterop: true,
    },
    include: ["examples/*.tsx"],
  }),
);
const toggleGroupExamples = [...toggleGroupPresets.map(preset => applyToggleGroupPreset(preset)), ...["sm", "md", "lg"].map(size => ({ ...toggleGroupDefaults, size })), { ...toggleGroupDefaults, label: 'A "B" <C>', name: 'name "test"', required: false }];
for (const [index, example] of toggleGroupExamples.entries()) {
  await writeFile(`${folder}/toggle-group-api-${index}.tsx`, toggleGroupExampleCode(example, "react"));
  await writeFile(`${folder}/toggle-group-api-${index}.html`, toggleGroupExampleCode(example, "web"));
}
await writeFile(`${folder}/toggle-group-types.tsx`, `
import { createRef } from "react";
import { ToggleGroup, type ToggleGroupHandle, type ToggleGroupChange } from "materialfluid";
import { defineMaterialFluidToggleGroup, type MaterialFluidToggleGroupElement } from "materialfluid/elements";
const ref = createRef<ToggleGroupHandle>();
const native = createRef<HTMLDivElement>();
const compatible = <ToggleGroup ref={native} label="Native ref" options={[]} />;
const group = <ToggleGroup ref={ref} label="View" options={[{value:"a",label:"Alpha",icon:"check"}]} name="view" orientation="vertical" equalWidth required={false} onChange={(detail: ToggleGroupChange) => console.log(detail.previousValue)} />;
ref.current?.setDefaultValue("a").setValue("a").setOptions([{value:"a",label:"Alpha"}]).setOptionDisabled("a",true).disable().enable().setRequired(false).on("change",console.log).off("change",console.log);
defineMaterialFluidToggleGroup(); const host: MaterialFluidToggleGroupElement = document.createElement("mf-toggle-group"); host.setDefaultValue("a").setValue("a").setRequired(false).disable().enable(); void host.updateComplete;
// @ts-expect-error Toggle Group does not have action appearance variants.
const elevated = <ToggleGroup label="View" options={[]} variant="elevated" />;
`);
const textFieldExamples = [...textFieldPresets.map(preset => applyTextFieldPreset(preset)), ...["sm", "md", "lg"].map(size => ({ ...textFieldDefaults, size })), { ...textFieldDefaults, label: 'A "B" <C>', value: 'Value "quoted"', name: 'name "test"', prefixText: '<&', suffixText: '"end"', supportingText: 'Help "me"' }, { ...applyTextFieldPreset("multiline"), label: "", ariaLabel: "Notes" }, { ...localizeTextField(applyTextFieldPreset("multiline"), true), exampleLocale: "fa" }];
const tabsExamples=[...tabsPresets.map(applyTabsPreset),...["sm","md","lg"].map(size=>({...applyTabsPreset("icons"),size})),localizeTabs(applyTabsPreset("badges"),true),{...applyTabsPreset("standard"),ariaLabel:'Views "A" <B>',items:[{value:'a "b"',text:'A & <B>',icon:'rocket_launch',ariaLabel:'',badge:'8',disabled:false,content:'Text </script> & content'}],value:'a "b"'}];
for(const [index,example]of tabsExamples.entries()){
 await writeFile(`${folder}/tabs-api-${index}.tsx`,tabsExampleCode(example,"react"));
 await writeFile(`${folder}/tabs-api-${index}.html`,tabsExampleCode(example,"web"));
}
await writeFile(`${folder}/tabs-methods.tsx`, `
import {createRef} from "react";
import {Tabs,Tab,type TabsHandle,type TabsChangeEvent} from "materialfluid";
import {defineMaterialFluidTabs,type MaterialFluidTabsElement} from "materialfluid/elements";
const ref=createRef<TabsHandle>();
const example=<Tabs ref={ref} autoActivate={false} indicator={{widthStrategy:"content",height:3}}><Tab value="one" icon="home">One</Tab><Tab value="two" disabled>Two</Tab></Tabs>;
const changed=(event:TabsChangeEvent)=>console.log(event.value,event.tab.getText());
ref.current?.setActiveTab(null).on("change",changed).off("change",changed);
const tab=ref.current?.addTab({value:"three",text:"Three",badge:8});
tab?.setText("Updated").setIcon("star").setBadge(12).hideBadge().showBadge().disable().enable();
if(tab)ref.current?.getIndicator().moveToTab(tab,true);
ref.current?.getIndicator().hide();ref.current?.getIndicator().show();ref.current?.getIndicator().setColor("red");ref.current?.getIndicator().update();
defineMaterialFluidTabs();const host=document.createElement("mf-tabs");host.tabs=[{value:"a",text:"Alpha"}];host.setActiveTab("a").on("change",changed).off("change",changed);void host.updateComplete;host.indicator={widthStrategy:"fixed",fixedWidth:32};
// @ts-expect-error Public motion timing is excluded.
const motion=<Tabs indicator={{animationDuration:100}} />;
`);
const drawerExamples=[...drawerPresets.map(applyDrawerPreset),...["sm","md","lg"].map(size=>({...applyDrawerPreset("standard"),size})),localizeDrawer(applyDrawerPreset("sections"),true),{...applyDrawerPreset("badges"),headline:'Mail "A" <B>',ariaLabel:'Workspace "C"',items:applyDrawerPreset("badges").items.map(item=>({...item,selectedIcon:"rocket_launch"}))}];
for(const [index,example]of drawerExamples.entries()){
 await writeFile(`${folder}/navigation-drawer-api-${index}.tsx`,drawerExampleCode(example,"react",index===10));
 await writeFile(`${folder}/navigation-drawer-api-${index}.html`,drawerExampleCode(example,"web",index===10));
}
await writeFile(`${folder}/navigation-drawer-methods.tsx`, `
import {createRef} from "react";
import {NavigationDrawer,NavigationDrawerItem,type NavigationDrawerHandle,type NavigationDrawerEvents} from "materialfluid";
import {defineMaterialFluidNavigationDrawer} from "materialfluid/elements";
const ref=createRef<NavigationDrawerHandle>();
const example=<NavigationDrawer ref={ref} variant="modal" position="end" width="22rem"><NavigationDrawerItem type="section">Folders</NavigationDrawerItem><NavigationDrawerItem value="home" icon="home">Home</NavigationDrawerItem><NavigationDrawerItem type="divider" /></NavigationDrawer>;
const select=(event:NavigationDrawerEvents["select"])=>console.log(event.value,event.label,event.index);
ref.current?.open().close().toggle().setActive(null).setItems([{id:"home",label:"Home"}]).setBadge("home","24").setHeadline("Folders").on("select",select).off("select",select).addClass("custom");
defineMaterialFluidNavigationDrawer();const host=document.createElement("mf-navigation-drawer");host.open=true;host.modal=true;host.setActive(null).setItems([{id:"home",label:"Home"}]).show().hide();void host.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<NavigationDrawer variant="elevated" />;
// @ts-expect-error Public motion overrides are excluded.
const motion=<NavigationDrawer motionDuration={100} />;
`);
const barExamples=[...barPresets.map(applyBarPreset),...["sm","md","lg"].map(size=>({...applyBarPreset("standard"),size})),localizeBar(applyBarPreset("badges"),true),{...applyBarPreset("standard"),ariaLabel:'Workspace "A" <B>'}];
for(const [index,example]of barExamples.entries()){
 await writeFile(`${folder}/navigation-bar-api-${index}.tsx`,barExampleCode(example,"react"));
 await writeFile(`${folder}/navigation-bar-api-${index}.html`,barExampleCode(example,"web"));
}
await writeFile(`${folder}/navigation-bar-methods.tsx`, `
import {createRef} from "react";
import {NavigationBar,NavigationBarItem,type NavigationBarHandle,type NavigationBarEvents} from "materialfluid";
import {defineMaterialFluidNavigationBar} from "materialfluid/elements";
const ref=createRef<NavigationBarHandle>();
const example=<NavigationBar ref={ref} itemLayout="auto" hideOnScroll={{target:document.body}}><NavigationBarItem value="home" icon="home">Home</NavigationBarItem></NavigationBar>;
const selected=(event:NavigationBarEvents["select"])=>event.originalEvent.preventDefault();
ref.current?.setActive(null).setItems([{id:"home",label:"Home"}]).setBadge("home",true).hide().show().on("select",selected).off("select",selected);
defineMaterialFluidNavigationBar();const host=document.createElement("mf-navigation-bar");host.setActive(null).setItems([{id:"home",label:"Home"}]).hide().show();void host.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<NavigationBar variant="elevated" />;
// @ts-expect-error Public motion knobs are excluded.
const motion=<NavigationBar motionDuration={100} />;
`);
const railExamples=[...railPresets.map(applyRailPreset),...["sm","md","lg"].map(size=>({...applyRailPreset("expanded"),size})),localizeRail(applyRailPreset("badges"),true),{...applyRailPreset("header"),ariaLabel:'Workspace "A" <B>',headerLabel:'Compose "C"',expandIcon:"rocket_launch"}];
for(const [index,example]of railExamples.entries()){
 await writeFile(`${folder}/navigation-rail-api-${index}.tsx`,railExampleCode(example,"react"));
 await writeFile(`${folder}/navigation-rail-api-${index}.html`,railExampleCode(example,"web"));
}
await writeFile(`${folder}/navigation-rail-methods.tsx`, `
import {createRef} from "react";
import {NavigationRail,NavigationRailItem,type NavigationRailHandle,type NavigationRailEvents} from "materialfluid";
import {defineMaterialFluidNavigationRail} from "materialfluid/elements";
const ref=createRef<NavigationRailHandle>(),native=createRef<HTMLElement>();
const legacy=<NavigationRail ref={native} label="Workspace" items={[{value:"home",label:"Home"}]} />;
const modern=<NavigationRail ref={ref} ariaLabel="Workspace" layout="modal" expandedWidth={320} onSelect={event=>event.originalEvent.preventDefault()}><NavigationRailItem value="home" icon="home">Home</NavigationRailItem></NavigationRail>;
const selected=(event:NavigationRailEvents["select"])=>console.log(event.id,event.value,event.index,event.originalEvent);
ref.current?.expand().collapse().toggle().setActive(null).setItems([{id:"mail",label:"Mail",icon:"mail",active:true}]).setBadge("mail",12,"Unread").on("select",selected).off("select",selected);
ref.current?.getItems();ref.current?.getActive();ref.current?.getValue();ref.current?.isExpanded();ref.current?.dialogElement;ref.current?.lifecycle;
defineMaterialFluidNavigationRail();const host=document.createElement("mf-navigation-rail");host.setItems([{id:"home",label:"Home",icon:"home"}]).setActive("home").setBadge("home",true).expand().collapse();host.expanded=true;host.layout="modal";void host.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<NavigationRail variant="elevated" />;
// @ts-expect-error Public motion overrides are excluded.
const motion=<NavigationRail motionDuration={100} />;
// @ts-expect-error Square is excluded.
const square=<NavigationRail shape="square" />;
`);
const timePickerExamples=[...timePickerPresets.map(applyTimePickerPreset),...["sm","md","lg"].map(size=>({...applyTimePickerPreset("seconds"),size})),localizeTimePicker(applyTimePickerPreset("input"),true),{...applyTimePickerPreset("field"),title:'Alarm "A" <B>',clockIcon:"rocket_launch",keyboardIcon:"event",leadingIcon:"favorite",trailingIcon:"alarm"}];
for(const [index,example]of timePickerExamples.entries()){
  await writeFile(`${folder}/timepicker-api-${index}.tsx`,timePickerExampleCode(example,"react"));
  await writeFile(`${folder}/timepicker-api-${index}.html`,timePickerExampleCode(example,"web"));
}
await writeFile(`${folder}/timepicker-methods.tsx`, `
import {createRef} from "react";
import {TimePicker,type TimePickerHandle,type TimePickerEvents} from "materialfluid";
import {defineMaterialFluidTimePicker} from "materialfluid/elements";
const ref=createRef<TimePickerHandle>(),native=createRef<HTMLInputElement>();
const input:TimePickerEvents["input"]=event=>console.log(event.value,event.draftValue);
const modern=<TimePicker ref={ref} presentation="dialog" type="dial" format="24h" orientation="horizontal" value="14:30:45" showSeconds minuteStep={15} secondStep={5} minTime="09:00" maxTime="17:30" open onOpenChange={open=>console.log(open)} on={{input}} required name="meeting" form="external" clockIcon="schedule" keyboardIcon="keyboard"/>;
const legacy=<TimePicker ref={native} label="Meeting" hourFormat={12} defaultValue="09:30" step={60} onChange={event=>console.log(event.currentTarget.value)}/>;
ref.current?.setValue("14:30").open().close().toggle().disable().enable().setType("input").setFormat("12h").setOrientation("vertical").setTitle("Start").setAriaLabel("Alarm").on("input",input).off("input",input);
ref.current?.getValue();ref.current?.getTimeObject();ref.current?.getType();ref.current?.getFormat();ref.current?.getOrientation();ref.current?.getTitle();ref.current?.isDisabled();ref.current?.isOpen();ref.current?.checkValidity();ref.current?.reportValidity();ref.current?.element;ref.current?.dialogElement;ref.current?.modalElement;ref.current?.lifecycle.destroy();
defineMaterialFluidTimePicker();const host=document.createElement("mf-timepicker");host.value="13:20:45";host.defaultValue="14:00";host.showSeconds=true;host.step=15;host.type="input";host.format="24h";host.orientation="horizontal";host.min="09:00";host.max="17:30";host.required=true;host.readOnly=false;host.setValue("13:30:15").setType("dial").setFormat("12h").setOrientation("vertical").setTitle("Alarm").setAriaLabel("Alarm").show().close().enable().disable().on("input",input).off("input",input);host.getValue();host.getTimeObject();host.checkValidity();host.reportValidity();host.form;host.validity;host.dialogElement;host.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<TimePicker label="Meeting" variant="elevated"/>;
// @ts-expect-error Public motion overrides are excluded.
const timing=<TimePicker label="Meeting" animationDuration={300}/>;
// @ts-expect-error Square is excluded.
const square=<TimePicker label="Meeting" shape="square"/>;
`);
const datePickerExamples = [...datePickerPresets.map(applyDatePickerPreset), ...["sm", "md", "lg"].map(size => ({ ...applyDatePickerPreset("modal"), size })), { ...localizeDatePicker(applyDatePickerPreset("range"), true), exampleLocale: "fa" }, { ...applyDatePickerPreset("special"), leadingIcon: "rocket_launch", trailingIcon: "event", label: 'A "B" <C>', supportingText: 'Help & "quotes"' }];
for (const [index, example] of datePickerExamples.entries()) {
  await writeFile(`${folder}/datepicker-api-${index}.tsx`, datePickerExampleCode(example, "react", example.exampleLocale === "fa"));
  await writeFile(`${folder}/datepicker-api-${index}.html`, datePickerExampleCode(example, "web", example.exampleLocale === "fa"));
}
await writeFile(`${folder}/datepicker-methods.tsx`, `
import {createRef} from "react";
import {DatePicker,type DatePickerHandle,type DatePickerEvents} from "materialfluid";
import {defineMaterialFluidDatePicker} from "materialfluid/elements";
const ref=createRef<DatePickerHandle>(), native=createRef<HTMLButtonElement>();
const changed:DatePickerEvents["change"]=event=>console.log(event.value,event.rangeEndDate,event.formattedValue,event.iso);
const modern=<DatePicker ref={ref} selectionMode="range" value={{start:"2026-09-10",end:new Date(2026,8,15)}} variant="modal" onChange={changed} required name="stay" form="external"/>;
ref.current?.setValue(["2026-09-10","2026-09-15"]).open().close().clear().enable().disable().setReadOnly(true).setRequired(true).setMinDate("2026-09-01").setMaxDate(undefined).setSupportingText(null).setAriaLabel("Booking").on("change",changed).off("change",changed);
ref.current?.getValue();ref.current?.input.focus();ref.current?.reportValidity();ref.current?.checkValidity();ref.current?.getFormattedValue();ref.current?.isReadOnly();ref.current?.isDisabled();ref.current?.getClass("input");ref.current?.calendar.goToDate("2026-09-10");ref.current?.calendar.nextMonth();ref.current?.calendar.prevMonth();ref.current?.calendar.nextYear();ref.current?.calendar.prevYear();ref.current?.calendar.showMonthView();ref.current?.calendar.showYearView();ref.current?.calendar.showDayView();ref.current?.calendar.getCurrentView();ref.current?.lifecycle.destroy();
defineMaterialFluidDatePicker();const host=document.createElement("mf-datepicker");host.value="2026-09-10";host.defaultValue="2026-09-12";host.setValue("2026-09-15").show().close().setMinDate(new Date(2026,8,1)).setMaxDate(undefined).setRequired(true).setSupportingText(null).setReadOnly(false).on("change",changed).off("change",changed);host.checkValidity();host.reportValidity();void host.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<DatePicker variant="elevated"/>;
// @ts-expect-error Square is excluded.
const square=<DatePicker variant="square"/>;
// @ts-expect-error Public animation overrides remain excluded.
const animation=<DatePicker animate={false}/>;
void [modern,legacy,shared,elevated,square,animation];
`);
const searchExamples = [...searchPresets.map(applySearchPreset), ...["sm", "md", "lg"].map(size => ({ ...applySearchPreset("actions"), size })), { ...localizeSearch(applySearchPreset("grouped"), true), exampleLocale: "fa" }, { ...applySearchPreset("standard"), query: 'A "B" <C>', placeholder: 'Find & "choose"' }];
for (const [index, example] of searchExamples.entries()) {
  await writeFile(`${folder}/search-api-${index}.tsx`, searchExampleCode(example, "react", example.exampleLocale === "fa"));
  await writeFile(`${folder}/search-api-${index}.html`, searchExampleCode(example, "web", example.exampleLocale === "fa"));
}
await writeFile(`${folder}/search-methods.tsx`, `
import { createRef } from "react";
import { Search, SearchSuggestion, type SearchHandle, type SearchEvents } from "materialfluid";
import { defineMaterialFluidSearch } from "materialfluid/elements";
const ref = createRef<SearchHandle>(), native = createRef<HTMLInputElement>();
const handler: SearchEvents["input"] = event => { event.component.getValue(); event.preventDefault(); };
const sample = <Search ref={ref} onInput={handler}><SearchSuggestion value="a" supportingText="Help">Alpha</SearchSuggestion></Search>;
const compatible = <Search ref={native} name="query" required form="external" />;
ref.current?.setValue("a", true).setPlaceholder("Find").setViewMode("fullscreen").setVariant("contained").setSuggestions(["Alpha"]).setLeadingIcon("search").setTrailingItems([]).addTrailingItem({ id: "filters", type: "icon", content: "sliders" }).removeTrailingItem("filters").expand().collapse().enable().disable().focus().blur().clear().submit().on("input",handler).off("input",handler);
ref.current?.input.checkValidity(); ref.current?.element; ref.current?.getState(); ref.current?.destroy();
defineMaterialFluidSearch(); const host = document.createElement("mf-search"); host.setValue("a").show().close(); void host.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated = <Search variant="elevated" />;
// @ts-expect-error Blur timing remains private.
const timing = <Search collapseDelay={500} />;
void [sample, compatible, elevated, timing];
`);
const selectExamples = [...selectPresets.map(applySelectPreset), ...["sm", "md", "lg"].map(size => ({ ...selectDefaults, size })), { ...localizeSelect(selectDefaults, true), exampleLocale: "fa" }, { ...selectDefaults, label: 'A "B" <C>', supportingText: 'Help & "quotes"' }];
for (const [index, example] of selectExamples.entries()) {
  await writeFile(`${folder}/select-api-${index}.tsx`, selectExampleCode(example, "react", example.exampleLocale === "fa"));
  await writeFile(`${folder}/select-api-${index}.html`, selectExampleCode(example, "web", example.exampleLocale === "fa"));
}
await writeFile(`${folder}/select-types.tsx`, `
import { createRef } from "react";
import { Select, SelectOption, type SelectHandle, type SelectEvents, type SelectOption as SelectOptionData } from "materialfluid";
import { defineMaterialFluidSelect, type MaterialFluidSelectElement } from "materialfluid/elements";
const nativeRef = createRef<HTMLButtonElement>();
const apiRef = createRef<SelectHandle>();
const data: SelectOptionData = { id: "a", text: "Alpha", data: { key: 1 } };
const minimal = <Select options={[data]} />;
const legacy = <Select ref={nativeRef} label="Choice" options={[{value:"a",label:<strong>Alpha</strong>}]} />;
const declarative = <Select ref={apiRef} label="Choice"><SelectOption value="group" label="Group"><SelectOption value="a">Alpha</SelectOption><SelectOption label="Fallback" /></SelectOption></Select>;
apiRef.current?.setValue("a").clear().setOptions([data]).open("keyboard").close().disable().enable().setError(true,"Choose").clearError();
const handler: SelectEvents["change"] = event => { const selected: SelectHandle = event.select; console.log(selected, event.option.data); };
apiRef.current?.on("change",handler).off("change",handler);
defineMaterialFluidSelect(); const host: MaterialFluidSelectElement = document.createElement("mf-select"); host.setOptions([data]).setValue("a").open().close(); void host.updateComplete;
// @ts-expect-error Select is outline-only.
const elevated = <Select label="Choice" options={[]} variant="elevated" />;
`);
for (const [index, example] of textFieldExamples.entries()) {
  await writeFile(`${folder}/text-field-api-${index}.tsx`, textFieldExampleCode(example, "react", example.exampleLocale === "fa"));
  await writeFile(`${folder}/text-field-api-${index}.html`, textFieldExampleCode(example, "web", example.exampleLocale === "fa"));
}
await writeFile(`${folder}/text-field-types.tsx`, `
import { createRef } from "react";
import { TextField, Textarea, type TextFieldHandle, type MultilineTextFieldHandle, type TextFieldEvents, type TextFieldValuePayload, type TextFieldFocusPayload, type TextFieldTrailingPayload } from "materialfluid";
import { defineMaterialFluidTextField, type MaterialFluidTextFieldElement } from "materialfluid/elements";
type Equals<A,B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
const names: Equals<keyof TextFieldEvents,"input"|"change"|"focus"|"blur"|"trailing"> = true;
const values: Equals<TextFieldValuePayload,{value:string;isEmpty:boolean;isAutofilled:boolean}> = true;
const focused: Equals<TextFieldFocusPayload,{isEmpty:boolean}> = true;
const trailing: Equals<TextFieldTrailingPayload,{value:string;event:MouseEvent}> = true;
const ref = createRef<TextFieldHandle>(), native = createRef<HTMLInputElement>(), multi = createRef<MultilineTextFieldHandle>(), nativeMulti = createRef<HTMLTextAreaElement>();
const input = <TextField ref={ref} label="Name" onChange={event => console.log(event.currentTarget.valueAsNumber)} onCommit={detail => console.log(detail.isAutofilled)} />;
const compatible = <TextField ref={native} label="Name" />;
const multiline = <Textarea ref={multi} label="Notes" supportingText="Help" prefixText=">" onChange={event => console.log(event.currentTarget.rows)} />;
const multilineCompatible = <Textarea ref={nativeMulti} label="Notes" />;
ref.current?.setValue("Quiet").setAttribute("maxlength","10").setDensity("compact").setLabel("Name").setLeadingIcon("person").setTrailingIcon("close","Clear").setPrefixText("@").setSuffixText(".com").setSupportingText("Help").setError(true,"Error").setRequired(true).disable().enable().on("input",console.log).off("input",console.log).updatePositions();
ref.current?.addEventListener("keydown", event => console.log(event.key));
multi.current?.setValue("Line one\\nLine two").setError(false);
defineMaterialFluidTextField(); const host: MaterialFluidTextFieldElement = document.createElement("mf-text-field"); host.setValue("Hello").setLabel("Name").setPrefixText("@").setError(false).setRequired(true).disable().enable(); host.type="multiline"; host.readOnly=true; host.select().setCustomValidity(""); host.checkValidity(); void host.validity; void host.form; void host.updateComplete;
// @ts-expect-error Keyboard events belong on the native input.
ref.current?.on("keydown",console.log);
// @ts-expect-error Input payload is not a raw DOM event.
ref.current?.on("input", (event: InputEvent) => event.preventDefault());
// @ts-expect-error No Filled variant replaces the owner Outline field.
const filled = <TextField label="Name" variant="filled" />;
`);
const menuExamples=[...menuPresets.map(applyMenuPreset),...["sm","md","lg"].map(size=>({...applyMenuPreset("icons"),size})),localizeMenu(applyMenuPreset("submenus"),true)];
for(const [index,example]of menuExamples.entries()){
 await writeFile(`${folder}/menu-api-${index}.tsx`,menuExampleCode(example,"react"));
 await writeFile(`${folder}/menu-api-${index}.html`,menuExampleCode(example,"web"));
}
await writeFile(`${folder}/menu-types.tsx`, `
import {createRef} from "react";
import {Menu,MenuItem,type MenuHandle} from "materialfluid";
import {createDeferredMenu,type DeferredMenuHandle} from "materialfluid/menu-deferred";
import {defineMaterialFluidMenu,type MaterialFluidMenuElement} from "materialfluid/elements";
const ref=createRef<MenuHandle>();
const menu=<Menu ref={ref} ariaLabel="Actions" selected="copy"><MenuItem id="copy" text="Copy" /></Menu>;
ref.current?.setSelected(null).setPosition("top-end").setItems([{id:"a",text:"Action",data:{format:"plain"}}]).open().close(undefined,false,true);
ref.current?.on("submenu-opened",event=>console.log(event.level,event.submenuElement));
const deferred:DeferredMenuHandle=createDeferredMenu({opener:"#actions",items:[{id:"copy",text:"Copy"}],on:{loaderror:event=>console.log(event.error)}});
void deferred.preload();deferred.open().setSelected("copy").close();deferred.destroy();
defineMaterialFluidMenu();const web:MaterialFluidMenuElement=document.createElement("mf-menu");web.show().hide();void web.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<Menu variant="elevated" />;
// @ts-expect-error Public motion tuning is excluded.
const timing=<Menu springDuration={200} />;
`);
const topBarExamples=[...topBarPresets.map(applyTopBarPreset),localizeTopBar(applyTopBarPreset("actions"),true),{...applyTopBarPreset("manual"),headline:'Title "A" <B> & more',scrolled:true}];
for(const [index,example]of topBarExamples.entries()){
 await writeFile(`${folder}/topbar-api-${index}.tsx`,topBarExampleCode(example,"react"));
 await writeFile(`${folder}/topbar-api-${index}.html`,topBarExampleCode(example,"web"));
}
await writeFile(`${folder}/topbar-types.tsx`, `
import {createRef} from "react";
import {TopAppBar,IconButton,type TopAppBarHandle} from "materialfluid";
import {defineMaterialFluidTopAppBar,type MaterialFluidTopAppBarElement} from "materialfluid/elements";
const ref=createRef<TopAppBarHandle>(),native=createRef<HTMLElement>();
const source=<TopAppBar ref={ref} headline="Inbox" type="large" onScroll={scrolled=>console.log(scrolled)}><IconButton slot="leading" ariaLabel="Back" icon="arrow_back" /></TopAppBar>;
const compatible=<TopAppBar ref={native} title="Studio" actions={<IconButton ariaLabel="Search" icon="search"/>}/>;
ref.current?.setTitle("Sent").setType("medium").setScrollState(true).addLeadingElement(document.createElement("button")).addTrailingElement(document.createElement("button"));
ref.current?.getHeadlineElement();ref.current?.getLeadingContainer();ref.current?.getTrailingContainer();ref.current?.addEventListener("click",event=>console.log(event.clientX));ref.current?.lifecycle.destroy();
defineMaterialFluidTopAppBar();const web:MaterialFluidTopAppBarElement=document.createElement("mf-top-app-bar");web.setTitle("Sent").setType("center").setScrollState(true);web.scrollTarget="scroller";web.noCompress=true;void web.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<TopAppBar type="elevated"/>;
// @ts-expect-error No public motion tuning.
const motion=<TopAppBar springDuration={200}/>;
`);
const toolbarExamples=[...toolbarPresets.map(applyToolbarPreset),localizeToolbar(applyToolbarPreset("vibrant"),true),{...applyToolbarPreset("docked"),visible:false}];
for(const [index,example]of toolbarExamples.entries()){
 await writeFile(`${folder}/toolbar-api-${index}.tsx`,toolbarExampleCode(example,"react"));
 await writeFile(`${folder}/toolbar-api-${index}.html`,toolbarExampleCode(example,"web"));
}
await writeFile(`${folder}/toolbar-types.tsx`, `
import {createRef} from "react";
import {Toolbar,type ToolbarHandle} from "materialfluid";
import {defineMaterialFluidToolbar,type MaterialFluidToolbarElement} from "materialfluid/elements";
const ref=createRef<ToolbarHandle>();
const bar=<Toolbar ref={ref} variant="floating" color="vibrant" orientation="vertical" placement="end" items={[{icon:"search",ariaLabel:"Search"},{text:"Save",icon:"check"}]} on={{show:()=>{},collapse:()=>{}}}/>;
ref.current?.show().hide().setColor("vibrant");const added=ref.current?.add({text:"Added"});if(added)ref.current?.remove(added);ref.current?.getItems();ref.current?.on("show",()=>{}).off("hide",()=>{});ref.current?.lifecycle.destroy();
defineMaterialFluidToolbar();const web:MaterialFluidToolbarElement=document.createElement("mf-toolbar");web.variant="floating";web.items=[{text:"Save"}];web.hide().show();void web.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<Toolbar variant="elevated"/>;
// @ts-expect-error No public motion tuning.
const timing=<Toolbar transitionDuration={300}/>;
`);
const cardExamples=[...cardPresets.map(applyCardPreset),localizeCard(applyCardPreset("media"),true),{...applyCardPreset("actions"),vertical:true,fullBleed:true,align:"space-between"},{...applyCardPreset("expandable"),expanded:true}];
for(const [index,example]of cardExamples.entries()){
 await writeFile(`${folder}/card-api-${index}.tsx`,cardExampleCode(example,"react"));
 await writeFile(`${folder}/card-api-${index}.html`,cardExampleCode(example,"web"));
}
await writeFile(`${folder}/card-types.tsx`, `
import {createRef} from "react";
import {Card,createCardHeader,createCardContent,createCardMedia,createCardActions,type CardHandle} from "materialfluid";
import {defineMaterialFluidCard,type MaterialFluidCardElement} from "materialfluid/elements";
const ref=createRef<CardHandle>();
const card=<Card ref={ref} variant="filled" clickable promoteChildActions headerConfig={{title:"Title",subtitle:"Subhead"}} contentConfig={{text:"Literal"}} mediaConfig={{src:"image.png",alt:"Image",aspectRatio:"4:3",position:"bottom",contain:true}} actionsConfig={{align:"start",vertical:true}} buttons={[{text:"Save",variant:"ghost"}]} on={{click:event=>console.log(event.clientX),dragstart:({event})=>console.log(event.dataTransfer)}}/>;
ref.current?.setHeader(createCardHeader({title:"New"})).addContent(createCardContent({text:"Body"})).addMedia(createCardMedia({element:document.createElement("video")})).setActions(createCardActions({actions:[document.createElement("button")]})).makeDraggable(event=>console.log(event.dataTransfer)).focus().on("click",event=>console.log(event.clientX));ref.current?.on("click",({event,element,originalEvent})=>{console.log(event.clientX,element,originalEvent);}).on("focus",payload=>console.log(payload.event.relatedTarget)).on("tap",payload=>console.log(payload.clientX)).on("swipe",payload=>console.log(payload.direction));ref.current?.lifecycle.destroy();
defineMaterialFluidCard();const web:MaterialFluidCardElement=document.createElement("mf-card");web.clickable=true;web.promoteChildActions=true;web.actionsAlign="space-between";web.disabled=true;void web.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<Card variant="elevated"/>;
// @ts-expect-error No public motion tuning.
const timing=<Card transitionDuration={300}/>;
`);
for(const [index,preset] of alertPresets.entries()){
 await writeFile(`${folder}/alert-api-${index}.tsx`,alertExampleCode(applyAlertPreset(preset),"react"));
 await writeFile(`${folder}/alert-api-${index}.html`,alertExampleCode(applyAlertPreset(preset),"web"));
}
const listExamples=[...listPresets.map(applyListPreset),localizeList(applyListPreset("three-line"),true),{...applyListPreset("checkboxes"),selected:["0","2"],variant:"segmented"}];
for(const [index,example]of listExamples.entries()){
 await writeFile(`${folder}/list-api-${index}.tsx`,listExampleCode(example,"react"));
 await writeFile(`${folder}/list-api-${index}.html`,listExampleCode(example,"web"));
}
await writeFile(`${folder}/list-types.tsx`, `
import {createRef} from "react";
import {List,ListItem,type ListHandle,type ListItemData} from "materialfluid";
import {defineMaterialFluidList,type MaterialFluidListElement} from "materialfluid/elements";
const ref=createRef<ListHandle>();
const list=<List ref={ref} variant="segmented" selection="multiple" initialSelection={["a"]} on={{select:event=>{event.preventDefault();event.component.setSelection([event.value]);},load:detail=>console.log(detail.component.isLoading()),scroll:({event,element})=>console.log(event,element)}}><ListItem value="a" headline="Alpha" leadingIcon="star"/><ListItem kind="divider" inset/><ListItem value="b" headline="Beta" disabled/></List>;
ref.current?.selectItem("a").deselectItem("b").setSelection(["a"]).clearSelection().scrollToItem("a");void ref.current?.refresh();void ref.current?.scrollToIndex(1);ref.current?.getAllItems().push({id:"c",headline:"Gamma"});ref.current?.isItemSelected("a");ref.current?.getSelectedItemIds();ref.current?.getVisibleItems();
const numeric=createRef<ListHandle<number>>();const custom=<List ref={numeric} items={[1,2]} renderItem={item=><strong>{item.toFixed(1)}</strong>}/>;
defineMaterialFluidList();const web:MaterialFluidListElement=document.createElement("mf-list");web.items=[{id:"a",headline:"Alpha"}];web.values=["a"];web.value=null;void web.updateComplete;web.element?.getSelectedItems();
// @ts-expect-error Elevated is excluded.
const elevated=<List variant="elevated"/>;
// @ts-expect-error No public motion knobs.
const motion=<List transitionDuration={300}/>;
`);
const carouselExamples=[...carouselPresets.map(applyCarouselPreset),localizeCarousel(applyCarouselPreset("hero"),true),{...applyCarouselPreset("hero-center"),index:4,gap:12,padding:24,snap:false}];
for(const [index,example]of carouselExamples.entries()){
 await writeFile(`${folder}/carousel-api-${index}.tsx`,carouselExampleCode(example,"react"));
 await writeFile(`${folder}/carousel-api-${index}.html`,carouselExampleCode(example,"web"));
}
await writeFile(`${folder}/carousel-types.tsx`, `
import {createRef} from "react";
import {Carousel,CarouselItem,type CarouselHandle} from "materialfluid";
import {defineMaterialFluidCarousel,type MaterialFluidCarouselElement} from "materialfluid/elements";
const ref=createRef<CarouselHandle>();const example=<Carousel ref={ref} ariaLabel="Places" variant="hero-center" snap wheel initialSlide={1} on={{change:({value})=>console.log(value),focus:({event,element})=>console.log(event.relatedTarget,element)}}><CarouselItem src="image.png" label="First" width={640} height={360} loading="eager" decoding="async"/><CarouselItem content={<button>Custom action</button>}/></Carousel>;
ref.current?.next().prev().goTo(1).setWheel(false).addSlide({title:"New"}).removeSlide(0);ref.current?.slides.updateSlide(0,{content:document.createElement("div")}).getElements();ref.current?.getCurrentSlide();ref.current?.getVariant();ref.current?.getClass("carousel");ref.current?.on("blur",({originalEvent})=>console.log(originalEvent));ref.current?.lifecycle.destroy();
defineMaterialFluidCarousel();const web:MaterialFluidCarouselElement=document.createElement("mf-carousel");web.index=2;web.slides=[{title:"Native",content:document.createElement("button")}];web.variant="full-screen";web.wheel=true;web.next().prev().goTo(1);void web.updateComplete;web.element?.slides.getCount();
// @ts-expect-error Elevated excluded.
const elevated=<Carousel variant="elevated"/>;
// @ts-expect-error No public motion timing.
const timing=<Carousel duration={300}/>;
`);
const dividerExamples=[...dividerPresets.map(applyDividerPreset),localizeDivider(applyDividerPreset("middle-inset"),true),{...applyDividerPreset("vertical"),variant:"middle-inset",insetStart:24,insetEnd:8,thickness:3,color:"var(--mf-primary)"}];
for(const [index,example]of dividerExamples.entries()){
 await writeFile(`${folder}/divider-api-${index}.tsx`,dividerExampleCode(example,"react"));
 await writeFile(`${folder}/divider-api-${index}.html`,dividerExampleCode(example,"web"));
}
await writeFile(`${folder}/divider-types.tsx`, `
import {createRef} from "react";
import {Divider,type DividerHandle} from "materialfluid";
import {defineMaterialFluidDivider,type MaterialFluidDividerElement} from "materialfluid/elements";
const ref=createRef<DividerHandle>();const native=createRef<HTMLHRElement>();
const example=<Divider ref={ref} orientation="vertical" variant="middle-inset" insetStart={24} insetEnd={8} thickness={2} color="red"/>;
const legacy=<Divider ref={native} variant="outline" decorative/>;
ref.current?.setOrientation("horizontal").setVariant("inset").setInset(undefined,12).setThickness(3).setColor("red").addClass("custom");ref.current?.getOrientation();ref.current?.getVariant();ref.current?.lifecycle.destroy();
defineMaterialFluidDivider();const web:MaterialFluidDividerElement=document.createElement("mf-divider");web.orientation="vertical";web.variant="middle-inset";web.insetStart=24;web.insetEnd=8;web.thickness=2;web.color="red";web.decorative=true;void web.updateComplete;
// @ts-expect-error No public motion tuning.
const timing=<Divider duration={300}/>;
`);
const dialogExamples=[...dialogPresets.map(applyDialogPreset),localizeDialog(applyDialogPreset("basic"),true),{...applyDialogPreset("basic"),animation:"slide-down",footerAlignment:"center",size:"large"}];
for(const [index,example]of dialogExamples.entries()){
 await writeFile(`${folder}/dialog-api-${index}.tsx`,dialogExampleCode(example,"react"));
 await writeFile(`${folder}/dialog-api-${index}.html`,dialogExampleCode(example,"web"));
}
await writeFile(`${folder}/dialog-types.tsx`, `
import {createRef} from "react";import {Dialog,type DialogHandle,type DialogEvent} from "materialfluid";
import {defineMaterialFluidDialog,type MaterialFluidDialogElement} from "materialfluid/elements";
const ref=createRef<DialogHandle>(),native=createRef<HTMLDivElement>();
const component=<Dialog ref={ref} title="Settings" size="fullscreen" layer="top" buttons={[{text:"Validate",variant:"text",onClick:(event,api)=>{api.setTitle("Validated");return false;}}]}/>;
const legacy=<Dialog ref={native} title="Legacy" size="sm"/>;
const prevent=(event:DialogEvent)=>event.preventDefault();ref.current?.on("beforeclose",prevent).open().setSubtitle("Subtitle").setContent("<p>Body</p>").setFooterAlignment("center").addButton({text:"Save"}).removeButton(0).off("beforeclose",prevent).toggle(false);ref.current?.getButtons();ref.current?.getHeaderElement();ref.current?.confirm({message:"Question",size:"small"}).then(console.log);ref.current?.lifecycle.destroy();
defineMaterialFluidDialog();const web:MaterialFluidDialogElement=document.createElement("mf-dialog");web.headline="Task";web.size="fullscreen";web.noCloseOnEscape=true;web.show().close();void web.updateComplete;
// @ts-expect-error No public timing knobs.
const timing=<Dialog animationDuration={300}/>;
// @ts-expect-error Elevated is excluded.
const elevated=<Dialog buttons={[{text:"Save",variant:"elevated"}]}/>;
`);
const bottomSheetExamples=[...bottomSheetPresets.map(applyBottomSheetPreset),localizeBottomSheet(applyBottomSheetPreset("modal"),true),{...applyBottomSheetPreset("standard"),state:"partial",peekHeight:160,maxWidth:520}];
for(const [index,example]of bottomSheetExamples.entries()){
 await writeFile(`${folder}/bottom-sheet-api-${index}.tsx`,bottomSheetExampleCode(example,"react"));
 await writeFile(`${folder}/bottom-sheet-api-${index}.html`,bottomSheetExampleCode(example,"web"));
}
await writeFile(`${folder}/bottom-sheet-types.tsx`, `
import {createRef} from "react";import {BottomSheet,type BottomSheetHandle,type BottomSheetStateEvent} from "materialfluid";
import {defineMaterialFluidBottomSheet,type MaterialFluidBottomSheetElement} from "materialfluid/elements";
const ref=createRef<BottomSheetHandle>(),native=createRef<HTMLDivElement>();const element=document.createElement("input");
const source=<BottomSheet ref={ref} variant="modal" layer="top" title="Task" content={element} peekHeight={180} maxWidth={640} dragHandle on={{stateChange:event=>console.log(event.state,event.previous),dragEnd:event=>console.log(event.state)}}/>;
const legacy=<BottomSheet ref={native} title="Legacy" size="sm"/>;
const listener=(event:BottomSheetStateEvent)=>console.log(event.state);ref.current?.on("stateChange",listener).open().expand().collapse().setTitle("Updated").setContent(element).off("stateChange",listener).close();ref.current?.getState();ref.current?.getClass("bottom-sheet");ref.current?.lifecycle.destroy();
defineMaterialFluidBottomSheet();const web:MaterialFluidBottomSheetElement=document.createElement("mf-bottom-sheet");web.modal=true;web.expanded=true;web.peekHeight=160;web.maxWidth=520;web.noDragHandle=true;web.show().expand().collapse().close();void web.updateComplete;
// @ts-expect-error No public timing knobs.
const timing=<BottomSheet animationDuration={300}/>;
// @ts-expect-error Elevated is excluded.
const elevated=<BottomSheet variant="elevated"/>;
`);
const sideSheetExamples=[...sideSheetPresets.map(applySideSheetPreset),localizeSideSheet(applySideSheetPreset("modal"),true),{...applySideSheetPreset("standard"),position:"start",width:256,open:true}];
for(const [index,example]of sideSheetExamples.entries()){
 await writeFile(`${folder}/side-sheet-api-${index}.tsx`,sideSheetExampleCode(example,"react"));
 await writeFile(`${folder}/side-sheet-api-${index}.html`,sideSheetExampleCode(example,"web"));
}
await writeFile(`${folder}/side-sheet-types.tsx`, `
import {createRef} from "react";import {SideSheet,type SideSheetHandle} from "materialfluid";
import {defineMaterialFluidSideSheet,type MaterialFluidSideSheetElement} from "materialfluid/elements";
const ref=createRef<SideSheetHandle>(),native=createRef<HTMLDivElement>(),element=document.createElement("input");
const source=<SideSheet ref={ref} variant="modal" layer="top" position="start" width={320} maxWidth={360} content={element} closeButton={false} on={{open:()=>console.log("open"),close:()=>console.log("close")}}/>;
const legacy=<SideSheet ref={native} title="Legacy" side="start"/>;
const listener=()=>console.log("closed");ref.current?.on("close",listener).open().setTitle("Updated").setContent(element).toggle().off("close",listener).close();ref.current?.isOpen();ref.current?.getClass("side-sheet");ref.current?.lifecycle.destroy();
defineMaterialFluidSideSheet();const web:MaterialFluidSideSheetElement=document.createElement("mf-side-sheet");web.modal=true;web.position="start";web.width=320;web.maxWidth=360;web.noCloseButton=true;web.show().toggle().close();void web.updateComplete;
// @ts-expect-error No public timing knobs.
const timing=<SideSheet animationDuration={300}/>;
// @ts-expect-error Elevated is excluded.
const elevated=<SideSheet variant="elevated"/>;
`);
const badgeExamples=[...badgePresets.map(applyBadgePreset),localizeBadge(applyBadgePreset("label"),true),{...applyBadgePreset("count"),label:"0",visible:false}];
for(const [index,example]of badgeExamples.entries()){
 await writeFile(`${folder}/badge-api-${index}.tsx`,badgeExampleCode(example,"react"));
 await writeFile(`${folder}/badge-api-${index}.html`,badgeExampleCode(example,"web"));
}
await writeFile(`${folder}/badge-types.tsx`, `
import {createRef} from "react";import {Badge,type BadgeHandle,type BadgeColor,type BadgePosition} from "materialfluid";
import {defineMaterialFluidBadge,type MaterialFluidBadgeElement} from "materialfluid/elements";
const ref=createRef<BadgeHandle>(),native=createRef<HTMLSpanElement>();
const source=<Badge ref={ref} label={1200} max={99} variant="large" color="error"/>;
const legacy=<Badge ref={native} presentation="dot" tone="info"/>;
ref.current?.setLabel(4).setMax(9).show().hide().toggle(true).setVariant("small").setColor("primary").setPosition("bottom-left").attachTo(document.createElement("button")).detach();
ref.current?.getLabel();ref.current?.getContent();ref.current?.isVisible();ref.current?.destroy();
const color:BadgeColor="secondary",position:BadgePosition="top-left";void color;void position;
defineMaterialFluidBadge();const web:MaterialFluidBadgeElement=document.createElement("mf-badge");web.label=3;web.visible=false;web.show().setMax(99);void web.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<Badge variant="elevated"/>;
// @ts-expect-error No public timing knobs.
const timing=<Badge animationDuration={300}/>;
`);
const progressExamples=[...progressPresets.map(applyProgressPreset),localizeProgress(applyProgressPreset("wavy"),true),{...applyProgressPreset("circular"),format:"fraction",thickness:6,ariaLabel:'Transfer "A" <B>'}];
for(const [index,example]of progressExamples.entries()){
 await writeFile(`${folder}/progress-api-${index}.tsx`,progressExampleCode(example,"react"));
 await writeFile(`${folder}/progress-api-${index}.html`,progressExampleCode(example,"web"));
}
await writeFile(`${folder}/progress-types.tsx`, `
import {createRef} from "react";import {Progress,type ProgressHandle,type ProgressDetail} from "materialfluid";
import {defineMaterialFluidProgress,type MaterialFluidProgressElement} from "materialfluid/elements";
const ref=createRef<ProgressHandle>(),native=createRef<HTMLDivElement>();
const source=<Progress ref={ref} variant="circular" shape="wavy" thickness={6} value={45} on={{change:(detail:ProgressDetail)=>console.log(detail.value)}}/>;
const legacy=<Progress ref={native} label="Upload" value={45}/>;
ref.current?.setValue(100,false).setBuffer(90).setIndeterminate(false).setShape("flat").setThickness("thick").setSize(80).showLabel().hideLabel().setLabelFormatter((value,max)=>String(value/max)).show().hide().enable().disable();
ref.current?.painted();ref.current?.getSize();ref.current?.destroy();
defineMaterialFluidProgress();const web:MaterialFluidProgressElement=document.createElement("mf-progress");web.value=45;web.indeterminate=true;void web.updateComplete;
// @ts-expect-error No public timing knobs.
const timing=<Progress animationDuration={300}/>;
// @ts-expect-error Elevated is excluded.
const elevated=<Progress variant="elevated"/>;
`);
const loadingIndicatorExamples=[...loadingIndicatorPresets.map(applyLoadingIndicatorPreset),localizeLoadingIndicator(applyLoadingIndicatorPreset("contained"),true),{...applyLoadingIndicatorPreset("determinate"),ariaLabel:'Task "A" <B>',value:.23,size:72},{...applyLoadingIndicatorPreset("determinate"),value:0}];
for(const [index,example]of loadingIndicatorExamples.entries()){
 await writeFile(`${folder}/loading-indicator-api-${index}.tsx`,loadingIndicatorExampleCode(example,"react"));
 await writeFile(`${folder}/loading-indicator-api-${index}.html`,loadingIndicatorExampleCode(example,"web"));
}
await writeFile(`${folder}/loading-indicator-types.tsx`, `
import {createRef} from "react";import {LoadingIndicator,Loading,type LoadingIndicatorHandle} from "materialfluid";
import {defineMaterialFluidLoadingIndicator,type MaterialFluidLoadingIndicatorElement} from "materialfluid/elements";
const ref=createRef<LoadingIndicatorHandle>(),native=createRef<HTMLDivElement>(),legacy=createRef<HTMLSpanElement>();
const source=<LoadingIndicator ref={ref} contained size={96} value={.25} ariaLabel="Articles"/>;
const standard=<LoadingIndicator ref={native}/>;const old=<Loading ref={legacy} label="Loading" size={28}/>;
ref.current?.setValue(null).setSize(80).setLabel("Map").stop().start();ref.current?.getValue();ref.current?.getSize();ref.current?.isRunning();ref.current?.canvas.getContext("2d");ref.current?.destroy();
defineMaterialFluidLoadingIndicator();const web:MaterialFluidLoadingIndicatorElement=document.createElement("mf-loading-indicator");web.value=null;web.size=96;web.stop().start();void web.updateComplete;
// @ts-expect-error No public timing knobs.
const timing=<LoadingIndicator animationDuration={300}/>;
// @ts-expect-error Elevated is excluded.
const elevated=<LoadingIndicator variant="elevated"/>;
`);
const snackbarExamples=[...snackbarPresets.map(applySnackbarPreset),{...applySnackbarPreset('message'),message:''},localizeSnackbar(applySnackbarPreset('action'),true),{...applySnackbarPreset('dismissible'),message:'Saved "A" <B>',duration:'custom',milliseconds:7000,position:'end',focusShortcut:false,topLayer:false}];
for(const [index,example]of snackbarExamples.entries()){
 await writeFile(`${folder}/snackbar-api-${index}.tsx`,snackbarExampleCode(example,'react'));
 await writeFile(`${folder}/snackbar-api-${index}.html`,snackbarExampleCode(example,'web'));
}
await writeFile(`${folder}/snackbar-types.tsx`, `
import {createRef} from 'react';import {Snackbar,clearSnackbars,type SnackbarHandle,type SnackbarEvent} from 'materialfluid';
import {defineMaterialFluidSnackbar,type MaterialFluidSnackbarElement} from 'materialfluid/elements';
const ref=createRef<SnackbarHandle>(),native=createRef<HTMLDivElement>(),legacy=createRef<HTMLLIElement>();
const source=<Snackbar ref={ref} message="Saved" action="Undo" duration="long" dismissible layer="top"/>;
const div=<Snackbar ref={native} message="Saved"/>;const old=<Snackbar ref={legacy} title="Legacy" description="Retained"/>;
const close=(event:SnackbarEvent)=>void event.reason;
ref.current?.show().setMessage('Changed').setAction('Undo').setDuration(6000).setPosition('start').on('close',close).off('close',close).hide();
ref.current?.isOpen();ref.current?.timer.getDuration();ref.current?.actionButton?.focus();ref.current?.destroy();clearSnackbars();
defineMaterialFluidSnackbar();const host:MaterialFluidSnackbarElement=document.createElement('mf-snackbar');host.message='Saved';host.show().hide();host.open=true;void host.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<Snackbar message="Saved" variant="elevated"/>;
// @ts-expect-error No public motion knobs.
const timing=<Snackbar message="Saved" animationDuration={300}/>;
`);
console.log(`${snackbarExamples.length} Snackbar React/Web recipe pairs and native/legacy/Web type contracts generated.`);
const tooltipExamples=[...tooltipPresets.map(applyTooltipPreset),localizeTooltip(applyTooltipPreset('rich'),true),{...applyTooltipPreset('plain'),text:'Hint "A" <B>',label:'Button {A}',topLayer:false},{...applyTooltipPreset('plain'),icon:'rocket_launch'}];
for(const [index,example]of tooltipExamples.entries()){
 await writeFile(`${folder}/tooltip-api-${index}.tsx`,tooltipExampleCode(example,'react'));
 await writeFile(`${folder}/tooltip-api-${index}.html`,tooltipExampleCode(example,'web'));
}
await writeFile(`${folder}/tooltip-types.tsx`, `
import {createRef} from 'react';import {Tooltip,Button,type TooltipHandle} from 'materialfluid';
import {defineMaterialFluidTooltip,type MaterialFluidTooltipElement} from 'materialfluid/elements';
const api=createRef<TooltipHandle>(),native=createRef<HTMLDivElement>();
const source=<Tooltip ref={api} text="Hint" position="bottom-end" layer="top"><Button>Target</Button></Tooltip>;
const old=<Tooltip ref={native} content="Hint" side="top" delayDuration={350}><Button>Target</Button></Tooltip>;
const external=<Tooltip for="target" visible showOnHover={false} zIndex={200}/>;
api.current?.show(true).setPosition('left-start').setText('Changed').hide();api.current?.focus();api.current?.lifecycle.destroy();
defineMaterialFluidTooltip();const host:MaterialFluidTooltipElement=document.createElement('mf-tooltip');host.text='Hint';host.position='right-end';host.show(true).hide();void host.updateComplete;
// @ts-expect-error Elevated is excluded.
const elevated=<Tooltip text="Hint" variant="elevated"/>;
// @ts-expect-error No public animation timing knobs.
const timing=<Tooltip text="Hint" animationDuration={300}/>;
`);
console.log(`${tooltipExamples.length} Tooltip React/Web recipe pairs and native/legacy/Web type contracts generated.`);
const result = spawnSync(
  process.execPath,
  [
    "node_modules/typescript/bin/tsc",
    "-p",
    ".cache/package-smoke/tsconfig.examples.json",
  ],
  { encoding: "utf8" },
);
if (result.status !== 0) throw Error(result.stdout || result.stderr);
console.log(
  `All ${catalogue.length} default and ${catalogue.length} size examples, ${buttonExamples.length} Button and ${iconButtonExamples.length} IconButton React examples, ${groupExamples.length} ButtonGroup, ${splitExamples.length} SplitButton, ${fabExamples.length} FAB, ${extendedExamples.length} ExtendedFAB, ${checkboxExamples.length} Checkbox, ${switchExamples.length} Switch, ${radiosExamples.length} Radios, ${chipsExamples.length} Chips, ${sliderExamples.length} Slider, ${toggleGroupExamples.length} ToggleGroup, ${textFieldExamples.length} TextField, ${selectExamples.length} Select, ${searchExamples.length} Search, ${datePickerExamples.length} DatePicker, ${timePickerExamples.length} TimePicker, ${railExamples.length} NavigationRail, ${barExamples.length} NavigationBar, ${drawerExamples.length} NavigationDrawer, ${tabsExamples.length} Tabs, ${menuExamples.length} Menu, ${topBarExamples.length} TopAppBar, ${toolbarExamples.length} Toolbar, ${cardExamples.length} Card, ${listExamples.length} List, ${badgeExamples.length} Badge, ${progressExamples.length} Progress, ${loadingIndicatorExamples.length} LoadingIndicator, ${sideSheetExamples.length} SideSheet, ${bottomSheetExamples.length} BottomSheet, ${dialogExamples.length} Dialog, ${dividerExamples.length} Divider, ${carouselExamples.length} Carousel, ${fabMenuExamples.length} FABMenu, plus ${Object.keys(shadcnExamples).length} compatibility examples, Progress presentations and the FileInput size policy typecheck against the installed package. Matching Button Web Component HTML recipes were generated; browser checks validate the adapter.`,
);

import {lazy,Suspense,useRef} from "react";
import {NavigationBar,type NavigationBarHandle} from "../kit/navigation-bar";
import {Button,Switch} from "../kit/controls";
import {TextField} from "../kit/forms";
import {Choice} from "./foundations/frame";
import {applyBarPreset,barPresets,barItems,localizeBar,type BarExample} from "./navigation-bar-playground-model";
const IconPicker=lazy(()=>import("./icon-picker").then(module=>({default:module.IconPicker})));
export default function NavigationBarPlayground({value:input,onChange,fa}:{value:BarExample;onChange:(value:BarExample)=>void;fa:boolean}){
  const value=localizeBar(input,fa),ref=useRef<NavigationBarHandle|null>(null),scroll=useRef<HTMLDivElement>(null),t=(en:string,per:string)=>fa?per:en;
  const update=(patch:Partial<BarExample>)=>onChange({...input,...patch,preset:"custom"});
  return <section id="examples">
    <div className="live-stage"><div className="showcase-canvas"><div className="demo-primary">
      <div ref={scroll} style={{width:"100%",maxWidth:720,height:value.hideOnScroll?280:120,overflow:value.hideOnScroll?"auto":"visible",position:"relative",display:value.hideOnScroll?"block":"flex",justifyContent:"center",alignItems:"center"}}>
        
        <NavigationBar ref={node=>{ref.current=node as NavigationBarHandle|null;}} items={barItems(value)} value={value.value||null} onValueChange={selected=>onChange({...input,value:selected})} size={value.size} ariaLabel={value.ariaLabel} itemLayout={value.itemLayout} hideOnScroll={value.hideOnScroll&&scroll.current?{target:scroll.current}:false} style={{position:value.hideOnScroll?"sticky":"relative",top:value.hideOnScroll?192:undefined,marginInline:"auto"}}/>
        {value.hideOnScroll&&<div style={{height:500,padding:16}}>{t("Scroll this area down and up to hide and show navigation.","این ناحیه را برای پنهان و آشکار شدن پیمایش حرکت دهید.")}</div>}
      </div>
    </div></div></div>
    <div className="button-configuration">
      <section id="example-presets"><h2>{t("Example Presets","نمونه‌های آماده")}</h2><Choice label={t("Example Presets","نمونه‌های آماده")} value={value.preset} onValueChange={preset=>onChange(applyBarPreset(preset))} options={barPresets.map(preset=>({value:preset,label:preset}))}/></section>
      <section id="bar-appearance"><h2>{t("Appearance","ظاهر")}</h2><Choice label={t("Size","اندازه")} value={value.size} onValueChange={size=>update({size:size as BarExample["size"]})} options={["sm","md","lg"].map(size=>({value:size,label:size}))}/><Choice label={t("Item layout","چیدمان گزینه")} value={value.itemLayout} onValueChange={itemLayout=>update({itemLayout:itemLayout as BarExample["itemLayout"]})} options={["auto","vertical","horizontal"].map(layout=>({value:layout,label:layout}))}/></section>
      <section id="bar-content"><h2>{t("Content","محتوا")}</h2><TextField label={t("Accessible label","نام دسترس‌پذیر")} value={value.ariaLabel} onChange={event=>update({ariaLabel:event.currentTarget.value})}/>
        <Choice label={t("Selected","انتخاب‌شده")} value={value.value} onValueChange={selected=>update({value:selected})} options={[{value:"",label:t("None","هیچ‌کدام")},...value.items.map(item=>({value:item.id,label:item.label,disabled:item.disabled}))]}/>
        {value.items.map((item,index)=>{const patch=(next:Partial<typeof item>)=>update({items:input.items.map((item,at)=>at===index?{...item,...next}:item)});return <fieldset key={item.id} className="foundation-control-group"><legend>{item.label||item.id}</legend><div className="button-configuration-fields">
          <TextField label={t("Label","عنوان")} value={item.label} onChange={event=>patch({label:event.currentTarget.value})}/><TextField label={t("Link","پیوند")} value={item.href} onChange={event=>patch({href:event.currentTarget.value})}/><TextField label={t("Badge","نشان")} value={item.badge} onChange={event=>patch({badge:event.currentTarget.value})}/><TextField label={t("Badge label","عنوان نشان")} value={item.badgeLabel} onChange={event=>patch({badgeLabel:event.currentTarget.value})}/>
          <div>{t("Icon","آیکون")}<Suspense fallback={null}><IconPicker value={item.icon} onChange={icon=>patch({icon})} fa={fa}/></Suspense></div><div>{t("Selected icon","آیکون انتخاب‌شده")}<Suspense fallback={null}><IconPicker value={item.selectedIcon} onChange={selectedIcon=>patch({selectedIcon})} fa={fa}/></Suspense></div>
          <Switch label={t("Dot badge","نشان نقطه‌ای")} checked={item.dot} onCheckedChange={dot=>patch({dot})}/><Switch label={t("Disabled","غیرفعال")} checked={item.disabled} onCheckedChange={disabled=>patch({disabled})}/></div>
          <Button variant="ghost" onClick={()=>update({items:input.items.filter((_,at)=>at!==index)})}>{t("Remove destination","حذف مقصد")}</Button></fieldset>;})}
        <Button variant="ghost" disabled={value.items.length>=7} onClick={()=>{const id=`destination-${Date.now()}`;update({items:[...input.items,{id,label:t("Destination","مقصد"),icon:"home",selectedIcon:"",href:"",badge:"",badgeLabel:"",dot:false,disabled:false}]});}}>{t("Add destination","افزودن مقصد")}</Button>
      </section>
      <section id="bar-behavior"><h2>{t("Behavior","رفتار")}</h2><Switch label={t("Hide on scroll","پنهان شدن با پیمایش")} checked={value.hideOnScroll} onCheckedChange={hideOnScroll=>update({hideOnScroll})}/><Button variant="ghost" onClick={()=>ref.current?.hide()}>{t("Hide","پنهان کردن")}</Button><Button variant="ghost" onClick={()=>ref.current?.show()}>{t("Show","نمایش")}</Button></section>
    </div>
  </section>;
}

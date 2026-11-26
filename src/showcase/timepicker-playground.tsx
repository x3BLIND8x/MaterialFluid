import {lazy,Suspense,useEffect,useMemo,useRef,useState} from "react";
import {TimePicker,type TimePickerHandle} from "../kit/timepicker";
import {Button,Switch} from "../kit/controls";
import {TextField} from "../kit/forms";
import {ComponentAppearanceProvider} from "../kit/appearance";
import {materialIcons as coreIcons} from "../kit/icon-map";
import {AnimatedIcon} from "../kit/icons";
import {Choice} from "./foundations/frame";
import {loadIconChoices} from "./icon-picker";
import {applyTimePickerPreset,localizeTimePicker,timePickerPresets,timePickerValue,type TimePickerExample} from "./timepicker-playground-model";
const IconPicker=lazy(()=>import("./icon-picker").then(module=>({default:module.IconPicker})));
export default function TimePickerPlayground({value:input,onChange,fa}:{value:TimePickerExample;onChange:(value:TimePickerExample)=>void;fa:boolean}) {
  const value=useMemo(()=>localizeTimePicker(input,fa),[input,fa]),latest=useRef(input);latest.current=input;
  const [open,setOpen]=useState(false),[status,setStatus]=useState(""),[iconsReady,setIconsReady]=useState(false),picker=useRef<HTMLInputElement>(null);
  const t=(en:string,per:string)=>fa?per:en,update=(patch:Partial<TimePickerExample>)=>onChange({...input,...patch,preset:"custom"});
  useEffect(()=>{if(iconsReady||[value.clockIcon,value.keyboardIcon,value.leadingIcon,value.trailingIcon].every(name=>!name||coreIcons[name]))return;let live=true;void loadIconChoices().then(()=>{if(live)setIconsReady(true);}).catch(()=>{if(live)setStatus(t("Icons could not load.","بارگیری آیکون ناموفق بود."));});return()=>{live=false;};},[value.clockIcon,value.keyboardIcon,value.leadingIcon,value.trailingIcon,iconsReady,fa]);
  const presets:Record<string,[string,string]>={standard:["Standard","استاندارد"],input:["Keyboard","تایپ"],military:["24-hour","۲۴ ساعته"],seconds:["Seconds","ثانیه"],horizontal:["Horizontal","افقی"],limited:["Limited","محدود"],field:["Field","فیلد"],required:["Required","الزامی"],readonly:["Read-only","فقط‌خواندنی"],disabled:["Disabled","غیرفعال"]};
  const text=(en:string,per:string,key:"title"|"label"|"ariaLabel"|"value"|"name"|"cancelText"|"confirmText")=><TextField label={t(en,per)} value={value[key]} onChange={event=>update({[key]:event.currentTarget.value})}/>;
  return <>
    <ComponentAppearanceProvider size={value.size}>
      <form className="demo-stack timepicker-preview" onSubmit={event=>{event.preventDefault();setStatus(String(new FormData(event.currentTarget).get(value.name)??""));}}>
        {value.presentation==="dialog"&&<Button type="button" disabled={value.disabled||value.readOnly} onClick={()=>setOpen(true)}><AnimatedIcon name="schedule"/>{timePickerValue(value)||t("Choose time","انتخاب زمان")}</Button>}
        <TimePicker ref={picker} presentation={value.presentation} type={value.type} format={value.format} orientation={value.orientation} size={value.size} title={value.title} label={value.label} ariaLabel={value.ariaLabel||undefined} name={value.name} value={timePickerValue(value)} showSeconds={value.showSeconds} minuteStep={value.minuteStep} secondStep={value.secondStep} minTime={value.limits?value.min:undefined} maxTime={value.limits?value.max:undefined} disabled={value.disabled} readOnly={value.readOnly} required={value.required} cancelText={value.cancelText} confirmText={value.confirmText} clockIcon={value.clockIcon} keyboardIcon={value.keyboardIcon} leadingIcon={value.leadingIcon} trailingIcon={value.trailingIcon} open={open} onOpenChange={setOpen} onValueChange={next=>{onChange({...latest.current,value:next,preset:"custom"});setStatus(next);}}/>
        <Button type="submit" variant="ghost">{t("Submit","ارسال")}</Button><output aria-live="polite">{status}</output>
      </form>
    </ComponentAppearanceProvider>
    <div className="button-configuration">
      <section id="example-presets"><h2>{t("Example Presets","نمونه‌های آماده")}</h2><Choice label={t("Example Presets","نمونه‌های آماده")} value={value.preset} options={timePickerPresets.map(preset=>({value:preset,label:t(...presets[preset])}))} onValueChange={preset=>{setOpen(false);setStatus("");onChange(applyTimePickerPreset(preset));}}/><Button variant="ghost" size="sm" onClick={()=>{(picker.current as TimePickerHandle|null)?.close();setOpen(false);setStatus("");onChange(applyTimePickerPreset("standard"));}}>{t("Reset","بازنشانی")}</Button></section>
      <section id="timepicker-appearance"><h2>{t("Appearance","ظاهر")}</h2>
        <Choice label={t("Size","اندازه")} value={value.size} options={[{value:"sm",label:t("Small","کوچک")},{value:"md",label:t("Medium","متوسط")},{value:"lg",label:t("Large","بزرگ")}]} onValueChange={size=>update({size:size as TimePickerExample["size"]})}/>
        <Choice label={t("Input mode","حالت ورود")} value={value.type} options={[{value:"dial",label:t("Dial","ساعت")},{value:"input",label:t("Input","تایپ")}]} onValueChange={type=>update({type:type as TimePickerExample["type"]})}/>
        <Choice label={t("Clock format","قالب ساعت")} value={value.format} options={[{value:"12h",label:t("12-hour","۱۲ ساعته")},{value:"24h",label:t("24-hour","۲۴ ساعته")}]} onValueChange={format=>update({format:format as TimePickerExample["format"]})}/>
        <Choice label={t("Orientation","جهت")} value={value.orientation} options={[{value:"vertical",label:t("Vertical","عمودی")},{value:"horizontal",label:t("Horizontal","افقی")}]} onValueChange={orientation=>update({orientation:orientation as TimePickerExample["orientation"]})}/>
        <Choice label={t("Presentation","نمایش")} value={value.presentation} options={[{value:"dialog",label:t("Dialog","پنجره")},{value:"field",label:t("Field","فیلد")}]} onValueChange={presentation=>update({presentation:presentation as TimePickerExample["presentation"]})}/>
      </section>
      <section id="timepicker-content"><h2>{t("Content","محتوا")}</h2><div className="button-configuration-fields">{text("Title","عنوان","title")}{text("Field label","عنوان فیلد","label")}{text("Accessible label","نام دسترس‌پذیر","ariaLabel")}{text("Time (24-hour)","زمان (۲۴ ساعته)","value")}{text("Form name","نام فرم","name")}{text("Cancel text","متن انصراف","cancelText")}{text("Confirm text","متن تأیید","confirmText")}
        {([['clockIcon',t("Clock icon","آیکون ساعت")],['keyboardIcon',t("Keyboard icon","آیکون تایپ")],...(value.presentation==="field"?[["leadingIcon",t("Leading icon","آیکون ابتدایی")],["trailingIcon",t("Time action icon","آیکون انتخاب زمان")]]:[])] as ["clockIcon"|"keyboardIcon"|"leadingIcon"|"trailingIcon",string][]).map(([key,label])=><fieldset className="foundation-control-group" key={key}><legend>{label}</legend><Suspense fallback={null}><IconPicker value={value[key]} onChange={name=>update({[key]:name})} fa={fa}/></Suspense></fieldset>)}
      </div></section>
      <section id="timepicker-behavior"><h2>{t("Behavior","رفتار")}</h2><div className="button-configuration-switches">
        <Switch label={t("Show seconds","نمایش ثانیه")} checked={value.showSeconds} onCheckedChange={showSeconds=>update({showSeconds})}/><Switch label={t("Limit times","محدود کردن زمان")} checked={value.limits} onCheckedChange={limits=>update({limits})}/><Switch label={t("Disabled","غیرفعال")} checked={value.disabled} onCheckedChange={disabled=>update({disabled})}/><Switch label={t("Read-only","فقط‌خواندنی")} checked={value.readOnly} onCheckedChange={readOnly=>update({readOnly})}/><Switch label={t("Required","الزامی")} checked={value.required} onCheckedChange={required=>update({required})}/></div>
        <Choice label={t("Minute step","گام دقیقه")} value={String(value.minuteStep)} options={[1,5,15].map(step=>({value:String(step),label:String(step)}))} onValueChange={step=>update({minuteStep:Number(step)})}/>
        {value.showSeconds&&<Choice label={t("Second step","گام ثانیه")} value={String(value.secondStep)} options={[1,5,10,15].map(step=>({value:String(step),label:String(step)}))} onValueChange={step=>update({secondStep:Number(step)})}/>}
        {value.limits&&<div className="button-configuration-fields"><TextField label={t("Earliest time","اولین زمان")} value={value.min} onChange={event=>update({min:event.currentTarget.value})}/><TextField label={t("Latest time","آخرین زمان")} value={value.max} onChange={event=>update({max:event.currentTarget.value})}/></div>}
      </section>
    </div>
  </>;
}

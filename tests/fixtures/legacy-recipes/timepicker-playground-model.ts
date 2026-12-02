import { formatPickerTime, parsePickerTime, type TimePickerFormat, type TimePickerOrientation, type TimePickerType } from "../../../src/kit/timepicker-state.ts";
export interface TimePickerExample {
  preset:string;size:"sm"|"md"|"lg";type:TimePickerType;format:TimePickerFormat;orientation:TimePickerOrientation;presentation:"field"|"dialog";
  value:string;title:string;label:string;ariaLabel:string;name:string;cancelText:string;confirmText:string;clockIcon:string;keyboardIcon:string;leadingIcon:string;trailingIcon:string;
  showSeconds:boolean;minuteStep:number;secondStep:number;limits:boolean;min:string;max:string;disabled:boolean;readOnly:boolean;required:boolean;
}
export const timePickerDefaults:TimePickerExample={preset:"standard",size:"md",type:"dial",format:"12h",orientation:"vertical",presentation:"dialog",value:"09:30",title:"Select time",label:"Meeting time",ariaLabel:"",name:"meeting",cancelText:"Cancel",confirmText:"OK",clockIcon:"schedule",keyboardIcon:"keyboard",leadingIcon:"",trailingIcon:"chevron-down",showSeconds:false,minuteStep:1,secondStep:1,limits:false,min:"09:00",max:"17:30",disabled:false,readOnly:false,required:false};
export const timePickerPresets=["standard","input","military","seconds","horizontal","limited","field","required","readonly","disabled"] as const;
export function applyTimePickerPreset(preset:string):TimePickerExample {
  const changes:Record<string,Partial<TimePickerExample>>={input:{type:"input"},military:{format:"24h",value:"14:30"},seconds:{showSeconds:true,value:"15:30:45",title:"Start time"},horizontal:{orientation:"horizontal"},limited:{limits:true,minuteStep:15,value:"10:00",title:"Meeting time"},field:{presentation:"field",type:"input",format:"24h"},required:{required:true,value:""},readonly:{readOnly:true,presentation:"field"},disabled:{disabled:true,presentation:"field"}};
  return {...timePickerDefaults,...changes[preset],preset};
}
export function localizeTimePicker(value:TimePickerExample,fa:boolean):TimePickerExample {
  if(!fa)return value;const words:Record<string,string>={"Select time":"انتخاب زمان","Meeting time":"زمان جلسه","Start time":"زمان شروع",Cancel:"انصراف",OK:"تأیید"};
  return {...value,title:words[value.title]??value.title,label:words[value.label]??value.label,cancelText:words[value.cancelText]??value.cancelText,confirmText:words[value.confirmText]??value.confirmText};
}
export const timePickerValue=(value:TimePickerExample)=>{const parsed=parsePickerTime(value.value);return parsed?formatPickerTime(parsed,value.showSeconds):value.value;};
export function timePickerExampleCode(value:TimePickerExample,framework:"react"|"web") {
  const q=JSON.stringify,v=timePickerValue(value),icons=[value.clockIcon,value.keyboardIcon,value.leadingIcon,value.trailingIcon].filter(Boolean),optional=icons.some(name=>!["schedule","keyboard","chevron-down"].includes(name));
  if(framework==="react") {
    const attrs=[`presentation=${q(value.presentation)}`,`size=${q(value.size)}`,`type=${q(value.type)}`,`format=${q(value.format)}`,`orientation=${q(value.orientation)}`,`title={${q(value.title)}}`,`label={${q(value.label)}}`,`name={${q(value.name)}}`,`cancelText={${q(value.cancelText)}}`,`confirmText={${q(value.confirmText)}}`,`clockIcon=${q(value.clockIcon)}`,`keyboardIcon=${q(value.keyboardIcon)}`,`leadingIcon=${q(value.leadingIcon)}`,`trailingIcon=${q(value.trailingIcon)}`,`minuteStep={${value.minuteStep}}`,`secondStep={${value.secondStep}}`,...(value.ariaLabel?[`ariaLabel={${q(value.ariaLabel)}}`]:[]),...(value.showSeconds?["showSeconds"]:[]),...(value.limits?[`minTime={${q(value.min)}}`,`maxTime={${q(value.max)}}`]:[]),...(value.disabled?["disabled"]:[]),...(value.readOnly?["readOnly"]:[]),...(value.required?["required"]:[])].join("\n        ");
    return `import { useState } from "react";
import { Button, TimePicker${optional?", registerMaterialIcons":""} } from "materialfluid";
import "materialfluid/styles.css";${optional?'\nimport { materialIcons } from "materialfluid/icons";\nregisterMaterialIcons(materialIcons);':""}

export default function Example() {
  const [value, setValue] = useState(${q(v)});
  const [open, setOpen] = useState(false);
  return (
    <form onSubmit={event => event.preventDefault()}>
      ${value.presentation==="dialog"?`<Button type="button" disabled={${value.disabled||value.readOnly}} onClick={() => setOpen(true)}>{value || ${q(value.title)}}</Button>`:""}
      <TimePicker
        ${attrs}
        value={value} onValueChange={setValue}
        open={open} onOpenChange={setOpen}
      />
    </form>
  );
}`;
  }
  const escape=(text:string)=>text.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const attrs:Record<string,string>={id:"meeting-time",value:v,presentation:value.presentation,"field-label":value.label,"leading-icon":value.leadingIcon,"trailing-icon":value.trailingIcon,type:value.type,format:value.format,orientation:value.orientation,label:value.title,name:value.name,size:value.size,"cancel-text":value.cancelText,"confirm-text":value.confirmText,"clock-icon":value.clockIcon,"keyboard-icon":value.keyboardIcon,"minute-step":String(value.minuteStep),"second-step":String(value.secondStep),...(value.ariaLabel?{"aria-label":value.ariaLabel}:{}),...(value.limits?{min:value.min,max:value.max}:{})};
  return `<form id="time-example">
  ${value.presentation==="dialog"?`<button type="button" id="choose-time"${value.disabled||value.readOnly?" disabled":""}>${escape(value.title)}</button>`:""}
  <mf-timepicker ${Object.entries(attrs).map(([name,text])=>`${name}="${escape(text)}"`).join(" ")}${value.showSeconds?" show-seconds":""}${value.disabled?" disabled":""}${value.readOnly?" readonly":""}${value.required?" required":""}></mf-timepicker>
  <output id="selected-time">${escape(v)}</output>
</form>
<script type="module">
  import { defineMaterialFluidTimePicker } from "materialfluid/elements";
  import "materialfluid/styles.css";${optional?'\n  import { registerMaterialIcons } from "materialfluid";\n  import { materialIcons } from "materialfluid/icons";\n  registerMaterialIcons(materialIcons);':""}
  defineMaterialFluidTimePicker();
  const picker = document.querySelector("#meeting-time");
  document.querySelector("#choose-time")?.addEventListener("click", () => picker.show());
  picker.addEventListener("change", event => {
    document.querySelector("#selected-time").textContent = event.detail.value;
  });
  document.querySelector("#time-example").addEventListener("submit", event => event.preventDefault());
</script>`;
}

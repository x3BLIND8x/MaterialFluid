import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { TimePicker, type TimePickerHandle, type TimePickerEvents } from "./timepicker";
import { parseInputFieldAppearance, parseMenuAppearance } from "./input-appearance";
import { parsePickerTime, type TimePickerFormat, type TimePickerOrientation, type TimePickerType } from "./timepicker-state";
import { MaterialFluidProvider } from "./provider";
const ElementBase=(typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;
/** Optional light-DOM adapter; the native value input is the sole form owner. */
export class MaterialFluidTimePickerElement extends ElementBase {
  static observedAttributes=["field-appearance","menu-appearance","value","presentation","field-label","leading-icon","trailing-icon","type","format","orientation","label","aria-label","min","max","step","minute-step","second-step","show-seconds","name","form","required","disabled","readonly","open","cancel-text","confirm-text","clock-icon","keyboard-icon","size","theme","locale","motion","accent-seed","color-preset","dir"];
  private root?:Root; private mount?:HTMLDivElement; private handle:TimePickerHandle|null=null;
  private live=""; private dirty=false; private queued=false; private reflecting=false; private quiet=false; private dead=false; private inheritedDisabled=false;
  private completion:Promise<void>=Promise.resolve(); private fieldsets?:MutationObserver; private owner:HTMLFormElement|null=null;
  private subscriptions=new Map<keyof TimePickerEvents,Set<TimePickerEvents[keyof TimePickerEvents]>>();
  private flag(name:string){return this.hasAttribute(name)&&this.getAttribute(name)!=="false";}
  get updateComplete(){return this.completion;}
  private capture(){if(this.handle){const value=this.handle.getValue();if(value!==this.live){this.live=value;this.dirty=true;}}}
  private attach=(node:HTMLInputElement|null)=>{this.handle=node as TimePickerHandle|null;if(this.handle)for(const [name,callbacks]of this.subscriptions)for(const callback of callbacks)this.handle.on(name,callback);};
  private reflect(open:boolean){this.reflecting=true;try{this.toggleAttribute("open",open);}finally{this.reflecting=false;}}
  private emit(name:string,detail:unknown=null){this.dispatchEvent(new CustomEvent(name,{detail,bubbles:true,composed:true}));}
  private changed:TimePickerEvents["change"]=event=>{this.live=event.value;this.dirty=true;this.schedule();this.emit("change",event);};
  private draft:TimePickerEvents["input"]=event=>this.emit("input",event);
  private confirmed:TimePickerEvents["confirm"]=event=>this.emit("confirm",event);
  private opened=()=>{this.reflect(true);if(!this.quiet)this.emit("open");};
  private closed=()=>{this.reflect(false);if(!this.quiet)this.emit("close");};
  private refreshDisabled=()=>{
    let disabled=false;for(let parent=this.parentElement;parent;parent=parent.parentElement){if(parent.localName!=="fieldset"||!parent.hasAttribute("disabled"))continue;const legend=Array.from(parent.children).find(child=>child.localName==="legend");if(!legend?.contains(this))disabled=true;}
    if(disabled===this.inheritedDisabled)return;this.inheritedDisabled=disabled;if(disabled||this.disabled)this.handle?.disable();else this.handle?.enable();this.schedule();
  };
  private activateLabel=(event:MouseEvent)=>{const label=event.target instanceof Element?event.target.closest("label"):null;if(this.id&&label?.htmlFor===this.id&&!event.defaultPrevented){event.preventDefault();this.show();}};
  connectedCallback(){
    this.dead=false;this.setAttribute("data-mf-timepicker","");if(!this.dirty)this.live=this.defaultValue;
    if(!this.mount){this.mount=document.createElement("div");for(const name of ["input","change"])this.mount.addEventListener(name,event=>event.stopPropagation());}
    if(this.mount.parentElement!==this)this.append(this.mount);this.root??=createRoot(this.mount);
    this.fieldsets?.disconnect();this.fieldsets=new MutationObserver(this.refreshDisabled);
    for(let parent=this.parentElement;parent;parent=parent.parentElement)if(parent.localName==="fieldset")this.fieldsets.observe(parent,{attributes:true,attributeFilter:["disabled"],childList:true});
    this.ownerDocument.addEventListener("click",this.activateLabel);this.refreshDisabled();this.schedule();
  }
  disconnectedCallback(){this.capture();this.fieldsets?.disconnect();this.owner?.removeEventListener("reset",this.reset);this.ownerDocument.removeEventListener("click",this.activateLabel);queueMicrotask(()=>{if(!this.isConnected){this.root?.unmount();this.root=undefined;this.handle=null;this.owner=null;}});}
  attributeChangedCallback(name:string){if(this.reflecting)return;this.capture();if(name==="value"&&!this.dirty)this.live=this.defaultValue;if(name==="open")this.applyOpen();if(name==="disabled"){if(this.disabled||this.inheritedDisabled)this.handle?.disable();else this.handle?.enable();}this.schedule();}
  private applyOpen(){if(!this.handle)return;this.quiet=true;try{if(this.open)this.handle.open();else this.handle.close();this.reflect(this.handle.isOpen());}finally{this.quiet=false;}}
  private reset=(event:Event)=>queueMicrotask(()=>{if(!event.defaultPrevented){this.dirty=false;this.live=this.defaultValue;this.schedule();}});
  private syncValue(){if(!this.handle)return;this.handle.setValue(this.live&&parsePickerTime(this.live)?this.live:"");this.live=this.handle.getValue();}
  private schedule(){
    if(!this.root||!this.isConnected||this.queued||this.dead)return;this.queued=true;
    this.completion=new Promise(resolve=>queueMicrotask(()=>{
      this.queued=false;if(this.root&&this.isConnected&&!this.dead){
        const outer=this.parentElement?.closest<HTMLElement>(".mf-root"),locale=this.getAttribute("locale")??outer?.dataset.locale??"en",theme=this.getAttribute("theme")??outer?.dataset.theme??"light";
        flushSync(()=>this.root!.render(<MaterialFluidProvider locale={locale.startsWith("fa")?"fa":"en"} theme={theme==="dark"?"dark":theme==="system"?"system":"light"}  accentSeed={this.getAttribute("accent-seed")??undefined} colorPreset={(this.getAttribute("color-preset")??outer?.dataset.colorPreset)==="standard"?"standard":"neutral"}>
          <TimePicker ref={this.attach} presentation={this.getAttribute("presentation")==="field"?"field":"dialog"} label={this.getAttribute("field-label")??undefined} leadingIcon={this.getAttribute("leading-icon")??undefined} trailingIcon={this.getAttribute("trailing-icon")??undefined} value={this.live} defaultValue={this.defaultValue} title={this.getAttribute("label")??undefined} ariaLabel={this.getAttribute("aria-label")??undefined}
            type={this.pickerType} format={this.format} orientation={this.orientation} showSeconds={this.flag("show-seconds")||this.step>0&&this.step<60}
            minuteStep={this.hasAttribute("minute-step")?Number(this.getAttribute("minute-step")):this.step>=60?Math.max(1,Math.round(this.step/60)):1} secondStep={this.hasAttribute("second-step")?Number(this.getAttribute("second-step")):this.step>0&&this.step<60?Math.max(1,Math.round(this.step)):1}
            minTime={this.getAttribute("min")??undefined} maxTime={this.getAttribute("max")??undefined} name={this.name||undefined} form={this.getAttribute("form")??undefined} required={this.required} readOnly={this.readOnly} disabled={this.disabled||this.inheritedDisabled} size={this.size} fieldAppearance={parseInputFieldAppearance(this.getAttribute("field-appearance"))} menuAppearance={parseMenuAppearance(this.getAttribute("menu-appearance"))}
            cancelText={this.getAttribute("cancel-text")??undefined} confirmText={this.getAttribute("confirm-text")??undefined} clockIcon={this.getAttribute("clock-icon")??undefined} keyboardIcon={this.getAttribute("keyboard-icon")??undefined}
            onValueChange={value=>{this.live=value;this.dirty=true;}} on={{input:this.draft,change:this.changed,confirm:this.confirmed,cancel:()=>this.emit("cancel")}} onOpen={this.opened} onClose={this.closed}/>
        </MaterialFluidProvider>));
        this.syncValue();this.applyOpen();const owner=this.form;if(owner!==this.owner){this.owner?.removeEventListener("reset",this.reset);this.owner=owner;owner?.addEventListener("reset",this.reset);}
      }resolve();
    }));
  }
  get value(){this.capture();return this.live;}set value(value:string){this.live=String(value??"");this.dirty=true;this.syncValue();this.schedule();}
  get defaultValue(){return this.getAttribute("value")??"";}set defaultValue(value:string){this.setAttribute("value",value);}
  get open(){return this.flag("open");}set open(value:boolean){this.toggleAttribute("open",!!value);}
  get disabled(){return this.flag("disabled");}set disabled(value:boolean){this.toggleAttribute("disabled",!!value);}
  get required(){return this.flag("required");}set required(value:boolean){this.toggleAttribute("required",!!value);}
  get readOnly(){return this.flag("readonly");}set readOnly(value:boolean){this.toggleAttribute("readonly",!!value);}
  get name(){return this.getAttribute("name")??"";}set name(value:string){this.setAttribute("name",value);}
  get step(){return Number(this.getAttribute("step"));}set step(value:number){this.setAttribute("step",String(value));}
  get type():TimePickerType{return this.pickerType;}set type(value:TimePickerType){this.pickerType=value;}
  get showSeconds(){return this.flag("show-seconds")||this.step>0&&this.step<60;}set showSeconds(value:boolean){this.toggleAttribute("show-seconds",!!value);}
  get min(){return this.getAttribute("min")??"";}set min(value:string){this.setAttribute("min",value);}
  get max(){return this.getAttribute("max")??"";}set max(value:string){this.setAttribute("max",value);}
  get pickerType():TimePickerType{return this.getAttribute("type")==="input"?"input":this.getAttribute("type")==="wheel"?"wheel":"dial";}set pickerType(value:TimePickerType){this.setAttribute("type",value);}
  get format():TimePickerFormat{return this.getAttribute("format")==="24h"?"24h":"12h";}set format(value:TimePickerFormat){this.setAttribute("format",value);}
  get orientation():TimePickerOrientation{return this.getAttribute("orientation")==="horizontal"?"horizontal":"vertical";}set orientation(value:TimePickerOrientation){this.setAttribute("orientation",value);}
  get size():"sm"|"md"|"lg"{const value=this.getAttribute("size");return value==="sm"||value==="lg"?value:"md";}set size(value:"sm"|"md"|"lg"){this.setAttribute("size",value);}
  get input(){return this.handle;}get element(){return this.handle?.element??null;}get dialogElement(){return this.handle?.dialogElement??null;}get modalElement(){return this.dialogElement;}
  get form(){return this.element?.querySelector<HTMLInputElement>("[data-time-picker-value]")?.form??null;}
  get validity(){return this.element?.querySelector<HTMLInputElement>("[data-time-picker-value]")?.validity;}
  get validationMessage(){return this.element?.querySelector<HTMLInputElement>("[data-time-picker-value]")?.validationMessage??"";}
  show(){this.handle?.open();this.reflect(this.handle?.isOpen()??false);return this;}close(){this.handle?.close();this.reflect(false);return this;}toggle(){return this.isOpen()?this.close():this.show();}isOpen(){return this.handle?.isOpen()??false;}
  getValue(){return this.value;}setValue(value:string){if(this.handle){this.handle.setValue(value);this.live=this.handle.getValue();this.dirty=true;this.schedule();}else if(parsePickerTime(value)||value==="")this.value=value;return this;}
  getTimeObject(){return this.handle?.getTimeObject()??parsePickerTime(this.live);}
  enable(){this.disabled=false;return this;}disable(){this.disabled=true;return this;}isDisabled(){return this.disabled||this.inheritedDisabled;}
  setType(value:TimePickerType){this.pickerType=value;return this;}getType(){return this.pickerType;}setFormat(value:TimePickerFormat){this.format=value;return this;}getFormat(){return this.format;}
  setOrientation(value:TimePickerOrientation){this.orientation=value;return this;}getOrientation(){return this.orientation;}setTitle(value:string){this.setAttribute("label",value);return this;}getTitle(){return this.getAttribute("label")??"";}setAriaLabel(value:string){this.setAttribute("aria-label",value);return this;}
  checkValidity(){return this.handle?.checkValidity()??(!this.required||!!this.value);}reportValidity(){return this.handle?.reportValidity()??this.checkValidity();}
  override focus(options?:FocusOptions){if(this.isOpen())this.dialogElement?.querySelector<HTMLElement>("input,button")?.focus(options);else this.show();}
  on<K extends keyof TimePickerEvents>(name:K,callback:TimePickerEvents[K]){const set=this.subscriptions.get(name)??new Set();set.add(callback);this.subscriptions.set(name,set);this.handle?.on(name,callback);return this;}
  off<K extends keyof TimePickerEvents>(name:K,callback:TimePickerEvents[K]){this.subscriptions.get(name)?.delete(callback);this.handle?.off(name,callback);return this;}
  destroy(){this.dead=true;this.fieldsets?.disconnect();this.owner?.removeEventListener("reset",this.reset);this.ownerDocument.removeEventListener("click",this.activateLabel);this.root?.unmount();this.root=undefined;this.handle=null;this.subscriptions.clear();this.remove();}
}
export function defineMaterialFluidTimePicker(tagName="mf-timepicker",registry:CustomElementRegistry=globalThis.customElements){if(!registry)return;if(!registry.get(tagName))registry.define(tagName,tagName==="mf-timepicker"?MaterialFluidTimePickerElement:class extends MaterialFluidTimePickerElement{});}
declare global{interface HTMLElementTagNameMap{"mf-timepicker":MaterialFluidTimePickerElement;}}

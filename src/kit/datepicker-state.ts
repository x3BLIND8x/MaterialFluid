import {calendarBounds} from "./calendar-engine";
import {clonePickerValue,formatPickerDate,normalizePickerValue,parsePickerDate,parsePickerEntry,pickerIso,type DatePickerInput,type DatePickerValue,type DatePickerVariant,type DatePickerSelectionMode,type DatePickerView,type PickerCalendarSystem} from "./datepicker-values";
export interface DatePickerSpecialDate {date:Date|string;highlight?:boolean;disabled?:boolean;tooltip?:string;}
export interface DatePickerDisabledRange {from:Date|string;to:Date|string;}
export interface DatePickerChange {value:DatePickerValue;rangeEndDate:Date|null;formattedValue:string;iso:string;}
export interface DatePickerStateEvents {change:(event:DatePickerChange)=>void;open:(event:{value:DatePickerValue})=>void;close:(event:{value:DatePickerValue})=>void;}
export interface DatePickerStateConfig {
 value?:DatePickerInput|null;selectionMode?:DatePickerSelectionMode;variant?:DatePickerVariant;calendar?:PickerCalendarSystem;locale?:string;dateFormat?:string;initialView?:DatePickerView;
 minDate?:Date|string;maxDate?:Date|string;specialDates?:DatePickerSpecialDate[];disabledRanges?:DatePickerDisabledRange[];allowInput?:boolean;disabled?:boolean;readOnly?:boolean;required?:boolean;closeOnSelect?:boolean;
}
/** Shared selection/commit boundary. Dialog drafts remain separate from submitted values. */
export class DatePickerModel {
 private committed:DatePickerValue=null;
 private formattedCache?:{value:DatePickerValue;key:string;text:string};
 private draftStart:Date|null=null;
 private draftEnd:Date|null=null;
 private draftDates:Date[]=[];
 private opened=false;
 private destroyed=false;
 private listeners:{[K in keyof DatePickerStateEvents]:Set<DatePickerStateEvents[K]>}={change:new Set(),open:new Set(),close:new Set()};
 private observers=new Set<()=>void>();private version=0;
 config:DatePickerStateConfig;view:DatePickerView;inputMode=false;entryErrors:string[]=[];
 constructor(config:DatePickerStateConfig={}){this.config={...config,specialDates:config.specialDates?.map(item=>({...item}))};this.view=config.variant==='fullscreen'?'day':config.initialView??'day';this.setValue(config.value??null);}
 subscribe=(listener:()=>void)=>{this.observers.add(listener);return()=>{this.observers.delete(listener);};};
 getVersion=()=>this.version;
 private changed(){if(!this.destroyed){this.version++;this.observers.forEach(listener=>listener());}}
 private emit<K extends keyof DatePickerStateEvents>(name:K,event:Parameters<DatePickerStateEvents[K]>[0]){for(const listener of [...this.listeners[name]])(listener as (payload:typeof event)=>void)(event);}
 on<K extends keyof DatePickerStateEvents>(name:K,listener:DatePickerStateEvents[K]){if(!this.destroyed)this.listeners[name].add(listener);return this;}
 off<K extends keyof DatePickerStateEvents>(name:K,listener:DatePickerStateEvents[K]){this.listeners[name].delete(listener);return this;}
 get mode(){return this.config.selectionMode??'single';}get format(){return this.config.dateFormat||'YYYY/MM/DD';}
 getValue(){return clonePickerValue(this.committed);}
 getDraft(){return {start:this.draftStart&&new Date(this.draftStart),end:this.draftEnd&&new Date(this.draftEnd),dates:this.draftDates.map(date=>new Date(date))};}
 getFormattedValue(){
  const key=[this.format,this.config.locale,this.config.calendar,this.mode].join('|'),cached=this.formattedCache;
  if(cached?.value===this.committed&&cached.key===key)return cached.text;
  const format=(date:Date)=>formatPickerDate(date,this.format,this.config.locale,this.config.calendar);
  const text=Array.isArray(this.committed)?this.committed.map(format).join(this.mode==='multiple'?', ':' - '):this.committed?format(this.committed):'';
  this.formattedCache={value:this.committed,key,text};return text;
 }
 isAllowed(date:Date){const value=parsePickerDate(date),minimum=parsePickerDate(this.config.minDate),maximum=parsePickerDate(this.config.maxDate),bounds=calendarBounds(this.config.calendar??'gregorian');return !!value&&value>=bounds.min&&value<=bounds.max&&(!minimum||value>=minimum)&&(!maximum||value<=maximum)&&!this.config.specialDates?.some(item=>item.disabled&&parsePickerDate(item.date)?.getTime()===value.getTime())&&!this.config.disabledRanges?.some(range=>{const from=parsePickerDate(range.from),to=parsePickerDate(range.to);return !!from&&!!to&&from<=to&&value>=from&&value<=to;});}
 private resetDraft(){const value=this.getValue();this.draftDates=this.mode==='multiple'?(Array.isArray(value)?value:value?[value]:[]):[];this.draftStart=Array.isArray(value)?value[0]??null:value;this.draftEnd=this.mode==='range'&&Array.isArray(value)?value[1]??value[0]??null:null;this.entryErrors=[];}
 setValue(input:DatePickerInput|null){if(this.destroyed)return this;const value=normalizePickerValue(input,this.mode);if(input!=null&&input!==''&&!(Array.isArray(input)&&input.length===0)&&(!value||!(Array.isArray(value)?value:[value]).every(date=>this.isAllowed(date))))return this;this.committed=value;this.resetDraft();this.changed();return this;}
 clear(){return this.setValue(null);}isOpen(){return this.opened;}
 open(){if(this.destroyed||this.opened||this.config.disabled||this.config.readOnly)return this;this.resetDraft();this.inputMode=false;this.opened=true;this.changed();this.emit('open',{value:this.getValue()});return this;}
 close(){if(this.destroyed||!this.opened)return this;this.opened=false;this.resetDraft();this.changed();this.emit('close',{value:this.getValue()});return this;}
 setReadOnly(value:boolean){this.config.readOnly=value;if(value)this.close();this.changed();return this;}
 setDisabled(value:boolean){this.config.disabled=value;if(value)this.close();this.changed();return this;}
 setRequired(value:boolean){this.config.required=value;this.changed();return this;}
 setMinDate(value?:Date|string){this.config.minDate=value;this.changed();return this;}setMaxDate(value?:Date|string){this.config.maxDate=value;this.changed();return this;}
 checkValidity(){return !this.config.required||this.committed!==null;}
 private draftValue():DatePickerValue{return this.mode==='multiple'?(this.draftDates.length?this.draftDates.map(date=>new Date(date)):null):this.draftStart?this.mode==='range'?[new Date(this.draftStart),new Date(this.draftEnd??this.draftStart)]:new Date(this.draftStart):null;}
 private commit(){this.committed=this.draftValue();this.changed();const value=this.getValue();this.emit('change',{value,rangeEndDate:this.mode==='range'&&Array.isArray(value)?new Date(value[1]):null,formattedValue:this.getFormattedValue(),iso:pickerIso(value,this.mode)});}
 canConfirm(){if(this.entryErrors.some(Boolean))return false;if(this.mode==='multiple')return (!this.config.required||this.draftDates.length>0)&&this.draftDates.every(date=>this.isAllowed(date));if(!this.draftStart)return !this.config.required;return this.isAllowed(this.draftStart)&&(this.mode!=='range'||!this.draftEnd||this.isAllowed(this.draftEnd)&&this.draftEnd>=this.draftStart);}
 select(date:Date,accept=this.config.closeOnSelect??false){
  if(this.destroyed||!this.opened||this.config.disabled||this.config.readOnly||!this.isAllowed(date))return this;
  const value=parsePickerDate(date)!;
  if(this.mode==='multiple'){const index=this.draftDates.findIndex(item=>item.getTime()===value.getTime());if(index>=0)this.draftDates.splice(index,1);else this.draftDates.push(value);this.draftDates.sort((a,b)=>a.getTime()-b.getTime());this.draftStart=this.draftDates[0]??null;this.draftEnd=null;}
  else if(this.mode==='range'){
   if(this.draftEnd&&value.getTime()===this.draftEnd.getTime()){this.draftStart=null;this.draftEnd=null;}
   else if(!this.draftStart||value<this.draftStart){this.draftStart=value;this.draftEnd=new Date(value);}
   else {this.draftEnd=value;}
  }else {this.draftStart=value;this.draftEnd=null;}
  this.entryErrors=[];
  const valid=this.canConfirm();
  if(((this.config.variant??'docked')==='docked'||accept)&&(valid||!this.draftStart&&!this.config.required))this.commit();
  else this.changed();
  if(valid&&accept)this.close();return this;
 }
 /** Update one range wheel without applying calendar toggle semantics. */
 setWheelRange(start:Date,end:Date){
  if(this.destroyed||!this.opened||this.mode!=='range'||this.config.disabled||this.config.readOnly)return this;
  const first=parsePickerDate(start),last=parsePickerDate(end);
  if(!first||!last||last<first||!this.isAllowed(first)||!this.isAllowed(last))return this;
  this.draftStart=first;this.draftEnd=last;this.entryErrors=[];
  if((this.config.variant??'docked')==='docked')this.commit();else this.changed();
  return this;
 }
 applyDates(dates:Date[]){
  if(this.destroyed||!this.opened||this.config.disabled||this.config.readOnly||!dates.length||!dates.every(date=>this.isAllowed(date)))return this;
  const ordered=[...dates].sort((a,b)=>a.getTime()-b.getTime());
  this.draftStart=new Date(ordered[0]);this.draftEnd=this.mode==='range'?new Date(ordered[ordered.length-1]):null;
  this.draftDates=this.mode==='multiple'?ordered.map(date=>new Date(date)):[];this.entryErrors=[];
  if((this.config.variant??'docked')==='docked'||this.config.closeOnSelect)this.commit();else this.changed();
  if(this.config.closeOnSelect)this.close();return this;
 }
 clearEntryErrors(){this.entryErrors=[];this.changed();return this;}
 setEntries(start:string,end?:string){
  if(this.destroyed||this.config.disabled||this.config.readOnly)return this;
  const entries=this.mode==='multiple'?start.split(',').map(text=>text.trim()).filter(Boolean):this.mode==='range'?[start,end??'']:[start];
  const dates=entries.map(text=>parsePickerEntry(text,this.format,this.config.locale,this.config.calendar));
  this.entryErrors=dates.map((date,index)=>!date?'invalid':!this.isAllowed(date)?'unavailable':this.mode==='range'&&index===1&&dates[0]&&date<dates[0]?'order':'');
  if(!this.entryErrors.some(Boolean)){this.draftDates=this.mode==='multiple'?[...new Map(dates.map(date=>[date!.getTime(),date!])).values()].sort((a,b)=>a.getTime()-b.getTime()):[];this.draftStart=this.mode==='multiple'?this.draftDates[0]??null:dates[0]??null;this.draftEnd=this.mode==='range'?dates[1]??null:null;}this.changed();return this;
 }
 commitEntry(text:string){if(this.destroyed||this.config.disabled||this.config.readOnly||this.config.allowInput===false)return false;if(!text.trim()){if(this.committed===null)return true;this.clear();this.emit('change',{value:null,rangeEndDate:null,formattedValue:'',iso:''});return true;}const parts=this.mode==='range'?text.split(' - '):[text];this.setEntries(parts[0],parts[1]);if(parts.length!==(this.mode==='range'?2:1)||!this.canConfirm())return false;if(pickerIso(this.draftValue(),this.mode)!==pickerIso(this.committed,this.mode))this.commit();return true;}
 confirm(){if(!this.destroyed&&this.opened&&!this.config.disabled&&!this.config.readOnly&&this.canConfirm()){this.commit();this.close();}return this;}
 destroy(){this.destroyed=true;this.opened=false;Object.values(this.listeners).forEach(set=>set.clear());this.observers.clear();}
}

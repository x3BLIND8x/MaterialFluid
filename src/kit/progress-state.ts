/** Progress reference semantics adapted from floor/material (MIT). */
export type ProgressVariant='linear'|'circular';
export type ProgressShape='flat'|'wavy';
export type ProgressThickness='thin'|'thick'|number;
export interface ProgressDetail {value:number;max:number;}
export type ProgressListener=(detail:ProgressDetail)=>void;
export interface ProgressConfig {
 variant?:ProgressVariant;shape?:ProgressShape;thickness?:ProgressThickness;size?:number;
 value?:number;max?:number;buffer?:number;indeterminate?:boolean;disabled?:boolean;
 showLabel?:boolean;showStopIndicator?:boolean;labelFormatter?:(value:number,max:number)=>string;
}
export interface ProgressSnapshot {
 variant:ProgressVariant;shape:ProgressShape;thickness:number;size:number|undefined;
 value:number;max:number;buffer:number;indeterminate:boolean;disabled:boolean;
 showLabel:boolean;showStopIndicator:boolean;visible:boolean;
 labelFormatter:((value:number,max:number)=>string)|undefined;
}
export const progressMax=(max=100)=>Number.isFinite(max)&&max>0?max:100;
export function progressValue(value:number|undefined,max:number){return Math.min(max,Math.max(0,Number.isFinite(value)?value!:0));}
export function progressThickness(value:ProgressThickness='thin'){return typeof value==='number'?(Number.isFinite(value)&&value>0?value:4):value==='thick'?8:4;}
export function progressSize(shape:ProgressShape,size?:number){return Math.max(24,Math.min(240,size!==undefined&&Number.isFinite(size)?size:shape==='wavy'?48:40));}
export function resolveProgress(config:ProgressConfig={}):ProgressSnapshot {
 const max=progressMax(config.max),variant=config.variant??'linear',shape=config.shape??'flat';
 return {variant,shape,max,value:progressValue(config.value,max),buffer:progressValue(config.buffer,max),thickness:progressThickness(config.thickness),size:variant==='circular'?progressSize(shape,config.size):undefined,indeterminate:config.indeterminate===true,disabled:config.disabled===true,showLabel:config.showLabel===true,showStopIndicator:config.showStopIndicator!==false,visible:true,labelFormatter:config.labelFormatter};
}
/** A renderer owns the animation; only its current revision may complete it. */
export class ProgressModel {
 private snapshot:ProgressSnapshot;private revision=0;private completed=-1;private dead=false;private config:ProgressConfig;
 private listeners:{change:Set<ProgressListener>;complete:Set<ProgressListener>}={change:new Set(),complete:new Set()};
 private subscribers=new Set<()=>void>();
 constructor(config:ProgressConfig={}){this.config={...config};this.snapshot=resolveProgress(config);}
 getSnapshot=()=>this.snapshot;
 subscribe=(listener:()=>void)=>{this.subscribers.add(listener);return()=>{this.subscribers.delete(listener);};};
 private publish(patch:Partial<ProgressSnapshot>){if(this.dead)return;this.snapshot={...this.snapshot,...patch};for(const listener of this.subscribers)listener();}
 on(event:'change'|'complete',listener:ProgressListener){if(!this.dead)this.listeners[event].add(listener);return this;}
 off(event:'change'|'complete',listener:ProgressListener){this.listeners[event].delete(listener);return this;}
 setValue(requested:number,animate=true){if(this.dead)return null;const value=progressValue(requested,this.snapshot.max);if(value===this.snapshot.value)return null;const previous=this.snapshot.value,revision=++this.revision;this.publish({value});for(const listener of this.listeners.change)listener({value,max:this.snapshot.max});if(!animate)this.finish(revision);return {value,previous,revision,animate};}
 finish(revision:number){if(this.dead||revision!==this.revision||revision===this.completed||this.snapshot.value<this.snapshot.max)return;this.completed=revision;for(const listener of this.listeners.complete)listener({value:this.snapshot.value,max:this.snapshot.max});}
 sync(config:ProgressConfig,keys:(keyof ProgressConfig)[]){if(this.dead||!keys.length)return;for(const key of keys)Object.assign(this.config,{[key]:config[key]});const resolved=resolveProgress(this.config),patch:Partial<ProgressSnapshot>={};for(const key of keys){if(key!=='value')Object.assign(patch,{[key]:resolved[key as keyof ProgressSnapshot]});}if(keys.includes('max')){patch.value=progressValue(this.snapshot.value,resolved.max);patch.buffer=progressValue(this.snapshot.buffer,resolved.max);this.revision++;}if(keys.some(key=>key==='variant'||key==='shape'||key==='size'))patch.size=resolved.size;this.publish(patch);}
 setBuffer(value:number){this.publish({buffer:progressValue(value,this.snapshot.max)});return this;}
 setIndeterminate(indeterminate:boolean){this.publish({indeterminate});return this;}
 setShape(shape:ProgressShape){this.config.shape=shape;this.publish({shape,...(this.snapshot.variant==='circular'&&this.config.size===undefined?{size:progressSize(shape)}:{})});return this;}
 setThickness(thickness:ProgressThickness){this.publish({thickness:progressThickness(thickness)});return this;}
 setSize(size:number){if(this.snapshot.variant==='circular'){this.config.size=size;this.publish({size:progressSize(this.snapshot.shape,size)});}return this;}
 setLabelFormatter(labelFormatter:(value:number,max:number)=>string){this.publish({labelFormatter});return this;}
 showLabel(showLabel=true){this.publish({showLabel});return this;}
 setDisabled(disabled:boolean){this.publish({disabled});return this;}
 setVisible(visible:boolean){this.publish({visible});return this;}
 destroy(){this.dead=true;this.revision++;this.subscribers.clear();this.listeners.change.clear();this.listeners.complete.clear();}
}

/** Loading indicator semantics adapted from floor/material (MIT). */

export interface LoadingIndicatorConfig {size?:number;contained?:boolean;value?:number|null;ariaLabel?:string;}
export interface LoadingIndicatorSnapshot {size:number;contained:boolean;value:number|null;ariaLabel:string;running:boolean;}
export const loadingSize=(size?:number)=>Math.max(24,Math.min(240,typeof size==='number'&&Number.isFinite(size)?size:48));
export const loadingValue=(value?:number|null)=>typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.min(1,value)):null;
export function resolveLoading(config:LoadingIndicatorConfig={}):LoadingIndicatorSnapshot{return {size:loadingSize(config.size),contained:config.contained===true,value:loadingValue(config.value),ariaLabel:config.ariaLabel||'Loading',running:true};}
export class LoadingIndicatorModel {
 private snapshot:LoadingIndicatorSnapshot;private dead=false;private subscribers=new Set<()=>void>();
 constructor(config:LoadingIndicatorConfig={}){this.snapshot=resolveLoading(config);}
 getSnapshot=()=>this.snapshot;
 subscribe=(listener:()=>void)=>{if(!this.dead)this.subscribers.add(listener);return()=>{this.subscribers.delete(listener);};};
 private update(patch:Partial<LoadingIndicatorSnapshot>){if(this.dead)return;const keys=Object.keys(patch) as (keyof LoadingIndicatorSnapshot)[];if(keys.every(key=>Object.is(this.snapshot[key],patch[key])))return;this.snapshot={...this.snapshot,...patch};for(const listener of this.subscribers)listener();}
 sync(config:LoadingIndicatorConfig,keys:(keyof LoadingIndicatorConfig)[]){const resolved=resolveLoading(config),patch:Partial<LoadingIndicatorSnapshot>={};for(const key of keys)Object.assign(patch,{[key]:resolved[key]});this.update(patch);}
 setValue(value:number|null){this.update({value:loadingValue(value)});return this;}
 setSize(size:number){this.update({size:loadingSize(size)});return this;}
 setLabel(ariaLabel:string){this.update({ariaLabel});return this;}
 start(){this.update({running:true});return this;}
 stop(){this.update({running:false});return this;}
 destroy(){this.snapshot={...this.snapshot,running:false};this.dead=true;this.subscribers.clear();}
}
export interface LoadingIndicatorFrame {index:number;progress:number;rotation:number;}
const morphDuration = 280;
/** Source cadence/rotation, with owner finite morph motion instead of source spring tails. */
export function loadingLoopFrame(elapsed:number,shapeCount=7,reduced=false):LoadingIndicatorFrame {
 const time=Number.isFinite(elapsed)?Math.max(0,elapsed):0,count=Math.max(1,Math.floor(shapeCount)||1),cycle=Math.floor(time/650),index=cycle%count;
 if(reduced)return {index,progress:0,rotation:0};
 const fraction = Math.min(1, (time - cycle * 650) / morphDuration);
 const progress = fraction * fraction * (3 - 2 * fraction);
 return {index,progress,rotation:(90*(cycle+1)+progress*90+(time%4666)/4666*360)%360};
}
export function loadingValueFrame(value:number):LoadingIndicatorFrame {const progress=loadingValue(value)??0;return {index:0,progress,rotation:-progress*180};}

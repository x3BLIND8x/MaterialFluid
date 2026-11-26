export type ToolbarVariant='docked'|'floating';
export type ToolbarColor='standard'|'vibrant';
export type ToolbarOrientation='horizontal'|'vertical';
export type ToolbarPlacement='none'|'bottom'|'top'|'start'|'end';
export type ToolbarArrangement='start'|'spread'|'center';
export type ToolbarScrollBehavior='none'|'exit'|'collapse';
export type ToolbarFabPosition='start'|'end';
export type ToolbarEvent='show'|'hide'|'collapse'|'expand';
export type ToolbarEvents=Record<ToolbarEvent,()=>void>;
export interface ToolbarStateOptions {
  variant?:ToolbarVariant; color?:ToolbarColor; orientation?:ToolbarOrientation;
  placement?:ToolbarPlacement; arrangement?:ToolbarArrangement; fabPosition?:ToolbarFabPosition;
  scrollBehavior?:ToolbarScrollBehavior; scrollThreshold?:number;
}
export function resolveToolbarColor(value:unknown):ToolbarColor{return value==='vibrant'?'vibrant':'standard';}
export function resolveToolbarLayout(options:ToolbarStateOptions={}) {
  const variant:ToolbarVariant=options.variant==='floating'?'floating':'docked';
  const orientation:ToolbarOrientation=variant==='floating'&&options.orientation==='vertical'?'vertical':'horizontal';
  const requested:ToolbarPlacement=['none','bottom','top','start','end'].includes(options.placement??'')?options.placement!:'none';
  const placement:ToolbarPlacement=requested==='none'?'none':variant==='docked'?'bottom':orientation==='vertical'?(requested==='start'?'start':'end'):(requested==='top'?'top':'bottom');
  const scrollBehavior:ToolbarScrollBehavior=options.scrollBehavior==='exit'||options.scrollBehavior==='collapse'?options.scrollBehavior:'none';
  return Object.freeze({variant,orientation,placement,color:resolveToolbarColor(options.color),arrangement:options.arrangement==='center'?'center' as const:options.arrangement==='spread'?'spread' as const:'start' as const,fabPosition:options.fabPosition==='start'?'start' as const:'end' as const,scrollBehavior,scrollThreshold:Math.max(0,Number(options.scrollThreshold??40)||0),exit:scrollBehavior==='exit',collapse:variant==='docked'&&scrollBehavior==='collapse'});
}
export interface ToolbarSnapshot {readonly visible:boolean;readonly collapsed:boolean;readonly color:ToolbarColor;}
/** State shared by native-ref React and optional Web adapters; no DOM or motion policy. */
export class ToolbarModel {
  private settings:ReturnType<typeof resolveToolbarLayout>;
  private snapshot:ToolbarSnapshot;
  private anchor:number;
  private previous:number;
  private dead=false;
  private observers=new Set<()=>void>();
  private listeners:Record<ToolbarEvent,Set<()=>void>>={show:new Set(),hide:new Set(),collapse:new Set(),expand:new Set()};
  constructor(options:ToolbarStateOptions={},initialScroll=0){this.settings=resolveToolbarLayout(options);this.snapshot=Object.freeze({visible:true,collapsed:false,color:this.settings.color});this.anchor=this.previous=Number.isFinite(initialScroll)?initialScroll:0;}
  getSnapshot=()=>this.snapshot;
  getConfig=()=>this.settings;
  subscribe=(observer:()=>void)=>{if(!this.dead)this.observers.add(observer);return()=>{this.observers.delete(observer);};};
  private commit(patch:Partial<ToolbarSnapshot>){if(this.dead)return false;const next={...this.snapshot,...patch};if(next.visible===this.snapshot.visible&&next.collapsed===this.snapshot.collapsed&&next.color===this.snapshot.color)return false;this.snapshot=Object.freeze(next);for(const observer of [...this.observers])if(!this.dead&&this.observers.has(observer))observer();return true;}
  configure(options:ToolbarStateOptions){if(this.dead)return this;this.settings=resolveToolbarLayout(options);this.commit({color:this.settings.color,...(!this.settings.collapse?{collapsed:false}:{})});return this;}
  setColor(color:string){this.commit({color:resolveToolbarColor(color)});return this;}
  private emit(event:ToolbarEvent){if(!this.dead)for(const callback of [...this.listeners[event]]){if(this.dead)break;if(this.listeners[event].has(callback))callback();}}
  private setVisible(visible:boolean){if(this.snapshot.visible!==visible&&this.commit({visible})&&!this.dead&&this.snapshot.visible===visible)this.emit(visible?'show':'hide');return this;}
  private setCollapsed(collapsed:boolean){if(this.snapshot.collapsed!==collapsed&&this.commit({collapsed})&&!this.dead&&this.snapshot.collapsed===collapsed)this.emit(collapsed?'collapse':'expand');return this;}
  show(){return this.setVisible(true);}
  hide(){return this.setVisible(false);}
  resetScroll(offset:number){if(!this.dead&&Number.isFinite(offset))this.anchor=this.previous=offset;return this;}
  trackScroll(offset:number){
    if(this.dead||!Number.isFinite(offset)||(!this.settings.exit&&!this.settings.collapse))return this;
    if(offset<=0){this.anchor=this.previous=0;if(this.settings.exit)this.show();else this.setCollapsed(false);return this;}
    // Zero threshold still requires actual movement; duplicate scroll events never toggle state.
    if(offset===this.previous)return this;this.previous=offset;
    const open=this.settings.exit?this.snapshot.visible:!this.snapshot.collapsed;
    if(open?offset-this.anchor>=this.settings.scrollThreshold:this.anchor-offset>=this.settings.scrollThreshold){this.anchor=offset;if(this.settings.exit)this.setVisible(!this.snapshot.visible);else this.setCollapsed(!this.snapshot.collapsed);}
    else if(open?offset<this.anchor:offset>this.anchor)this.anchor=offset;
    return this;
  }
  on(event:ToolbarEvent,callback:()=>void){if(!this.dead)this.listeners[event].add(callback);return this;}
  off(event:ToolbarEvent,callback:()=>void){this.listeners[event].delete(callback);return this;}
  destroy(){if(this.dead)return;this.dead=true;this.observers.clear();for(const listeners of Object.values(this.listeners))listeners.clear();}
}

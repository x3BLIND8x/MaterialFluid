/** Source state/timer contracts from floor/material (MIT); renderer-independent. */
import {createSnackbarQueue} from './snackbar-queue';
import type {SnackbarConfig,SnackbarDuration,SnackbarPosition,SnackbarState,SnackbarQueue,SnackbarQueueEntry,SnackbarCloseReason,SnackbarEventType,SnackbarTimer,SnackbarEvent} from './snackbar-types';
export type SnackbarStateConfig=Omit<SnackbarConfig,'on'|'onOpen'|'onClose'|'onAction'|'onFocus'>;
export interface SnackbarSnapshot {message:string;action:string;dismissible:boolean;closeLabel:string;duration:number;position:SnackbarPosition;queueBehavior:'queue'|'replace';layer:'top'|undefined;focusShortcut:string;state:SnackbarState;activation:number;destroyed:boolean;}
export type SnackbarModelEvent=Omit<SnackbarEvent,'snackbar'>;
type Listener=(event:SnackbarModelEvent)=>void;
export function snackbarDuration(duration:SnackbarDuration|undefined,hasAction:boolean){if(duration===undefined||duration===null)return hasAction?0:4000;if(typeof duration==='number')return Number.isFinite(duration)&&duration>0?duration:0;return ({short:4000,long:10000,indefinite:0}as Record<string,number>)[duration]??4000;}
export function snackbarPosition(position?:SnackbarPosition):SnackbarPosition{return position==='start'||position==='end'?position:'center';}
export function snackbarShortcut(shortcut?:string|false){const text=shortcut===false?'':(shortcut??'F8').trim();return /^(off|false|.)$/i.test(text)?'':text;}
/** Independent pointer and focus holds preserve the remaining countdown. */
export class SnackbarCountdown implements SnackbarTimer {
 private duration:number;private timeout:ReturnType<typeof setTimeout>|undefined;private remaining=0;private started=0;private running=false;private dead=false;private holds=new Set<'pointer'|'focus'>();
 constructor(duration:number,private expire:()=>void,private changed?:(duration:number)=>void){this.duration=snackbarDuration(duration,false);}
 private halt(){if(this.timeout===undefined)return;clearTimeout(this.timeout);this.timeout=undefined;this.remaining=Math.max(0,this.remaining-(Date.now()-this.started));}
 private resume(){if(this.dead||!this.running||this.holds.size||this.timeout!==undefined)return;this.started=Date.now();this.timeout=setTimeout(()=>{this.timeout=undefined;this.running=false;this.remaining=0;if(!this.dead)this.expire();},this.remaining);}
 start(){if(this.dead)return;this.halt();this.remaining=this.duration;this.running=this.duration>0;this.resume();}
 stop(){this.halt();this.running=false;this.remaining=0;}
 hold(reason:'pointer'|'focus',held:boolean){if(this.dead)return;if(held){this.holds.add(reason);this.halt();}else{this.holds.delete(reason);this.resume();}}
 setDuration(duration:number){if(this.dead)return;this.duration=snackbarDuration(duration,false);this.changed?.(this.duration);}
 getDuration(){return this.duration;}
 destroy(){this.stop();this.dead=true;this.holds.clear();}
}
const sharedQueue=createSnackbarQueue();
export const clearSnackbars=()=>sharedQueue.clear();
export class SnackbarModel {
 private snapshot:SnackbarSnapshot;private dead=false;private element:HTMLElement|null=null;private entry:SnackbarQueueEntry|null=null;private emission:SnackbarQueueEntry|null=null;private durationInput:SnackbarDuration|undefined;
 private subscribers=new Set<()=>void>();private listeners:Record<SnackbarEventType,Set<Listener>>={open:new Set(),close:new Set(),action:new Set(),dismiss:new Set(),focus:new Set()};
 private hooks:{beforeOpen?:()=>void;beforeClose?:(reason:SnackbarCloseReason)=>void}={};
 readonly timer:SnackbarCountdown;
 constructor(config:SnackbarStateConfig,private queue:SnackbarQueue=sharedQueue){if(!config.message)throw new Error('Snackbar message is required');this.durationInput=config.duration;this.snapshot={message:config.message,action:config.action??'',dismissible:config.dismissible===true,closeLabel:config.closeLabel||'Dismiss',duration:snackbarDuration(config.duration,!!config.action),position:snackbarPosition(config.position),queueBehavior:config.queueBehavior==='replace'?'replace':'queue',layer:config.layer,focusShortcut:snackbarShortcut(config.focusShortcut),state:'hidden',activation:0,destroyed:false};
 this.timer=new SnackbarCountdown(this.snapshot.duration,()=>this.close('timeout'),duration=>{this.durationInput=duration;this.update({duration});});}
 getSnapshot=()=>this.snapshot;
 subscribe=(listener:()=>void)=>{if(!this.dead)this.subscribers.add(listener);return()=>{this.subscribers.delete(listener);};};
 private update(patch:Partial<SnackbarSnapshot>,force=false){if(this.dead&&!force)return;if(Object.keys(patch).every(key=>Object.is(this.snapshot[key as keyof SnackbarSnapshot],patch[key as keyof SnackbarSnapshot])))return;this.snapshot={...this.snapshot,...patch};for(const listener of [...this.subscribers])listener();}
 bindElement(element:HTMLElement|null){this.element=element;}
 setHooks(hooks:typeof this.hooks){this.hooks=hooks;}
 on(type:SnackbarEventType,listener:Listener){if(!this.dead)this.listeners[type]?.add(listener);return this;}
 off(type:SnackbarEventType,listener:Listener){this.listeners[type]?.delete(listener);return this;}
 private emit(type:SnackbarEventType,data:SnackbarModelEvent,entry=this.entry){const previous=this.emission;this.emission=entry;try{for(const listener of [...this.listeners[type]])listener(data);}finally{this.emission=previous;}}
 private activate(entry:SnackbarQueueEntry){if(this.dead||entry!==this.entry)return;this.update({state:'visible',activation:this.snapshot.activation+1});this.hooks.beforeOpen?.();this.emit('open',{originalEvent:null},entry);}
 show(){if(this.dead||this.snapshot.state!=='hidden')return this;const getElement=()=>this.element??undefined,wrappers=new Map<()=>void,Listener>();
 const entry:SnackbarQueueEntry={get element(){return getElement();},_show:()=>this.activate(entry),_hide:()=>this.close('queue',null,entry),on:(_type,listener)=>{const wrapped=wrappers.get(listener)??(()=>{if(this.emission===entry)listener();});wrappers.set(listener,wrapped);this.on('dismiss',wrapped);},off:(_type,listener)=>{const wrapped=wrappers.get(listener);if(wrapped)this.off('dismiss',wrapped);wrappers.delete(listener);}};
 this.entry=entry;this.update({state:'queued'});this.timer.hold('pointer',false);this.timer.hold('focus',false);this.timer.start();this.queue.add(entry,{behavior:this.snapshot.queueBehavior});return this;}
 close(reason:SnackbarCloseReason='api',originalEvent:Event|null=null,expected?:SnackbarQueueEntry){if(this.dead||(expected&&expected!==this.entry))return this;const entry=this.entry;if(this.snapshot.state==='queued'){this.timer.stop();this.update({state:'hidden'});if(entry)this.queue.remove(entry);return this;}if(this.snapshot.state!=='visible')return this;
 this.hooks.beforeClose?.(reason);this.timer.stop();this.update({state:'hidden'});this.emit('close',{reason,originalEvent},entry);this.emit('dismiss',{reason,originalEvent},entry);return this;}
 action(originalEvent:Event|null=null){if(this.dead||this.snapshot.state!=='visible'||!this.snapshot.action)return this;const entry=this.entry;this.emit('action',{originalEvent},entry);return this.close('action',originalEvent,entry??undefined);}
 focus(originalEvent:Event|null=null){if(!this.dead&&this.snapshot.state==='visible'&&this.snapshot.action)this.emit('focus',{originalEvent});return this;}
 setMessage(message:string){this.update({message});return this;}
 setAction(action:string){this.update({action});return this;}
 setPosition(position:SnackbarPosition){this.update({position:snackbarPosition(position)});return this;}
 private duration(duration:SnackbarDuration|undefined){if(this.dead)return;this.timer.setDuration(snackbarDuration(duration,!!this.snapshot.action));this.durationInput=duration;if(this.snapshot.state!=='hidden')this.timer.start();}
 setDuration(duration:SnackbarDuration){this.duration(duration);return this;}
 sync(config:Partial<SnackbarStateConfig>,keys:(keyof SnackbarStateConfig)[]){if(this.dead)return;const patch:Partial<SnackbarSnapshot>={};for(const key of keys){switch(key){case 'duration':break;case 'position':patch.position=snackbarPosition(config.position);break;case 'focusShortcut':patch.focusShortcut=snackbarShortcut(config.focusShortcut);break;case 'queueBehavior':patch.queueBehavior=config.queueBehavior==='replace'?'replace':'queue';break;case 'dismissible':patch.dismissible=config.dismissible===true;break;case 'message':patch.message=config.message??'';break;case 'action':patch.action=config.action??'';break;case 'closeLabel':patch.closeLabel=config.closeLabel||'Dismiss';break;case 'layer':patch.layer=config.layer;}}
 this.update(patch);if(keys.includes('duration'))this.duration(config.duration);else if(keys.includes('action')&&this.durationInput===undefined)this.duration(undefined);}
 destroy(){if(this.dead)return;if(this.entry)this.queue.remove(this.entry);this.timer.destroy();this.dead=true;this.update({state:'hidden',destroyed:true},true);for(const listeners of Object.values(this.listeners))listeners.clear();this.subscribers.clear();this.hooks={};}
}

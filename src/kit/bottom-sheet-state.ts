/** State/gesture policy adapted from Floor IO Material (MIT), owner motion is renderer-owned. */
export type BottomSheetState='hidden'|'partial'|'expanded';
export type BottomSheetVariant='standard'|'modal';
export interface BottomSheetStateEvent {state:BottomSheetState;previous:BottomSheetState;}
export interface BottomSheetEventMap {open:undefined;close:undefined;stateChange:BottomSheetStateEvent;dragStart:undefined;dragEnd:BottomSheetStateEvent;}
export interface BottomSheetSnapshot<T> {readonly state:BottomSheetState;readonly title:string;readonly content:T;readonly dragging:boolean;readonly revision:number;readonly destroyed:boolean;}
export function settleBottomSheet(state:BottomSheetState,distance:number,velocity:number):BottomSheetState {if(state==='hidden')return state;if(Math.abs(distance)<56&&Math.abs(velocity)<125)return state;if(state==='expanded')return distance>0?'partial':'expanded';return distance>0?'hidden':'expanded';}
export class BottomSheetModel<T=string> {
 private dead=false;private dragging=false;private revision=0;private observers=new Set<()=>void>();private listeners=new Map<keyof BottomSheetEventMap,Set<(data:never)=>void>>();private snapshot:BottomSheetSnapshot<T>;
 constructor(private state:BottomSheetState='hidden',private title='',private content:T='' as T){this.snapshot=this.capture();}
 private capture():BottomSheetSnapshot<T>{return Object.freeze({state:this.state,title:this.title,content:this.content,dragging:this.dragging,revision:this.revision,destroyed:this.dead});}
 private publish(){this.revision++;this.snapshot=this.capture();for(const observer of [...this.observers])observer();}
 subscribe=(observer:()=>void)=>{if(!this.dead)this.observers.add(observer);return()=>{this.observers.delete(observer);};};getSnapshot=()=>this.snapshot;
 on<K extends keyof BottomSheetEventMap>(name:K,handler:(data:BottomSheetEventMap[K])=>void){if(!this.dead){let listeners=this.listeners.get(name);if(!listeners)this.listeners.set(name,listeners=new Set());listeners.add(handler as (data:never)=>void);}return this;}
 off<K extends keyof BottomSheetEventMap>(name:K,handler:(data:BottomSheetEventMap[K])=>void){this.listeners.get(name)?.delete(handler as (data:never)=>void);return this;}
 private emit<K extends keyof BottomSheetEventMap>(name:K,data:BottomSheetEventMap[K]){for(const handler of [...this.listeners.get(name)??[]])handler(data as never);}
 getState(){return this.state;}isOpen(){return !this.dead&&this.state!=='hidden';}
 setState(next:BottomSheetState){if(this.dead||next===this.state)return this;const previous=this.state;this.state=next;this.publish();this.emit('stateChange',{state:next,previous});if(this.dead||this.state!==next)return this;if(previous==='hidden'&&next!=='hidden')this.emit('open',undefined);else if(previous!=='hidden'&&next==='hidden')this.emit('close',undefined);return this;}
 open(){return this.setState('partial');}close(){return this.setState('hidden');}expand(){return this.setState('expanded');}collapse(){return this.setState('partial');}
 activateHandle(){return this.state==='expanded'?this.close():this.state==='partial'?this.expand():this.open();}
 setTitle(title:string){if(!this.dead){this.title=title;this.publish();}return this;}setContent(content:T){if(!this.dead){this.content=content;this.publish();}return this;}
 beginDrag(){if(this.dead||this.dragging||!this.isOpen())return this;this.dragging=true;this.publish();this.emit('dragStart',undefined);return this;}
 endDrag(distance:number,velocity:number,cancel=false){if(this.dead||!this.dragging)return this;this.dragging=false;const previous=this.state,next=cancel?previous:settleBottomSheet(previous,distance,velocity);if(next===previous)this.publish();else this.setState(next);if(!this.dead)this.emit('dragEnd',{state:this.state,previous});return this;}
 destroy(){if(this.dead)return;this.dead=true;this.dragging=false;this.state='hidden';this.publish();this.observers.clear();this.listeners.clear();}
}

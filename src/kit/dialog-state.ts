/** Lifecycle and action contracts adapted from Floor IO Material (MIT).
 * Rendering/focus and authored animation completion remain owned by the renderer. */
export type DialogSize='small'|'medium'|'large'|'fullwidth'|'fullscreen';
export type DialogAnimation='scale'|'slide-up'|'slide-down'|'fade';
export type DialogFooterAlignment='right'|'left'|'center'|'space-between';
export type DialogEventType='beforeopen'|'open'|'afteropen'|'beforeclose'|'close'|'afterclose';
export interface DialogStateEvent<T> {dialog:T;originalEvent?:Event;readonly defaultPrevented:boolean;preventDefault():void;}
export interface DialogAction<T> {text:string;variant?:string;size?:string;closeDialog?:boolean;autofocus?:boolean;attributes?:Record<string,unknown>;onClick?:(event:MouseEvent,dialog:T)=>void|boolean;}
export interface DialogData<C,T> {title:C;subtitle:C;content:C;size:DialogSize;footerAlignment:DialogFooterAlignment;buttons:readonly DialogAction<T>[];}
export interface DialogSnapshot<C,T> extends DialogData<C,T> {readonly open:boolean;readonly revision:number;readonly transition:number;}
export interface DialogQuestion {title?:string;message:string;confirmText?:string;cancelText?:string;confirmVariant?:string;cancelVariant?:string;size?:DialogSize;}
export const dialogSize=(value:unknown):DialogSize=>value==='small'||value==='large'||value==='fullwidth'||value==='fullscreen'?value:'medium';
export class DialogModel<C=string,T=unknown> {
 private dead=false;private checking=false;private opened=false;private revision=0;private transition=0;private settled=-1;
 private data:DialogData<C,T>;private observers=new Set<()=>void>();private listeners=new Map<DialogEventType,Set<(event:DialogStateEvent<T>)=>void>>();private snapshot:DialogSnapshot<C,T>;
 private answer?:{resolve:(value:boolean)=>void};
 constructor(data:Partial<DialogData<C,T>>={},private target:()=>T=()=>this as unknown as T){this.data={title:'' as C,subtitle:'' as C,content:'' as C,size:'medium',footerAlignment:'right',...data,buttons:[...(data.buttons??[])]};this.snapshot=this.capture();}
 private capture():DialogSnapshot<C,T>{return Object.freeze({...this.data,buttons:Object.freeze([...this.data.buttons]),open:this.opened,revision:this.revision,transition:this.transition});}
 private publish(){this.revision++;this.snapshot=this.capture();for(const observer of [...this.observers])observer();}
 subscribe=(observer:()=>void)=>{if(!this.dead)this.observers.add(observer);return()=>{this.observers.delete(observer);};};
 getSnapshot=()=>this.snapshot;
 isOpen(){return this.opened;}
 isDestroyed(){return this.dead;}
 on(name:DialogEventType,handler:(event:DialogStateEvent<T>)=>void){if(!this.dead){let entries=this.listeners.get(name);if(!entries)this.listeners.set(name,entries=new Set());entries.add(handler);}return this;}
 off(name:DialogEventType,handler:(event:DialogStateEvent<T>)=>void){this.listeners.get(name)?.delete(handler);return this;}
 private emit(name:DialogEventType,originalEvent?:Event){let prevented=false;const event:DialogStateEvent<T>={dialog:this.target(),originalEvent,get defaultPrevented(){return prevented;},preventDefault(){prevented=true;}};for(const handler of [...this.listeners.get(name)??[]])handler(event);return event;}
 /** Synchronous logical state; the renderer acknowledges only the latest animation. */
 request(open:boolean,originalEvent?:Event){if(this.dead||this.checking||this.opened===open)return false;const serial=this.transition;this.checking=true;let before:DialogStateEvent<T>;try{before=this.emit(open?'beforeopen':'beforeclose',originalEvent);}finally{this.checking=false;}if(before.defaultPrevented||this.dead||serial!==this.transition)return false;this.opened=open;this.transition++;this.publish();this.emit(open?'open':'close',originalEvent);if(!open)this.resolveAnswer(false);return true;}
 open(){this.request(true);return this;}
 close(){this.request(false);return this;}
 toggle(open=!this.opened){this.request(open);return this;}
 /** Browser-forced native close cannot be vetoed; match its authoritative state. */
 nativeClosed(originalEvent?:Event){if(!this.dead&&this.opened){this.opened=false;this.transition++;this.publish();this.emit('close',originalEvent);this.resolveAnswer(false);}return this;}
 completeTransition(serial:number){if(this.dead||serial===0||serial!==this.transition||this.settled===serial)return;this.settled=serial;this.emit(this.opened?'afteropen':'afterclose');}
 patch(data:Partial<DialogData<C,T>>){if(this.dead)return this;this.data={...this.data,...data,...(data.buttons?{buttons:[...data.buttons]}:{})};this.publish();return this;}
 setTitle(title:C){return this.patch({title});}getTitle(){return this.data.title;}
 setSubtitle(subtitle:C){return this.patch({subtitle});}getSubtitle(){return this.data.subtitle;}
 setContent(content:C){return this.patch({content});}getContent(){return this.data.content;}
 setSize(size:DialogSize){return this.patch({size:dialogSize(size)});}
 setFooterAlignment(footerAlignment:DialogFooterAlignment){return this.patch({footerAlignment});}
 getButtons(){return [...this.data.buttons];}
 addButton(button:DialogAction<T>){return this.patch({buttons:[...this.data.buttons,button]});}
 removeButton(indexOrText:number|string){const index=typeof indexOrText==='number'?indexOrText:this.data.buttons.findIndex(button=>button.text===indexOrText);return index<0?this:this.patch({buttons:this.data.buttons.filter((_,at)=>at!==index)});}
 activate(index:number,event:MouseEvent){const button=this.data.buttons[index];if(this.dead||!button)return;const result=button.onClick?.(event,this.target());if(result!==false&&button.closeDialog!==false)this.request(false,event);}
 private resolveAnswer(value:boolean){const pending=this.answer;this.answer=undefined;pending?.resolve(value);}
 /** The question replaces content/actions, as in the source; message stays text. */
 confirm(options:DialogQuestion={message:'Are you sure?'},text:(value:string)=>C=value=>value as C){this.resolveAnswer(false);if(this.dead)return Promise.resolve(false);return new Promise<boolean>(resolve=>{this.answer={resolve};this.patch({title:text(options.title??'Confirm'),subtitle:text(''),content:text(options.message),size:options.size??'small',buttons:[{text:options.cancelText??'No',variant:options.cancelVariant??'text',onClick:()=>this.resolveAnswer(false)},{text:options.confirmText??'Yes',variant:options.confirmVariant??'filled',onClick:()=>this.resolveAnswer(true)}]});if(!this.opened&&!this.request(true))this.resolveAnswer(false);});}
 destroy(){if(this.dead)return;this.dead=true;this.opened=false;this.transition++;this.resolveAnswer(false);this.publish();this.observers.clear();this.listeners.clear();}
}

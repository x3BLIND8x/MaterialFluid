/** Snackbar reference API adapted from floor/material (MIT). */
export type SnackbarPosition='center'|'start'|'end';
export type SnackbarDuration='short'|'long'|'indefinite'|number;
export type SnackbarQueueBehavior='queue'|'replace';
export type SnackbarState='visible'|'queued'|'hidden';
export type SnackbarCloseReason='timeout'|'action'|'close-button'|'escape'|'api'|'queue';
export type SnackbarEventType='open'|'close'|'action'|'dismiss'|'focus';
export interface SnackbarTimer {start():void;stop():void;setDuration(value:number):void;getDuration():number;}
export interface SnackbarEvent {snackbar:SnackbarHandle;reason?:SnackbarCloseReason;originalEvent:Event|null;}
export type SnackbarEvents=Record<SnackbarEventType,(event:SnackbarEvent)=>void>;
export interface SnackbarConfig {
 message:string;action?:string;dismissible?:boolean;closeLabel?:string;duration?:SnackbarDuration;position?:SnackbarPosition;
 queueBehavior?:SnackbarQueueBehavior;layer?:'top';focusShortcut?:string|false;
 on?:Partial<SnackbarEvents>;onOpen?:SnackbarEvents['open'];onClose?:SnackbarEvents['close'];onAction?:SnackbarEvents['action'];onFocus?:SnackbarEvents['focus'];
}
export interface SnackbarHandle extends HTMLDivElement {
 readonly element:HTMLDivElement;readonly state:SnackbarState;readonly actionButton:HTMLButtonElement|undefined;readonly closeButton:HTMLButtonElement|undefined;readonly timer:SnackbarTimer;
 show():SnackbarHandle;hide():SnackbarHandle;isOpen():boolean;getMessage():string;setMessage(message:string):SnackbarHandle;
 getAction():string;setAction(action:string):SnackbarHandle;getDuration():number;setDuration(duration:SnackbarDuration):SnackbarHandle;
 getPosition():SnackbarPosition;setPosition(position:SnackbarPosition):SnackbarHandle;
 on<K extends keyof SnackbarEvents>(event:K,handler:SnackbarEvents[K]):SnackbarHandle;off<K extends keyof SnackbarEvents>(event:K,handler:SnackbarEvents[K]):SnackbarHandle;destroy():void;
}
export interface SnackbarQueueEntry {
 readonly element?:HTMLElement;_show():void;_hide?():void;on(event:'dismiss',handler:()=>void):void;off(event:'dismiss',handler:()=>void):void;
}
export interface SnackbarQueue {add(entry:SnackbarQueueEntry,options?:{behavior?:SnackbarQueueBehavior}):void;remove(entry:SnackbarQueueEntry):void;clear():void;getLength():number;}

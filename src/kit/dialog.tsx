import {forwardRef,type ReactNode,type Ref} from 'react';
import {LegacyDialog,type LegacyDialogProps} from './dialog-legacy';
import {DialogSource} from './dialog-source';
import type {ButtonProps} from './controls';
import type {DialogSize,DialogAnimation,DialogFooterAlignment,DialogEventType,DialogStateEvent,DialogQuestion,DialogAction} from './dialog-state';
export type DialogButton=Omit<DialogAction<DialogHandle>,'variant'|'size'|'attributes'>&{variant?:ButtonProps['variant'];size?:ButtonProps['size'];attributes?:Omit<ButtonProps,'onClick'|'children'>;};
export type DialogEvent=DialogStateEvent<DialogHandle>;
export type DialogConfirmOptions=Omit<DialogQuestion,'confirmVariant'|'cancelVariant'>&{confirmVariant?:ButtonProps['variant'];cancelVariant?:ButtonProps['variant'];};
export interface DialogHandle extends HTMLDivElement {
 readonly element:HTMLDivElement;readonly overlay:HTMLElement|null;
 open():DialogHandle;close():DialogHandle;toggle(open?:boolean):DialogHandle;isOpen():boolean;
 setTitle(title:ReactNode):DialogHandle;getTitle():ReactNode;setSubtitle(subtitle:ReactNode):DialogHandle;getSubtitle():ReactNode;setContent(content:string):DialogHandle;getContent():ReactNode;
 addButton(button:DialogButton):DialogHandle;removeButton(indexOrText:number|string):DialogHandle;getButtons():DialogButton[];
 setSize(size:DialogSize):DialogHandle;setFooterAlignment(alignment:DialogFooterAlignment):DialogHandle;
 getHeaderElement():HTMLElement|null;getContentElement():HTMLElement|null;getFooterElement():HTMLElement|null;
 on(name:DialogEventType,handler:(event:DialogEvent)=>void):DialogHandle;off(name:DialogEventType,handler:(event:DialogEvent)=>void):DialogHandle;
 confirm(options?:DialogConfirmOptions):Promise<boolean>;destroy():void;readonly lifecycle:{destroy():void};
}
export interface DialogProps extends Omit<LegacyDialogProps,'title'|'size'> {
 title?:ReactNode;size?:LegacyDialogProps['size']|DialogSize;headline?:ReactNode;subtitle?:ReactNode;content?:string;buttons?:readonly DialogButton[];
 animation?:DialogAnimation;footerAlignment?:DialogFooterAlignment;closeButton?:boolean;closeOnOverlayClick?:boolean;closeOnEscape?:boolean;modal?:boolean;autofocus?:boolean;trapFocus?:boolean;ariaLabel?:string;layer?:'top';container?:HTMLElement;zIndex?:number;
 on?:Partial<Record<DialogEventType,(event:DialogEvent)=>void>>;
}
/** Plain dialogs share the current renderer; edge compositions retain their dedicated frame. */
export const Dialog=forwardRef<HTMLDivElement|DialogHandle,DialogProps>(function Dialog(props,ref){
 const source=['headline','subtitle','content','buttons','animation','footerAlignment','closeButton','closeOnOverlayClick','closeOnEscape','modal','autofocus','trapFocus','ariaLabel','layer','container','zIndex','on'].some(key=>Object.prototype.hasOwnProperty.call(props,key))||['small','medium','large','fullwidth','fullscreen'].includes(props.size??'');
 const edgeComposition=props.motionFromBottom||props.dragHandle||props.className?.split(/\s+/).includes("mf-drawer");
 return source||!edgeComposition?<DialogSource {...props} role={props.role??(source?undefined:"dialog")} closeButton={props.closeButton??(source?undefined:true)} ref={ref as Ref<DialogHandle>}/>:<LegacyDialog {...props as LegacyDialogProps} title={props.title??props.headline??props.ariaLabel??''} ref={ref}/>;
});

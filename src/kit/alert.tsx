import {forwardRef,useRef,useState,useImperativeHandle,useLayoutEffect,type HTMLAttributes,type ReactNode} from 'react';
import {Button,IconButton,type ButtonProps} from './controls';
import {AnimatedIcon} from './icons';
import type {IconName} from './icon-names';
import {miscColorStyle,statusColors} from './misc-colors';
import {useMaterialFluid} from './provider';
import {useControllable,cx} from './utils';
import './alert.css';

export type AlertTone='info'|'success'|'warning'|'error';
export interface AlertAction {text:string;onClick?:()=>void;variant?:ButtonProps['variant'];disabled?:boolean;closeOnClick?:boolean;}
export interface AlertEvent {component:AlertHandle;readonly defaultPrevented:boolean;preventDefault():void;}
export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>,'title'|'content'> {
 title?:string;content?:ReactNode;tone?:AlertTone;variant?:'tonal'|'outlined';icon?:IconName|null;actions?:readonly AlertAction[];dismissible?:boolean;
 open?:boolean;defaultOpen?:boolean;onOpenChange?:(open:boolean)=>void;on?:Partial<Record<'beforeclose'|'close', (event:AlertEvent)=>void>>;
}
export interface AlertHandle extends HTMLDivElement {
 readonly element:HTMLDivElement;show():AlertHandle;hide():AlertHandle;close():AlertHandle;isOpen():boolean;
 setTitle(title:string):AlertHandle;setContent(content:ReactNode):AlertHandle;setTone(tone:AlertTone):AlertHandle;destroy():void;
}
const icons:Record<AlertTone,IconName>={info:'info',success:'check_circle',warning:'warning',error:'error'};
/** Persistent, nonmodal feedback following Material's banner anatomy. */
export const Alert=forwardRef<HTMLDivElement|AlertHandle,AlertProps>(function Alert({title,content,children,tone='info',variant='tonal',icon,actions=[],dismissible=false,open,defaultOpen=true,onOpenChange,on,className,style,...props},ref){
 const {locale}=useMaterialFluid(),node=useRef<HTMLDivElement>(null),[visible,setVisible]=useControllable(open,defaultOpen,onOpenChange),[patch,setPatch]=useState<{title?:string;content?:ReactNode;tone?:AlertTone}>({}),[dead,setDead]=useState(false);
 const current={visible,title:patch.title??title,content:patch.content??content??children,tone:patch.tone??tone};
 const previous=useRef({title,content,children,tone});useLayoutEffect(()=>{const before=previous.current;previous.current={title,content,children,tone};if(before.title!==title||before.content!==content||before.children!==children||before.tone!==tone)setPatch(old=>{const next={...old};if(before.title!==title)delete next.title;if(before.content!==content||before.children!==children)delete next.content;if(before.tone!==tone)delete next.tone;return next;});},[title,content,children,tone]);
 const latest=useRef(current);latest.current=current;
 const close=()=>{const event:AlertEvent={component:node.current as AlertHandle,defaultPrevented:false,preventDefault(){(this as {defaultPrevented:boolean}).defaultPrevented=true;}};on?.beforeclose?.(event);if(event.defaultPrevented)return;latest.current.visible=false;setVisible(false);on?.close?.(event);};
 useImperativeHandle(ref,()=>{const handle=node.current as AlertHandle;if(!handle)return null!;const chain=(fn:()=>void)=>{fn();return handle;};Object.defineProperty(handle,'element',{value:handle,configurable:true});return Object.assign(handle,{show:()=>chain(()=>setVisible(true)),hide:()=>chain(()=>setVisible(false)),close:()=>chain(close),isOpen:()=>latest.current.visible,setTitle:(title:string)=>chain(()=>setPatch(old=>({...old,title}))),setContent:(content:ReactNode)=>chain(()=>setPatch(old=>({...old,content}))),setTone:(tone:AlertTone)=>chain(()=>setPatch(old=>({...old,tone}))),destroy:()=>setDead(true)});});
 if(dead)return null;
 return <div {...props} ref={node} hidden={!visible||props.hidden} role={props.role??(current.tone==='error'||current.tone==='warning'?'alert':'status')} aria-atomic="true" data-alert-tone={current.tone} data-alert-variant={variant} className={cx('mf-alert','mf-alert-source',className)} style={{...miscColorStyle(statusColors[current.tone]),...style}}>
 {icon!==null&&<span className="mf-alert-symbol" aria-hidden="true"><AnimatedIcon name={icon??icons[current.tone]}/></span>}
 <div className="mf-alert-message">{current.title&&<strong>{current.title}</strong>}{current.content&&<div className="mf-alert-description">{current.content}</div>}</div>
 {!!actions.length&&<div className="mf-alert-actions">{actions.map((action,index)=><Button key={index} variant={action.variant??'text'} size="md" disabled={action.disabled} onClick={()=>{action.onClick?.();if(action.closeOnClick)close();}}>{action.text}</Button>)}</div>}
 {dismissible&&<IconButton className="mf-alert-dismiss" variant="ghost" size="md" label={locale==='fa'?'بستن اعلان':'Dismiss alert'} onClick={close}><AnimatedIcon name="close"/></IconButton>}
 </div>;
});

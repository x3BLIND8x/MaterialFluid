import {createPortal} from 'react-dom';
import './snackbar.css';
import {forwardRef,useImperativeHandle,useLayoutEffect,useRef,useState,useSyncExternalStore,type HTMLAttributes,type Ref} from 'react';
import {Toast,type ToastProps} from './feedback';
import {Button,IconButton} from './controls';
import {AnimatedIcon} from './icons';
import {useMaterialFluid} from './provider';
import {SnackbarModel,type SnackbarStateConfig} from './snackbar-state';
import {attachSnackbarFocus} from './snackbar-focus';
import {attachSnackbarLayer} from './snackbar-layer';
import {inheritedProviderTokens} from './provider-inheritance';
import {boundedMotionCurve} from './bounded-motion';
import type {SnackbarConfig,SnackbarHandle,SnackbarEvents,SnackbarEventType} from './snackbar-types';
export {clearSnackbars} from './snackbar-state';
export type * from './snackbar-types';

export interface SourceSnackbarProps extends SnackbarConfig,Omit<HTMLAttributes<HTMLDivElement>,keyof SnackbarConfig|'children'|'onChange'> {
 color?:'default'|'surface';open?:boolean;defaultOpen?:boolean;onOpenChange?:(open:boolean)=>void;
}
export type SnackbarProps=SourceSnackbarProps|ToastProps;
/** Message-based source API; title-based notification usage remains compatible. */
export const Snackbar=forwardRef<SnackbarHandle|HTMLDivElement|HTMLLIElement,SnackbarProps>(function Snackbar(props,ref){
 return 'message' in props?<SourceSnackbar {...props} ref={ref as Ref<SnackbarHandle>}/>:<Toast {...props} ref={ref as Ref<HTMLLIElement>}/>;
});

const keys=['message','action','dismissible','closeLabel','duration','position','queueBehavior','layer','focusShortcut'] as const;
const SourceSnackbar=forwardRef<SnackbarHandle,SourceSnackbarProps>(function SourceSnackbar(props,ref){
 const {message,action,dismissible,closeLabel,duration,position,queueBehavior,layer,focusShortcut,color='default',on:_on,onOpen:_onOpen,onClose:_onClose,onAction:_onAction,onFocus:_onFocus,open,defaultOpen=false,onOpenChange:_onOpenChange,className,style,...dom}=props;
 const {locale,dir,motion,reducedMotion}=useMaterialFluid();
 const resolvedCloseLabel=closeLabel??(locale==='fa'?'بستن':'Dismiss');
 const [model]=useState(()=>new SnackbarModel({message,action,dismissible,closeLabel:resolvedCloseLabel,duration,position,queueBehavior,layer,focusShortcut}));
 const snapshot=useSyncExternalStore(model.subscribe,model.getSnapshot,model.getSnapshot);
 const [host]=useState(()=>{if(typeof document==='undefined')return null;const scope=document.createElement('span');scope.className='mf-root mf-snackbar-scope';scope.style.display='contents';return scope;});
 const home=useRef<HTMLSpanElement>(null),carrier=useRef<HTMLSpanElement|null>(host),node=useRef<HTMLDivElement>(null),actionNode=useRef<HTMLButtonElement>(null),closeNode=useRef<HTMLButtonElement>(null);
 const latest=useRef(props);latest.current=props;
 const config:SnackbarStateConfig={message,action,dismissible,closeLabel:resolvedCloseLabel,duration,position,queueBehavior,layer,focusShortcut},previous=useRef(config);
 const dispose=useRef<(()=>void)|null>(null);
 const animation=useRef<Animation|null>(null),lease=useRef(0),placement=useRef<ReturnType<typeof attachSnackbarLayer>|null>(null);
 useImperativeHandle(ref,()=>{
  if(!node.current)return null!;
  const handle=node.current! as SnackbarHandle;
  Object.defineProperties(handle,{element:{value:handle,configurable:true},state:{get:()=>model.getSnapshot().state,configurable:true},actionButton:{get:()=>actionNode.current??undefined,configurable:true},closeButton:{get:()=>closeNode.current??undefined,configurable:true},timer:{value:model.timer,configurable:true}});
  Object.assign(handle,{show:()=>{model.show();return handle;},hide:()=>{model.close();return handle;},isOpen:()=>model.getSnapshot().state==='visible',getMessage:()=>model.getSnapshot().message,setMessage:(value:string)=>{model.setMessage(value);return handle;},getAction:()=>model.getSnapshot().action,setAction:(value:string)=>{model.setAction(value);return handle;},getDuration:()=>model.getSnapshot().duration,setDuration:(value:Parameters<SnackbarModel['setDuration']>[0])=>{model.setDuration(value);return handle;},getPosition:()=>model.getSnapshot().position,setPosition:(value:Parameters<SnackbarModel['setPosition']>[0])=>{model.setPosition(value);return handle;},on:(type:SnackbarEventType,handler:SnackbarEvents[SnackbarEventType])=>{if(!listeners.current[type].has(handler))listeners.current[type].set(handler,event=>handler({...event,snackbar:handle}));model.on(type,listeners.current[type].get(handler)!);return handle;},off:(type:SnackbarEventType,handler:SnackbarEvents[SnackbarEventType])=>{const listener=listeners.current[type].get(handler);if(listener)model.off(type,listener);listeners.current[type].delete(handler);return handle;},destroy:()=>{model.destroy();dispose.current?.();}});
  return handle;
 },[model]);
 const listeners=useRef(Object.fromEntries(['open','close','action','dismiss','focus'].map(type=>[type,new Map()])) as Record<SnackbarEventType,Map<SnackbarEvents[SnackbarEventType],Parameters<SnackbarModel['on']>[1]>>);
 useLayoutEffect(()=>{
  if(!node.current||!carrier.current||!home.current||model.getSnapshot().destroyed)return;
  const changed=keys.filter(key=>!Object.is(previous.current[key],config[key]));previous.current=config;if(changed.length)model.sync(config,changed);
 });
 useLayoutEffect(()=>{
  if(!node.current||!carrier.current||!home.current||model.getSnapshot().destroyed)return;
  const root=node.current,scope=carrier.current,anchor=home.current,document=root.ownerDocument,source=anchor.closest<HTMLElement>('.mf-root');
  lease.current++;model.bindElement(root);
  const syncTokens=()=>{if(!source)return;for(const name of Array.from(scope.style))if(name.startsWith('--mf-'))scope.style.removeProperty(name);for(const [name,value]of Object.entries(inheritedProviderTokens(source)))scope.style.setProperty(name,String(value));for(const attr of Array.from(source.attributes))if(attr.name.startsWith('data-')||attr.name==='dir'||attr.name==='lang')scope.setAttribute(attr.name,attr.value);};
  syncTokens();const observer=new MutationObserver(syncTokens);if(source)observer.observe(source,{attributes:true});document.body.append(scope);
  const focus=attachSnackbarFocus(model,root,()=>actionNode.current??undefined);
  placement.current=attachSnackbarLayer(root,scope,model.getSnapshot);
  model.setHooks({beforeOpen:()=>{focus.remember();root.hidden=false;root.inert=false;root.dataset.state='visible';placement.current?.refresh();model.timer.hold('pointer',false);model.timer.hold('focus',false);},beforeClose:()=>{focus.restore();root.inert=true;root.dataset.state='hidden';}});
  const cleanups=(['open','close','action','dismiss','focus'] as const).map(type=>{
   const handler:Parameters<SnackbarModel['on']>[1]=event=>{const current=latest.current,payload={...event,snackbar:root as SnackbarHandle};current.on?.[type]?.(payload);const named={open:current.onOpen,close:current.onClose,action:current.onAction,focus:current.onFocus,dismiss:undefined}[type];named?.(payload);if(type==='open')current.onOpenChange?.(true);if(type==='close')current.onOpenChange?.(false);};model.on(type,handler);return()=>model.off(type,handler);
  });
  let cleaned=false;const cleanup=()=>{if(cleaned)return;cleaned=true;cleanups.forEach(clean=>clean());focus.destroy();placement.current?.destroy();placement.current=null;observer.disconnect();animation.current?.cancel();anchor.append(scope);const id=++lease.current;queueMicrotask(()=>{if(lease.current===id)model.destroy();});};dispose.current=cleanup;return cleanup;
 },[model]);
 useLayoutEffect(()=>{if(open??defaultOpen)model.show();else model.close();},[model,open,defaultOpen]);
 useLayoutEffect(()=>{
  if(snapshot.destroyed){animation.current?.cancel();placement.current?.hide();return;}
  const root=node.current;if(!root)return;placement.current?.refresh();animation.current?.cancel();
  const visible=snapshot.state==='visible';if(!visible&&root.hidden)return;
  if(visible){root.hidden=false;root.inert=false;}
  const finish=()=>{if(model.getSnapshot().state!=='visible'){root.hidden=true;root.inert=true;placement.current?.hide();}};
  if(motion!=='expressive'||reducedMotion||!root.animate){finish();return;}
  const curve=boundedMotionCurve('spatial');animation.current=root.animate(visible?[{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'translateY(0)'}]:[{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(24px)'}],{duration:visible?curve.duration:140,easing:visible?curve.easing:'ease-out'});animation.current.onfinish=finish;
 },[snapshot.state,snapshot.activation,snapshot.destroyed,snapshot.layer,model,motion,reducedMotion]);
 useLayoutEffect(()=>{const root=node.current,button=actionNode.current;if(!root)return;const measure=()=>root.classList.toggle('mf-snackbar--action-below',!!button&&button.offsetWidth>128);measure();if(!button||typeof ResizeObserver==='undefined')return;const observer=new ResizeObserver(measure);observer.observe(button);return()=>observer.disconnect();},[snapshot.action]);
 const content=<div {...dom} ref={node} hidden={snapshot.activation===0||snapshot.destroyed} role="status" aria-live="polite" aria-atomic="true" data-state={snapshot.state} data-position={snapshot.position} data-color={color} className={`mf-snackbar${className?` ${className}`:''}`} style={style} onPointerEnter={event=>{model.timer.hold('pointer',true);dom.onPointerEnter?.(event);}} onPointerLeave={event=>{model.timer.hold('pointer',false);dom.onPointerLeave?.(event);}} onFocusCapture={event=>{model.timer.hold('focus',true);dom.onFocusCapture?.(event);}} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))model.timer.hold('focus',false);dom.onBlurCapture?.(event);}}>
  <span className="mf-snackbar-message">{snapshot.message}</span>
  {snapshot.action&&<Button ref={actionNode} size="md" variant="ghost" className="mf-snackbar-action" aria-keyshortcuts={snapshot.focusShortcut||undefined} onClick={event=>model.action(event.nativeEvent)}>{snapshot.action}</Button>}
  {snapshot.dismissible&&<IconButton ref={closeNode} size="md" variant="ghost" label={snapshot.closeLabel||(locale==='fa'?'بستن':'Dismiss')} onClick={event=>model.close('close-button',event.nativeEvent)}><AnimatedIcon name="close"/></IconButton>}
 </div>; return <span ref={home} dir={dir} lang={locale} style={{display:'contents'}}>{host?createPortal(snapshot.destroyed?null:content,host):snapshot.destroyed?null:content}</span>;
});

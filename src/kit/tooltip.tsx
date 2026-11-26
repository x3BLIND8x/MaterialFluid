import {forwardRef,useContext,useLayoutEffect,useRef,type ReactNode,type Ref} from 'react';
import {TooltipController,type TooltipControllerOptions} from './tooltip-controller';
import {TooltipScopeContext} from './tooltip-scope';
import type {TooltipPosition} from './tooltip-position';

export type TooltipHandle=HTMLDivElement&Pick<TooltipController,'element'|'target'|'lifecycle'|'getClass'|'getText'|'setText'|'setTitle'|'setItems'|'setShortcut'|'setAvatar'|'setImage'|'getPosition'|'setPosition'|'setTarget'|'show'|'hide'|'isVisible'|'updatePosition'|'destroy'>;
export interface SourceTooltipProps extends Omit<TooltipControllerOptions,'target'> {
 target?:HTMLElement|null;
 for?:string;
 children?:ReactNode;
 /** Legacy side alias remains available to catalogue consumers. */
 side?:'top'|'bottom'|'left'|'right';
}
export const SourceTooltip=forwardRef<TooltipHandle|HTMLDivElement,SourceTooltipProps>(function SourceTooltip(props,ref){
 const marker=useRef<HTMLSpanElement>(null),controller=useRef<TooltipController|null>(null),latest=useRef(props);latest.current=props;
 const suppressed=useContext(TooltipScopeContext);
 useLayoutEffect(()=>{
  const node=marker.current;if(!node||suppressed)return;
  const tooltip=new TooltipController(node.ownerDocument,latest.current);controller.current=tooltip;
  const handle=tooltip.element as TooltipHandle;
  for(const name of ['getClass','getText','setText','setTitle','setItems','setShortcut','setAvatar','setImage','getPosition','setPosition','setTarget','show','hide','isVisible','updatePosition','destroy'] as const)Object.defineProperty(handle,name,{value:tooltip[name].bind(tooltip),configurable:true});
  Object.defineProperties(handle,{element:{get:()=>tooltip.element},target:{get:()=>tooltip.target},lifecycle:{get:()=>tooltip.lifecycle}});
  if(typeof ref==='function')ref(handle);else if(ref)(ref as {current:TooltipHandle|null}).current=handle;
  let lastResolved:HTMLElement|null|undefined;
  const resolve=()=>{
   const value=latest.current,tree=node.getRootNode() as Document|ShadowRoot;
   const target=value.target!==undefined?value.target:value.for?(tree.getElementById?.(value.for)??node.ownerDocument.getElementById(value.for)):Array.from(node.children).find(child=>!child.hasAttribute('data-mf-tooltip-scope'));
   const element=target instanceof HTMLElement?target:null;if(element!==lastResolved){lastResolved=element;tooltip.setTarget(element);}
  };
  resolve();
  return()=>{tooltip.destroy();controller.current=null;if(typeof ref==='function')ref(null);else if(ref)(ref as {current:TooltipHandle|null}).current=null;};
 },[suppressed,ref]);
 useLayoutEffect(()=>{
  const tooltip=controller.current;if(!tooltip)return;
  tooltip.configure(props).setText(props.text??'').setPosition(props.position??props.side??'bottom');
  const node=marker.current,tree=node?.getRootNode() as Document|ShadowRoot|undefined;
  const target=props.target!==undefined?props.target:props.for?(tree?.getElementById?.(props.for)??node?.ownerDocument.getElementById(props.for)):Array.from(node?.children??[]).find(child=>!child.hasAttribute('data-mf-tooltip-scope'));
  tooltip.setTarget(target instanceof HTMLElement?target:null);
 },[props]);
 useLayoutEffect(()=>{
  const node=marker.current,tooltip=controller.current;if(!node||!tooltip||props.target!==undefined)return;
  const resolve=()=>{const tree=node.getRootNode() as Document|ShadowRoot;const candidate=props.for?(tree.getElementById?.(props.for)??node.ownerDocument.getElementById(props.for)):Array.from(node.children).find(child=>!child.hasAttribute('data-mf-tooltip-scope'));return candidate instanceof HTMLElement?candidate:null;};
  let previous=resolve();
  const observer=new MutationObserver(()=>{const next=resolve();if(next!==previous){previous=next;tooltip.setTarget(next);}});
  observer.observe(props.for?node.getRootNode():node,{subtree:true,childList:true,...(props.for?{attributes:true,attributeFilter:['id']}:{})});
  return()=>observer.disconnect();
 },[props.for,props.target,suppressed,ref]);
 useLayoutEffect(()=>{if(props.visible!==undefined){if(props.visible)controller.current?.show(true);else controller.current?.hide(true);}},[props.visible,suppressed]);
 return <span ref={marker} style={{display:'contents'}} data-mf-tooltip-trigger="">{props.children}</span>;
});
export type {TooltipPosition};
export type TooltipRef=Ref<TooltipHandle>|Ref<HTMLDivElement>;

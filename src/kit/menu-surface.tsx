import {forwardRef,useLayoutEffect,useRef,type HTMLAttributes} from "react";
import {usePresence} from "motion/react";
import {useMaterialFluid} from "./provider";
import {cx,setRef} from "./utils";
import "./menu.css";
/** Position once, then animate the complete surface from its trigger anchor. */
export const MenuSurface=forwardRef<HTMLDivElement,HTMLAttributes<HTMLDivElement>&{skipExitRef?:{current:boolean}}>(function MenuSurface({children,className,style,skipExitRef,...props},ref){
 const outer=useRef<HTMLDivElement>(null),[present,remove]=usePresence();
 const {motion,reducedMotion}=useMaterialFluid();
 const expressive=motion==="expressive"&&!reducedMotion&&!(present===false&&skipExitRef?.current);
 useLayoutEffect(()=>{
  const node=outer.current;if(!node)return;
  if(!expressive||typeof node.animate!=="function"){if(present===false)remove?.();return;}
  const closing=present===false;
  // Radix initially parks the surface offscreen. Do not spend the opening
  // animation there: wait for its positioned wrapper and resolved origin.
  const wrapper=node.closest<HTMLElement>('[data-radix-popper-content-wrapper]');
  let cancelled=false;
  let pop:Animation|undefined;
  let fade:Animation|undefined;
  let observer:MutationObserver|undefined;
  const pending=closing?undefined:node.animate([{opacity:0},{opacity:0}],{duration:1,fill:"both"});
  const start=()=>{
   if(cancelled)return;
   if(!closing&&wrapper&&(!wrapper.style.transform||wrapper.style.transform.includes("-200%")))return;
   observer?.disconnect();
   pop=node.animate(closing?[{transform:"translateY(0)"},{transform:"translateY(-8px)"}]:[{transform:"translateY(-8px)"},{transform:"translateY(0)"}],{duration:220,easing:"cubic-bezier(.2,0,0,1)",fill:"both"});
   fade=node.animate(closing?[{opacity:1},{opacity:0}]:[{opacity:0},{opacity:1}],{duration:180,easing:"cubic-bezier(.2,0,0,1)",fill:"both"});
   pending?.cancel();
   void Promise.allSettled([pop.finished,fade.finished]).then(()=>{if(cancelled)return;if(closing)remove?.();else{pop?.cancel();fade?.cancel();}});
  };
  if(!closing&&wrapper){observer=new MutationObserver(start);observer.observe(wrapper,{attributes:true,attributeFilter:["style"]});}
  start();
  return()=>{cancelled=true;observer?.disconnect();pending?.cancel();pop?.cancel();fade?.cancel();};
 },[present,expressive,remove]);
 return <div {...props} ref={node=>{outer.current=node;setRef(ref,node);}} className={cx(className,"mf-menu-surface mf-menu-motion")} style={{...style,overflow:"hidden"}} inert={present===false||undefined} aria-hidden={present===false||props["aria-hidden"]||undefined}><div className="mf-menu-body">{children}</div></div>;
});

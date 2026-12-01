import {forwardRef,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {motion,type HTMLMotionProps} from 'motion/react';
import {useMaterialFluid} from './provider';

export interface AccordionMotionSettings {stiffness:number;damping:number;mass:number;previewHeight:number;revealBlur:number;revealDuration:number;}
export const accordionMotionDefaults:AccordionMotionSettings={stiffness:500,damping:30,mass:1.5,previewHeight:10,revealBlur:5,revealDuration:.2};
/** The same measured reveal is used by accordions and expandable cards. */
export const AccordionReveal=forwardRef<HTMLDivElement,Omit<HTMLMotionProps<'div'>,'children'> & {open:boolean;children:ReactNode}>(function AccordionReveal({open,children,...props},ref){
 const {motion:mode,reducedMotion}=useMaterialFluid(),expressive=mode==='expressive'&&!reducedMotion;
 const inner=useRef<HTMLDivElement>(null),[height,setHeight]=useState(0);
 useLayoutEffect(()=>{const node=inner.current;if(!node)return;const measure=()=>setHeight(node.offsetHeight);measure();const observer=new ResizeObserver(measure);observer.observe(node);return()=>observer.disconnect();},[]);
 return <motion.div {...props} ref={ref} initial={false} aria-hidden={!open} inert={!open} style={{...props.style,overflow:'clip'}} animate={{height:open?height:0,opacity:open?1:0}} transition={{height:{duration:expressive?.24:0,ease:[.2,0,0,1]},opacity:{duration:expressive?.12:0,ease:[.2,0,0,1]}}}>
 <div ref={inner} className="mf-accordion-inner">{children}</div>
 </motion.div>;
});

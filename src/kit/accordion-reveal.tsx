import {forwardRef,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {motion,type HTMLMotionProps} from 'motion/react';
import {motionTransition} from './bounded-motion';
import {useMaterialFluid} from './provider';

export interface AccordionMotionSettings {stiffness:number;damping:number;mass:number;previewHeight:number;revealBlur:number;revealDuration:number;}
export const accordionMotionDefaults:AccordionMotionSettings={stiffness:500,damping:30,mass:1.5,previewHeight:10,revealBlur:5,revealDuration:.2};
/** The same measured reveal is used by accordions and expandable cards. */
export const AccordionReveal=forwardRef<HTMLDivElement,Omit<HTMLMotionProps<'div'>,'children'> & {open:boolean;holding?:boolean;settings?:Partial<AccordionMotionSettings>;children:ReactNode}>(function AccordionReveal({open,holding=false,settings,children,...props},ref){
 const {motion:mode,reducedMotion}=useMaterialFluid(),expressive=mode==='expressive'&&!reducedMotion,config={...accordionMotionDefaults,...settings};
 const inner=useRef<HTMLDivElement>(null),[height,setHeight]=useState(0),[visible,setVisible]=useState(open);
 useLayoutEffect(()=>{const node=inner.current;if(!node)return;const measure=()=>setHeight(node.offsetHeight);measure();const observer=new ResizeObserver(measure);observer.observe(node);return()=>observer.disconnect();},[]);
 useEffect(()=>{if(open)setVisible(true);else if(holding)setVisible(false);},[open,holding]);
 return <motion.div {...props} ref={ref} initial={false} aria-hidden={!open} inert={!open} style={{...props.style,overflow:'clip',height:'max(0px, var(--mf-accordion-height, 0) * 1px)'}} animate={{'--mf-accordion-height':open?height:expressive&&holding?config.previewHeight:0}} transition={expressive?motionTransition('resize'):{duration:0}} onAnimationComplete={()=>{if(!open)setVisible(false);}}>
 <motion.div ref={inner} className="mf-accordion-inner" initial={false} style={{visibility:open||(visible&&!holding)?'visible':'hidden'}} animate={open&&expressive?{opacity:[0,1],filter:[`blur(${config.revealBlur}px)`,'blur(0px)']}:{opacity:1,filter:'blur(0px)'}} transition={{duration:open&&expressive?config.revealDuration:0}}>{children}</motion.div>
 </motion.div>;
});

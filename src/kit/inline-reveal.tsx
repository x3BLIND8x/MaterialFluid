import {useLayoutEffect,useRef,type ReactNode} from 'react';
import {motion} from 'motion/react';
import {useCurveValue} from './curve-value';
import {useMaterialFluid} from './provider';
/** Reveal inline content without inserting a full-width glyph in one frame. */
export function InlineReveal({visible,children,className}:{visible:boolean;children:ReactNode;className?:string}) {
 const inner=useRef<HTMLSpanElement>(null),initialized=useRef(false),width=useCurveValue(0);
 const {reducedMotion}=useMaterialFluid();
 useLayoutEffect(()=>{let frame=0;const measure=()=>{const target=visible?inner.current?.getBoundingClientRect().width??0:0;if(!initialized.current||reducedMotion)width.jump(target);else {cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>width.setTarget(target));}initialized.current=true;};measure();const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(measure);if(inner.current)observer?.observe(inner.current);return()=>{cancelAnimationFrame(frame);observer?.disconnect();};},[visible,width,reducedMotion]);
 return <motion.span className={className} data-mf-reveal-open={visible?'true':'false'} aria-hidden="true" style={{width,display:'inline-flex',overflow:'hidden',flexShrink:0}} animate={{opacity:visible?1:0}} initial={false} transition={{duration:reducedMotion?0:.1}}><span ref={inner} style={{display:'inline-flex',alignItems:'center',width:'max-content'}}>{children}</span></motion.span>;
}

import {forwardRef,useRef,useState,useLayoutEffect,type HTMLAttributes} from 'react';
import {motion,useIsPresent} from 'motion/react';
import {motionEngine,tooltipMotionDefaults} from './motion-engine';
import {useMaterialFluid} from './provider';
import {cx} from './utils';
export const TooltipSurface = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>&{rich?:boolean}>(function TooltipSurface({children,className,style,id,role,rich,...props},ref){
  const present=useIsPresent();
  const content=useRef<HTMLDivElement>(null),[width,setWidth]=useState(0);
  const {motion:mode,reducedMotion}=useMaterialFluid();
  useLayoutEffect(()=>{
    const element=content.current;if(!element)return;
    const measure=()=>setWidth(element.offsetWidth);
    measure();
    if(typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(measure);observer.observe(element);
    return ()=>observer.disconnect();
  },[children]);
  return <div {...props} id={id} role={role} inert={!present||undefined} ref={ref} className="mf-tooltip-native" data-variant={rich?"rich":undefined} style={{...style,width,display:"flex",justifyContent:"center"}}>
    <motion.div className={cx("mf-tooltip-native-surface",className)} exit={{opacity:0,transition:{duration:mode==="expressive"&&!reducedMotion?tooltipMotionDefaults.fadeDuration:0}}} {...motionEngine.tooltip(mode==="expressive"&&!reducedMotion,width)} style={{width,padding:0,borderWidth:0,minWidth:0,boxSizing:"border-box",overflow:"hidden",flexShrink:0,transformOrigin:"var(--radix-popper-transform-origin,var(--radix-tooltip-content-transform-origin))"}}>
      <div ref={content as import("react").Ref<HTMLDivElement>} className="mf-tooltip-content">{children}</div>
    </motion.div>
  </div>;
});

import {useState,useRef,useLayoutEffect,useEffect,type HTMLAttributes,type ReactNode} from 'react';
import {animate,motion,useMotionValue} from 'motion/react';
import {useMaterialFluid} from './provider';import {carouselTransition} from './carousel-motion';import {cx} from './utils';import {IconButton} from './controls';import {AnimatedIcon} from './icons';
interface LegacyCarouselProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "children"
> {
  slides: ReactNode[];
  label: string;
  orientation?:"horizontal"|"vertical";
}
export function LegacyCarousel({
  slides,
  label,
  orientation="horizontal",
  className,
  ...props
}: LegacyCarouselProps) {
  const [index, setIndex] = useState(0),
    { dir, locale, motion: mode, reducedMotion } = useMaterialFluid(),
    current = Math.min(index, Math.max(0, slides.length - 1));
  const vertical=orientation==="vertical";
  const viewport = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const x = useMotionValue(0);
  const enabled = mode === "expressive" && !reducedMotion;
  const sign = !vertical && dir === "rtl" ? 1 : -1;
  const gesture = useRef<{id:number; startX:number; startY:number; origin:number; time:number; horizontal:boolean} | null>(null);
  const suppressClick = useRef(false);
  const settle = (next:number) => {
    const bounded = Math.max(0, Math.min(slides.length - 1, next));
    setIndex(bounded);
    if (enabled) animate(x, sign * bounded * width, carouselTransition);
    else x.jump(sign * bounded * width);
  };
  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const measure = () => setWidth(vertical?element.clientHeight:element.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure); observer.observe(element);
    return () => observer.disconnect();
  }, [vertical]);
  useEffect(() => {
    if (enabled) { const animation = animate(x, sign * current * width, carouselTransition); return () => animation.stop(); }
    x.jump(sign * current * width);
  }, [current, width, sign, x, enabled]);
  return (
    <div
      {...props}
      role="region"
      data-orientation={orientation}
      aria-roledescription="carousel"
      aria-label={label}
      className={cx("mf-pattern-carousel", className)}
      onKeyDown={(event) => {
        props.onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if ((vertical?["ArrowUp","ArrowDown"]:["ArrowLeft", "ArrowRight"]).includes(event.key)) {
          event.preventDefault();
          setIndex((value) =>
            Math.max(
              0,
              Math.min(
                slides.length - 1,
                value +
                  (event.key === (vertical ? "ArrowDown" : dir === "rtl" ? "ArrowLeft" : "ArrowRight")
                    ? 1
                    : -1),
              ),
            ),
          );
        }
      }}
    >
      <div ref={viewport} className="mf-pattern-carousel-window" onDragStartCapture={event=>{if(!(event.target as Element).closest('input,textarea,[contenteditable="true"]'))event.preventDefault();}}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest('button,a,input,textarea,select,[contenteditable="true"]')) return;
          if (event.pointerType === 'mouse') event.preventDefault();
          x.stop(); suppressClick.current = false;
          gesture.current = {id:event.pointerId,startX:event.clientX,startY:event.clientY,origin:x.get(),time:performance.now(),horizontal:false};
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const g = gesture.current; if (!g || g.id !== event.pointerId) return;
          const dx=vertical?event.clientY-g.startY:event.clientX-g.startX,dy=vertical?event.clientX-g.startX:event.clientY-g.startY;
          if (!g.horizontal && Math.abs(dy)>Math.abs(dx) && Math.abs(dy)>6) { gesture.current=null;event.currentTarget.releasePointerCapture(event.pointerId);settle(current);return; }
          if (Math.abs(dx)>6) g.horizontal=true;
          if (!g.horizontal) return;
          suppressClick.current=true;
          const target=g.origin+dx,edge=sign*(slides.length-1)*width;
          const bound=Math.max(Math.min(0,edge),Math.min(Math.max(0,edge),target));
          x.set(bound+(target-bound)*.15);
        }}
        onPointerUp={event => {
          const g=gesture.current;if(!g||g.id!==event.pointerId)return;gesture.current=null;
          const dx=vertical?event.clientY-g.startY:event.clientX-g.startX,velocity=dx/Math.max(1,performance.now()-g.time)*1000;
          const change=g.horizontal&&(Math.abs(dx)>Math.min(80,width*.2)||Math.abs(velocity)>500);
          settle(current+(change?(dx*sign>0?1:-1):0));
          if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={() => {gesture.current=null;settle(current);}}
        onLostPointerCapture={() => {if(gesture.current){gesture.current=null;settle(current);}}}
        onClickCapture={event => {if(suppressClick.current){event.preventDefault();event.stopPropagation();suppressClick.current=false;}}}
      >
        <motion.div className="mf-carousel-track" style={{x:vertical?0:x,y:vertical?x:0}}>
          {slides.map((slide,i)=><div key={i} className="mf-carousel-slide" role="group" aria-roledescription="slide"
            aria-label={`${i+1} / ${slides.length}`} aria-hidden={i!==current} inert={i!==current}>
            {slide}
          </div>)}
        </motion.div>
      </div>
      <div className="mf-pattern-actions">
        <IconButton
          label={locale === "fa" ? "اسلاید قبلی" : "Previous slide"}
          disabled={current === 0}
          onClick={() => setIndex(current - 1)}
        >
          <AnimatedIcon name={vertical?"chevron-up":dir === "rtl" ? "arrow-right" : "arrow-left"} />
        </IconButton>
        <bdi dir="ltr" aria-live="polite">
          {current + 1} / {slides.length}
        </bdi>
        <IconButton
          label={locale === "fa" ? "اسلاید بعدی" : "Next slide"}
          disabled={current >= slides.length - 1}
          onClick={() => setIndex(current + 1)}
        >
          <AnimatedIcon name={vertical?"chevron-down":dir === "rtl" ? "arrow-left" : "arrow-right"} />
        </IconButton>
      </div>
    </div>
  );
}

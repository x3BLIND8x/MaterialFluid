/** Smooth settling shared by both Carousel renderers, without spring overshoot. */
export const carouselTransition={type:'tween' as const,duration:.32,ease:[.16,1,.3,1] as [number,number,number,number]};

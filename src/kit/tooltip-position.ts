/** Geometry adapted from floor/material Tooltip (MIT). See THIRD_PARTY_NOTICES.md. */
export const tooltipPositions=['top','right','bottom','left','top-start','top-end','right-start','right-end','bottom-start','bottom-end','left-start','left-end'] as const;
export type TooltipPosition=typeof tooltipPositions[number];
export interface TooltipSize {width:number;height:number;}
export interface TooltipRect extends TooltipSize {top:number;left:number;right:number;bottom:number;}
export interface TooltipPlacement {top:number;left:number;arrowPosition:string;}

/** Layout dimensions deliberately exclude the authored entrance animation. */
export function tooltipPlacement(position:string,target:TooltipRect,size:TooltipSize,viewport:TooltipSize):TooltipPlacement {
 const [side,anchor]=position.split('-'),vertical=side!=='left'&&side!=='right';
 const align=anchor==='start'?0:anchor==='end'?1:.5,offset=8;
 let top=0,left=0,suffix=anchor?`-${anchor}`:'';
 if(vertical){
  top=side==='top'?target.top-size.height-offset:target.bottom+offset;
  left=target.left+(target.width-size.width)*align;
 }else{
  left=side==='left'?target.left-size.width-offset:target.right+offset;
  top=target.top+(target.height-size.height)*align;
 }
 if(vertical){if(top<0)top=target.bottom+offset;else if(top+size.height>viewport.height)top=target.top-size.height-offset;}
 const clampedX=left<0||left+size.width>viewport.width,clampedY=top<0||top+size.height>viewport.height;
 left=Math.max(0,Math.min(viewport.width-size.width,left));top=Math.max(0,Math.min(viewport.height-size.height,top));
 if(vertical?clampedX:clampedY){
  const from=vertical?left:top,extent=vertical?size.width:size.height;
  const targetFrom=vertical?target.left:target.top,targetTo=vertical?target.right:target.bottom;
  const meet=[from+8,from+extent/2-8,from+extent-24].findIndex(value=>value+16>targetFrom&&value<targetTo);
  suffix=['-start','','-end'][meet<0?2:meet];
 }
 const arrowSide=vertical?(top+size.height<=target.top?'bottom':'top'):(left+size.width<=target.left?'right':'left');
 return {top,left,arrowPosition:arrowSide+suffix};
}

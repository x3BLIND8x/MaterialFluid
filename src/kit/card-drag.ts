import {useLayoutEffect,useRef,type RefObject} from 'react';
import {boundedMotionCurve} from './bounded-motion';

/** Move the live surface under the pointer and settle back into its layout slot. */
export function useCardDrag(root:RefObject<HTMLDivElement|null>,enabled:boolean,animated:boolean,onStart:(event:DragEvent)=>void,onEnd:(event:DragEvent)=>void){
 const suppress=useRef(false),callbacks=useRef({onStart,onEnd});callbacks.current={onStart,onEnd};
 useLayoutEffect(()=>{const node=root.current;if(!node||!enabled)return;const win=node.ownerDocument.defaultView!;let drag:{id:number;x:number;y:number;dx:number;dy:number;active:boolean}|null=null,animation:Animation|undefined;
 const finish=(cancel=false)=>{if(!drag)return;const previous=drag;drag=null;if(!previous.active)return;suppress.current=true;node.style.transform='';delete node.dataset.dragging;try{node.releasePointerCapture(previous.id);}catch{/* Capture may already be released. */}if(animated){const curve=boundedMotionCurve('spatial');animation=node.animate([{transform:`translate(${previous.dx}px,${previous.dy}px)`},{transform:'none'}],{duration:curve.duration,easing:curve.easing});}callbacks.current.onEnd(new DragEvent('dragend',{bubbles:true,cancelable:cancel}));};
 const down=(event:PointerEvent)=>{if(event.button!==0||!event.isPrimary||((event.target as Element).closest('button,a,input,textarea,select,[role="button"]')??node)!==node)return;animation?.cancel();suppress.current=false;drag={id:event.pointerId,x:event.clientX,y:event.clientY,dx:0,dy:0,active:false};};
 const move=(event:PointerEvent)=>{if(!drag||drag.id!==event.pointerId)return;drag.dx=event.clientX-drag.x;drag.dy=event.clientY-drag.y;if(!drag.active&&Math.hypot(drag.dx,drag.dy)<5)return;if(!drag.active){drag.active=true;node.setPointerCapture(drag.id);node.dataset.dragging='true';callbacks.current.onStart(new DragEvent('dragstart',{bubbles:true}));}event.preventDefault();node.style.transform=`translate3d(${drag.dx}px,${drag.dy}px,0)`;};
 const up=(event:PointerEvent)=>{if(event.pointerId===drag?.id)finish(event.type==='pointercancel');},key=(event:KeyboardEvent)=>{if(event.key==='Escape'&&drag?.active){event.preventDefault();finish(true);}},click=(event:MouseEvent)=>{if(suppress.current){suppress.current=false;event.preventDefault();event.stopImmediatePropagation();}};
 node.addEventListener('pointerdown',down);node.addEventListener('click',click,true);win.addEventListener('pointermove',move,{passive:false});win.addEventListener('pointerup',up);win.addEventListener('pointercancel',up);win.addEventListener('keydown',key);
 return()=>{animation?.cancel();node.style.transform='';delete node.dataset.dragging;node.removeEventListener('pointerdown',down);node.removeEventListener('click',click,true);win.removeEventListener('pointermove',move);win.removeEventListener('pointerup',up);win.removeEventListener('pointercancel',up);win.removeEventListener('keydown',key);};
 },[root,enabled,animated]);
 return suppress;
}

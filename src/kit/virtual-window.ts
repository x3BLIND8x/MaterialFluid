import {useLayoutEffect,useMemo,useReducer,useRef,useState,useCallback,type RefObject,type CSSProperties} from 'react';

/** Optional variable-height window. Focused rows stay mounted without filling the gap. */
export function useVirtualWindow(root:RefObject<HTMLElement|null>,keys:readonly string[],enabled:boolean,estimate=48,gap=0,pinned:number|null=null){
 const sizes=useRef(new Map<string,number>()),[revision,changed]=useReducer(n=>n+1,0);
 const [viewport,setViewport]=useState({top:0,height:480});
 const offsets=useMemo(()=>{const result=[0];for(const key of keys)result.push(result[result.length-1]+(sizes.current.get(key)??estimate)+gap);return result;},[keys,estimate,gap,revision]);
 const latest=useRef({offsets,keys});latest.current={offsets,keys};
 useLayoutEffect(()=>{const live=new Set(keys);for(const key of sizes.current.keys())if(!live.has(key))sizes.current.delete(key);},[keys]);
 const sync=useCallback(()=>{const node=root.current;if(!node)return;const next={top:node.scrollTop,height:node.clientHeight||480};setViewport(old=>old.top===next.top&&old.height===next.height?old:next);},[root]);
 useLayoutEffect(()=>{
  const node=root.current;if(!enabled||!node)return;
  let frame=0;const scroll=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;sync();});};
  sync();node.addEventListener('scroll',scroll,{passive:true});
  const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(sync);observer?.observe(node);
  return()=>{node.removeEventListener('scroll',scroll);observer?.disconnect();cancelAnimationFrame(frame);};
 },[enabled,root,sync]);
 useLayoutEffect(()=>{
  const node=root.current;if(!enabled||!node||typeof ResizeObserver==='undefined')return;
  const measure=()=>{let dirty=false;for(const row of node.querySelectorAll<HTMLElement>('[data-mf-window-index]')){const index=Number(row.dataset.mfWindowIndex),key=latest.current.keys[index];if(key===undefined)continue;const height=row.getBoundingClientRect().height;if(height>0&&Math.abs((sizes.current.get(key)??estimate)-height)>.5){sizes.current.set(key,height);dirty=true;}}if(dirty)changed();};
  const observer=new ResizeObserver(measure);for(const row of node.querySelectorAll('[data-mf-window-index]'))observer.observe(row);measure();
  return()=>observer.disconnect();
 });
 const lowerBound=(position:number)=>{let low=0,high=keys.length;while(low<high){const mid=(low+high)>>>1;if(offsets[mid+1]<=position)low=mid+1;else high=mid;}return low;};
 const start=enabled?Math.max(0,lowerBound(viewport.top)-4):0,end=enabled?Math.min(keys.length,lowerBound(viewport.top+viewport.height)+5):keys.length;
 const indices=Array.from({length:Math.max(0,end-start)},(_,i)=>i+start);
 if(enabled&&pinned!==null&&pinned>=0&&pinned<keys.length&&(pinned<start||pinned>=end))indices.push(pinned);
 indices.sort((a,b)=>a-b);
 const scrollToIndex=useCallback((index:number,position:ScrollLogicalPosition='nearest')=>{
  const node=root.current,{offsets,keys}=latest.current;if(!enabled||!node||index<0||index>=keys.length)return;
  const top=offsets[index],bottom=offsets[index+1],height=node.clientHeight||480;
  const target=position==='center'?top-(height-(bottom-top))/2:position==='end'?bottom-height:position==='start'?top:top<node.scrollTop?top:bottom>node.scrollTop+height?bottom-height:node.scrollTop;
  node.scrollTop=Math.max(0,target);sync();
 },[enabled,root,sync]);
 const rowStyle=(index:number):CSSProperties|undefined=>enabled?{position:'absolute',top:offsets[index],insetInline:0}:undefined;
 return {indices,scrollToIndex,rowStyle,total:offsets[keys.length]??0,enabled};
}

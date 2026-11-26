import {useCallback,useLayoutEffect,useRef,type RefObject} from 'react';
const selector='button,input,select,textarea,a[href],[tabindex],[contenteditable="true"]';
/** One tab stop for the bar; actual light-DOM controls keep native editing behavior. */
export function useToolbarRoving(ref:RefObject<HTMLElement|null>,vertical:boolean,visible:boolean,legacyWrap=false,destroyed=false) {
  const handler=useRef<(event:KeyboardEvent)=>void>(()=>{});
  const dispatch=useCallback((event:KeyboardEvent)=>handler.current(event),[]);
  const memory=useRef<{current:HTMLElement|null;chosen:boolean}>({current:null,chosen:false});
  useLayoutEffect(()=>{
    if(destroyed)return;const bar=ref.current;if(!bar)return;
    const original=new Map<HTMLElement,string|null>();let {current,chosen}=memory.current;
    const candidates=()=>Array.from(bar.querySelectorAll<HTMLElement>(`${selector},[data-mf-toolbar-item] > *,[data-toolbar-native] > *`)).filter(node=>(node.matches(selector)||node.localName.includes('-'))&&node.closest('[role="toolbar"]')===bar);
    const enabled=(nodes:HTMLElement[])=>nodes.filter(node=>!node.matches(':disabled')&&!node.hasAttribute('disabled')&&!node.closest('[hidden],[inert],[aria-disabled="true"]')&&!node.querySelector(selector)&&node.getClientRects().length>0&&getComputedStyle(node).visibility!=='hidden');
    const sync=()=>{
      const all=candidates(),list=enabled(all);
      for(const [node,value]of original)if(!all.includes(node)){if(value===null)node.removeAttribute('tabindex');else node.setAttribute('tabindex',value);original.delete(node);}
      if(visible&&(!chosen||!current||!list.includes(current)))current=list[0]??null;
      for(const node of all){if(!original.has(node))original.set(node,node.getAttribute('tabindex'));const value=visible&&node===current?'0':'-1';if(node.getAttribute('tabindex')!==value)node.setAttribute('tabindex',value);}
      memory.current={current,chosen};return list;
    };
    const focused=(event:FocusEvent)=>{const list=sync(),target=list.find(node=>node===event.target||node.contains(event.target as Node));if(target){chosen=true;current=target;sync();}};
    const keydown=(event:KeyboardEvent)=>{
      if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey)return;
      const target=event.composedPath()[0] as HTMLElement;
      if(target.closest('textarea,select,[contenteditable="true"]')||target.matches('input:not([type="button"]):not([type="checkbox"]):not([type="radio"]):not([type="reset"]):not([type="submit"]):not([type="image"]):not([type="file"]):not([type="color"])'))return;
      if((event.target as HTMLElement).closest('[role="toolbar"]')!==bar)return;
      const list=sync(),from=list.indexOf(bar.ownerDocument.activeElement as HTMLElement);if(from<0)return;
      const rtl=bar.matches(':dir(rtl)'),back=vertical?'ArrowUp':rtl?'ArrowRight':'ArrowLeft',forward=vertical?'ArrowDown':rtl?'ArrowLeft':'ArrowRight';
      let next:number;if(event.key==='Home')next=0;else if(event.key==='End')next=list.length-1;else if(event.key===back)next=legacyWrap?(from+list.length-1)%list.length:Math.max(0,from-1);else if(event.key===forward)next=legacyWrap?(from+1)%list.length:Math.min(list.length-1,from+1);else return;
      event.preventDefault();chosen=true;current=list[next];sync();current.focus();
    };
    handler.current=keydown;sync();bar.addEventListener('focusin',focused);
    const observer=new MutationObserver(sync);observer.observe(bar,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','aria-disabled','hidden','inert','tabindex']});
    return()=>{observer.disconnect();bar.removeEventListener('focusin',focused);if(handler.current===keydown)handler.current=()=>{};for(const [node,value]of original){if(value===null)node.removeAttribute('tabindex');else node.setAttribute('tabindex',value);}};
  },[ref,vertical,visible,legacyWrap,destroyed]);
  return dispatch;
}

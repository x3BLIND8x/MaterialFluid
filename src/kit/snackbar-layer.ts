import {observeDialogStack,topModalDialog} from './dialog-dom';
import type {SnackbarSnapshot} from './snackbar-state';

/** A manual popover still needs to live inside the active modal's inert boundary. */
export function attachSnackbarLayer(element:HTMLElement,scope:HTMLElement,getSnapshot:()=>SnackbarSnapshot){
 const document=element.ownerDocument;
 const origin=scope.getRootNode(),originRoot=origin instanceof ShadowRoot?origin:document;
 let styleRoot:Node=originRoot;const copies:Node[]=[];
 const syncStyles=()=>{
  const root=scope.getRootNode();if(root===styleRoot)return;copies.splice(0).forEach(copy=>copy.parentNode?.removeChild(copy));styleRoot=root;
  if(root===originRoot||!(root instanceof ShadowRoot))return;
  for(const style of originRoot.querySelectorAll('style,link[rel="stylesheet"]')){if(scope.contains(style))continue;const copy=style.cloneNode(true);copies.push(copy);scope.append(copy);}
  for(const sheet of originRoot.adoptedStyleSheets??[]){try{const copy=document.createElement('style');copy.textContent=[...sheet.cssRules].map(rule=>rule.cssText).join('\n');copies.push(copy);scope.append(copy);}catch{/* Cross-origin rules remain governed by the browser. */}}
 };
 const nativeModal=()=>{
  const found:HTMLElement[]=[];
  const visit=(root:Document|ShadowRoot)=>{for(const item of root.querySelectorAll<HTMLElement>('*')){if(item.localName==='dialog'){try{if(item.matches(':modal'))found.push(item);}catch{/* Older engines lack :modal. */}}if(item.shadowRoot)visit(item.shadowRoot);}};
  visit(document);
  let active=document.activeElement;while(active?.shadowRoot?.activeElement)active=active.shadowRoot.activeElement;
  return [...found].reverse().find(item=>!!active&&item.contains(active))??found.at(-1);
 };
 const refresh=()=>{
  const snapshot=getSnapshot();if(snapshot.state!=='visible'||snapshot.destroyed)return;
  const top=snapshot.layer==='top';
  const native=top?nativeModal():undefined,owned=top?topModalDialog(document):undefined;
  const destination=top?(native&&owned&&native.contains(owned)?owned:native??owned??document.body):document.body;
  if(scope.parentNode!==destination){scope.inert=false;destination.append(scope);}syncStyles();
  if(top&&typeof element.showPopover==='function'){
   element.setAttribute('popover','manual');
   try{if(!element.matches(':popover-open'))element.showPopover();}catch{/* Detached/closing documents cannot enter the top layer. */}
  }else{
   try{if(element.matches(':popover-open'))element.hidePopover();}catch{/* Popover support is optional. */}
   element.removeAttribute('popover');
  }
 };
 const stop=observeDialogStack(document,refresh);
 document.addEventListener('focusin',refresh);document.addEventListener('close',refresh,true);
 const hide=()=>{
  let active=document.activeElement;while(active?.shadowRoot?.activeElement)active=active.shadowRoot.activeElement;
  const keep=active&&active!==document.body&&!element.contains(active)&&'focus' in active?active as HTMLElement:null;
  try{if(element.matches(':popover-open'))element.hidePopover();}catch{/* Optional API. */}
  element.removeAttribute('popover');if(scope.parentNode!==document.body)document.body.append(scope);syncStyles();
  // UA popover restoration must not overwrite the newer F8 origin or unrelated focus.
  if(keep?.isConnected)keep.focus({preventScroll:true});
 };
 return {refresh,hide,destroy(){stop();document.removeEventListener('focusin',refresh);document.removeEventListener('close',refresh,true);hide();}};
}

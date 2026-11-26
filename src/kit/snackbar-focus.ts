/** Keyboard/focus contract adapted from floor/material Snackbar (MIT). */
import type {SnackbarModel} from './snackbar-state';

function activeElement(document:Document):Element|null {
 let active=document.activeElement;
 while(active?.shadowRoot?.activeElement)active=active.shadowRoot.activeElement;
 return active;
}

/** Showing a snackbar never moves focus. Its shortcut remembers focus at keypress. */
export function attachSnackbarFocus(model:SnackbarModel,element:HTMLElement,getAction:()=>HTMLButtonElement|undefined){
 const document=element.ownerDocument;
 let previous:Element|null=null;
 const remember=()=>{previous=activeElement(document);};
 const restore=()=>{
  const active=activeElement(document);
  if(active&&element.contains(active)&&previous?.isConnected&&'focus' in previous)(previous as HTMLElement).focus();
 };
 const shortcut=(event:KeyboardEvent)=>{
  const snapshot=model.getSnapshot(),action=getAction();
  if(snapshot.state!=='visible'||!snapshot.focusShortcut||!action?.isConnected||event.key.toLowerCase()!==snapshot.focusShortcut.toLowerCase()||event.altKey||event.ctrlKey||event.shiftKey||event.metaKey)return;
  event.preventDefault();event.stopPropagation();
  const active=activeElement(document);if(active&&element.contains(active))return;
  remember();action.focus();model.focus(event);
 };
 const escape=(event:KeyboardEvent)=>{
  if(event.key!=='Escape'||model.getSnapshot().state!=='visible')return;
  event.preventDefault();event.stopPropagation();model.close('escape',event);
 };
 // The active source snackbar takes precedence over the compatibility Toast viewport's F8.
 document.addEventListener('keydown',shortcut,true);element.addEventListener('keydown',escape);
 return {remember,restore,destroy(){document.removeEventListener('keydown',shortcut,true);element.removeEventListener('keydown',escape);previous=null;}};
}

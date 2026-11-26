/** Shared horizontal toolbar focus policy; editing and nested toolbars own their keys. */
export function moveToolbarFocus(root:HTMLElement,event:{key:string;target:EventTarget|null;preventDefault():void},dir:'ltr'|'rtl') {
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  const target=event.target as HTMLElement|null;
  if(target?.closest('input,textarea,select,[contenteditable=true]')||target?.closest('[role="toolbar"]')!==root)return;
  const controls=Array.from(root.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],[tabindex="0"]')).filter(node=>!node.matches(':disabled')&&!node.closest('[hidden],[inert],[aria-disabled="true"]')&&root.ownerDocument.defaultView?.getComputedStyle(node).display!=='none');
  const current=controls.indexOf(root.ownerDocument.activeElement as HTMLElement);if(current<0||!controls.length)return;
  const delta=(event.key==='ArrowRight'?1:-1)*(dir==='rtl'?-1:1);
  const next=event.key==='Home'?0:event.key==='End'?controls.length-1:(current+delta+controls.length)%controls.length;
  event.preventDefault();controls[next].focus();
}

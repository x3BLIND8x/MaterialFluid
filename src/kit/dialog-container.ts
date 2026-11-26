/** Bound an overlay only when the supplied container can hold its laid-out panel. */
export function boundDialogContainer(container:HTMLElement|undefined,overlay:HTMLElement|null,panel:HTMLElement){
 if(!container||!overlay||container===container.ownerDocument.body)return()=>{};
 const box=container.getBoundingClientRect(),rect={width:panel.offsetWidth,height:panel.offsetHeight};
 if(box.width<rect.width||box.height<rect.height||box.width===0||box.height===0)return()=>{};
 const position=container.style.position,changed=getComputedStyle(container).position==='static';if(changed)container.style.position='relative';
 overlay.dataset.bounded='true';return()=>{delete overlay.dataset.bounded;if(changed)container.style.position=position;};
}

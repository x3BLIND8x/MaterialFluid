/** Description ownership for native and Web tooltip targets, adapted under MIT. */
const ids=(target:Element)=>(target.getAttribute('aria-describedby')??'').split(/\s+/).filter(Boolean);
function writeIds(target:Element,values:string[]){if(values.length)target.setAttribute('aria-describedby',values.join(' '));else target.removeAttribute('aria-describedby');}
function reaches(tree:Node,target:Node){let root=target.getRootNode();for(;;){if(root===tree)return true;const host=(root as ShadowRoot).host;if(!host)return false;root=host.getRootNode();}}

/** Remove only this binding, preserving descriptions added by other controls. */
export function describeTooltip(target:HTMLElement,description:HTMLElement,text:string):()=>void {
 const tree=description.getRootNode();
 if(target.getRootNode()===tree){
  if(!description.id)throw Error('A tooltip description requires an id.');
  const id=description.id;if(!ids(target).includes(id))writeIds(target,[...ids(target),id]);
  return()=>writeIds(target,ids(target).filter(value=>value!==id));
 }
 const reflecting=target as HTMLElement&{ariaDescribedByElements?:readonly Element[]|null};
 if(reaches(tree,target)&&'ariaDescribedByElements' in reflecting){
  const previous=reflecting.ariaDescribedByElements;reflecting.ariaDescribedByElements=[...(previous??[]).filter(value=>value!==description),description];
  return()=>{const remaining=[...(reflecting.ariaDescribedByElements??[])].filter(value=>value!==description);reflecting.ariaDescribedByElements=remaining.length?remaining:previous==null?null:[];};
 }
 if(target.hasAttribute('aria-description'))return()=>{};
 target.setAttribute('aria-description',text);
 return()=>{if(target.getAttribute('aria-description')===text)target.removeAttribute('aria-description');};
}

import {useLayoutEffect,useRef} from 'react';
import {CardExpandable} from './card';
import {SurfaceElement} from './identity-disclosure-elements';
function Content({nodes}:{nodes:Node[]}){const root=useRef<HTMLDivElement>(null);useLayoutEffect(()=>{root.current?.append(...nodes);},[nodes]);return <div ref={root}/>;}
export class MaterialFluidCardExpandableElement extends SurfaceElement {
 static observedAttributes=['open','theme','locale','dir'];private nodes:Node[]=[];
 connectedCallback(){if(!this.mount)this.nodes=[...this.childNodes];super.connectedCallback();}
 protected content(){return <CardExpandable open={this.hasAttribute('open')&&this.getAttribute('open')!=='false'}><Content nodes={this.nodes}/></CardExpandable>;}
 destroy(){super.destroy();this.append(...this.nodes);}
}
export function defineMaterialFluidCardExpandable(name='mf-card-expandable'){if(typeof customElements!=='undefined'&&!customElements.get(name))customElements.define(name,name==='mf-card-expandable'?MaterialFluidCardExpandableElement:class extends MaterialFluidCardExpandableElement{});}
declare global {interface HTMLElementTagNameMap {'mf-card-expandable':MaterialFluidCardExpandableElement;}}

import {SurfaceElement} from './identity-disclosure-elements';
import {Alert,type AlertHandle,type AlertAction,type AlertTone} from './alert';
export class MaterialFluidAlertElement extends SurfaceElement {
 static observedAttributes=['title','content','tone','variant','dismissible','open','no-icon','theme','locale','dir'];
 private entries:readonly AlertAction[]=[];
 get actions(){return [...this.entries];}set actions(value:readonly AlertAction[]){this.entries=[...value];this.schedule();}
 get open(){return this.getAttribute('open')!=='false';}set open(value:boolean){this.setAttribute('open',String(value));}
 protected content(){return <Alert ref={node=>{this.handle=node;}} title={this.getAttribute('title')??undefined} content={this.getAttribute('content')??undefined} tone={(this.getAttribute('tone')??'info') as AlertTone} variant={this.getAttribute('variant')==='outlined'?'outlined':'tonal'} dismissible={this.hasAttribute('dismissible')} open={this.open} icon={this.hasAttribute('no-icon')?null:undefined} actions={this.entries} onOpenChange={open=>{this.open=open;}} on={{beforeclose:event=>{if(!this.dispatchEvent(new CustomEvent('beforeclose',{bubbles:true,composed:true,cancelable:true})))event.preventDefault();},close:()=>this.dispatchEvent(new CustomEvent('close',{bubbles:true,composed:true}))}}/>;}
 show(){this.open=true;return this;}hide(){this.open=false;return this;}close(){(this.handle as AlertHandle|null)?.close();return this;}
 setTitle(title:string){this.setAttribute('title',title);return this;}setContent(content:string){this.setAttribute('content',content);return this;}setTone(tone:AlertTone){this.setAttribute('tone',tone);return this;}
}
export function defineMaterialFluidAlert(name='mf-alert'){if(typeof customElements!=='undefined'&&!customElements.get(name))customElements.define(name,name==='mf-alert'?MaterialFluidAlertElement:class extends MaterialFluidAlertElement{});}
declare global {interface HTMLElementTagNameMap {'mf-alert':MaterialFluidAlertElement;}}

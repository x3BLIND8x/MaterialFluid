import {SurfaceElement} from './identity-disclosure-elements';
import {CodeBlock,type CodeBlockHandle,type CodeColors,type CodeSyntax} from './code-block';
export class MaterialFluidCodeBlockElement extends SurfaceElement {
 static observedAttributes=['code','language','filename','line-numbers','start-line','wrap','no-copy','no-highlight','no-language-icon','theme','locale','dir'];
 private palette:CodeColors={};private grammar:CodeSyntax|undefined;
 get colors(){return {...this.palette};}set colors(value:CodeColors){this.palette={...value};this.schedule();}
 get syntax(){return this.grammar;}set syntax(value:CodeSyntax|undefined){this.grammar=value;this.schedule();}
 get code(){return this.getAttribute('code')??'';}set code(value:string){this.setAttribute('code',value);}
 get language(){return this.getAttribute('language')??'tsx';}set language(value:string){this.setAttribute('language',value);}
 protected content(){return <CodeBlock ref={node=>{this.handle=node as CodeBlockHandle|null;}} code={this.code} language={this.language} filename={this.getAttribute('filename')??undefined} lineNumbers={this.hasAttribute('line-numbers')} startLine={Number(this.getAttribute('start-line')??1)} wrap={this.hasAttribute('wrap')} copyable={!this.hasAttribute('no-copy')} highlight={!this.hasAttribute('no-highlight')} languageIcon={!this.hasAttribute('no-language-icon')} colors={this.palette} syntax={this.grammar} onCopy={code=>this.dispatchEvent(new CustomEvent('copy',{detail:{code},bubbles:true,composed:true}))} onCopyError={error=>this.dispatchEvent(new CustomEvent('copyerror',{detail:{error},bubbles:true,composed:true}))}/>;}
 getCode(){return this.code;}setCode(value:string){this.code=value;return this;}setLanguage(value:string){this.language=value;return this;}setWrap(value:boolean){this.toggleAttribute('wrap',value);return this;}setLineNumbers(value:boolean){this.toggleAttribute('line-numbers',value);return this;}setColors(value:CodeColors){this.colors=value;return this;}copy(){return (this.handle as CodeBlockHandle|null)?.copy()??Promise.resolve(false);}
}
export function defineMaterialFluidCodeBlock(name='mf-code-block'){if(typeof customElements!=='undefined'&&!customElements.get(name))customElements.define(name,name==='mf-code-block'?MaterialFluidCodeBlockElement:class extends MaterialFluidCodeBlockElement{});}
declare global {interface HTMLElementTagNameMap {'mf-code-block':MaterialFluidCodeBlockElement;}}

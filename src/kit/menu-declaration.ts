const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
/** Shared inert declarations for Menu and SplitButton. */
export class MaterialFluidMenuItemElement extends ElementBase {
  connectedCallback(){if(!this.hidden)this.hidden=true;}
  get value(){return this.getAttribute('value')??this.id;}set value(value:string){this.setAttribute('value',value);}
  get label(){return this.getAttribute('label')??Array.from(this.childNodes).filter(node=>!(node instanceof Element)||node.localName!==this.localName).map(node=>node.textContent??'').join('').trim();}set label(value:string){this.setAttribute('label',value);}
  get disabled(){return this.hasAttribute('disabled')&&this.getAttribute('disabled')!=='false';}set disabled(value:boolean){this.toggleAttribute('disabled',value);}
  get icon(){return this.getAttribute('icon')??'';}set icon(value:string){this.setAttribute('icon',value);}
  get shortcut(){return this.getAttribute('shortcut')??'';}set shortcut(value:string){this.setAttribute('shortcut',value);}
  get supportingText(){return this.getAttribute('supporting-text')??'';}set supportingText(value:string){this.setAttribute('supporting-text',value);}
  get divider(){return this.hasAttribute('divider');}set divider(value:boolean){this.toggleAttribute('divider',value);}
  get gap(){return this.hasAttribute('gap');}set gap(value:boolean){this.toggleAttribute('gap',value);}
}

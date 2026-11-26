// jsdom has no layout observer or Web Animations implementation. Motion and
// measured layout are verified in Playwright; units exercise state and semantics.
if(typeof ResizeObserver==='undefined')Object.defineProperty(globalThis,'ResizeObserver',{configurable:true,writable:true,value:class {observe(){}unobserve(){}disconnect(){}}});
if(typeof HTMLElement.prototype.animate!=='function')Object.defineProperty(HTMLElement.prototype,'animate',{configurable:true,writable:true,value(){return {cancel(){}};}});
Object.defineProperty(window,'scrollTo',{configurable:true,writable:true,value(){}});
// Canvas painting is covered in browser tests; unit tests can opt into a context stub.
Object.defineProperty(HTMLCanvasElement.prototype,'getContext',{configurable:true,writable:true,value(){return null;}});
if(typeof DOMMatrixReadOnly==='undefined')Object.defineProperty(globalThis,'DOMMatrixReadOnly',{configurable:true,writable:true,value:class {
 a=1;b=0;c=0;d=1;e=0;f=0;
 constructor(transform='none'){
  // Motion's GPU promotion does not change the 2D scale or translation.
  transform=transform.replace(/\s*translateZ\(0(?:px)?\)/g,'').trim();
  if(transform==='none'||!transform)return;
  const match=transform.match(/^matrix\(([^)]+)\)$/);
  if(match){const values=match[1].split(',').map(Number);if(values.length!==6||!values.every(Number.isFinite))throw Error('Invalid test matrix');[this.a,this.b,this.c,this.d,this.e,this.f]=values;return;}
  const scale=transform.match(/^scale\(([^)]+)\)$/);
  if(scale){const values=scale[1].split(/[,\s]+/).map(Number);this.a=values[0];this.d=values[1]??values[0];return;}
  throw Error(`Unsupported transform in jsdom: ${transform}`);
 }
}});

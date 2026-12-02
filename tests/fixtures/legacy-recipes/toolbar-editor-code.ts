import source from './toolbar-editor.tsx?raw';
import css from './toolbar-editor.css?raw';
import type {ToolbarExample} from './toolbar-playground-model';

export function toolbarEditorCode(value:ToolbarExample,framework:'react'|'web'){
 if(framework==='react')return source
  .replace('import {forwardRef','import {MaterialFluidProvider} from "materialfluid";\nimport {forwardRef')
  .replaceAll(/from '\.\.\/kit\/[^']+'/g,'from "materialfluid"')
  .replace("import {toolbarEditorIcons} from './toolbar-editor-icons';",'import {materialIcons as toolbarEditorIcons} from "materialfluid/icons";')
  .replace("import './toolbar-editor.css';",'import "materialfluid/styles.css";')
  .replace('<Toolbar {...props}',`<Toolbar variant="${value.variant}" color="${value.color}" orientation="${value.orientation}" arrangement="${value.arrangement}" {...props}`)
  .replace('return <div className="toolbar-editor">',`return <MaterialFluidProvider locale={fa?'fa':'en'}><div className="toolbar-editor"><style>{${JSON.stringify(css)}}</style>`)
  .replace(/<\/div>;\r?\n\}\);/,'</div></MaterialFluidProvider>;\n});')
  + `\n// <ToolbarEditor fa={false} variant="${value.variant}" color="${value.color}" orientation="${value.orientation}" arrangement="${value.arrangement}" />`;
 return `<style>${css}</style>
<div class="toolbar-editor">
 <mf-toolbar id="slide-tools" aria-label="Slide editing" variant="${value.variant}" color="${value.color}" orientation="${value.orientation}" arrangement="${value.arrangement}"></mf-toolbar>
 <div class="toolbar-editor-workspace"><div class="toolbar-editor-slide"><textarea aria-label="Slide text" spellcheck="false"></textarea></div></div>
</div>
<script type="module">
 import {defineMaterialFluidToolbar,defineMaterialFluidIconButton,defineMaterialFluidSelect,defineMaterialFluidTextField} from "materialfluid/elements";
 import {registerMaterialIcons} from "materialfluid";
 import {materialIcons} from "materialfluid/icons";
 import "materialfluid/styles.css";
 registerMaterialIcons(materialIcons);
 defineMaterialFluidIconButton();defineMaterialFluidSelect();defineMaterialFluidTextField();defineMaterialFluidToolbar();
 const toolbar=document.getElementById('slide-tools'),slide=toolbar.parentElement.querySelector('.toolbar-editor-slide'),text=slide.querySelector('textarea');
 let format={font:'Google Sans Flex',size:28,bold:false,italic:false,underline:false,align:'start',text:'Make your ideas clear.'},past=[],future=[];
 const actions=[];
 function change(patch){past.push({...format});format={...format,...patch};future=[];render();}
 function group(label){const node=document.createElement('div');node.className='mf-toolbar-group';node.setAttribute('role','group');node.setAttribute('aria-label',label);toolbar.append(node);return node;}
 function separator(){const node=document.createElement('span');node.className='mf-toolbar-separator';node.setAttribute('role','separator');toolbar.append(node);}
 function button(parent,label,icon,run,key){const node=document.createElement('mf-icon-button');node.setAttribute('aria-label',label);node.setAttribute('icon',icon);node.setAttribute('size','sm');node.setAttribute('variant','ghost');node.addEventListener('click',run);parent.append(node);if(key){node.toggle=true;actions.push({node,key});}return node;}
 function select(parent,label,values,initial,run){const node=document.createElement('mf-select');node.setAttribute('aria-label',label);node.setAttribute('size','sm');node.style.width='120px';node.options=values.map(value=>({value:String(value),text:String(value)}));node.value=String(initial);node.addEventListener('change',event=>run(event.detail.value));parent.append(node);return node;}
 const history=group('History');
 const undo=button(history,'Undo','undo',()=>{if(past.length){future.unshift(format);format=past.pop();render();}});
 const redo=button(history,'Redo','redo',()=>{if(future.length){past.push(format);format=future.shift();render();}});
 separator();const zoom=group('Zoom');select(zoom,'Zoom',[50,75,100,125,150],100,value=>slide.style.zoom=Number(value)/100);
 separator();const fonts=group('Font');const font=select(fonts,'Font family',['Google Sans Flex','Vazirmatn Soft','Google Sans Code'],format.font,font=>change({font}));
 const size=document.createElement('mf-text-field');size.setAttribute('type','number');size.setAttribute('aria-label','Font size');size.setAttribute('size','sm');size.setAttribute('min','8');size.setAttribute('max','96');size.style.width='72px';size.value='28';size.addEventListener('input',event=>{const number=Number(event.target.value);if(number>=8&&number<=96)change({size:number});});fonts.append(size);
 separator();const styles=group('Text style');for(const [key,label,icon] of [['bold','Bold','format_bold'],['italic','Italic','format_italic'],['underline','Underline','format_underlined']])button(styles,label,icon,()=>change({[key]:!format[key]}),key);
 separator();const alignment=group('Alignment');for(const [align,icon] of [['start','format_align_left'],['center','format_align_center'],['end','format_align_right']])button(alignment,'Align '+align,icon,()=>change({align}),align);
 text.addEventListener('input',()=>change({text:text.value}));
 function render(){text.value=format.text;Object.assign(text.style,{fontFamily:format.font,fontSize:format.size+'px',fontWeight:format.bold?'800':'400',fontStyle:format.italic?'italic':'normal',textDecoration:format.underline?'underline':'none',textAlign:format.align});undo.toggleAttribute('disabled',!past.length);redo.toggleAttribute('disabled',!future.length);for(const {node,key} of actions){node.selected=key===format.align||format[key]===true;}font.value=format.font;size.value=String(format.size);}
 await toolbar.updateComplete;render();
</script>`;
}

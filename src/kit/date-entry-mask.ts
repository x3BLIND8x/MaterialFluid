import type {InputHTMLAttributes} from 'react';
import {latinDigits,localizeDigits} from './numerals';
/** Shared numeric date/time slots; named-month formats retain text entry. */
export function dateEntryPattern(format:string){
 if(/MMM|(^|[^MD])[MD](?=$|[^MD])/.test(format))return null;
 const slots:number[]=[];let mask='',cursor=0;const tokens=/YYYY|YY|MM|DD|HH|hh|mm|ss|M|D/g;
 for(const match of format.matchAll(tokens)){mask+=format.slice(cursor,match.index);const count=match[0]==='YYYY'?4:2;for(let i=0;i<count;i++){slots.push(mask.length);mask+='-';}cursor=match.index!+match[0].length;}
 mask+=format.slice(cursor);return slots.length?{mask,slots}:null;
}
export function editDateEntry(value:string,format:string,start:number,end:number,text:string,action='insert'){
 const pattern=dateEntryPattern(format);if(!pattern)return {value,caret:start};
 const {mask,slots}=pattern,source=latinDigits(value),chars=mask.split('');
 for(const position of slots)if(/\d/.test(source[position]??''))chars[position]=source[position];
 for(const position of slots)if(position>=start&&position<end)chars[position]='-';
 let caret=start;
 if(action==='backspace'&&start===end){const previous=slots.filter(position=>position<start).at(-1);if(previous!==undefined){chars[previous]='-';caret=previous;}}
 else if(action==='delete'&&start===end){const next=slots.find(position=>position>=start);if(next!==undefined){chars[next]='-';caret=next;}}
 else if(action==='insert')for(const digit of latinDigits(text).replace(/\D/g,'')){const next=slots.find(position=>position>=caret);if(next===undefined)break;chars[next]=digit;caret=slots.find(position=>position>next)??mask.length;}
 return {value:chars.join(''),caret};
}
const selectionGestures=new WeakMap<HTMLInputElement,{x:number;y:number;dragged:boolean;firstEmptyFocus:boolean}>();
export function dateEntryProps(value:string,format:string,onValue:(value:string)=>void,locale:string):Pick<InputHTMLAttributes<HTMLInputElement>,"inputMode"|"dir"|"placeholder"|"onFocus"|"onKeyDown"|"onClick"|"onPaste"|"onBeforeInput"|"onChange"|"onPointerDown"|"onPointerMove"|"onPointerCancel">{
 const pattern=dateEntryPattern(format);if(!pattern)return {onChange:event=>onValue(event.currentTarget.value)};
 const update=(input:HTMLInputElement,text:string,action='insert')=>{if(action==='insert'&&!/\d/.test(latinDigits(text)))return;const next=editDateEntry(input.value||pattern.mask,format,input.selectionStart??0,input.selectionEnd??0,text,action);const display=localizeDigits(next.value,locale.startsWith('fa')?'fa':'en');input.value=display;onValue(display);input.setSelectionRange(next.caret,next.caret);};
 return {inputMode:'numeric',dir:'ltr',placeholder:pattern.mask,
 onPointerDown:event=>{selectionGestures.set(event.currentTarget,{x:event.clientX,y:event.clientY,dragged:false,firstEmptyFocus:document.activeElement!==event.currentTarget&&!/\d/.test(latinDigits(event.currentTarget.value))});},
 onPointerMove:event=>{const gesture=selectionGestures.get(event.currentTarget);if(gesture&&event.buttons&&Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)>4)gesture.dragged=true;},
 onPointerCancel:event=>{selectionGestures.delete(event.currentTarget);},
 onFocus:event=>{if(!event.currentTarget.readOnly&&!value){const input=event.currentTarget;input.value=pattern.mask;onValue(pattern.mask);input.setSelectionRange(0,0);}},
 onKeyDown:event=>{if(event.currentTarget.readOnly||event.ctrlKey||event.metaKey||event.altKey)return;if(event.key==='Backspace'||event.key==='Delete'){event.preventDefault();update(event.currentTarget,'',event.key==='Backspace'?'backspace':'delete');}else if(/^\d$/.test(latinDigits(event.key))){event.preventDefault();update(event.currentTarget,event.key);}else if(event.key.length===1)event.preventDefault();},
 onClick:event=>{
 const input=event.currentTarget,gesture=selectionGestures.get(input);selectionGestures.delete(input);if(input.readOnly||event.detail>1||event.shiftKey||gesture?.dragged)return;
 if(gesture?.firstEmptyFocus){input.setSelectionRange(0,0);return;}
 const bounds=input.getBoundingClientRect(),css=getComputedStyle(input),mirror=input.ownerDocument.createElement('span');
 mirror.style.cssText='position:fixed;white-space:pre;visibility:hidden;pointer-events:none';
 for(const property of ['font-family','font-size','font-weight','font-style','font-stretch','font-variation-settings','font-feature-settings','font-variant-numeric','letter-spacing','direction'])mirror.style.setProperty(property,css.getPropertyValue(property));
 const text=input.value||pattern.mask;mirror.textContent=text;input.ownerDocument.body.append(mirror);
 const measured=mirror.getBoundingClientRect(),paddingLeft=parseFloat(css.paddingLeft)||0,paddingRight=parseFloat(css.paddingRight)||0;
 const contentWidth=input.clientWidth-paddingLeft-paddingRight,align=css.textAlign;
 const offset=align==='center'?(contentWidth-measured.width)/2:align==='right'||align==='end'&&css.direction==='ltr'||align==='start'&&css.direction==='rtl'?contentWidth-measured.width:0;
 const scale=bounds.width/input.offsetWidth||1,x=(event.clientX-bounds.left)/scale-(parseFloat(css.borderLeftWidth)||0)-paddingLeft-offset+input.scrollLeft;
 let position=-1;const range=input.ownerDocument.createRange();
 for(let i=0;i<text.length;i++){range.setStart(mirror.firstChild!,i);range.setEnd(mirror.firstChild!,i+1);const box=range.getBoundingClientRect();if(x>=box.left-measured.left&&x<box.right-measured.left){position=i;break;}}
 mirror.remove();
 if(position>=0&&!pattern.slots.includes(position))return;
 if(position<0){const empty=pattern.slots.find(index=>!/[0-9]/.test(latinDigits(text[index]??'')))??pattern.mask.length;input.setSelectionRange(empty,empty);return;}
 let start=position,end=position+1;while(pattern.slots.includes(start-1))start--;while(pattern.slots.includes(end))end++;input.setSelectionRange(start,end);
 },
 onPaste:event=>{if(event.currentTarget.readOnly)return;event.preventDefault();update(event.currentTarget,event.clipboardData.getData('text'));},
 onBeforeInput:event=>{const inputEvent=event.nativeEvent as InputEvent;if(event.currentTarget.readOnly||!inputEvent.data||!event.cancelable)return;event.preventDefault();update(event.currentTarget,inputEvent.data);},
 onChange:event=>{
 const input=event.currentTarget,native=event.nativeEvent as InputEvent,caret=input.selectionStart??input.value.length;
 let next;
 if(native.data){
  const start=Math.max(0,caret-native.data.length),removed=Math.max(0,(value||pattern.mask).length+native.data.length-input.value.length);
  next=editDateEntry(value||pattern.mask,format,start,start+removed,native.data);
 }else if(native.inputType?.startsWith('delete')){
  next=editDateEntry(value||pattern.mask,format,caret,caret+Math.max(1,(value||pattern.mask).length-input.value.length),'','delete');
 }else{
  const numbers=latinDigits(input.value).replace(/\D/g,'');
  next=editDateEntry(pattern.mask,format,0,pattern.mask.length,numbers);
  next.caret=pattern.slots[latinDigits(input.value.slice(0,caret)).replace(/\D/g,'').length]??pattern.mask.length;
 }
 const display=localizeDigits(next.value,locale.startsWith('fa')?'fa':'en');input.value=display;onValue(display);input.setSelectionRange(next.caret,next.caret);
 },
 };
}

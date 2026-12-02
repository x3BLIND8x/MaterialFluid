import {forwardRef,useEffect,useState,type CSSProperties} from 'react';
import {Toolbar,ToolbarGroup,ToolbarSeparator,type ToolbarProps,type ToolbarHandle} from '../../../src/kit/toolbar';
import {Button,IconButton} from '../../../src/kit/controls';
import {TextField} from '../../../src/kit/forms';
import {Menu} from '../../../src/kit/menu';
import {registerMaterialIcons,type IconName} from '../../../src/kit/icons';
import {toolbarEditorIcons} from './toolbar-editor-icons';
registerMaterialIcons(toolbarEditorIcons);
import './toolbar-editor.css';

interface Format {font:string;size:number;bold:boolean;italic:boolean;underline:boolean;align:'start'|'center'|'end';text:string;}
const ToolbarEditor=forwardRef<HTMLDivElement|ToolbarHandle,ToolbarProps&{fa?:boolean}>(function ToolbarEditor({fa=false,...props},ref){
 const t=(en:string,per:string)=>fa?per:en;
 const [history,setHistory]=useState<{past:Format[];present:Format;future:Format[]}>({past:[],present:{font:'Google Sans Flex',size:28,bold:false,italic:false,underline:false,align:'start',text:t('Make your ideas clear.','ایده‌های خود را روشن بیان کنید.')},future:[]});
 const [zoom,setZoom]=useState(100),format=history.present;
 useEffect(()=>{setHistory(current=>{
  const sample=['Make your ideas clear.','ایده‌های خود را روشن بیان کنید.'];
  return sample.includes(current.present.text)?{...current,present:{...current.present,text:sample[fa?1:0],font:current.present.font==='Google Sans Flex'||current.present.font==='Vazirmatn Soft'?(fa?'Vazirmatn Soft':'Google Sans Flex'):current.present.font}}:current;
 });},[fa]);
 const digits=(value:number)=>new Intl.NumberFormat(fa?'fa':'en',{useGrouping:false}).format(value);
 const change=(patch:Partial<Format>)=>setHistory(current=>({past:[...current.past.slice(-49),current.present],present:{...current.present,...patch},future:[]}));
 const undo=()=>setHistory(current=>current.past.length?{past:current.past.slice(0,-1),present:current.past.at(-1)!,future:[current.present,...current.future]}:current);
 const redo=()=>setHistory(current=>current.future.length?{past:[...current.past,current.present],present:current.future[0],future:current.future.slice(1)}:current);
 const dropdown=(label:string,text:string,options:{id:string;text:string;onClick:()=>void}[])=><Menu ariaLabel={label} trigger={<Button size="sm" variant="ghost" ariaLabel={label} icon="chevron-down" iconPosition="end">{text}</Button>} items={options}/>;
 const toggle=(key:'bold'|'italic'|'underline',label:string,icon:IconName)=><IconButton size="sm" variant="ghost" ariaLabel={label} title={label} icon={icon} toggle selected={format[key]} onSelectedChange={value=>change({[key]:value})}/>;
 const textStyle:CSSProperties={fontFamily:format.font,fontSize:format.size,fontWeight:format.bold?800:400,fontStyle:format.italic?'italic':'normal',textDecoration:format.underline?'underline':'none',textAlign:format.align};
 return <div className="toolbar-editor">
  <Toolbar size="sm" {...props} ref={ref} className="toolbar-editor-tools" ariaLabel={props.ariaLabel??t('Slide editing','ویرایش اسلاید')}>
   <ToolbarGroup aria-label={t('History','تاریخچه')}>
    <IconButton size="sm" variant="ghost" icon="undo" ariaLabel={t('Undo','واگرد')} title={t('Undo','واگرد')} disabled={!history.past.length} onClick={undo}/>
    <IconButton size="sm" variant="ghost" icon="redo" ariaLabel={t('Redo','ازنو')} title={t('Redo','ازنو')} disabled={!history.future.length} onClick={redo}/>
   </ToolbarGroup><ToolbarSeparator/>
   <ToolbarGroup aria-label={t('Zoom','بزرگ‌نمایی')}>{dropdown(t('Zoom','بزرگ‌نمایی'),`${digits(zoom)}%`,[50,75,100,125,150].map(value=>({id:String(value),text:`${digits(value)}%`,onClick:()=>setZoom(value)})))}</ToolbarGroup><ToolbarSeparator/>
   <ToolbarGroup aria-label={t('Font','قلم')}>
    {dropdown(t('Font family','خانواده قلم'),format.font==='Google Sans Flex'?'Google Sans Flex':format.font==='Vazirmatn Soft'?'Vazirmatn Soft':'Monospace',['Google Sans Flex','Vazirmatn Soft','Google Sans Code'].map(font=>({id:font,text:font.replace(' Variable','').replace(' RD',''),onClick:()=>change({font})})))}
    <TextField className="toolbar-editor-size" size="sm" type="number" ariaLabel={t('Font size','اندازه قلم')} min={8} max={96} value={String(format.size)} onChange={event=>{const size=Number(event.currentTarget.value);if(size>=8&&size<=96)change({size});}}/>
   </ToolbarGroup><ToolbarSeparator/>
   <ToolbarGroup aria-label={t('Text style','سبک متن')}>
    {toggle('bold',t('Bold','پررنگ'),'format_bold')}{toggle('italic',t('Italic','کج'),'format_italic')}{toggle('underline',t('Underline','زیرخط'),'format_underlined')}
   </ToolbarGroup><ToolbarSeparator/>
   <ToolbarGroup aria-label={t('Alignment','تراز')}>
    {(['start','center','end'] as const).map((align,index)=><IconButton key={align} size="sm" variant="ghost" icon={(['format_align_left','format_align_center','format_align_right'] as const)[fa?2-index:index]} ariaLabel={t(['Align start','Align center','Align end'][index],['تراز آغاز','تراز وسط','تراز پایان'][index])} toggle selected={format.align===align} onSelectedChange={()=>change({align})}/>)}
   </ToolbarGroup>
  </Toolbar>
  <div className="toolbar-editor-workspace"><div className="toolbar-editor-slide" style={{zoom:zoom/100}}>
   <TextField type="multiline" labelPosition="none" className="toolbar-editor-text" aria-label={t('Slide text','متن اسلاید')} spellCheck={false} style={textStyle} value={format.text} onChange={event=>change({text:event.currentTarget.value})}/>
  </div></div>
 </div>;
});
export default ToolbarEditor;

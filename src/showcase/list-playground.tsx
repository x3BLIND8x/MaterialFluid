import {lazy,Suspense,useId,useRef} from 'react';
import {List} from '../kit/list';
import type {ListItemData,ListSlot} from '../kit/list-types';
import {Avatar} from '../kit/surfaces';
import {Checkbox,Switch,Radios,IconButton} from '../kit/controls';
import {TextField} from '../kit/forms';
import {Choice} from './foundations/frame';
import {applyListPreset,listPresets,localizeList,normalizeListExample,type ListExample} from './list-playground-model';
const IconPicker=lazy(()=>import('./icon-picker').then(module=>({default:module.IconPicker})));
export default function ListPlayground({value:input,onChange,fa}:{value:ListExample;onChange:(value:ListExample)=>void;fa:boolean}){
 const value=localizeList(input,fa),draft=useRef(input);draft.current=input;const radioName=useId(),t=(en:string,per:string)=>fa?per:en;
 const update=(patch:Partial<ListExample>,custom=true)=>{draft.current=normalizeListExample({...draft.current,...patch,...(custom?{preset:'custom'}:{})});onChange(draft.current);};
 const choice=<K extends keyof ListExample>(key:K,label:string,options:string[])=> <Choice label={label} value={String(value[key])} onValueChange={next=>update({[key]:key==='lines'?Number(next):next} as Partial<ListExample>)} options={options.map(option=>({value:option,label:option}))}/>;
 const field=(key:'subheader'|'supportingText'|'overline'|'ariaLabel'|'mediaSrc',label:string)=><TextField label={label} value={value[key]} onChange={event=>update({[key]:event.currentTarget.value})}/>;
 const items:ListItemData[]=[];
 if(value.subheader)items.push({kind:'subheader',headline:value.subheader});
 value.headlines.forEach((headline,index)=>{
 const id=String(index),disabled=value.disabledLast&&index===value.headlines.length-1,checked=value.selected.includes(id);
 const setChecked=(next:boolean)=>{const selected=draft.current.selected;update({selected:next?value.selection==='single'?[id]:[...new Set([...selected,id])]:selected.filter(item=>item!==id)},false);};
 const leading:ListSlot|undefined=value.leading==='none'?undefined:{type:value.leading,content:value.leading==='icon'?value.leadingIcon:value.leading==='avatar'?<Avatar name={headline}/>:value.leading==='video'?<img src={value.mediaSrc} alt=""/>:value.mediaSrc};
 let trailing:ListSlot|undefined=value.trailing==='none'?undefined:{type:value.trailing==='icon'?'icon':'text',content:value.trailing==='icon'?value.trailingIcon:'09:41'};
 if(value.trailing==='checkbox')trailing={type:'control',content:<Checkbox checked={checked} disabled={disabled} ariaLabel={headline} onCheckedChange={next=>setChecked(next===true)}/>};
 if(value.trailing==='switch')trailing={type:'control',content:<Switch checked={checked} disabled={disabled} ariaLabel={headline} onCheckedChange={next=>setChecked(next===true)}/>};
 if(value.trailing==='radio')trailing={type:'control',content:<Radios name={radioName} value={value.selected[0]??''} options={[{value:id,label:'',ariaLabel:headline,disabled}]} onValueChange={next=>update({selected:next?[next]:[]},false)}/>};
 if(value.trailing==='button')trailing={type:'custom',content:<IconButton icon={value.trailingIcon} ariaLabel={t('More: ','بیشتر: ')+headline} disabled={disabled}/>};
 items.push({id,headline,lines:value.lines,supportingText:value.lines>1?value.supportingText:undefined,overline:value.lines===3?value.overline:undefined,leading,trailing,disabled});
 if(value.dividers!=='none'&&index<value.headlines.length-1)items.push({kind:'divider',inset:value.dividers==='inset'});
 });
 return <section id="examples"><h2 className="mf-sr-only">{t('Live preview','پیش‌نمایش زنده')}</h2><div className="live-stage"><div className="showcase-canvas"><div className="demo-primary list-preview" style={{width:'100%',maxWidth:520}}><List items={items} ariaLabel={value.ariaLabel} variant={value.variant} selection={value.selection} values={value.selected} onSelectionChange={({values})=>update({selected:values},false)}/></div></div></div>
 <div className="button-configuration"><section id="example-presets"><h2>{t('Example Presets','نمونه‌های آماده')}</h2><Choice label={t('Example Presets','نمونه‌های آماده')} value={value.preset} onValueChange={preset=>onChange(applyListPreset(preset))} options={listPresets.map(preset=>({value:preset,label:preset}))}/></section>
 <section id="list-appearance"><h2>{t('Appearance','ظاهر')}</h2>{choice('variant',t('Variant','گونه'),['standard','segmented'])}{choice('lines',t('Lines','تعداد خطوط'),['1','2','3'])}{value.variant==='standard'&&choice('dividers',t('Dividers','جداکننده‌ها'),['none','full','inset'])}</section>
 <section id="list-content"><h2>{t('Content','محتوا')}</h2>{field('ariaLabel',t('Accessible name','نام دسترس‌پذیر'))}{field('subheader',t('Subheader','عنوان گروه'))}{value.headlines.map((headline,index)=><TextField key={index} label={t('Headline ','عنوان ')+(index+1)} value={headline} onChange={event=>update({headlines:draft.current.headlines.map((old,item)=>item===index?event.currentTarget.value:old)})}/>)}{value.lines>1&&field('supportingText',t('Supporting text','متن پشتیبان'))}{value.lines===3&&field('overline',t('Overline','متن بالای عنوان'))}{choice('leading',t('Leading content','محتوای آغازین'),['none','icon','avatar','image','video'])}{value.leading==='icon'&&<Suspense fallback={null}><IconPicker value={value.leadingIcon} onChange={leadingIcon=>update({leadingIcon})} fa={fa}/></Suspense>}{['image','video'].includes(value.leading)&&field('mediaSrc',t('Media URL','نشانی رسانه'))}{choice('trailing',t('Trailing content','محتوای پایانی'),['none','icon','text','checkbox','radio','switch','button'])}{['icon','button'].includes(value.trailing)&&<Suspense fallback={null}><IconPicker value={value.trailingIcon} onChange={trailingIcon=>update({trailingIcon})} fa={fa}/></Suspense>}</section>
 <section id="list-behavior"><h2>{t('Behavior','رفتار')}</h2>{choice('selection',t('Selection','انتخاب'),value.trailing==='radio'?['single']:['checkbox','switch'].includes(value.trailing)?['single','multiple']:['none','single','multiple'])}<Switch label={t('Disable last item','غیرفعال کردن آخرین مورد')} checked={value.disabledLast} onCheckedChange={disabledLast=>update({disabledLast})}/></section></div></section>;
}

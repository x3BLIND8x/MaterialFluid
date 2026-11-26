import {lazy,Suspense,useEffect,useState} from 'react';
import {NavigationDrawer} from '../kit/navigation-drawer';
import {Button,Switch} from '../kit/controls';
import {TextField,NumberField} from '../kit/forms';
import {Choice} from './foundations/frame';
import {loadIconChoices} from './icon-picker';
import {materialIcons as coreIcons} from '../kit/icon-map';
import {applyDrawerPreset,drawerPresets,drawerItems,localizeDrawer,type DrawerExample,type DrawerExampleItem} from './navigation-drawer-playground-model';
const IconPicker=lazy(()=>import('./icon-picker').then(module=>({default:module.IconPicker})));
export default function NavigationDrawerPlayground({value:input,onChange,fa}:{value:DrawerExample;onChange:(value:DrawerExample)=>void;fa:boolean}){
  const value=localizeDrawer(input,fa),t=(en:string,per:string)=>fa?per:en;
  const update=(patch:Partial<DrawerExample>)=>onChange({...input,...patch,preset:'custom'});
  const patchItem=(index:number,patch:Partial<DrawerExampleItem>)=>update({items:input.items.map((item,at)=>at===index?{...item,...patch}:item)});
  const [iconsReady,setIconsReady]=useState(false),[iconError,setIconError]=useState(false);
  useEffect(()=>{if(iconsReady||value.items.every(item=>[item.icon,item.selectedIcon].every(name=>!name||coreIcons[name])))return;let live=true;void loadIconChoices().then(()=>{if(live)setIconsReady(true);}).catch(()=>{if(live)setIconError(true);});return()=>{live=false;};},[value.items,iconsReady]);
  const presets:Record<string,[string,string]>={standard:['Standard','استاندارد'],modal:['Modal','پنجره‌ای'],end:['End edge','لبه پایان'],dense:['Dense','فشرده'],badges:['Badges','نشان‌ها'],sections:['Sections','بخش‌ها'],disabled:['Disabled destination','مقصد غیرفعال']};
  const icon=(label:string,selected:string,change:(icon:string)=>void)=><fieldset className="foundation-control-group"><legend>{label}</legend><Suspense fallback={null}><IconPicker value={selected} onChange={change} fa={fa}/></Suspense></fieldset>;
  return <section id="examples">
    <div className="demo-stack navigation-drawer-preview">
      <div className="demo-actions"><Button variant="ghost" onClick={()=>onChange({...input,open:true})}>{t('Open navigation','باز کردن پیمایش')}</Button><Button variant="ghost" disabled={!value.open} onClick={()=>onChange({...input,open:false})}>{t('Close navigation','بستن پیمایش')}</Button></div>
      <div style={{display:'flex',justifyContent:value.position==='end'?'flex-end':'flex-start',width:'100%',minHeight:200}}>
        <NavigationDrawer items={drawerItems(value)} value={value.value||null} open={value.open} onValueChange={selected=>onChange({...input,value:selected})} onOpenChange={open=>onChange({...input,open})} variant={value.variant} position={value.position} width={value.width} dense={value.dense} size={value.size} dismissible={value.dismissible} headline={value.headline} ariaLabel={value.ariaLabel}/>
      </div>
    </div>
    <div className="button-configuration">
      <section id="example-presets"><h2>{t('Example Presets','نمونه‌های آماده')}</h2><Choice label={t('Example Presets','نمونه‌های آماده')} value={value.preset} onValueChange={preset=>onChange(applyDrawerPreset(preset))} options={drawerPresets.map(preset=>({value:preset,label:presets[preset][fa?1:0]}))}/></section>
      <section id="drawer-appearance"><h2>{t('Appearance','ظاهر')}</h2>
        <Choice label={t('Variant','نوع')} value={value.variant} onValueChange={variant=>update({variant:variant as DrawerExample['variant'],open:variant==='standard'})} options={[{value:'standard',label:t('Standard','استاندارد')},{value:'modal',label:t('Modal','پنجره‌ای')}]}/>
        <Choice label={t('Position','جایگاه')} value={value.position} onValueChange={position=>update({position:position as DrawerExample['position']})} options={[{value:'start',label:t('Start','آغاز')},{value:'end',label:t('End','پایان')}]}/>
        <Choice label={t('Size','اندازه')} value={value.size} onValueChange={size=>update({size:size as DrawerExample['size']})} options={[{value:'sm',label:t('Small','کوچک')},{value:'md',label:t('Medium','متوسط')},{value:'lg',label:t('Large','بزرگ')}]}/>
        <NumberField label={t('Width','عرض')} value={value.width} min={200} max={640} step={8} onChange={event=>{const width=event.currentTarget.valueAsNumber;if(Number.isFinite(width))update({width});}}/>
        <Switch label={t('Dense','فشرده')} checked={value.dense} onCheckedChange={dense=>update({dense})}/>
      </section>
      <section id="drawer-content"><h2>{t('Content','محتوا')}</h2>
        <TextField label={t('Headline','عنوان')} value={value.headline} onChange={event=>update({headline:event.currentTarget.value})}/><TextField label={t('Accessible label','نام دسترس‌پذیر')} value={value.ariaLabel} onChange={event=>update({ariaLabel:event.currentTarget.value})}/>
        <Choice label={t('Selected','انتخاب‌شده')} value={value.value} onValueChange={selected=>update({value:selected})} options={[{value:'',label:t('None','هیچ‌کدام')},...value.items.filter(item=>item.type==='item').map(item=>({value:item.id,label:item.label||item.id,disabled:item.disabled}))]}/>
        {value.items.map((item,index)=><fieldset key={item.id} className="foundation-control-group"><legend>{item.label||t('Divider','جداکننده')}</legend>
          <Choice label={t('Item type','نوع گزینه')} value={item.type} onValueChange={type=>patchItem(index,{type:type as DrawerExampleItem['type']})} options={[{value:'item',label:t('Destination','مقصد')},{value:'section',label:t('Section label','عنوان بخش')},{value:'divider',label:t('Divider','جداکننده')}]}/>
          {item.type!=='divider'&&<TextField label={t('Label','عنوان گزینه')} value={item.label} onChange={event=>patchItem(index,{label:event.currentTarget.value})}/>}
          {item.type==='item'&&<><div className="button-configuration-fields">{icon(t('Icon','آیکون'),item.icon,icon=>patchItem(index,{icon}))}{icon(t('Selected icon (optional)','آیکون انتخابی (اختیاری)'),item.selectedIcon,selectedIcon=>patchItem(index,{selectedIcon}))}<TextField label={t('Badge','نشان')} value={item.badge} onChange={event=>patchItem(index,{badge:event.currentTarget.value})}/><Switch label={t('Disabled','غیرفعال')} checked={item.disabled} onCheckedChange={disabled=>patchItem(index,{disabled})}/></div></>}
          <Button variant="ghost" onClick={()=>update({items:input.items.filter((_,at)=>at!==index),value:input.value===item.id?'':input.value})}>{t('Remove item','حذف گزینه')}</Button>
        </fieldset>)}
        {iconError&&<p role="alert">{t('Icons could not load.','بارگیری آیکون ناموفق بود.')}</p>}
        <Button variant="ghost" onClick={()=>{const id=`destination-${Date.now()}`;update({items:[...input.items,{type:'item',id,label:t('Destination','مقصد'),icon:'home',selectedIcon:'',badge:'',disabled:false}]});}}>{t('Add item','افزودن گزینه')}</Button>
      </section>
      <section id="drawer-behavior"><h2>{t('Behavior','رفتار')}</h2><Switch label={t('Open','باز')} checked={value.open} onCheckedChange={open=>update({open})}/><Switch label={t('Dismissible','قابل بستن')} checked={value.dismissible} onCheckedChange={dismissible=>update({dismissible})}/></section>
    </div>
  </section>;
}

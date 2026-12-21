import { useEffect, useRef, useState } from 'react';
import { Button, IconButton, Slider, ToggleGroup } from './controls';
import { AnimatedIcon } from './icons';
import { TextField } from './forms';
import { Menu } from './menu';
import { useMaterialFluid } from './provider';
import './color-picker.css';

function hexChannels(hex: string) {
  return [1,3,5].map(index => Number.parseInt(hex.slice(index,index+2),16));
}

function hslChannels(hex: string) {
  const [red,green,blue] = hexChannels(hex).map(channel => channel / 255);
  const max = Math.max(red,green,blue), min = Math.min(red,green,blue);
  const chroma = max - min, lightness = (max + min) / 2;
  if (!chroma) return [0,0,lightness * 100];
  const sector = max === red ? (green - blue) / chroma : max === green ? 2 + (blue - red) / chroma : 4 + (red - green) / chroma;
  return [(sector * 60 + 360) % 360, 100 * chroma / (1 - Math.abs(2 * lightness - 1)), lightness * 100];
}

function colorHex(channels: number[]) {
  return '#' + channels.map(channel => Math.round(channel).toString(16).padStart(2,'0')).join('');
}

function hslHex(hue: number, saturation: number, lightness: number) {
  const light = lightness / 100;
  const amplitude = saturation / 100 * Math.min(light,1-light);
  return colorHex([0,8,4].map(offset => {
    const sector = (offset + hue / 30) % 12;
    return 255 * (light - amplitude * Math.max(-1,Math.min(sector-3,9-sector,1)));
  }));
}

export interface ColorPickerProps {
  defaultValue?: string;
  onValueChange?: (color: string) => void;
  label?: string;
  presentation?: 'popover' | 'button' | 'field';
  menuAppearance?: 'neutral' | 'surface' | 'filled' | 'tonal';
  labelPlacement?: 'top' | 'inside';
  floatingLabel?: boolean;
  className?: string;
  fieldAppearance?: "neutral" | "surface" | "outlined";
  background?: 'white' | 'light' | 'dark';
  alpha?: boolean;
  palette?: boolean;
  contrast?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
}

export function ColorPicker({ defaultValue = '#eedd96', onValueChange, label: providedLabel, ...options }: ColorPickerProps) {
  const { locale, reducedMotion, motion: motionMode } = useMaterialFluid();
  const fa = locale === 'fa';
  const initialValue = /^#[a-f0-9]{6}(?:[a-f0-9]{2})?$/i.test(defaultValue) ? defaultValue : '#eedd96';
  const t = (en: string, persian: string) => fa ? persian : en;
  const fieldAnchor = useRef<HTMLDivElement>(null);
  const fieldInput = useRef<HTMLInputElement>(null);
  const [hex, setHex] = useState(initialValue.slice(0,7));
  const [neutralHue, setNeutralHue] = useState(0);
  const [alpha, setAlpha] = useState(() => initialValue.length === 9 ? Math.round(parseInt(initialValue.slice(7),16)*100/255) : 100);
  const [invalid, setInvalid] = useState(false);
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<'hex'|'rgb'|'hsl'>('hex');
  const [draft, setDraft] = useState<string>();
  const [fieldDraft, setFieldDraft] = useState<string>();
  const [fieldInvalid, setFieldInvalid] = useState(false);
  const [saved, setSaved] = useState<string>();
  const [planePointer, setPlanePointer] = useState<{x:number;y:number} | null>(null);
  const [changingFormat, setChangingFormat] = useState(false);
  const formatTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(formatTimer.current), []);
  const safe = /^#[a-f0-9]{6}$/i.test(hex) ? hex : '#eedd96';
  const label = providedLabel ?? t('Choose color','انتخاب رنگ');
  const disabled = options.disabled === true;
  const readOnly = options.readOnly === true;
  const value = options.alpha === true ? safe + Math.round(255 * alpha / 100).toString(16).padStart(2,'0') : safe;
  const [decodedHue,saturation,lightness] = hslChannels(safe);
  const hue = saturation ? decodedHue : neutralHue;
  const rgb = hexChannels(safe);
  const max = Math.max(...rgb), min = Math.min(...rgb);
  const planeColor = (x:number,y:number) => {
    const chroma = x * y;
    const lightness = y - chroma / 2;
    const saturation = lightness === 0 || lightness === 1 ? 0 : chroma / (1 - Math.abs(2 * lightness - 1));
    return hslHex(hue,saturation*100,lightness*100);
  };
  const colorText = format === 'hex' ? safe : format === 'rgb' ? hexChannels(safe).join(', ') : [hue,saturation,lightness].map(Math.round).join(', ');
  const applyColor = (next: string) => {
    setHex(next);
    const [nextHue,nextSaturation] = hslChannels(next);
    if(nextSaturation) setNeutralHue(nextHue);
    setInvalid(false);
  };
  const changeText = (next: string) => {
    setDraft(next);
    const parts = next.trim().split(/[,\s]+/).map(Number);
    const limits = format === 'rgb' ? [255,255,255] : [360,100,100];
    const valid = format === 'hex' ? /^#[a-f0-9]{6}$/i.test(next)
      : next.trim() !== '' && parts.length === 3 && parts.every((part,index) => part >= 0 && part <= limits[index]);
    setInvalid(!valid);
    if(valid) applyColor(format === 'hex' ? next : format === 'rgb' ? colorHex(parts) : hslHex(parts[0],parts[1],parts[2]));
  };
  const panel = <div className="mf-color-picker-panel">
    <div className="mf-color-picker-editor" dir="ltr">
      <div className="mf-color-picker-plane" data-dragging={planePointer !== null || undefined} aria-hidden="true"
        style={{'--mf-picker-hue':`hsl(${hue} 100% 50%)`,'--mf-picker-alpha':options.alpha ? alpha/100 : 1} as React.CSSProperties}
        onPointerDown={event => {
          if(disabled || readOnly || event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          const rect = event.currentTarget.getBoundingClientRect();
          const x=Math.min(1,Math.max(0,(event.clientX-rect.left)/rect.width)), y=Math.min(1,Math.max(0,(event.clientY-rect.top)/rect.height));
          setPlanePointer({x,y});setDraft(undefined);applyColor(planeColor(x,1-y));
        }}
        onPointerMove={event => {
          if(disabled || readOnly || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const rect = event.currentTarget.getBoundingClientRect();
          const clamp = (value: number) => Math.min(1,Math.max(0,value));
          const x=clamp((event.clientX-rect.left)/rect.width), y=clamp((event.clientY-rect.top)/rect.height);
          setPlanePointer({x,y});applyColor(planeColor(x,1-y));
        }} onPointerUp={()=>setPlanePointer(null)} onPointerCancel={()=>setPlanePointer(null)} onLostPointerCapture={()=>setPlanePointer(null)}>
        <span style={{left:`clamp(9px, ${planePointer ? planePointer.x*100 : max ? 100*(max-min)/max : 0}%, calc(100% - 9px))`,top:`clamp(9px, ${planePointer ? planePointer.y*100 : 100*(1-max/255)}%, calc(100% - 9px))`,background:value}}/>
      </div>
      <div className="mf-color-picker-channels" data-format-transition={changingFormat || undefined}>
      {[0,1,2].map(index => {
        const rgbMode=format === 'rgb', labels=rgbMode ? [['Red','قرمز'],['Green','سبز'],['Blue','آبی']] : [['Hue','فام'],['Saturation','اشباع'],['Lightness','روشنایی']];
        const current=rgbMode ? rgb[index] : [hue,saturation,lightness][index];
        return <Slider key={index} label={t(labels[index][0],labels[index][1])} value={Math.round(current)} min={0} max={rgbMode ? 255 : index === 0 ? 359 : 100} disabled={disabled || readOnly}
          onValueChange={value => { setDraft(undefined);if(rgbMode){const channels=[...rgb];channels[index]=value;applyColor(colorHex(channels));}else {const channels=[hue,saturation,lightness];channels[index]=value;if(index===0)setNeutralHue(value);applyColor(hslHex(channels[0],channels[1],channels[2]));} }}/>;
      })}
      </div>
    </div>
    <ToggleGroup size="sm" className="mf-color-picker-format" equalWidth label={t('Color format','قالب رنگ')} value={format} required
      options={[{value:'hex',label:'HEX'},{value:'rgb',label:'RGB'},{value:'hsl',label:'HSL'}]}
      onValueChange={value => { if (!reducedMotion && motionMode === 'expressive' && (value === 'rgb') !== (format === 'rgb')) { setChangingFormat(true);clearTimeout(formatTimer.current);formatTimer.current=setTimeout(()=>setChangingFormat(false),300); } setFormat(value as typeof format); setDraft(undefined); setInvalid(false); }}/>
    <TextField size="sm" label={format.toUpperCase()} className="mf-field-separated-pills mf-color-picker-text" dir="ltr" value={draft ?? colorText} disabled={disabled} readOnly={readOnly} error={invalid ? t("Enter a valid color.", "رنگ معتبر وارد کنید.") : undefined} onChange={event => changeText(event.target.value)}/>
    {options.alpha === true && <Slider label={t('Opacity','شفافیت')} value={alpha} min={0} max={100} disabled={disabled || readOnly} onValueChange={setAlpha}/>}
    {options.palette === true && <div className="mf-color-picker-swatches">
      {[90,70,50,30,10].map(amount => <Button key={amount} variant="outlined" size="xs"
        style={{background:hslHex(hue,saturation,amount),color:amount >= 50 ? '#161616' : '#fff'}}
        onClick={() => { setDraft(undefined);applyColor(hslHex(hue,saturation,amount)); }}
        disabled={disabled || readOnly} ariaLabel={t(`Lightness ${amount}%`, `روشنایی ${amount.toLocaleString('fa')}٪`)}>{amount.toLocaleString(fa ? 'fa' : 'en')}%</Button>)}
    </div>}
    <Button size="sm" disabled={disabled || invalid || readOnly} onClick={() => { setSaved(value);onValueChange?.(value);setOpen(false); }}>{t('Save color','ذخیره رنگ')}</Button>
  </div>;
  const fieldPresentation = options.presentation === 'field';

  const trigger = <Button disabled={disabled} variant="outlined">{label}</Button>;
  const background = options.background === 'dark' ? '#171717' : options.background === 'light' ? 'var(--mf-surface-container-high)' : '#fff';
  return <div className="mf-color-picker">
    {fieldPresentation ? <>
      <TextField ref={fieldInput} controlRef={fieldAnchor} className={options.className} label={label} floatingLabel={options.floatingLabel} fieldAppearance={options.fieldAppearance ?? 'neutral'}
        value={fieldDraft ?? saved ?? value} readOnly={readOnly} disabled={disabled} error={fieldInvalid ? t('Enter a valid hex color.', 'کد رنگ معتبر وارد کنید.') : undefined}
        onChange={event => { const next = event.target.value; setFieldDraft(next); setFieldInvalid(false); }}
        onBlur={() => { if (fieldDraft === undefined) return; const next = fieldDraft.trim(); const valid = /^#[a-f0-9]{6}(?:[a-f0-9]{2})?$/i.test(next); setFieldInvalid(!valid); if (valid) { applyColor(next.slice(0,7)); if (options.alpha && next.length === 9) setAlpha(Math.round(parseInt(next.slice(7),16)*100/255)); setSaved(next); setFieldDraft(undefined); onValueChange?.(next); } }}
        trailing={<IconButton variant="ghost" size="sm" label={label} disabled={disabled || readOnly} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(current => !current)}><AnimatedIcon name="palette" /></IconButton>}
        leading={<span className="mf-color-picker-chip" aria-hidden="true"><span style={{background:value}}/></span>} />
      <Menu className="mf-color-picker-menu" menuAppearance={options.menuAppearance} open={open && !disabled} onOpenChange={setOpen} manualOpen anchor={fieldInput.current} positionTarget={fieldAnchor.current} content={panel}/>
    </> : <Menu className="mf-color-picker-menu" menuAppearance={options.menuAppearance} open={open && !disabled} onOpenChange={setOpen} trigger={trigger} content={panel}/>}
    {options.contrast === true && <span className="mf-color-picker-sample" style={{background,color:value}}>{t('Contrast preview','پیش‌نمایش کنتراست')}</span>}
    {!fieldPresentation && <output dir="ltr">{open ? value : saved ?? value}</output>}
  </div>;
}

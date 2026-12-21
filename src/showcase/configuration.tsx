import { useState } from 'react';
import { Button, Select, TextField, ToggleGroup } from '../kit';
import { IconPicker } from './icon-picker';
import { isSpatialChoice, SpatialChoices } from './spatial-controls';

export interface PropertyDescription { name: string; type: string; description: string[]; initial?: string }
type Control = { name: string; description: string[] } & (
  | { kind: 'choice'; values: string[] }
  | { kind: 'text' | 'number' | 'icon' }
);
const DEFAULT_VALUE = '__materialfluid_default__';

/** Only expose directly addressable, scalar properties from the documented API. */
export function configurationControls(properties: PropertyDescription[]): Control[] {
  const controls: Control[] = [];
  const seen = new Set<string>();
  for (const property of properties) {
    const { name, description } = property;
    if (!/^[a-zA-Z][\w]*$/.test(name) || seen.has(name) || ['ref', 'className', 'style', 'children'].includes(name)) continue;
    const type = property.type.trim();
    const base = type.replace(/\s*=.*$/, '').trim();
    let control: Control | undefined;
    if (base === 'icon') control = { name, description, kind: 'icon' };
    else if (base === 'boolean') control = { name, description, kind: 'choice', values: ['true', 'false'] };
    else if (name === 'minuteStep' && (base === 'number' || base === '1 | 5 | 15')) control = { name, description, kind: 'choice', values: ['1', '5', '15'] };
    else if (base === 'string') control = { name, description, kind: 'text' };
    else if (base === 'number') control = { name, description, kind: 'number' };
    else {
      const parts = base.split('|').map(part => part.trim().replace(/^['"]|['"]$/g, ''));
      if (parts.length >= 1 && parts.length <= 12 && parts.every(part => /^[a-z][a-z0-9-]*$/.test(part)) && !parts.some(part => ['string', 'number', 'boolean', 'undefined', 'null'].includes(part))) {
        control = { name, description, kind: 'choice', values: parts };
      }
    }
    if (control) { controls.push(control); seen.add(name); }
  }
  return controls;
}

export function ConfigurationControls({ properties, overrides, onChange, onPreset, fa, choiceOptions, accordionItems, navigationItems, tabItems, tableRows, carouselSlides, presetVariants }: {
  properties: PropertyDescription[];
  overrides: Record<string, unknown>;
  onChange: (name: string, value: unknown) => void;
  onPreset: (variant?: string) => void;
  fa: boolean;
  choiceOptions?: boolean;
  accordionItems?: boolean;
  navigationItems?: boolean;
  tabItems?: boolean;
  tableRows?: boolean;
  carouselSlides?: boolean;
  presetVariants?: string[];
}) {
  const [choices, setChoices] = useState("");
  const [choiceError, setChoiceError] = useState(false);
  const controls = configurationControls(properties);
  const variant = controls.find((control): control is Extract<Control, { kind:'choice' }> => control.name === 'variant' && control.kind === 'choice');
  const preferred = ['sidebar', 'floating', 'inset', 'filled', 'tonal', 'outlined', 'ghost'];
  const presetValues = variant ? presetVariants?.filter(value => variant.values.includes(value)) ?? [...variant.values].sort((a,b) => { const ai=preferred.indexOf(a),bi=preferred.indexOf(b); return (ai<0?99:ai)-(bi<0?99:bi); }).slice(0,3) : [];
  const category = (name:string) => /^(variant|fieldAppearance|size|color|tone|shape|orientation|align|alignment|density|position|placement|side|width|height|fullWidth|labelPosition|iconPosition|presentation|layout|type)$/i.test(name) ? 'appearance' : /^(text|label|title|headline|subtitle|description|message|caption|placeholder|hint|code|icon|selectedIcon|unselectedIcon|ariaLabel|progressLabel|loadingText|closeLabel|cancelText|confirmText|name)$/i.test(name) ? 'content' : 'behavior';
  const groups = [
    { id:'appearance', title:fa ? 'ظاهر' : 'Appearance' },
    { id:'content', title:fa ? 'محتوا' : 'Content' },
    { id:'behavior', title:fa ? 'رفتار' : 'Behavior' },
  ];
  const renderControl = (control:Control) => {
    const value = overrides[control.name];
    const initial = properties.find(property => property.name === control.name)?.initial;
    const description = control.description[fa ? 1 : 0];
    const label = control.name.replace(/[A-Z]/g, letter => ` ${letter.toLowerCase()}`).replace(/^./, letter => letter.toUpperCase());
    const options = control.kind === 'choice' ? [
      ...control.values.map(option => ({ value: option, label: option === 'true' ? (fa ? 'روشن' : 'On') : option === 'false' ? (fa ? 'خاموش' : 'Off') : option.replaceAll('-', ' ') })),
    ] : [];
    let input;
    if (control.kind === 'icon') input = <IconPicker label={label} showLabel={false} value={typeof value === 'string' ? value : undefined} onChange={next => onChange(control.name, next)} fa={fa}/>;
    else if (control.kind === 'choice' && ['variant', 'size', 'fieldAppearance'].includes(control.name)) {
      const selected = value === undefined ? initial ?? options[0]?.value ?? DEFAULT_VALUE : String(value);
      const sizeLabels: Record<string, string> = fa
        ? { xs: 'خیلی کوچک', sm: 'کوچک', md: 'متوسط', lg: 'بزرگ', xl: 'خیلی بزرگ' }
        : { xs: 'Extra small', sm: 'Small', md: 'Medium', lg: 'Large', xl: 'Extra large' };
      input = <div className="configuration-pills" role="group" aria-label={label}>
        {options.map(option => <Button key={option.value} size="sm" variant={selected === option.value ? 'filled' : 'outlined'} aria-pressed={selected === option.value} onClick={() => onChange(control.name, option.value === DEFAULT_VALUE || option.value === initial ? undefined : option.value)}>{control.name === 'size' && initial ? sizeLabels[option.value] : control.name === 'fieldAppearance' ? option.label.replace(/^./, letter => letter.toUpperCase()) : option.label}</Button>)}
      </div>;
    }
    else if (control.kind === 'choice' && isSpatialChoice(control.values)) input = <SpatialChoices label={label} fa={fa}
      options={options.map(option => [option.value, option.label.toUpperCase() === 'LTR' || option.label.toUpperCase() === 'RTL' ? option.label.toUpperCase() : option.label, option.value === 'ltr' ? 'چپ‌به‌راست' : option.value === 'rtl' ? 'راست‌به‌چپ' : option.label])}
      value={value === undefined ? initial ?? options[0]?.value ?? DEFAULT_VALUE : String(value)}
      onChange={next => onChange(control.name, next === DEFAULT_VALUE ? undefined : next)}/>;
    else if (control.kind === 'choice' && options.length <= 6) input = <ToggleGroup label={label} variant="filled" size="sm" required={false} value={value === undefined ? initial ?? options[0]?.value ?? DEFAULT_VALUE : String(value)} options={options} onValueChange={next => onChange(control.name, next === DEFAULT_VALUE ? undefined : next === 'true' ? true : next === 'false' ? false : control.name === 'minuteStep' ? Number(next) : next)}/>;
    else if (control.kind === 'choice') input = <Select label={label} labelPosition="none" value={value === undefined ? initial ?? options[0]?.value ?? DEFAULT_VALUE : String(value)} onValueChange={next => onChange(control.name, next === DEFAULT_VALUE ? undefined : next)} options={options}/>;
    else if (control.kind === 'text' || control.kind === 'number') input = <TextField label={label} labelPosition="none" type={control.kind === 'number' ? 'number' : 'text'} value={value === undefined ? '' : String(value)} placeholder={fa ? 'پیش‌فرض' : 'Default'} onChange={event => onChange(control.name, event.target.value === '' ? undefined : control.kind === 'number' ? Number(event.target.value) : event.target.value)}/>;
    return <div className="configuration-row" key={control.name}><div className="configuration-copy"><span className="configuration-label">{label}</span>{description && <span className="configuration-description">{description}</span>}</div><div className="configuration-input">{input}</div></div>;
  };
  return <div className="configuration-groups">
    <section className="configuration-group"><h3>{fa ? 'نمونه‌های آماده' : 'Example presets'}</h3><div className="configuration-presets">{presetValues.map(value => <Button key={value} variant={Object.keys(overrides).length === 1 && overrides.variant === value ? "filled" : "ghost"} aria-pressed={Object.keys(overrides).length === 1 && overrides.variant === value} onClick={() => onPreset(value)}>{value}</Button>)}</div></section>
    {navigationItems && <section className="configuration-group"><h3>{fa ? 'مقصدها' : 'Destinations'}</h3><TextField multiline rows={4} label={fa ? 'هر خط: مقدار | عنوان' : 'Destinations, one value | label per line'} value={choices} onChange={event => { setChoices(event.target.value); setChoiceError(false); }} hint={choiceError ? (fa ? 'برای هر مقصد مقدار یکتا و عنوان وارد کنید.' : 'Enter a unique value and label for each destination.') : (fa ? 'نمونه: home | Home' : 'Example: home | Home')} error={choiceError}/><Button onClick={() => { const rows = choices.split(/\r?\n/).map(row => row.trim()).filter(Boolean); if (!rows.length) { onChange('items', undefined); setChoiceError(false); return; } const parsed = rows.map(row => { const [value, ...label] = row.split('|'); return {value:value.trim(), label:label.join('|').trim()}; }); if (parsed.some(item => !item.value || !item.label) || new Set(parsed.map(item => item.value)).size !== parsed.length) { setChoiceError(true); return; } onChange('items', parsed); setChoiceError(false); }}>{fa ? 'اعمال مقصدها' : 'Apply destinations'}</Button></section>}
    {carouselSlides && <section className="configuration-group"><h3>{fa ? 'اسلایدها' : 'Slides'}</h3><TextField multiline rows={4} label={fa ? 'متن هر اسلاید در یک خط' : 'Slides, one text per line'} value={choices} onChange={event => setChoices(event.target.value)} hint={fa ? 'هر خط به صورت متن نمایش داده می‌شود.' : 'Each line is displayed as literal text.'}/><Button onClick={() => { const slides = choices.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(content => ({content})); onChange('slides', slides.length ? slides : undefined); }}>{fa ? 'اعمال اسلایدها' : 'Apply slides'}</Button></section>}
    {tableRows && <section className="configuration-group"><h3>{fa ? 'ردیف‌ها' : 'Rows'}</h3><TextField multiline rows={4} label={fa ? 'هر خط: شناسه | نام' : 'Rows, one ID | name per line'} value={choices} onChange={event => { setChoices(event.target.value); setChoiceError(false); }} hint={choiceError ? (fa ? 'برای هر ردیف شناسه یکتا و نام وارد کنید.' : 'Enter a unique ID and name for each row.') : (fa ? 'نمونه: 1 | Nora' : 'Example: 1 | Nora')} error={choiceError}/><Button onClick={() => { const rows = choices.split(/\r?\n/).map(row => row.trim()).filter(Boolean); if (!rows.length) { onChange('data', undefined); setChoiceError(false); return; } const parsed = rows.map(row => { const [id, ...name] = row.split('|'); return {id:id.trim(), name:name.join('|').trim()}; }); if (parsed.some(item => !item.id || !item.name) || new Set(parsed.map(item => item.id)).size !== parsed.length) { setChoiceError(true); return; } onChange('data', parsed); setChoiceError(false); }}>{fa ? 'اعمال ردیف‌ها' : 'Apply rows'}</Button></section>}
    {tabItems && <section className="configuration-group"><h3>{fa ? 'زبانه‌ها' : 'Tabs'}</h3><TextField multiline rows={4} label={fa ? 'هر خط: مقدار | عنوان | محتوا' : 'Tabs, one value | label | content per line'} value={choices} onChange={event => { setChoices(event.target.value); setChoiceError(false); }} hint={choiceError ? (fa ? 'برای هر زبانه مقدار یکتا، عنوان و محتوا وارد کنید.' : 'Enter a unique value, label, and content for each tab.') : (fa ? 'نمونه: overview | Overview | Summary' : 'Example: overview | Overview | Summary')} error={choiceError}/><Button onClick={() => { const rows = choices.split(/\r?\n/).map(row => row.trim()).filter(Boolean); if (!rows.length) { onChange('items', undefined); setChoiceError(false); return; } const parsed = rows.map(row => { const [value, label, ...content] = row.split('|'); return {value:value.trim(), label:label?.trim() ?? '', content:content.join('|').trim()}; }); if (parsed.some(item => !item.value || !item.label || !item.content) || new Set(parsed.map(item => item.value)).size !== parsed.length) { setChoiceError(true); return; } onChange('items', parsed); setChoiceError(false); }}>{fa ? 'اعمال زبانه‌ها' : 'Apply tabs'}</Button></section>}
    {accordionItems && <section className="configuration-group"><h3>{fa ? 'بخش‌ها' : 'Items'}</h3><TextField multiline rows={4} label={fa ? 'هر خط: مقدار | عنوان | محتوا' : 'Items, one value | title | content per line'} value={choices} onChange={event => { setChoices(event.target.value); setChoiceError(false); }} hint={choiceError ? (fa ? 'برای هر بخش مقدار یکتا، عنوان و محتوا وارد کنید.' : 'Enter a unique value, title, and content for each item.') : (fa ? 'نمونه: details | Details | Project details' : 'Example: details | Details | Project details')} error={choiceError}/><Button onClick={() => { const rows = choices.split(/\r?\n/).map(row => row.trim()).filter(Boolean); if (!rows.length) { onChange('items', undefined); setChoiceError(false); return; } const parsed = rows.map(row => { const [value, title, ...content] = row.split('|'); return {value:value.trim(), title:title?.trim() ?? '', content:content.join('|').trim()}; }); if (parsed.some(item => !item.value || !item.title || !item.content) || new Set(parsed.map(item => item.value)).size !== parsed.length) { setChoiceError(true); return; } onChange('items', parsed); setChoiceError(false); }}>{fa ? 'اعمال بخش‌ها' : 'Apply items'}</Button></section>}
    {choiceOptions && <section className="configuration-group"><h3>{fa ? 'گزینه‌ها' : 'Options'}</h3><TextField multiline rows={4} label={fa ? 'گزینه‌ها، هر خط یک مقدار و عنوان با جداکننده |' : 'Options, one value | label per line'} value={choices} onChange={event => { setChoices(event.target.value); setChoiceError(false); }} hint={choiceError ? (fa ? 'برای هر گزینه مقدار یکتا و عنوان وارد کنید.' : 'Enter a unique value and label for each option.') : (fa ? 'نمونه: editor | Editor' : 'Example: editor | Editor')} error={choiceError}/><Button onClick={() => { const rows = choices.split(/\r?\n/).map(row => row.trim()).filter(Boolean); if (!rows.length) { onChange('options', undefined); setChoiceError(false); return; } const parsed = rows.map(row => { const [value, ...label] = row.split('|'); return {value:value.trim(), label:label.join('|').trim()}; }); if (parsed.some(item => !item.value || !item.label) || new Set(parsed.map(item => item.value)).size !== parsed.length) { setChoiceError(true); return; } onChange('options', parsed); setChoiceError(false); }}>{fa ? 'اعمال گزینه‌ها' : 'Apply options'}</Button></section>}
    {groups.map(group => { const fields = controls.filter(control => category(control.name) === group.id); return fields.length ? <section className="configuration-group" key={group.id}><h3>{group.title}</h3><div className="configuration-controls">{fields.map(renderControl)}</div></section> : null; })}
    {!controls.length && <p>{fa ? 'این نمونه تنظیم ساده‌ای ندارد.' : 'This example has no scalar settings.'}</p>}
  </div>;
}

import { Button, Select, TextField } from '../kit';
import { IconPicker } from './icon-picker';

export interface PropertyDescription { name: string; type: string; description: string[] }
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
    else if (base === 'string') control = { name, description, kind: 'text' };
    else if (base === 'number') control = { name, description, kind: 'number' };
    else {
      const parts = base.split('|').map(part => part.trim().replace(/^['"]|['"]$/g, ''));
      if (parts.length >= 2 && parts.length <= 12 && parts.every(part => /^[a-z][a-z0-9-]*$/.test(part)) && !parts.some(part => ['string', 'number', 'boolean', 'undefined', 'null'].includes(part))) {
        control = { name, description, kind: 'choice', values: parts };
      }
    }
    if (control) { controls.push(control); seen.add(name); }
  }
  return controls;
}

export function ConfigurationControls({ properties, overrides, onChange, onPreset, fa }: {
  properties: PropertyDescription[];
  overrides: Record<string, unknown>;
  onChange: (name: string, value: string | number | boolean | undefined) => void;
  onPreset: (variant?: string) => void;
  fa: boolean;
}) {
  const controls = configurationControls(properties);
  const variant = controls.find((control): control is Extract<Control, { kind:'choice' }> => control.name === 'variant' && control.kind === 'choice');
  const preferred = ['sidebar', 'floating', 'inset', 'filled', 'tonal', 'outlined', 'ghost'];
  const presetValues = variant ? [...variant.values].sort((a,b) => { const ai=preferred.indexOf(a),bi=preferred.indexOf(b); return (ai<0?99:ai)-(bi<0?99:bi); }).slice(0,3) : [];
  const category = (name:string) => /^(variant|size|color|tone|shape|orientation|align|alignment|density|position|placement|side|width|height|fullWidth|labelPosition|iconPosition|presentation|layout|type)$/i.test(name) ? 'appearance' : /^(text|label|title|headline|subtitle|description|message|caption|placeholder|hint|code|icon|selectedIcon|unselectedIcon|ariaLabel|progressLabel|loadingText|closeLabel|cancelText|confirmText|name)$/i.test(name) ? 'content' : 'behavior';
  const groups = [
    { id:'appearance', title:fa ? 'ظاهر' : 'Appearance' },
    { id:'content', title:fa ? 'محتوا' : 'Content' },
    { id:'behavior', title:fa ? 'رفتار' : 'Behavior' },
  ];
  const renderControl = (control:Control) => {
    const value = overrides[control.name];
    const description = control.description[fa ? 1 : 0];
    if (control.kind === 'icon') return <IconPicker key={control.name} label={control.name} value={typeof value === 'string' ? value : undefined} onChange={next => onChange(control.name, next)} fa={fa}/>;
    if (control.kind === 'choice') return <Select key={control.name} label={control.name} value={value === undefined ? DEFAULT_VALUE : String(value)} onValueChange={next => onChange(control.name, next === DEFAULT_VALUE ? undefined : next === 'true' ? true : next === 'false' ? false : next)} options={[{ value: DEFAULT_VALUE, label: fa ? 'پیش‌فرض کامپوننت' : 'Component default' }, ...control.values.map(option => ({ value: option, label: option }))]} supportingText={description || undefined} />;
    return <TextField key={control.name} label={control.name} type={control.kind === 'number' ? 'number' : 'text'} value={value === undefined ? '' : String(value)} placeholder={fa ? 'پیش‌فرض کامپوننت' : 'Component default'} onChange={event => onChange(control.name, event.target.value === '' ? undefined : control.kind === 'number' ? Number(event.target.value) : event.target.value)} hint={description || undefined} />;
  };
  return <div className="configuration-groups">
    <section className="configuration-group"><h3>{fa ? 'نمونه‌های آماده' : 'Example presets'}</h3><div className="configuration-presets"><Button variant={Object.keys(overrides).length === 0 ? "tonal" : "ghost"} aria-pressed={Object.keys(overrides).length === 0} onClick={() => onPreset()}>{fa ? 'پیش‌فرض' : 'Default'}</Button>{presetValues.map(value => <Button key={value} variant={Object.keys(overrides).length === 1 && overrides.variant === value ? "tonal" : "ghost"} aria-pressed={Object.keys(overrides).length === 1 && overrides.variant === value} onClick={() => onPreset(value)}>{value}</Button>)}</div></section>
    {groups.map(group => { const fields = controls.filter(control => category(control.name) === group.id); return fields.length ? <section className="configuration-group" key={group.id}><h3>{group.title}</h3><div className="configuration-controls">{fields.map(renderControl)}</div></section> : null; })}
    {!controls.length && <p>{fa ? 'این نمونه تنظیم ساده‌ای ندارد.' : 'This example has no scalar settings.'}</p>}
  </div>;
}

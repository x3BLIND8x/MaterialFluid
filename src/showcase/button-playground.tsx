import { useState, type CSSProperties } from 'react';
import { Button, ButtonGroup, Dialog, IconButton, Select, Slider, Switch, TextField, type ButtonProps, type IconButtonProps } from '../kit';
import { buttonSizes } from '../kit/component-policy';
import { ComponentAppearanceProvider } from '../kit/appearance';
import { directionChoices, isSpatialChoice, SpatialChoices } from './spatial-controls';
import './button-playground.css';

const variants = [
  ['filled', 'Filled', 'پر'], ['tonal', 'Tonal', 'تونال'], ['elevated', 'Elevated', 'برجسته'],
  ['outlined', 'Outlined', 'خطی'], ['ghost', 'Ghost', 'شفاف'],
] as const;
const shapes = [['round', 'Round', 'گرد'], ['square', 'Square', 'مربعی']] as const;
const widths = [['narrow', 'Narrow', 'باریک'], ['default', 'Default', 'پیش‌فرض'], ['wide', 'Wide', 'پهن']] as const;
const modes = [['action', 'Default', 'عادی'], ['toggle', 'Toggle', 'انتخابی']] as const;
const colors = [['default', 'Default', 'پیش‌فرض'], ['neutral', 'Neutral', 'خنثی'], ['error', 'Error', 'خطا']] as const;
const icons = [['none', 'None', 'بدون آیکون'], ['plus', 'Add', 'افزودن'], ['heart', 'Favorite', 'علاقه‌مندی'], ['arrow-right', 'Arrow', 'پیکان']] as const;
const sizes = [
  ['Extra small', 'خیلی کوچک'], ['Small', 'کوچک'], ['Medium', 'متوسط'], ['Large', 'بزرگ'], ['Extra large', 'خیلی بزرگ'],
] as const;
const squareRadii = { xs: 6, sm: 8, md: 12, lg: 16, xl: 24 };
const defaultLabel = (fa: boolean) => fa ? 'ایجاد مورد' : 'Create item';
type ButtonExample = { name: 'Button'; props: ButtonProps } | { name: 'IconButton'; props: IconButtonProps };

export function buttonPlaygroundExample(settings: Record<string, unknown>, fa: boolean): ButtonExample {
  const { shape, color, size, text } = settings;
  const variant = variants.find(([value]) => value === settings.variant)?.[0] ?? 'filled';
  const width = widths.find(([value]) => value === settings.width)?.[0] ?? 'default';
  const buttonSize = buttonSizes.find(value => value === size) ?? 'md';
  const label = typeof text === 'string' ? text : defaultLabel(fa);
  const iconOnly = !label.trim();
  const iconChoice = icons.find(([value]) => value === settings.icon && (!iconOnly || value !== 'none')) ?? icons[1];
  const elevated = variant === 'elevated';
  const toggle = settings.toggle === true;
  const disabled = settings.disabled === true;
  const error = color === 'error' && !toggle;
  const filledToggle = toggle && variant === 'filled';
  const style: CSSProperties & Record<`--${string}`, string> = {};

  if (shape === 'square') {
    const radius = squareRadii[buttonSize];
    style['--mf-ui-radius'] = `${radius}px`;
    style.borderRadius = radius;
  }
  if (!iconOnly && width !== 'default') {
    style.paddingInline = `calc(var(--mf-ui-x) * ${width === 'narrow' ? 0.75 : 1.5})`;
  }
  if (elevated) {
    style['--mf-variant-fill'] = 'var(--mf-surface-container-high)';
    style['--mf-variant-on-fill'] = 'var(--mf-palette-action-ghost, var(--mf-primary))';
    if (!disabled) {
      style.boxShadow = '0 1px 3px color-mix(in srgb, var(--mf-shadow, #000) 24%, transparent)';
    }
  }
  if (filledToggle) {
    style['--mf-variant-fill'] = 'var(--mf-surface-container-highest)';
    style['--mf-variant-on-fill'] = 'var(--mf-on-surface)';
    style['--mf-variant-border'] = 'transparent';
  }
  if (error && variant !== 'filled') {
    style['--mf-variant-on-fill'] = 'var(--mf-palette-error)';
    if (variant === 'tonal') {
      style['--mf-variant-fill'] = 'var(--mf-palette-error-container)';
      style['--mf-variant-on-fill'] = 'var(--mf-palette-on-error-container)';
    }
    if (variant === 'outlined') style['--mf-variant-border'] = 'var(--mf-palette-error)';
  }

  const props: ButtonProps = {
    variant: error && variant === 'filled' ? 'danger' : elevated || filledToggle ? 'tonal' : variant,
    color: !toggle && color === 'neutral' ? 'neutral' : undefined,
    size: buttonSize,
    dir: settings.dir === 'rtl' || settings.dir === 'ltr' ? settings.dir : fa ? 'rtl' : 'ltr',
    icon: iconChoice[0] === 'none' ? null : iconChoice[0],
    disabled: disabled || undefined,
    ...(toggle ? { toggle, defaultSelected: settings.selected === true } : {}),
    ...(Object.keys(style).length ? { style } : {}),
  };
  return iconOnly
    ? { name: 'IconButton', props: { ...props, width, label: iconChoice[fa ? 2 : 1] } }
    : { name: 'Button', props: { ...props, text: label } };
}

export function Choices({ label, options, value, onChange, fa, disabled }: {
  label: string;
  options: readonly (readonly [string, string, string])[];
  value: string;
  onChange: (value: string) => void;
  fa: boolean;
  disabled?: boolean;
}) {
  return <div className="button-playground-choices">
    <span aria-hidden="true">{label}</span>
    {isSpatialChoice(options.map(([value]) => value))
      ? <SpatialChoices {...{label,options,value,onChange,fa,disabled}}/>
      : <ButtonGroup label={label} size="sm" kind="connected" variant="filled" selection="single" required value={value}
      disabled={disabled} onValueChange={next => { if (typeof next === 'string') onChange(next); }}
      buttons={options.map(([value, en, persian]) => ({ value, text: fa ? persian : en }))}/>}
  </div>;
}

export function ButtonPlayground({ fa, settings, onChange, onReset }: {
  fa: boolean;
  settings: Record<string, unknown>;
  onChange: (name: string, value: unknown) => void;
  onReset: () => void;
}) {
  const [presses, setPresses] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const t = (en: string, persian: string) => fa ? persian : en;
  const example = buttonPlaygroundExample(settings, fa);
  const button = example.props;
  const selected = button.defaultSelected;
  const iconOnly = example.name === 'IconButton';
  const sizeIndex = buttonSizes.indexOf(button.size as typeof buttonSizes[number]);
  const sizeLabel = sizes[sizeIndex][fa ? 1 : 0];
  const iconOptions = icons.map(([id, en, persian]) => ({ id, text: t(en, persian), icon: id === 'none' ? undefined : id, disabled: iconOnly && id === 'none' }));
  const status = button.disabled ? t('Disabled', 'غیرفعال')
    : button.toggle ? (selected ? t('Selected', 'انتخاب‌شده') : t('Unselected', 'انتخاب‌نشده'))
      : presses ? t(`Activations · ${presses}`, `دفعات اجرا · ${presses.toLocaleString('fa')}`) : t('Ready', 'آماده');
  const interaction = {
    selected,
    onClick: () => { if (!button.toggle) setPresses(count => count + 1); },
    onSelectedChange: (value: boolean) => onChange('selected', value),
  };
  const sample = <div className="button-playground-sample">
    <div className="button-preview-form">
      {example.name === 'IconButton' ? <IconButton {...example.props} {...interaction}/> : <Button {...example.props} {...interaction}/>}
    </div>
    <p role="status">{status}</p>
  </div>;

  return <div className="button-playground"><div className="button-playground-layout">
    <section className="stage button-playground-stage" aria-label={t('Live Button preview', 'پیش‌نمایش زنده دکمه')}>
      <Dialog role="dialog" title={t('Button preview', 'پیش‌نمایش دکمه')} size="large" closeButton open={expanded} onOpenChange={setExpanded}
        trigger={<IconButton className="button-playground-expand" variant="ghost" aria-haspopup="dialog" label={t('Expand preview', 'گسترش پیش‌نمایش')} icon="external"/>}>
        <div className="button-playground-expanded">{expanded && sample}</div>
      </Dialog>
      {sample}
    </section>

    <section className="button-playground-controls" aria-labelledby="button-controls-title">
      <header>
        <h2 id="button-controls-title">{t('Controls', 'کنترل‌ها')}</h2>
        <Button variant="ghost" size="sm" onClick={() => { onReset(); setPresses(0); }}>{t('Reset', 'بازنشانی')}</Button>
      </header>

      <ComponentAppearanceProvider size="sm">
      <Choices label={t('Appearance', 'ظاهر')} options={variants} value={String(settings.variant ?? 'filled')} onChange={value => onChange('variant', value)} fa={fa}/>
      <div className="button-playground-pair">
        <Choices label={t('Shape', 'شکل')} options={shapes} value={String(settings.shape ?? 'round')} onChange={value => onChange('shape', value)} fa={fa}/>
        <Choices label={t('Color', 'رنگ')} options={colors} value={button.toggle ? 'default' : String(settings.color ?? 'default')} onChange={value => onChange('color', value)} fa={fa} disabled={button.toggle}/>
      </div>

      <div className="button-playground-size">
        <span aria-hidden="true">{sizeLabel}</span>
        <Slider label={t('Size', 'اندازه')} min={0} max={buttonSizes.length - 1} step={1} mode="stepped" ticks
          value={sizeIndex} onValueChange={index => onChange('size', buttonSizes[index])} showValue={false}
          valueFormatter={index => sizes[index][fa ? 1 : 0]}/>
      </div>
      <Choices label={t('Width', 'پهنا')} options={widths} value={String(settings.width ?? 'default')} onChange={value => onChange('width', value)} fa={fa}/>

      <div className="button-playground-pair button-playground-fields">
        <TextField label={t('Label', 'برچسب')} value={typeof settings.text === 'string' ? settings.text : defaultLabel(fa)} onChange={event => onChange('text', event.target.value)}/>
        <Select label={t('Leading icon', 'آیکون آغازین')} options={iconOptions} leadingIcon={button.icon}
          value={typeof button.icon === 'string' ? button.icon : 'none'} onValueChange={value => onChange('icon', value)}/>
      </div>

      <div className="button-playground-pair">
        <Choices label={t('Behavior', 'رفتار')} options={modes} value={button.toggle ? 'toggle' : 'action'} onChange={value => onChange('toggle', value === 'toggle')} fa={fa}/>
        <Choices label={t('Direction', 'جهت')} options={directionChoices} value={button.dir ?? 'ltr'} onChange={value => onChange('dir', value)} fa={fa}/>
      </div>
      <div className="button-playground-pair button-playground-states">
        <Switch label={t('Selected', 'انتخاب‌شده')} checked={Boolean(selected)} disabled={!button.toggle} onCheckedChange={value => onChange('selected', value)}/>
        <Switch label={t('Disabled', 'غیرفعال')} checked={Boolean(button.disabled)} onCheckedChange={value => onChange('disabled', value)}/>
      </div>

      </ComponentAppearanceProvider>
    </section>
  </div></div>;
}

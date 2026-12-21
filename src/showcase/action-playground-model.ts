import type { CSSProperties } from 'react';
import { createTheme, type ButtonGroupProps, type FABProps, type IconButtonProps, type SplitButtonProps } from '../kit';
import { buttonSizes } from '../kit/component-policy';

export const actionPlaygroundIds = ['button-group', 'toggle-group', 'split-button', 'icon-button', 'fab', 'fab-menu', 'tabs', 'time-picker', 'dialog', 'checkbox', 'checkbox-group', 'switch', 'chips', 'toolbar', 'divider', 'badge', 'menu', 'popover', 'color-picker', 'bottom-app-bar', 'linear-progress', 'circular-progress', 'loading', 'snackbar', 'tooltip', 'search', 'bottom-sheet', 'top-app-bar', 'side-sheet', 'card', 'list', 'navigation-bar', 'navigation-drawer', 'navigation-rail', 'animated-icon', 'slider', 'text-field', 'date-picker', 'select', 'combobox', 'multi-select', 'radio-group', 'file-input', 'otp-input'] as const;
export type ActionPlaygroundId = typeof actionPlaygroundIds[number];
export type Settings = Record<string, unknown>;
export type Choice = readonly [value: string, english: string, persian: string];
type Style = CSSProperties & Record<`--${string}`, string>;
type Theme = { seed: string; dark: boolean };

export const sizes = [
  ['xs', 'Extra small', 'خیلی کوچک'], ['sm', 'Small', 'کوچک'], ['md', 'Medium', 'متوسط'],
  ['lg', 'Large', 'بزرگ'], ['xl', 'Extra large', 'خیلی بزرگ'],
] as const;
export const appearances = [
  ['filled', 'Filled', 'پر'], ['tonal', 'Tonal', 'تونال'], ['outlined', 'Outlined', 'خطی'], ['elevated', 'Elevated', 'برجسته'],
] as const;
export const iconAppearances = [appearances[0], appearances[1], appearances[3], appearances[2], ['ghost', 'Ghost', 'شفاف']] as const;
export const iconChoices = [['heart', 'Favorite', 'علاقه‌مندی'], ['plus', 'Add', 'افزودن'], ['settings', 'Settings', 'تنظیمات'], ['mail', 'Mail', 'نامه']] as const;
export const widths = [['narrow', 'Narrow', 'باریک'], ['default', 'Default', 'پیش‌فرض'], ['wide', 'Wide', 'پهن']] as const;
export const fabSizes = [['default', 'Small · 56', 'کوچک · ۵۶'], ['medium', 'Medium · 80', 'متوسط · ۸۰'], ['large', 'Large · 96', 'بزرگ · ۹۶']] as const;
export const fabColors = [
  ['neutral', 'Neutral', 'خنثی'], ['primary', 'Primary', 'اصلی'], ['secondary', 'Secondary', 'ثانویه'],
  ['primary-container', 'Primary tonal', 'تونال اصلی'], ['secondary-container', 'Secondary tonal', 'تونال ثانویه'],
] as const;

export const isActionPlayground = (id: string): id is ActionPlaygroundId => actionPlaygroundIds.some(value => value === id);
export function get(value: unknown, fallback: string): string;
export function get(value: unknown, fallback: boolean): boolean;
export function get(value: unknown, fallback: number): number;
export function get(value: unknown, fallback: string | boolean | number) {
  return typeof value === typeof fallback ? value : fallback;
}
export const labelOf = ([, en, faText]: Choice, fa: boolean) => fa ? faText : en;
export const direction = (settings: Settings, fa: boolean) => get(settings.rtl, fa) ? 'rtl' : 'ltr';
const sizeFrom = (settings: Settings) => buttonSizes.find(size => size === settings.size) ?? 'md';
const shadow = '0 1px 3px color-mix(in srgb, var(--mf-shadow, #000) 24%, transparent)';
const squareRadii = { xs: 6, sm: 8, md: 12, lg: 16, xl: 24 };

const groupActions = [
  ['left', 'Align left', 'چپ‌چین', 'format_align_left'], ['center', 'Align center', 'وسط‌چین', 'format_align_center'],
  ['right', 'Align right', 'راست‌چین', 'format_align_right'], ['justify', 'Justify', 'تراز کامل', 'format_align_justify'],
  ['distribute', 'Distribute', 'توزیع', 'format_list_bulleted'],
] as const;

export function groupExample(settings: Settings, fa: boolean) {
  const selection = settings.selection === 'none' || settings.selection === 'multi' ? settings.selection : 'single';
  const content = get(settings.content, 'labels');
  const appearance = get(settings.variant, 'filled');
  const compact = selection === 'none' && settings.compact === true;
  const actions = groupActions.slice(0, get(settings.count, 3));
  const tools = selection === 'none' && settings.tooltips === true;
  const active = settings.selectionValue === undefined ? 'center' : settings.selectionValue;
  const requested = Array.isArray(active) ? active : [active];
  const available = actions.filter((_, index) => !(index === 1 && settings.secondDisabled === true));
  const selected = available.map(([id]) => id).filter(id => requested.includes(id));
  if (!selected.length && settings.required === true && available.length) selected.push(available[0][0]);
  const defaultValue = selection === 'multi' ? selected : selected[0] ?? null;
  const elevated = appearance === 'elevated';
  const neutral = selection === 'none' && settings.color === 'neutral';
  const style: Style = {};
  if (elevated) {
    style['--mf-palette-action-tonal'] = 'var(--mf-surface-container-high)';
    style['--mf-palette-on-action-tonal'] = 'var(--mf-on-surface)';
  }
  const props: ButtonGroupProps = {
    color: neutral ? 'neutral' : undefined, label: fa ? 'تراز متن' : 'Text alignment', kind: settings.kind === 'connected' ? 'connected' : 'standard', selection,
    required: selection !== 'none' && settings.required === true, size: sizeFrom(settings), orientation: settings.orientation === 'vertical' ? 'vertical' : 'horizontal', align: settings.align === 'center' || settings.align === 'right' ? settings.align : 'left', className: content === 'mixed' ? 'action-group-mixed' : undefined,
    dir: direction(settings, fa), variant: appearance === 'filled' ? 'filled' : appearance === 'outlined' ? 'outlined' : 'tonal',
    defaultValue: selection === 'none' ? undefined : defaultValue,
    style: Object.keys(style).length ? style : undefined,
    buttons: (compact ? actions.slice(0, 2) : actions).map(([value, en, faText, icon], index) => ({
      value, text: content === 'icons' ? undefined : fa ? faText : en,
      ariaLabel: fa ? faText : en, icon: content === 'icons' || (content === 'mixed' && index % 2 === 0) ? icon : undefined,
      disabled: index === 1 && settings.secondDisabled === true,
      style: elevated && !(index === 1 && settings.secondDisabled) ? { boxShadow: shadow } : undefined,
    })),
  };
  const overflow = compact ? actions.slice(2).map(([id, en, faText, icon]) => ({ id, label: fa ? faText : en, icon: content === 'labels' ? undefined : icon })) : [];
  return { props, overflow, tools };
}

export function splitExample(settings: Settings, fa: boolean): SplitButtonProps {
  const caption = get(settings.text, fa ? 'ارسال' : 'Send').trim() || (fa ? 'ارسال' : 'Send');
  const iconOnly = settings.iconOnly === true;
  const variant = get(settings.variant, 'filled');
  const toggle = settings.toggle === true;
  const disabled = settings.disabled === true;
  const style: Style = {};
  if (variant === 'elevated') {
    style['--mf-variant-fill'] = 'var(--mf-surface-container-high)';
    style['--mf-variant-on-fill'] = 'var(--mf-palette-action-ghost)';
    if (!disabled) style.boxShadow = shadow;
  }
  if (toggle && variant === 'filled') Object.assign(style, { '--mf-variant-fill': 'var(--mf-surface-container-high)', '--mf-variant-on-fill': 'var(--mf-on-surface)', '--mf-variant-border': 'transparent' });
  if (settings.compact === true && !iconOnly) style.paddingInline = 'calc(var(--mf-ui-x) * .65)';
  const items = [
    ['schedule', 'Schedule send', 'زمان‌بندی ارسال', 'Ctrl+Shift+Enter'], ['draft', 'Save draft', 'ذخیره پیش‌نویس', 'Ctrl+S'],
    ['discard', 'Discard draft', 'حذف پیش‌نویس', 'Delete'],
  ];
  return {
    color: !toggle && settings.color === 'neutral' ? 'neutral' : undefined,
    label: iconOnly ? '' : caption, ariaLabel: caption, menuLabel: fa ? `گزینه‌های ${caption}` : `${caption} options`, menuAppearance:settings.menuAppearance === 'surface' ? 'surface' : 'neutral',
    groupLabel: caption, variant: variant === 'ghost' || variant === 'outlined' || (!toggle && variant === 'filled') ? variant : 'tonal',
    icon: iconOnly || get(settings.leading, true) ? 'mail' : undefined, size: sizeFrom(settings),
    dir: direction(settings, fa), disabled, toggle, defaultSelected: toggle && settings.selected === true,
    defaultExpanded: !disabled && settings.expanded === true, style: Object.keys(style).length ? style : undefined,
    items: items.map(([id, en, faText, shortcut]) => ({ id, label: fa ? faText : en,
      kind: settings.selectedItem === true ? 'radio' : undefined,
      group: settings.selectedItem === true ? 'send' : undefined,
      checked: settings.selectedItem === true ? get(settings.item, 'schedule') === id : undefined,
      shortcut: settings.shortcuts === true ? shortcut : undefined })),
  };
}

export function iconExample(settings: Settings, fa: boolean, selected = settings.selected === true): IconButtonProps {
  const choice = iconChoices.find(([id]) => id === settings.icon) ?? iconChoices[0];
  const size = sizeFrom(settings);
  const appearance = get(settings.variant, 'filled');
  const toggle = settings.toggle === true;
  const error = !toggle && settings.color === 'error';
  const elevated = appearance === 'elevated';
  const style: Style = {};
  if (settings.shape === 'square') {
    const radius = squareRadii[size];
    style.borderRadius = radius;
    style['--mf-ui-radius'] = `${radius}px`;
  }
  if (elevated) {
    style['--mf-variant-fill'] = 'var(--mf-surface-container-high)';
    style['--mf-variant-on-fill'] = 'var(--mf-palette-action-ghost, var(--mf-primary))';
    if (settings.disabled !== true) style.boxShadow = '0 1px 3px color-mix(in srgb, var(--mf-shadow, #000) 24%, transparent)';
  }
  if (error && appearance !== 'filled') {
    style['--mf-variant-on-fill'] = 'var(--mf-palette-error)';
    if (appearance === 'tonal') {
      style['--mf-variant-fill'] = 'var(--mf-palette-error-container)';
      style['--mf-variant-on-fill'] = 'var(--mf-palette-on-error-container)';
    }
    if (appearance === 'outlined') style['--mf-variant-border'] = 'var(--mf-palette-error)';
  }
  return { color: !toggle && settings.color === 'neutral' ? 'neutral' : undefined, label: labelOf(choice, fa), icon: choice[0], size, dir: direction(settings, fa),
    variant: error && appearance === 'filled' ? 'danger' : elevated || appearance === 'tonal' ? 'tonal' : appearance === 'filled' || appearance === 'outlined' ? appearance : 'ghost',
    width: widths.find(([id]) => id === settings.width)?.[0] ?? 'default', disabled: settings.disabled === true,
    toggle, defaultSelected: toggle && selected, style: Object.keys(style).length ? style : undefined };
}

export function fabExample(settings: Settings, fa: boolean, { seed, dark }: Theme): FABProps {
  const color = fabColors.find(([id]) => id === settings.color)?.[0] ?? 'primary';
  const size = fabSizes.find(([id]) => id === settings.size)?.[0] ?? 'medium';
  const tokens = createTheme(seed, dark);
  const role = color.endsWith('-container') ? color : `${color}-fill`;
  const style: Style = { '--mf-fab-background': tokens[`--mf-${role}`], '--mf-fab-foreground': tokens[`--mf-on-${role}`] };
  return { ariaLabel: fa ? 'نوشتن پیام' : 'Compose', icon: 'plus', color, size, style };
}

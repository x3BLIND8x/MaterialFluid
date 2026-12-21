import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatedIcon, Avatar, Badge, BottomSheet, Button, ButtonGroup, Card, Checkbox, CheckboxGroup, Chip, Chips, ColorPicker, Combobox, DatePicker, Dialog, Divider, FAB, FABMenu, FileInput, IconButton, List, LoadingIndicator, Menu, MultiSelect, NavigationBar, NavigationDrawer, NavigationRail, OTPInput, Progress, RadioGroup, Search, Select, SideSheet, Slider, Snackbar, SplitButton, Switch, Tabs, TextField, TimePicker, ToggleGroup, Toolbar, Tooltip, TopAppBar, useMaterialFluid } from '../kit';
import { Choices } from './button-playground';
import { ComponentAppearanceProvider } from '../kit/appearance';
import { directionChoices } from './spatial-controls';
import type { ListItemData } from '../kit/list-types';
import { projectImage } from './showcase-art';
import { loadIcons } from './icon-picker';
import { reactRecipe } from './recipe';
import { appearances, fabColors, fabExample, fabSizes, get, groupExample, iconAppearances, iconChoices, iconExample, labelOf, sizes, splitExample, widths, type ActionPlaygroundId, type Choice, type Settings } from './action-playground-model';
import './action-playgrounds.css';

type PlaygroundProps = { fa: boolean; settings: Settings; onChange: (name: string, value: unknown) => void; onReset: () => void };
const layoutChoices = [['compact', 'Compact', 'فشرده'], ['medium', 'Medium', 'متوسط'], ['expanded', 'Expanded', 'گسترده']] as const;
const placements = [['bottom-end', 'Bottom end', 'پایین، انتها'], ['bottom-center', 'Bottom center', 'پایین، وسط'], ['top-start', 'Top start', 'بالا، ابتدا']] as const;
const modes = [['action', 'Action', 'عادی'], ['toggle', 'Toggle', 'انتخابی']] as const;
const menuAppearanceChoices = [['neutral','Neutral','خنثی'],['surface','Surface','سطح']] as const;

export function ActionPlayground({ id, ...props }: PlaygroundProps & { id: ActionPlaygroundId }) {
  if (id === 'button-group') return <GroupPlayground {...props}/>;
  if (id === 'toggle-group') return <ToggleGroupPlayground {...props}/>;
  if (id === 'split-button') return <SplitPlayground {...props}/>;
  if (id === 'icon-button') return <IconPlayground {...props}/>;
  if (id === 'date-picker' || id === 'select' || id === 'combobox' || id === 'multi-select' || id === 'radio-group') return <FieldPlayground id={id} {...props}/>;
  if (id === 'text-field') return <TextFieldPlayground {...props}/>;
  if (id === 'animated-icon') return <SymbolPlayground {...props}/>;
  if (id === 'slider') return <SliderPlayground {...props}/>;
  if (id === 'file-input') return <FileInputPlayground {...props}/>;
  if (id === 'otp-input') return <OTPPlayground {...props}/>;
  if (id === 'navigation-bar' || id === 'navigation-drawer' || id === 'navigation-rail') return <NavigationPlayground id={id} {...props}/>;
  if (id === 'side-sheet' || id === 'card' || id === 'list') return <ContentPlayground id={id} {...props}/>;
  if (id === 'snackbar' || id === 'tooltip' || id === 'search' || id === 'bottom-sheet' || id === 'top-app-bar') return <ContextPlayground id={id} {...props}/>;
  if (id === 'linear-progress' || id === 'circular-progress' || id === 'loading') return <ProgressPlayground id={id} {...props}/>;
  if (id === 'popover') return <PopoverPlayground {...props}/>;
  if (id === 'color-picker') return <ColorPlayground {...props}/>;
  if (id === 'bottom-app-bar') return <ToolbarPlayground {...props} settings={{...props.settings, variant:'docked', bottomBar:true}}/>;
  if (id === 'menu') return <MenuPlayground {...props}/>;
  if (id === 'divider' || id === 'badge') return <SmallComponentPlayground id={id} {...props}/>;
  if (id === 'chips') return <ChipsPlayground {...props}/>;
  if (id === 'toolbar') return <ToolbarPlayground {...props}/>;
  if (id === 'checkbox' || id === 'checkbox-group' || id === 'switch') return <SelectionPlayground id={id} {...props}/>;
  if (id === 'dialog') return <DialogPlayground {...props}/>;
  if (id === 'time-picker') return <TimePlayground {...props}/>;
  if (id === 'tabs') return <TabsPlayground {...props}/>;
  if (id === 'fab-menu') return <FabMenuPlayground {...props}/>;
  return <FabPlayground {...props}/>;
}

export function actionPlaygroundRecipe(id: ActionPlaygroundId, settings: Settings, fa: boolean, theme: { seed: string; dark: boolean }) {
  if (id === 'otp-input') return reactRecipe({id,name:'OTPInput',code:'<OTPInput />'},otpExample(settings,fa),fa);
  if (id === 'file-input') return reactRecipe({id,name:'FileInput',code:'<FileInput />'},fileInputExample(settings,fa),fa);
  if (id === 'date-picker' || id === 'select' || id === 'combobox' || id === 'multi-select' || id === 'radio-group') {
    const example = fieldExample(id,settings,fa);
    return reactRecipe({id,name:example.name,code:'<'+example.name+' />'},example.props,fa);
  }
  if (id === 'toggle-group') return reactRecipe({ id, name:'ToggleGroup', code:'<ToggleGroup />' }, toggleGroupExample(settings,fa), fa);
  if (id === 'button-group') {
    const { props, overflow, tools } = groupExample(settings, fa);
    const buttons = props.buttons?.map(button => ({ ...button, id: tools ? `action-${button.value}` : undefined }));
    const menuLabel = JSON.stringify(fa ? 'اقدام‌های بیشتر' : 'More actions');
    const menu = overflow.length ? `\n        <Menu label={${menuLabel}} items={${JSON.stringify(overflow)}} trigger={<IconButton label={${menuLabel}} variant="filled" icon="menu" />} />` : '';
    const tips = tools ? buttons?.filter(button => !button.disabled).map(button => `\n        <Tooltip for="${button.id}" text={${JSON.stringify(button.ariaLabel)}} position="top" />`).join('') ?? '' : '';
    const code = menu || tips ? `<div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} dir="${props.dir}">\n        <ButtonGroup />${menu}${tips}\n      </div>` : '<ButtonGroup />';
    return reactRecipe({ id, name: 'ButtonGroup', code }, { ...props, buttons }, fa);
  }
  if (id === 'split-button') {
    const { defaultExpanded, items, ...props } = splitExample(settings, fa);
    const tips = settings.tooltip === true;
    const split = tips ? '<SplitButton id="primary-action" expanded={menuOpen} onExpandedChange={setMenuOpen} />' : '<SplitButton />';
    const tooltip = tips ? `\n        {!menuOpen && <Tooltip for="primary-action" text={${JSON.stringify(props.ariaLabel)}} position="top" />}` : '';
    const state = tips ? [`  const [menuOpen, setMenuOpen] = useState(${Boolean(defaultExpanded)});`] : [];
    const wrapper = settings.variant === 'elevated' || (!settings.variant || settings.variant === 'filled') && props.toggle;
    const tonalFill = settings.variant === 'elevated' ? 'var(--mf-surface-container-high)' : 'var(--mf-palette-action-filled)';
    const tonalInk = settings.variant === 'elevated' ? 'var(--mf-palette-action-ghost)' : 'var(--mf-palette-on-action-filled)';
    const wrapperStyle = wrapper ? ` style={{ "--mf-palette-action-tonal": "${tonalFill}", "--mf-palette-on-action-tonal": "${tonalInk}" } as CSSProperties}` : '';
    const code = wrapper || tips ? `<div${wrapperStyle}>\n        ${split}${tooltip}\n      </div>` : split;
    return reactRecipe({ id, name: 'SplitButton', code }, { ...props,
      defaultExpanded: tips ? undefined : defaultExpanded,
      items: items?.map(({ checked, ...item }) => ({ ...item, defaultChecked: checked })) }, fa, { state, usesStyleType: wrapper });
  }
  if (id === 'icon-button') {
    const { style, defaultSelected, ...props } = iconExample(settings, fa);
    const tooltip = get(settings.tooltip, true);
    const state = props.toggle ? [
      `  const [pressed, setPressed] = useState(${Boolean(defaultSelected)});`,
      `  const offStyle = ${JSON.stringify(iconExample(settings, fa, false).style ?? {})} as CSSProperties;`,
      `  const onStyle = ${JSON.stringify(iconExample(settings, fa, true).style ?? {})} as CSSProperties;`,
    ] : [];
    const button = `<IconButton${tooltip ? ' id="icon-action"' : ''}${props.toggle ? ' selected={pressed} onSelectedChange={setPressed} style={pressed ? onStyle : offStyle}' : ''} />`;
    const code = tooltip ? `<>\n        ${button}\n        <Tooltip for="icon-action" text={${JSON.stringify(props.label)}} position="top" />\n      </>` : button;
    return reactRecipe({ id, name: 'IconButton', code }, { ...props, style: props.toggle ? undefined : style }, fa, { state, usesStyleType: props.toggle });
  }
  if (id === 'text-field') return reactRecipe({ id, name:'TextField', code:'<TextField />' }, { ...textFieldExample(settings,fa) }, fa);
  if (id === 'animated-icon') return reactRecipe({ id, name:'AnimatedIcon', code:'<AnimatedIcon />' }, { name:get(settings.name,'favorite'), size:get(settings.size,24) }, fa);
  if (id === 'slider') return reactRecipe({ id, name:'Slider', code:'<Slider />' }, { ...sliderExample(settings,fa) }, fa);
  if (id === 'navigation-bar' || id === 'navigation-drawer' || id === 'navigation-rail') {
    const name = id === 'navigation-bar' ? 'NavigationBar' : id === 'navigation-drawer' ? 'NavigationDrawer' : 'NavigationRail';
    return reactRecipe({ id, name, code:`<${name} />` }, navigationExample(id,settings,fa), fa);
  }
  if (id === 'side-sheet' || id === 'card' || id === 'list') {
    const { name, props } = contentExample(id,settings,fa);
    const code = id === 'side-sheet' ? '<SideSheet trigger={<Button>Open details</Button>}><p>Project details</p></SideSheet>' : `<${name} />`;
    return reactRecipe({ id, name, code }, props, fa);
  }
  if (id === 'snackbar' || id === 'tooltip' || id === 'search' || id === 'bottom-sheet' || id === 'top-app-bar') {
    const { name, props } = contextExample(id,settings,fa);
    const code = name === 'Snackbar' ? '<Snackbar defaultOpen />' : name === 'Tooltip' ? '<Tooltip><Button>Action</Button></Tooltip>'
      : name === 'BottomSheet' ? '<BottomSheet trigger={<Button>Open sheet</Button>}><p>Project details</p></BottomSheet>' : `<${name} />`;
    return reactRecipe({ id, name, code }, props, fa);
  }
  if (id === 'loading') return reactRecipe({ id, name:'LoadingIndicator', code:'<LoadingIndicator />' }, { ...loadingExample(settings,fa) }, fa);
  if (id === 'linear-progress' || id === 'circular-progress') return reactRecipe({ id, name:'Progress', code:'<Progress />' }, { ...progressExample(id,settings,fa) }, fa);
  if (id === 'popover') return reactRecipe({ id, name:'Menu', code:'<Menu trigger={<Button>Open panel</Button>} content={<TextField label="Title" />} />' }, { ...popoverExample(settings,fa) }, fa);
  if (id === 'color-picker') return reactRecipe({ id, name:'ColorPicker', code:'<ColorPicker />' }, { ...colorExample(settings), defaultValue:get(settings.hex,'#eedd96') }, fa);
  if (id === 'bottom-app-bar') return reactRecipe({ id, name:'Toolbar', code:'<Toolbar />' }, { ...toolbarExample({...settings,variant:'docked'},fa) }, fa);
  if (id === 'menu') return reactRecipe({ id, name:'Menu', code:'<Menu trigger={<Button>Open menu</Button>} />' }, { ...menuExample(settings,fa) }, fa);
  if (id === 'divider') return reactRecipe({ id, name:'Divider', code:'<Divider />' }, dividerExample(settings), fa);
  if (id === 'badge') return reactRecipe({ id, name:'Badge', code:'<Badge />' }, badgeExample(settings,fa), fa);
  if (id === 'chips') return reactRecipe({ id, name:'Chips', code:'<Chips />' }, { chips:chipExample(settings,fa), size:settings.size === 'sm' || settings.size === 'lg' ? settings.size : 'md' }, fa);
  if (id === 'toolbar') return reactRecipe({ id, name:'Toolbar', code:settings.fab === true && settings.variant !== 'docked' ? '<Toolbar fab={<FAB ariaLabel="Create" icon="plus" />} />' : '<Toolbar />' }, { ...toolbarExample(settings,fa) }, fa);
  if (id === 'checkbox' || id === 'checkbox-group' || id === 'switch') {
    const { name, props } = selectionExample(id, settings, fa);
    return reactRecipe({ id, name, code:`<${name} />` }, props, fa);
  }
  if (id === 'dialog') return reactRecipe({ id, name:'Dialog', code:'<Dialog trigger={<Button>Open dialog</Button>}><p>Choose an action.</p></Dialog>' }, { ...dialogExample(settings, fa) }, fa);
  if (id === 'time-picker') {
    const props = timeExample(settings, fa);
    const code = '<><Button onClick={() => setOpen(true)} disabled={' + props.disabled + '}>Pick a time</Button><TimePicker open={open} onOpenChange={setOpen} /></>';
    return reactRecipe({ id, name:'TimePicker', code }, { ...props }, fa);
  }
  if (id === 'tabs') return reactRecipe({ id, name:'Tabs', code:'<Tabs />' }, { ...tabsExample(settings, fa) }, fa);
  if (id === 'fab-menu') {
    const { props } = fabMenuExample(settings, fa, theme);
    return reactRecipe({ id, name: 'FABMenu', code: '<FABMenu />' }, { ...props }, fa);
  }
  const props = fabExample(settings, fa, theme);
  const placement = get(settings.placement, 'bottom-end');
  const centered = placement === 'bottom-center';
  const code = centered ? '<div style={{ position: "fixed", insetInline: 0, insetBlockEnd: 16, display: "grid", justifyItems: "center", pointerEvents: "none" }}>\n        <FAB />\n      </div>' : '<FAB />';
  return reactRecipe({ id, name: 'FAB', code }, { ...props, placement: centered ? undefined : placement,
    style: centered ? { ...props.style, pointerEvents: 'auto' } : props.style }, fa);
}

export function Frame({ fa, renderPreview, controls, onReset, fullWidth }: {
  fa: boolean; renderPreview: (expanded: boolean) => ReactNode; controls: ReactNode; onReset: () => void; fullWidth?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const heading = useId();
  return <div className="button-playground action-playground" data-wide={fullWidth || undefined}><div className="button-playground-layout">
    <section className="stage button-playground-stage" aria-label={fa ? 'پیش‌نمایش زنده' : 'Live preview'}>
      <Dialog role="dialog" title={fa ? 'پیش‌نمایش' : 'Preview'} size="large" open={expanded} onOpenChange={setExpanded}
        trigger={<IconButton className="button-playground-expand" variant="ghost" aria-haspopup="dialog" label={fa ? 'گسترش پیش‌نمایش' : 'Expand preview'} icon="external"/>}>
        <div className="action-playground-expanded">{expanded && renderPreview(true)}</div>
      </Dialog>
      {!expanded && renderPreview(false)}
    </section>
    <section className="button-playground-controls" aria-labelledby={heading}>
      <header><h2 id={heading}>{fa ? 'کنترل‌ها' : 'Controls'}</h2><Button variant="ghost" size="sm" onClick={onReset}>{fa ? 'بازنشانی' : 'Reset'}</Button></header>
      <ComponentAppearanceProvider size="sm">{controls}</ComponentAppearanceProvider>
    </section>
  </div></div>;
}

export function NavigationPageControls({ id, fa, settings, onChange }: { id:string; fa:boolean; settings:Settings; onChange:(name:string,value:unknown)=>void }) {
  const t = (en:string, persian:string) => fa ? persian : en;
  const direction = <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={settings.dir === 'rtl' ? 'rtl' : 'ltr'} onChange={value => onChange('dir',value)}/>;
  return <>
    {id === 'breadcrumb' && <><Choices fa={fa} label={t('Appearance','ظاهر')} options={[["plain",'Plain','ساده'],['pill','Pill','کپسول']]} value={settings.pill === true ? 'pill' : 'plain'} onChange={value => onChange('pill',value === 'pill')}/>{settings.pill === true && <Choices fa={fa} label={t('Pill color','رنگ کپسول')} options={[["filled",'Filled','پر'],['tonal','Tonal','تونال'],['outlined','Outlined','خطی'],['ghost','Ghost','شفاف'],['secondary','Secondary','ثانویه'],['tertiary','Tertiary','سوم'],['danger','Error','خطا']]} value={get(settings.variant,'tonal')} onChange={value => onChange('variant',value)}/>}<Switch label={t('Collapse parents','جمع‌کردن صفحات والد')} checked={settings.collapseParents === true} onCheckedChange={value => onChange('collapseParents',value)}/>{direction}</>}
    {id === 'sidebar' && <><Choices fa={fa} label={t('Layout','چیدمان')} options={[["sidebar",'Sidebar','کناری'],['floating','Floating','شناور'],['inset','Inset','درون‌قاب']]} value={get(settings.variant,'inset')} onChange={value => onChange('variant',value)}/><Choices fa={fa} label={t('Side','طرف')} options={[["start",'Start','ابتدا'],['end','End','انتها']]} value={get(settings.side,'start')} onChange={value => onChange('side',value)}/><Choices fa={fa} label={t('Collapse behavior','حالت جمع‌شدن')} options={[["icon",'Icons','آیکون'],['offcanvas','Off canvas','خارج از صفحه'],['none','None','هیچ']]} value={get(settings.collapsible,'icon')} onChange={value => onChange('collapsible',value)}/><Switch label={t('Collapsed','جمع‌شده')} checked={settings.collapsed === true} disabled={settings.collapsible === 'none'} onCheckedChange={value => onChange('collapsed',value)}/>{direction}</>}
    {id === 'side-navigation' && <>{direction}<Switch label={t('Disabled','غیرفعال')} checked={settings.disabled === true} onCheckedChange={value => onChange('disabled',value)}/></>}
    {id === 'pagination' && <><TextField type="number" label={t('Total pages','تعداد صفحات')} min={1} value={get(settings.totalPages,12)} onChange={event => onChange('totalPages',Math.max(1,Number(event.target.value)||1))}/><TextField type="number" label={t('Sibling pages','صفحات مجاور')} min={0} value={get(settings.siblingCount,1)} onChange={event => onChange('siblingCount',Math.max(0,Number(event.target.value)||0))}/><Switch label={t('First and last buttons','دکمه‌های اول و آخر')} checked={settings.showFirstLast !== false} onCheckedChange={value => onChange('showFirstLast',value)}/><Switch label={t('Disabled','غیرفعال')} checked={settings.disabled === true} onCheckedChange={value => onChange('disabled',value)}/>{direction}</>}
    {id === 'stepper' && <><Switch label={t('Allow navigation','اجازه پیمایش')} checked={settings.allowNavigation !== false} onCheckedChange={value => onChange('allowNavigation',value)}/>{direction}</>}
    {(id === 'tree' || id === 'table-of-contents') && <><Choices fa={fa} label={t('Icons','آیکون‌ها')} options={[["none",'None','هیچ'],['parents','Parents','والد'],['all','All','همه']]} value={get(settings.iconMode,'none')} onChange={value => onChange('iconMode',value)}/>{id === 'tree' && <Switch label={t('Expand controls','کنترل باز و بسته کردن')} checked={settings.showExpandControls !== false} onCheckedChange={value => onChange('showExpandControls',value)}/>} {direction}</>}
  </>;
}

function SizeControl({ fa, items = sizes, value, onChange }: { fa: boolean; items?: readonly Choice[]; value: string; onChange: (value: string) => void }) {
  const index = Math.max(0, items.findIndex(([id]) => id === value));
  const valueLabel = (index: number) => labelOf(items[index], fa);
  return <div className="button-playground-size">
    <span aria-hidden="true">{valueLabel(index)}</span>
    <Slider label={fa ? 'اندازه' : 'Size'} min={0} max={items.length - 1} step={1} mode="stepped" ticks
      value={index} showValue={false} valueFormatter={valueLabel} onValueChange={next => onChange(items[next][0])}/>
  </div>;
}

function GroupPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const model = groupExample(settings, fa);
  const [feedback, setFeedback] = useState('');
  const [iconsReady, setIconsReady] = useState(false);
  const iconContent = get(settings.content, 'labels') !== 'labels';
  const uid = useId();
  useEffect(() => {
    if (!iconContent || iconsReady) return;
    let active = true;
    void loadIcons().then(() => { if (active) setIconsReady(true); }).catch(() => undefined);
    return () => { active = false; };
  }, [iconContent, iconsReady]);
  const value = model.props.defaultValue;
  const actions = model.props.selection === 'none';
  const groupButtons = model.props.buttons ?? [];
  const render = (expanded: boolean) => {
    const buttons = groupButtons.map(button => ({ ...button, id: `${uid}-${expanded ? 'full' : 'stage'}-${button.value}`, icon: iconsReady ? button.icon : undefined }));
    const selected = (Array.isArray(value) ? value : value ? [value] : []).map(id => buttons.find(button => button.value === id)?.ariaLabel).filter(Boolean).join(t(', ', '، '));
    return <div className="button-playground-sample" dir={model.props.dir}>
      <div className="action-group-preview">
        <ButtonGroup {...model.props} buttons={buttons} value={value}
          onValueChange={next => onChange('selectionValue', next)}
          onAction={({ value }) => { if (actions) setFeedback(buttons.find(button => button.value === value)?.ariaLabel ?? ''); }}/>
        {model.overflow.length > 0 && <Menu label={t('More actions', 'اقدام‌های بیشتر')} dir={model.props.dir === 'rtl' ? 'rtl' : 'ltr'} trigger={<IconButton label={t('More actions', 'اقدام‌های بیشتر')} variant="filled" icon="menu"/>}
          items={model.overflow.map(item => ({ ...item, icon: iconsReady ? item.icon : undefined, onSelect: () => setFeedback(item.label) }))}/>}
      </div>
      {model.tools && buttons.filter(button => !button.disabled).map(button => <Tooltip key={button.id} for={button.id} text={button.ariaLabel} position="top"/>)}
      <p role="status">{actions ? feedback || t('Ready', 'آماده') : selected || t('No selection', 'بدون انتخاب')}</p>
    </div>;
  };
  return <Frame fa={fa} renderPreview={render} onReset={() => { onReset(); setFeedback(''); }} controls={<>
    <div className="button-playground-pair">
      <Choices fa={fa} label={t('Group', 'گروه')} options={[["standard", 'Standard', 'استاندارد'], ['connected', 'Connected', 'پیوسته']]} value={model.props.kind ?? 'standard'} onChange={value => onChange('kind', value)}/>
      <Choices fa={fa} label={t('Selection', 'انتخاب')} options={[['none', 'Actions', 'اقدام‌ها'], ['single', 'Single', 'تکی'], ['multi', 'Multiple', 'چندتایی']]} value={model.props.selection ?? 'single'} onChange={value => { setFeedback(''); onChange('selection', value); }}/>
    </div>
    <Choices fa={fa} label={t('Appearance', 'ظاهر')} options={appearances} value={get(settings.variant, 'filled')} onChange={value => onChange('variant', value)}/>
    {actions && <Choices fa={fa} label={t('Color','رنگ')} options={[["default",'Default','پیش‌فرض'],['neutral','Neutral','خنثی']]} value={get(settings.color,'default')} onChange={value => onChange('color',value)}/>}
    <SizeControl fa={fa} value={model.props.size ?? 'sm'} onChange={value => onChange('size', value)}/>
    <Choices fa={fa} label={t('Orientation','جهت چیدمان')} options={[["horizontal",'Horizontal','افقی'],['vertical','Vertical','عمودی']]} value={model.props.orientation ?? 'horizontal'} onChange={value => onChange('orientation',value)}/>
    {model.props.orientation === 'vertical' && <Choices fa={fa} label={t('Alignment','تراز')} options={[["left",'Left','چپ'],['center','Center','وسط'],['right','Right','راست']]} value={model.props.align ?? 'left'} onChange={value => onChange('align',value)}/>}
    <div className="button-playground-pair">
      <Choices fa={fa} label={t('Content', 'محتوا')} options={[["labels", 'Labels', 'برچسب'], ['icons', 'Icons', 'آیکون'], ['mixed', 'Mixed', 'ترکیبی']]} value={get(settings.content, 'labels')} onChange={value => onChange('content', value)}/>
      <Choices fa={fa} label={t('Items', 'تعداد')} options={['2','3','4','5'].map((value, i) => [value, value, ['۲','۳','۴','۵'][i]])} value={String(get(settings.count, 3))} onChange={value => onChange('count', Number(value))}/>
    </div>
    <div className="action-switches">
      <Switch label={t('Required', 'انتخاب الزامی')} disabled={actions} checked={!actions && settings.required === true} onCheckedChange={value => onChange('required', value)}/>
      <Switch label={t('Disable second item', 'غیرفعال‌کردن مورد دوم')} checked={settings.secondDisabled === true} onCheckedChange={value => onChange('secondDisabled', value)}/>
      <Switch label={t('Compact actions', 'اقدام‌های فشرده')} disabled={!actions} checked={actions && settings.compact === true} onCheckedChange={value => onChange('compact', value)}/>
      <Switch label={t('Action tooltips', 'راهنمای اقدام‌ها')} disabled={!actions} checked={model.tools} onCheckedChange={value => onChange('tooltips', value)}/>
      <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={(model.props.dir === 'rtl') ? 'rtl' : 'ltr'} onChange={value => onChange('rtl',value === 'rtl')}/>
    </div>
  </>}/>;
}

function SplitPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const uid = useId();
  const [feedback, setFeedback] = useState('');
  const props = splitExample(settings, fa);
  const { defaultExpanded: open, defaultSelected: selected, ...button } = props;
  const render = (expanded: boolean) => {
    const id = `${uid}-${expanded ? 'full' : 'stage'}`;
    return <div className="button-playground-sample" dir={button.dir}>
        <div className="action-split-preview" data-appearance={get(settings.variant, 'filled')} data-toggle={button.toggle || undefined}>
          <SplitButton {...button} id={id} expanded={open} selected={button.toggle ? selected : undefined}
            onExpandedChange={value => onChange('expanded', value)} onSelectedChange={value => onChange('selected', value)}
            onClick={() => setFeedback(button.ariaLabel ?? '')} onSelect={event => {
              onChange('item', event.value);
              if (typeof event.item?.label === 'string') setFeedback(event.item.label);
            }}/>
          {settings.tooltip === true && !open && !button.disabled && <Tooltip for={id} text={button.ariaLabel} position="top"/>}
        </div>
      <p role="status">{open ? t('Menu open', 'منو باز است') : feedback || t('Ready', 'آماده')}</p>
    </div>;
  };
  const onToggle = (key: string) => (value: boolean) => onChange(key, value);
  return <Frame fa={fa} renderPreview={render} onReset={() => { onReset(); setFeedback(''); }} controls={<>
    <Choices fa={fa} label={t('Appearance', 'ظاهر')} options={[...appearances,['ghost','Ghost','شفاف']]} value={get(settings.variant, 'filled')} onChange={value => onChange('variant', value)}/>
    {!button.toggle && <Choices fa={fa} label={t('Color','رنگ')} options={[["default",'Default','پیش‌فرض'],['neutral','Neutral','خنثی']]} value={get(settings.color,'default')} onChange={value => onChange('color',value)}/>}
    <Choices fa={fa} label={t('Menu appearance','ظاهر منو')} options={menuAppearanceChoices} value={button.menuAppearance ?? 'neutral'} onChange={value => onChange('menuAppearance',value)}/>
    <SizeControl fa={fa} value={button.size ?? 'sm'} onChange={value => onChange('size', value)}/>
    <TextField label={t('Primary action label', 'برچسب اقدام اصلی')} value={get(settings.text, t('Send', 'ارسال'))} onChange={event => onChange('text', event.target.value)}/>
    <div className="action-switches">
      <Switch label={t('Leading icon', 'آیکون آغازین')} checked={Boolean(button.icon)} disabled={settings.iconOnly === true} onCheckedChange={onToggle('leading')}/>
      <Switch label={t('Icon only', 'فقط آیکون')} checked={settings.iconOnly === true} onCheckedChange={onToggle('iconOnly')}/>
      <Switch label={t('Toggle primary', 'اقدام اصلی انتخابی')} checked={button.toggle} onCheckedChange={onToggle('toggle')}/>
      <Switch label={t('Tooltip', 'راهنما')} checked={settings.tooltip === true} onCheckedChange={onToggle('tooltip')}/>
      <Switch label={t('Selected item', 'مورد انتخاب‌شده')} checked={settings.selectedItem === true} onCheckedChange={onToggle('selectedItem')}/>
      <Switch label={t('Shortcuts', 'میان‌برها')} checked={settings.shortcuts === true} onCheckedChange={onToggle('shortcuts')}/>
      <Switch label={t('Open menu', 'باز کردن منو')} checked={open} disabled={button.disabled} onCheckedChange={onToggle('expanded')}/>
      <Switch label={t('Disabled', 'غیرفعال')} checked={button.disabled} onCheckedChange={value => { onChange('disabled', value); if (value) onChange('expanded', false); }}/>
      <Switch label={t('Compact width', 'پهنای فشرده')} checked={settings.compact === true} onCheckedChange={onToggle('compact')}/>
      <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={(button.dir === 'rtl') ? 'rtl' : 'ltr'} onChange={value => onToggle('rtl')(value === 'rtl')}/>
    </div>
  </>}/>;
}

const toggleGroupAppearances = [
  ['filled','Filled','پر'], ['tonal','Tonal','تونال'], ['outlined','Outlined','خطی'],
  ['elevated','Elevated','برجسته'], ['ghost','Ghost','شفاف'],
] as const;

function toggleGroupExample(settings: Settings, fa: boolean) {
  const options = [
    ['day','Day','روز','schedule'], ['week','Week','هفته','menu'],
    ['month','Month','ماه','calendar_month'], ['year','Year','سال','calendar_month'],
  ].slice(0,get(settings.count,3)).map(([value,en,persian,icon],index) => ({
    value, label:fa ? persian : en, icon:settings.content === 'labels' ? undefined : icon,
    disabled:index === 1 && settings.disabledItem === true,
  }));
  return {
    label:fa ? 'نمای تقویم' : 'Calendar view',
    options,
    variant:toggleGroupAppearances.find(([value]) => value === settings.variant)?.[0] ?? 'filled',
    size:sizes.find(([value]) => value === settings.size)?.[0] ?? 'md',
    orientation:settings.orientation === 'vertical' ? 'vertical' as const : 'horizontal' as const,
    align:settings.align === 'left' ? 'left' as const : settings.align === 'right' ? 'right' as const : 'center' as const,
    equalWidth:settings.equalWidth === true,
    iconOnly:settings.content === 'icons',
    required:settings.required !== false,
    disabled:settings.disabled === true,
    dir:get(settings.rtl,fa) ? 'rtl' as const : 'ltr' as const,
  };
}

function ToggleGroupPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const props = toggleGroupExample(settings,fa);
  const requested = get(settings.active,'day');
  const option = props.options.find(item => item.value === requested && !item.disabled);
  const selected = option?.value ?? (requested === '' && !props.required ? '' : 'day');
  return <Frame fa={fa} fullWidth onReset={onReset} renderPreview={() => <div className="button-playground-sample" dir={props.dir}>
    <ToggleGroup {...props} value={selected} onValueChange={value => onChange('active',value)}/>
    <p role="status">{props.options.find(item => item.value === selected)?.label ?? t('No selection','بدون انتخاب')}</p>
  </div>} controls={<>
    <Choices fa={fa} label={t('Appearance','ظاهر')} options={toggleGroupAppearances}
      value={props.variant} onChange={value => onChange('variant',value)}/>
    <Choices fa={fa} label={t('Content','محتوا')} options={[[ "both",'Icons and labels','آیکون و برچسب'],['labels','Labels only','فقط برچسب'],['icons','Icons only','فقط آیکون']]}
      value={get(settings.content,'both')} onChange={value => onChange('content',value)}/>
    <SizeControl fa={fa} value={props.size} onChange={value => onChange('size',value)}/>
    <Choices fa={fa} label={t('Orientation','جهت')} options={[[ "horizontal",'Horizontal','افقی'],['vertical','Vertical','عمودی']]}
      value={props.orientation} onChange={value => onChange('orientation',value)}/>
    {props.orientation === 'vertical' && <Choices fa={fa} label={t('Alignment','تراز')}
      options={[[ "left",'Left','چپ'],['center','Center','وسط'],['right','Right','راست']]}
      value={props.align} onChange={value => onChange('align',value)}/>}
    <Select label={t('Item count','تعداد گزینه‌ها')} value={String(props.options.length)}
      options={[2,3,4].map(value => ({value:String(value),label:value.toLocaleString(fa ? 'fa' : 'en')}))}
      onValueChange={value => onChange('count',Number(value))}/>
    <Select label={t('Selection','انتخاب')} value={selected || 'none'} disabled={props.disabled}
      options={[...props.options.filter(item => !item.disabled),...(!props.required ? [{value:'none',label:t('None','هیچ')}] : [])]}
      onValueChange={value => onChange('active',value === 'none' ? '' : value)}/>
    <div className="action-switches">
      <Switch label={t('Equal width','عرض یکسان')} checked={props.equalWidth || props.orientation === 'vertical'} disabled={props.orientation === 'vertical'} onCheckedChange={value => onChange('equalWidth',value)}/>
      <Switch label={t('Require selection','انتخاب الزامی')} checked={props.required} onCheckedChange={value => onChange('required',value)}/>
      <Switch label={t('Disable second item','غیرفعال کردن گزینه دوم')} checked={settings.disabledItem === true} onCheckedChange={value => onChange('disabledItem',value)}/>
      <Switch label={t('Disabled','غیرفعال')} checked={props.disabled} onCheckedChange={value => onChange('disabled',value)}/>
      <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={(props.dir === 'rtl') ? 'rtl' : 'ltr'} onChange={value => onChange('rtl',value === 'rtl')}/>
    </div>
  </>}/>;
}

function IconPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const [presses, setPresses] = useState(0);
  const uid = useId();
  const button = iconExample(settings, fa);
  const largeTarget = get(settings.target, true);
  const hoveredTarget = settings.overlay === true;
  const render = (expanded: boolean) => <div className="button-playground-sample" dir={button.dir} data-forced-colors={settings.forced === true || undefined}>
    <div className="action-icon-target" data-large={largeTarget || undefined} data-overlay={hoveredTarget || undefined}
      onClick={event => { if (largeTarget && event.target === event.currentTarget) event.currentTarget.querySelector('button')?.click(); }}>
      <IconButton {...button} id={`${uid}-${expanded ? 'full' : 'stage'}`} selected={button.toggle ? button.defaultSelected : undefined}
        onSelectedChange={value => onChange('selected', value)} onClick={() => { if (!button.toggle) setPresses(count => count + 1); }}/>
    </div>
    {get(settings.tooltip, true) && !button.disabled && <Tooltip for={`${uid}-${expanded ? 'full' : 'stage'}`} text={button.label} position="top"/>}
    <p role="status">{button.disabled ? t('Disabled', 'غیرفعال') : button.toggle ? (button.defaultSelected ? t('Selected', 'انتخاب‌شده') : t('Unselected', 'انتخاب‌نشده'))
      : presses ? t(`Activations · ${presses}`, `دفعات اجرا · ${presses.toLocaleString('fa')}`) : t('Ready', 'آماده')}</p>
  </div>;
  return <Frame fa={fa} renderPreview={render} onReset={() => { onReset(); setPresses(0); }} controls={<>
    <Choices fa={fa} label={t('Appearance', 'ظاهر')} options={iconAppearances} value={get(settings.variant, 'filled')} onChange={value => onChange('variant', value)}/>
    <div className="button-playground-pair">
      <Choices fa={fa} label={t('Color', 'رنگ')} options={[["default", 'Default', 'پیش‌فرض'], ['neutral', 'Neutral', 'خنثی'], ['error', 'Error', 'خطا']]} value={button.toggle ? 'default' : get(settings.color, 'default')} disabled={button.toggle} onChange={value => onChange('color', value)}/>
      <Choices fa={fa} label={t('Shape', 'شکل')} options={[["round", 'Round', 'گرد'], ['square', 'Square', 'مربعی']]} value={get(settings.shape, 'round')} onChange={value => onChange('shape', value)}/>
    </div>
    <SizeControl fa={fa} value={button.size ?? 'sm'} onChange={value => onChange('size', value)}/>
    <div className="button-playground-pair">
      <Choices fa={fa} label={t('Width', 'پهنا')} options={widths} value={button.width ?? 'default'} onChange={value => onChange('width', value)}/>
      <Choices fa={fa} label={t('Behavior', 'رفتار')} options={modes} value={button.toggle ? 'toggle' : 'action'} onChange={value => onChange('toggle', value === 'toggle')}/>
    </div>
    <Select label={t('Icon', 'آیکون')} options={iconChoices.map(([id, en, faText]) => ({ id, text:t(en, faText), icon:id }))}
      leadingIcon={button.icon} value={get(settings.icon, 'heart')} onValueChange={value => onChange('icon', value)}/>
    <div className="action-switches">
      <Switch label={t('Selected', 'انتخاب‌شده')} disabled={!button.toggle} checked={button.defaultSelected} onCheckedChange={value => onChange('selected', value)}/>
      <Switch label={t('Tooltip', 'راهنما')} checked={get(settings.tooltip, true)} onCheckedChange={value => onChange('tooltip', value)}/>
      <Switch label={t('48 dp pointer target', 'ناحیه لمس ۴۸ واحدی')} checked={largeTarget} onCheckedChange={value => onChange('target', value)}/>
      <Switch label={t('48 dp target overlay', 'نمایش ناحیه ۴۸ واحدی')} checked={hoveredTarget} onCheckedChange={value => onChange('overlay', value)}/>
      <Switch label={t('Disabled', 'غیرفعال')} checked={button.disabled} onCheckedChange={value => onChange('disabled', value)}/>
      <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={(button.dir === 'rtl') ? 'rtl' : 'ltr'} onChange={value => onChange('rtl',value === 'rtl')}/>
      <Switch label={t('Forced colors preview', 'پیش‌نمایش رنگ‌های اجباری')} checked={settings.forced === true} onCheckedChange={value => onChange('forced', value)}/>
    </div>
  </>}/>;
}

const messages = [
  ['Design review', 'بازبینی طرح'], ['Project files', 'پرونده‌های پروژه'], ['Meeting notes', 'یادداشت‌های جلسه'],
  ['Release schedule', 'زمان‌بندی انتشار'], ['Updated checklist', 'فهرست به‌روزشده'], ['Team updates', 'خبرهای تیم'],
  ['Studio booking', 'رزرو استودیو'], ['Weekly summary', 'خلاصه هفتگی'],
] as const;

function FabPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const [feedback, setFeedback] = useState('');
  const scroll = useRef<HTMLDivElement>(null);
  const { accentSeed: seed, resolvedTheme } = useMaterialFluid();
  const theme = { seed, dark: resolvedTheme === 'dark' };
  const button = fabExample(settings, fa, theme);
  const placement = get(settings.placement, 'bottom-end');
  const layout = get(settings.layout, 'compact');
  const entrance = settings.entrance === true;
  const action = <div key="fab-placement" className="action-fab-placement">
    <div key={entrance ? `${placement}-${layout}-${button.size}` : 'fab'} className="action-fab-motion" data-entrance={entrance || undefined}>
      <FAB {...button} onClick={() => setFeedback(t('Compose activated', 'نوشتن پیام فعال شد'))}/>
    </div>
  </div>;
  const render = (expanded: boolean) => <div className="button-playground-sample">
    <section className="action-fab-screen" data-hide-on-scroll={settings.hideOnScroll === true || undefined} data-layout={layout} data-placement={placement} data-fab-size={button.size} aria-label={t('Mail preview', 'پیش‌نمایش نامه')}>
      <header><AnimatedIcon name="mail"/><span>{t('Mail', 'نامه')}</span></header>
      {placement === 'top-start' && action}
      <div className="action-fab-messages" ref={expanded ? undefined : scroll} tabIndex={0} role="region" aria-label={t('Messages', 'پیام‌ها')} onScroll={event => { event.currentTarget.parentElement?.toggleAttribute('data-scrolled',event.currentTarget.scrollTop > 12); }}>
        <ul>{messages.map(message => <li key={message[0]}>{message[fa ? 1 : 0]}</li>)}</ul>
        <Button variant="ghost" onClick={() => setFeedback(t('End of messages', 'پایان پیام‌ها'))}>{t('Last focus target', 'آخرین هدف تمرکز')}</Button>
      </div>
      {placement !== 'top-start' && action}
    </section>
    <p role="status">{feedback || t('Ready', 'آماده')}</p>
  </div>;
  return <Frame fa={fa} fullWidth renderPreview={render} onReset={() => { onReset(); setFeedback(''); if (scroll.current) scroll.current.scrollTop = 0; }} controls={<>
    <Choices fa={fa} label={t('Color', 'رنگ')} options={fabColors} value={button.color ?? 'primary'} onChange={value => onChange('color', value)}/>
    <SizeControl fa={fa} items={fabSizes} value={button.size ?? 'medium'} onChange={value => onChange('size', value)}/>
    <div className="button-playground-pair">
      <Choices fa={fa} label={t('Window layout', 'چیدمان پنجره')} options={layoutChoices} value={layout} onChange={value => onChange('layout', value)}/>
      <Choices fa={fa} label={t('Placement', 'جایگاه')} options={placements} value={placement} onChange={value => onChange('placement', value)}/>
    </div>
    <Switch label={t('Hide on scroll','پنهان شدن هنگام پیمایش')} checked={settings.hideOnScroll === true} onCheckedChange={value => onChange('hideOnScroll',value)}/>
    <Switch label={t('Entrance motion', 'حرکت ورود')} checked={entrance} onCheckedChange={value => onChange('entrance', value)}/>
  </>}/>;
}

function fabMenuExample(settings: Settings, fa: boolean, theme: { seed: string; dark: boolean }) {
  const visual = fabExample(settings, fa, theme);
  const labels = [['Write note','نوشتن یادداشت','plus'], ['Create folder','ایجاد پوشه','folder'], ['Send message','ارسال پیام','mail'], ['Add reminder','افزودن یادآور','bell'], ['Upload file','بارگذاری پرونده','upload'], ['Save draft','ذخیره پیش‌نویس','check']];
  const items = labels.slice(0, get(settings.count, 3)).map(([en, persian, icon], index) => {
    const label = fa ? persian : en;
    return { id: String(index), icon, label: settings.long === true ? (fa ? label + ' در فضای کاری' : label + ' in the current workspace') : label };
  });
  const dir = get(settings.rtl, fa) ? 'rtl' as const : 'ltr' as const;
  const props = { label: fa ? 'ایجاد' : 'Create', size:visual.size,
    color:visual.color === 'neutral' ? 'neutral' as const : visual.color?.startsWith('secondary') ? 'secondary' as const : 'primary' as const,
    variant:visual.color?.endsWith('-container') ? 'tonal' as const : 'filled' as const,
    dir, items, defaultOpen:settings.open === true, presentation:'list' as const };
  return { props, visual };
}

function FabMenuPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const { accentSeed, resolvedTheme } = useMaterialFluid();
  const { props, visual } = fabMenuExample(settings, fa, { seed:accentSeed, dark:resolvedTheme === 'dark' });
  const [picked, setPicked] = useState('');
  const render = () => <div className="button-playground-sample" dir={props.dir}>
    <div className="action-fab-menu-preview" style={visual.style}>
      <FABMenu {...props} open={props.defaultOpen} onOpenChange={value => onChange('open', value)}
        onSelect={event => setPicked(String(event.item?.label ?? ''))}/>
    </div>
    <p role="status">{picked || t('Ready', 'آماده')}</p>
  </div>;
  return <Frame fa={fa} renderPreview={render} onReset={() => { onReset(); setPicked(''); }} controls={<>
    <Choices fa={fa} label={t('Color', 'رنگ')} options={fabColors} value={visual.color ?? 'primary'} onChange={value => onChange('color', value)}/>
    <SizeControl fa={fa} items={fabSizes} value={visual.size ?? 'medium'} onChange={value => onChange('size', value)}/>
    <Choices fa={fa} label={t('Direction', 'جهت')} options={[["ltr",'LTR','چپ‌به‌راست'],['rtl','RTL','راست‌به‌چپ']]} value={props.dir} onChange={value => onChange('rtl', value === 'rtl')}/>
    <Select label={t('Related action count','تعداد اقدام‌های مرتبط')} value={String(get(settings.count, 3))}
      options={[2,3,4,5,6].map(value => ({ value:String(value), label:value.toLocaleString(fa ? 'fa' : 'en') }))}
      onValueChange={value => onChange('count', Number(value))}/>
    <div className="action-switches">
      <Switch label={t('Open','باز')} checked={props.defaultOpen} onCheckedChange={value => onChange('open', value)}/>
      <Switch label={t('Long labels','برچسب‌های بلند')} checked={settings.long === true} onCheckedChange={value => onChange('long', value)}/>
    </div>
  </>}/>;
}

function tabsExample(settings: Settings, fa: boolean) {
  const labels = [['Overview','نمای کلی','home'], ['Updates','به‌روزرسانی‌ها','bell'], ['Files','پرونده‌ها','folder'], ['Team','تیم','person'], ['Activity','فعالیت','activity'], ['Settings','تنظیمات','settings']];
  return {
    variant: settings.variant === 'pills' ? 'pills' as const : 'cards' as const,
    label: fa ? 'پروژه' : 'Project',
    scrollable: settings.scrollable === true,
    autoActivate: settings.manual !== true,
    dir: get(settings.rtl, fa) ? 'rtl' as const : 'ltr' as const,
    items: labels.slice(0, get(settings.count, 3)).map(([en, persian, icon], index) => {
      const label = fa ? persian : en;
      const text = settings.long === true ? (fa ? label + ' و جزئیات پروژه' : label + ' and project details') : label;
      return { value:String(index), label:text, content:text, disabled:index === 1 && settings.secondDisabled === true,
        icon:settings.icons === true ? icon : undefined, badge:index === 1 && settings.badges === true ? 3 : undefined };
    }),
  };
}

function TabsPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const props = tabsExample(settings, fa);
  const render = () => <div className="button-playground-sample" dir={props.dir}>
    <Tabs {...props} className="action-tabs-preview"/>
  </div>;
  return <Frame fa={fa} fullWidth renderPreview={render} onReset={onReset} controls={<>
    <div className="button-playground-pair">
      <Choices fa={fa} label={t('Appearance','ظاهر')} options={[["cards",'Cards','کارت‌ها'],['pills','Pills','کپسولی']]}
        value={props.variant} onChange={value => onChange('variant', value)}/>
      <Choices fa={fa} label={t('Width','پهنا')} options={[["fixed",'Fixed','ثابت'],['scrollable','Scrollable','پیمایشی']]}
        value={props.scrollable ? 'scrollable' : 'fixed'} onChange={value => onChange('scrollable', value === 'scrollable')}/>
    </div>
    <div className="button-playground-pair">
      <Choices fa={fa} label={t('Keyboard activation','فعال‌سازی با صفحه‌کلید')} options={[["auto",'Automatic','خودکار'],['manual','Manual','دستی']]}
        value={props.autoActivate ? 'auto' : 'manual'} onChange={value => onChange('manual', value === 'manual')}/>
      <Select label={t('Item count','تعداد زبانه‌ها')} value={String(get(settings.count, 3))}
        options={[3,4,5,6].map(value => ({ value:String(value), label:value.toLocaleString(fa ? 'fa' : 'en') }))} onValueChange={value => onChange('count', Number(value))}/>
    </div>
    <div className="action-switches">
      {([['icons','Icons and labels','آیکون و برچسب'],['badges','Badges','نشان‌ها'],['secondDisabled','Disabled second tab','زبانه دوم غیرفعال'],['long','Long labels','برچسب‌های بلند']] as const).map(([key,en,faText]) =>
        <Switch key={key} label={t(en,faText)} checked={settings[key] === true} onCheckedChange={value => onChange(key, value)}/>)}
    </div>
    <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={props.dir} onChange={value => onChange('rtl',value === 'rtl')}/>
  </>}/>;
}

function timeExample(settings: Settings, fa: boolean) {
  return {
    label: fa ? 'زمان جلسه' : 'Meeting time', floatingLabel:settings.labelPlacement !== 'above', className:settings.labelPlacement !== 'above' && settings.labelPlacement !== 'floating' ? 'mf-field-separated-pills' : undefined,
    fieldAppearance: settings.fieldAppearance === 'surface' ? 'surface' as const : settings.fieldAppearance === 'outlined' ? 'outlined' as const : 'neutral' as const,
    menuAppearance: settings.menuAppearance === 'surface' ? 'surface' as const : 'neutral' as const,
    defaultValue: '09:30',
    presentation: settings.presentation === 'dialog' ? 'dialog' as const : 'field' as const,
    orientation: settings.orientation === 'vertical' ? 'vertical' as const : settings.orientation === 'horizontal' ? 'horizontal' as const : undefined,
    type: settings.type === 'input' ? 'input' as const : settings.type === 'wheel' ? 'wheel' as const : 'dial' as const,
    minuteStep: get(settings.minuteStep, 1),
    secondStep: get(settings.secondStep, 1),
    showSeconds: settings.showSeconds === true,
    infiniteWheels: settings.infiniteWheels === true,
    format: settings.format === '24h' ? '24h' as const : '12h' as const,
    disabled: settings.disabled === true,
  };
}

function TimePlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const props = timeExample(settings, fa);
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState('');
  return <Frame fa={fa} renderPreview={() => <div className="button-playground-sample">
    {props.presentation === 'dialog' && <Button disabled={props.disabled} onClick={() => setOpen(true)}>{time || t('Pick a time','انتخاب زمان')}</Button>}
    <TimePicker {...props} open={open} onOpenChange={setOpen} onValueChange={setTime}/>
  </div>} onReset={() => { onReset(); setOpen(false); setTime(''); }} controls={<>
    <Choices fa={fa} label={t('Orientation','جهت چیدمان')} options={[["vertical",'Vertical','عمودی'],['horizontal','Horizontal','افقی'],['auto','Adaptive','تطبیقی']]}
      value={props.orientation ?? 'auto'} onChange={value => onChange('orientation', value)}/>
    <Choices fa={fa} label={t('Initial mode','حالت آغازین')} options={[["dial",'Dial','ساعت'],['input','Text input','ورود متن'],['wheel','Wheels','چرخشی']]}
      value={props.type} onChange={value => onChange('type', value)}/>
    <Choices fa={fa} label={t('Menu appearance','ظاهر منو')} options={menuAppearanceChoices} value={props.menuAppearance} onChange={value => onChange('menuAppearance',value)}/>
    <Choices fa={fa} label={t('Presentation','نمایش')} options={[[ 'dialog','Dialog','گفت‌وگو'],['field','Field','فیلد']]} value={props.presentation} onChange={value => { setOpen(false);onChange('presentation',value); }}/>
    {props.presentation === 'field' && <Choices fa={fa} label={t('Label placement','جایگاه برچسب')} options={[[ 'floating','Floating','شناور'],['pill','Separate pills','کپسول جدا'],['above','Above','بالا']]} value={settings.labelPlacement === 'above' ? 'above' : settings.labelPlacement === 'floating' ? 'floating' : 'pill'} onChange={value => onChange('labelPlacement',value)}/>}
    {props.presentation === 'field' && <Choices fa={fa} label={t('Appearance','ظاهر')} options={[["neutral",'Neutral','خنثی'],['surface','Surface','سطح'],['outlined','Outlined','خطی']]} value={props.fieldAppearance} onChange={value => onChange('fieldAppearance',value)}/>}
    <Choices fa={fa} label={t('Minute step','گام دقیقه')} options={[["1",'1 minute','۱ دقیقه'],['5','5 minutes','۵ دقیقه'],['15','15 minutes','۱۵ دقیقه']]}
      value={String(props.minuteStep)} onChange={value => onChange('minuteStep', Number(value))}/>
    {props.showSeconds && <Choices fa={fa} label={t('Second step','گام ثانیه')} options={[["1",'1 second','۱ ثانیه'],['5','5 seconds','۵ ثانیه'],['15','15 seconds','۱۵ ثانیه']]}
      value={String(props.secondStep)} onChange={value => onChange('secondStep', Number(value))}/>}
    <Choices fa={fa} label={t('Hour cycle','چرخه ساعت')} options={[["12h",'12 hour','۱۲ ساعته'],['24h','24 hour','۲۴ ساعته']]}
      value={props.format} onChange={value => onChange('format', value)}/>
    <Switch label={t('Show seconds','نمایش ثانیه')} checked={props.showSeconds} onCheckedChange={value => onChange('showSeconds', value)}/>
    {props.type === 'wheel' && <Switch label={t('Infinite scroll','پیمایش بی‌پایان')} checked={props.infiniteWheels} onCheckedChange={value => onChange('infiniteWheels', value)}/>}
    <Switch label={t('Disabled','غیرفعال')} checked={props.disabled} onCheckedChange={value => { setOpen(false); onChange('disabled', value); }}/>
  </>}/>;
}

function dialogExample(settings: Settings, fa: boolean) {
  return {
    title: fa ? 'ویرایش پروژه' : 'Edit project',
    size: settings.presentation === 'fullscreen' ? 'fullscreen' as const : undefined,
    role: settings.alert === true ? 'alertdialog' as const : 'dialog' as const,
    autofocus: true,
    closeOnEscape: settings.dismiss !== false,
    closeOnOverlayClick: settings.dismiss !== false,
  };
}

function useCompactViewport() {
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 599px)').matches);
  useEffect(() => {
    const viewport = matchMedia('(max-width: 599px)');
    const onChange = () => setCompact(viewport.matches);
    viewport.addEventListener('change', onChange);
    return () => viewport.removeEventListener('change', onChange);
  }, []);
  return compact;
}

function DialogPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const props = dialogExample(settings, fa);
  const [open, setOpen] = useState(false);
  const compact = useCompactViewport();
  const render = () => <div className="button-playground-sample">
    <Dialog {...props} open={open} onOpenChange={setOpen} size={settings.presentation === 'adaptive' && compact ? 'fullscreen' : props.size}
      trigger={<Button>{t('Open dialog','باز کردن گفت‌وگو')}</Button>}
      footer={<Button onClick={() => setOpen(false)}>{t('Done','انجام شد')}</Button>}>
      {settings.focus === 'headline' && <p tabIndex={-1} data-dialog-autofocus>{props.title}</p>}
      {settings.icon === true && <AnimatedIcon name="settings"/>}
      <TextField label={t('Project name','نام پروژه')} defaultValue="Studio"/>
      {settings.long === true && Array.from({length:10}, (_, index) => <p key={index}>{t('Review the project details before saving.', 'پیش از ذخیره، جزئیات پروژه را بررسی کنید.')}</p>)}
    </Dialog>
  </div>;
  return <Frame fa={fa} renderPreview={render} onReset={() => { onReset(); setOpen(false); }} controls={<>
    <Choices fa={fa} label={t('Presentation','نمایش')} options={[["basic",'Basic','پایه'],['fullscreen','Full screen','تمام‌صفحه'],['adaptive','Adaptive','تطبیقی']]}
      value={get(settings.presentation,'basic')} onChange={value => onChange('presentation',value)}/>
    <Choices fa={fa} label={t('Initial focus','تمرکز آغازین')} options={[["control",'First control','کنترل اول'],['headline','Headline','عنوان']]}
      value={get(settings.focus,'control')} onChange={value => onChange('focus',value)}/>
    <div className="action-switches">
      {([['alert','Alert semantics','معنای هشدار'],['icon','Icon','آیکون'],['dismiss','Dismiss with Escape or scrim','بستن با خروج یا پس‌زمینه'],['long','Long scrolling content','محتوای بلند']] as const).map(([key,en,faText]) =>
        <Switch key={key} label={t(en,faText)} checked={get(settings[key],key === 'dismiss')} onCheckedChange={value => onChange(key,value)}/>)}
    </div>
  </>}/>;
}

type FieldPlaygroundId = 'date-picker' | 'select' | 'combobox' | 'multi-select' | 'radio-group';
function fieldExample(id: FieldPlaygroundId, settings: Settings, fa: boolean) {
  const label = get(settings.label, id === 'date-picker' ? (fa ? 'تاریخ شروع' : 'Start date') : (fa ? 'نوع پروژه' : 'Project type'));
  const disabled = settings.disabled === true;
  const className = settings.labelPlacement !== 'above' && settings.labelPlacement !== 'floating' ? 'mf-field-separated-pills' : undefined;
  const fieldAppearance = settings.fieldAppearance === 'surface' ? 'surface' as const : settings.fieldAppearance === 'outlined' ? 'outlined' as const : 'neutral' as const;
  const menuAppearance = settings.menuAppearance === 'surface' ? 'surface' as const : 'neutral' as const;
  const options = (settings.noOptions === true ? [] : [['design','Design','طراحی'],['research','Research','پژوهش'],['development','Development','توسعه']])
    .map(([value,en,persian],i) => ({value,label:(fa ? persian : en) + (settings.long === true ? (fa ? ' برای فضای کاری مشترک' : ' for the shared workspace') : ''),disabled:i===1&&settings.disableOption===true}));
  if(id === 'date-picker') return {name:'DatePicker' as const,props:{label,disabled,className,fieldAppearance,menuAppearance,floatingLabel:settings.labelPlacement !== 'above',
    locale:(settings.calendarLocale === 'en' || !fa && settings.calendarLocale !== 'fa' ? 'en-US' : 'fa-IR') +
      (settings.weekStart === 'monday' ? '-u-fw-mon' : settings.weekStart === 'sunday' ? '-u-fw-sun' : settings.weekStart === 'saturday' ? '-u-fw-sat' : ''),
    initialMode:settings.calendarMode === 'input' ? 'input' as const : 'calendar' as const,
    dateView:settings.dateView === 'wheel' ? 'wheel' as const : 'calendar' as const,
    defaultValue:settings.emptyDate === false ? '2026-12-05' : undefined,
    presentation:settings.presentation === 'button' ? 'button' as const : 'field' as const,
    variant:settings.variant === 'modal' ? 'modal' as const : settings.variant === 'fullscreen' ? 'fullscreen' as const : 'docked' as const,
    selectionMode:settings.range === true ? 'range' as const : 'single' as const,
    calendar:settings.calendar === 'persian' || (fa && settings.calendar !== 'gregorian') ? 'persian' as const : 'gregorian' as const,
    initialView:settings.calendarView === 'year' ? 'year' as const : settings.calendarView === 'month' ? 'month' as const : 'day' as const,
    readOnly:settings.readOnly === true, required:settings.required === true, allowInput:settings.allowInput !== false}};
  if(id === 'radio-group') {
    const radioOptions = [
      ['compact','Compact','فشرده'],['standard','Standard','استاندارد'],['comfortable','Comfortable','راحت'],
      ['spacious','Spacious','جادار'],['wide','Wide','عریض'],
    ].slice(0,get(settings.count,3)).map(([value,en,persian],index) => ({
      value,label:(fa ? persian : en) + (settings.long === true ? (fa ? ' برای فضای کاری مشترک' : ' for the shared workspace') : ''),
      disabled:index === 1 && settings.disableOption === true,
    }));
    if(settings.noPreference === true) radioOptions.push({value:'none',label:fa ? 'بدون ترجیح' : 'No preference',disabled:false});
    return {name:'RadioGroup' as const,props:{label:get(settings.label,fa ? 'تراکم چیدمان' : 'Layout density'),disabled,options:radioOptions,
      defaultValue:settings.initial === 'empty' ? null : 'compact',
      dir:settings.rtl ? 'rtl' as const : 'ltr' as const,
      direction:settings.horizontal === true ? 'horizontal' as const : 'vertical' as const,
      labelBefore:settings.labelBefore === true}};
  }
  const props = {label,disabled,className,fieldAppearance,menuAppearance,floatingLabel:settings.labelPlacement !== 'above',options,placeholder:get(settings.placeholder,fa ? 'انتخاب کنید' : 'Choose an option')};
  if(id === 'combobox') return {name:'Combobox' as const,props:{...props,allowCustom:settings.custom === true}};
  if(id === 'multi-select') return {name:'MultiSelect' as const,props:{...props,chipOverflow:settings.chipOverflow === 'wrap' ? 'wrap' as const : 'scroll' as const,chipMaxHeight:Math.max(0,get(settings.chipMaxHeight,0)),chipColor:chipColors.find(([value]) => value === settings.chipColor)?.[0] ?? 'primary',defaultValue:settings.selected === true ? ['design'] : undefined}};
  return {name:'Select' as const,props:{...props,dir:settings.rtl ? 'rtl' as const : 'ltr' as const, error:settings.error === true, required:settings.required === true,defaultValue:settings.selected === true ? 'design' : undefined}};
}

function FieldPlayground({id,fa,settings,onChange,onReset}:PlaygroundProps & {id:FieldPlaygroundId}) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const model = fieldExample(id,settings,fa);
  const [resetKey,setResetKey] = useState(0);
  const [radioSelection,setRadioSelection] = useState<string>();
  const compact = useCompactViewport();
  const render = () => <div className="popover-playground-panel choice-playground-panel" data-compact={settings.compact === true || undefined} data-radio-horizontal={id === 'radio-group' && settings.horizontal === true || undefined}>
    {model.name === 'DatePicker' ? <DatePicker key={String(settings.calendarView) + ':' + String(settings.emptyDate)} {...model.props} variant={settings.variant === 'adaptive' && compact ? 'fullscreen' : model.props.variant}/>
      : model.name === 'RadioGroup' ? <RadioGroup key={resetKey + ':' + String(model.props.defaultValue)} {...model.props} onValueChange={setRadioSelection}/>
      : model.name === 'Combobox' ? <Combobox {...model.props}/>
      : model.name === 'MultiSelect' ? <MultiSelect key={String(settings.selected)} {...model.props}/>
      : <Select key={String(settings.selected)} {...model.props}/>}
  </div>;
  return <Frame fa={fa} renderPreview={render} onReset={() => { onReset();setResetKey(key=>key+1);setRadioSelection(undefined); }} controls={<>
    <TextField label={t('Label','برچسب')} value={model.props.label} onChange={event => onChange('label',event.target.value)}/>
    {id !== 'radio-group' && <Choices fa={fa} label={t('Label placement','جایگاه برچسب')} options={[[ 'floating','Floating','شناور'],['pill','Separate pills','کپسول جدا'],['above','Above','بالا']]} value={settings.labelPlacement === 'above' ? 'above' : settings.labelPlacement === 'floating' ? 'floating' : 'pill'} onChange={value => onChange('labelPlacement',value)}/>}
    {id === 'date-picker' && <>
      <Choices fa={fa} label={t('Date selection','انتخاب تاریخ')} options={[[ 'calendar','Calendar','تقویم'],['wheel','Wheels','چرخشی']]} value={get(settings.dateView,'calendar')} onChange={value => onChange('dateView',value)}/>
      {settings.presentation !== 'button' && <Choices fa={fa} label={t('Appearance','ظاهر')} options={[["neutral",'Neutral','خنثی'],['surface','Surface','سطح'],['outlined','Outlined','خطی']]} value={get(settings.fieldAppearance,'neutral')} onChange={value => onChange('fieldAppearance',value)}/>}
      <Choices fa={fa} label={t('Menu appearance','ظاهر منو')} options={menuAppearanceChoices} value={get(settings.menuAppearance,'neutral')} onChange={value => onChange('menuAppearance',value)}/>
      <Choices fa={fa} label={t('Trigger','محرک')} options={[[ 'field','Field','فیلد'],['button','Button','دکمه']]}
        value={get(settings.presentation,'field')} onChange={value => onChange('presentation',value)}/>
      <Choices fa={fa} label={t('Presentation','نمایش')} options={[[ 'docked','Docked','ثابت'],['modal','Modal','محاوره‌ای'],['fullscreen','Full screen','تمام‌صفحه'],['adaptive','Adaptive','تطبیقی']]}
        value={get(settings.variant,'docked')} onChange={value => onChange('variant',value)}/>
      <Choices fa={fa} label={t('Locale','زبان')} options={[[ 'en','English','انگلیسی'],['fa','Persian','فارسی']]} value={get(settings.calendarLocale,fa ? 'fa' : 'en')} onChange={value => onChange('calendarLocale',value)}/>
      <Choices fa={fa} label={t('Week starts on','آغاز هفته')} options={[[ 'locale','Locale','زبان'],['saturday','Saturday','شنبه'],['sunday','Sunday','یکشنبه'],['monday','Monday','دوشنبه']]} value={get(settings.weekStart,'locale')} onChange={value => onChange('weekStart',value)}/>
      <Choices fa={fa} label={t('Initial mode','حالت آغازین')} options={[[ 'calendar','Calendar','تقویم'],['input','Text input','ورود متن']]} value={get(settings.calendarMode,'calendar')} disabled={settings.variant === 'modal' || settings.allowInput === false} onChange={value => onChange('calendarMode',value)}/>
      <Switch label={t('Empty value','مقدار خالی')} checked={settings.emptyDate !== false} onCheckedChange={value => onChange('emptyDate',value)}/>
      <Choices fa={fa} label={t('Calendar','تقویم')} options={[[ 'gregorian','Gregorian','میلادی'],['persian','Persian','شمسی']]} value={get(settings.calendar,fa ? 'persian' : 'gregorian')} onChange={value => onChange('calendar',value)}/>
      <Choices fa={fa} label={t('Initial view','نمای آغازین')} options={[[ 'day','Day','روز'],['month','Month','ماه'],['year','Year','سال']]} value={get(settings.calendarView,'day')} onChange={value => onChange('calendarView',value)}/>
      <Switch label={t('Allow typing','اجازه تایپ')} checked={settings.allowInput !== false} onCheckedChange={value => onChange('allowInput',value)}/>
      <Switch label={t('Required','الزامی')} checked={settings.required === true} onCheckedChange={value => onChange('required',value)}/>
      <Switch label={t('Read only','فقط خواندنی')} checked={settings.readOnly === true} onCheckedChange={value => onChange('readOnly',value)}/>
      <Switch label={t('Select a range','انتخاب بازه')} checked={settings.range === true} onCheckedChange={value => onChange('range',value)}/>
    </>}
    {id === 'radio-group' && <>
      <Choices fa={fa} label={t('Orientation','جهت چیدمان')} options={[[ 'vertical','Vertical','عمودی'],['horizontal','Horizontal','افقی']]}
        value={settings.horizontal === true ? 'horizontal' : 'vertical'} onChange={value => onChange('horizontal',value === 'horizontal')}/>
      <Select label={t('Option count','تعداد گزینه‌ها')} value={String(get(settings.count,3))}
        options={[2,3,4,5].map(value=>({value:String(value),label:value.toLocaleString(fa ? 'fa' : 'en')}))}
        onValueChange={value=>onChange('count',Number(value))}/>
      <Choices fa={fa} label={t('Initial selection','انتخاب آغازین')} options={[[ 'selected','Selected','انتخاب‌شده'],['empty','Empty','خالی']]}
        value={get(settings.initial,'selected')} onChange={value => { setRadioSelection(undefined);onChange('initial',value); }}/>
      <Switch label={t('No preference option','گزینه بدون ترجیح')} checked={settings.noPreference === true} onCheckedChange={value => onChange('noPreference',value)}/>
      <Switch label={t('Long labels','برچسب‌های بلند')} checked={settings.long === true} onCheckedChange={value => onChange('long',value)}/>
      {model.name === 'RadioGroup' && <output>{t('Selected option','گزینه انتخاب‌شده')} · {model.props.options.find(option => option.value === (radioSelection ?? model.props.defaultValue))?.label ?? t('None','هیچ')}</output>}
      <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={settings.rtl ? 'rtl' : 'ltr'} onChange={value => onChange('rtl',value === 'rtl')}/>
      <Switch label={t('Label before control','برچسب پیش از کنترل')} checked={settings.labelBefore === true} onCheckedChange={value => onChange('labelBefore',value)}/>
    </>}
    {(id === 'select' || id === 'combobox' || id === 'multi-select') && <>
      <Choices fa={fa} label={t('Appearance','ظاهر')} options={[[ 'neutral','Neutral','خنثی'],['surface','Surface','سطح'],['outlined','Outlined','خطی']]} value={get(settings.fieldAppearance,'neutral')} onChange={value => onChange('fieldAppearance',value)}/>
      <Choices fa={fa} label={t('Menu appearance','ظاهر منو')} options={menuAppearanceChoices} value={get(settings.menuAppearance,'neutral')} onChange={value => onChange('menuAppearance',value)}/>
      {id === 'multi-select' && <Choices fa={fa} label={t('Chip color','رنگ تراشه')} options={chipColors} value={get(settings.chipColor,'primary')} onChange={value => onChange('chipColor',value)}/>}
      {id === 'multi-select' && <Choices fa={fa} label={t('Chip layout','چیدمان تراشه')} options={[["wrap",'Wrap','چند خط'],['scroll','Scroll','پیمایش']]} value={get(settings.chipOverflow,'scroll')} onChange={value => onChange('chipOverflow',value)}/>}
      {id === 'multi-select' && settings.chipOverflow === 'wrap' && <TextField type="number" label={t('Maximum chip height (0 = unlimited)','بیشینه ارتفاع تراشه‌ها (۰ = نامحدود)')} min={0} value={get(settings.chipMaxHeight,0)} onChange={event => onChange('chipMaxHeight',Math.max(0,Number(event.target.value)))}/>}
      <TextField label={t('Placeholder','متن راهنما')} value={model.name === 'Select' || model.name === 'Combobox' || model.name === 'MultiSelect' ? model.props.placeholder : ''} onChange={event => onChange('placeholder',event.target.value)}/>
      <Switch label={t('No options','بدون گزینه')} checked={settings.noOptions === true} onCheckedChange={value => onChange('noOptions',value)}/>
      <Switch label={t('Compact width','پهنای فشرده')} checked={settings.compact === true} onCheckedChange={value => onChange('compact',value)}/>
      <Switch label={t('Long value and label','برچسب و مقدار بلند')} checked={settings.long === true} onCheckedChange={value => onChange('long',value)}/>
    </>}
    {id === 'select' && <>
      <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={settings.rtl ? 'rtl' : 'ltr'} onChange={value => onChange('rtl',value === 'rtl')}/>
      <Switch label={t('Required','الزامی')} checked={settings.required === true} onCheckedChange={value => onChange('required',value)}/>
      <Switch label={t('Error','خطا')} checked={settings.error === true} onCheckedChange={value => onChange('error',value)}/>
    </>}
    {id !== 'date-picker' && <Switch label={t('Disable second option','غیرفعال‌کردن گزینه دوم')} checked={settings.disableOption === true} onCheckedChange={value => onChange('disableOption',value)}/>}
    {id === 'combobox' && <Switch label={t('Allow custom value','اجازه مقدار دلخواه')} checked={settings.custom === true} onCheckedChange={value => onChange('custom',value)}/>}
    {(id === 'select' || id === 'multi-select') && <Switch label={t('Preselect design','انتخاب اولیه طراحی')} checked={settings.selected === true} onCheckedChange={value => onChange('selected',value)}/>}
    <Switch label={t('Disabled','غیرفعال')} checked={model.props.disabled} onCheckedChange={value => onChange('disabled',value)}/>
  </>}/>;
}

type SelectionPlaygroundId = 'checkbox' | 'checkbox-group' | 'switch';
function selectionExample(id: SelectionPlaygroundId, settings: Settings, fa: boolean) {
  const isSwitch = id === 'switch';
  const grouped = !isSwitch && get(settings.grouped, id === 'checkbox-group');
  const label = get(settings.label, isSwitch ? (fa ? 'اعلان‌ها' : 'Notifications') : (fa ? 'دریافت خبرها' : 'Receive updates'));
  const longLabel = fa ? label + ' و دریافت خلاصه هفتگی پروژه' : label + ' and receive the weekly project summary';
  const common = { label:settings.long === true ? longLabel : label, disabled: settings.disabled === true, defaultChecked:settings.selected === true };
  const items = [{ id:'project', label:fa ? 'خبرهای پروژه' : 'Project updates' }, { id:'weekly', label:fa ? 'خلاصه هفتگی' : 'Weekly summary' }];
  const error = settings.error === true;
  if (grouped) return { name:'CheckboxGroup' as const, props:{ label:common.label, disabled:common.disabled, error, items, collapsible:settings.collapsible === true, defaultValue:common.defaultChecked ? items.map(item => item.id) : [] } };
  if (isSwitch) return { name:'Switch' as const, props:{ ...common, size: settings.size === 'sm' ? 'sm' as const : settings.size === 'lg' ? 'lg' as const : 'md' as const, dir:get(settings.rtl, fa) ? 'rtl' as const : 'ltr' as const,
    icon:settings.icons !== 'none' ? 'check' : null,
    unselectedIcon:settings.icons === 'both' ? 'close' : null } };
  return { name:'Checkbox' as const, props:{ ...common, error, indeterminate:settings.mixed === true } };
}

function SelectionPlayground({ id, fa, settings, onChange, onReset }: PlaygroundProps & { id:SelectionPlaygroundId }) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const example = selectionExample(id, settings, fa);
  const items = example.name === 'CheckboxGroup' ? example.props.items : [];
  const checked = settings.selected === true;
  const selectedIds = Array.isArray(settings.selectedIds) ? settings.selectedIds.filter((value): value is string => typeof value === 'string') : checked ? items.map(item => item.id) : [];
  const selected = example.name === 'CheckboxGroup' ? selectedIds.length === items.length : checked;
  const render = () => <div className="button-playground-sample">
    {example.name === 'CheckboxGroup'
      ? <CheckboxGroup {...example.props} value={selectedIds} onValueChange={value => onChange('selectedIds', value)}/>
      : example.name === 'Switch'
        ? <Switch {...example.props} checked={selected} onCheckedChange={value => onChange('selected', value)}/>
        : <Checkbox {...example.props} checked={selected} aria-label={example.props.label || t('Receive updates','دریافت خبرها')}
          onCheckedChange={value => { onChange('selected',value === true);onChange('mixed',false); }}/>}
    <p role="status">{(example.name === 'CheckboxGroup' && selectedIds.length && !selected) || (example.name === 'Checkbox' && example.props.indeterminate)
      ? t('Partially selected','بخشی انتخاب شده') : selected ? t('Selected','انتخاب‌شده') : t('Not selected','انتخاب‌نشده')}</p>
  </div>;
  return <Frame fa={fa} renderPreview={render} onReset={onReset} controls={<>
    {id === 'switch' ? <>
      <Choices fa={fa} label={t('Icons','آیکون‌ها')} options={[["none",'None','بدون آیکون'],['on','On only','فقط روشن'],['both','On and off','روشن و خاموش']]}
        value={get(settings.icons,'on')} onChange={value => onChange('icons',value)}/>
      <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={(get(settings.rtl,fa)) ? 'rtl' : 'ltr'} onChange={value => onChange('rtl',value === 'rtl')}/>
    </> : <>
      <Choices fa={fa} label={t('Mode','حالت')} options={[["single",'Single choice','انتخاب تکی'],['group','Parent and children','والد و فرزندان']]}
        value={example.name === 'CheckboxGroup' ? 'group' : 'single'} onChange={value => onChange('grouped',value === 'group')}/>
      <TextField label={t('Checkbox label','برچسب انتخاب')} value={get(settings.label,t('Receive updates','دریافت خبرها'))} onChange={event => onChange('label',event.target.value)}/>
    </>}
    <div className="action-switches">
      <Switch label={t('Selected','انتخاب‌شده')} checked={selected} onCheckedChange={value => { onChange('selected',value); onChange('selectedIds',undefined); onChange('mixed',false); }}/>
      {example.name === 'Checkbox' && <Switch label={t('Indeterminate','نامعین')} checked={example.props.indeterminate} onCheckedChange={value => onChange('mixed',value)}/>}
      {example.name === 'CheckboxGroup' && <Switch label={t('Expandable','بازشدنی')} checked={example.props.collapsible} onCheckedChange={value => onChange('collapsible',value)}/>}
      {id !== 'switch' && <Switch label={t('Error state','وضعیت خطا')} checked={settings.error === true} onCheckedChange={value => onChange('error',value)}/>}
      <Switch label={t('Long label','برچسب بلند')} checked={settings.long === true} onCheckedChange={value => onChange('long',value)}/>
      <Switch label={t('Disabled','غیرفعال')} checked={settings.disabled === true} onCheckedChange={value => onChange('disabled',value)}/>
    </div>
  </>}/>;
}

const chipColors = [
  ['outline','Outline','خطی'],['neutral','Neutral','خنثی'],['surface','Surface','سطح'],['primary','Primary','اصلی'],['tonal','Tonal','تونال'],['blue','Blue','آبی'],
  ['teal','Teal','سبزآبی'],['green','Green','سبز'],['amber','Amber','کهربایی'],
  ['rose','Rose','صورتی'],['violet','Violet','بنفش'],['error','Error','خطا'],
] as const;

function chipExample(settings: Settings, fa: boolean) {
  const color = chipColors.find(([value]) => value === settings.color)?.[0];
  const type = settings.type === 'assist' ? 'assist' as const : settings.type === 'filter' ? 'filter' as const : settings.type === 'suggestion' ? 'suggestion' as const : 'input' as const;
  const fallback = fa ? 'طراحی' : 'Design';
  return [get(settings.label,fallback) || fallback, fa ? 'توسعه' : 'Development', fa ? 'پژوهش' : 'Research'].slice(0, settings.mode === 'single' ? 1 : 3).map((label,index) => ({
    type, label, value:String(index),
    color:color ?? "outline" as const,
    leadingIcon:settings.leading === 'icon' ? 'check' : undefined,
    avatar:settings.leading === 'avatar' ? label.slice(0,1) : undefined,
    selected:index === 0 && settings.selected === true,
    trailingIcon:type === 'filter' && settings.trailing === true ? 'chevron-down' : undefined,
    draggable:type === 'input',
    disabled:settings.disabled === true,
  }));
}

function ChipsPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const chips = chipExample(settings,fa);
  const size = settings.size === 'sm' || settings.size === 'lg' ? settings.size : 'md';
  return <Frame fa={fa} renderPreview={() => settings.mode === "single" ? <Chip {...chips[0]} size={size}/> : <Chips chips={chips} size={size}/>} onReset={onReset} controls={<>
    <Choices fa={fa} label={t('Composition','ترکیب')} options={[["single",'Single chip','چیپ تکی'],['set','Chip set','گروه چیپ']]} value={get(settings.mode,'set')} onChange={value => onChange('mode',value)}/>
    <Choices fa={fa} label={t('Type','نوع')} options={[["assist",'Assist','کمکی'],['filter','Filter','فیلتر'],['input','Input','ورودی'],['suggestion','Suggestion','پیشنهاد']]} value={chips[0].type} onChange={value => onChange('type',value)}/>
    <Choices fa={fa} label={t('Color','رنگ')} options={chipColors} value={chips[0].color ?? 'outline'} onChange={value => onChange('color',value)}/>
    <TextField label={t('Chip label','برچسب چیپ')} value={get(settings.label,t('Design','طراحی'))} onChange={event => onChange('label',event.target.value)}/>
    <Choices fa={fa} label={t('Leading content','محتوای آغازین')} options={[["none",'None','هیچ'],['icon','Icon','آیکون'],['avatar','Avatar','تصویر کاربر'],['image','Image','تصویر']]} value={get(settings.leading,'none')} onChange={value => onChange('leading',value)}/>
    <div className="action-switches">
      <Switch label={t('Selected','انتخاب‌شده')} checked={settings.selected === true} disabled={chips[0].type !== 'filter' && chips[0].type !== 'input'} onCheckedChange={value => onChange('selected',value)}/>
      <Switch label={t('Trailing icon','آیکون پایانی')} checked={settings.trailing === true} disabled={chips[0].type !== 'filter'} onCheckedChange={value => onChange('trailing',value)}/>
      <Switch label={t('Disabled','غیرفعال')} checked={settings.disabled === true} onCheckedChange={value => onChange('disabled',value)}/>
    </div>
  </>}/>;
}

function toolbarExample(settings: Settings, fa: boolean) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const call = settings.scenario === 'call';
  const browser = get(settings.scenario,'browser') === 'browser';
  const items = (settings.bottomBar === true ? [[t('Search','جستجو'),'search'],[t('Mark unread','خوانده‌نشده'),'mail'],[t('Archive','بایگانی'),'folder']]
    : call ? [[t('Mute microphone','بی‌صدا کردن'),'settings'],[t('Speaker','بلندگو'),'volume_up'],[t('Camera','دوربین'),'photo_camera'],[t('End call','پایان تماس'),'close']]
    : browser ? [[t('Back','بازگشت'),'arrow-left'],[t('Forward','جلو'),'arrow-right'],[t('Search','جستجو'),'search'],[t('Refresh','تازه‌سازی'),'refresh']]
    : [[t('Save','ذخیره'),'check'],[t('Copy','کپی'),'copy'],[t('Share','اشتراک‌گذاری'),'send'],[t('More actions','اقدام‌های بیشتر'),'menu']]).map(([label,icon]) => ({label,icon}));
  return { ariaLabel:t('Actions','اقدام‌ها'), items, variant:settings.variant === 'docked' ? 'docked' as const : 'floating' as const,
    orientation:settings.orientation === 'vertical' ? 'vertical' as const : 'horizontal' as const,
    dir:get(settings.rtl,fa) ? 'rtl' as const : 'ltr' as const, color:settings.color === 'vibrant' ? 'vibrant' as const : 'standard' as const };
}

function ToolbarPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const props = toolbarExample(settings,fa);
  const docked = props.variant === 'docked';
  const bottomBar = settings.bottomBar === true;
  const legacyBottomBar = bottomBar && settings.bottomVariant === 'legacy';
  const [picked,setPicked] = useState('');
  const appBarState = get(settings.adaptiveState,'expanded');
  const hasOverflow = settings.overflow === true || settings.compact === true || appBarState === 'collapsed';
  const actions = props.items.map((item,index) => ({
    ...item, label:index === 0 && settings.longAction === true ? item.label + t(' for the current project',' برای پروژه کنونی') : item.label,
    onClick:() => setPicked(item.label),
  }));
  const overflow = hasOverflow ? <Menu key="overflow" trigger={<IconButton label={t('More actions','اقدام‌های بیشتر')} icon="more_horiz" variant="ghost"/>}
    items={actions.slice(2).map((item,index) => ({...item,id:String(index)}))}
    onSelect={event => actions[Number(event.itemId)+2]?.onClick()}/> : null;
  const items = overflow ? [...actions.slice(0,2),overflow] : actions;
  const create = <FAB ariaLabel={t('Create','ایجاد')} size="default" icon="plus" onClick={() => setPicked(t('Create','ایجاد'))}/>;
  const render = () => <div className="button-playground-sample" dir={props.dir}>
    <section className="bar-playground-screen" data-compact={settings.compact === true || undefined} data-docked={docked} data-vertical={props.orientation === 'vertical' && !docked}>
    <div className="bar-playground-content">
      <strong>{bottomBar ? t('Inbox','صندوق ورودی') : t('Workspace','فضای کاری')}</strong>
      <List items={messages.slice(0,4).map(([en,persian],index) => ({id:String(index),headline:fa ? persian : en}))}/>
    </div>
    <div className="bar-playground-actions" data-translucent={settings.translucent === true || undefined} data-hidden={appBarState === 'hidden' || undefined} inert={appBarState === 'hidden'}>
    {legacyBottomBar ? <Toolbar label={props.ariaLabel} variant="tonal" className="toolbar-playground-legacy">
      {actions.slice(0,hasOverflow ? 2 : undefined).map(item => <IconButton key={item.label} variant="ghost" icon={item.icon} label={item.label} onClick={item.onClick}/>)}{overflow}
    </Toolbar> : <Toolbar {...props} items={items}
      arrangement={settings.arrangement === 'spread' ? 'spread' : 'center'}
      fab={!docked && settings.fab === true ? create : undefined}/>}
    {bottomBar && settings.bottomFab === true && <div className="bottom-bar-playground-fab">{create}</div>}
    </div></section>
    {picked && <p role="status">{picked}</p>}
  </div>;
  return <Frame fa={fa} renderPreview={render} onReset={() => { onReset();setPicked(''); }} controls={<>
    {bottomBar && <Choices fa={fa} label={t('Presentation','نمایش')} options={[[ "docked",'Docked toolbar','نوار ابزار ثابت'],['legacy','Legacy bottom app bar','نوار پایین کلاسیک']]}
      value={legacyBottomBar ? 'legacy' : 'docked'} onChange={value => onChange('bottomVariant',value)}/>}
    {!bottomBar && <Choices fa={fa} label={t('Action scenario','سناریوی اقدام')} options={[["browser",'Browser','مرورگر'],['formatting','Formatting','قالب‌بندی'],['call','Call','تماس']]} value={get(settings.scenario,'browser')} onChange={value => onChange('scenario',value)}/>}
    {settings.bottomBar !== true && <Choices fa={fa} label={t('Placement','جایگاه')} options={[["floating",'Floating','شناور'],['docked','Docked','ثابت']]} value={props.variant} onChange={value => { onChange('variant',value); if(value === 'docked') onChange('fab',false); }}/>}
    {!legacyBottomBar && <Choices fa={fa} label={t('Color','رنگ')} options={[["standard",'Standard','استاندارد'],['vibrant','Vibrant','پررنگ']]} value={props.color} onChange={value => onChange('color',value)}/>}
    <Choices fa={fa} label={t('Orientation','جهت چیدمان')} options={[["horizontal",'Horizontal','افقی'],['vertical','Vertical','عمودی']]} value={docked ? 'horizontal' : props.orientation} disabled={docked} onChange={value => onChange('orientation',value)}/>
    {!legacyBottomBar && <Choices fa={fa} label={t('Arrangement','چیدمان')} options={[[ "center",'Center','وسط'],['spread','Spread','گسترده']]}
      value={get(settings.arrangement,'center')} onChange={value => onChange('arrangement',value)}/>}
    <Choices fa={fa} label={t('Adaptive state','وضعیت تطبیقی')} options={[[ 'expanded','Expanded','گسترده'],['collapsed','Collapsed','جمع‌شده'],['hidden','Hidden','پنهان']]} value={appBarState} onChange={value => onChange('adaptiveState',value)}/>
    <div className="action-switches">
      <Switch label={t('Overflow','اقدام‌های بیشتر')} checked={settings.overflow === true} onCheckedChange={value => onChange('overflow',value)}/>
      <Switch label={t('Compact frame','قاب فشرده')} checked={settings.compact === true} onCheckedChange={value => onChange('compact',value)}/>
      <Switch label={t('Long action name','نام اقدام بلند')} checked={settings.longAction === true} onCheckedChange={value => onChange('longAction',value)}/>
      <Switch label={t('Translucent','نیمه‌شفاف')} checked={settings.translucent === true} onCheckedChange={value => onChange('translucent',value)}/>
      {bottomBar ? <Switch label={t('Floating action button','دکمه اقدام شناور')} checked={settings.bottomFab === true} onCheckedChange={value => onChange('bottomFab',value)}/> : <Switch label={t('Paired FAB','دکمه اقدام شناور')} checked={!docked && settings.fab === true} disabled={docked} onCheckedChange={value => onChange('fab',value)}/>}
      <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={(props.dir === 'rtl') ? 'rtl' : 'ltr'} onChange={value => onChange('rtl',value === 'rtl')}/>
    </div>
  </>}/>;
}

function dividerExample(settings: Settings) {
  return {
    orientation:settings.orientation === 'vertical' ? 'vertical' as const : 'horizontal' as const,
    variant:settings.variant === 'inset' ? 'inset' as const : settings.variant === 'middle-inset' ? 'middle-inset' as const : 'full-width' as const,
  };
}

function badgeExample(settings: Settings, fa: boolean) {
  return {
    variant:settings.variant === 'small' ? 'small' as const : 'large' as const,
    label:settings.kind === 'text' ? get(settings.valueText,fa ? 'جدید' : 'New') : get(settings.count,5),
    max:99,
    visible:settings.hidden !== true,
    'aria-live':settings.live === true ? 'polite' as const : undefined,
  };
}

function SmallComponentPlayground({ id, fa, settings, onChange, onReset }: PlaygroundProps & { id:'divider'|'badge' }) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const dir = get(settings.rtl,fa) ? 'rtl' : 'ltr';
  const directionControl = <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={(dir === 'rtl') ? 'rtl' : 'ltr'} onChange={value => onChange('rtl',value === 'rtl')}/>;
  if (id === 'badge') {
    const props = badgeExample(settings,fa);
    return <Frame fa={fa} renderPreview={() => <div className="badge-playground-target" dir={dir}>
      <AnimatedIcon name="bell"/><Badge {...props}/>{settings.destination !== false && <span>{t('Inbox','صندوق ورودی')}</span>}
    </div>} onReset={onReset} controls={<>
      <Choices fa={fa} label={t('Appearance','ظاهر')} options={[["small",'Small dot','نقطه کوچک'],['large','Large value','مقدار بزرگ']]} value={props.variant} onChange={value => onChange('variant',value)}/>
      <Choices fa={fa} label={t('Value type','نوع مقدار')} options={[["number",'Number','عدد'],['text','Text','متن']]} value={get(settings.kind,'number')} disabled={props.variant === 'small'} onChange={value => onChange('kind',value)}/>
      {settings.kind === 'text' ? <TextField label={t('Badge text','متن نشان')} value={get(settings.valueText,t('New','جدید'))} disabled={props.variant === 'small'} onChange={event => onChange('valueText',event.target.value)}/> : <TextField type="number" label={t('Unread count','تعداد خوانده‌نشده')} value={get(settings.count,5)} min={0} disabled={props.variant === 'small'} onChange={event => onChange('count',Number(event.target.value))}/>}
      <div className="action-switches">
        <Switch label={t('Hidden','پنهان')} checked={!props.visible} onCheckedChange={value => onChange('hidden',value)}/>
        <Switch label={t('Live announcement','اعلام زنده')} checked={settings.live === true} onCheckedChange={value => onChange('live',value)}/>
        <Switch label={t('Adjacent destination label','برچسب مقصد')} checked={settings.destination !== false} onCheckedChange={value => onChange('destination',value)}/>
        {directionControl}
      </div>
    </>}/>;
  }
  const props = dividerExample(settings);
  const label = settings.long === true ? t('Details and settings for the current project','جزئیات و تنظیمات پروژه کنونی') : t('Details','جزئیات');
  const gap = get(settings.gap,0);
  return <Frame fa={fa} renderPreview={() => <div className="divider-playground-sample" dir={dir} data-orientation={props.orientation} style={{gap}}>
    <span>{label}</span>{settings.visible !== false && <Divider {...props}/>}<span>{t('Activity','فعالیت')}</span>
  </div>} onReset={onReset} controls={<>
    <Choices fa={fa} label={t('Orientation','جهت چیدمان')} options={[["horizontal",'Horizontal','افقی'],['vertical','Vertical','عمودی']]} value={props.orientation} onChange={value => onChange('orientation',value)}/>
    <Choices fa={fa} label={t('Inset','فاصله لبه')} options={[["full-width",'Full width','عرض کامل'],['inset','Start inset','فاصله ابتدا'],['middle-inset','Middle inset','فاصله دو طرف']]} value={props.variant} onChange={value => onChange('variant',value)}/>
    <Choices fa={fa} label={t('Spacing','فاصله')} options={[["0",'None','هیچ'],['4','4 dp','۴ واحد'],['8','8 dp','۸ واحد']]} value={String(gap)} onChange={value => onChange('gap',Number(value))}/>
    <div className="action-switches">
      <Switch label={t('Show divider','نمایش جداکننده')} checked={settings.visible !== false} onCheckedChange={value => onChange('visible',value)}/>
      <Switch label={t('Long localized labels','برچسب‌های بلند')} checked={settings.long === true} onCheckedChange={value => onChange('long',value)}/>
      {directionControl}
    </div>
  </>}/>;
}

function menuExample(settings: Settings, fa: boolean) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const supplemental = [['Notes','یادداشت‌ها'],['Calendar','تقویم'],['Reading list','فهرست مطالعه'],['Cloud drive','فضای ابری'],['Print','چاپ'],['Save as PDF','ذخیره پی‌دی‌اف']];
  return {
    surfaceAppearance:settings.surfaceAppearance === 'surface' ? 'surface' as const : 'neutral' as const,
    defaultOpen:settings.open === true,
    items:[
      {id:'workspace',kind:'label' as const,label:t('Workspace','فضای کاری')},
      {id:'account',label:t('Account','حساب'),icon:'person'},
      {id:'settings',label:t('Settings','تنظیمات'),icon:'settings',shortcut:'⌘ ,',disabled:settings.disabled === true},
      {id:'notifications',label:t('Notifications','اعلان‌ها'),kind:'checkbox' as const,defaultChecked:true},
      {id:'density',label:t('Density','تراکم'),items:[
        {id:'comfortable',label:t('Comfortable','راحت'),kind:'radio' as const,group:'density',defaultChecked:true},
        {id:'compact',label:t('Compact','فشرده'),kind:'radio' as const,group:'density'},
      ]},
      {id:'separator',type:'divider' as const},
      {id:'share',label:t('Share','اشتراک‌گذاری'),icon:'send',items:[
        {id:'email',label:t('Email','رایانامه'),icon:'mail'},
        {id:'link',label:t('Copy link','کپی پیوند'),icon:'copy'},
      ]},
      ...supplemental.slice(0,Math.max(0,get(settings.count,4)-4)).map(([en,persian],index) => ({
        id:String(index),label:t(en,persian),supportingText:settings.long === true ? t('Available in your workspace','در فضای کاری در دسترس است') : undefined,
      })),
    ],
  };
}

function MenuPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const props = menuExample(settings,fa);
  const [picked,setPicked] = useState('');
  return <Frame fa={fa} renderPreview={() => <div className="button-playground-sample">
    <Menu {...props} open={props.defaultOpen} onOpenChange={value => onChange('open',value)}
      onSelect={event => setPicked(event.itemId)} trigger={<Button>{t('Open workspace menu','باز کردن منوی فضای کاری')}</Button>}/>
    <Menu {...props} dir="rtl" defaultOpen={false} trigger={<Button variant="outlined">{t('Open RTL submenu','باز کردن زیرمنوی راست‌به‌چپ')}</Button>}/>
    <p role="status">{picked || t('No action selected','اقدامی انتخاب نشده')}</p>
  </div>} onReset={() => { onReset();setPicked(''); }} controls={<>
    <Choices fa={fa} label={t('Appearance','ظاهر')} options={[["neutral",'Neutral','خنثی'],['surface','Surface','سطح']]} value={props.surfaceAppearance} onChange={value => onChange('surfaceAppearance',value)}/>
    <Select label={t('Item count','تعداد موارد')} value={String(get(settings.count,4))}
      options={[4,8,12].map(value => ({ value:String(value), label:value.toLocaleString(fa ? 'fa' : 'en') }))} onValueChange={value => onChange('count',Number(value))}/>
    <div className="action-switches">
      <Switch label={t('Open','باز')} checked={props.defaultOpen} onCheckedChange={value => onChange('open',value)}/>
      <Switch label={t('Disabled item','مورد غیرفعال')} checked={settings.disabled === true} onCheckedChange={value => onChange('disabled',value)}/>
      <Switch label={t('Long labels','برچسب‌های بلند')} checked={settings.long === true} onCheckedChange={value => onChange('long',value)}/>
    </div>
  </>}/>;
}

function popoverExample(settings: Settings, fa: boolean) {
  const side: 'top'|'bottom'|'left'|'right' = settings.side === 'top' ? 'top' as const : settings.side === 'bottom' || settings.side === undefined ? 'bottom' as const
    : settings.side === 'start' ? (fa ? 'right' : 'left') : (fa ? 'left' : 'right');
  return { side, align:settings.align === 'start' ? 'start' as const : settings.align === 'end' ? 'end' as const : 'center' as const,
    focusFirst:settings.focus !== 'none', defaultOpen:settings.open === true, sideOffset:8 };
}

function PopoverPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const props = popoverExample(settings,fa);
  const title = t('Project details','جزئیات پروژه');
  const [sandbox,setSandbox] = useState<HTMLDivElement|null>(null);
  const [panel,setPanel] = useState<HTMLElement|null>(null);
  const focus = get(settings.focus,'control');
  useEffect(() => {
    if(!props.defaultOpen || !panel || focus === 'none') return;
    const frame = requestAnimationFrame(() => {
      const target = focus === 'control' ? panel.querySelector<HTMLElement>('input,button') ?? panel : panel;
      target.focus({preventScroll:true});
    });
    return () => cancelAnimationFrame(frame);
  },[focus,panel,props.defaultOpen]);
  const render = () => <div ref={setSandbox} className="popover-playground-anchor"><Menu {...props}
      positionTarget={settings.anchor === 'sandbox' ? sandbox : undefined}
      open={props.defaultOpen} onOpenChange={value => onChange('open',value)}
    trigger={<Button disabled={settings.disabled === true}>{t('Open panel','باز کردن پنل')}</Button>}
      content={<section ref={setPanel} tabIndex={-1} role="dialog" aria-label={title} className="popover-playground-panel">
      <strong>{title}</strong>
      {settings.kind === 'description' ? <p>{t('Edit the details from your project settings.','جزئیات را در تنظیمات پروژه ویرایش کنید.')}</p>
        : <TextField label={t('Title','عنوان')} defaultValue="Studio"/>}
      {settings.long === true && <p>{t('Changes to this project appear in the shared workspace. Review its name and membership before sharing.','تغییرات پروژه در فضای کاری مشترک نمایش داده می‌شود. پیش از اشتراک‌گذاری، نام و اعضای آن را بررسی کنید.')}</p>}
      <Button variant="ghost" onClick={() => onChange('open',false)}>{t('Close','بستن')}</Button>
      </section>}/></div>;
  return <Frame fa={fa} renderPreview={render} onReset={onReset} controls={<>
    <Choices fa={fa} label={t('Content','محتوا')} options={[["interactive",'Interactive panel','پنل تعاملی'],['description','Description','توضیحات']]} value={get(settings.kind,'interactive')} onChange={value => onChange('kind',value)}/>
    <Choices fa={fa} label={t('Side','طرف')} options={[["top",'Top','بالا'],['end','Inline end','انتها'],['bottom','Bottom','پایین'],['start','Inline start','ابتدا']]} value={get(settings.side,'bottom')} onChange={value => onChange('side',value)}/>
    <Choices fa={fa} label={t('Alignment','تراز')} options={[["start",'Start','ابتدا'],['center','Center','وسط'],['end','End','انتها']]} value={props.align} onChange={value => onChange('align',value)}/>
      <Choices fa={fa} label={t('Anchor','لنگر')} options={[[ "trigger",'Trigger','محرک'],['sandbox','Sandbox','محیط نمونه']]}
        value={get(settings.anchor,'trigger')} onChange={value => onChange('anchor',value)}/>
      <Choices fa={fa} label={t('Initial focus','تمرکز آغازین')} options={[["control",'First control','کنترل اول'],['panel','Panel','پنل'],['none','None','هیچ']]} value={focus} onChange={value => onChange('focus',value)}/>
    <div className="action-switches">
      <Switch label={t('Open','باز')} checked={props.defaultOpen} disabled={settings.disabled === true} onCheckedChange={value => onChange('open',value)}/>
      <Switch label={t('Long content','محتوای بلند')} checked={settings.long === true} onCheckedChange={value => onChange('long',value)}/>
      <Switch label={t('Disabled trigger','محرک غیرفعال')} checked={settings.disabled === true} onCheckedChange={value => { onChange('disabled',value); if(value) onChange('open',false); }}/>
    </div>
  </>}/>;
}

function colorExample(settings: Settings) {
  return {
    presentation:settings.presentation === 'field' ? 'field' as const : 'button' as const,
    menuAppearance:settings.menuAppearance === 'surface' ? 'surface' as const : 'neutral' as const,
    floatingLabel:settings.labelPlacement !== 'above', className:settings.labelPlacement !== 'above' && settings.labelPlacement !== 'floating' ? 'mf-field-separated-pills' : undefined,
    background:settings.background === 'light' ? 'light' as const : settings.background === 'dark' ? 'dark' as const : 'white' as const,
    alpha:settings.alpha === true, palette:settings.palette === true, contrast:settings.contrast === true,
    readOnly:settings.readOnly === true, disabled:settings.disabled === true,
  };
}

function ColorPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const [resetKey, setResetKey] = useState(0);
  const props = colorExample(settings);
  return <Frame fa={fa} renderPreview={() => <div className={props.presentation === "field" ? "text-field-playground-preview" : undefined}><ColorPicker key={resetKey} {...props} onValueChange={value => onChange('hex',value)}/></div>}
    onReset={() => { onReset();setResetKey(key => key + 1); }} controls={<>
    <Choices fa={fa} label={t('Presentation','نمایش')} options={[["button",'Button','دکمه'],['field','Field','فیلد']]} value={props.presentation} onChange={value => onChange('presentation',value)}/>
    <Choices fa={fa} label={t('Menu appearance','ظاهر منو')} options={menuAppearanceChoices} value={props.menuAppearance} onChange={value => onChange('menuAppearance',value)}/>
    {props.presentation === 'field' && <Choices fa={fa} label={t('Label placement','جایگاه برچسب')} options={[[ 'floating','Floating','شناور'],['pill','Separate pills','کپسول جدا'],['above','Above','بالا']]} value={settings.labelPlacement === 'above' ? 'above' : settings.labelPlacement === 'floating' ? 'floating' : 'pill'} onChange={value => onChange('labelPlacement',value)}/>}
    <Choices fa={fa} label={t('Contrast background','پس‌زمینه کنتراست')} options={[["white",'White','سفید'],['dark','Dark surface','سطح تیره'],['light','Light surface','سطح روشن']]} value={get(settings.background,'white')} onChange={value => onChange('background',value)}/>
    <div className="action-switches">
      {([['alpha','Alpha channel','کانال آلفا'],['palette','Lightness palette','پالت روشنایی'],['contrast','Contrast preview','پیش‌نمایش کنتراست'],['readOnly','Read only','فقط خواندنی'],['disabled','Disabled','غیرفعال']] as const).map(([key,en,faText]) =>
        <Switch key={key} label={t(en,faText)} checked={settings[key] === true} onCheckedChange={value => onChange(key,value)}/>)}
    </div>
  </>}/>;
}

function loadingExample(settings: Settings, fa: boolean) {
  return { ariaLabel:get(settings.label,fa ? 'در حال بارگیری' : 'Loading'), contained:settings.contained === true, size:get(settings.size,48) };
}

function progressExample(id: 'linear-progress'|'circular-progress', settings: Settings, fa: boolean) {
  const circular = id === 'circular-progress';
  return { ariaLabel:get(settings.label,fa ? 'پیشرفت بارگذاری' : 'Upload progress'), value:get(settings.value,65),
    variant:circular ? 'circular' as const : 'linear' as const, size:circular ? get(settings.size,48) : undefined,
    dir:get(settings.rtl,fa) ? 'rtl' as const : 'ltr' as const, indeterminate:settings.indeterminate === true,
    shape:settings.shape === 'flat' ? 'flat' as const : 'wavy' as const, thickness:get(settings.thickness,4),
    segments:!circular && settings.segmented === true ? [
      {value:get(settings.firstSegment,20),label:fa ? 'آماده‌سازی' : 'Prepare'},
      {value:100-get(settings.firstSegment,20),label:fa ? 'بارگذاری' : 'Upload'},
    ] : undefined };
}

function ProgressPlayground({ id, fa, settings, onChange, onReset }: PlaygroundProps & { id:'linear-progress'|'circular-progress'|'loading' }) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const loading = id === 'loading';
  const circular = id === 'circular-progress';
  const segmented = id === 'linear-progress' && settings.segmented === true;
  const props = id === 'loading' ? loadingExample(settings,fa) : progressExample(id,settings,fa);
  const host = get(settings.host,'plain');
  const render = () => <div className="progress-playground-sample" data-host={host}>
    {id === 'loading' && host === 'button' ? <Button loading>{props.ariaLabel}</Button>
      : id === 'loading' ? <LoadingIndicator {...loadingExample(settings,fa)}/>
      : <Progress {...progressExample(id,settings,fa)}/>}
    {id === 'loading' && host === 'refresh' && <p>{t('Refreshing projects','در حال تازه‌سازی پروژه‌ها')}</p>}
  </div>;
  return <Frame fa={fa} renderPreview={render} onReset={onReset} controls={<>
    <TextField label={t('Process label','نام فرایند')} value={props.ariaLabel} onChange={event => onChange('label',event.target.value)}/>
    {(loading || circular) && <Slider label={t('Size','اندازه')} min={24} max={240} step={4} value={get(settings.size,48)} onValueChange={value => onChange('size',value)}/>}
    {!loading && <>
      <Slider label={t('Progress','پیشرفت')} min={0} max={100} value={get(settings.value,65)} disabled={settings.indeterminate === true} onValueChange={value => onChange('value',value)}/>
      <Choices fa={fa} label={t('Shape','شکل')} options={[["flat",'Flat','صاف'],['wavy','Wave','موج']]}
        value={segmented ? 'wavy' : get(settings.shape,'wavy')} disabled={segmented} onChange={value => onChange('shape',value)}/>
      <Choices fa={fa} label={t('Thickness','ضخامت')} options={[["4",'4 dp','۴ واحد'],['8','8 dp','۸ واحد'],['12','12 dp','۱۲ واحد']]}
        value={String(get(settings.thickness,4))} onChange={value => onChange('thickness',Number(value))}/>
      <Switch label={t('Indeterminate','نامعین')} checked={settings.indeterminate === true} onCheckedChange={value => onChange('indeterminate',value)}/>
      {!circular && <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={(get(settings.rtl,fa)) ? 'rtl' : 'ltr'} onChange={value => onChange('rtl',value === 'rtl')}/>}
      {!circular && <Switch label={t('Segmented','بخش‌بندی‌شده')} checked={settings.segmented === true} onCheckedChange={value => onChange('segmented',value)}/>}
      {segmented && <Slider label={t('First segment (%)','بخش اول (درصد)')} min={1} max={99} value={get(settings.firstSegment,20)} onValueChange={value => onChange('firstSegment',value)}/>}
    </>}
    {loading && <Switch label={t('Contained','دارای زمینه')} checked={settings.contained === true} onCheckedChange={value => onChange('contained',value)}/>}
    <Choices fa={fa} label={t('Host','زمینه')} options={loading
      ? [['plain','Plain surface','سطح ساده'],['card','Over content','روی محتوا'],['button','Button host','دکمه'],['refresh','Pull to refresh','تازه‌سازی']]
      : [['plain','Plain surface','سطح ساده'],['card','Over content','روی محتوا'],['compact','Compact host','زمینه فشرده']]}
      value={host} onChange={value => onChange('host',value)}/>
  </>}/>;
}

type ContextPlaygroundId = 'snackbar'|'tooltip'|'search'|'bottom-sheet'|'top-app-bar';

function SearchFilterResults({ items, label }: { items: ListItemData[]; label: string }) {
  const root = useRef<HTMLDivElement>(null);
  const positions = useRef(new Map<string, number>());
  const { motion, reducedMotion } = useMaterialFluid();
  const itemKey = items.map(item => String(item.id)).join('\u0000');
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => {
      const next = new Map<string, number>();
      root.current?.querySelectorAll<HTMLElement>('[data-list-id]').forEach(row => {
        const id = row.dataset.listId!;
        const top = row.getBoundingClientRect().top;
        const previous = positions.current.get(id);
        next.set(id, top);
        if (previous !== undefined && Math.abs(previous - top) > 1 && motion === 'expressive' && !reducedMotion) {
          row.animate([{ transform:`translateY(${previous - top}px)` }, { transform:'translateY(0)' }], { duration:320, easing:'cubic-bezier(.2,0,0,1)' });
        }
      });
      positions.current = next;
    });
    return () => cancelAnimationFrame(frame);
  }, [itemKey,motion,reducedMotion]);
  return <div ref={root}><List ariaLabel={label} items={items}/></div>;
}

function contextExample(id: ContextPlaygroundId, settings: Settings, fa: boolean) {
  const t = (en: string, persian: string) => fa ? persian : en;
  switch(id) {
    case 'snackbar':
      return { name:'Snackbar' as const, props:{ message:get(settings.message,t('Project saved','پروژه ذخیره شد')),
        action:settings.action === true ? get(settings.actionLabel,t('Undo','واگرد')) : undefined,
        queueBehavior:settings.replace === true ? 'replace' as const : 'queue' as const,
        duration:settings.action === true ? 'indefinite' as const : get(settings.duration,4000), dismissible:settings.dismiss !== false, color:settings.color === 'surface' ? 'surface' as const : 'default' as const } };
    case 'tooltip':
      return { name:'Tooltip' as const, props:{ variant:settings.variant === 'rich' ? 'rich' as const : 'plain' as const,
        text:get(settings.text,t('View notifications','دیدن اعلان‌ها')), title:settings.variant === 'rich' ? get(settings.title,t('Notifications','اعلان‌ها')) : undefined,
        position:settings.side === 'bottom' ? 'bottom' as const : settings.side === 'left' ? 'left' as const : settings.side === 'right' ? 'right' as const : 'top' as const,
        action:settings.variant === 'rich' && settings.action === true ? { label:get(settings.actionLabel,t('Dismiss','بستن')) } : undefined,
        hideDelay:get(settings.hideDelay,150),
        visible:settings.open === true ? true : undefined } };
    case 'search':
      return { name:'Search' as const, props:{ 'aria-label':t('Search messages','جستجوی پیام‌ها'), placeholder:t('Search messages','جستجوی پیام‌ها'),
        variant:settings.appearance === 'divided' ? 'divided' as const : 'contained' as const,
        size:settings.appearance === 'divided' ? 'md' as const : settings.searchSize === 'sm' ? 'sm' as const : settings.searchSize === 'lg' ? 'lg' as const : 'md' as const,
        fieldAppearance:settings.fieldAppearance === 'surface' ? 'surface' as const : settings.fieldAppearance === 'outlined' ? 'outlined' as const : 'neutral' as const,
        modal:settings.searchMode !== 'field',
        menuAppearance:settings.menuAppearance === 'surface' ? 'surface' as const : 'neutral' as const,
        behavior:settings.searchMode === 'filter' ? 'filter' as const : 'suggestions' as const,
        minCharacters:get(settings.minCharacters,0), maxResults:get(settings.maxResults,6),
        viewMode:settings.viewMode === 'fullscreen' ? 'fullscreen' as const : settings.viewMode === 'docked' ? 'docked' as const : 'adaptive' as const,
        suggestions:get(settings.results,'ready') === 'ready' ? [
          {text:t('Inbox','صندوق ورودی'), group:t('Mailboxes','صندوق‌ها'), supportingText:t('24 unread messages','۲۴ پیام خوانده‌نشده')},
          {text:t('Drafts','پیش‌نویس‌ها'), group:t('Mailboxes','صندوق‌ها'), supportingText:t('3 unsent messages','۳ پیام ارسال‌نشده')},
          {text:t('Admin','مدیریت'), group:t('Mailboxes','صندوق‌ها'), supportingText:t('Unavailable mailbox','صندوق در دسترس نیست'), disabled:true},
          {text:t('Archive','بایگانی'), group:t('Mailboxes','صندوق‌ها'), supportingText:t('Older messages','پیام‌های قدیمی')},
          {text:t('Travel','سفر'), group:t('Labels','برچسب‌ها'), supportingText:t('12 messages','۱۲ پیام')},
          {text:t('Receipts','رسیدها'), group:t('Labels','برچسب‌ها'), supportingText:t('40 messages','۴۰ پیام')},
        ] : [],
        expandOnFocus:true } };
    case 'bottom-sheet':
      return { name:'BottomSheet' as const, props:{ title:t('Project details','جزئیات پروژه'), modal:settings.modal !== false,
        dragHandle:settings.handle !== false, initialState:settings.state === 'expanded' || settings.state === 'full' ? 'expanded' as const : 'partial' as const,
        peekHeight:settings.state === 'preview' ? 160 : 240,
        closeOnEscape:settings.dismiss !== false, closeOnScrimClick:settings.dismiss !== false } };
    default:
      return { name:'TopAppBar' as const, props:{ headline:t('Workspace','فضای کاری'),
        type:settings.type === 'large' ? 'large' as const : settings.type === 'medium' ? 'medium' as const : settings.type === 'center' ? 'center' as const : 'small' as const,
        titleAlignment:settings.alignment === 'center' ? 'center' as const : 'start' as const,
        scrollable:settings.scrollable !== false } };
  }
}

function ContextPlayground({ id, fa, settings, onChange, onReset }: PlaygroundProps & { id:ContextPlaygroundId }) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const [open, setOpen] = useState(false);
  const [secondSnackbar, setSecondSnackbar] = useState(false);
  const [selectedSearch, setSelectedSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const scrollId = useId();
  const [barScrolled, setBarScrolled] = useState(false);
  const model = contextExample(id,settings,fa);
  const toggle = (key: string) => (value: boolean) => onChange(key,value);
  const reset = () => { setOpen(false); setSecondSnackbar(false); setSelectedSearch(''); setSearchQuery(''); onReset(); };
  if(model.name === 'Snackbar') {
    const props = model.props;
    return <Frame fa={fa} renderPreview={() => <>
      <Button onClick={() => setOpen(true)}>{t('Show snackbar','نمایش پیام')}</Button>
      <Button variant="ghost" onClick={() => setSecondSnackbar(true)}>{t('Show another','نمایش پیام دیگر')}</Button>
      <Snackbar {...props} open={open} onOpenChange={setOpen}/>
      <Snackbar {...props} message={t('Review requested','بازبینی درخواست شد')} open={secondSnackbar} onOpenChange={setSecondSnackbar}/>
    </>} onReset={reset} controls={<>
      <Choices fa={fa} label={t('Color','رنگ')} options={[["default",'Default','پیش‌فرض'],['surface','Surface','سطح']]} value={props.color} onChange={value => onChange('color',value)}/>
      <TextField label={t('Message','پیام')} value={props.message} onChange={event => onChange('message',event.target.value)}/>
      <div className="action-switches">
        <Switch label={t('Action','اقدام')} checked={settings.action === true} onCheckedChange={toggle('action')}/>
        <Switch label={t('Replace current snackbar','جایگزینی پیام فعلی')} checked={settings.replace === true} onCheckedChange={toggle('replace')}/>
        <Switch label={t('Dismiss control','کنترل بستن')} checked={props.dismissible} onCheckedChange={toggle('dismiss')}/>
      </div>
      {settings.action === true && <TextField label={t('Action label','برچسب اقدام')} value={props.action} onChange={event => onChange('actionLabel',event.target.value)}/>}
      <Choices fa={fa} label={t('No-action duration','مدت نمایش بدون اقدام')} options={[["4000",'4 seconds','۴ ثانیه'],['6000','6 seconds','۶ ثانیه'],['10000','10 seconds','۱۰ ثانیه']]}
        value={String(get(settings.duration,4000))} onChange={value => onChange('duration',Number(value))} disabled={settings.action === true}/>
    </>}/>;
  }
  if(model.name === 'Tooltip') {
    const props = model.props;
    return <Frame fa={fa} renderPreview={() => <Tooltip {...props} action={props.action && {...props.action,onClick:() => onChange('open',false)}}>
      <IconButton label={t('Notifications','اعلان‌ها')} icon="bell" disabled={settings.disabled === true}/>
    </Tooltip>} onReset={reset} controls={<>
      <Choices fa={fa} label={t('Appearance','ظاهر')} options={[["plain",'Plain','ساده'],['rich','Rich','غنی']]} value={props.variant} onChange={value => onChange('variant',value)}/>
      <TextField label={t('Tooltip text','متن راهنما')} value={props.text} onChange={event => onChange('text',event.target.value)}/>
      {props.variant === 'rich' && <TextField label={t('Rich title','عنوان راهنما')} value={props.title} onChange={event => onChange('title',event.target.value)}/>}
      {props.variant === 'rich' && <>
        <Switch label={t('Action','اقدام')} checked={!!props.action} onCheckedChange={toggle('action')}/>
        {props.action && <TextField label={t('Action label','برچسب اقدام')} value={props.action.label} onChange={event => onChange('actionLabel',event.target.value)}/>}
      </>}
      <Choices fa={fa} label={t('Exit delay','تأخیر خروج')} options={[['0','None','هیچ'],['150','150 ms','۱۵۰ میلی‌ثانیه'],['500','500 ms','۵۰۰ میلی‌ثانیه']]}
        value={String(props.hideDelay)} onChange={value => onChange('hideDelay',Number(value))}/>
      <Choices fa={fa} label={t('Preferred side','طرف ترجیحی')} options={[["top",'Top','بالا'],['right','Right','راست'],['bottom','Bottom','پایین'],['left','Left','چپ']]} value={props.position} onChange={value => onChange('side',value)}/>
      <div className="action-switches">
        <Switch label={t('Force open','باز نگه داشتن')} checked={settings.open === true} disabled={settings.disabled === true} onCheckedChange={toggle('open')}/>
        <Switch label={t('Disabled','غیرفعال')} checked={settings.disabled === true} onCheckedChange={value => { if(value) onChange('open',false); onChange('disabled',value); }}/>
      </div>
    </>}/>;
  }
  if(model.name === 'Search') {
    const props = model.props;
    const state = get(settings.results,'ready');
    const presentation = get(settings.viewMode,'adaptive');
    const appearance = get(settings.appearance,'contained');
    const query = searchQuery.trim().toLocaleLowerCase();
    const contentItems = props.suggestions.filter(item => query.length < props.minCharacters || !query || [item.text,item.supportingText].some(text => text?.toLocaleLowerCase().includes(query))).slice(0,props.maxResults);
    const emptyContent = state === 'ready' ? undefined : <div role="status">
      {state === 'loading' && <LoadingIndicator size={32} ariaLabel={t('Loading results','بارگیری نتایج')}/>}
      {state === 'empty' ? t('No results','بدون نتیجه') : state === 'error' ? t('Search unavailable','جستجو در دسترس نیست') : t('Loading results','بارگیری نتایج')}
    </div>;
    const trailingItems = [
      ...get(settings.trailing,true) ? [{id:'filters',type:'icon' as const,content:'settings',
        ariaLabel:t('Search settings','تنظیمات جستجو')}] : [],
      ...settings.avatar === true ? [{id:'profile',type:'icon' as const,content:<Avatar name="Nora Chen" size="sm" tooltip={false}/>,
        ariaLabel:t('Mailbox profile','نمایه صندوق')}] : [],
    ];
    return <Frame fa={fa} renderPreview={() => <div className="popover-playground-panel search-playground-workspace">
      <Search {...props}
        viewMode={props.viewMode}
        emptyContent={emptyContent} disabled={settings.disabled === true}
        showClearButton={settings.clear !== false} trailingItems={trailingItems} onValueChange={setSearchQuery} onSuggestionSelect={event => setSelectedSearch(event.suggestion?.text ?? event.value)}/>
      {props.behavior === 'filter' ? <>{contentItems.length ? <SearchFilterResults label={t('Mailboxes','صندوق‌ها')} items={contentItems.map(item => ({id:item.text, headline:item.text, supportingText:item.supportingText, disabled:item.disabled}))}/> : <p role="status">{t('No results found','نتیجه‌ای یافت نشد')}</p>}</> : <p>{t('Selected:','انتخاب‌شده:')} {selectedSearch || t('none','هیچ‌کدام')}</p>}
    </div>} onReset={reset} controls={<>
      <Choices fa={fa} label={t('Appearance','ظاهر')} options={[[ "contained",'Contained','دارای زمینه'],['divided','Divided','جداشده']]}
        value={appearance} onChange={value => onChange('appearance',value)}/>
      {appearance === 'contained' && <Choices fa={fa} label={t('Field appearance','ظاهر فیلد')} options={[["neutral",'Neutral','خنثی'],['surface','Surface','سطح'],['outlined','Outlined','خطی']]}
        value={props.fieldAppearance} onChange={value => onChange('fieldAppearance',value)}/>}
      <Choices fa={fa} label={t('Behavior','رفتار')} options={[["modal",'Modal','محاوره‌ای'],['field','Docked field','فیلد ثابت'],['filter','Filter content','فیلتر محتوا']]}
        value={get(settings.searchMode,'modal')} onChange={value => onChange('searchMode',value)}/>
      {props.behavior !== 'filter' && <Choices fa={fa} label={t('Menu appearance','ظاهر منو')} options={menuAppearanceChoices} value={props.menuAppearance} onChange={value => onChange('menuAppearance',value)}/>}
      <Choices fa={fa} label={t('Presentation','نمایش')} options={[["adaptive",'Adaptive','تطبیقی'],['docked','Docked','ثابت'],['fullscreen','Full screen','تمام‌صفحه']]}
        value={presentation} onChange={value => onChange('viewMode',value)}/>
      <Choices fa={fa} label={t('Results','نتایج')} options={[["ready",'Results','نتایج'],['empty','Empty','خالی'],['loading','Loading','بارگیری'],['error','Error','خطا']]} value={state} onChange={value => onChange('results',value)}/>
      <Slider label={t('Minimum characters','حداقل نویسه')} min={0} max={10} step={1} value={props.minCharacters} onValueChange={value => onChange('minCharacters',value)}/>
      <Slider label={t('Maximum results','حداکثر نتایج')} min={1} max={20} step={1} value={props.maxResults} onValueChange={value => onChange('maxResults',value)}/>
      <div className="action-switches">
        <Switch label={t('Clear button','دکمه پاک‌کردن')} checked={settings.clear !== false} onCheckedChange={toggle('clear')}/>
        <Switch label={t('Second trailing action','اقدام پایانی دوم')} checked={get(settings.trailing,true)} onCheckedChange={toggle('trailing')}/>
        <Switch label={t('Avatar','آواتار')} checked={settings.avatar === true} onCheckedChange={toggle('avatar')}/>
        <Switch label={t('Disabled','غیرفعال')} checked={settings.disabled === true} onCheckedChange={toggle('disabled')}/>
      </div>
    </>}/>;
  }
  if(model.name === 'BottomSheet') {
    const props = model.props;
    const state = get(settings.state,'partial');
    return <Frame fa={fa} renderPreview={() => <>
      <Button onClick={() => setOpen(true)}>{t('Open sheet','باز کردن پنل')}</Button>
      <BottomSheet {...props} state={open ? props.initialState : 'hidden'} onOpenChange={setOpen}
        maxWidth={state === 'full' ? 1920 : undefined}>
        <div className={state === 'full' ? 'sheet-playground-full' : undefined}>
          <p>{t('Review the project details.','جزئیات پروژه را بررسی کنید.')}</p>
          <Button variant="ghost" onClick={() => setOpen(false)}>{t('Done','انجام شد')}</Button>
          {Array.from({length:settings.long === true ? 12 : 5},(_,i) => <p key={i}>{t('Project activity','فعالیت پروژه')} {i+1}</p>)}
        </div>
      </BottomSheet>
    </>} onReset={reset} controls={<>
      <Choices fa={fa} label={t('Initial state','وضعیت آغازین')}
        options={[["preview",'Preview','پیش‌نمایش'],['partial','Intermediate','میانی'],['expanded','Expanded','باز'],['full','Full screen','تمام‌صفحه']]}
        value={state} onChange={value => onChange('state',value)}/>
      <div className="action-switches">
        <Switch label={t('Modal','محاوره‌ای')} checked={props.modal} onCheckedChange={toggle('modal')}/>
        <Switch label={t('Resize handle','دستگیره تغییر اندازه')} checked={props.dragHandle} onCheckedChange={toggle('handle')}/>
        <Switch label={t('Dismissible','قابل بستن')} checked={props.closeOnEscape} onCheckedChange={toggle('dismiss')}/>
        <Switch label={t('Long content','محتوای بلند')} checked={settings.long === true} onCheckedChange={toggle('long')}/>
      </div>
    </>}/>;
  }
  const barHidden = settings.hidden === true && barScrolled;
  const trailingVariant = settings.filledControls === true ? 'filled' : 'ghost';
  return <Frame fa={fa} renderPreview={() => <section className="top-bar-playground-screen">
    <div className="top-bar-playground-header" data-hidden={barHidden || undefined} inert={barHidden} data-translucent={settings.translucent === true || undefined}>
      <TopAppBar {...model.props} headline={<>
        {settings.longTitle === true ? t('Studio design and research workspace','فضای کاری طراحی و پژوهش استودیو') : model.props.headline}
        {settings.subtitle === true && <small>{t('Design team','تیم طراحی')}</small>}
      </>} scrollTarget={scrollId} compressible={settings.compress !== false} onScroll={setBarScrolled}
        className={settings.filledContainer === true ? 'app-bar-playground-filled' : undefined}
        leading={settings.navigation !== false ? <IconButton label={t('Navigation','پیمایش')} icon="menu" variant={trailingVariant}/> : undefined}
        trailing={<>
          <IconButton label={t('Search','جستجو')} icon="search" variant={settings.filledAction === true ? 'filled' : trailingVariant}/>
          <IconButton label={t('Notifications','اعلان‌ها')} icon="bell" variant={trailingVariant}/>
          {settings.overflow === true && <Menu trigger={<IconButton icon="more_horiz" label={t('More actions','اقدام‌های بیشتر')} variant={trailingVariant}/>}
            items={[{id:'settings',label:t('Workspace settings','تنظیمات فضای کار')},{id:'share',label:t('Share','اشتراک‌گذاری')}]}/>}
        </>}/>
    </div>
    <div id={scrollId} className="top-bar-playground-scroll" role="region" aria-label={t('Workspace activity','فعالیت فضای کار')} tabIndex={0}>
      <List items={messages.map(([en,persian],index) => ({id:index,headline:fa ? persian : en}))}/>
    </div>
  </section>} onReset={reset} controls={<>
    <Choices fa={fa} label={t('Type','نوع')} options={[["small",'Small','کوچک'],['center','Center-aligned','وسط‌چین'],['medium','Medium','متوسط'],['large','Large','بزرگ']]} value={model.props.type} onChange={value => onChange('type',value)}/>
    <Choices fa={fa} label={t('Title alignment','تراز عنوان')} options={[["start",'Start','ابتدا'],['center','Center','وسط']]} value={model.props.titleAlignment} onChange={value => onChange('alignment',value)}/>
    <Switch label={t('Filled container','زمینه پر')} checked={settings.filledContainer === true} onCheckedChange={toggle('filledContainer')}/>
    <Switch label={t('Filled controls','کنترل‌های پر')} checked={settings.filledControls === true} onCheckedChange={toggle('filledControls')}/>
    <Switch label={t('Respond to scrolling','واکنش به پیمایش')} checked={model.props.scrollable} onCheckedChange={toggle('scrollable')}/>
    <div className="action-switches">{([['navigation','Navigation','پیمایش'],['subtitle','Subtitle','زیرعنوان'],['longTitle','Long title','عنوان بلند'],['filledAction','Filled action','اقدام پر'],['overflow','Overflow','اقدام‌های بیشتر'],['compress','Compress on scroll','فشرده شدن هنگام پیمایش'],['hidden','Hide on scroll','پنهان شدن هنگام پیمایش'],['translucent','Translucent','نیمه‌شفاف']] as const).map(([key,en,faText]) => <Switch key={key} label={t(en,faText)} checked={key === 'navigation' || key === 'compress' ? settings[key] !== false : settings[key] === true} onCheckedChange={toggle(key)}/>)}</div>
  </>}/>;
}

type ContentPlaygroundId = 'side-sheet'|'card'|'list';

function contentExample(id: ContentPlaygroundId, settings: Settings, fa: boolean) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const dir = get(settings.rtl,fa) ? 'rtl' as const : 'ltr' as const;
  if (id === 'side-sheet') return { name:'SideSheet' as const, props:{ title:t('Project details','جزئیات پروژه'),
    side:settings.side === 'start' ? 'start' as const : 'end' as const, modal:settings.modal !== false,
    closeButton:settings.closeButton !== false, width:settings.width === '256' ? 256 : settings.width === '320' ? 320 : undefined, dir } };
  if (id === 'card') return { name:'Card' as const, props:{ variant:settings.variant === 'surface' || settings.variant === 'filled' || settings.variant === 'elevated' ? 'surface' as const : 'outlined' as const,
    headline:t('Project brief','خلاصه پروژه'), subhead:t('Design team · Updated today','تیم طراحی · به‌روزرسانی امروز'), dir,
    clickable:settings.action === true, disabled:settings.disabled === true, draggable:settings.dragged === true,
    content:{text:settings.long === true ? t('Review the project brief with the team before sharing it with the wider workspace.','پیش از اشتراک‌گذاری با فضای کاری، خلاصه پروژه را با تیم مرور کنید.') : t('The Studio team is preparing the next release. Review the brief and capture open decisions.','تیم استودیو در حال آماده‌سازی نسخه بعدی است. خلاصه پروژه و تصمیم‌های باز را مرور کنید.')},
    buttons:settings.contentActions === true && settings.action !== true ? [{text:t('Review','بازبینی')}] : undefined } };
  const labels = [[t('Inbox','صندوق ورودی'),'mail',t('Messages that need a response','پیام‌هایی که نیاز به پاسخ دارند')],[t('Projects','پروژه‌ها'),'folder',t('In-progress work and shared files','کارهای جاری و پرونده‌های مشترک')],[t('Archived','بایگانی'),'check',t('Completed work for future reference','کارهای تکمیل‌شده برای مراجعه بعدی')]];
  const lines = get(settings.lines,'2');
  const items: ListItemData[] = labels.map(([label,icon,details],index) => ({
    id:String(index), headline:get(settings.headline,'') || (settings.long === true ? t(label + ' for the current workspace',label + ' در فضای کاری کنونی') : label),
    lines:lines === '3' ? 3 : lines === '2' ? 2 : 1,
    supportingText:get(settings.support,'') || (lines === '2' || lines === '3' ? details : undefined),
    overline:lines === '3' ? t('Workspace','فضای کاری') : undefined, disabled:index === 1 && settings.disabled === true,
    leading:get(settings.leading,'icon') === 'icon' ? { type:'icon' as const, content:icon } : settings.leading === 'avatar' ? {type:'avatar' as const,content:label} : settings.leading === 'image' ? {type:'image',content:projectImage} : undefined,
    trailing:settings.trailing === 'text' ? { type:'text', content:t('Today','امروز') }
      : get(settings.trailing,'icon') === 'icon' ? {type:'icon',content:'chevron-right'} : undefined,
  }));
  return { name:'List' as const, props:{ items, dir, variant:settings.variant === 'segmented' ? 'segmented' as const : 'standard' as const,
    selection:settings.selection === 'multiple' ? 'multiple' as const : settings.selection === 'single' ? 'single' as const : 'none' as const } };
}

function ContentPlayground({ id, fa, settings, onChange, onReset }: PlaygroundProps & { id:ContentPlaygroundId }) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const model = contentExample(id,settings,fa);
  const [reviewed,setReviewed] = useState(false);
  const [expanded,setExpanded] = useState(true);
  const [activated,setActivated] = useState<ReactNode>();
  const draggedRow = useRef<{row:HTMLElement; start:number; id:string} | null>(null);
  const direction = <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={(model.props.dir === 'rtl') ? 'rtl' : 'ltr'} onChange={value => onChange('rtl',value === 'rtl')}/>;
  if(model.name === 'SideSheet') return <Frame fa={fa} renderPreview={() => <SideSheet {...model.props} trigger={<Button>{t('Open details','باز کردن جزئیات')}</Button>}>
    <List items={[{id:'owner',headline:t('Project owner','مالک پروژه'),supportingText:'Studio'},{id:'status',headline:t('Status','وضعیت'),supportingText:t('In review','در حال بررسی')},{id:'activity',headline:t('Activity','فعالیت'),supportingText:t('Updated today','به‌روزرسانی امروز')}]} />
  </SideSheet>} onReset={onReset} controls={<>
    <Choices fa={fa} label={t('Side','طرف')} options={[["start",'Start','ابتدا'],['end','End','انتها']]} value={model.props.side} onChange={value => onChange('side',value)}/>
    <Choices fa={fa} label={t('Width','پهنا')} options={[["default",'Adaptive','تطبیقی'],['320','320 px','۳۲۰ پیکسل'],['256','256 px','۲۵۶ پیکسل']]}
      value={String(model.props.width ?? 'default')} onChange={value => onChange('width',value)}/>
    <div className="action-switches">
      <Switch label={t('Modal','محاوره‌ای')} checked={model.props.modal} onCheckedChange={value => onChange('modal',value)}/>
      <Switch label={t('Close button','دکمه بستن')} checked={model.props.closeButton} onCheckedChange={value => onChange('closeButton',value)}/>
      {direction}
    </div>
  </>}/>;
  if(model.name === 'Card') return <Frame fa={fa} renderPreview={() => <div className="button-playground-sample card-playground-frame" data-compact={settings.compact === true || undefined} data-artwork={settings.translucent === true || undefined}>
    <Card {...model.props} onClick={model.props.clickable ? () => {
      if(settings.cardAction === 'link') window.location.hash = '#/components/list';
      else setReviewed(true);
    } : undefined}
      buttons={settings.actionKind !== 'link' ? model.props.buttons?.map(button => ({...button,onClick:() => setReviewed(true)})) : undefined}
      actions={model.props.buttons && settings.actionKind === 'link' ? {
        actions:[<a key="card-group" href="#/components/card-group">{t('View card collection','دیدن مجموعه کارت')}</a>],
      } : undefined}
      media={settings.media === 'inset' || settings.media === 'bleed' ? {
        aspectRatio:'16:9', class:settings.media === 'inset' ? 'card-playground-inset' : undefined,
        element:<div className="card-playground-media">
          <img src={projectImage} alt={t('Illustrated landscape','تصویر منظره')}/>
          {settings.mediaText === true && <strong>{t('Studio collection','مجموعه استودیو')}</strong>}
        </div>,
      } : undefined}
      className="content-playground-card" data-elevated={settings.variant === 'elevated' || undefined} data-translucent={settings.translucent === true || undefined} style={settings.variant === 'elevated' ? {boxShadow:'0 2px 6px color-mix(in srgb, currentColor 20%, transparent)'} : undefined}/>
    {reviewed && <p role="status">{t('Project brief reviewed','خلاصه پروژه بازبینی شد')}</p>}
  </div>} onReset={() => { onReset();setReviewed(false); }} controls={<>
    <Choices fa={fa} label={t('Appearance','ظاهر')} options={[["elevated",'Elevated','برجسته'],['surface','Surface','سطح'],['outlined','Outlined','خطی']]} value={get(settings.variant,'outlined')} onChange={value => onChange('variant',value)}/>
    <Choices fa={fa} label={t('Media','رسانه')} options={[[ "none",'None','هیچ'],['bleed','Full-bleed','لبه تا لبه'],['inset','Inset','با حاشیه']]}
      value={get(settings.media,'none')} onChange={value => onChange('media',value)}/>
    {model.props.clickable && <Choices fa={fa} label={t('Card action outcome','نتیجه اقدام کارت')} options={[[ 'button','Button','دکمه'],['link','Link','پیوند']]} value={get(settings.cardAction,'button')} onChange={value => onChange('cardAction',value)}/>}
    {model.props.buttons && <Choices fa={fa} label={t('Content action type','نوع اقدام محتوا')} options={[[ "button",'Button','دکمه'],['link','Link','پیوند']]}
      value={get(settings.actionKind,'button')} onChange={value => onChange('actionKind',value)}/>}
    <div className="action-switches">
      {([['action','Direct card action','اقدام مستقیم کارت'],['contentActions','Content actions','اقدام‌های محتوا'],['disabled','Disabled','غیرفعال'],['dragged','Draggable','قابل کشیدن'],['compact','Compact frame','قاب فشرده'],['translucent','Translucent','نیمه‌شفاف'],['long','Long translated content','محتوای ترجمه‌شده بلند']] as const).map(([key,en,faText]) =>
        <Switch key={key} label={t(en,faText)} checked={settings[key] === true} onCheckedChange={value => onChange(key,value)}/>)}
      {(settings.media === 'inset' || settings.media === 'bleed') && <Switch label={t('Text over media','متن روی رسانه')} checked={settings.mediaText === true} onCheckedChange={value => onChange('mediaText',value)}/>}
      {direction}
    </div>
  </>}/>;
  const pattern = get(settings.pattern,'flat');
  const reorderable = pattern === 'reorderable';
  const order = Array.isArray(settings.order)
    ? settings.order.filter((id): id is string => typeof id === 'string')
    : model.props.items.map(item => String(item.id));
  const moveRow = (id: string, index: number) => {
    const from = order.indexOf(id);
    if(from < 0 || index < 0 || index >= order.length || from === index) return;
    const next = order.filter(value => value !== id);
    next.splice(index,0,id);
    onChange('order',next);
  };
  const rows = model.props.items.map((item): ListItemData => {
    const inner = settings.trailingInner === 'text' ? <span>{t('Today','امروز')}</span>
      : settings.trailingInner === 'icon' ? <AnimatedIcon name="schedule"/> : null;
    const label = typeof item.headline === 'string' ? item.headline : '';
    const action = () => setActivated(item.headline);
    const edge = settings.trailing === 'checkbox' ? <Checkbox ariaLabel={label} disabled={item.disabled}/>
      : settings.trailing === 'switch' ? <Switch ariaLabel={label} disabled={item.disabled}/>
      : settings.trailing === 'action' ? <IconButton label={t('Open ' + label,'باز کردن ' + label)} size="sm" variant="ghost" icon="external" onClick={action} disabled={item.disabled}/>
      : get(settings.trailing,'icon') === 'icon' ? <AnimatedIcon name="chevron-right"/> : null;
    return { ...item, onClick:settings.clickable === true ? action : undefined,
      trailing: inner || edge ? {type:'custom',content:<div className="list-playground-slots">{inner}{edge}</div>} : undefined };
  });
  const orderedRows = reorderable ? order.flatMap<ListItemData>((id,index) => {
    const row = rows.find(item => item.id === id);
    if(!row) return [];
    return [{...row, leading:{type:'custom' as const,content:<IconButton icon="drag_indicator" size="sm"
      label={t('Move ' + row.headline,'جابه‌جایی ' + row.headline)} disabled={row.disabled} className="list-playground-grip"
      onPointerDown={event => {
        if(event.button !== 0) return;
        const row = event.currentTarget.closest<HTMLElement>('[data-list-id]');
        if(!row) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        row.setAttribute('data-playground-dragging','');
        draggedRow.current = {row,start:event.clientY,id};
      }}
      onPointerMove={event => {
        const drag = draggedRow.current;
        if(!drag) return;
        drag.row.style.setProperty('--list-drag-y', (event.clientY - drag.start) + 'px');
      }}
      onPointerUp={event => {
        const drag = draggedRow.current;
        if(!drag) return;
        const list = drag.row.parentElement;
        drag.row.removeAttribute('data-playground-dragging');
        drag.row.style.removeProperty('--list-drag-y');
        draggedRow.current = null;
        const target = Array.from(list?.querySelectorAll<HTMLElement>(':scope > [data-list-id]') ?? [])
          .reverse().find(row => event.clientY > row.getBoundingClientRect().top + row.offsetHeight / 2);
        if(target) moveRow(drag.id,order.indexOf(target.dataset.listId ?? ''));
        else moveRow(drag.id,0);
      }}
      onLostPointerCapture={() => {
        const row = draggedRow.current?.row;
        row?.removeAttribute('data-playground-dragging');
        row?.style.removeProperty('--list-drag-y');
        draggedRow.current = null;
      }}
      onKeyDown={event => {
        if(event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.preventDefault();
        moveRow(id,index + (event.key === 'ArrowUp' ? -1 : 1));
      }}/>}}];
  }) : rows;
  const listPreview = <List<ListItemData> {...model.props} className="content-playground-list"
    data-connected={settings.variant === 'connected' || undefined} data-surface={get(settings.surface,'flat')} data-compact={settings.compact === true || undefined}
    items={pattern === 'sections'
    ? [{kind:'subheader',id:'active-heading',headline:t('Active','فعال')},...rows.slice(0,2),
      {kind:'subheader',id:'archive-heading',headline:t('Archive','بایگانی')},...rows.slice(2)]
    : orderedRows}/>;
  return <Frame fa={fa} renderPreview={() => pattern === 'expandable'
    ? <div className="content-playground-list">
      <Button variant="ghost" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {settings.chevron === 'leading' && <AnimatedIcon name={expanded ? 'expand_less' : 'expand_more'}/>}{t('Workspace folders','پوشه‌های فضای کاری')}{settings.chevron !== 'leading' && <AnimatedIcon name={expanded ? 'expand_less' : 'expand_more'}/>}
      </Button>
      <div className="list-playground-expand" data-expanded={expanded}>
        <div inert={!expanded}>{listPreview}</div>
      </div>
    </div>
    : <>{listPreview}{activated && <output>{activated}</output>}</>} onReset={() => { onReset();setActivated(undefined);setExpanded(true); }} controls={<>
    <Choices fa={fa} label={t('Pattern','الگو')} options={[[ "flat",'Flat list','فهرست ساده'],['expandable','Expandable group','گروه بازشدنی'],['sections','Connected sections','بخش‌های پیوسته'],['reorderable','Reorderable','قابل جابه‌جایی']]} value={pattern} onChange={value => onChange('pattern',value)}/>
    <Choices fa={fa} label={t('List style','سبک فهرست')} options={[["standard",'Standard','استاندارد'],['segmented','Segmented','بخش‌بندی‌شده'],['connected','Connected','پیوسته']]} value={get(settings.variant,'standard')} onChange={value => onChange('variant',value)}/>
    <Choices fa={fa} label={t('Selection','انتخاب')} options={[["none",'None','هیچ'],['single','Single','تکی'],['multiple','Multiple','چندتایی']]} value={model.props.selection} onChange={value => onChange('selection',value)}/>
    <Choices fa={fa} label={t('Leading slot','جایگاه آغازین')} options={[["none",'None','هیچ'],['icon','Icon','آیکون'],['avatar','Avatar','تصویر کاربر'],['image','Image','تصویر']]} value={get(settings.leading,'icon')} onChange={value => onChange('leading',value)}/>
    <Choices fa={fa} label={t('Inner trailing slot','جایگاه پایانی داخلی')} options={[[ 'none','None','هیچ'],['text','Text','متن'],['icon','Icon','آیکون']]} value={get(settings.trailingInner,'none')} onChange={value => onChange('trailingInner',value)}/>
    <Choices fa={fa} label={t('Edge trailing slot','جایگاه کناری')} options={[["none",'None','هیچ'],['icon','Icon','آیکون'],['action','Action','اقدام'],['checkbox','Checkbox','کادر انتخاب'],['switch','Switch','کلید']]} value={get(settings.trailing,'icon')} onChange={value => onChange('trailing',value)}/>
    <Choices fa={fa} label={t('Headline lines','خطوط عنوان')} options={[[ "1",'1 line','۱ خط'],['2','2 lines','۲ خط'],['3','3 lines','۳ خط']]} value={get(settings.lines,'2')} onChange={value => onChange('lines',value)}/>
    {pattern === 'expandable' && <Choices fa={fa} label={t('Chevron placement','جای نشانگر')} options={[[ 'leading','Leading','آغازین'],['trailing','Trailing','پایانی']]} value={get(settings.chevron,'trailing')} onChange={value => onChange('chevron',value)}/>}
    <Choices fa={fa} label={t('Row surface','سطح ردیف')} options={[[ 'flat','Flat','ساده'],['container','Container','ظرف'],['tonal','Tonal','تونال'],['filled','Filled','پر']]} value={get(settings.surface,'flat')} onChange={value => onChange('surface',value)}/>
    <TextField label={t('Headline text','متن عنوان')} value={get(settings.headline,'')} onChange={event => onChange('headline',event.target.value)}/>
    <TextField label={t('Supporting text','متن کمکی')} value={get(settings.support,'')} onChange={event => onChange('support',event.target.value)}/>
    <div className="action-switches">
      <Switch label={t('Clickable row','ردیف قابل کلیک')} checked={settings.clickable === true} onCheckedChange={value => onChange('clickable',value)}/>
      <Switch label={t('Compact layout','چیدمان فشرده')} checked={settings.compact === true} onCheckedChange={value => onChange('compact',value)}/>
      <Switch label={t('Disabled row','ردیف غیرفعال')} checked={settings.disabled === true} onCheckedChange={value => onChange('disabled',value)}/>
      <Switch label={t('Long translated content','محتوای ترجمه‌شده بلند')} checked={settings.long === true} onCheckedChange={value => onChange('long',value)}/>
      {direction}
    </div>
  </>}/>;
}

type NavigationId = 'navigation-bar'|'navigation-drawer'|'navigation-rail';
function navigationExample(id: NavigationId, settings: Settings, fa: boolean) {
  const values = [['home','Home','خانه','home'],['messages','Messages','پیام‌ها','mail'],['projects','Projects','پروژه‌ها','folder'],['settings','Settings','تنظیمات','settings'],['archive','Archive','بایگانی','check']];
  return {
    items:values.slice(0,get(settings.count,4)).map(([id,en,persian,icon],index) => ({
      id,label:(fa ? persian : en) + (settings.long === true ? (fa ? ' در فضای کاری' : ' in the workspace') : ''),icon,badge:index === 1 && settings.badges === true ? '3' : undefined,
      disabled:index === 1 && settings.disabled === true,
    })),
    label:fa ? 'فضای کاری' : 'Workspace',
    dir:get(settings.rtl,fa) ? 'rtl' as const : 'ltr' as const,
    defaultValue:get(settings.active,'home'),
    ...(id === 'navigation-drawer' ? { defaultOpen:settings.open !== false } : {}),
    ...(id === 'navigation-rail' ? { defaultExpanded:settings.expanded === true, showToggle:true } : {}),
  };
}
function NavigationPlayground({ id, fa, settings, onChange, onReset }: PlaygroundProps & { id:NavigationId }) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const props = navigationExample(id,settings,fa);
  const onValueChange = (value: string) => onChange('active',value);
  const modal = settings.mode === 'modal';
  const drawerOpen = get(settings.open,!modal);
  const itemLayout = settings.itemLayout === 'horizontal' ? 'horizontal' : 'vertical';
  const destination = props.items.find(item => item.id === props.defaultValue)?.label ?? props.items[0].label;
  const primary = <div className="navigation-playground-destination"><strong>{destination}</strong><p>{t('Workspace destination','مقصد فضای کاری')}</p></div>;
  const render = () => <section className="navigation-playground-screen" dir={props.dir} data-layout={id} aria-label={props.label}>
      {id === 'navigation-bar' ? <>{primary}<NavigationBar {...props} className={settings.barStyle === 'bar' ? 'navigation-playground-bar' : 'navigation-playground-pill'} itemLayout={itemLayout} value={props.defaultValue} onValueChange={onValueChange}/></>
        : id === 'navigation-rail' ? <><NavigationRail {...props} layout={modal ? 'modal' : 'standard'}
          size={settings.width === '80' ? 'sm' : 'md'}
          className={settings.alignment === 'center' ? 'navigation-playground-rail-centered' : undefined}
          expanded={settings.expanded === true} onExpandedChange={value => onChange('expanded',value)}
          value={props.defaultValue} onValueChange={onValueChange}/>{primary}</>
          : <><NavigationDrawer {...props} headline={t('Studio','استودیو')}
            items={[{type:'section',sectionLabel:t('Workspace','فضای کار')},...props.items.slice(0,3),
              ...(props.items.length > 3 ? [{type:'divider' as const},{type:'section' as const,sectionLabel:t('Manage','مدیریت')},...props.items.slice(3)] : [])]}
            position={settings.drawerSide === 'end' ? 'end' : 'start'} dense={settings.drawerDense === true}
            variant={modal ? 'modal' : 'standard'} open={drawerOpen}
            onOpenChange={value => onChange('open',value)} value={props.defaultValue} onValueChange={onValueChange}/>
            {primary}{!drawerOpen && <Button onClick={() => onChange('open',true)}>{t('Open drawer','باز کردن کشو')}</Button>}</>}
  </section>;
  return <Frame fa={fa} fullWidth renderPreview={render} onReset={onReset} controls={<>
    <Select label={t('Destinations','مقصدها')} value={String(get(settings.count,4))} options={[3,4,5].map(value => ({value:String(value),label:value.toLocaleString(fa ? 'fa' : 'en')}))}
      onValueChange={value => { onChange('count',Number(value));onChange('active','home'); }}/>
      {id === 'navigation-bar' ? <Choices fa={fa} label={t('Item layout','چیدمان مقصدها')}
        options={[[ "vertical",'Vertical','عمودی'],['horizontal','Horizontal','افقی']]} value={itemLayout} onChange={value => onChange('itemLayout',value)}/>
        : <Choices fa={fa} label={t('Mode','حالت')} options={[[ "standard",'Standard','استاندارد'],['modal','Modal','محاوره‌ای']]}
          value={modal ? 'modal' : 'standard'} onChange={value => { onChange('mode',value);onChange('open',value !== 'modal');onChange('expanded',false); }}/>}
      {id === 'navigation-bar' && <Choices fa={fa} label={t('Bar style','سبک نوار')}
        options={[[ 'bar','Full bar','نوار کامل'],['pill','Floating pill','کپسول شناور']]} value={get(settings.barStyle,'pill')} onChange={value => onChange('barStyle',value)}/>}
      {id === 'navigation-drawer' && <><Choices fa={fa} label={t('Side','طرف')}
        options={[[ 'start','Start','ابتدا'],['end','End','انتها']]} value={get(settings.drawerSide,'start')} onChange={value => onChange('drawerSide',value)}/>
        <Switch label={t('Compact spacing','فاصله فشرده')} checked={settings.drawerDense === true} onCheckedChange={value => onChange('drawerDense',value)}/></>}
      {id === 'navigation-rail' && <>
        <Choices fa={fa} label={t('Collapsed width','پهنای بسته')} options={[[ "96",'96 dp','۹۶ واحد'],['80','80 dp','۸۰ واحد']]}
          value={get(settings.width,'96')} onChange={value => onChange('width',value)}/>
        <Choices fa={fa} label={t('Destination alignment','تراز مقصدها')} options={[[ "top",'Top','بالا'],['center','Center','وسط']]}
          value={get(settings.alignment,'top')} onChange={value => onChange('alignment',value)}/>
      </>}
    <div className="action-switches">
      {id === 'navigation-rail' && <Switch label={t('Expanded','گسترده')} checked={settings.expanded === true} onCheckedChange={value => onChange('expanded',value)}/>}
        {id === 'navigation-drawer' && <Switch label={t('Open','باز')} checked={drawerOpen} onCheckedChange={value => onChange('open',value)}/>}
      <Switch label={t('Long labels','برچسب‌های بلند')} checked={settings.long === true} onCheckedChange={value => onChange('long',value)}/>
      <Switch label={t('Badges','نشان‌ها')} checked={settings.badges === true} onCheckedChange={value => onChange('badges',value)}/>
      <Switch label={t('Disable second destination','غیرفعال‌کردن مقصد دوم')} checked={settings.disabled === true} onCheckedChange={value => { onChange('disabled',value);if(value && props.defaultValue==='messages')onChange('active','home'); }}/>
      <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={(props.dir === 'rtl') ? 'rtl' : 'ltr'} onChange={value => onChange('rtl',value === 'rtl')}/>
    </div>
  </>}/>;
}

function SymbolPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const name = get(settings.name,'favorite').replace(/[^a-z0-9_]/gi,'').slice(0,48) || 'favorite';
  const size = get(settings.size,24);
  const numberControl = (key: string, label: string, min: number, max: number, current: number, step = 1) =>
    <Slider label={label} min={min} max={max} step={step} value={get(settings[key],current)} onValueChange={value => onChange(key,value)}/>;
  return <Frame fa={fa} renderPreview={() => <div className="material-symbol-sample" tabIndex={0} role="img" aria-label={name}
    data-hover={settings.hover === true || undefined} style={{
      fontSize:size, '--symbol-fill':settings.fill === true ? 1 : 0, '--symbol-weight':get(settings.weight,400),
      '--symbol-grade':get(settings.grade,0), '--symbol-optical':get(settings.auto,true) ? Math.min(48,Math.max(20,size)) : get(settings.optical,24),
    } as React.CSSProperties}>{name}</div>} onReset={onReset} controls={<>
    <TextField label={t('Symbol name','نام نماد')} value={get(settings.name,'favorite')} maxLength={48} onChange={event => onChange('name',event.target.value)}/>
    {numberControl('size',t('Size','اندازه'),16,96,24)}
    {numberControl('weight',t('Weight','وزن'),100,700,400,100)}
    {numberControl('grade',t('Grade','درجه'),-50,200,0)}
    {!get(settings.auto,true) && numberControl('optical',t('Optical size','اندازه اپتیکی'),20,48,24)}
    <div className="action-switches">
      <Switch label={t('Automatic optical size','اندازه اپتیکی خودکار')} checked={get(settings.auto,true)} onCheckedChange={value => onChange('auto',value)}/>
      <Switch label={t('Fill','پر')} checked={settings.fill === true} onCheckedChange={value => onChange('fill',value)}/>
      <Switch label={t('Hover animation','حرکت هنگام اشاره')} checked={settings.hover === true} onCheckedChange={value => onChange('hover',value)}/>
    </div>
  </>}/>;
}

function fileInputExample(settings: Settings, fa: boolean) {
  return { label:get(settings.label,fa ? 'پیوست‌های پروژه' : 'Project attachments'), size:settings.size === 'sm' ? 'sm' as const : settings.size === 'lg' ? 'lg' as const : 'md' as const,
    variant:settings.variant === 'compact' ? 'compact' as const : 'normal' as const, maxFileSize:Math.max(0,get(settings.maxSize,10))*1048576 || undefined,
    multiple:settings.multiple !== false, disabled:settings.disabled === true, required:settings.required === true,
    accept:get(settings.accept,'.pdf,.png'), maxFiles:Math.max(1,Math.floor(get(settings.maxFiles,5))) };
}
function FileInputSample({settings,fa}:{settings:Settings;fa:boolean}) {
  const props=fileInputExample(settings,fa), input=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    const node=input.current;if(!node || !props.multiple || props.disabled || typeof DataTransfer==='undefined')return;
    const files=new DataTransfer();for(const name of ['brief.pdf','archive.png','preview.png'])files.items.add(new File(['Example upload'],name,{type:name.endsWith('.pdf')?'application/pdf':'image/png'}));
    node.files=files.files;node.dispatchEvent(new Event('change',{bubbles:true}));
  },[props.multiple,props.disabled]);
  return <FileInput {...props} ref={input} onUpload={async(file,{signal,onProgress})=>{if(file.name==='archive.png')throw new Error('Example upload failed');if(file.name==='preview.png'){onProgress(62);await new Promise<void>(resolve=>signal.addEventListener('abort',()=>resolve(),{once:true}));}}}/>;
}
function FileInputPlayground({fa,settings,onChange,onReset}:PlaygroundProps) {
  const t=(en:string,persian:string)=>fa?persian:en,props=fileInputExample(settings,fa);
  return <Frame fa={fa} renderPreview={()=> <FileInputSample settings={settings} fa={fa}/>} onReset={onReset} controls={<>
    <TextField label={t('Label','برچسب')} value={props.label} onChange={event=>onChange('label',event.target.value)}/>
    <Choices fa={fa} label={t('Layout','چیدمان')} options={[["normal",'Normal','عادی'],['compact','Compact','فشرده']]} value={props.variant} onChange={value=>onChange('variant',value)}/>
    <SizeControl fa={fa} items={sizes.slice(1,4)} value={props.size} onChange={value=>onChange('size',value)}/>
    <TextField label={t('Accepted file types','نوع فایل‌های مجاز')} value={props.accept} onChange={event=>onChange('accept',event.target.value)}/>
    <TextField label={t('Maximum files','حداکثر فایل')} type="number" min={1} value={props.maxFiles} disabled={!props.multiple} onChange={event=>onChange('maxFiles',Number(event.target.value))}/>
    <TextField label={t('Maximum file size (MB)','حداکثر حجم هر فایل (مگابایت)')} type="number" min={0} value={get(settings.maxSize,10)} hint={t('Set to 0 for no limit.','برای حذف محدودیت مقدار صفر را وارد کنید.')} onChange={event=>onChange('maxSize',Number(event.target.value))}/>
    <div className="action-switches"><Switch label={t('Multiple files','چند فایل')} checked={props.multiple} onCheckedChange={value=>onChange('multiple',value)}/><Switch label={t('Required','الزامی')} checked={props.required} onCheckedChange={value=>onChange('required',value)}/><Switch label={t('Disabled','غیرفعال')} checked={props.disabled} onCheckedChange={value=>onChange('disabled',value)}/></div>
  </>}/>;
}

function sliderExample(settings: Settings, fa: boolean) {
  const min=get(settings.min,0), max=Math.max(min+1,get(settings.max,100)), step=Math.max(0.001,get(settings.step,1));
  const intervals=(max-min)/step, validStep=Number.isFinite(intervals) && Math.abs(intervals-Math.round(intervals)) <= 1e-9 * Math.max(1,Math.abs(intervals));
  const value=Array.isArray(settings.value) ? settings.value.filter((v): v is number => typeof v === 'number' && Number.isFinite(v)) : [40];
  return { label:get(settings.label,fa ? 'مقدار' : 'Value'), min, max, step:validStep ? step : 0, value:value.length ? value : [min],
    size:settings.size === 'xs' ? 'xs' as const : settings.size === 'sm' ? 'sm' as const : settings.size === 'xl' ? 'xl' as const : settings.size === 'lg' ? 'lg' as const : 'md' as const,
    color:settings.color === 'error' ? 'error' as const : 'primary' as const,
    orientation:settings.orientation === 'vertical' ? 'vertical' as const : 'horizontal' as const,
    snapToSteps:validStep && settings.snap !== false,
    ticks:validStep && settings.ticks === true, mode:validStep ? 'stepped' as const : 'continuous' as const,
    centered:settings.centered === true && value.length === 1,
    insetIcon:settings.icon === true && value.length === 1 && settings.centered !== true ? 'plus' : undefined,
    showValue:settings.showValue !== false, disabled:settings.disabled === true,
    minStepsBetweenThumbs:validStep ? Math.max(0,get(settings.separation,1)) : 0,
  };
}

function SliderPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const props=sliderExample(settings,fa);
  return <Frame fa={fa} renderPreview={() => <div className="progress-playground-sample">
    <Slider {...props} onValueChange={value => onChange('value',value)}/>
  </div>} onReset={onReset} controls={<>
    <TextField label={t('Value label','برچسب مقدار')} value={props.label} onChange={event => onChange('label',event.target.value)}/>
    <div className="button-playground-pair">
      {([['min','Minimum','کمینه',0],['max','Maximum','بیشینه',100],['step','Step','گام',1],['separation','Minimum steps between thumbs','کمترین فاصله گام‌ها',1]] as const).map(([key,en,faText,fallback]) =>
        <TextField key={key} type="number" label={t(en,faText)} value={get(settings[key],fallback)} error={key === 'step' && props.step === 0 ? t('Step must divide the range evenly.','گام باید بازه را به‌طور کامل تقسیم کند.') : undefined} onChange={event => onChange(key,Number(event.target.value))}/>)}
    </div>
    <SizeControl fa={fa} value={props.size} onChange={value => onChange('size',value)}/>
    <Choices fa={fa} label={t('Color','رنگ')} options={[[ "primary",'Primary','اصلی'],['error','Error','خطا']]}
      value={props.color} onChange={value => onChange('color',value)}/>
    <Choices fa={fa} label={t('Orientation','جهت')} options={[[ "horizontal",'Horizontal','افقی'],['vertical','Vertical','عمودی']]}
      value={props.orientation} onChange={value => onChange('orientation',value)}/>
    <div className="button-playground-pair">
      <Button variant="filled" disabled={props.value.length >= 5} onClick={() => {
        const interval = (props.max-props.min)/(props.value.length+2);
        onChange('value',Array.from({length:props.value.length+1},(_,i) => props.min+Math.round(interval*(i+1))));
      }}>{t('Add value','افزودن مقدار')}</Button>
      <Button variant="filled" disabled={props.value.length <= 1} onClick={() => onChange('value',props.value.slice(0,-1))}>
        {t('Remove last value','حذف مقدار آخر')}
      </Button>
    </div>
    <div className="action-switches">
      {([['ticks','Step indicators','نشانه‌های گام'],['snap','Snap to steps','تراز با گام‌ها'],['showValue','Value preview while holding','نمایش مقدار هنگام نگه‌داشتن'],['centered','Centered origin','مبدأ میانی'],['icon','Inset icon','آیکون درونی'],['disabled','Disabled','غیرفعال']] as const).map(([key,en,faText]) =>
        <Switch key={key} label={t(en,faText)} checked={get(settings[key],key === 'showValue' || key === 'snap')}
          disabled={props.step === 0 && (key === 'ticks' || key === 'snap') || props.value.length>1&&(key==='centered'||key==='icon')} onCheckedChange={value => onChange(key,value)}/>)}
    </div>
  </>}/>;
}

function textFieldExample(settings: Settings, fa: boolean) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const preset=get(settings.preset,'empty');
  const type = settings.fieldType === 'number' || settings.fieldType === 'email' || settings.fieldType === 'url' || settings.fieldType === 'tel' || settings.fieldType === 'password' ? settings.fieldType : 'text';
  const examples = {text:['Enter text','edit_note','', ''],number:['Enter a number','calculate','', ''],email:['example@host.com','mail','', ''],url:['example.com','language','', ''],tel:['Phone number','call','+1', ''],password:['Enter password','lock','', '']} as const;
  const example = examples[type];
  return {
    label:get(settings.label,t('Project name','نام پروژه')), floatingLabel:settings.labelPlacement !== 'above', className:settings.labelPlacement !== 'above' && settings.labelPlacement !== 'floating' ? 'mf-field-separated-pills' : undefined,
    type, placeholder:example[0], emailGuide:type === 'email', countrySelect:type === 'tel' && settings.countrySelect !== false, countryPrefix:type === 'tel',
    passwordRules:type === 'password' ? { minLength:get(settings.passwordMin,8), number:settings.passwordNumber !== false, special:settings.passwordSpecial !== false, uppercase:settings.passwordUppercase !== false, lowercase:settings.passwordLowercase === true } : undefined,
    showStepper:type === 'number' ? settings.showStepper !== false : undefined,
    showBounds:type === 'number' ? true : undefined,
    step:type === 'number' ? get(settings.numberStep,1) : undefined,
    min:type === 'number' && settings.numberMinEnabled === true ? get(settings.numberMin,0) : undefined,
    max:type === 'number' && settings.numberMaxEnabled === true ? get(settings.numberMax,100) : undefined,
    size:'md' as const,
    variant:settings.variant === 'surface' ? 'surface' as const : settings.variant === 'outlined' ? 'outlined' as const : 'neutral' as const,
    defaultValue:type === 'number' ? (preset === 'empty' ? '' : '42') : preset === 'long' ? t('Workspace settings for the next design review','تنظیمات فضای کاری برای بازبینی بعدی طرح') : preset === 'populated' ? t('Studio','استودیو') : '',
    shape:settings.shape === 'square' ? 'square' as const : 'round' as const,
    dir:get(settings.rtl,fa) ? 'rtl' as const : 'ltr' as const,
    leadingIcon:settings.leading === true && !(settings.multiline === true && type === 'text') ? example[1] : undefined,
    trailingIcon:settings.trailing === 'decorative' ? 'check' : settings.trailing === 'action' ? 'close' : undefined,
    prefixText:type !== 'tel' ? example[2] || undefined : undefined,
    suffixText:example[3] || undefined,
    maxLength:type !== 'number' && type !== 'tel' && settings.counter === true ? 80 : undefined,
    required:settings.required === true, readOnly:settings.readOnly === true,
    error:settings.error === true ? t('Check the project name','نام پروژه را بررسی کنید') : undefined,
    disabled:settings.disabled === true,
  };
}

function TextFieldPlayground({ fa, settings, onChange, onReset }: PlaygroundProps) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const {defaultValue,...props} = textFieldExample(settings,fa);
  const preset = get(settings.preset,'empty');
  const compact = settings.compact === true;
  const [value,setValue] = useState<string>();
  const action = settings.trailing === 'action' ? () => setValue('') : undefined;
  const fieldVisual = { value:value ?? defaultValue, onTrailingClick:action, trailingIconLabel:action ? t('Clear field','پاک‌کردن فیلد') : undefined };
  const render = () => <div className="text-field-playground-preview" data-compact={compact || undefined} dir={props.dir}>
    {settings.multiline === true && props.type === 'text' ? <TextField {...props} {...fieldVisual} type={undefined} multiline onChange={event => setValue(event.target.value)}/>
      : <TextField {...props} {...fieldVisual} onChange={event => setValue(event.target.value)}/>}
  </div>;
  return <Frame fa={fa} renderPreview={render} onReset={() => { onReset();setValue(undefined); }} controls={<>
    <TextField label={t('Label','برچسب')} value={props.label} onChange={event => onChange('label',event.target.value)}/>
    <Choices fa={fa} label={t('Label placement','جایگاه برچسب')} options={[[ 'floating','Floating','شناور'],['pill','Separate pills','کپسول جدا'],['above','Above','بالا']]} value={settings.labelPlacement === 'above' ? 'above' : settings.labelPlacement === 'floating' ? 'floating' : 'pill'} onChange={value => onChange('labelPlacement',value)}/>
    <Choices fa={fa} label={t('Field type','نوع فیلد')} options={[["text",'Text','متن'],['number','Number','عدد'],['email','Email','ایمیل'],['url','Website','وب‌سایت'],['tel','Phone','تلفن'],['password','Password','رمز']]} value={props.type} onChange={value => { setValue(undefined);onChange('fieldType',value); }}/><Choices fa={fa} label={t('Appearance','ظاهر')} options={[["neutral",'Neutral','خنثی'],['surface','Surface','سطح'],['outlined','Outlined','خطی']]} value={props.variant} onChange={value => onChange('variant',value)}/>
    <Choices fa={fa} label={t('Shape','شکل')} options={[["round",'Round','گرد'],['square','Square','مربعی']]} value={props.shape} onChange={value => onChange('shape',value)}/>
    <Choices fa={fa} label={t('Width','پهنا')} options={[["normal",'Normal','عادی'],['compact','Compact','فشرده']]} value={compact ? 'compact' : 'normal'} onChange={value => onChange('compact',value === 'compact')}/>
    <Choices fa={fa} label={t('Content preset','نمونه محتوا')} options={[["empty",'Empty','خالی'],['populated','Populated','پرشده'],['long','Long translated copy','متن ترجمه‌شده بلند']]}
      value={preset} onChange={value => { setValue(undefined);onChange('preset',value); }}/>
    {props.type === 'number' && <>
      <TextField type="number" label={t('Step','گام')} min={0.001} value={get(settings.numberStep,1)} onChange={event => onChange('numberStep',Math.max(0.001,Number(event.target.value) || 1))}/>
      <div className="action-switches"><Switch label={t('Increment and decrement buttons','دکمه‌های افزایش و کاهش')} checked={settings.showStepper !== false} onCheckedChange={value => onChange('showStepper',value)}/><Switch label={t('Minimum','کمینه')} checked={settings.numberMinEnabled === true} onCheckedChange={value => onChange('numberMinEnabled',value)}/><Switch label={t('Maximum','بیشینه')} checked={settings.numberMaxEnabled === true} onCheckedChange={value => onChange('numberMaxEnabled',value)}/></div>
      {settings.numberMinEnabled === true && <TextField type="number" label={t('Minimum value','مقدار کمینه')} value={get(settings.numberMin,0)} onChange={event => onChange('numberMin',Number(event.target.value))}/>}
      {settings.numberMaxEnabled === true && <TextField type="number" label={t('Maximum value','مقدار بیشینه')} value={get(settings.numberMax,100)} onChange={event => onChange('numberMax',Number(event.target.value))}/>}
    </>}
    {props.type === 'tel' && <Switch label={t('Country selection','انتخاب کشور')} checked={settings.countrySelect !== false} onCheckedChange={value => onChange('countrySelect',value)}/>}
    {props.type === 'password' && <>
      <TextField type="number" label={t('Minimum characters','حداقل نویسه')} min={0} value={get(settings.passwordMin,8)} onChange={event => onChange('passwordMin',Math.max(0,Number(event.target.value) || 0))}/>
      <div className="action-switches">{([['passwordNumber','Require a number','الزام عدد'],['passwordSpecial','Require a special character','الزام نویسه ویژه'],['passwordUppercase','Require uppercase','الزام حرف بزرگ'],['passwordLowercase','Require lowercase','الزام حرف کوچک']] as const).map(([key,en,persian])=><Switch key={key} label={t(en,persian)} checked={get(settings[key],key === 'passwordNumber' || key === 'passwordSpecial' || key === 'passwordUppercase')} onCheckedChange={value=>onChange(key,value)}/>)}</div>
    </>}
    <Choices fa={fa} label={t('Trailing graphic','نماد پایانی')} options={[["none",'None','هیچ'],['decorative','Decorative','تزئینی'],['action','Action','اقدام']]} value={get(settings.trailing,'none')} onChange={value => onChange('trailing',value)}/>
    <div className="action-switches">
      {([['multiline','Multiline','چندخطی'],['leading','Leading icon','آیکون آغازین'],['counter','Character counter','شمارنده نویسه'],
        ['required','Required','الزامی'],['readOnly','Read only','فقط خواندنی'],['error','Error','خطا'],['disabled','Disabled','غیرفعال']] as const).filter(([key]) => (key !== 'multiline' || props.type === 'text') && (key !== 'counter' || props.type !== 'number' && props.type !== 'tel')).map(([key,en,faText]) =>
        <Switch key={key} label={t(en,faText)} checked={key === 'leading' && settings.multiline === true && props.type === 'text' ? false : settings[key] === true} disabled={key === 'leading' && settings.multiline === true && props.type === 'text'} onCheckedChange={value => onChange(key,value)}/>) }
    </div>
    <Choices fa={fa} label={t('Direction','جهت')} options={directionChoices} value={props.dir} onChange={value => onChange('rtl',value === 'rtl')}/>
  </>}/>;
}

function otpExample(settings: Settings, fa: boolean) {
  return { label:get(settings.label,fa ? 'کد تأیید' : 'Verification code'), length:get(settings.length,6),
    fieldAppearance:settings.appearance === 'surface' ? 'surface' as const : settings.appearance === 'outlined' ? 'outlined' as const : 'neutral' as const,
    disabled:settings.disabled === true, required:settings.required === true,
    success:settings.success === true, error:settings.error === true ? (fa ? 'کد نامعتبر است' : 'Invalid code') : undefined };
}
function OTPPlayground({fa,settings,onChange,onReset}: PlaygroundProps) {
  const t=(en:string, persian:string)=>fa ? persian : en;
  const props=otpExample(settings,fa);
  return <Frame fa={fa} onReset={onReset} renderPreview={()=><OTPInput key={String(props.length)} {...props}/> } controls={<>
    <TextField label={t('Label','برچسب')} value={props.label} onChange={event=>onChange('label',event.target.value)}/>
    <Choices fa={fa} label={t('Appearance','ظاهر')} options={[["neutral",'Neutral','خنثی'],['surface','Surface','سطح'],['outlined','Outlined','خطی']]} value={props.fieldAppearance} onChange={value=>onChange('appearance',value)}/>
    <Choices fa={fa} label={t('Digits','تعداد رقم')} options={[["4",'4','۴'],['6','6','۶'],['8','8','۸']]} value={String(props.length)} onChange={value=>onChange('length',Number(value))}/>
    <div className="action-switches">{([['disabled','Disabled','غیرفعال'],['required','Required','الزامی'],['success','Success','موفق'],['error','Error','خطا']] as const).map(([key,en,persian])=><Switch key={key} label={t(en,persian)} checked={settings[key] === true} onCheckedChange={value=>onChange(key,value)}/>)}</div>
  </>}/>;
}

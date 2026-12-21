import { Component, Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MaterialFluidProvider, Button, IconButton, AnimatedIcon, Search, Select, SidebarLayout, SidebarPanel, Tabs, Tree, Drawer, CodeBlock, Skeleton } from '../kit';
import { ComponentAppearanceProvider } from '../kit/appearance';
import raw from './catalogue.json';
import { catalogue } from './catalogue';
import generatedControls from './generated-controls.json';
import { ButtonPlayground, buttonPlaygroundExample } from './button-playground';
import { ActionPlayground, Frame, NavigationPageControls, actionPlaygroundRecipe } from './action-playgrounds';
import { isActionPlayground } from './action-playground-model';
import { ConfigurationControls } from './configuration';
import { reactRecipe } from './recipe';
import { FoundationPage, foundationPages, type FoundationPageId } from './foundations';
import { TemplatePage } from './template-page';
import './showcase.css';

const Preview = lazy(() => import('./Preview'));

class PreviewBoundary extends Component<{ children: ReactNode; fa: boolean; revision: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidUpdate(previous: Readonly<{ children: ReactNode; fa: boolean; revision: string }>) { if (this.state.failed && previous.revision !== this.props.revision) this.setState({ failed:false }); }
  render() { return this.state.failed ? <p role="alert">{this.props.fa ? 'این نمونه نمایش داده نشد.' : 'This example could not be displayed.'}</p> : this.props.children; }
}
type Entry = typeof raw.catalogue[number];
const entries: Entry[] = catalogue;
type DisplayPreferences = { locale: 'en' | 'fa'; theme: 'light' | 'dark'; layout: 'sidebar' | 'floating' | 'inset'; seed: string };
const preferenceKey = 'materialfluid.showcase.display';
function readPreferences(): DisplayPreferences {
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey) ?? '{}');
    return { locale: saved.locale === 'fa' ? 'fa' : 'en', theme: saved.theme === 'dark' ? 'dark' : 'light', layout: ['sidebar', 'floating', 'inset'].includes(saved.layout) ? saved.layout : 'inset', seed: /^#[0-9a-f]{6}$/i.test(saved.seed) ? saved.seed : '#eedd96' };
  } catch { return { locale: 'en', theme: 'light', layout: 'inset', seed: '#eedd96' }; }
}
function routeFromHash() {
  const path = location.hash.replace(/^#\/?/, '');
  if (path === 'colors') return 'foundation:color';
  if (path === 'motion') return 'foundation:motion';
  if (path.startsWith('foundations/')) return `foundation:${path.slice('foundations/'.length)}`;
  const id = path.replace(/^components\//, '');
  const moved: Record<string,string> = {'avatar-group':'avatar',chip:'chips','extended-fab':'fab','checkbox-group':'checkbox',radios:'radio-group',drawer:'side-sheet',progress:'linear-progress','card-expandable':'card'};
  return moved[id] ?? (id || 'button');
}
const friendlyName = (name: string) => name.replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').replace(/([a-z])([A-Z])/g, '$1 $2');

export default function App() {
  const [route, setRoute] = useState(routeFromHash);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const pendingNavigationFocus = useRef(false);
  const suppressDrawerFocusRestore = useRef(false);
  const [search, setSearch] = useState('');
  const [initialPreferences] = useState(readPreferences);
  const [locale, setLocale] = useState(initialPreferences.locale);
  const [theme, setTheme] = useState(initialPreferences.theme);
  const [layout, setLayout] = useState(initialPreferences.layout);
  const [seed, setSeed] = useState(initialPreferences.seed);
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, unknown>>({});
  const [configurationRevision, setConfigurationRevision] = useState(0);
  const fa = locale === 'fa';
  const t = (en: string, persian: string) => fa ? persian : en;
  const foundationName = route.startsWith('foundation:') ? route.slice('foundation:'.length) : '';
  const foundation = Object.prototype.hasOwnProperty.call(foundationPages, foundationName) ? foundationName as FoundationPageId : undefined;
  const isTemplate = route === 'template';
  const entry = entries.find(item => item.id === route) ?? entries[0];
  const pageTitle = isTemplate ? t('Component showcase','نمایش کامپوننت‌ها') : foundation ? foundationPages[foundation].title[fa ? 1 : 0] : fa ? entry.fa : friendlyName(entry.name);
  const pageDescription = isTemplate ? t('Explore components together in one place.','کامپوننت‌ها را در کنار هم ببینید.') : foundation ? foundationPages[foundation].description[fa ? 1 : 0] : entry.description[fa ? 1 : 0];
  const filtered = useMemo(() => entries.filter(item => `${item.name} ${friendlyName(item.name)} ${item.fa}`.toLowerCase().includes(search.toLowerCase())), [search]);
  const foundFoundations = (Object.keys(foundationPages) as FoundationPageId[]).filter(key => foundationPages[key].title.some(title => title.toLowerCase().includes(search.toLowerCase())));
  useEffect(() => {
    const update = () => { suppressDrawerFocusRestore.current = Boolean(document.activeElement instanceof HTMLElement && document.activeElement.closest("[role=dialog]")); pendingNavigationFocus.current = true; setRoute(routeFromHash()); setMobile(false); setOverrides({}); };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  useEffect(() => { if (!pendingNavigationFocus.current) return; pendingNavigationFocus.current = false; const frame = requestAnimationFrame(() => { headingRef.current?.focus({ preventScroll:true }); window.scrollTo({ top:0 }); }); return () => cancelAnimationFrame(frame); }, [route]);
  useEffect(() => { try { localStorage.setItem(preferenceKey, JSON.stringify({ locale, theme, layout, seed })); } catch { /* Storage is optional. */ } }, [locale, theme, layout, seed]);
  useEffect(() => { document.documentElement.lang = locale; document.documentElement.dir = fa ? 'rtl' : 'ltr'; document.title = `${pageTitle} · MaterialFluid`; }, [locale, fa, pageTitle]);
  const treeItems = [
    ...('component showcase نمایش کامپوننت‌ها'.includes(search.toLowerCase()) ? [{ value:'template', label:t('Component showcase','نمایش کامپوننت‌ها'), href:'#/template' }] : []),
    ...(foundFoundations.length ? [{ value:'foundations', label:t('Foundations','بنیان‌ها'), children:foundFoundations.map(key => ({ value:`foundation:${key}`, label:foundationPages[key].title[fa ? 1 : 0], href:`#/foundations/${key}` })) }] : []),
    ...raw.families.flatMap(group => {
      const link = (entry: Entry) => ({value:entry.id,label:fa ? entry.fa : friendlyName(entry.name),href:'#/components/'+entry.id});
      const children = filtered.filter(item => item.family === group.id).map(link);
      return children.length ? [{ value:group.id, label:group.label[fa ? 1 : 0], children }] : [];
    }),
  ];
  const nav = <><div className="nav-head"><strong>MaterialFluid</strong><IconButton variant="ghost" label={t('Collapse navigation','جمع کردن پیمایش')} onClick={() => setCollapsed(true)}><AnimatedIcon name={fa ? 'chevron-right' : 'chevron-left'}/></IconButton></div><Search behavior="filter" label={t('Search components and foundations','جستجوی کامپوننت‌ها و بنیان‌ها')} placeholder={t('Find a component','یافتن کامپوننت')} value={search} onValueChange={setSearch}/><div className="nav-scroll"><Tree size="sm" label={t('Library navigation','پیمایش کتابخانه')} iconMode="none" showExpandControls={false} value={foundation || isTemplate ? route : entry.id} defaultExpanded={['foundations', 'avatar', 'progress-section', ...raw.families.map(item => item.id)]} items={treeItems}/>{!treeItems.length && <p role="status">{t('No results found.','نتیجه‌ای یافت نشد.')}</p>}</div></>;
  const updateOverride = (name: string, value: unknown) => setOverrides(previous => { const next = { ...previous }; if (value === undefined) delete next[name]; else next[name] = value; if ((entry.id === 'accordion' && name === 'type') || (entry.id === 'card-group' && name === 'selectionMode')) { if (entry.id === 'accordion' && Array.isArray(next.items) && next.items.length) next.defaultValue = value === 'multiple' ? [next.items[0].value] : next.items[0].value; else if (value === 'multiple') next.defaultValue = [entry.id === 'accordion' ? 'details' : 'design']; else delete next.defaultValue; } if (['navigation-bar', 'navigation-drawer', 'navigation-rail', 'side-navigation', 'stepper', 'tabs'].includes(entry.id) && name === 'items') { if (Array.isArray(value) && value.length) next.defaultValue = value[0].value; else delete next.defaultValue; } if (entry.id === 'accordion' && name === 'items') { if (Array.isArray(value) && value.length) next.defaultValue = next.type === 'multiple' ? [value[0].value] : value[0].value; else delete next.defaultValue; } if (name === 'options' && ['radio-group', 'select', 'multi-select'].includes(entry.id)) { if (Array.isArray(value) && value.length) next.defaultValue = entry.id === 'multi-select' ? [value[0].value] : value[0].value; else delete next.defaultValue; } return next; });
  const sourceControls = (generatedControls[entry.id as keyof typeof generatedControls] ?? []).filter(property => !(entry.id === 'menu' && property.name === 'size') && !(entry.id === 'otp-input' && property.name === 'labelPosition'));
  const extracted = [...sourceControls, ...(entry.id === 'text-field' ? entry.props.filter(property => ['shape','floatingLabel'].includes(property.name)) : []), ...(entry.id === 'otp-input' ? entry.props.filter(property => property.name === 'fieldAppearance') : [])].filter(property => !(entry.id === 'dialog' && property.name === 'size') && !(entry.id === 'progress' && property.name === 'showStopIndicator'));
  const extractedNames = new Set(extracted.map(property => property.name));
  const iconFields: Record<string, string[]> = { 'icon-button':['icon','selectedIcon'], fab:['icon'], switch:['icon','unselectedIcon'], 'animated-icon':['name'] };
  const iconSettings = (iconFields[entry.id] ?? []).map(name => ({ name, type:'icon', description:['Choose a Material Symbol.','یک نماد متریال انتخاب کنید.'] }));
  const iconNames = new Set(iconSettings.map(property => property.name));
  const settings = [...entry.props.filter(property => extractedNames.has(property.name) && !iconNames.has(property.name)).map(property => extracted.find(control => control.name === property.name)!), ...extracted.filter(property => !entry.props.some(documented => documented.name === property.name) && !iconNames.has(property.name)), ...iconSettings, ...entry.props.filter(property => !extractedNames.has(property.name) && entry.id === 'animated-icon' && property.name === 'size')];
  const sharedAppearanceProperties = [
    ...(['date-picker','time-picker','search','select','combobox','multi-select','otp-input','text-field'].includes(entry.id) ? [{name:'fieldAppearance',type:"'neutral' | 'surface' | 'outlined'",description:['Field surface appearance. Neutral uses the baseline surface; surface uses the darker surface.','ظاهر سطح فیلد؛ پر از سطح پایه و تونال از سطح تیره‌تر استفاده می‌کند.']}] : []),
    ...(['date-picker','time-picker','search','select','combobox','multi-select','text-field','split-button','color-picker','fab-menu'].includes(entry.id) ? [{name:'menuAppearance',type:"'neutral' | 'surface'",description:['Popup surface appearance where a menu is used; neutral matches the showcase surface.','ظاهر سطح پنجره؛ حالت پر با سطح نمونه یکسان است.']}] : []),
  ];
  const documentationProperties = [...entry.props, ...extracted.filter(property => !entry.props.some(documented => documented.name === property.name)), ...sharedAppearanceProperties.filter(property => !entry.props.some(documented => documented.name === property.name) && !extracted.some(documented => documented.name === property.name))];
  const actionId = isActionPlayground(entry.id) ? entry.id : undefined;
  const buttonExample = entry.id === 'button' ? buttonPlaygroundExample(overrides, fa) : undefined;
  const exampleCode = buttonExample
    ? reactRecipe({ ...entry, name: buttonExample.name, code: `<${buttonExample.name} />` }, { ...buttonExample.props }, fa)
    : actionId ? actionPlaygroundRecipe(actionId, overrides, fa, { seed, dark: theme === 'dark' }) : reactRecipe(entry, overrides, fa);
  const documentation = <section className="docs"><h2>{t('React example','نمونه React')}</h2><CodeBlock code={exampleCode} language="tsx"/><h2>{t('Properties','ویژگی‌ها')}</h2>{documentationProperties.map((property, index) => <div className="prop" key={property.name + index}><code>{property.name}</code><span>{property.type}</span>{property.description[fa ? 1 : 0] && <p>{property.description[fa ? 1 : 0]}</p>}</div>)}<p>{entry.notes[fa ? 1 : 0]}</p></section>;
  const navigationPlayground = ['breadcrumb', 'sidebar', 'side-navigation', 'pagination', 'stepper', 'tree', 'table-of-contents'].includes(entry.id);
  const composedPlayground = ['accordion', 'avatar', 'carousel', 'code-block', 'dialog', 'list', 'table', 'card-group', 'alert', 'toast', 'notification-center'].includes(entry.id);
  const resetConfiguration = () => { setOverrides({}); setConfigurationRevision(revision => revision + 1); };
  const renderConfiguredPreview = () => (<PreviewBoundary fa={fa} revision={JSON.stringify(overrides)} key={`${entry.id}:${configurationRevision}:${JSON.stringify(Object.entries(overrides).filter(([name]) => name.startsWith("default")))}`}><Suspense fallback={<div className="feedback-demo-card" role="status" aria-label={t('Loading preview','بارگیری پیش‌نمایش')}><Skeleton width="100%" height={96}/><Skeleton width="52%" height={18}/></div>}><Preview id={entry.id} overrides={overrides} fa={fa} onOverrideChange={updateOverride}/></Suspense></PreviewBoundary>);
  const configurationControls = (<ConfigurationControls key={`${entry.id}:${configurationRevision}`} presetVariants={entry.id === "bottom-sheet" ? ["standard", "modal"] : undefined} carouselSlides={entry.id === "carousel"} tableRows={entry.id === "table"} tabItems={entry.id === "tabs"} navigationItems={["navigation-bar", "navigation-drawer", "navigation-rail", "side-navigation", "stepper"].includes(entry.id)} accordionItems={entry.id === "accordion"} choiceOptions={["radio-group", "select", "combobox", "multi-select"].includes(entry.id)} properties={settings} overrides={overrides} onChange={updateOverride} onPreset={value => { setOverrides(value === undefined ? {} : { variant:value }); setConfigurationRevision(revision => revision + 1); }} fa={fa}/>);
  const configuration = entry.id === 'skeleton'
    ? <section className="stage skeleton-showcase-stage" aria-label={t('Live preview','پیش‌نمایش زنده')}>{renderConfiguredPreview()}</section>
    : entry.id === 'button'
    ? <ButtonPlayground fa={fa} settings={overrides} onChange={updateOverride} onReset={() => setOverrides({})}/>
    : actionId ? <ActionPlayground key={actionId} id={actionId} fa={fa} settings={overrides} onChange={updateOverride} onReset={() => setOverrides({})}/>
    : composedPlayground ? <Frame key={entry.id} fa={fa} renderPreview={renderConfiguredPreview} controls={configurationControls} onReset={resetConfiguration} fullWidth={entry.id === 'table' || entry.id === 'carousel'}/>
    : navigationPlayground ? <Frame key={entry.id} fa={fa} renderPreview={renderConfiguredPreview} controls={<NavigationPageControls id={entry.id} fa={fa} settings={overrides} onChange={updateOverride}/>} onReset={resetConfiguration} fullWidth={entry.id === 'sidebar'}/>
    : <><h2 className="mf-sr">{t('Example','نمونه')}</h2><section className={`stage${['accordion', 'carousel', 'table'].includes(entry.id) ? ' stage-plain' : ''}`}>{renderConfiguredPreview()}</section><section className="options"><ComponentAppearanceProvider size="sm"><div className="options-heading"><h2>{t('Configuration','پیکربندی')}</h2><Button variant="ghost" onClick={resetConfiguration}>{t('Reset','بازنشانی')}</Button></div>{configurationControls}</ComponentAppearanceProvider></section></>;
  return <MaterialFluidProvider locale={locale} theme={theme} colorPreset="neutral" accentSeed={seed} className="showcase"><SidebarLayout variant={layout} collapsed={collapsed} onCollapsedChange={setCollapsed} keyboardShortcut className="shell" sidebar={<SidebarPanel className="sidebar" aria-label={t('Library navigation','پیمایش کتابخانه')}>{collapsed ? <IconButton variant="ghost" label={t('Expand navigation','گسترش پیمایش')} onClick={() => setCollapsed(false)}><AnimatedIcon name="menu"/></IconButton> : nav}</SidebarPanel>}><header className="toolbar"><div><IconButton className="mobile-menu" variant="ghost" label={t('Open navigation','باز کردن پیمایش')} onClick={() => setMobile(true)}><AnimatedIcon name="menu"/></IconButton><span className="toolbar-label">{isTemplate ? t('Showcase','نمایش') : foundation ? t('Foundations','بنیان‌ها') : t('Components','کامپوننت‌ها')}</span></div><div className="toolbar-actions"><Select label={t('Layout','چیدمان')} labelPosition="none" value={layout} onValueChange={value => setLayout(value as typeof layout)} options={[{ value:'sidebar', label:t('Sidebar','کناری') }, { value:'floating', label:t('Floating','شناور') }, { value:'inset', label:t('Inset','توکار') }]}/><IconButton variant="ghost" label={t('Change appearance','تغییر ظاهر')} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}><AnimatedIcon name={theme === 'light' ? 'moon' : 'sun'}/></IconButton><Button variant="ghost" onClick={() => setLocale(fa ? 'en' : 'fa')}>{fa ? 'EN' : 'فا'}</Button></div></header><main className="content"><div className="page-heading"><h1 ref={headingRef} tabIndex={-1}>{pageTitle}</h1><p className="intro">{pageDescription}</p></div>{isTemplate ? <TemplatePage fa={fa}/> : foundation ? <FoundationPage key={foundation} kind={foundation} fa={fa} seed={seed} theme={theme} onSeedChange={setSeed}/> : <Tabs variant="pills" className={entry.id === 'button' || actionId || navigationPlayground || composedPlayground ? 'button-showcase-tabs' : undefined} label={t('Component view','نمای کامپوننت')} defaultValue="configuration" items={[{value:'configuration',label:t('Preview','پیش‌نمایش'),content:configuration},{value:'documentation',label:t('Documentation / API','مستندات / API'),content:documentation}]}/>}</main></SidebarLayout><Drawer side="start" title={t('Library navigation','پیمایش کتابخانه')} open={mobile} onOpenChange={setMobile} onCloseAutoFocus={event => { if (suppressDrawerFocusRestore.current) { event.preventDefault(); suppressDrawerFocusRestore.current = false; } }}><div className="mobile-navigation">{nav}</div></Drawer></MaterialFluidProvider>;
}

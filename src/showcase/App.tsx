import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MaterialFluidProvider, Button, IconButton, AnimatedIcon, SearchField, Select, SidebarLayout, SidebarPanel, Tabs, Tree, Drawer, CodeBlock } from '../kit';
import raw from './catalogue.json';
import generatedControls from './generated-controls.json';
import Preview from './Preview';
import { ConfigurationControls } from './configuration';
import { reactRecipe } from './recipe';
import { FoundationPage, foundationPages, type FoundationPageId } from './foundations';
import './showcase.css';

class PreviewBoundary extends Component<{ children: ReactNode; fa: boolean; revision: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidUpdate(previous: Readonly<{ children: ReactNode; fa: boolean; revision: string }>) { if (this.state.failed && previous.revision !== this.props.revision) this.setState({ failed:false }); }
  render() { return this.state.failed ? <p role="alert">{this.props.fa ? 'این نمونه نمایش داده نشد.' : 'This example could not be displayed.'}</p> : this.props.children; }
}
type Entry = typeof raw.catalogue[number];
const entries: Entry[] = raw.catalogue;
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
  return path.replace(/^components\//, '') || 'button';
}
const friendlyName = (name: string) => name.replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').replace(/([a-z])([A-Z])/g, '$1 $2');

export default function App() {
  const [route, setRoute] = useState(routeFromHash);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const pendingNavigationFocus = useRef(false);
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
  const entry = entries.find(item => item.id === route) ?? entries[0];
  const pageTitle = foundation ? foundationPages[foundation].title[fa ? 1 : 0] : fa ? entry.fa : friendlyName(entry.name);
  const pageDescription = foundation ? foundationPages[foundation].description[fa ? 1 : 0] : entry.description[fa ? 1 : 0];
  const filtered = useMemo(() => entries.filter(item => `${item.name} ${friendlyName(item.name)} ${item.fa}`.toLowerCase().includes(search.toLowerCase())), [search]);
  const foundFoundations = (Object.keys(foundationPages) as FoundationPageId[]).filter(key => foundationPages[key].title.some(title => title.toLowerCase().includes(search.toLowerCase())));
  useEffect(() => {
    const update = () => { pendingNavigationFocus.current = true; setRoute(routeFromHash()); setMobile(false); setOverrides({}); };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  useEffect(() => { if (!pendingNavigationFocus.current) return; pendingNavigationFocus.current = false; const frame = requestAnimationFrame(() => { headingRef.current?.focus({ preventScroll:true }); window.scrollTo({ top:0 }); }); return () => cancelAnimationFrame(frame); }, [route]);
  useEffect(() => { try { localStorage.setItem(preferenceKey, JSON.stringify({ locale, theme, layout, seed })); } catch { /* Storage is optional. */ } }, [locale, theme, layout, seed]);
  useEffect(() => { document.documentElement.lang = locale; document.documentElement.dir = fa ? 'rtl' : 'ltr'; document.title = `${pageTitle} · MaterialFluid`; }, [locale, fa, pageTitle]);
  const treeItems = [
    ...(foundFoundations.length ? [{ value:'foundations', label:t('Foundations','بنیان‌ها'), children:foundFoundations.map(key => ({ value:`foundation:${key}`, label:foundationPages[key].title[fa ? 1 : 0], href:`#/foundations/${key}` })) }] : []),
    ...raw.families.flatMap(group => {
      const children = filtered.filter(item => item.family === group.id);
      return children.length ? [{ value:group.id, label:group.label[fa ? 1 : 0], children:children.map(item => ({ value:item.id, label:fa ? item.fa : friendlyName(item.name), href:`#/components/${item.id}` })) }] : [];
    }),
  ];
  const nav = <><div className="nav-head"><strong>MaterialFluid</strong><IconButton variant="ghost" label={t('Collapse navigation','جمع کردن پیمایش')} onClick={() => setCollapsed(true)}><AnimatedIcon name={fa ? 'chevron-right' : 'chevron-left'}/></IconButton></div><SearchField label={t('Search components and foundations','جستجوی کامپوننت‌ها و بنیان‌ها')} placeholder={t('Find a component','یافتن کامپوننت')} value={search} onChange={event => setSearch(event.target.value)}/><div className="nav-scroll"><Tree label={t('Library navigation','پیمایش کتابخانه')} iconMode="none" showExpandControls={false} value={foundation ? route : entry.id} defaultExpanded={['foundations', ...raw.families.map(item => item.id)]} items={treeItems}/>{!treeItems.length && <p role="status">{t('No results found.','نتیجه‌ای یافت نشد.')}</p>}</div></>;
  const updateOverride = (name: string, value: unknown) => setOverrides(previous => { const next = { ...previous }; if (value === undefined) delete next[name]; else next[name] = value; if ((entry.id === 'accordion' && name === 'type') || (entry.id === 'card-group' && name === 'selectionMode')) { if (entry.id === 'accordion' && Array.isArray(next.items) && next.items.length) next.defaultValue = value === 'multiple' ? [next.items[0].value] : next.items[0].value; else if (value === 'multiple') next.defaultValue = [entry.id === 'accordion' ? 'details' : 'design']; else delete next.defaultValue; } if (['navigation-bar', 'navigation-drawer', 'navigation-rail', 'side-navigation', 'stepper', 'tabs'].includes(entry.id) && name === 'items') { if (Array.isArray(value) && value.length) next.defaultValue = value[0].value; else delete next.defaultValue; } if (entry.id === 'accordion' && name === 'items') { if (Array.isArray(value) && value.length) next.defaultValue = next.type === 'multiple' ? [value[0].value] : value[0].value; else delete next.defaultValue; } if (name === 'options' && ['radio-group', 'select', 'multi-select'].includes(entry.id)) { if (Array.isArray(value) && value.length) next.defaultValue = entry.id === 'multi-select' ? [value[0].value] : value[0].value; else delete next.defaultValue; } return next; });
  const extracted = generatedControls[entry.id as keyof typeof generatedControls] ?? [];
  const extractedNames = new Set(extracted.map(property => property.name));
  const iconFields: Record<string, string[]> = { button:['icon','selectedIcon'], 'icon-button':['icon','selectedIcon'], fab:['icon'], 'extended-fab':['icon'], switch:['icon','unselectedIcon'], 'animated-icon':['name'] };
  const iconSettings = (iconFields[entry.id] ?? []).map(name => ({ name, type:'icon', description:['Choose a Material Symbol.','یک نماد متریال انتخاب کنید.'] }));
  const iconNames = new Set(iconSettings.map(property => property.name));
  const settings = [...entry.props.filter(property => extractedNames.has(property.name) && !iconNames.has(property.name)).map(property => extracted.find(control => control.name === property.name)!), ...extracted.filter(property => !entry.props.some(documented => documented.name === property.name) && !iconNames.has(property.name)), ...iconSettings, ...entry.props.filter(property => !extractedNames.has(property.name) && entry.id === 'animated-icon' && property.name === 'size')];
  const documentationProperties = [...entry.props, ...extracted.filter(property => !entry.props.some(documented => documented.name === property.name))];
  const configuration = <><h2 className="mf-sr">{t('Example','نمونه')}</h2><section className={`stage${['accordion', 'carousel', 'table'].includes(entry.id) ? ' stage-plain' : ''}`}><PreviewBoundary fa={fa} revision={JSON.stringify(overrides)} key={`${entry.id}:${JSON.stringify(Object.entries(overrides).filter(([name]) => name.startsWith("default")))}`}><Preview id={entry.id} overrides={overrides} fa={fa}/></PreviewBoundary></section><section className="options"><div className="options-heading"><h2>{t('Configuration','پیکربندی')}</h2><Button variant="ghost" onClick={() => { setOverrides({}); setConfigurationRevision(revision => revision + 1); }}>{t('Reset','بازنشانی')}</Button></div><ConfigurationControls key={`${entry.id}:${configurationRevision}`} presetVariants={entry.id === "bottom-sheet" ? ["standard", "modal"] : undefined} carouselSlides={entry.id === "carousel"} tableRows={entry.id === "table"} tabItems={entry.id === "tabs"} navigationItems={["navigation-bar", "navigation-drawer", "navigation-rail", "side-navigation", "stepper"].includes(entry.id)} accordionItems={entry.id === "accordion"} choiceOptions={["radio-group", "select", "combobox", "multi-select"].includes(entry.id)} properties={settings} overrides={overrides} onChange={updateOverride} onPreset={value => { setOverrides(value === undefined ? {} : { variant:value }); setConfigurationRevision(revision => revision + 1); }} fa={fa}/></section></>;
  const documentation = <section className="docs"><h2>{t('React example','نمونه React')}</h2><CodeBlock code={reactRecipe(entry, overrides, fa)} language="tsx"/><h2>{t('Properties','ویژگی‌ها')}</h2>{documentationProperties.map((property, index) => <div className="prop" key={property.name + index}><code>{property.name}</code><span>{property.type}</span>{property.description[fa ? 1 : 0] && <p>{property.description[fa ? 1 : 0]}</p>}</div>)}<p>{entry.notes[fa ? 1 : 0]}</p></section>;
  return <MaterialFluidProvider locale={locale} theme={theme} colorPreset="neutral" accentSeed={seed} className="showcase"><SidebarLayout variant={layout} collapsed={collapsed} onCollapsedChange={setCollapsed} keyboardShortcut className="shell" sidebar={<SidebarPanel className="sidebar" aria-label={t('Library navigation','پیمایش کتابخانه')}>{collapsed ? <IconButton variant="ghost" label={t('Expand navigation','گسترش پیمایش')} onClick={() => setCollapsed(false)}><AnimatedIcon name="menu"/></IconButton> : nav}</SidebarPanel>}><header className="toolbar"><div><IconButton className="mobile-menu" variant="ghost" label={t('Open navigation','باز کردن پیمایش')} onClick={() => setMobile(true)}><AnimatedIcon name="menu"/></IconButton><span className="toolbar-label">{foundation ? t('Foundations','بنیان‌ها') : t('Components','کامپوننت‌ها')}</span></div><div className="toolbar-actions"><Select label={t('Layout','چیدمان')} labelPosition="none" value={layout} onValueChange={value => setLayout(value as typeof layout)} options={[{ value:'sidebar', label:t('Sidebar','کناری') }, { value:'floating', label:t('Floating','شناور') }, { value:'inset', label:t('Inset','توکار') }]}/><IconButton variant="ghost" label={t('Change appearance','تغییر ظاهر')} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}><AnimatedIcon name={theme === 'light' ? 'moon' : 'sun'}/></IconButton><Button variant="ghost" onClick={() => setLocale(fa ? 'en' : 'fa')}>{fa ? 'EN' : 'فا'}</Button></div></header><main className="content"><h1 ref={headingRef} tabIndex={-1}>{pageTitle}</h1><p className="intro">{pageDescription}</p>{foundation ? <FoundationPage key={foundation} kind={foundation} fa={fa} seed={seed} theme={theme} onSeedChange={setSeed}/> : <Tabs variant="primary" label={t('Component view','نمای کامپوننت')} defaultValue="configuration" items={[{ value:'configuration', label:t('Configuration','پیکربندی'), content:configuration }, { value:'documentation', label:t('Documentation','مستندات'), content:documentation }]}/>}</main></SidebarLayout><Drawer side="start" title={t('Library navigation','پیمایش کتابخانه')} open={mobile} onOpenChange={setMobile}><div className="mobile-navigation">{nav}</div></Drawer></MaterialFluidProvider>;
}

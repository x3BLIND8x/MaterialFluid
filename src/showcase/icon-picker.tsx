import { useEffect, useMemo, useState } from 'react';
import { AnimatedIcon, Button, Dialog, IconButton, Pagination, Search, registerMaterialIcons, type IconName } from '../kit';

let iconPack: Promise<typeof import('../kit/material-icons')> | undefined;
export function loadIcons() {
  return iconPack ??= import('../kit/material-icons').then(module => { registerMaterialIcons(module.materialIcons); return module; }).catch(error => { iconPack = undefined; throw error; });
}

export function IconPicker({ label, value, onChange, fa, showLabel = true }: { label:string; value:string | undefined; onChange:(value:string | undefined) => void; fa:boolean; showLabel?:boolean }) {
  const [open, setOpen] = useState(false);
  const [names, setNames] = useState<string[]>([]);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const t = (en:string, persian:string) => fa ? persian : en;
  useEffect(() => {
    if (!open || names.length) return;
    let live = true;
    setError(false);
    void loadIcons().then(module => { if (live) setNames(Object.keys(module.materialIcons)); }).catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [open, names.length]);
  const matching = useMemo(() => names.filter(name => name.replaceAll('_',' ').includes(query.trim().toLowerCase().replaceAll('_',' '))), [names,query]);
  const pageSize = 48;
  const pages = Math.max(1, Math.ceil(matching.length / pageSize));
  const currentPage = Math.min(page, pages);
  const retry = () => { setError(false); void loadIcons().then(module => setNames(Object.keys(module.materialIcons))).catch(() => setError(true)); };
  return <div className="icon-setting">{showLabel && <span className="icon-setting-label">{label}</span>}<Dialog title={t('Choose an icon','انتخاب آیکون')} open={open} onOpenChange={setOpen} trigger={<Button variant="outlined" aria-label={`${label}: ${value || t("Component default","پیش‌فرض کامپوننت")}`} leading={value ? <AnimatedIcon name={value as IconName}/> : undefined}>{value || t('Component default','استفاده از پیش‌فرض')}</Button>}>
    <div className="icon-picker"><Search expandOnFocus={false} label={t('Search icons','جستجوی آیکون‌ها')} value={query} onValueChange={value => { setQuery(value); setPage(1); }}/><div className="icon-picker-summary"><span>{matching.length.toLocaleString(fa ? 'fa' : 'en')} {t('icons','آیکون')}</span><Button variant="ghost" onClick={() => { onChange(undefined); setOpen(false); }}>{t('Use default','استفاده از پیش‌فرض')}</Button></div>
      {error ? <Button onClick={retry}>{t('Try loading icons again','بارگیری دوباره آیکون‌ها')}</Button> : !names.length ? <p role="status">{t('Loading icons…','در حال بارگیری آیکون‌ها…')}</p> : <><div className="icon-picker-grid">{matching.slice((currentPage-1)*pageSize,currentPage*pageSize).map(name => <IconButton key={name} label={name} title={name} variant={value===name?'tonal':'ghost'} aria-pressed={value===name} onClick={() => { onChange(name); setOpen(false); }}><AnimatedIcon name={name as IconName}/></IconButton>)}</div>{!matching.length && <p role="status">{t('No matching icons.','آیکونی پیدا نشد.')}</p>}{pages > 1 && <Pagination label={t('Icon pages','صفحه‌های آیکون')} page={currentPage} totalPages={pages} onPageChange={setPage}/>}</>}
    </div>
  </Dialog></div>;
}

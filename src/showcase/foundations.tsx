import { useRef, useState } from 'react';
import { Button, Dialog, Select, Switch, TextField } from '../kit';
import { auditFoundationColors, createFoundationTheme, foundationMotionCurve, foundationTypeScale, shapeLabels, shapeNames, shapePaths, type MotionPurpose, type MaterialShapeName, type TypeRole, typeRoles } from '../kit/foundations';

const persianShapeLabels: Record<MaterialShapeName, string> = {
  circle:'دایره', square:'مربع', slanted:'مایل', arch:'قوس', 'semi-circle':'نیم‌دایره', oval:'بیضی', pill:'کپسول', triangle:'مثلث', arrow:'پیکان', fan:'بادبزن', diamond:'لوزی', 'clam-shell':'صدف', pentagon:'پنج‌ضلعی', gem:'گوهر', 'very-sunny':'خورشید پرپرتو', sunny:'خورشید', 'cookie-4':'کوکی چهارپر', 'cookie-6':'کوکی شش‌پر', 'cookie-7':'کوکی هفت‌پر', 'cookie-9':'کوکی نه‌پر', 'cookie-12':'کوکی دوازده‌پر', 'clover-4':'شبدر چهاربرگ', 'clover-8':'شبدر هشت‌برگ', burst:'پرتو', 'soft-burst':'پرتوی نرم', boom:'انفجار', 'soft-boom':'انفجار نرم', flower:'گل', puffy:'ابری', 'puffy-diamond':'لوزی ابری', ghostish:'شبح', 'pixel-circle':'دایره پیکسلی', 'pixel-triangle':'مثلث پیکسلی', bun:'نان', heart:'قلب',
};
export type FoundationPageId = 'color' | 'typography' | 'shape' | 'motion' | 'accessibility';
export const foundationPages: Record<FoundationPageId, { title: [string, string]; description: [string, string] }> = {
  color: { title: ['Color', 'رنگ'], description: ['Explore the semantic colors used throughout MaterialFluid.', 'رنگ‌های معنایی مورد استفاده در متریال‌فلوید را بررسی کنید.'] },
  typography: { title: ['Typography', 'تایپوگرافی'], description: ['Explore the type scale with your own text.', 'مقیاس نوشتار را با متن خود بررسی کنید.'] },
  shape: { title: ['Shape', 'شکل'], description: ['Explore the expressive shape library.', 'کتابخانه شکل‌های بیانی را بررسی کنید.'] },
  motion: { title: ['Motion', 'حرکت'], description: ['Explore the curves used for transitions.', 'منحنی‌های استفاده‌شده در گذارها را بررسی کنید.'] },
  accessibility: { title: ['Accessibility', 'دسترس‌پذیری'], description: ['Try the interaction patterns that make an interface usable.', 'الگوهای تعاملی برای استفاده‌پذیری رابط را امتحان کنید.'] },
};

export function FoundationPage({ kind, fa, seed, theme, onSeedChange }: { kind: FoundationPageId; fa: boolean; seed: string; theme: 'light' | 'dark'; onSeedChange: (seed: string) => void }) {
  const t = (en: string, persian: string) => fa ? persian : en;
  const shapeLabel = (name: MaterialShapeName) => fa ? persianShapeLabels[name] : shapeLabels[name];
  const [seedDraft, setSeedDraft] = useState(seed);
  const [invalidSeed, setInvalidSeed] = useState(false);
  const [role, setRole] = useState<TypeRole>('body-large');
  const [emphasized, setEmphasized] = useState(false);
  const [sample, setSample] = useState('');
  const [shape, setShape] = useState<MaterialShapeName>('circle');
  const [motion, setMotion] = useState<MotionPurpose>('press');
  const motionSample = useRef<HTMLDivElement>(null);

  if (kind === 'color') {
    const palette = createFoundationTheme({ seed, dark: theme === 'dark', colorPreset: 'neutral' });
    const pairs = auditFoundationColors(palette);
    const colors = ['primary', 'primary-fill', 'primary-container', 'on-primary-container', 'surface', 'surface-container-low', 'on-surface', 'on-surface-variant', 'error', 'on-error'];
    const applySeed = () => { const valid = /^#[0-9a-f]{6}$/i.test(seedDraft); setInvalidSeed(!valid); if (valid) onSeedChange(seedDraft); };
    return <div className="foundation-page">
      <section className="foundation-section"><h2>{t('Accent color', 'رنگ تأکیدی')}</h2><p>{t('Enter a six-digit hex color to update the showcase palette.', 'برای تغییر پالت نمایشگاه یک رنگ شش‌رقمی وارد کنید.')}</p><div className="foundation-input-row"><TextField label={t('Accent color', 'رنگ تأکیدی')} value={seedDraft} onChange={event => { setSeedDraft(event.target.value); setInvalidSeed(false); }} error={invalidSeed ? t('Use a color such as #eedd96.', 'از رنگی مانند #eedd96 استفاده کنید.') : undefined} dir="ltr"/><Button onClick={applySeed}>{t('Apply', 'اعمال')}</Button></div></section>
      <section className="foundation-section"><h2>{t('Semantic colors', 'رنگ‌های معنایی')}</h2><div className="color-swatches">{colors.map(name => <div className="color-swatch" key={name}><span className="color-sample" style={{ backgroundColor: palette[`--mf-${name}`] }} aria-hidden="true"/><code dir="ltr">{name}</code><span dir="ltr">{palette[`--mf-${name}`]}</span></div>)}</div></section>
      <section className="foundation-section"><h2>{t('Contrast pairs', 'جفت‌های کنتراست')}</h2><div className="contrast-list">{pairs.map(pair => <div key={pair.name}><span>{pair.name}</span><strong dir="ltr">{pair.ratio.toFixed(2)}:1</strong><span>{pair.passes ? t('Meets target', 'مطابق هدف') : t('Below target', 'کمتر از هدف')}</span></div>)}</div><p>{t('These ratios cover the listed pairs only.', 'این نسبت‌ها فقط جفت‌های فهرست‌شده را پوشش می‌دهند.')}</p></section>
    </div>;
  }
  if (kind === 'typography') {
    const style = foundationTypeScale[(emphasized ? `${role}-emphasized` : role) as keyof typeof foundationTypeScale];
    return <div className="foundation-page"><section className="foundation-section"><div className="foundation-controls"><Select label={t('Type role', 'نقش نوشتار')} value={role} onValueChange={value => setRole(value as TypeRole)} options={typeRoles.map(value => ({ value, label:value }))}/><Switch label={t('Emphasized', 'تأکیدشده')} checked={emphasized} onCheckedChange={setEmphasized}/><TextField label={t('Sample text', 'متن نمونه')} value={sample} onChange={event => setSample(event.target.value)} placeholder={t('Write your own sample', 'متن نمونه خود را بنویسید')}/></div><div className="type-specimen"><p style={{ fontSize:`${style.size / 16}rem`, lineHeight:`${style.lineHeight / 16}rem`, fontWeight:style.weight, letterSpacing:`${style.tracking}px` }}>{sample || t('Thoughtful details make a difference.', 'جزئیات سنجیده تفاوت ایجاد می‌کنند.')}</p><code dir="ltr">{role} · {style.size}/{style.lineHeight} · {style.weight}</code></div></section><section className="foundation-section"><h2>{t('Code and mathematics', 'کد و ریاضیات')}</h2><pre><code>const greeting = "سلام";</code></pre><div dangerouslySetInnerHTML={{ __html: "<math><mrow><mi>x</mi><mo>=</mo><mfrac><mn>1</mn><mn>2</mn></mfrac></mrow></math>" }} /></section></div>;
  }
  if (kind === 'shape') return <div className="foundation-page"><section className="foundation-section"><div className="shape-feature"><svg viewBox="0 0 100 100" role="img" aria-label={shapeLabel(shape)}><path d={shapePaths[shape]}/></svg><div><h2>{shapeLabel(shape)}</h2><p>{t('Select a shape to inspect its outline.', 'برای بررسی طرح، یک شکل انتخاب کنید.')}</p></div></div><div className="shape-options">{shapeNames.map(name => <Button key={name} variant={shape === name ? 'tonal' : 'ghost'} aria-pressed={shape === name} onClick={() => setShape(name)}>{shapeLabel(name)}</Button>)}</div></section></div>;
  if (kind === 'motion') {
    const curve = foundationMotionCurve(motion);
    const graph = curve.points.map(([x, y]) => `${(x * 300).toFixed(2)},${(100 - y * 75).toFixed(2)}`).join(' ');
    const replay = () => { const node = motionSample.current; if (!node) return; if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; node.getAnimations().forEach(animation => animation.cancel()); node.animate([{ transform:'translateX(0)' }, { transform:fa ? 'translateX(-180px)' : 'translateX(180px)' }], { duration:curve.duration, easing:curve.easing, fill:'forwards' }); };
    return <div className="foundation-page"><section className="foundation-section"><div className="foundation-controls"><Select label={t('Motion purpose', 'کاربرد حرکت')} value={motion} onValueChange={value => setMotion(value as MotionPurpose)} options={(['press','resize','dialog','popup'] as const).map(value => ({ value, label:value }))}/><Button onClick={replay}>{t('Replay', 'پخش دوباره')}</Button></div><svg className="motion-graph" viewBox="0 0 300 120" role="img" aria-label={t('Motion curve','منحنی حرکت')}><polyline points={graph}/></svg><p><code dir="ltr">{Math.round(curve.duration)} ms</code></p><div className="motion-track"><div ref={motionSample} className="motion-sample"/></div></section></div>;
  }
  return <div className="foundation-page"><section className="foundation-section"><h2>{t('Keyboard and focus', 'صفحه‌کلید و تمرکز')}</h2><p>{t('Open the dialog and use Tab, Shift+Tab, and Escape to explore focus behavior.', 'پنجره را باز کنید و رفتار تمرکز را با Tab، Shift+Tab و Escape بررسی کنید.')}</p><Dialog title={t('Edit project', 'ویرایش پروژه')} trigger={<Button>{t('Open dialog', 'باز کردن پنجره')}</Button>}><TextField label={t('Project name', 'نام پروژه')} defaultValue={t('Studio', 'استودیو')}/><Button>{t('Confirm', 'تأیید')}</Button></Dialog></section><section className="foundation-section"><h2>{t('Design checks', 'بررسی‌های طراحی')}</h2><ul><li>{t('Keep keyboard focus visible.', 'تمرکز صفحه‌کلید را قابل مشاهده نگه دارید.')}</li><li>{t('Allow text to grow and content to reflow.', 'اجازه دهید متن بزرگ و محتوا بازچینی شود.')}</li><li>{t('Provide names and state information beyond color.', 'نام و وضعیت را علاوه بر رنگ ارائه کنید.')}</li><li>{t('Respect reduced motion and provide usable touch targets.', 'حرکت کاهش‌یافته و اندازه مناسب اهداف لمسی را رعایت کنید.')}</li></ul></section></div>;
}

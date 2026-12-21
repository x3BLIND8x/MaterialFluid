import { Suspense, lazy } from 'react';
import { Skeleton } from '../kit';
import './template-page.css';

const Preview = lazy(() => import('./Preview'));

const groups = [
  { en: 'Actions', fa: 'اقدام‌ها', description: ['Trigger an action or make a choice.', 'اقدامی انجام دهید یا گزینه‌ای انتخاب کنید.'], items: [['button', 'Button', 'دکمه'], ['icon-button', 'Icon button', 'دکمه نماد'], ['button-group', 'Button group', 'گروه دکمه'], ['toggle-group', 'Toggle group', 'گروه انتخاب'], ['chips', 'Chips', 'چیپ‌ها']] },
  { en: 'Inputs', fa: 'ورودی‌ها', description: ['Collect information and adjust preferences.', 'اطلاعات و تنظیمات را دریافت کنید.'], items: [['text-field', 'Text field', 'فیلد متن'], ['search', 'Search', 'جستجو'], ['select', 'Select', 'انتخاب'], ['checkbox', 'Checkbox', 'چک‌باکس'], ['radio-group', 'Radio group', 'گروه رادیویی'], ['switch', 'Switch', 'سوئیچ'], ['slider', 'Slider', 'لغزنده'], ['date-picker', 'Date picker', 'انتخاب تاریخ']] },
  { en: 'Navigation', fa: 'پیمایش', description: ['Move between sections and orient people.', 'بین بخش‌ها حرکت کنید و مسیر را نشان دهید.'], items: [['tabs', 'Tabs', 'زبانه‌ها'], ['pagination', 'Pagination', 'صفحه‌بندی'], ['stepper', 'Stepper', 'مراحل']] },
  { en: 'Content and feedback', fa: 'محتوا و بازخورد', description: ['Present information, status, and progress.', 'اطلاعات، وضعیت و پیشرفت را نمایش دهید.'], items: [['card', 'Card', 'کارت'], ['avatar', 'Avatar', 'آواتار'], ['badge', 'Badge', 'نشان'], ['alert', 'Alert', 'هشدار'], ['linear-progress', 'Linear progress', 'پیشرفت خطی'], ['accordion', 'Accordion', 'آکاردئون']] },
];

export function TemplatePage({ fa }: { fa: boolean }) {
  const t = (en: string, persian: string) => fa ? persian : en;
  return <div className="component-gallery">
    <div className="component-gallery-intro"><p>{t('Explore MaterialFluid components side by side. Interact with each example, then open its page for configuration and API details.', 'کامپوننت‌های MaterialFluid را کنار هم ببینید. با هر نمونه کار کنید و برای پیکربندی و جزئیات API صفحه آن را باز کنید.')}</p></div>
    {groups.map(group => <section key={group.en} className="component-gallery-group" aria-labelledby={`gallery-${group.en.replaceAll(' ', '-')}`}><div className="component-gallery-heading"><h2 id={`gallery-${group.en.replaceAll(' ', '-')}`}>{fa ? group.fa : group.en}</h2><p>{group.description[fa ? 1 : 0]}</p></div><div className="component-gallery-grid">{group.items.map(([id, en, persian]) => <article className="component-gallery-item" key={id}><div className="component-gallery-item-heading"><h3>{fa ? persian : en}</h3><a href={`#/components/${id}`} aria-label={t(`Open ${en} component`, `باز کردن کامپوننت ${persian}`)}>{t('View component', 'مشاهده کامپوننت')}</a></div><div className="component-gallery-preview"><Suspense fallback={<Skeleton width="80%" height={40}/>}><Preview id={id} overrides={{}} fa={fa}/></Suspense></div></article>)}</div></section>)}
  </div>;
}

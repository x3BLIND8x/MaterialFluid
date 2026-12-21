import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { DatePicker } from '../../src/kit/datepicker';
import { MaterialFluidProvider } from '../../src/kit/provider';

export function mountDisabledDates(host: HTMLElement) {
  createRoot(host).render(createElement(MaterialFluidProvider, { locale:'en', children:createElement(DatePicker, {
    label:'Travel', defaultValue:'2026-09-10',
    specialDates:[{date:'2026-09-11',disabled:true}],
    disabledRanges:[{from:'2026-09-12',to:'2026-09-14'}],
  }) }));
}

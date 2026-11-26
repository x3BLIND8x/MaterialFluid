import {describe,it,expect} from 'vitest';
import {calendarSystems,calendarMath,calendarIntlId,calendarBounds} from '../src/kit/calendar-engine';
import {formatPickerDate,parsePickerDate,parsePickerEntry,pickerIso,pickerWeekdays} from '../src/kit/datepicker-values';
import {datePickerPresets,applyDatePickerPreset} from '../src/showcase/datepicker-playground-model';
import {DatePickerModel} from '../src/kit/datepicker-state';
describe('all supported calendar engines',()=>{
 it('all picker presets open in calendar mode',()=>{expect(datePickerPresets).not.toContain('input');for(const preset of datePickerPresets){const example=applyDatePickerPreset(preset),model=new DatePickerModel({variant:example.variant});model.open();expect(model.inputMode).toBe(false);}});
 for(const calendar of calendarSystems)it(`${calendar} converts numeric and named dates without changing ISO values`,()=>{
  for(const iso of ['2024-02-29','2026-11-17','2027-01-01']){const date=parsePickerDate(iso)!;const year=Number(new Intl.DateTimeFormat('en-US',{calendar:calendarIntlId[calendar],year:'numeric',numberingSystem:'latn'}).formatToParts(date).find(part=>part.type==='year')!.value);expect(calendarMath(calendar).getYear(date)).toBe(year);const day=Number(new Intl.DateTimeFormat("en-US",{calendar:calendarIntlId[calendar],day:"numeric",numberingSystem:"latn"}).formatToParts(date).find(part=>part.type==="day")!.value);expect(Number(calendarMath(calendar).format(date,"d"))).toBe(day);for(const format of ['YYYY/MM/DD','DD/MM/YYYY','D MMMM YYYY']){const text=formatPickerDate(date,format,'en-US',calendar);expect(pickerIso(parsePickerEntry(text,format,'en-US',calendar))).toBe(iso);}expect(pickerIso(new DatePickerModel({calendar,value:iso}).getValue())).toBe(iso);}
 });
 it('Persian weeks start Saturday independently of language',()=>{for(const locale of ['en-US','fa-IR'])expect(pickerWeekdays(locale,'persian')[0].weekday).toBe(6);});
 it('accounts for thirteenth months',()=>{for(const [calendar,year] of [['hebrew',5787],['ethiopic',2019]] as const){const library=calendarMath(calendar),months=[];for(let d=library.newDate(year,0,1),i=0;i<14&&library.getYear(d)===year;i++,d=library.addMonths(d,1))months.push(d);expect(months).toHaveLength(13);const last=months.at(-1)!;expect(pickerIso(parsePickerEntry(formatPickerDate(last,'YYYY/MM/DD','en-US',calendar),'YYYY/MM/DD','en-US',calendar))).toBe(pickerIso(last));}});
 it('rejects dates beyond the Hijri conversion range',()=>{const model=new DatePickerModel({calendar:'hijri'});model.setValue('1900-01-01');expect(model.getValue()).toBeNull();expect(calendarBounds('hijri').max.getFullYear()).toBe(2077);});
});

import {describe,it,expect,vi} from 'vitest';
import {timeEntryDisplay,parseTimeEntry} from '../src/kit/time-entry';
import {editDateEntry,dateEntryPattern} from '../src/kit/date-entry-mask';
import {TimePickerModel} from '../src/kit/timepicker-state';
describe('masked time entry',()=>{
 it('shares date-mask slot editing and localized numeric input',()=>{
  expect(dateEntryPattern('HH:mm:ss')?.mask).toBe('--:--:--');
  expect(editDateEntry('--:--:--','HH:mm:ss',0,8,'۲۳۵۹۰۷').value).toBe('23:59:07');
  expect(editDateEntry('23:59:07','HH:mm:ss',3,5,'12').value).toBe('23:12:07');
  expect(editDateEntry('23:59:07','HH:mm:ss',3,5,'','delete').value).toBe('23:--:07');
 });
 it('validates complete segments and keeps 12-hour display separate from canonical values',()=>{
  expect(parseTimeEntry('23:59:07','24h',true,'AM')).toBe('23:59:07');
  expect(parseTimeEntry('11:30','12h',false,'PM')).toBe('23:30');
  expect(parseTimeEntry('12:30','12h',false,'AM')).toBe('00:30');
  for(const text of ['24:00:00','12:60:00','12:00:60','12:--:30'])expect(parseTimeEntry(text,'24h',true,'AM')).toBeNull();
  expect(parseTimeEntry('--:--','24h',false,'AM')).toBe('');
  expect(timeEntryDisplay('23:30:45','12h',true,'fa')).toBe('۱۱:۳۰:۴۵');
 });
 it('commits field edits once, settles bounds and steps, and keeps quiet setters quiet',()=>{
  const model=new TimePickerModel({value:'09:30',minuteStep:15,minTime:'09:00',maxTime:'17:00'}),change=vi.fn();
  model.on('change',change).commitEntry('10:22');expect(model.getValue()).toBe('10:15');expect(change).toHaveBeenCalledTimes(1);
  model.commitEntry('10:15');expect(change).toHaveBeenCalledTimes(1);
  model.commitEntry('23:59');expect(model.getValue()).toBe('17:00');
  model.commitEntry('');expect(model.getValue()).toBe('');
  change.mockClear();model.setValue('11:30');expect(change).not.toHaveBeenCalled();
 });
});

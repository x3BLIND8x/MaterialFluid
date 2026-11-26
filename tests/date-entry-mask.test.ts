import {describe,it,expect} from 'vitest';
import {dateEntryPattern,editDateEntry} from '../src/kit/date-entry-mask';
describe('date entry mask',()=>{
 it('builds fixed numeric slots for different orders and literal separators',()=>{expect(dateEntryPattern('YYYY/MM/DD')?.mask).toBe('----/--/--');expect(dateEntryPattern('DD.MM.YYYY')?.mask).toBe('--.--.----');expect(dateEntryPattern('D MMMM YYYY')).toBeNull();});
 it('fills numeric slots while excluding letters and preserving separators',()=>{expect(editDateEntry('----/--/--','YYYY/MM/DD',0,10,'abc20261117')).toEqual({value:'2026/11/17',caret:10});expect(editDateEntry('----/--/--','YYYY/MM/DD',0,10,'۲۰۲۶۱۱۱۷').value).toBe('2026/11/17');});
 it('overwrites selections and clears slots without shifting later digits',()=>{expect(editDateEntry('2026/11/17','YYYY/MM/DD',5,7,'09').value).toBe('2026/09/17');expect(editDateEntry('2026/11/17','YYYY/MM/DD',8,8,'','backspace')).toEqual({value:'2026/1-/17',caret:6});expect(editDateEntry('2026/11/17','YYYY/MM/DD',8,9,'','delete').value).toBe('2026/11/-7');});
});

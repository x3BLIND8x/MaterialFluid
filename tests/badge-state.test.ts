import {describe,it,expect} from 'vitest';
import {formatBadgeLabel,badgeLabelIsEmpty,badgeLabelOverflows,badgeDotLabel} from '../src/kit/badge-state';
describe('Badge source label semantics',()=>{
 it('caps numeric strings and numbers identically',()=>{for(const value of [1200,'1200']){expect(formatBadgeLabel(value,99)).toBe('99+');expect(badgeLabelOverflows(value,99)).toBe(true);}});
 it('limits standalone counts and literal text to four characters',()=>{expect(formatBadgeLabel(12500)).toBe('999+');expect(formatBadgeLabel('VeryLong')).toBe('Very');expect(formatBadgeLabel('<img>')).toBe('<img');});
 it('hides empty and zero counts consistently',()=>{for(const value of [undefined,'',0,'0'])expect(badgeLabelIsEmpty(formatBadgeLabel(value))).toBe(true);expect(badgeLabelIsEmpty(formatBadgeLabel(1))).toBe(false);});
 it('keeps a localized dot announcement separate from count content',()=>{expect(badgeDotLabel(3,'اعلان جدید')).toBe('اعلان جدید');expect(badgeDotLabel('New messages','Fallback')).toBe('New messages');});
});

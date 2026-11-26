import {describe,it,expect} from 'vitest';
import {getCountries} from 'libphonenumber-js/max';
import {nationalPhoneValue,phoneNumberLengths,formatNationalPhone,verifyNationalPhone} from '../src/kit/phone-number';
describe('country-aware national phone input',()=>{
 it('removes international codes and normalizes localized and domestic digits',()=>{
  expect(nationalPhoneValue('+1 202 555 0123','US')).toBe('2025550123');
  expect(nationalPhoneValue('+98 912 123 4567','US')).toBe('9121234567');
  expect(nationalPhoneValue('۰۹۱۲۱۲۳۴۵۶۷','IR')).toBe('9121234567');
  expect(nationalPhoneValue('+98','IR')).toBe('');
  expect(nationalPhoneValue('','US')).toBe('');
  expect(nationalPhoneValue('+39 02 3661 8300','IT')).toBe('0236618300');
 });
 it('formats the national part and verifies length and numbering patterns',()=>{
  expect(formatNationalPhone('2025550123','US')).toBe('202 555 0123');
  expect(formatNationalPhone('9121234567','IR')).toBe('912 123 4567');
  expect(verifyNationalPhone('202 555 0123','US')).toBeUndefined();
  expect(verifyNationalPhone('912 123 4567','IR')).toBeUndefined();
  expect(verifyNationalPhone('123','US')).toBe('TOO_SHORT');
  expect(verifyNationalPhone('20255501234','US')).toBe('TOO_LONG');
  expect(verifyNationalPhone('1111111111','US')).toBe('INVALID');
  expect(verifyNationalPhone('2025550123','CA')).toBe('INVALID');
 });
 it('supports numbering lengths for every supported country and variable-length plans',()=>{
  for(const country of getCountries()){
   const lengths=phoneNumberLengths(country);
   expect(lengths.length,country).toBeGreaterThan(0);
   expect(lengths.every(n=>n>0&&n<=17),country).toBe(true);
  }
  expect(phoneNumberLengths('US')).toEqual([10]);
  expect(phoneNumberLengths('IR')).toContain(10);
  expect(phoneNumberLengths('DE').length).toBeGreaterThan(1);
 });
});

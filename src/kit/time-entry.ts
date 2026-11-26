import {localizeDigits,latinDigits} from './numerals';
import {parsePickerTime,type TimePickerFormat} from './timepicker-state';
export function timeEntryDisplay(value:string,format:TimePickerFormat,seconds:boolean,locale:string){
 const parsed=parsePickerTime(value);
 if(!parsed)return '';
 const parts=[format==='12h' ? parsed.hours%12||12 : parsed.hours,parsed.minutes,...(seconds?[parsed.seconds]:[])];
 return localizeDigits(parts.map(part=>String(part).padStart(2,'0')).join(':'),locale.startsWith('fa')?'fa':'en');
}
export function parseTimeEntry(text:string,format:TimePickerFormat,seconds:boolean,period:'AM'|'PM'){
 const value=latinDigits(text);
 if(!/\d/.test(value))return '';
 if(!(seconds?/^\d{2}:\d{2}:\d{2}$/:/^\d{2}:\d{2}$/).test(value))return null;
 const [hour,minute,second=0]=value.split(':').map(Number);
 if(hour<(format==='12h'?1:0)||hour>(format==='12h'?12:23)||minute>59||second>59)return null;
 return [format==='12h'?hour%12+(period==='PM'?12:0):hour,minute,...(seconds?[second]:[])].map(part=>String(part).padStart(2,'0')).join(':');
}

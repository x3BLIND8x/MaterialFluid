import {DateLib,type DateLibOptions} from 'react-day-picker';
import {getDateLib as persian} from 'react-day-picker/persian';
import {getDateLib as buddhist} from 'react-day-picker/buddhist';
import {CalendarDate,HebrewCalendar,GregorianCalendar,toCalendar} from '@internationalized/date';
import {getDateLib as ethiopic} from 'react-day-picker/ethiopic';
import {getDateLib as hijri} from 'react-day-picker/hijri';
export const calendarSystems=['gregorian','persian','buddhist','hebrew','ethiopic','hijri'] as const;
export type CalendarSystem=typeof calendarSystems[number];
export function isCalendarSystem(value:unknown):value is CalendarSystem{return calendarSystems.includes(value as CalendarSystem);}
export const calendarIntlId:Record<CalendarSystem,string>={gregorian:'gregory',persian:'persian',buddhist:'buddhist',hebrew:'hebrew',ethiopic:'ethiopic',hijri:'islamic-umalqura'};
export function createCalendarMath(calendar:CalendarSystem,options:DateLibOptions={numerals:"latn"}){
 const library=calendar==='gregorian'?new DateLib(options):calendar==='hebrew'?createHebrewMath(options):({persian,buddhist,ethiopic,hijri})[calendar](options);
 if(calendar==='buddhist'){
  const getYear=library.getYear,setYear=library.setYear,newDate=library.newDate;
  library.getYear=date=>getYear(date)+543;
  library.setYear=(date,year)=>setYear(date,year-543);
  library.newDate=(year,month,day)=>{const date=newDate(year-543,month,day);if(year-543<100)date.setFullYear(year-543);return date;};
 }
 return library;
}
const math=new Map<CalendarSystem,DateLib>();
export function calendarMath(calendar:CalendarSystem){let library=math.get(calendar);if(!library){library=createCalendarMath(calendar);math.set(calendar,library);}return library;}
const boundsCache=new Map<CalendarSystem,{min:number;max:number}>();
export function calendarBounds(calendar:CalendarSystem){
 const cached=boundsCache.get(calendar);if(cached)return {min:new Date(cached.min),max:new Date(cached.max)};
 if(calendar==='hijri')return {min:new Date(1924,7,1),max:new Date(2077,10,16)};
 const min=calendar==='persian'||calendar==='ethiopic'?calendarMath(calendar).newDate(1,0,1):new Date(0);if(calendar!=='persian'&&calendar!=='ethiopic')min.setFullYear(1,0,1);min.setHours(0,0,0,0);
 const max=calendar==='persian'?calendarMath(calendar).endOfYear(calendarMath(calendar).newDate(3000,0,1)):calendar==='hebrew'||calendar==='buddhist'?calendarMath(calendar).endOfYear(calendarMath(calendar).newDate(9999,0,1)):new Date(9999,11,31);
 boundsCache.set(calendar,{min:min.getTime(),max:max.getTime()});
 return {min,max};
}

// DayPicker's Hebrew adapter disagrees with ICU on variable month lengths.
// Keep its DateLib contract, using Adobe's calendar arithmetic for this calendar.
function createHebrewMath(options:DateLibOptions){
 const hebrew=new HebrewCalendar(),gregorian=new GregorianCalendar(),base=new DateLib(options);
 const from=(date:Date)=>toCalendar(new CalendarDate(date.getFullYear(),date.getMonth()+1,date.getDate()),hebrew);
 const native=(date:CalendarDate)=>{const value=toCalendar(date,gregorian),result=new Date(0);result.setFullYear(value.year,value.month-1,value.day);result.setHours(0,0,0,0);return result;};
 const startMonth=(date:Date)=>native(from(date).set({day:1}));
 const startYear=(date:Date)=>native(from(date).set({month:1,day:1}));
 const addMonths=(date:Date,n:number)=>native(from(date).add({months:n}));
 const addYears=(date:Date,n:number)=>native(from(date).add({years:n}));
 const end=(date:Date)=>{const result=base.addDays(date,-1);result.setHours(23,59,59,999);return result;};
 const each=(start:Date,endDate:Date,unit:'months'|'years')=>{const dates:Date[]=[];for(let date=unit==='months'?startMonth(start):startYear(start);date<=endDate;date=unit==='months'?addMonths(date,1):addYears(date,1))dates.push(date);return dates;};
 return new DateLib(options,{
  newDate:(year,month,day)=>native(new CalendarDate(hebrew,year,month+1,day)),
  getYear:date=>from(date).year,getMonth:date=>from(date).month-1,
  setYear:(date,year)=>native(from(date).set({year})),setMonth:(date,month)=>native(from(date).set({month:month+1})),
  addMonths,addYears,startOfMonth:startMonth,startOfYear:startYear,
  endOfMonth:date=>end(addMonths(startMonth(date),1)),endOfYear:date=>end(addYears(startYear(date),1)),
  isSameMonth:(a,b)=>{const x=from(a),y=from(b);return x.year===y.year&&x.month===y.month;},
  isSameYear:(a,b)=>from(a).year===from(b).year,
  eachMonthOfInterval:interval=>each(new Date(interval.start),new Date(interval.end),'months'),
  eachYearOfInterval:interval=>each(new Date(interval.start),new Date(interval.end),'years'),
  differenceInCalendarMonths:(a,b)=>{const x=from(a),y=from(b);const serial=(year:number,month:number)=>Math.floor((235*year-234)/19)+month;return serial(x.year,x.month)-serial(y.year,y.month);},
  format:(date,pattern)=>{const value=from(date),locale=options.locale?.code??'en-US';
   if(/^[cEi]/.test(pattern))return base.format(date,pattern);
   return pattern.replace(/LLLL|MMMM|LLL|MMM|yyyy|yyy|yy|y|dd|d|MM|M/g,token=>{
    if(token[0]==='L'||token[0]==='M'&&token.length>2)return new Intl.DateTimeFormat(locale,{calendar:'hebrew',month:token.length===3?'short':'long'}).format(date);
    const number=token[0]==='y'?value.year:token[0]==='d'?value.day:value.month;
    return String(token==='yy'?number%100:number).padStart(token.length,'0');
   });
  }
 });
}

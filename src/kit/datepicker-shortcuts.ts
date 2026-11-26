import {calendarMath,type CalendarSystem} from "./calendar-engine";
import {formatPickerDate,type DatePickerSelectionMode} from "./datepicker-values";
export const datePickerShortcutOptions=[
 {id:"today",label:"Today",fa:"امروز"},{id:"tomorrow",label:"Tomorrow",fa:"فردا"},
 {id:"next3Days",label:"Next 3 days",fa:"۳ روز آینده"},{id:"nextWeek",label:"Next week",fa:"هفته آینده"},
 {id:"next7Days",label:"Next 7 days",fa:"۷ روز آینده"},{id:"nextMonth",label:"Next month",fa:"ماه آینده"}
] as const;
export type DatePickerShortcut=typeof datePickerShortcutOptions[number]["id"];
export function shortcutDates(id:DatePickerShortcut,calendar:CalendarSystem,locale:string,mode:DatePickerSelectionMode,now=new Date()):Date[]{
 const math=calendarMath(calendar),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());let start=today,end=today;
 if(id==="tomorrow")start=end=math.addDays(today,1);
 if(id==="next3Days"||id==="next7Days"){start=math.addDays(today,1);end=math.addDays(today,id==="next3Days"?3:7);}
 if(id==="nextWeek"){
  const tag=new Intl.Locale(locale) as Intl.Locale & {getWeekInfo?:()=>{firstDay:number};weekInfo?:{firstDay:number}};
  const first=calendar==="persian"?6:((tag.getWeekInfo?.()??tag.weekInfo)?.firstDay??7)%7;
  start=math.addDays(today,7-((today.getDay()-first+7)%7));end=math.addDays(start,6);
 }
 if(id==="nextMonth"){start=math.startOfMonth(math.addMonths(today,1));end=math.endOfMonth(start);end=new Date(end.getFullYear(),end.getMonth(),end.getDate());}
 if(mode==="single")return [start];if(mode==="range")return [start,end];
 const dates:Date[]=[];for(let date=start;date<=end;date=math.addDays(date,1))dates.push(date);return dates;
}
export function compactDateList(dates:Date[],calendar:CalendarSystem,locale:string):string{
 if(!dates.length)return "";
 const math=calendarMath(calendar),first=dates[0],year=math.getYear(first),month=math.getMonth(first);
 const sameYear=dates.every(date=>math.getYear(date)===year),sameMonth=sameYear&&dates.every(date=>math.getMonth(date)===month);
 const limit=sameMonth?3:sameYear?2:3,shown=dates.slice(0,limit),fa=locale.startsWith("fa");
 const format=(date:Date,pattern:string)=>formatPickerDate(date,pattern,locale,calendar);
 let text=shown.map(date=>format(date,sameMonth?"D":sameYear?"D MMM":"D MMM YYYY")).join(fa?"، ":", ");
 if(sameMonth)text+=" "+format(first,"MMMM YYYY");else if(sameYear)text+=" "+format(first,"YYYY");
 if(dates.length>limit)return fa?`${new Intl.NumberFormat(locale).format(dates.length)} تاریخ انتخاب شده`:`${dates.length} dates selected`;
 return text;
}

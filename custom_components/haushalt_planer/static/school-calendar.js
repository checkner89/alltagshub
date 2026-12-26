// Days off, exams and school dates of the timetables inside the family calendar. They are entries of their own kind:
// visible in every view next to the Home Assistant calendars, but changed only on the timetable page.
import {timeInZone} from './calendar-planner.js?v=0.91.0-beta.15';
import {calendarLocalDate} from './calendar-ui.js?v=0.91.0-beta.15';
import {el} from './wall-widgets.js?v=0.91.0-beta.15';
import {WORK_KINDS,mixed,personName,plansOf,schoolEntries,schoolLabel,span} from './timetable-card.js?v=0.91.0-beta.15';

export const SCHOOL='alltagshub.timetable';
export const isSchool=row=>row?.calendar===SCHOOL;
const plain=v=>String(v??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim(),nextDay=day=>new Date(Date.parse(day+'T12:00:00Z')+864e5).toISOString().slice(0,10);
/** What Home Assistant may already call the same thing, for example in the calendar of the timetable itself. */
function aliases(x){
 if(x.kind==='free')return [x.title,'Kein Unterricht','No school'];if(x.kind==='event')return [x.title];
 const [,de,en]=WORK_KINDS.find(y=>y[0]===x.kind)||[x.kind,x.kind,x.kind];return x.title?[de+': '+x.title,en+': '+x.title]:[de,en];
}
/** The entries as calendar rows for these days, with the same filter as every other event. */
export function schoolRows(p,t,days,zone,filter={},events=[]){
 if(!days.length||!plansOf(p).length||p.readOnlySample||filter?.kind==='tasks'||filter?.source||filter?.scope==='private')return [];
 const out=[],query=plain(filter?.query),known=new Set((events||[]).map(x=>calendarLocalDate(x.start,zone)+'|'+plain(x.summary)));
 for(const x of schoolEntries(p,t,days[0],days.at(-1))){
  const plans=p.filter?x.plans.filter(y=>y.person===p.filter):x.plans;if(!plans.length)continue;
  if(aliases(x).some(y=>y&&known.has(x.date+'|'+plain(y))))continue;
  const who=[...new Set(plans.map(y=>personName(p,y)||y.name).filter(Boolean))],label=schoolLabel(t,x),timed=x.start&&x.until===x.date;
  if(query&&!plain([label,x.title,...who].join(' ')).includes(query))continue;
  const at=time=>new Date(timeInZone(x.date+'T'+time,zone)).toISOString();
  out.push({calendar:SCHOOL,uid:'school-'+x.kind+x.date+x.title+who,summary:[label,x.title].filter(Boolean).join(': '),start:timed?at(x.start):x.date,end:timed?at(x.end||x.start):nextDay(x.until),off:x.kind==='free',kind:x.kind,label,title:x.title,who,time:span(x),room:plans[0].show?.rooms!==false?x.room:'',note:x.note});
 }
 return out;
}
/** The name in its parts: our word gets translated, names and what people typed stay as they are. */
export const schoolTitle=(p,t,tag,row)=>mixed(p,tag,[[row.label],row.title]);
export const schoolFacts=(p,t,row)=>mixed(p,'small',[row.who.join(', '),row.start.length===10&&row.time,row.room,[t('Stundenplan','Timetable')]]);
/** The same row inside a day card, with a way to the page where it can be changed. */
export function openSchool(p){if(p.busy||p.activeDialog||p.hasActiveEditor?.())return;p.timetableOpen='';p.tab='timetable';p.render()}
export function schoolDay(p,t,row){const item=el(p,'div');item.dataset.kind='break';item.dataset.school='true';item.append(el(p,'b',row.label),mixed(p,'span',[row.title,row.who.join(', ')]));return item}

// Who is at home on which day. The server (planner.py) reads the same fields.
import {monday,weekday} from './timetable-days.js?v=0.91.0-beta.13';
/** The days of one week. A week that was entered wins over the usual days. */
export function homeDays(person,start){const entered=person?.homeoffice_weeks?.[start];return entered||(person?.homeoffice_mode==='weekly'?[]:person?.homeoffice||[])}
/** 'away': not there, nothing is planned. 'sick': at home without tasks. 'home': days off at home. Otherwise empty. Family holidays count for everybody. */
export function timeOff(person,day,family=[]){const inside=rows=>(rows||[]).some(x=>x.start<=day&&day<=x.end);return !person?'':inside(person.absences)||inside(family)?'away':inside(person.sick)?'sick':inside(person.leave)?'home':''}
export const homeOn=(person,day)=>!!person&&!timeOff(person,day)&&homeDays(person,monday(day)).includes(weekday(day));
/** Tasks somebody at home can take over: planned and meant for a person. */
export const canPrefer=x=>x.planned!==false&&x.allocation!=='pool'&&!(x.assignment_kind==='device'&&!x.minutes);
export const usesHome=x=>x.homeoffice_mode==='weekly'||!!x.homeoffice?.length||!!Object.keys(x.homeoffice_weeks||{}).length;

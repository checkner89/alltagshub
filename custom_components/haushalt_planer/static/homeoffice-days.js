// Who is at home on which day. The server (planner.py) reads the same fields.
import {monday,weekday} from './timetable-days.js?v=0.91.0-beta.4';
/** The days of one week. A week that was entered wins over the usual days. */
export function homeDays(person,start){const entered=person?.homeoffice_weeks?.[start];return entered||(person?.homeoffice_mode==='weekly'?[]:person?.homeoffice||[])}
export const homeOn=(person,day)=>!!person&&homeDays(person,monday(day)).includes(weekday(day));
/** Tasks somebody at home can take over: planned and meant for a person. */
export const canPrefer=x=>x.planned!==false&&x.allocation!=='pool'&&!(x.assignment_kind==='device'&&!x.minutes);
export const usesHome=x=>x.homeoffice_mode==='weekly'||!!x.homeoffice?.length||!!Object.keys(x.homeoffice_weeks||{}).length;

import {demoHome,demoNames} from './demo-homes.js?v=0.93.0-beta.2';
import {showSettingsGroup} from './task-workspace.js?v=0.93.0-beta.2';
import {hiddenLabel,privacyManager} from './calendar-privacy.js?v=0.93.0-beta.2';
import {holidayRegions} from './holiday-regions.js?v=0.93.0-beta.2';
import {displayDate,drawSoon} from './design-system.js?v=0.93.0-beta.2';
import {connectHelp} from './calendar-connect.js?v=0.93.0-beta.2';
import {addEventButton,composeEvent,openable,renderCalendarPlanner,clearCalendarPlanner,calendarPlannerHasDraft} from './calendar-planner.js?v=0.93.0-beta.2';
import {SCHOOL,isSchool,schoolDay,schoolFacts,schoolRows,schoolTitle} from './school-calendar.js?v=0.93.0-beta.2';
import {CALENDAR_FILTER_CSS} from './design-rules.js?v=0.93.0-beta.2';
// Read-only consolidated native calendar view. No event content persisted in the browser.
const states=new WeakMap();
const pattern=/^calendar\.[a-z0-9_]{1,200}$/;
export const CALENDAR_PAGE_SIZE=30;
export const MAX_CALENDAR_SOURCES=20;
export const MAX_CALENDAR_ROWS=5000;
export const CALENDAR_TTL=5*60*1000;
// Recovery is a read invalidation, not a queued write. Keep only the current authorized cache.
export function observeCalendarConnection(s,client){
 const online=client.isOnline(),recovery=client.recoveryEpoch;
 const recovered=online&&(s.offline===true||s.recovery!==undefined&&s.recovery!==recovery);
 if(recovered&&s.loaded){s.expires=1;s.stale=true;}
 s.offline=!online;s.recovery=recovery;
 return online;
}
export function calendarRefreshDue(s,now=Date.now()){return !s.offline&&!s.busy&&(!s.loaded||s.expires>0&&now>=s.expires);}
const formatters=new Map();
const dateFormatters=new Map();
function localDateFormatter(zone){
 if(!dateFormatters.has(zone)){
  const value=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
  if(dateFormatters.size>=16)dateFormatters.delete(dateFormatters.keys().next().value);
  dateFormatters.set(zone,value);
 }
 return dateFormatters.get(zone);
}
function formatter(locale,zone){const key=JSON.stringify([locale,zone]);if(!formatters.has(key)){if(formatters.size>=16)formatters.delete(formatters.keys().next().value);formatters.set(key,new Intl.DateTimeFormat(locale,{timeZone:zone,weekday:'short',hour:'2-digit',minute:'2-digit'}))}return formatters.get(key)}
export function calendarPage(rows,visible=CALENDAR_PAGE_SIZE){return rows.slice(0,Math.max(CALENDAR_PAGE_SIZE,Number.isSafeInteger(visible)?visible:CALENDAR_PAGE_SIZE))}
export function calendarSources(ids,states){return cleanSelection(ids).filter(id=>Object.hasOwn(states||{},id)&&states[id]?.state!=='unavailable'&&states[id]?.state!=='unknown')}
export function cleanSelection(value){return Array.isArray(value)?[...new Set(value.filter(x=>typeof x==='string'&&pattern.test(x)))].slice(0,MAX_CALENDAR_SOURCES):[]}
export function eventTime(event,locale,zone){
 if(typeof event?.start!=='string')return '';
 if(/^\d{4}-\d{2}-\d{2}$/.test(event.start))return displayDate(event.start);
 try{return displayDate(calendarLocalDate(event.start,zone))+' · '+formatter(locale,zone).format(new Date(event.start))}catch{return event.start}
}
export function sortEvents(rows){
 return [...rows].filter(x=>x&&typeof x.start==='string'&&typeof x.calendar==='string').sort((a,b)=>{
 const ad=a.start.length===10,bd=b.start.length===10;
 const at=Date.parse(a.start),bt=Date.parse(b.start);
 return (Number.isFinite(at)?at:Infinity)-(Number.isFinite(bt)?bt:Infinity)||Number(bd)-Number(ad)||a.calendar.localeCompare(b.calendar);
 });
}

// Return the first visible local date intersected by an event. All-day end is exclusive.
export function calendarLocalDate(value,zone='UTC'){
 if(typeof value!=='string')return '';
 if(/^\d{4}-\d{2}-\d{2}$/.test(value))return value;
 const dt=new Date(value);if(!Number.isFinite(dt.getTime()))return '';
 try{const parts=localDateFormatter(zone).formatToParts(dt);
 return ['year','month','day'].map(k=>parts.find(x=>x.type===k)?.value).join('-')}catch{return ''}
}
export function eventAgendaDays(event,days,zone='UTC'){
 const start=calendarLocalDate(event?.start,zone);if(!start)return [];
 let last=start;
 if(typeof event?.end==='string'){
  if(/^\d{4}-\d{2}-\d{2}$/.test(event.end)){
   const end=Date.parse(event.end+'T00:00:00Z');if(Number.isFinite(end))last=new Date(end-86400000).toISOString().slice(0,10);
  }else if(Number.isFinite(Date.parse(event.end)))last=calendarLocalDate(new Date(Date.parse(event.end)-1).toISOString(),zone)||start;
 }
 if(last<start)last=start;
 return days.filter(d=>d>=start&&d<=last);
}
// Several whole days, or at least 24 hours. A party that ends after midnight stays an ordinary appointment.
export function severalDays(event){
 const {start,end}=event||{};if(typeof start!=='string'||typeof end!=='string')return false;
 return Date.parse(end)-Date.parse(start)>=(start.length===10?2:1)*86400000;
}
/** One bar per event and week. Bars of a week share the space without touching: { row, week, from, to, lane, before, after }. */
export function eventBars(rows,days,zone='UTC',limit=3){
 const out=[];
 for(let week=0;week*7<days.length;week++){
  const list=days.slice(week*7,week*7+7),found=[];
  for(const row of rows)if(severalDays(row)){const on=eventAgendaDays(row,list,zone);if(on.length)found.push({row,week,from:list.indexOf(on[0]),to:list.indexOf(on.at(-1)),before:eventAgendaDays(row,[shiftDay(list[0],-1)],zone).length>0,after:eventAgendaDays(row,[shiftDay(list.at(-1),1)],zone).length>0})}
  const ends=[];
  for(const bar of found.sort((a,b)=>a.from-b.from||b.to-a.to)){let lane=ends.findIndex(x=>x<bar.from);if(lane<0)lane=ends.length;if(lane>=limit)continue;ends[lane]=bar.to;out.push({...bar,lane})}
 }
 return out;
}
const shiftDay=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
/** How many rows bars take up above the entries of one day. */
export const barRows=(bars,week,column)=>bars.reduce((n,x)=>x.week===week&&x.from<=column&&column<=x.to?Math.max(n,x.lane+1):n,0);
export function eventAgendaDay(event,days,zone='UTC'){return eventAgendaDays(event,days,zone)[0]||'';}
function timeLabel(row,day,zone,locale,t){
 if(row.start.length===10)return t('Ganztägig','All day');
 if(calendarLocalDate(row.start,zone)<day)return t('Fortsetzung','Continues');
 try{return new Intl.DateTimeFormat(locale,{timeZone:zone,hour:'2-digit',minute:'2-digit'}).format(new Date(row.start))}catch{return eventTime(row,locale,zone)}
}
const sourceColors=['#4470a9','#17806e','#9064a8','#bd7729','#b05069'];

// The filter is a read-only projection of already loaded, authorized events.
const calendarSearchText=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
export function filterCalendarEvents(rows,filter={},allowed=[]){
 const source=allowed.includes(filter.source)?filter.source:'';
 const query=calendarSearchText(String(filter.query??'').slice(0,120));
 return (Array.isArray(rows)?rows:[]).filter(row=>row&&allowed.includes(row.calendar)&&(!source||row.calendar===source)&&(!query||calendarSearchText(row.summary).includes(query)));
}
export function calendarGroups(rows,days,zone,mode='agenda'){
 const grouped=new Map();
 for(const row of sortEvents(rows||[])){
  const matched=eventAgendaDays(row,days,zone);
  if(!matched.length)continue;
  if(mode==='sources'){
   const key=row.calendar;if(!grouped.has(key))grouped.set(key,[]);
   grouped.get(key).push({row,day:matched[0]});
  }else for(const day of matched){if(!grouped.has(day))grouped.set(day,[]);grouped.get(day).push({row,day})}
 }
 return [...grouped].sort(([a],[b])=>a.localeCompare(b));
}
// Only timed events with strict interval overlap; identical mirrored events are ignored.
export function calendarConflicts(rows,days,zone='UTC',limit=20){
 const seen=new Set(),timed=[];
 for(const row of sortEvents(rows||[])){
  if(row.start.length===10||typeof row.end!=='string'||row.end.length===10)continue;
  const start=Date.parse(row.start),end=Date.parse(row.end);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!eventAgendaDays(row,days,zone).length)continue;
  const signature=JSON.stringify([start,end,String(row.summary||'').trim().toLowerCase()]);
  if(seen.has(signature))continue;seen.add(signature);timed.push({row,start,end});
 }
 const result=[];for(let i=0;i<timed.length;i++)for(let j=i+1;j<timed.length&&timed[j].start<timed[i].end;j++){
  const a=timed[i],b=timed[j],start=Math.max(a.start,b.start),end=Math.min(a.end,b.end);
  if(start>=end)continue;
  const overlap=eventAgendaDays({start:new Date(start).toISOString(),end:new Date(end).toISOString()},days,zone);
  if(!overlap.length)continue;
  result.push({first:a.row,second:b.row,days:overlap});
  if(result.length>=limit)return result;
 }return result;
}
const calendarKinds=['normal','holiday','break','birthday','absence'];
export function cleanCalendarKinds(value,ids){
 if(!value||typeof value!=='object'||Array.isArray(value))return {};
 return Object.fromEntries(ids.filter(id=>Object.hasOwn(value,id)&&calendarKinds.includes(value[id])&&value[id]!=='normal').map(id=>[id,value[id]]));
}
export function specialCalendarDays(rows,days,zone,kinds){
 const map=new Map();
 for(const row of sortEvents(rows||[])){
  const kind=kinds?.[row.calendar];
  if(!calendarKinds.includes(kind)||kind==='normal'||row.start.length!==10||row.end?.length!==10)continue;
  for(const day of eventAgendaDays(row,days,zone)){if(!map.has(day))map.set(day,[]);map.get(day).push({kind,row})}
 }
 return map;
}
function key(p){return p.hass?.user?.id||null}
function record(p){
 const id=key(p),old=states.get(p);
 if(old?.id===id&&old.accessEpoch===p.accessEpoch){syncAccount(p,old);return old}
 if(old){clear(old);delete old.setupDraft;delete old.eventFilter;delete old.filterDraft}
 let ids=[],dashboard=false,migrate=false,view='week',kinds={};
 if(id)try{const data=JSON.parse(globalThis.localStorage.getItem('alltagshub:calendars:v1:'+id));ids=cleanSelection(data?.ids);dashboard=data?.dashboard===true;view=['week','agenda','sources'].includes(data?.view)?data.view:'week';kinds=cleanCalendarKinds(data?.kinds,ids);migrate=!!data&&data.version!==4}catch{}
 const s={id,p,ids,dashboard,view,kinds,accessEpoch:p.accessEpoch,epoch:0,week:null,events:null,failed:[],busy:false,error:false,loaded:false,visible:CALENDAR_PAGE_SIZE,open:null,expires:0,sourceKey:'',stale:false,accountSynced:false};
 states.set(p,s);if(migrate)writeLocal(s);syncAccount(p,s);return s;
}
// The account layout is the source of truth; localStorage is only a fast first paint and a fallback.
function syncAccount(p,s){
 if(s.accountSynced||!p.dashboardLoaded||p.demoActive||!p.dashboardLayout||!s.id)return;
 s.accountSynced=true;const c=p.dashboardLayout.calendars;
 if(c&&Array.isArray(c.ids)){const ids=cleanSelection(c.ids),kinds=cleanCalendarKinds(c.kinds,ids),dashboard=c.dashboard===true;if(JSON.stringify([ids,kinds,dashboard])!==JSON.stringify([s.ids,cleanCalendarKinds(s.kinds,s.ids),s.dashboard])){s.ids=ids;s.kinds=kinds;s.dashboard=dashboard;clear(s);writeLocal(s)}}
 else if(s.ids.length)saveAccount(s);
}
function saveAccount(s){
 const p=s.p;if(!p||p.demoActive||!p.dashboardLoaded||!p.dashboardLayout||key(p)!==s.id)return;
 const layout={...p.dashboardLayout,calendars:{ids:[...s.ids],kinds:cleanCalendarKinds(s.kinds,s.ids),dashboard:s.dashboard,...(p.dashboardLayout.calendars?.people?{people:Object.fromEntries(Object.entries(p.dashboardLayout.calendars.people).map(([k,v])=>[k,v.filter(id=>s.ids.includes(id))]).filter(([,v])=>v.length))}:{})}};p.dashboardLayout=layout;
 Promise.resolve().then(()=>p.request('dashboard',{action:'save',layout})).then(r=>{if(r&&typeof r==='object'&&states.get(p)===s&&p.accessEpoch===s.accessEpoch&&key(p)===s.id&&p.dashboardLayout===layout)p.dashboardLayout=r}).catch(()=>{});
}
function writeLocal(s){if(s.id)try{globalThis.localStorage.setItem('alltagshub:calendars:v1:'+s.id,JSON.stringify({version:4,ids:s.ids,dashboard:s.dashboard,view:s.view,kinds:cleanCalendarKinds(s.kinds,s.ids)}))}catch{}}
function persist(s){writeLocal(s);saveAccount(s)}
function clear(s){s.weeks=new Map();forget(s)}
function forget(s){s.epoch++;s.tries=0;s.week=null;s.events=null;s.failed=[];s.busy=false;s.error=false;s.loaded=false;s.visible=CALENDAR_PAGE_SIZE;s.expires=0;s.lastSync=0;s.stale=false}
// Going back to a week that was here a moment ago shows its events at once. Whatever empties the calendar also empties this.
function turnTo(s,week){
 const kept=s.weeks||(s.weeks=new Map());
 if(s.week&&Array.isArray(s.events)&&s.expires){kept.delete(s.week);kept.set(s.week,{sourceKey:s.sourceKey,events:s.events,failed:s.failed,expires:s.expires,lastSync:s.lastSync,loaded:true});while(kept.size>12)kept.delete(kept.keys().next().value)}
 const quick=!!s.week,back=kept.get(week);forget(s);s.week=week;
 if(back&&back.sourceKey===s.sourceKey)Object.assign(s,{...back,stale:Date.now()>=back.expires});
 // While somebody turns page after page, only the week they stop at is asked for.
 if(quick)s.rest=Date.now()+REST;
}
const REST=250;
function safeScope(p){return !!(key(p)&&p.data?.access&&!p.data.access.restricted&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard&&!p.ownerDocument?.hidden)}
function dashboardAllowed(p,s=record(p)){return p.tab==='dashboard'&&s.dashboard&&p.getAttribute('data-device-mode')!=='kiosk'}
function permitted(p){return safeScope(p)&&(p.tab==='week'||dashboardAllowed(p))}
function el(p,tag,txt){const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function currentWeek(p){return p.tab==='dashboard'?p.data?.week:(p.data?.calendar_week||p.data?.week)}
async function load(p,s){
 const pause=(s.rest||0)-Date.now();if(pause>0){if(!s.resting)s.resting=setTimeout(()=>{s.resting=0;if(p.isConnected&&states.get(p)===s&&s.week===currentWeek(p)&&calendarRefreshDue(s))load(p,s)},pause);return}
 const ids=calendarSources(s.ids,p.platformClient.entityStates('calendar'));
 if(!permitted(p)||!observeCalendarConnection(s,p.platformClient)||s.busy||p.busy||p.activeDialog||!ids.length)return;
 const epoch=++s.epoch,id=key(p),week=currentWeek(p),accessEpoch=p.accessEpoch;
 const sourceKey=JSON.stringify(ids);
 const keep=s.week===week&&s.sourceKey===sourceKey&&Array.isArray(s.events);s.week=week;s.sourceKey=sourceKey;s.busy=true;s.loaded=true;if(!keep){s.events=null;s.visible=CALENDAR_PAGE_SIZE}s.failed=[];s.error=false;s.stale=keep;if(p.tab==='dashboard')drawSoon(p);else p.render();
 try{
  const result=await p.request('calendar_read',{calendars:ids,week});
  if(epoch!==s.epoch||id!==key(p)||p.accessEpoch!==accessEpoch||!p.isConnected||!p.platformClient.isOnline()||!permitted(p)||currentWeek(p)!==week||JSON.stringify(calendarSources(s.ids,p.platformClient.entityStates('calendar')))!==sourceKey)return;
  s.events=sortEvents(Array.isArray(result?.events)?result.events.filter(x=>ids.includes(x?.calendar)):[]).slice(0,MAX_CALENDAR_ROWS);
  s.failed=cleanSelection(result?.failed).filter(x=>ids.includes(x));s.lastSync=Date.now();s.expires=s.lastSync+CALENDAR_TTL;s.stale=false;s.tries=0;
 }catch(error){if(error?.code==='busy'&&epoch===s.epoch&&(s.tries=(s.tries||0)+1)<=5){const wait=400*2**(s.tries-1);s.expires=Date.now()+wait;setTimeout(()=>{if(p.isConnected&&permitted(p)&&states.get(p)===s&&epoch===s.epoch&&calendarRefreshDue(s))load(p,s)},wait+20)}else if(epoch===s.epoch&&id===key(p)&&p.accessEpoch===accessEpoch&&permitted(p)){if(['unauthorized','session_required','forbidden','invalid_auth','not_ready'].includes(error?.code)){s.events=null;s.visible=CALENDAR_PAGE_SIZE}s.error=true;s.stale=Array.isArray(s.events);s.expires=Date.now()+CALENDAR_TTL}}
 finally{if(epoch===s.epoch){s.busy=false;if(p.isConnected&&permitted(p))drawSoon(p)}}
}
export function matchesScope(row,scope){
 if(!scope)return true;
 if(row.calendar&&typeof row.private!=='boolean'&&!['private','shared'].includes(row.visibility))return false;
 const privateEntry=row.private===true||row.visibility==='private'||row.scope==='private';
 return scope==='private'?privateEntry:!privateEntry;
}
export function calendarTaskMatches(row,filter={}){
 return filter.kind!=='events'&&!filter.source&&matchesScope(row,filter.scope)&&
  (!filter.status||(!row.skipped&&Boolean(row.done)===(filter.status==='done')))&&
  (!filter.query||calendarSearchText(row.name).includes(calendarSearchText(filter.query)));
}
function calendarTaskProjection(p,row,filter){
 return calendarTaskMatches(row,filter)&&(!p.filter||row.person===p.filter)&&
  (p.roomVisible?.(row)??true)&&(!p.focusFilter||p.focusFilter==='all'||(!row.done&&!row.skipped&&
  (p.focusFilter==='priority'?row.priority==='high':!row.person)));
}
export function calendarProjection(p,rows,filter={},ids){
 if(filter.kind==='tasks')return [];
 const mapped=p.filter?p.dashboardLayout?.calendars?.people?.[p.filter]:null;
 return filterCalendarEvents(rows,filter,ids).filter(row=>matchesScope(row,filter.scope)&&
  (!p.filter||row.person===p.filter||Array.isArray(mapped)&&mapped.includes(row.calendar)));
}
function renderEventFilter(p,s,t,calendar,ids,rows,name){
 if(!calendar)return;
 const tasks=p.shadowRoot.querySelector('.r5-calendar-filter');
 const taskFilters=[['person','filter'],['room','roomFilter'],['focus','focusFilter']];
 const count=Number(!!p.filter)+Number(!!p.roomFilter)+Number(!!p.focusFilter&&p.focusFilter!=='all');
 const filter=s.eventFilter||{source:'',query:''};
 const draft=s.filterDraft||(s.filterDraft={...filter});
 if(!ids.includes(draft.source))draft.source='';
 const active=count+Object.values(filter).filter(Boolean).length,box=el(p,'details');box.className='calendar-event-filter r5-calendar-filter';box.open=s.filterOpen===true;
 const summary=el(p,'summary');summary.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M4 6h16 M7 12h10 M10 18h4"/></svg>';summary.append(el(p,'span',t('Filter','Filters')));if(active){const badge=el(p,'b',String(active));badge.className='calendar-filter-count';summary.append(badge)}summary.setAttribute('aria-label',t('Filter','Filters')+(active?' · '+active:''));box.append(summary);
 box.addEventListener('toggle',()=>{if(box.isConnected)s.filterOpen=box.open});
 const form=el(p,'form'),fields=el(p,'div');fields.className='calendar-filter-fields';
 const sourceLabel=el(p,'label',t('Kalender','Calendar')),source=el(p,'select');source.dataset.calendarFilterSource='true';
 for(const [id,title] of [['',t('Alle Kalender','All Calendars')],...ids.map(id=>[id,name(id)])]){const option=el(p,'option',title);option.value=id;source.append(option)}
 source.value=draft.source;source.addEventListener('change',()=>{draft.source=source.value});sourceLabel.append(source);
 const searchLabel=el(p,'label',t('Einträge suchen','Search entries')),search=el(p,'input');search.type='search';search.maxLength=120;search.dataset.calendarFilterQuery='true';search.value=draft.query||'';search.addEventListener('input',()=>{draft.query=search.value});searchLabel.append(search);
 const choose=(key,title,options)=>{
  const label=el(p,'label',title),select=el(p,'select');
  select.dataset.calendarChoice=key;
  for(const [id,text] of options){const option=el(p,'option',text);option.value=id;select.append(option)}
  select.value=draft[key]||'';select.onchange=()=>{draft[key]=select.value};
  label.append(select);fields.append(label);
 };
 if(tasks){
  for(const [key,prop] of taskFilters){
   const select=tasks.querySelector('[data-r5-'+key+'-filter]');
   if(!select)continue;
   const short={person:t('Person','Person'),room:t('Raum','Room'),focus:t('Fokus','Focus')}[key];
   const label=el(p,'label',short||select.getAttribute('aria-label')||select.options[0]?.textContent);
   if(short&&select.options[0])select.options[0].textContent=t('Alle','All');
   select.value=draft[prop]??p[prop]??select.value;
   select.onchange=()=>{draft[prop]=select.value};
   label.append(select);fields.append(label);
  }
  tasks.remove();
 }
 choose('kind',t('Einträge','Entries'),[['',t('Alle','All')],['tasks',t('Aufgaben','Tasks')],['events',t('Termine','Events')]]);
 choose('status',t('Aufgabenstatus','Task status'),[['',t('Alle','All')],['open',t('Offen','Open')],['done',t('Erledigt','Completed')]]);
 choose('scope',t('Sichtbarkeit','Visibility'),[['',t('Alle','All')],['shared',t('Gemeinsam','Shared')],['private',t('Privat','Private')]]);
 if(ids.length){
  fields.append(sourceLabel);
 }
 fields.prepend(searchLabel);
 form.append(fields);
 const controls=el(p,'div');controls.className='calendar-filter-actions';
 const apply=el(p,'button',t('Anwenden','Apply'));apply.className='active';apply.type='submit';apply.dataset.calendarFilterApply='true';
 const reset=el(p,'button',t('Zurücksetzen','Reset'));reset.type='button';reset.dataset.calendarFilterReset='true';reset.dataset.action='calendar-filter-reset';
 const live=()=>safeScope(p)&&p.tab==='week'&&states.get(p)===s&&p.accessEpoch===s.accessEpoch;
 const redraw=()=>{s.visible=CALENDAR_PAGE_SIZE;s.filterOpen=false;p.render();p.shadowRoot.querySelector('.calendar-event-filter > summary')?.focus({preventScroll:true})};
 form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();if(!live())return;for(const [,prop] of taskFilters)if(draft[prop]!==undefined)p[prop]=draft[prop];
 s.eventFilter={kind:draft.kind,status:draft.status,scope:draft.scope,source:ids.includes(source.value)?source.value:'',query:search.value.trim().slice(0,120)};s.filterDraft={...s.eventFilter};redraw()});
 reset.addEventListener('click',event=>{event.stopPropagation();if(!live())return;p.filter=p.roomFilter='';p.focusFilter='all';s.eventFilter={source:'',query:''};s.filterDraft={...s.eventFilter};redraw()});
 const cancel=el(p,'button',t('Verwerfen','Discard'));cancel.type='button';cancel.dataset.calendarFilterCancel='true';cancel.addEventListener('click',()=>{if(!live())return;s.filterDraft={...filter};s.filterOpen=false;p.render();p.shadowRoot.querySelector('.calendar-event-filter > summary')?.focus({preventScroll:true})});controls.append(apply,cancel,reset);form.append(controls);box.append(form);
 if(active&&ids.length&&rows){const status=el(p,'small',rows.length===1?t('1 passender Termin','1 matching event'):rows.length+' '+t('passende Termine','matching events'));status.setAttribute('role','status');box.append(status)}
 box.append(el(p,'style',CALENDAR_FILTER_CSS));calendar.append(box)
}
// The list modes reuse the same authorized weekly projection as the inline calendar.
function renderEventViews(p,s,t,calendar,rows,name,week,zone,locale){
 if(!calendar)return;
 const view=['agenda','sources'].includes(s.eventView)?s.eventView:'week';
 if(view==='week')return;
 const list=el(p,'section');list.className='calendar-event-list';list.setAttribute('aria-label',t('Einträge der Woche','Entries this week'));
 const start=new Date(week+'T12:00:00Z');if(!Number.isFinite(start.getTime()))return;
 const days=Array.from({length:7},(_,i)=>new Date(start.getTime()+i*86400000).toISOString().slice(0,10));
 const groups=calendarGroups(rows,days,zone,view),total=groups.reduce((sum,[,items])=>sum+items.length,0);
 const taskRows=(p.data.calendar_rows||p.data.rows||[]).filter(row=>days.includes(row.date)&&calendarTaskProjection(p,row,s.eventFilter));
 const byTaskDay=new Map(days.map(day=>[day,taskRows.filter(row=>row.date===day)]));
 let remaining=s.visible;
 function appendTasks(group,items,withDate=false){
  for(const row of items){
   const item=el(p,'div');item.className='calendar-task-list-row'+(row.done||row.skipped?' is-done':'');
   const status=row.skipped?t('Ausgesetzt','Skipped'):row.done?t('Erledigt','Completed'):t('Offen','Open');
   const when=el(p,'span',(withDate?displayDate(row.date)+' · ':'')+status);when.className='calendar-list-time';
   const copy=el(p,'div');copy.append(el(p,'strong',String(row.name||t('Aufgabe','Task'))));copy.append(el(p,'small',t('Aufgabe','Task')));
   item.append(when,copy);group.append(item);
  }
 }
 if(view==='agenda'){
  const byEventDay=new Map(groups);groups.splice(0,groups.length,...days.filter(day=>byEventDay.has(day)||byTaskDay.get(day).length).map(day=>[day,byEventDay.get(day)||[]]));
 }
 for(const [key,items] of groups){
  if(remaining<=0&&(view!=='agenda'||!byTaskDay.get(key)?.length))continue;
  const group=el(p,'section');group.className='calendar-event-list-group';
  const heading=view==='sources'?name(key):displayDate(key);
  group.append(el(p,'h3',heading));
  for(const {row,day} of items.slice(0,Math.max(0,remaining))){
   const item=el(p,'div');item.className='calendar-event-list-row';item.style.setProperty('--calendar-source',sourceColors[Math.max(0,s.ids.indexOf(row.calendar))%sourceColors.length]);
   const when=el(p,'span',(view==='sources'?displayDate(day)+' · ':'')+timeLabel(row,day,zone,locale,t));when.className='calendar-list-time';
   const copy=el(p,'div');if(isSchool(row))copy.append(schoolTitle(p,t,'strong',row),schoolFacts(p,t,row));else copy.append(el(p,'strong',String(row.summary||t('Termin','Event'))));if(view==='agenda'&&s.ids.length>1&&!isSchool(row))copy.append(el(p,'small',name(row.calendar)));if(row.hide?.length){const mark=el(p,'small',hiddenLabel(p,t,row.hide));mark.className='calendar-hidden-mark';copy.append(mark)}
   if(view==='sources'){const last=eventAgendaDays(row,days,zone).at(-1);if(last&&last!==day)copy.append(el(p,'small',t('Bis ','Through ')+displayDate(last)))}
   item.append(when,copy);openable(p,s,s.ids,row,item,t);group.append(item);remaining--;
  }
  if(view==='agenda')appendTasks(group,byTaskDay.get(key));
  list.append(group)
 }
 if(view==='sources'&&taskRows.length){
  const group=el(p,'section');group.className='calendar-task-list-group';group.append(el(p,'h3',t('Alltagshub · Aufgaben','Alltagshub · Tasks')));
  appendTasks(group,taskRows,true);list.append(group);
 }
 if(!total&&!taskRows.length){const empty=el(p,'p',t('Keine passenden Einträge in dieser Woche.','No matching entries this week.'));empty.setAttribute('role','status');list.append(empty)}
 if(total>s.visible){const more=el(p,'button',t('Weitere Termine','More Events')+' ('+Math.min(s.visible,total)+'/'+total+')');more.type='button';more.dataset.calendarListMore='true';more.addEventListener('click',()=>{if(!permitted(p)||states.get(p)!==s)return;s.visible+=CALENDAR_PAGE_SIZE;p.render();p.shadowRoot.querySelector('[data-calendar-list-more]')?.focus()});list.append(more)}
 calendar.append(list);
}
/** How many calendars this person has chosen. */
export function chosenCalendars(p){return p.hass?.user?.id?record(p).ids.length:0}
function calendarSettingsAnchor(p){if(!safeScope(p))return null;if(p.tab==='settings'&&p.editTab==='ai'&&p.hass?.user?.is_admin&&(!p.data.protected||p.data.settings_unlocked))return p.shadowRoot.querySelector('[data-calendar-source-settings]');if(!p.hass?.user?.is_admin)return p.shadowRoot.querySelector('.device-settings');return null}
function renderCalendarManagement(p,s,t,anchor){
 const week=currentWeek(p),sourceStates=p.platformClient.entityStates('calendar')||{},entities=Object.keys(sourceStates).filter(x=>pattern.test(x)).sort(),valid=calendarSources(s.ids,sourceStates),name=id=>sourceStates[id]?.attributes?.friendly_name||id;
 const admin=!!p.hass?.user?.is_admin,details=el(p,admin?'div':'details'),summary=el(p,'summary');details.className='calendar-settings'+(admin?' calendar-settings-inline':'');if(!admin)details.open=true;
 summary.append(el(p,'span',s.ids.length?t('Kalender verwalten','Manage Calendars'):t('Kalender verbinden','Connect Calendars')));if(s.ids.length){const n=el(p,'span',String(s.ids.length));n.className='count';summary.append(n)}
 if(!admin)details.append(summary);
 else details.append(el(p,'p',t('Wähle bis zu 20 Kalender aus Home Assistant. Lege für jeden Kalender fest, welche Art von Terminen er enthält.','Choose up to 20 Home Assistant calendars. Set the type of events for each calendar.')));
 const options=el(p,'div');options.className='calendar-options';details.append(options);
 const captions={normal:t('Termine','Events'),holiday:t('Feiertage','Holidays'),break:t('Ferien','School Breaks'),birthday:t('Geburtstage','Birthdays'),absence:t('Abwesenheiten','Absences')};
 if(!entities.length&&!s.ids.length)options.append(el(p,'small',t('Keine Kalender in Home Assistant.','No calendars in Home Assistant.')));
 const guide=el(p,'details');guide.className='connect-guide-way';guide.open=!entities.length;guide.append(el(p,'summary',t('Apple, Google oder einen anderen Kalender verbinden','Connect Apple, Google or Another Calendar')),connectHelp(p,t,false));details.append(guide);
 for(const id of [...new Set([...entities,...s.ids])].sort()){
  const row=el(p,'div');row.className='calendar-option';row.style.setProperty('--calendar-source',sourceColors[Math.max(0,s.ids.indexOf(id))%sourceColors.length]);
  const label=el(p,'label'),input=el(p,'input');input.type='checkbox';input.dataset.nativeCalendar=id;input.checked=s.ids.includes(id);input.disabled=!input.checked&&s.ids.length>=MAX_CALENDAR_SOURCES;
  input.addEventListener('change',()=>{s.ids=cleanSelection(input.checked?[...s.ids,id]:s.ids.filter(x=>x!==id));s.kinds=cleanCalendarKinds(s.kinds,s.ids);clear(s);s.week=week;persist(s);p.render()});
  const available=valid.includes(id)||entities.includes(id)&&sourceStates[id]?.state!=='unavailable'&&sourceStates[id]?.state!=='unknown';
  label.append(input,el(p,'span',name(id)+(available?'':' · '+t('Nicht verfügbar','Unavailable'))));row.append(label);
  if(input.checked){const select=el(p,'select');select.dataset.calendarKind=id;select.setAttribute('aria-label',t('Art von ','Type of ')+name(id));for(const kind of calendarKinds){const o=el(p,'option',captions[kind]);o.value=kind;select.append(o)}select.value=s.kinds[id]||'normal';select.addEventListener('change',()=>{s.kinds=cleanCalendarKinds({...s.kinds,[id]:select.value},s.ids);persist(s);p.render()});row.append(select)}
  options.append(row)
 }
 if(s.ids.length){
  const dash=el(p,'label'),show=el(p,'input');dash.className='checkline setting-switch calendar-dashboard-switch';show.type='checkbox';show.setAttribute('role','switch');show.dataset.calendarDashboard='true';show.checked=s.dashboard;show.addEventListener('change',()=>{s.dashboard=show.checked;persist(s);p.render()});dash.append(show,el(p,'span',t('Auf der Startseite zeigen','Show on Today')));details.append(dash);
 }

 const hint=el(p,'p',t('Die Auswahl gilt für dein persönliches Konto. Kalender werden in der Kalenderansicht aktualisiert.','The selection applies to your personal account. Calendars refresh in the calendar view.'));details.append(hint);
 if(!p.demoActive)details.append(privacyManager(p,t));
 if(!p.hass?.user?.is_admin)renderRegionalSetup(p,t,details);
 anchor.append(details)
}
function openCalendarSettings(p){
 if(!safeScope(p)||p.busy||p.activeDialog||p.hasActiveEditor?.())return;
 if(p.hass?.user?.is_admin){p.settingOpen=[...new Set([...(p.settingOpen||[]),'calendar-link'])];p.openSettings('edit-ai');const group=p.shadowRoot.querySelector('[data-settings-group="calendar-link"]');if(group){group.open=true;group.scrollIntoView({block:'nearest'});group.querySelector(':scope > summary')?.focus({preventScroll:true})}}
 else p.openDeviceSettings?.();
}
function renderCalendar(p,s,t){
 const week=currentWeek(p);
 if(!week||!p.shadowRoot.querySelector('main'))return;
 if(s.week!==week)turnTo(s,week);
 s.view='week';
 const entities=Object.keys(p.platformClient.entityStates('calendar')||{}).filter(x=>pattern.test(x)).sort();
 const valid=calendarSources(s.ids,p.platformClient.entityStates('calendar')),sourceKey=JSON.stringify(valid);
 if(s.sourceKey!==sourceKey){clear(s);s.week=week;s.sourceKey=sourceKey}
 observeCalendarConnection(s,p.platformClient);
 if(s.expires&&Date.now()>=s.expires)s.stale=true;
 const main=p.shadowRoot.querySelector('main'),grid=main.querySelector('.week-grid'),calendar=main.querySelector('section.calendar');
 const sourceStates=p.platformClient.entityStates('calendar'),name=id=>id===SCHOOL?t('Stundenplan','Timetable'):sourceStates[id]?.attributes?.friendly_name||id;
 // Everyday calendar controls remain compact; source configuration lives in settings.
 const section=el(p,'section');section.className='native-calendar-overlay calendar-manage';
 const tools=el(p,'div');tools.className='calendar-quick-tools';
 const manage=el(p,'button');manage.className='calendar-refresh-icon';const manageLabel=t('Kalender verwalten','Calendar Settings');manage.setAttribute('aria-label',manageLabel);manage.title=manageLabel;manage.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 15h8M8 18h5"/></svg>';manage.type='button';manage.dataset.calendarManage='true';manage.disabled=!!(p.busy||p.activeDialog||p.hasActiveEditor?.());manage.addEventListener('click',e=>{e.stopPropagation();openCalendarSettings(p)});tools.append(manage);
 if(s.ids.length){const reload=el(p,'button');reload.className='calendar-refresh-icon';const refreshLabel=s.busy?t('Wird geladen …','Loading …'):t('Aktualisieren','Refresh');reload.setAttribute('aria-label',refreshLabel);reload.title=refreshLabel;reload.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/></svg>';reload.type='button';reload.dataset.calendarLoad='true';reload.disabled=s.offline||s.busy||!valid.length;reload.addEventListener('click',()=>load(p,s));tools.append(reload)}
 // Refresh and calendar settings live in one ellipsis menu so the title row stays calm.
 {const menu=el(p,'details');menu.className='calendar-more-menu';const sum=el(p,'summary');const moreLabel=t('Weitere Aktionen','More Actions');sum.setAttribute('aria-label',moreLabel);sum.title=moreLabel;sum.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
  const list=el(p,'div');list.className='calendar-more-list';
  for(const b of [...tools.querySelectorAll(':scope>.calendar-refresh-icon')].reverse()){const label=el(p,'span',b.getAttribute('aria-label')||b.title);b.append(label);b.removeAttribute('title');list.append(b)}
  menu.append(sum,list);menu.addEventListener('click',e=>{if(e.target.closest('.calendar-more-list button'))menu.open=false});tools.append(menu);}
 const header=calendar?.querySelector('.calendar-top');
 if(header){tools.style.marginBlock='0';tools.style.marginInlineStart='auto';header.append(tools);tools.style.justifyContent='flex-end';tools.style.flex='0 0 auto';tools.style.alignSelf='center';tools.style.flexWrap='wrap';}else calendar?.append(tools);
 if(s.eventFilter?.source&&!valid.includes(s.eventFilter.source)){s.eventFilter={...s.eventFilter,source:''};s.filterDraft={...s.eventFilter}}
 const advanced=calendar&&renderCalendarPlanner(p,s,t,calendar,grid,valid,name);
 const shownDays=[...new Set([...(main.querySelectorAll('.calendar-date[data-id]'))].map(x=>x.dataset.id).concat([...main.querySelectorAll('.week-grid [data-agenda-date]')].map(x=>x.dataset.agendaDate)))].sort();
 const school=advanced?[]:schoolRows(p,t,shownDays,p.platformClient.timeZone(),s.eventFilter,s.events),filtered=sortEvents([...calendarProjection(p,s.events,s.eventFilter,valid),...school]);
 const tabs=calendar?.querySelector('.calendar-planner-tabs');
 if(tabs){
  const toolbar=el(p,'div');toolbar.className='calendar-view-toolbar';
  toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label',t('Terminansicht und Filter','Event view and filters'));
  calendar.prepend(toolbar);tabs.classList.add('calendar-event-views');toolbar.append(tabs);
  renderEventFilter(p,s,t,toolbar,valid,advanced?null:filtered,name);
  // Only Week, Month and List stay in the switcher. Further views move into the filter unless one is active.
  const filterBox=toolbar.querySelector(':scope>.calendar-event-filter');
  const extra=[...tabs.querySelectorAll(':scope>[data-calendar-event-view="sources"]')].filter(b=>b.getAttribute('aria-pressed')!=='true');
  const fam=tabs.querySelector(':scope>.calendar-family-menu'),famActive=!!fam?.querySelector('[aria-pressed="true"]');
  if(filterBox&&(extra.length||fam&&!famActive)){
   const more=el(p,'div');more.className='calendar-more-views';more.append(el(p,'strong',t('Weitere Ansichten','More Views')));
   const row=el(p,'div');row.className='calendar-more-row';
   for(const b of extra){b.querySelector('.calendar-label-short')?.remove();b.querySelector('svg')?.remove();b.removeAttribute('title');row.append(b)}
   if(fam&&!famActive){for(const b of fam.querySelectorAll(':scope>div>button'))row.append(b);fam.remove()}
   more.append(row);filterBox.querySelector(':scope>summary')?.after(more);
  }
  // The filter stands in the same switcher as its last field.
  if(filterBox)toolbar.style.setProperty('--fields',String(tabs.querySelectorAll(':scope>button').length+1));
  // An open family planning view shows its sibling views as one row below the switcher.
  if(famActive){
   const row=el(p,'div');row.className='calendar-family-row';row.setAttribute('role','group');row.setAttribute('aria-label',t('Familienplanung','Family Planning'));
   row.append(...fam.querySelectorAll(':scope>div>button'));fam.remove();toolbar.after(row);
  }
 }
 // One heading and one view switch position in every calendar mode.
 // Embedded demo views without a heading retain the same controls in the planner.
 const title=main.querySelector('.calendar-pageintro>div:first-child');
 if(title&&calendar){
  const actions=advanced?calendar.querySelector('.month-tools'):el(p,'div');
  if(actions){if(!advanced){if(!p.readOnlySample)actions.append(addEventButton(p,s,t,valid));actions.append(tools)}title.parentElement.classList.add('calendar-with-title-tools');title.classList.add('calendar-title-actions');actions.classList.add('calendar-title-tools');title.append(actions)}
 }
 if(advanced)return;
 if(p.data.calendar_loading&&Date.now()-p.data.calendar_loading>=SLOW-50&&calendar){const line=el(p,'p',t('Aufgaben werden geladen','Loading tasks'));line.className='calendar-status';line.setAttribute('role','status');calendar.append(line)}
 // Problems only: a quiet line under the week strip.
 let problem='';
 if(s.offline)problem=s.events?t('Offline · zuletzt geladene Termine','Offline · last loaded events'):t('Offline · Termine nicht verfügbar','Offline · events unavailable');
 else if(s.error)problem=s.events?t('Aktualisierung fehlgeschlagen · zuletzt geladene Termine','Refresh failed · last loaded events'):t('Termine konnten nicht geladen werden','Events could not be loaded');
 else if(s.failed.length)problem=t('Nicht verfügbar: ','Unavailable: ')+s.failed.map(name).join(', ');
 if(problem&&calendar){const retry=el(p,'button',t('Erneut versuchen','Retry'));retry.type='button';retry.disabled=s.busy||s.offline;retry.addEventListener('click',()=>{if(!permitted(p)||states.get(p)!==s)return;s.expires=1;load(p,s)});calendar.append(retry);const status=el(p,'p',problem);status.className='calendar-status';status.setAttribute('role','status');calendar.append(status)}


 const cards=[...main.querySelectorAll('.week-grid [data-agenda-date]')],days=cards.map(x=>x.dataset.agendaDate),zone=p.platformClient.timeZone(),locale=t('de-DE','en-GB');
 const byDay=new Map(cards.map(x=>[x.dataset.agendaDate,x]));
 const listMode=['agenda','sources'].includes(s.eventView);
 renderEventViews(p,s,t,calendar,filtered,name,week,zone,locale);
 const allDays=[...main.querySelectorAll('.calendar-date[data-id]')].map(x=>x.dataset.id),counts=new Map(),visibleDays=new Set(days),mapped=[],projectionDays=[...new Set([...allDays,...days])];
 for(const row of filtered)for(const day of eventAgendaDays(row,projectionDays,zone)){counts.set(day,(counts.get(day)||0)+1);if(visibleDays.has(day))mapped.push({row,day});}
 for(const dateButton of main.querySelectorAll('.calendar-date[data-id]')){const count=counts.get(dateButton.dataset.id)||0;if(!count)continue;const mark=el(p,'i');mark.className='date-mark is-event calendar-event-count';mark.dataset.count=String(count);mark.setAttribute('aria-hidden','true');(dateButton.querySelector('.date-marks')||dateButton).append(mark);dateButton.setAttribute('aria-label',(dateButton.getAttribute('aria-label')||dateButton.dataset.id)+', '+count+' '+(count===1?t('Termin','event'):t('Termine','events')));}
 if(!s.stale&&!s.busy&&!s.error&&!s.offline&&!s.failed.length&&valid.length===s.ids.length&&Array.isArray(s.events)&&calendar){
  const conflicts=calendarConflicts(filtered.filter(x=>!isSchool(x)||['parents','other'].includes(x.kind)),projectionDays,zone);
  if(conflicts.length){const box=el(p,'details');box.className='calendar-conflicts';box.append(el(p,'summary',(conflicts.length===20?'20+':String(conflicts.length))+' '+t(conflicts.length===1?'Überschneidung':'Überschneidungen',conflicts.length===1?'overlap':'overlaps')));
   for(const c of conflicts){const row=el(p,'div');row.className='calendar-conflict-row';row.append(el(p,'strong',String(c.first.summary||t('Termin','Event'))+' / '+String(c.second.summary||t('Termin','Event'))),el(p,'small',eventTime(c.first,locale,zone)+' · '+eventTime(c.second,locale,zone)));box.append(row)}calendar.append(box)}
 }
 const special=specialCalendarDays(listMode?[]:filtered,days,zone,s.kinds);
 for(const row of school)if(row.off){if(!listMode)for(const day of eventAgendaDays(row,days,zone)){if(!special.has(day))special.set(day,[]);special.get(day).push({kind:'break',row})}for(const day of eventAgendaDays(row,allDays,zone))main.querySelector('.calendar-date[data-id="'+day+'"]')?.classList.add('has-break')}
 for(const [day,entries] of special){const card=byDay.get(day);if(!card)continue;const banner=el(p,'div');banner.className='calendar-special-days';const labels={holiday:t('Feiertag','Holiday'),break:t('Ferien','School break'),birthday:t('Geburtstag','Birthday'),absence:t('Abwesend','Away')};for(const {kind,row} of entries.slice(0,10)){if(isSchool(row)){banner.append(schoolDay(p,t,row));continue}const item=el(p,'div');item.dataset.kind=kind;item.append(el(p,'b',labels[kind]),el(p,'span',String(row.summary||'')));banner.append(item)}card.querySelector('.day-heading')?.after(banner)}
 mapped.sort((a,b)=>a.day.localeCompare(b.day)||Number(b.row.start.length===10)-Number(a.row.start.length===10)||(Date.parse(a.row.start)-Date.parse(b.row.start)));
 const multiple=s.ids.length>1;
 const ordinary=mapped.filter(({row,day})=>!special.get(day)?.some(x=>x.row===row));
 for(const {row,day} of (listMode?[]:calendarPage(ordinary,s.visible))){
  const card=byDay.get(day);if(!card||special.get(day)?.some(x=>x.row===row))continue;
  let group=card.querySelector('.daily-appointments');if(!group){group=el(p,'div');group.className='daily-appointments';(card.querySelector('.calendar-special-days')||card.querySelector('.day-heading'))?.after(group)}
  const item=el(p,'div');item.className='calendar-event';item.style.setProperty('--calendar-source',sourceColors[Math.max(0,s.ids.indexOf(row.calendar))%sourceColors.length]);
  const time=el(p,'span',timeLabel(row,day,zone,locale,t));time.className='event-time';const copy=el(p,'div');copy.className='event-copy';if(isSchool(row))copy.append(schoolTitle(p,t,'strong',row),schoolFacts(p,t,row));else copy.append(el(p,'strong',typeof row.summary==='string'&&row.summary?row.summary:t('Termin','Event')));if(multiple&&!isSchool(row))copy.append(el(p,'small',name(row.calendar)));
  item.append(time,copy);openable(p,s,valid,row,item,t);group.append(item);
 }
 if(p.data.preferences?.meals_enabled!==false&&!s.eventFilter?.kind&&!s.eventFilter?.scope){
  for(const meal of p.data.calendar_meals||[]){
   const card=byDay.get(meal.date);if(!card)continue;
   let group=card.querySelector('.daily-meals');if(!group){group=el(p,'div');group.className='daily-meals';(card.querySelector('.daily-appointments')||card.querySelector('.calendar-special-days')||card.querySelector('.day-heading'))?.after(group)}
   const item=el(p,'div');item.className='agenda-meal';const slot=el(p,'span',new Map(p.mealSlots?.()||[]).get(meal.slot)||t('Mahlzeit','Meal'));slot.className='event-time';const copy=el(p,'div');copy.className='event-copy';copy.append(el(p,'strong',String(meal.title||'')));item.append(slot,copy);group.append(item)
  }
 }
 for(const card of cards){if(card.querySelector('.daily-appointments,.daily-meals,.calendar-special-days')){card.querySelector('.empty-day')?.remove();card.classList.remove('day-card-empty')}}
 if(listMode)for(const card of cards)if(card.classList.contains('day-card-empty'))card.hidden=true;
 if(!listMode&&ordinary.length>s.visible&&grid){const more=el(p,'button',t('Weitere Termine','More Events')+' ('+Math.min(s.visible,ordinary.length)+'/'+ordinary.length+')');more.type='button';more.dataset.calendarMore='true';more.className='calendar-more';more.addEventListener('click',e=>{e.stopPropagation();s.visible+=CALENDAR_PAGE_SIZE;p.render();p.shadowRoot.querySelector('[data-calendar-more]')?.focus()});grid.after(more)}
 if(!listMode&&!cards.length&&filtered.length){const list=el(p,'div');for(const row of calendarPage(filtered,s.visible)){const item=el(p,'div');item.className='calendar-event';item.append(el(p,'strong',String(row.summary||t('Termin','Event'))),el(p,'small',eventTime(row,locale,zone)+' · '+name(row.calendar)));list.append(item)}section.prepend(list)}
 if(section.childElementCount)main.append(section);
 if(!s.open&&!p.busy&&!p.hasActiveEditor()&&valid.length&&calendarRefreshDue(s))queueMicrotask(()=>{if(p.isConnected&&permitted(p)&&states.get(p)===s&&s.week===currentWeek(p)&&!s.open&&!p.busy&&!p.activeDialog&&!p.hasActiveEditor()&&calendarRefreshDue(s))load(p,s)});
}

function prepareDashboard(p,s){
 s.open=false;const week=currentWeek(p),valid=calendarSources(s.ids,p.platformClient.entityStates('calendar')),sourceKey=JSON.stringify(valid);
 if(s.sourceKey!==sourceKey){clear(s);s.week=week;s.sourceKey=sourceKey}else if(s.week!==week)turnTo(s,week);
 observeCalendarConnection(s,p.platformClient);
 if(s.expires&&Date.now()>=s.expires)s.stale=true;
 if(week&&valid.length&&!p.busy&&!p.hasActiveEditor()&&calendarRefreshDue(s))queueMicrotask(()=>{
  if(p.isConnected&&permitted(p)&&dashboardAllowed(p,s)&&states.get(p)===s&&!p.busy&&!p.activeDialog&&!p.hasActiveEditor()&&calendarRefreshDue(s))load(p,s)
 });
}
export function calendarTimeline(rows,day,zone,now=Date.now()){
 const eligible=sortEvents(rows||[]).filter(row=>eventAgendaDays(row,[day],zone).length);
 const valid=eligible.filter(row=>row.start.length!==10&&Number.isFinite(Date.parse(row.start))&&Date.parse(row.end)>Date.parse(row.start));
 const ongoing=valid.find(row=>Date.parse(row.start)<=now&&Date.parse(row.end)>now);
 const next=valid.find(row=>Date.parse(row.start)>now);
 const allDay=eligible.find(row=>row.start.length===10);
 const summary=row=>row?{title:String(row.summary||''),start:row.start,end:row.end,allDay:row.start.length===10}:null;
 const active=valid.filter(row=>Date.parse(row.start)<=now&&Date.parse(row.end)>now),upcoming=valid.filter(row=>Date.parse(row.start)>now),allDays=eligible.filter(row=>row.start.length===10);
 const entries=[...active.map(row=>({...summary(row),status:'ongoing'})),...upcoming.map(row=>({...summary(row),status:'upcoming'})),...allDays.map(row=>({...summary(row),status:'all-day'}))].slice(0,3);
 return {count:eligible.length,ongoing:summary(ongoing),next:summary(next||(!ongoing&&allDay)),allDayCount:allDays.length,entries};
}
function dashboardPreview(p){
 const s=record(p),day=p.data?.today,zone=p.platformClient.timeZone(),valid=calendarSources(s.ids,p.platformClient.entityStates('calendar'));
 if(!safeScope(p)||!dashboardAllowed(p,s)||s.accessEpoch!==p.accessEpoch||s.week!==p.data?.week||s.sourceKey!==JSON.stringify(valid)||!Array.isArray(s.events)||!day)return null;
 const stale=s.stale||s.busy||s.error||!p.platformClient.isOnline()||!!s.failed.length;
 const result=calendarTimeline(s.events,day,zone);return {...result,ongoing:stale?null:result.ongoing,stale,lastSync:s.lastSync||0};
}

// Regional public calendars are independent from the authorized native calendars.
const regionalStates=new WeakMap();
const regions=[['BW','Baden-Württemberg'],['BY','Bayern'],['BE','Berlin'],['BB','Brandenburg'],['HB','Bremen'],['HH','Hamburg'],['HE','Hessen'],['MV','Mecklenburg-Vorpommern'],['NI','Niedersachsen'],['NW','Nordrhein-Westfalen'],['RP','Rheinland-Pfalz'],['SL','Saarland'],['SN','Sachsen'],['ST','Sachsen-Anhalt'],['SH','Schleswig-Holstein'],['TH','Thüringen']];
export function regionalOptions(value){
 const region=holidayRegions(regions).some(([code])=>code===value?.region)?value.region:'';
 return {region,school:!!region&&value?.school===true,public:!!region&&value?.public===true};
}
export function readRegionalOptions(p){
 const pr=p?.data?.preferences||{};
 return regionalOptions({region:pr.holiday_region,school:pr.holiday_school===true,public:pr.holiday_public===true});
}
export function regionName(code){return holidayRegions(regions).find(([c])=>c===code)?.[1]||''}
function regionState(p){
 const user=key(p),epoch=p.accessEpoch,options=readRegionalOptions(p),optionsKey=JSON.stringify(options),old=regionalStates.get(p);
 if(old?.user===user&&old.epoch===epoch&&old.optionsKey===optionsKey)return old;
 const state={user,epoch,options,optionsKey,week:'',entries:{},weeks:new Map()};regionalStates.set(p,state);return state;
}
function regionalAllowed(p){return safeScope(p)&&['week','dashboard'].includes(p.tab)}
function regionalWeek(p){return currentWeek(p)}
export function regionalDays(rows,days){
 const result=new Map();
 for(const row of rows||[]){
  if(!['break','holiday'].includes(row.kind)||typeof row.summary!=='string'||typeof row.start!=='string'||typeof row.end!=='string'||row.start.length!==10||row.end.length!==10)continue;
  for(const day of days)if(row.start<=day&&day<row.end){
   if(!result.has(day))result.set(day,[]);
   if(!result.get(day).some(x=>x.kind===row.kind&&x.summary===row.summary))result.get(day).push(row)
  }
 }
 return result;
}
function cleanRegionalRows(rows){return (Array.isArray(rows)?rows:[]).filter(x=>x&&['break','holiday'].includes(x.kind)&&typeof x.summary==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.start)&&/^\d{4}-\d{2}-\d{2}$/.test(x.end)&&x.start<x.end).slice(0,300)}
const SLOW=700;
async function loadRegional(p,s,kind,week){
 if(!regionalAllowed(p)||regionalStates.get(p)!==s||!p.isConnected||!p.platformClient.isOnline()||p.activeDialog||p.busy||!s.options[kind]||s.week!==week||regionalWeek(p)!==week)return;
 const existing=s.entries[kind],now=Date.now();
 if(existing?.busy||existing?.expires>now)return;
 const region=s.options.region,entries=s.entries,request={busy:true,since:now,tries:existing?.tries||0,expires:0,rows:existing?.rows||[],upcoming:existing?.upcoming||[]};entries[kind]=request;setTimeout(()=>{if(request.busy&&valid())drawSoon(p)},SLOW);
 const scope=p.platformClient.requestScope();
 const valid=()=>regionalAllowed(p)&&regionalStates.get(p)===s&&p.isConnected&&p.accessEpoch===s.epoch&&p.platformClient.requestScope()===scope&&s.options.region===region&&s.options[kind]&&s.weeks.get(week)===entries&&entries[kind]===request&&s.week===week&&regionalWeek(p)===week;
 const kept=()=>regionalStates.get(p)===s&&p.accessEpoch===s.epoch&&p.platformClient.requestScope()===scope&&entries[kind]===request;
 try{
  const result=await p.request('calendar_read',{mode:'regional_holidays',kind,region,week,consent:true});
  // Kept for exactly this week, also when somebody has turned the page meanwhile. Shown only while the week is open.
  if(!kept())return;
  if(result?.week!==week||result.region!==region||result.kind!==kind||!Array.isArray(result.events))throw Error('Invalid holiday response');
  request.rows=cleanRegionalRows(result.events);request.upcoming=cleanRegionalRows(result.upcoming).slice(0,3);request.known=true;request.tries=0;request.expires=Date.now()+86400000;
 }catch(error){if(kept()){
  // Busy is not a failure: another request is just running. Three short tries, then it counts as one.
  if(error?.code==='busy'&&request.tries<3){request.tries++;request.wait=true;const wait=1200*request.tries;request.expires=Date.now()+wait;setTimeout(()=>{if(valid())loadRegional(p,s,kind,week)},wait+20)}
  else{request.error=true;request.tries=0;request.expires=Date.now()+60000}}}
 finally{request.busy=false;if(valid())drawSoon(p)}
}
function shortDate(day,locale){return new Date(day+'T12:00:00Z').toLocaleDateString(locale,{timeZone:'UTC',day:'numeric',month:'short'})}
function lastDay(row){const d=new Date(row.end+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10)}
function renderRegional(p,t){
 if(!regionalAllowed(p)||p.activeDialog)return;
 const s=regionState(p),week=regionalWeek(p),main=p.shadowRoot.querySelector('main');
 if(!week||!main)return;
 if(s.week!==week){s.week=week;s.entries=s.weeks.get(week)||{};s.weeks.delete(week);s.weeks.set(week,s.entries);while(s.weeks.size>12)s.weeks.delete(s.weeks.keys().next().value)}
 const kinds=['school','public'].filter(k=>s.options[k]);if(!kinds.length)return;
 const locale=t('de-DE','en-GB');
 const days=Array.from({length:7},(_,i)=>{const d=new Date(week+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+i);return d.toISOString().slice(0,10)});
 const rows=kinds.flatMap(k=>s.entries[k]?.rows||[]);
 const mapped=regionalDays(rows,p.tab==='dashboard'?[p.data.today]:days);
 const labels={break:t('Ferien','School break'),holiday:t('Feiertag','Holiday')};
 const section=el(p,'section');section.className='regional-holidays';
 if(p.tab==='week'){
  for(const [day,entries] of mapped){
   const button=main.querySelector('.calendar-date[data-id="'+day+'"]');
   if(button){button.classList.add(entries.some(x=>x.kind==='holiday')?'has-holiday':'has-break');button.title=entries.map(x=>x.summary).join(' · ');button.setAttribute('aria-label',(button.getAttribute('aria-label')||day)+', '+entries.map(x=>labels[x.kind]+' '+x.summary).join(', '))}
   const card=main.querySelector('[data-agenda-date="'+day+'"]');
   const holidays=entries.filter(x=>x.kind==='holiday');if(card&&holidays.length){const banner=el(p,'div');banner.className='calendar-special-days regional-holiday-banner';for(const row of holidays){const item=el(p,'div');item.dataset.kind=row.kind;item.append(el(p,'b',labels[row.kind]),el(p,'span',row.summary));banner.append(item)}card.querySelector('.day-heading')?.after(banner);card.querySelector('.empty-day')?.remove();card.classList.remove('day-card-empty')}
  }
  const seen=new Set(),weekRows=[];for(const row of rows.sort((a,b)=>a.start.localeCompare(b.start)))if(row.start<=days[6]&&row.end>days[0]&&!seen.has(row.kind+row.summary+row.start)){seen.add(row.kind+row.summary+row.start);weekRows.push(row)}
  for(const row of weekRows){const chip=el(p,'div');chip.className='regional-holiday-row';chip.dataset.kind=row.kind;const range=row.kind==='break'?t('bis ','until ')+shortDate(lastDay(row),locale):shortDate(row.start,locale);chip.append(el(p,'b',labels[row.kind]),el(p,'span',row.summary),el(p,'small',range));section.append(chip)}
  if(!weekRows.length){
   const next=kinds.map(k=>(s.entries[k]?.upcoming||[])[0]).filter(Boolean).sort((a,b)=>a.start.localeCompare(b.start));
   for(const row of next){const chip=el(p,'div');chip.className='regional-holiday-row regional-holiday-next';chip.dataset.kind=row.kind;chip.append(el(p,'b',row.kind==='break'?t('Nächste Ferien','Next Break'):t('Nächster Feiertag','Next Holiday')),el(p,'span',row.summary),el(p,'small',(row.kind==='break'?t('ab ','from '):'')+shortDate(row.start,locale)));section.append(chip)}
  }
  // Nothing found, not known yet and not reachable are three different things. The tasks and events never wait for this.
  const only=kinds.length===1&&kinds[0]==='public',failed=kinds.filter(k=>s.entries[k]?.error||!s.entries[k]?.known&&!p.platformClient.isOnline());
  if(failed.length){const line=el(p,'p',only?t('Feiertage konnten nicht geladen werden','Holidays could not be loaded'):t('Ferien konnten nicht geladen werden','School breaks could not be loaded'));line.className='regional-note';line.setAttribute('role','status');
   if(p.platformClient.isOnline()){const again=el(p,'button',t('Erneut versuchen','Retry'));again.type='button';again.dataset.regionalRetry='true';again.addEventListener('click',()=>{for(const k of failed)if(s.entries[k])s.entries[k].expires=0;for(const k of failed)loadRegional(p,s,k,week);p.render()});line.append(again)}section.append(line)}
  else if(kinds.some(k=>(s.entries[k]?.busy||s.entries[k]?.wait)&&!s.entries[k].known&&Date.now()-s.entries[k].since>=SLOW-50||s.entries[k]?.wait)){const line=el(p,'p',only?t('Feiertage werden geladen','Loading holidays'):t('Ferien werden geladen','Loading school breaks'));line.className='regional-note';line.setAttribute('role','status');section.append(line)}
  const calendar=main.querySelector('section.calendar');if(section.children.length&&calendar){
   section.classList.add('regional-holidays-compact');
   section.append(el(p,'style',`:host main .regional-holidays-compact:not(#x){display:grid;gap:4px;margin:6px 0;padding:0;background:transparent;border:0;box-shadow:none}:host main .regional-holidays-compact .regional-holiday-row:not(#x){display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;align-items:center;padding:6px 8px;margin:0;border-radius:8px;background:var(--soft);min-width:0}:host main .regional-holidays-compact .regional-holiday-row>b{grid-column:1/-1;font-size:11px;color:var(--muted);font-weight:500}:host main .regional-holidays-compact .regional-holiday-row>span{min-width:0;overflow-wrap:anywhere;font-size:13px}:host main .regional-holidays-compact .regional-holiday-row>small{white-space:nowrap;font-size:12px}`));
   (calendar.querySelector('.calendar-foot')||calendar.querySelector('.calendar-strip'))?.after(section);
  }
 }else if(mapped.size){
  section.append(el(p,'h2',t('Heute','Today')));
  for(const [,entries] of mapped)for(const row of entries){const chip=el(p,'div');chip.className='regional-holiday-row';chip.dataset.kind=row.kind;chip.append(el(p,'b',labels[row.kind]),el(p,'span',row.summary));section.append(chip)}
  main.append(section);
 }
 for(const kind of kinds)if(!s.entries[kind]?.busy&&(!s.entries[kind]||s.entries[kind].expires<=Date.now()))queueMicrotask(()=>loadRegional(p,s,kind,week));
}
function renderRegionalSetup(p,t,details){
 const options=readRegionalOptions(p),row=el(p,'div');row.className='calendar-regional-setup';
 const text=el(p,'div');text.append(el(p,'strong',t('Ferien & Feiertage','School Breaks & Holidays')),el(p,'small',options.region?regionName(options.region)+' · '+[options.school&&t('Ferien','Breaks'),options.public&&t('Feiertage','Holidays')].filter(Boolean).join(', ')||regionName(options.region):t('Aus','Off')));row.append(text);
 if(p.hass?.user?.is_admin){const edit=el(p,'button',options.region?t('Ändern','Change'):t('Einrichten','Set Up'));edit.type='button';edit.dataset.regionalSettings='true';edit.addEventListener('click',()=>{showSettingsGroup(p,'calendar');p.settingsReturnTab='week';p.openSettings?.('edit-general')});row.append(edit)}
 details.append(row);
 if(options.region){const source=el(p,'a','OpenHolidays · ODbL');source.className='regional-source';source.href='https://www.openholidaysapi.org/';source.target='_blank';source.rel='noopener noreferrer';details.append(source)}
}

// Turning a page shows the new week in the same moment: the days, what is known about them, and the rest as soon as it is here.
// Taps in quick succession are all counted, only the week somebody stops at is loaded.
const turning=new WeakMap(),WEEK_KEYS=['calendar_week','calendar_rows','calendar_mode','calendar_recorded','calendar_meals'];
const shift=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
function weekRecord(p){const id=p.platformClient.requestScope()+':'+p.accessEpoch;let r=turning.get(p);if(r?.id!==id){r={id,weeks:new Map(),running:false};turning.set(p,r)}return r}
function openWeek(p,data,week){
 const r=weekRecord(p),kept=r.weeks.get(week),bare={calendar_week:week,calendar_rows:week===data.week?data.rows||[]:[],calendar_mode:week===data.week?'current':week<data.week?'history':'preview',calendar_recorded:true,calendar_meals:[],calendar_loading:week!==data.week&&Date.now()};
 return {...data,...(kept?.revision===data.revision&&kept.today===data.today?{...kept.part,calendar_loading:false}:bare)};
}
export function keepWeek(p,data){
 if(!data?.calendar_week||!data.week||data.access?.restricted)return data;const r=weekRecord(p),wanted=p.weekStart||data.week;
 r.weeks.delete(data.calendar_week);r.weeks.set(data.calendar_week,{revision:data.revision,today:data.today,part:Object.fromEntries(WEEK_KEYS.filter(k=>k in data).map(k=>[k,data[k]]))});while(r.weeks.size>8)r.weeks.delete(r.weeks.keys().next().value);
 return wanted===data.calendar_week?data:openWeek(p,data,wanted);
}
export function turnWeek(p,action){
 const d=p.data,now=d?.week;if(!now||p.tab!=='week'||p.demoActive||p.accessGate||p.accessAdmin||p.accessPersonal||p.activeDialog||d.access?.restricted||!p.platformClient.isOnline())return false;
 const view=d.calendar_week||now,to=action==='week-today'?now:shift(view,action==='week-prev'?-7:7);if(to<shift(now,-84)||to>shift(now,84))return true;
 if(to===view&&action!=='week-today')return true;
 p.weekStart=to===now?null:to;p.selectedDay=action==='week-today'?d.today:null;p.data=openWeek(p,d,to);p.render();if(p.data.calendar_loading)setTimeout(()=>{if(p.isConnected&&p.tab==='week'&&p.data?.calendar_loading)drawSoon(p)},SLOW);void follow(p);return true;
}
async function follow(p){
 const r=weekRecord(p);if(r.running)return;r.running=true;const mine=()=>p.isConnected&&turning.get(p)===r&&p.tab==='week'&&!p.demoActive;
 try{for(let i=0;i<40&&mine();i++){
  // Whatever runs already finishes first, a save above all.
  for(let n=0;n<200&&p.busy&&mine();n++)await new Promise(ok=>setTimeout(ok,25));
  if(!mine()||p.busy)return;const wanted=p.weekStart;await p.load();
  if(wanted===p.weekStart)break;
  if(wanted&&!p.weekStart&&p.error){
   // Not loaded. A week that is known stays open, one that was turned to meanwhile gets its own try, otherwise it goes back to this week.
   const shown=p.data?.calendar_week;if(shown===p.data?.week)break;if(shown!==wanted){p.weekStart=shown;continue}if(!p.data.calendar_loading)p.weekStart=shown;break;
  }
 }}finally{r.running=false;if(p.isConnected&&turning.get(p)===r&&p.data?.calendar_loading&&!p.weekStart){p.data=openWeek(p,p.data,p.data.week);p.render()}}
}

export function installCalendarUI(Panel,locale){
 const baseEditor=Panel.prototype.hasActiveEditor;Panel.prototype.hasActiveEditor=function(){return calendarPlannerHasDraft(this)||baseEditor.call(this)};
 Panel.prototype.calendarSelection=function(){return safeScope(this)?calendarSources(record(this).ids,this.platformClient.entityStates('calendar')):[]};
 Panel.prototype.turnWeek=function(action){return turnWeek(this,action)};
 Panel.prototype.keepWeek=function(data){return keepWeek(this,data)};
 Panel.prototype.calendarTodayPreview=function(){return dashboardPreview(this)};
 Panel.prototype.setCalendarSelection=function(ids,dashboard,people=null){const s=record(this);if(people&&this.dashboardLayout)this.dashboardLayout={...this.dashboardLayout,calendars:{...this.dashboardLayout.calendars,people:{...this.dashboardLayout.calendars?.people,...people}}};s.ids=cleanSelection(ids);s.kinds=cleanCalendarKinds(s.kinds,s.ids);s.dashboard=dashboard===true;clear(s);s.week=null;persist(s)};
 Panel.prototype.renderRegionalSetup=function(details){renderRegionalSetup(this,(de,en)=>locale==='de'?de:en,details)};
 Panel.prototype.retryCalendar=function(){const s=record(this);if(!safeScope(this)||s.busy||!this.platformClient.isOnline())return;s.expires=1;return load(this,s)};
 Panel.prototype.calendarDashboardStatus=function(){const s=record(this);if(!safeScope(this)||!dashboardAllowed(this,s)||!s.ids.length)return 'disabled';if(!this.platformClient.isOnline())return 'offline';if(s.error||s.failed.length||!calendarSources(s.ids,this.platformClient.entityStates('calendar')).length)return 'unavailable';if(!Array.isArray(s.events)||s.busy)return 'loading';return 'ready'};
 Panel.prototype.openCalendarManager=function(){clearCalendarPlanner(this);openCalendarSettings(this)};
 /** From the quick menu: open the calendar with an empty event form. */
 Panel.prototype.newCalendarEvent=function(){const s=record(this);composeEvent(this,s,calendarSources(s.ids,this.platformClient.entityStates('calendar')))};
 Panel.prototype.openCalendarSetup=function(){
  if(!safeScope(this)||this.busy||this.activeDialog||this.hasActiveEditor?.()||this.tab!=='dashboard')return;
  const s=record(this);s.setupDraft={ids:[...s.ids],dashboard:s.dashboard,epoch:this.accessEpoch};this.render();
  this.shadowRoot.querySelector('.dashboard-calendar-setup')?.scrollIntoView({block:'nearest',behavior:'instant'})
 };
 Panel.prototype.renderDashboardCalendarSetup=function(agenda){
  const p=this,s=record(p),t=(de,en)=>locale==='de'?de:en;if(!safeScope(p)||p.tab!=='dashboard'||p.getAttribute('data-device-mode')==='kiosk')return;
  if(s.setupDraft?.epoch!==p.accessEpoch)delete s.setupDraft;
  const draft=s.setupDraft;if(!draft){if(s.dashboard&&s.ids.length){const edit=el(p,'button',t('Kalenderauswahl ändern','Change Calendars'));edit.type='button';edit.className='calendar-setup-edit';edit.addEventListener('click',()=>p.openCalendarSetup());agenda.append(edit)}return}
  agenda.querySelector('.calendar-setup-action')?.remove();const form=el(p,'div');form.className='dashboard-calendar-setup';form.setAttribute('role','group');form.setAttribute('aria-label',t('Kalendervorschau einrichten','Set Up Calendar Preview'));
  form.append(el(p,'h3',t('Kalendervorschau einrichten','Set Up Calendar Preview')),el(p,'small',''));
  const sources=p.platformClient.entityStates('calendar')||{},ids=Object.keys(sources).filter(id=>pattern.test(id)).sort();
  // Removed calendars must not consume the selection slots; do not persist until confirmed.
  draft.ids=cleanSelection(draft.ids.filter(id=>ids.includes(id)));
  const options=el(p,'div');options.className='dashboard-calendar-options';const checks=[];for(const id of ids){const label=el(p,'label'),input=el(p,'input');input.type='checkbox';input.dataset.previewCalendar=id;input.checked=draft.ids.includes(id);input.disabled=!input.checked&&draft.ids.length>=MAX_CALENDAR_SOURCES;input.addEventListener('change',()=>{draft.ids=cleanSelection(input.checked?[...draft.ids,id]:draft.ids.filter(x=>x!==id));for(const c of checks)c.disabled=!c.checked&&draft.ids.length>=MAX_CALENDAR_SOURCES;save.disabled=!draft.ids.some(k=>ids.includes(k))});checks.push(input);label.append(input,el(p,'span',sources[id]?.attributes?.friendly_name||id));options.append(label)}
  if(!ids.length)options.append(el(p,'p',t('Keine Kalender in Home Assistant verfügbar. Richte zuerst eine Kalenderintegration ein.','No calendars available in Home Assistant. Set up a calendar integration first.')));form.append(options);
  const controls=el(p,'div');controls.className='dashboard-calendar-actions';const save=el(p,'button',t('Vorschau aktivieren','Enable Preview'));save.type='button';save.className='active';save.dataset.previewSave='true';save.disabled=!draft.ids.some(k=>ids.includes(k));save.addEventListener('click',()=>{if(!safeScope(p)||record(p)!==s||s.setupDraft!==draft||p.accessEpoch!==draft.epoch)return;const current=p.platformClient.entityStates('calendar')||{},selected=cleanSelection(draft.ids.filter(id=>Object.hasOwn(current,id)));if(!selected.length){p.render();return}s.ids=selected;s.kinds=cleanCalendarKinds(s.kinds,s.ids);s.dashboard=true;delete s.setupDraft;clear(s);persist(s);p.render()});
  const cancel=el(p,'button',t('Abbrechen','Cancel'));cancel.type='button';cancel.addEventListener('click',()=>{delete s.setupDraft;p.render()});controls.append(cancel,save);if(s.dashboard){const disable=el(p,'button',t('Vorschau deaktivieren','Disable Preview'));disable.type='button';disable.addEventListener('click',()=>{s.dashboard=false;delete s.setupDraft;clear(s);persist(s);p.render()});controls.append(disable)}form.append(controls);agenda.append(form)
 };
 const t=(de,en)=>locale==='de'?de:en,original=Panel.prototype.render,connect=Panel.prototype.connectedCallback,disconnect=Panel.prototype.disconnectedCallback,tick=Panel.prototype.refreshTick;
 Panel.prototype.calendarTaskVisible=function(row){
  const filter=record(this).eventFilter||{};
  return calendarTaskMatches(row,filter);
 };
 Panel.prototype.connectedCallback=function(){this._calendarVisibility=()=>{if(this.ownerDocument.hidden){clearCalendarPlanner(this);clear(record(this));regionalStates.delete(this);if(!this.activeDialog&&['week','dashboard'].includes(this.tab))this.render()}else if(permitted(this)&&!this.activeDialog)this.render()};this.ownerDocument.addEventListener('visibilitychange',this._calendarVisibility);connect.call(this)};
 Panel.prototype.disconnectedCallback=function(){this.ownerDocument.removeEventListener('visibilitychange',this._calendarVisibility);clearCalendarPlanner(this);clear(record(this));regionalStates.delete(this);disconnect.call(this)};
 Panel.prototype.refreshTick=function(hidden){const s=record(this),selection=this.shadowRoot?.querySelector('.calendar-settings');s.open=!!(selection?.open||selection?.classList.contains('calendar-settings-inline')&&selection.closest('[data-settings-group]')?.open);if(!hidden&&permitted(this)&&!this.shadowRoot?.querySelector('[data-calendar-planner-active]')&&!this.activeDialog&&!this.busy&&!this.hasActiveEditor()&&!s.open){const valid=calendarSources(s.ids,this.platformClient.entityStates('calendar')),online=observeCalendarConnection(s,this.platformClient);if(s.sourceKey!==JSON.stringify(valid)){this.render();return}if(online&&valid.length&&calendarRefreshDue(s)){load(this,s);return}}return tick.call(this,hidden)};
 Panel.prototype.render=function(){original.call(this);if(this.demoActive&&this.demoPage==='calendar')sampleCalendar(this,t);const s=record(this);if(s.accessEpoch!==this.accessEpoch){clear(s);s.accessEpoch=this.accessEpoch;s.open=false}if(!safeScope(this)){clearCalendarPlanner(this);clear(s);delete s.setupDraft;delete s.eventFilter;delete s.filterDraft;delete s.eventView;s.filterOpen=false;regionalStates.delete(this);s.open=false;return}const anchor=calendarSettingsAnchor(this);if(anchor&&!this.activeDialog)renderCalendarManagement(this,s,t,anchor);else s.open=false;if(!permitted(this)){clearCalendarPlanner(this);if(s.busy)clear(s);s.open=false;if(this.tab==='dashboard')renderRegional(this,t);return}if(this.activeDialog)return;if(this.tab==='dashboard'){clearCalendarPlanner(this);prepareDashboard(this,s);renderRegional(this,t);return}delete s.setupDraft;renderCalendar(this,s,t);renderRegional(this,t);};
}

// The demo has its own in-memory event provider. It shares the planner,
// filters and list renderer, but has no HA connection or persistent storage.
const sampleCalendars=new WeakMap();
function sampleCalendar(host,t){
 const state=host.demoState,root=host.shadowRoot;
 if(!state||!root.querySelector('section.calendar'))return;
 const dateAt=(base,n)=>new Date(Date.parse(base+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
 const week=dateAt(host.demoWeekStart(),host.demoWeek*7);
 const people=demoNames(host).map((name,i)=>({name,id:String(i)})),home=demoHome(host);
 let p=sampleCalendars.get(state);
 if(!p){
  const sources={'calendar.home':{state:'on',attributes:{friendly_name:home==='family'?t('Familie','Family'):home==='flat'?t('WG','Shared Flat'):t('Privat','Personal')}},...(home==='family'?{'calendar.school':{state:'on',attributes:{friendly_name:t('Schule','School')}}}:{})};
  const ids=Object.keys(sources);
  p={readOnlySample:true,ownerDocument:host.ownerDocument,shadowRoot:root,hass:{user:{id:'sample'}},accessEpoch:0,
   get isConnected(){return host.isConnected&&host.demoActive&&host.demoPage==='calendar'&&host.demoState===state},
   get tab(){return this.isConnected?'week':''},getAttribute:()=>null,focusFilter:'all',
   platformClient:{entityStates:()=>sources,timeZone:()=> 'Europe/Berlin',isOnline:()=>true},
   dashboardLoaded:true,dashboardLayout:{calendars:{ids,people:{0:[ids[0]],1:[ids[0]],2:[ids.at(-1)]}}},
   data:{access:{restricted:false},people,preferences:{}},hasActiveEditor:()=>false,
   render(){if(this.isConnected)host.render()},
   request:async(type,x)=>{
    if(type==='dashboard')return x.layout;
    if(type==='calendar_read')return {events:p.events,failed:[]};
    if(type==='calendar_plan'&&x.action==='read')return {start:x.start,end:x.end,events:p.events,capabilities:{},incomplete:[]};
    throw Error('Read-only sample');
   }};
  states.set(p,{p,id:'sample',ids,accessEpoch:0,epoch:0,kinds:{},failed:[],visible:CALENDAR_PAGE_SIZE,accountSynced:true});
  sampleCalendars.set(state,p);
 }
 const s=states.get(p);
 if(p.data.week!==week){
  clearCalendarPlanner(p);clear(s);p.data.week=p.data.calendar_week=p.data.today=week;
  p.events=({family:[[0,'calendar.home',t('Spieleabend','Game night')],[2,'calendar.school',t('Elternabend','Parent Meeting')],[5,'calendar.home',t('Familienausflug','Family outing')]],flat:[[1,'calendar.home',t('WG-Abend','Flat Evening')],[5,'calendar.home',t('Zusammen putzen','Cleaning Together')]],single:[[1,'calendar.home',t('Zahnarzt','Dentist')],[4,'calendar.home',t('Essen mit Freunden','Dinner with Friends')]]})[home].map(([day,calendar,summary])=>({calendar,summary,private:false,start:dateAt(week,day),end:dateAt(week,day+1)}));
  Object.assign(s,{week,sourceKey:JSON.stringify(s.ids),loaded:true,events:p.events,expires:Infinity});
 }
 const tasks=host.demoItems(),filter=s.eventFilter||{};
 p.data.calendar_rows=tasks.map(row=>({id:row.key,date:dateAt(week,row.day),name:row.task.name,person:String(row.person),done:host.demoDone.includes(row.key),priority:host.demoTaskMeta(row.id).priority}));
 p.calendarTaskVisible=row=>calendarTaskMatches(row,s.eventFilter);
 for(const [index,card] of root.querySelectorAll('.week-grid .day-card').entries()){
  card.dataset.agendaDate=dateAt(week,index);
  card.querySelector('h2')?.classList.add('day-heading');
  for(const node of card.querySelectorAll('[data-demo-toggle]')){
   const row=tasks.find(r=>r.key===node.dataset.demoToggle);
   if(row&&!calendarTaskProjection(p,p.data.calendar_rows.find(x=>x.id===row.key),filter)){
    const task=node.closest('.task');if(task?.nextElementSibling?.classList.contains('demo-checklist'))task.nextElementSibling.remove();task?.remove();
   }
  }
  if(!card.querySelector('.task'))card.classList.add('day-card-empty');
 }
 const box=el(p,'div'),select=el(p,'select');
 box.className='r5-calendar-filter';select.dataset.r5PersonFilter='';select.setAttribute('aria-label',t('Person','Person'));
 for(const person of [{id:'',name:t('Alle','All')},...people]){
  const option=el(p,'option',person.name);option.value=person.id;select.append(option);
 }
 box.append(select);root.querySelector('section.calendar').append(box);
 renderCalendar(p,s,t);
 // The sample provider has no connected sources or writable calendars.
 for(const item of root.querySelectorAll('.calendar-quick-tools,.calendar-plan-add,.calendar-planner-actions .active'))item.remove();
}

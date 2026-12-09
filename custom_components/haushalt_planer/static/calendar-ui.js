import {displayDate} from './design-system.js?v=0.47.20';
// Read-only consolidated native calendar view. No event content persisted in the browser.
const states=new WeakMap();
const pattern=/^calendar\.[a-z0-9_]{1,200}$/;
export const CALENDAR_PAGE_SIZE=30;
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
export function cleanSelection(value){return Array.isArray(value)?[...new Set(value.filter(x=>typeof x==='string'&&pattern.test(x)))].slice(0,5):[]}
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
export function eventAgendaDay(event,days,zone='UTC'){return eventAgendaDays(event,days,zone)[0]||'';}
function timeLabel(row,day,zone,locale,t){
 if(row.start.length===10)return t('Ganztägig','All day');
 if(calendarLocalDate(row.start,zone)<day)return t('Fortsetzung','Continues');
 try{return new Intl.DateTimeFormat(locale,{timeZone:zone,hour:'2-digit',minute:'2-digit'}).format(new Date(row.start))}catch{return eventTime(row,locale,zone)}
}
const sourceColors=['#4470a9','#17806e','#9064a8','#bd7729','#b05069'];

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
 if(old?.id===id)return old;
 let ids=[],dashboard=false,migrate=false,view='week',kinds={};
 if(id)try{const data=JSON.parse(globalThis.localStorage.getItem('alltagshub:calendars:v1:'+id));ids=cleanSelection(data?.ids);dashboard=data?.dashboard===true;view=['week','agenda','sources'].includes(data?.view)?data.view:'week';kinds=cleanCalendarKinds(data?.kinds,ids);migrate=!!data&&data.version!==4}catch{}
 const s={id,ids,dashboard,view,kinds,accessEpoch:p.accessEpoch,epoch:0,week:null,events:null,failed:[],busy:false,error:false,loaded:false,visible:CALENDAR_PAGE_SIZE,open:null,expires:0,sourceKey:'',stale:false};
 states.set(p,s);if(migrate)persist(s);return s;
}
function persist(s){if(s.id)try{globalThis.localStorage.setItem('alltagshub:calendars:v1:'+s.id,JSON.stringify({version:4,ids:s.ids,dashboard:s.dashboard,view:s.view,kinds:cleanCalendarKinds(s.kinds,s.ids)}))}catch{}}
function clear(s){s.epoch++;s.week=null;s.events=null;s.failed=[];s.busy=false;s.error=false;s.loaded=false;s.visible=CALENDAR_PAGE_SIZE;s.expires=0;s.lastSync=0;s.stale=false}
function safeScope(p){return !!(key(p)&&p.data?.access&&!p.data.access.restricted&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard&&!p.ownerDocument?.hidden)}
function dashboardAllowed(p,s=record(p)){return p.tab==='dashboard'&&s.dashboard&&p.getAttribute('data-device-mode')!=='kiosk'}
function permitted(p){return safeScope(p)&&(p.tab==='week'||dashboardAllowed(p))}
function el(p,tag,txt){const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function currentWeek(p){return p.tab==='dashboard'?p.data?.week:(p.data?.calendar_week||p.data?.week)}
async function load(p,s){
 const ids=calendarSources(s.ids,p.platformClient.entityStates('calendar'));
 if(!permitted(p)||!observeCalendarConnection(s,p.platformClient)||s.busy||p.busy||p.activeDialog||!ids.length)return;
 const epoch=++s.epoch,id=key(p),week=currentWeek(p),accessEpoch=p.accessEpoch;
 const sourceKey=JSON.stringify(ids);
 const keep=s.week===week&&s.sourceKey===sourceKey&&Array.isArray(s.events);s.week=week;s.sourceKey=sourceKey;s.busy=true;s.loaded=true;if(!keep){s.events=null;s.visible=CALENDAR_PAGE_SIZE}s.failed=[];s.error=false;s.stale=keep;p.render();
 try{
  const result=await p.request('calendar_read',{calendars:ids,week});
  if(epoch!==s.epoch||id!==key(p)||p.accessEpoch!==accessEpoch||!p.isConnected||!p.platformClient.isOnline()||!permitted(p)||currentWeek(p)!==week||JSON.stringify(calendarSources(s.ids,p.platformClient.entityStates('calendar')))!==sourceKey)return;
  s.events=sortEvents(Array.isArray(result?.events)?result.events.filter(x=>ids.includes(x?.calendar)):[]).slice(0,1250);
  s.failed=cleanSelection(result?.failed).filter(x=>ids.includes(x));s.lastSync=Date.now();s.expires=s.lastSync+CALENDAR_TTL;s.stale=false;
 }catch(error){if(epoch===s.epoch&&id===key(p)&&p.accessEpoch===accessEpoch&&permitted(p)){if(['unauthorized','session_required','forbidden','invalid_auth','not_ready'].includes(error?.code)){s.events=null;s.visible=CALENDAR_PAGE_SIZE}s.error=true;s.stale=Array.isArray(s.events);s.expires=Date.now()+CALENDAR_TTL}}
 finally{if(epoch===s.epoch){s.busy=false;if(p.isConnected&&permitted(p))p.render()}}
}
function renderCalendar(p,s,t){
 const week=currentWeek(p);
 if(!week||!p.shadowRoot.querySelector('main'))return;
 if(s.week!==week){clear(s);s.week=week}
 const entities=Object.keys(p.platformClient.entityStates('calendar')||{}).filter(x=>pattern.test(x)).sort();
 const valid=calendarSources(s.ids,p.platformClient.entityStates('calendar')),sourceKey=JSON.stringify(valid);
 if(s.sourceKey!==sourceKey){clear(s);s.week=week;s.sourceKey=sourceKey}
 observeCalendarConnection(s,p.platformClient);
 if(s.expires&&Date.now()>=s.expires)s.stale=true;
 const section=el(p,'section');section.className='native-calendar-overlay';
 const style=el(p,'style',`.native-calendar-overlay{margin-block:0 var(--space-4)}.calendar-kind-settings{margin-block:8px}.calendar-kind-settings label{justify-content:space-between;flex-wrap:wrap}.calendar-kind-settings select{min-width:120px;max-width:100%}.calendar-special-days{display:grid;gap:4px;margin-block:8px}.calendar-special-days>div{background:var(--accent-soft);color:var(--ink);padding:6px 8px;border-radius:6px;font-size:13px;font-weight:600;overflow-wrap:anywhere}.calendar-view-switch{display:flex;flex-wrap:wrap;gap:8px;margin-block:12px}.calendar-view-switch button{min-height:44px}.calendar-grouped-view{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px}.calendar-grouped-view[data-mode=agenda]{grid-template-columns:minmax(0,1fr)}.calendar-group-card{min-width:0;padding:12px;border:1px solid var(--line);border-radius:var(--radius-control)}.calendar-group-card .calendar-event{border:1px solid var(--line);border-radius:8px;padding:8px}.calendar-group-card h3{margin:0 0 8px;overflow-wrap:anywhere}.native-calendar-overlay .calendar-header{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px}.native-calendar-overlay .calendar-header h2{margin:0}.native-calendar-overlay .calendar-settings{border-top:1px solid var(--line);margin-top:8px}.native-calendar-overlay .calendar-settings summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:6px;color:var(--accent);font-weight:600}.native-calendar-overlay label{display:flex;align-items:center;gap:10px;min-height:44px;margin:0;padding:2px 0;overflow-wrap:anywhere}.native-calendar-overlay label input{flex:none;margin:0;width:20px;height:20px}.native-calendar-overlay .calendar-options{max-height:280px;overflow:auto;overscroll-behavior:contain}.native-calendar-overlay .calendar-controls{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.native-calendar-overlay .calendar-event{display:grid;grid-template-columns:minmax(0,1fr);gap:3px;padding:10px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}.native-calendar-overlay .calendar-status{margin:8px 0}.native-calendar-overlay .calendar-header button{min-height:44px} .native-calendar-overlay .calendar-settings>small{margin:0 0 6px}.calendar-last-sync{display:block;color:var(--muted);font-size:var(--font-label);margin-top:4px}.day-card .daily-appointments,.day-card .daily-meals{margin:8px 0 12px}.daily-appointments h3,.daily-meals h3{font-size:var(--font-label);color:var(--muted);margin:8px 0}.day-card .calendar-event,.agenda-meal{display:grid;grid-template-columns:minmax(0,1fr);gap:3px;padding:8px 10px;margin:6px 0;border-radius:8px;background:var(--soft);border:1px solid var(--line);overflow-wrap:anywhere}.day-card .calendar-event small,.agenda-meal small{font-size:var(--font-label)}.calendar-date .calendar-event-count{font-size:10px;font-weight:650;line-height:1.2;color:var(--accent)}.calendar-date.chosen .calendar-event-count{color:var(--onaccent)}`);
 const head=el(p,'div');head.className='calendar-header';head.append(el(p,'h2',t('Kalendertermine','Calendar events')));section.append(style,head);
 const sourceStates=p.platformClient.entityStates('calendar'),name=id=>sourceStates[id]?.attributes?.friendly_name||id;
 if(!entities.length&&!s.ids.length){section.append(el(p,'small',t('Keine Kalender verfügbar.','No calendars available.')))}
 else{
  const details=el(p,'details'),summary=el(p,'summary',s.ids.length?t('Kalender ändern','Change calendars')+' ('+s.ids.length+')':t('Kalender verbinden','Connect calendars'));details.className='calendar-settings';details.open=s.open===true;details.addEventListener('toggle',()=>{if(!details.isConnected)return;s.open=details.open;if(!s.open&&!s.loaded&&!s.busy&&permitted(p)&&!p.activeDialog)p.render()});details.append(summary,el(p,'small',t('Bis zu fünf Kalender auswählen. Die Auswahl wird für dieses Konto in diesem Browser gespeichert.','Select up to five calendars. Selection is saved for this account in this browser.')));const options=el(p,'div');options.className='calendar-options';details.append(options);
  for(const id of [...new Set([...entities,...s.ids])].sort()){const label=el(p,'label'),input=el(p,'input');input.type='checkbox';input.dataset.nativeCalendar=id;input.checked=s.ids.includes(id);input.disabled=!input.checked&&s.ids.length>=5;
   input.addEventListener('change',()=>{s.open=details.open;s.ids=cleanSelection(input.checked?[...s.ids,id]:s.ids.filter(x=>x!==id));s.kinds=cleanCalendarKinds(s.kinds,s.ids);clear(s);s.week=week;persist(s);p.render()});label.append(input,el(p,'span',name(id)+(valid.includes(id)||entities.includes(id)&&sourceStates[id]?.state!=='unavailable'&&sourceStates[id]?.state!=='unknown'?'':' · '+t('Nicht verfügbar','Unavailable'))));options.append(label)}
 const types=el(p,'details');types.className='calendar-kind-settings';types.append(el(p,'summary',t('Kalenderarten (optional)','Calendar categories (optional)')),el(p,'small',t('Nur ganztägige Termine ausdrücklich zugeordneter Kalender werden als besondere Tage markiert. Keine automatische Umplanung.','Only all-day events from explicitly categorized calendars are marked. No automatic rescheduling.')));
  const captions={normal:t('Normal','Normal'),holiday:t('Feiertage','Holidays'),break:t('Ferien','School breaks'),birthday:t('Geburtstage','Birthdays'),absence:t('Abwesenheiten','Absences')};
  for(const id of s.ids){const l=el(p,'label',name(id)),select=el(p,'select');select.dataset.calendarKind=id;for(const kind of calendarKinds){const o=el(p,'option',captions[kind]);o.value=kind;select.append(o)}select.value=s.kinds[id]||'normal';select.addEventListener('change',()=>{s.kinds=cleanCalendarKinds({...s.kinds,[id]:select.value},s.ids);persist(s)});l.append(select);types.append(l)}details.append(types);
const dash=el(p,'label'),show=el(p,'input');show.type='checkbox';show.dataset.calendarDashboard='true';show.checked=s.dashboard;show.addEventListener('change',()=>{s.dashboard=show.checked;persist(s);p.render()});dash.append(show,el(p,'span',t('Termine auf meiner Startseite anzeigen','Show appointments on my dashboard')));details.append(dash);
  const reload=el(p,'button',s.busy?t('Wird geladen …','Loading …'):t('Aktualisieren','Refresh'));reload.type='button';reload.dataset.calendarLoad='true';reload.disabled=s.offline||s.busy||!valid.length;reload.addEventListener('click',e=>{e.stopPropagation();load(p,s)});head.append(reload);section.append(el(p,'small',s.ids.length?t('Automatische Aktualisierung aktiv','Automatic refresh enabled'):t('Noch keine Kalender ausgewählt.','No calendars selected yet.')));section.append(details);
 }
 const status=el(p,'p');status.className='calendar-status';status.setAttribute('role','status');
 if(s.offline)status.textContent=s.events?t('Keine Verbindung. Zuletzt geladene Termine werden angezeigt.','Offline. Showing previously loaded events.'):t('Keine Verbindung. Kalender können gerade nicht geladen werden.','Offline. Calendars cannot be loaded right now.');
 else if(s.error)status.textContent=s.events?t('Aktualisierung fehlgeschlagen. Zuletzt geladene Termine werden angezeigt.','Refresh failed. Showing previously loaded events.'):t('Kalendertermine konnten nicht geladen werden.','Unable to load calendar events.');
 else if(s.failed.length)status.textContent=t('Nicht verfügbar: ','Unavailable: ')+s.failed.map(name).join(', ');
 else if(s.stale)status.textContent=s.busy?t('Termine werden aktualisiert …','Refreshing events …'):t('Zuletzt geladene Termine · Aktualisierung ausstehend','Previously loaded events · refresh pending');
 else if(s.events?.length===0)status.textContent=t('Keine Termine in dieser Woche.','No events this week.');
 if(status.textContent)section.append(status);if(s.lastSync){const stamp=el(p,'small',t('Letzte Abfrage: ','Last checked: ')+new Date(s.lastSync).toLocaleTimeString(t('de-DE','en-GB'),{hour:'2-digit',minute:'2-digit',timeZone:p.platformClient.timeZone()}));stamp.className='calendar-last-sync';section.append(stamp)}

 const main=p.shadowRoot.querySelector('main'),grid=main.querySelector('.week-grid');
 const cards=[...main.querySelectorAll('.week-grid [data-agenda-date]')],days=cards.map(x=>x.dataset.agendaDate),zone=p.platformClient.timeZone(),locale=t('de-DE','en-GB');
 const byDay=new Map(cards.map(x=>[x.dataset.agendaDate,x]));
 if(s.ids.length){
  const controls=el(p,'div');controls.className='calendar-view-switch';controls.setAttribute('role','group');controls.setAttribute('aria-label',t('Terminansicht','Event view'));
  for(const [mode,label] of [['week',t('Woche','Week')],['agenda',t('Agenda','Agenda')],['sources',t('Nach Kalender','By calendar')]]){
   const b=el(p,'button',label);b.type='button';b.dataset.calendarView=mode;b.setAttribute('aria-pressed',String(s.view===mode));b.classList.toggle('active',s.view===mode);
   b.addEventListener('click',()=>{s.view=mode;s.visible=CALENDAR_PAGE_SIZE;persist(s);p.render();p.shadowRoot.querySelector('[data-calendar-view="'+mode+'"]')?.focus({preventScroll:true})});controls.append(b)
  }section.append(controls)
 }
 const allDays=[...main.querySelectorAll('.calendar-date[data-id]')].map(x=>x.dataset.id),counts=new Map(),visibleDays=new Set(days),mapped=[],projectionDays=[...new Set([...allDays,...days])];
 for(const row of s.events||[])for(const day of eventAgendaDays(row,projectionDays,zone)){counts.set(day,(counts.get(day)||0)+1);if(visibleDays.has(day))mapped.push({row,day});}for(const dateButton of main.querySelectorAll('.calendar-date[data-id]')){const count=counts.get(dateButton.dataset.id)||0;if(!count)continue;const mark=el(p,'span','• '+count);mark.className='calendar-event-count';mark.setAttribute('aria-hidden','true');dateButton.append(mark);dateButton.setAttribute('aria-label',(dateButton.getAttribute('aria-label')||dateButton.dataset.id)+', '+count+' '+t('Termine','events'));}
 if(!s.stale&&!s.busy&&!s.error&&!s.offline&&!s.failed.length&&valid.length===s.ids.length&&Array.isArray(s.events)){
  const conflicts=calendarConflicts(s.events,projectionDays,zone);
  if(conflicts.length){const details=el(p,'details');details.className='calendar-kind-settings';details.append(el(p,'summary',t('Mögliche Terminüberschneidungen','Possible overlapping events')+' ('+conflicts.length+(conflicts.length===20?'+':'')+')'),el(p,'small',t('Gemeinsam geladene Zeitintervalle, nicht zwingend ein persönlicher Konflikt. Keine automatische Änderung.','Overlapping loaded time intervals, not necessarily a personal conflict. No automatic changes.')));
   for(const c of conflicts){const row=el(p,'div');row.className='calendar-conflict-row';row.append(el(p,'strong',String(c.first.summary||t('Termin','Event'))+' / '+String(c.second.summary||t('Termin','Event'))),el(p,'small',eventTime(c.first,locale,zone)+' · '+eventTime(c.second,locale,zone)));details.append(row)}section.append(details)}
 }
 const special=s.view==='week'?specialCalendarDays(s.events||[],days,zone,s.kinds):new Map();
 for(const [day,entries] of special){const card=byDay.get(day);if(!card)continue;const banner=el(p,'div');banner.className='calendar-special-days';const captions={holiday:t('Feiertag','Holiday'),break:t('Ferien','School break'),birthday:t('Geburtstag','Birthday'),absence:t('Abwesend','Away')};for(const {kind,row} of entries.slice(0,10)){const item=el(p,'div',captions[kind]+' · '+String(row.summary||''));item.dataset.kind=kind;banner.append(item)}card.querySelector('.day-heading')?.after(banner)}
 // Reuse the day projection for both count badges and visible agenda rows.
 // Date-only items precede clock times. Existing task controls remain in the same day cards.
 mapped.sort((a,b)=>a.day.localeCompare(b.day)||Number(b.row.start.length===10)-Number(a.row.start.length===10)||(Date.parse(a.row.start)-Date.parse(b.row.start)));
 if(s.view==='week')for(const {row,day} of calendarPage(mapped,s.visible)){
  const card=byDay.get(day);if(!card||special.get(day)?.some(x=>x.row===row))continue;
  let group=card.querySelector('.daily-appointments');if(!group){group=el(p,'div');group.className='daily-appointments';group.append(el(p,'h3',t('Termine','Appointments')));card.querySelector('.day-heading')?.after(group)}
  const item=el(p,'div');item.className='calendar-event';item.style.setProperty('--calendar-source',sourceColors[Math.max(0,s.ids.indexOf(row.calendar))%sourceColors.length]);
  item.append(el(p,'strong',typeof row.summary==='string'&&row.summary?row.summary:t('Termin','Event')),el(p,'small',timeLabel(row,day,zone,locale,t)+' · '+name(row.calendar)));group.append(item);
 }
 if(p.data.preferences?.meals_enabled!==false){
  for(const meal of p.data.calendar_meals||[]){
   const card=byDay.get(meal.date);if(!card)continue;
   let group=card.querySelector('.daily-meals');if(!group){group=el(p,'div');group.className='daily-meals';group.append(el(p,'h3',t('Mahlzeiten','Meals')));(card.querySelector('.daily-appointments')||card.querySelector('.day-heading'))?.after(group)}
   const item=el(p,'div');item.className='agenda-meal';item.append(el(p,'strong',String(meal.title||'')),el(p,'small',new Map(p.mealSlots?.()||[]).get(meal.slot)||t('Mahlzeit','Meal')));group.append(item)
  }
 }
 for(const card of cards){if(card.querySelector('.daily-appointments,.daily-meals,.calendar-special-days')){const empty=card.querySelector('.empty-day');if(empty)empty.remove();}}
 if(s.view!=='week'&&Array.isArray(s.events)){const projection=calendarGroups(s.events,projectionDays,zone,s.view),list=el(p,'div');list.className='calendar-grouped-view';list.dataset.mode=s.view;let remaining=s.visible;for(const [id,entries] of projection){if(remaining<=0)break;const card=el(p,'article');card.className='calendar-group-card';card.append(el(p,'h3',s.view==='sources'?name(id):new Date(id+'T12:00:00Z').toLocaleDateString(locale,{timeZone:'UTC',weekday:'long'})+' · '+displayDate(id)));for(const {row,day} of entries.slice(0,remaining)){const item=el(p,'div');item.className='calendar-event';item.style.setProperty('--calendar-source',sourceColors[Math.max(0,s.ids.indexOf(row.calendar))%sourceColors.length]);item.append(el(p,'strong',String(row.summary||t('Termin','Event'))),el(p,'small',timeLabel(row,day,zone,locale,t)+' · '+(s.view==='sources'?day:name(row.calendar))));card.append(item);remaining--}list.append(card)}if(list.children.length)section.append(list);else if(!s.stale&&!s.error&&!s.busy&&!s.failed.length)section.append(el(p,'small',t('Keine Termine in dieser Ansicht.','No events in this view.')))}
 const groupCount=s.view==='week'?mapped.length:calendarGroups(s.events||[],projectionDays,zone,s.view).reduce((n,[,entries])=>n+entries.length,0);
 if(groupCount>s.visible){const more=el(p,'button',t('Weitere Termine anzeigen','Show more events')+' ('+Math.min(s.visible,groupCount)+'/'+groupCount+')');more.type='button';more.dataset.calendarMore='true';more.addEventListener('click',e=>{e.stopPropagation();s.visible+=CALENDAR_PAGE_SIZE;p.render();p.shadowRoot.querySelector('[data-calendar-more]')?.focus()});section.append(more)}
 if(s.view==='week'&&s.events?.length&&!mapped.length)section.append(el(p,'small',t('Keine Termine für die gewählte Tagesansicht.','No appointments for the selected day view.')));
 if(s.view==='week'&&!cards.length&&s.events?.length){const list=el(p,'div');for(const row of calendarPage(s.events,s.visible)){const item=el(p,'div');item.className='calendar-event';item.append(el(p,'strong',String(row.summary||t('Termin','Event'))),el(p,'small',eventTime(row,locale,zone)+' · '+name(row.calendar)));list.append(item)}section.append(list)}

 const target=main.querySelector('.calendar');if(target)target.after(section);else main.append(section);if(grid&&grid!==section.nextElementSibling)section.after(grid);
 if(!s.open&&!p.busy&&!p.hasActiveEditor()&&valid.length&&calendarRefreshDue(s))queueMicrotask(()=>{if(p.isConnected&&permitted(p)&&states.get(p)===s&&s.week===currentWeek(p)&&!s.open&&!p.busy&&!p.activeDialog&&!p.hasActiveEditor()&&calendarRefreshDue(s))load(p,s)});
}

function prepareDashboard(p,s){
 s.open=false;const week=currentWeek(p),valid=calendarSources(s.ids,p.platformClient.entityStates('calendar')),sourceKey=JSON.stringify(valid);
 if(s.week!==week||s.sourceKey!==sourceKey){clear(s);s.week=week;s.sourceKey=sourceKey}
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

// Regional public calendars are independent from the five authorized native calendars.
const regionalStates=new WeakMap();
const regions=[['BW','Baden-Württemberg'],['BY','Bayern'],['BE','Berlin'],['BB','Brandenburg'],['HB','Bremen'],['HH','Hamburg'],['HE','Hessen'],['MV','Mecklenburg-Vorpommern'],['NI','Niedersachsen'],['NW','Nordrhein-Westfalen'],['RP','Rheinland-Pfalz'],['SL','Saarland'],['SN','Sachsen'],['ST','Sachsen-Anhalt'],['SH','Schleswig-Holstein'],['TH','Thüringen']];
export function regionalOptions(value){
 const region=regions.some(([code])=>'DE-'+code===value?.region)?value.region:'';
 return {region,school:!!region&&value?.school===true,public:!!region&&value?.public===true};
}
export function readRegionalOptions(user){
 if(!user)return regionalOptions(null);
 try{return regionalOptions(JSON.parse(localStorage.getItem('alltagshub:regional-calendar:v1:'+user)))}catch{return regionalOptions(null)}
}
function regionState(p){
 const user=key(p),epoch=p.accessEpoch,old=regionalStates.get(p);
 if(old?.user===user&&old.epoch===epoch)return old;
 const options=readRegionalOptions(user);
 const state={user,epoch,options,week:'',entries:{},open:false};regionalStates.set(p,state);return state;
}
function regionalAllowed(p){return safeScope(p)&&['week','dashboard'].includes(p.tab)}
function regionalWeek(p){return currentWeek(p)}
function regionalSave(p,s,options){
 s.options=regionalOptions(options);s.entries={};s.week='';
 try{localStorage.setItem('alltagshub:regional-calendar:v1:'+s.user,JSON.stringify(s.options))}catch{}
 p.render()
}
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
async function loadRegional(p,s,kind,week){
 if(!regionalAllowed(p)||regionalStates.get(p)!==s||!p.isConnected||!p.platformClient.isOnline()||p.activeDialog||p.busy||!s.options[kind]||s.week!==week||regionalWeek(p)!==week)return;
 const existing=s.entries[kind],now=Date.now();
 if(existing?.busy||existing?.expires>now)return;
 const region=s.options.region,request={busy:true,expires:0,rows:[]};s.entries[kind]=request;
 const scope=p.platformClient.requestScope();
 const valid=()=>regionalAllowed(p)&&regionalStates.get(p)===s&&p.isConnected&&p.accessEpoch===s.epoch&&p.platformClient.requestScope()===scope&&regionalWeek(p)===week&&s.week===week&&s.options.region===region&&s.options[kind]&&s.entries[kind]===request;
 try{
  const result=await p.request('calendar_read',{mode:'regional_holidays',kind,region,week,consent:true});
  if(!valid())return;
  if(result?.week!==week||result.region!==region||result.kind!==kind||!Array.isArray(result.events))throw Error('Invalid holiday response');
  request.rows=result.events.slice(0,300);request.expires=Date.now()+86400000;
 }catch{if(valid()){request.error=true;request.expires=Date.now()+60000}}
 finally{request.busy=false;if(valid())p.render()}
}
function renderRegional(p,t){
 if(!regionalAllowed(p)||p.activeDialog)return;
 const s=regionState(p),week=regionalWeek(p),main=p.shadowRoot.querySelector('main');
 if(!week||!main)return;
 if(s.week!==week){s.week=week;s.entries={}}
 const section=el(p,'section');section.className='regional-holidays';section.append(el(p,'h2',t('Ferien & Feiertage','School breaks & public holidays')));
 if(p.tab==='week'){
  const details=el(p,'details');details.open=s.open;details.append(el(p,'summary',t('Regionale Kalender einstellen','Regional calendar settings')));
  details.addEventListener('toggle',()=>{if(details.isConnected)s.open=details.open});
  const label=el(p,'label',t('Bundesland','German state')),select=el(p,'select');select.dataset.regionalRegion='true';
  for(const [code,name] of [['',t('Nicht aktiviert','Not enabled')],...regions.map(([c,n])=>['DE-'+c,n])]){const opt=el(p,'option',name);opt.value=code;select.append(opt)}
  select.value=s.options.region;select.addEventListener('change',()=>{s.open=details.open;regionalSave(p,s,{region:select.value,school:false,public:false})});label.append(select);details.append(label,el(p,'small',t('Die Aktivierung erlaubt automatische Anfragen an OpenHolidays mit Bundesland, Kalenderart und Woche. Keine persönlichen Termine werden gesendet.','Enabling allows automatic OpenHolidays requests with state, calendar type and week. No personal events are sent.')));
  for(const [kind,title] of [['school',t('Schulferien anzeigen','Show school holidays')],['public',t('Gesetzliche Feiertage anzeigen','Show public holidays')]]){
   const label=el(p,'label'),input=el(p,'input');input.type='checkbox';input.dataset.regionalKind=kind;input.checked=s.options[kind];input.disabled=!s.options.region;
   input.addEventListener('change',()=>{s.open=details.open;regionalSave(p,s,{...s.options,[kind]:input.checked})});label.append(input,el(p,'span',title));details.append(label)
  }
  section.append(details);
 }
 const kinds=['school','public'].filter(k=>s.options[k]);if(!kinds.length){if(p.tab==='week'){(main.querySelector('.native-calendar-overlay')||main.querySelector('.calendar'))?.after(section)}return}
 const source=el(p,'a','OpenHolidays API · ODbL 1.0');source.href='https://www.openholidaysapi.org/';source.target='_blank';source.rel='noopener noreferrer';
 section.append(el(p,'small',regions.find(([c])=>'DE-'+c===s.options.region)?.[1]||s.options.region),source);
 const days=Array.from({length:7},(_,i)=>{const d=new Date(week+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+i);return d.toISOString().slice(0,10)});
 const rows=kinds.flatMap(k=>s.entries[k]?.rows||[]);
 const mapped=regionalDays(rows,p.tab==='dashboard'?[p.data.today]:days);
 const statuses=kinds.map(k=>s.entries[k]);if(!p.platformClient.isOnline())section.append(el(p,'small',t('Offline – Ferienkalender nicht aktuell.','Offline – holiday calendar not current.')));
 else if(statuses.some(x=>x?.error))section.append(el(p,'small',t('Kalenderquelle teilweise nicht erreichbar. Erneuter Abruf automatisch.','Calendar source partly unavailable. Automatic retry.')));
 else if(statuses.some(x=>!x||x.busy))section.append(el(p,'small',t('Regionale Kalender werden geladen …','Loading regional calendars …')));
 else if(!mapped.size)section.append(el(p,'small',t('Keine regionalen Termine im gewählten Zeitraum gemeldet.','No regional events reported for the selected period.')));
 for(const [day,entries] of mapped){
  const line=el(p,'div');line.className='regional-holiday-row';line.append(el(p,'strong',day),el(p,'span',entries.map(x=>x.summary).join(' · ')));section.append(line);
  if(p.tab==='week'){const card=[...main.querySelectorAll('[data-agenda-date]')].find(x=>x.dataset.agendaDate===day);if(card){const banner=el(p,'div');banner.className='calendar-special-days regional-holiday-banner';for(const row of entries){const item=el(p,'div',row.summary);item.dataset.kind=row.kind;banner.append(item)}card.querySelector('.day-heading')?.after(banner);card.querySelector('.empty-day')?.remove()}}
 }
 if(p.tab==='week'){const target=main.querySelector('.native-calendar-overlay')||main.querySelector('.calendar');if(target)target.after(section);else main.append(section)}else if(mapped.size){section.querySelector('h2').textContent=t('Heute: Ferien & Feiertage','Today: school breaks & holidays');main.append(section)}
 for(const kind of kinds)if(!s.entries[kind]?.busy&&(!s.entries[kind]||s.entries[kind].expires<=Date.now()))queueMicrotask(()=>loadRegional(p,s,kind,week));
}
export function installCalendarUI(Panel,locale){
 Panel.prototype.calendarTodayPreview=function(){return dashboardPreview(this)};
 Panel.prototype.calendarDashboardStatus=function(){const s=record(this);if(!safeScope(this)||!dashboardAllowed(this,s)||!s.ids.length)return 'disabled';if(!this.platformClient.isOnline())return 'offline';if(s.error||s.failed.length||!calendarSources(s.ids,this.platformClient.entityStates('calendar')).length)return 'unavailable';if(!Array.isArray(s.events)||s.busy)return 'loading';return 'ready'};
 Panel.prototype.openCalendarSetup=function(){
  if(!safeScope(this)||this.busy||this.activeDialog||this.hasActiveEditor?.()||this.tab!=='dashboard')return;
  const s=record(this);s.setupDraft={ids:[...s.ids],dashboard:s.dashboard,epoch:this.accessEpoch};this.render();
  this.shadowRoot.querySelector('.dashboard-calendar-setup')?.scrollIntoView({block:'nearest',behavior:'instant'})
 };
 Panel.prototype.renderDashboardCalendarSetup=function(agenda){
  const p=this,s=record(p),t=(de,en)=>locale==='de'?de:en;if(!safeScope(p)||p.tab!=='dashboard'||p.getAttribute('data-device-mode')==='kiosk')return;
  if(s.setupDraft?.epoch!==p.accessEpoch)delete s.setupDraft;
  const draft=s.setupDraft;if(!draft){if(s.dashboard&&s.ids.length){const edit=el(p,'button',t('Kalenderauswahl ändern','Change calendars'));edit.type='button';edit.className='calendar-setup-edit';edit.addEventListener('click',()=>p.openCalendarSetup());agenda.append(edit)}return}
  agenda.querySelector('.calendar-setup-action')?.remove();const form=el(p,'div');form.className='dashboard-calendar-setup';form.setAttribute('role','group');form.setAttribute('aria-label',t('Kalendervorschau einrichten','Set up calendar preview'));
  form.append(el(p,'h3',t('Kalendervorschau einrichten','Set up calendar preview')),el(p,'small',t('Wähle bis zu fünf Kalender. Nur ausgewählte Kalender werden auf diesem Gerät angezeigt.','Choose up to five calendars. Only selected calendars are shown on this device.')));
  const sources=p.platformClient.entityStates('calendar')||{},ids=Object.keys(sources).filter(id=>pattern.test(id)).sort();
  // Removed calendars must not consume the five selection slots; do not persist until confirmed.
  draft.ids=cleanSelection(draft.ids.filter(id=>ids.includes(id)));
  const options=el(p,'div');options.className='dashboard-calendar-options';const checks=[];for(const id of ids){const label=el(p,'label'),input=el(p,'input');input.type='checkbox';input.dataset.previewCalendar=id;input.checked=draft.ids.includes(id);input.disabled=!input.checked&&draft.ids.length>=5;input.addEventListener('change',()=>{draft.ids=cleanSelection(input.checked?[...draft.ids,id]:draft.ids.filter(x=>x!==id));for(const c of checks)c.disabled=!c.checked&&draft.ids.length>=5;save.disabled=!draft.ids.some(k=>ids.includes(k))});checks.push(input);label.append(input,el(p,'span',sources[id]?.attributes?.friendly_name||id));options.append(label)}
  if(!ids.length)options.append(el(p,'p',t('Keine Kalender in Home Assistant verfügbar. Richte zuerst eine Kalenderintegration ein.','No calendars available in Home Assistant. Set up a calendar integration first.')));form.append(options);
  const controls=el(p,'div');controls.className='dashboard-calendar-actions';const save=el(p,'button',t('Vorschau aktivieren','Enable preview'));save.type='button';save.className='active';save.dataset.previewSave='true';save.disabled=!draft.ids.some(k=>ids.includes(k));save.addEventListener('click',()=>{if(!safeScope(p)||record(p)!==s||s.setupDraft!==draft||p.accessEpoch!==draft.epoch)return;const current=p.platformClient.entityStates('calendar')||{},selected=cleanSelection(draft.ids.filter(id=>Object.hasOwn(current,id)));if(!selected.length){p.render();return}s.ids=selected;s.kinds=cleanCalendarKinds(s.kinds,s.ids);s.dashboard=true;delete s.setupDraft;clear(s);persist(s);p.render()});
  const cancel=el(p,'button',t('Abbrechen','Cancel'));cancel.type='button';cancel.addEventListener('click',()=>{delete s.setupDraft;p.render()});controls.append(cancel,save);if(s.dashboard){const disable=el(p,'button',t('Vorschau deaktivieren','Disable preview'));disable.type='button';disable.addEventListener('click',()=>{s.dashboard=false;delete s.setupDraft;clear(s);persist(s);p.render()});controls.append(disable)}form.append(controls);agenda.append(form)
 };
 const t=(de,en)=>locale==='de'?de:en,original=Panel.prototype.render,connect=Panel.prototype.connectedCallback,disconnect=Panel.prototype.disconnectedCallback,tick=Panel.prototype.refreshTick;
 Panel.prototype.connectedCallback=function(){this._calendarVisibility=()=>{if(this.ownerDocument.hidden){clear(record(this));regionalStates.delete(this);if(!this.activeDialog)this.render()}else if(permitted(this)&&!this.activeDialog)this.render()};this.ownerDocument.addEventListener('visibilitychange',this._calendarVisibility);connect.call(this)};
 Panel.prototype.disconnectedCallback=function(){this.ownerDocument.removeEventListener('visibilitychange',this._calendarVisibility);clear(record(this));regionalStates.delete(this);disconnect.call(this)};
 Panel.prototype.refreshTick=function(hidden){const s=record(this),selection=this.shadowRoot?.querySelector('.calendar-settings');if(selection)s.open=selection.open;if(!hidden&&permitted(this)&&!this.activeDialog&&!this.busy&&!this.hasActiveEditor()&&!s.open){const valid=calendarSources(s.ids,this.platformClient.entityStates('calendar')),online=observeCalendarConnection(s,this.platformClient);if(s.sourceKey!==JSON.stringify(valid)){this.render();return}if(online&&valid.length&&calendarRefreshDue(s)){load(this,s);return}}return tick.call(this,hidden)};
 Panel.prototype.render=function(){original.call(this);const s=record(this);if(s.accessEpoch!==this.accessEpoch){clear(s);s.accessEpoch=this.accessEpoch;s.open=false}if(!safeScope(this)){clear(s);delete s.setupDraft;regionalStates.delete(this);s.open=false;return}if(!permitted(this)){if(s.busy)clear(s);s.open=false;if(this.tab==='dashboard')renderRegional(this,t);return}if(this.activeDialog)return;if(this.tab==='dashboard'){prepareDashboard(this,s);renderRegional(this,t);return}delete s.setupDraft;renderCalendar(this,s,t);renderRegional(this,t);};
}

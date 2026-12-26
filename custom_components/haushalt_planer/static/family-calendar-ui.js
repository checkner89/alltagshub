// Read-only per-user, per-profile HA calendar overlay. Calendar contents are never stored.
import {cleanSelection,calendarSources,sortEvents,eventTime,CALENDAR_TTL,CALENDAR_PAGE_SIZE,MAX_CALENDAR_SOURCES,MAX_CALENDAR_ROWS,observeCalendarConnection,calendarRefreshDue,filterCalendarEvents} from './calendar-ui.js?v=0.91.0-beta.14';
import {CALENDAR_FILTER_CSS} from './design-rules.js?v=0.91.0-beta.14';
const states=new WeakMap(),entityPattern=/^calendar\.[a-z0-9_]{1,200}$/;
const dayAt=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
export function upcomingFamilyEvents(rows,today,now=Date.now()){
 const unique=new Map();
 for(const x of rows||[]){
  if(!x||!entityPattern.test(x.calendar)||typeof x.start!=='string'||typeof x.end!=='string'||typeof x.summary!=='string')continue;
  const future=x.end.length===10?x.end>today:Date.parse(x.end)>now;
  if(future)unique.set(JSON.stringify([x.calendar,x.start,x.end,x.summary]),x);
 }
 return sortEvents([...unique.values()]);
}
// Relative timing for already-authorized events; no tracking or persistent countdown data.
export function familyEventTiming(row,today,now=Date.now()){
 if(!row||!/^\d{4}-\d{2}-\d{2}$/.test(today||'')||!Number.isFinite(now))return null;
 if(typeof row.start!=='string'||typeof row.end!=='string')return null;
 if(row.start.length===10&&row.end.length===10){
  const start=Date.parse(row.start+'T12:00:00Z'),base=Date.parse(today+'T12:00:00Z'),end=Date.parse(row.end+'T12:00:00Z');
  if(!Number.isFinite(start)||!Number.isFinite(base)||!Number.isFinite(end)||end<=start||end<=base)return null;
  const days=Math.round((start-base)/86400000);
  return days<=0?{kind:'today'}:{kind:'relative',value:days,unit:'day'};
 }
 const start=Date.parse(row.start),end=Date.parse(row.end);
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||end<=now)return null;
 if(start<=now)return {kind:'now'};
 const minutes=Math.ceil((start-now)/60000);
 return minutes<60?{kind:'relative',value:minutes,unit:'minute'}:minutes<1440?{kind:'relative',value:Math.ceil(minutes/60),unit:'hour'}:{kind:'relative',value:Math.ceil(minutes/1440),unit:'day'};
}
function scope(p){const user=p.hass?.user?.id,profile=p.privateRecord?.id;return user&&p.tab==='family'&&profile&&profile===p.privateId?JSON.stringify([user,profile]):''}
function permitted(p){return !!(scope(p)&&p.data?.access&&!p.data.access.restricted&&p.data.preferences?.family_enabled===true&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard&&!p.privateDraft&&!p.privatePending&&!p.ownerDocument?.hidden)}
function clear(s){if(!s)return;s.epoch++;s.events=[];s.failed=[];s.loaded=false;s.busy=false;s.error=false;s.expires=0;s.visible=CALENDAR_PAGE_SIZE;s.stale=false;s.lastSync=0}
function record(p){
 const key=scope(p),old=states.get(p);if(old?.scope===key&&old.accessEpoch===p.accessEpoch)return old;
 clear(old);let ids=[];
 if(key)try{const saved=JSON.parse(globalThis.localStorage.getItem('alltagshub:family-calendars:v1:'+key));ids=cleanSelection(saved?.ids)}catch{}
 const s={scope:key,accessEpoch:p.accessEpoch,ids,epoch:0,week:'',sourceKey:'',events:[],failed:[],loaded:false,busy:false,error:false,expires:0,visible:CALENDAR_PAGE_SIZE,open:null,stale:false,lastSync:0};
 states.set(p,s);return s;
}
function persist(s){if(s.scope)try{globalThis.localStorage.setItem('alltagshub:family-calendars:v1:'+s.scope,JSON.stringify({ids:s.ids}))}catch{}}
function el(p,tag,txt){const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function button(p,txt,fn){const b=el(p,'button',txt);b.type='button';b.addEventListener('click',e=>{e.stopPropagation();fn(e)});return b}
function valid(p,s){return calendarSources(s.ids,p.platformClient.entityStates('calendar'))}
function active(p,s,epoch,accessEpoch,week,sourceKey){return states.get(p)===s&&scope(p)===s.scope&&p.accessEpoch===accessEpoch&&s.epoch===epoch&&p.isConnected&&permitted(p)&&p.data.week===week&&JSON.stringify(valid(p,s))===sourceKey}
async function load(p,s){
 const ids=valid(p,s),week=p.data?.week;
 if(!permitted(p)||!observeCalendarConnection(s,p.platformClient)||s.busy||p.busy||p.activeDialog||!ids.length||!/^\d{4}-\d{2}-\d{2}$/.test(week||''))return;
 const epoch=++s.epoch,accessEpoch=p.accessEpoch,sourceKey=JSON.stringify(ids);
 const keep=s.loaded&&s.week===week&&s.sourceKey===sourceKey;
 s.week=week;s.sourceKey=sourceKey;s.loaded=true;s.busy=true;s.error=false;s.stale=keep;if(!keep){s.events=[];s.visible=CALENDAR_PAGE_SIZE}s.failed=[];p.render();
 try{
  const rows=[],failed=[];
  for(const start of [week,dayAt(week,7)]){
   const result=await p.request('calendar_read',{calendars:ids,week:start});
   if(!active(p,s,epoch,accessEpoch,week,sourceKey)||!p.platformClient.isOnline())return;
   rows.push(...(Array.isArray(result?.events)?result.events.filter(x=>ids.includes(x?.calendar)).slice(0,MAX_CALENDAR_ROWS):[]));
   failed.push(...cleanSelection(result?.failed).filter(x=>ids.includes(x)));
  }
  s.events=upcomingFamilyEvents(rows,p.data.today);s.failed=[...new Set(failed)];s.lastSync=Date.now();s.expires=s.lastSync+CALENDAR_TTL;s.stale=false;
 }catch(error){if(active(p,s,epoch,accessEpoch,week,sourceKey)){if(['unauthorized','session_required','forbidden','invalid_auth','not_ready'].includes(error?.code)){s.events=[];s.visible=CALENDAR_PAGE_SIZE;s.lastSync=0}s.error=true;s.stale=s.events.length>0;s.expires=Date.now()+CALENDAR_TTL}}
 finally{if(s.epoch===epoch){s.busy=false;if(!s.expires)s.loaded=false;if(p.isConnected&&permitted(p)&&scope(p)===s.scope)p.render()}}
}
function canCopy(p,s,row){return permitted(p)&&states.get(p)===s&&p.accessEpoch===s.accessEpoch&&!s.busy&&!s.stale&&!s.error&&!s.offline&&p.platformClient.isOnline()&&!s.failed.includes(row.calendar)&&valid(p,s).includes(row.calendar)&&s.events.includes(row)&&p.privateRecord?.can_manage===true}
async function draft(p,s,row,t,homework=false){
 if(p.busy||p.activeDialog||!canCopy(p,s,row))return;
 const accessEpoch=p.accessEpoch,profile=scope(p),epoch=s.epoch;
 const message=p.privateRecord.profile_type==='personal'?t('Termin als eigenständigen privaten Entwurf übernehmen? Spätere Änderungen im Kalender werden nicht synchronisiert.','Copy event as a separate private draft? Later calendar changes will not sync.'):t('Termin als eigenständigen Entwurf übernehmen? Nach dem Speichern ist er für alle berechtigten Personen dieses Profils sichtbar. Spätere Kalenderänderungen werden nicht synchronisiert.','Copy event as a separate draft? Once saved, all authorized members of this profile can see it. Later calendar changes will not sync.');
 if(!await p.confirmDialog(message)||!permitted(p)||scope(p)!==profile||p.accessEpoch!==accessEpoch||s.epoch!==epoch||!canCopy(p,s,row))return;
 const allDay=row.start.length===10,type=p.privateRecord.profile_type;
 if(homework&&type!=='child')return;
 p.privateOpenDraft('event',{kind:homework?'homework':type==='child'?'school_event':type==='senior'?'care_appointment':'family_event',title:(row.summary||t('Kalendertermin','Calendar event')).slice(0,120),start:allDay?row.start+'T00:00':p.privateLocalTime(row.start),end:homework?'':allDay?row.end+'T00:00':p.privateLocalTime(row.end),originalStart:allDay?undefined:row.start,originalEnd:homework||allDay?undefined:row.end,note:allDay?t('Ganztägiger Kalendertermin; Datum und Uhrzeit prüfen.','All-day calendar event; review date and time.'):'',heading:t('Kalendertermin übernehmen','Copy calendar event')});
}
function renderFilter(p,s,t,section,available,rows,name){
 if(!s.loaded||!available.length)return;
 const filter=s.filter||{source:'',query:''},draft=s.filterDraft||(s.filterDraft={...filter});
 const active=!!(filter.source||filter.query),box=el(p,'details');box.className='calendar-event-filter family-calendar-filter';box.open=s.filterOpen===true;
 box.append(el(p,'summary',t('Termine filtern','Filter events')+(active?' · '+t('Aktiv','Active'):'')));
 box.addEventListener('toggle',()=>{if(box.isConnected)s.filterOpen=box.open});
 const form=el(p,'form'),fields=el(p,'div');fields.className='calendar-filter-fields';
 const label=el(p,'label',t('Kalender','Calendar')),source=el(p,'select');source.dataset.familyFilterSource='true';
 for(const [id,title] of [['',t('Alle Kalender','All calendars')],...available.map(id=>[id,name(id)])]){const opt=el(p,'option',title);opt.value=id;source.append(opt)}
 source.value=available.includes(draft.source)?draft.source:'';source.addEventListener('change',()=>{draft.source=source.value});label.append(source);
 const searchLabel=el(p,'label',t('Termin suchen','Search events')),query=el(p,'input');query.type='search';query.maxLength=120;query.dataset.familyFilterQuery='true';query.value=draft.query||'';query.addEventListener('input',()=>{draft.query=query.value});searchLabel.append(query);fields.append(label,searchLabel);form.append(fields);
 const controls=el(p,'div');controls.className='calendar-filter-actions';
 const live=()=>permitted(p)&&states.get(p)===s&&scope(p)===s.scope&&p.accessEpoch===s.accessEpoch;
 const redraw=()=>{s.visible=CALENDAR_PAGE_SIZE;s.filterOpen=true;p.render();p.shadowRoot.querySelector('[data-family-filter-query]')?.focus({preventScroll:true})};
 const apply=el(p,'button',t('Anwenden','Apply'));apply.type='submit';apply.dataset.familyFilterApply='true';
 const reset=button(p,t('Zurücksetzen','Reset'),()=>{if(!live())return;s.filter={source:'',query:''};s.filterDraft={...s.filter};redraw()});reset.dataset.familyFilterReset='true';
 form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();if(!live())return;s.filter={source:available.includes(source.value)?source.value:'',query:query.value.trim().slice(0,120)};s.filterDraft={...s.filter};redraw()});
 controls.append(apply,reset);form.append(controls);box.append(form);
 if(active){const status=el(p,'small',rows.length===1?t('1 passender Termin','1 matching event'):rows.length+' '+t('passende Termine','matching events'));status.setAttribute('role','status');box.append(status)}
 box.append(el(p,'style',CALENDAR_FILTER_CSS));section.append(box);
}
function render(p,s,t){
 const main=p.shadowRoot.querySelector('main'),week=p.data.week;if(!main||!week)return;
 const available=valid(p,s),sourceKey=JSON.stringify(available);
 if(s.week!==week||s.sourceKey!==sourceKey){clear(s);s.week=week;s.sourceKey=sourceKey}
 observeCalendarConnection(s,p.platformClient);if(s.expires&&Date.now()>=s.expires)s.stale=true;
 const section=el(p,'section');section.className='family-calendar-overlay';
 section.append(el(p,'style','.family-calendar-overlay{min-width:0;overflow-wrap:anywhere}.family-calendar-overlay summary{cursor:pointer;min-height:44px;display:flex;align-items:center}.family-calendar-overlay .family-calendar-row{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:12px 0;border-top:1px solid var(--line)}.family-calendar-overlay .family-calendar-row>div{min-width:0;flex:1 1 160px}.family-calendar-overlay .family-calendar-row small{display:block}.family-event-timing{font-weight:650;color:var(--accent);margin-top:4px} .family-calendar-overlay .family-calendar-controls{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.family-calendar-overlay .family-calendar-selection{margin-top:12px;border:1px solid var(--line);border-radius:var(--radius-control);padding:0 12px}.family-calendar-selection>summary{gap:8px;white-space:normal;color:var(--accent);font-weight:650}.family-calendar-selection>summary::before{content:"›";font-size:20px}.family-calendar-selection[open]>summary::before{transform:rotate(90deg)}.family-calendar-selection>label{margin:0;min-height:44px;gap:10px}.family-calendar-selection>label span{min-width:0;overflow-wrap:anywhere}.family-calendar-selection>button{margin:8px 0 12px}.family-calendar-controls button{max-width:100%;white-space:normal}'),el(p,'h2',t('Kalendertermine','Calendar events')),el(p,'small',''));
 const sourceStates=p.platformClient.entityStates('calendar'),name=id=>sourceStates[id]?.attributes?.friendly_name||id;
 const entities=Object.keys(sourceStates).filter(x=>entityPattern.test(x)).sort();
 if(entities.length||s.ids.length){
  const details=el(p,'details'),summary=el(p,'summary',(s.ids.length?t('Kalender ändern','Change calendars')+' ('+s.ids.length+')':t('Kalender verbinden','Connect calendars')));details.className='family-calendar-selection';details.open=s.open??false;details.addEventListener('toggle',()=>{if(details.isConnected)s.open=details.open});details.append(summary,el(p,'small',t('Bis zu 20 Kalender auswählen. Die Auswahl gilt für dieses Profil und dein HA-Konto in diesem Browser. Termine bleiben eine private Lesevorschau und werden nicht automatisch geteilt.','Choose up to 20 calendars. Selection applies to this profile and HA account in this browser. Events are a private read-only preview and are not shared automatically.')));
  for(const id of [...new Set([...entities,...s.ids])].sort()){const label=el(p,'label'),input=el(p,'input');label.className='checkline';input.type='checkbox';input.dataset.familyCalendar=id;input.checked=s.ids.includes(id);input.disabled=!input.checked&&s.ids.length>=MAX_CALENDAR_SOURCES;input.addEventListener('change',()=>{s.open=details.open;s.ids=cleanSelection(input.checked?[...s.ids,id]:s.ids.filter(x=>x!==id));clear(s);persist(s);p.render()});label.append(input,el(p,'span',name(id)+(entities.includes(id)?'':' · '+t('Nicht verfügbar','Unavailable'))));details.append(label)}
  if(s.ids.length)details.append(button(p,t('Fertig','Done'),()=>{s.open=false;details.open=false}));section.append(details);
  if(p.privateRecord.profile_type==='child'){const adapter=el(p,'details');adapter.append(el(p,'summary',t('Schulkalender anbinden','Connect school calendar')),el(p,'p',t('Wenn deine Schule iCal/ICS oder CalDAV bereitstellt, richte zuerst die passende Kalenderintegration in Home Assistant ein. Wähle anschließend hier die berechtigte Kalenderentität. Zugangsdaten bleiben in Home Assistant.','If your school provides iCal/ICS or CalDAV, first configure the appropriate calendar integration in Home Assistant. Then select the authorized calendar entity here. Credentials remain in Home Assistant.')));for(const [url,label] of [['https://www.home-assistant.io/integrations/remote_calendar/','Remote Calendar (ICS)'],['https://www.home-assistant.io/integrations/caldav/','CalDAV']]){const link=el(p,'a',label);link.href=url;link.target='_blank';link.rel='noopener noreferrer';const line=el(p,'p');line.append(link);adapter.append(line)}section.append(adapter)}
  const controls=el(p,'div');controls.className='family-calendar-controls';const reload=button(p,s.busy?t('Wird aktualisiert …','Refreshing …'):t('Jetzt aktualisieren','Refresh now'),()=>load(p,s));reload.dataset.familyCalendarLoad='true';reload.disabled=s.offline||s.busy||!available.length;controls.append(reload);if(s.ids.length)section.append(controls);
 }else section.append(el(p,'small',t('Keine HA-Kalender verfügbar.','No HA calendars available.')));
 const status=el(p,'p');status.setAttribute('role','status');if(s.offline)status.textContent=s.events.length?t('Keine Verbindung. Zuletzt geladene Termine werden angezeigt.','Offline. Showing previously loaded events.'):t('Keine Verbindung. Kalender können gerade nicht geladen werden.','Offline. Calendars cannot be loaded right now.');else if(s.error)status.textContent=s.events.length?t('Aktualisierung fehlgeschlagen. Zuletzt geladene Termine werden angezeigt.','Refresh failed. Showing previously loaded events.'):t('Kalender konnten nicht geladen werden.','Unable to load calendars.');else if(s.stale)status.textContent=s.busy?t('Termine werden aktualisiert …','Refreshing events …'):t('Aktualisierung ausstehend','Refresh pending');else if(s.failed.length)status.textContent=t('Nicht verfügbar: ','Unavailable: ')+s.failed.map(name).join(', ');else if(s.busy)status.textContent=t('Termine werden geladen …','Loading events …');else if(s.ids.length&&!available.length)status.textContent=t('Ausgewählte Kalender nicht verfügbar.','Selected calendars unavailable.');else if(s.loaded&&!s.busy&&!s.events.length)status.textContent=t('Keine anstehenden Termine im Zeitraum.','No upcoming events in this period.');if(status.textContent)section.append(status);
 if(s.filter?.source&&!available.includes(s.filter.source)){s.filter={...s.filter,source:''};s.filterDraft={...s.filter}}
 const visible=filterCalendarEvents(upcomingFamilyEvents(s.events,p.data.today),s.filter,available);
 renderFilter(p,s,t,section,available,visible,name);
 if(s.loaded&&!s.busy&&!visible.length&&s.events.length){const empty=el(p,'p',t('Keine passenden anstehenden Termine.','No matching upcoming events.'));empty.setAttribute('role','status');section.append(empty)}
 for(const row of visible.slice(0,s.visible)){const item=el(p,'div');item.className='family-calendar-row';const info=el(p,'div');info.append(el(p,'strong',row.summary||t('Termin','Event')),el(p,'small',eventTime(row,p.hass?.locale?.language||undefined,p.platformClient.timeZone())+' · '+name(row.calendar)));if(!s.offline&&!s.stale&&!s.busy&&!s.error&&!s.failed.length){const timing=familyEventTiming(row,p.data.today);if(timing){const label=el(p,'small',timing.kind==='now'?t('Läuft gerade','In progress'):timing.kind==='today'?t('Heute','Today'):new Intl.RelativeTimeFormat(t('de-DE','en-GB'),{numeric:'always'}).format(timing.value,timing.unit));label.className='family-event-timing';info.append(label)}}const copy=button(p,t('Als Entwurf übernehmen','Copy as draft'),()=>draft(p,s,row,t));copy.dataset.familyCalendarCopy='true';copy.disabled=!canCopy(p,s,row);if(copy.disabled)copy.title=t('Aktuelle Kalenderdaten und Bearbeitungsrecht erforderlich.','Current calendar data and edit permission required.');item.append(info,copy);if(p.privateRecord.profile_type==='child'){const homework=button(p,t('Als Hausaufgabe übernehmen','Copy as homework'),()=>draft(p,s,row,t,true));homework.dataset.familyCalendarHomework='true';homework.disabled=!canCopy(p,s,row);item.append(homework)}section.append(item)}
 if(visible.length>s.visible)section.append(button(p,t('Weitere Termine','More events'),()=>{if(!permitted(p)||states.get(p)!==s)return;s.visible+=CALENDAR_PAGE_SIZE;p.render()}));
 const anchor=main.querySelector('.private-form');if(anchor)anchor.before(section);else{const sections=main.querySelectorAll(':scope > section');if(sections.length>1)sections[1].after(section);else main.append(section)}
 if(!p.busy&&!p.hasActiveEditor()&&available.length&&calendarRefreshDue(s))queueMicrotask(()=>{if(p.isConnected&&permitted(p)&&states.get(p)===s&&!p.busy&&!p.activeDialog&&!p.hasActiveEditor()&&calendarRefreshDue(s))load(p,s)});
}
export function installFamilyCalendarUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,original=Panel.prototype.render,connect=Panel.prototype.connectedCallback,disconnect=Panel.prototype.disconnectedCallback,tick=Panel.prototype.refreshTick;
 Panel.prototype.connectedCallback=function(){this._familyCalendarVisibility=()=>{if(this.ownerDocument.hidden){clear(record(this));if(!this.activeDialog&&this.tab==='family')this.render()}else if(permitted(this)&&!this.activeDialog)this.render()};this.ownerDocument.addEventListener('visibilitychange',this._familyCalendarVisibility);connect.call(this)};
 Panel.prototype.disconnectedCallback=function(){this.ownerDocument.removeEventListener('visibilitychange',this._familyCalendarVisibility);clear(states.get(this));states.delete(this);disconnect.call(this)};
 Panel.prototype.refreshTick=function(hidden){const s=record(this);if(!hidden&&permitted(this)&&!this.busy&&!this.activeDialog&&!this.hasActiveEditor()&&observeCalendarConnection(s,this.platformClient)&&valid(this,s).length&&calendarRefreshDue(s)){load(this,s);return}return tick.call(this,hidden)};
 Panel.prototype.render=function(){original.call(this);const s=record(this);if(!permitted(this)){clear(s);delete s.filter;delete s.filterDraft;s.filterOpen=false;return}if(this.activeDialog)return;render(this,s,t)};
}

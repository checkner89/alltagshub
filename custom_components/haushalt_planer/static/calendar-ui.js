// Read-only consolidated native calendar view. No event content persisted in the browser.
const states=new WeakMap();
const pattern=/^calendar\.[a-z0-9_]{1,200}$/;
export function cleanSelection(value){return Array.isArray(value)?[...new Set(value.filter(x=>typeof x==='string'&&pattern.test(x)))].slice(0,5):[]}
export function eventTime(event,locale,zone){
 if(typeof event?.start!=='string')return '';
 if(/^\d{4}-\d{2}-\d{2}$/.test(event.start))return event.start;
 try{return new Intl.DateTimeFormat(locale,{timeZone:zone,weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(event.start))}catch{return event.start}
}
export function sortEvents(rows){
 return [...rows].filter(x=>x&&typeof x.start==='string'&&typeof x.calendar==='string').sort((a,b)=>{
 const ad=a.start.length===10,bd=b.start.length===10;
 const at=Date.parse(a.start),bt=Date.parse(b.start);
 return (Number.isFinite(at)?at:Infinity)-(Number.isFinite(bt)?bt:Infinity)||Number(bd)-Number(ad)||a.calendar.localeCompare(b.calendar);
 });
}
function key(p){return p.hass?.user?.id||null}
function record(p){
 const id=key(p),old=states.get(p);
 if(old?.id===id)return old;
 let ids=[],auto=false;
 if(id)try{const data=JSON.parse(globalThis.localStorage.getItem('alltagshub:calendars:v1:'+id));ids=cleanSelection(data?.ids);auto=data?.auto===true}catch{}
 const s={id,ids,auto,epoch:0,week:null,events:null,failed:[],busy:false,error:false,loaded:false};
 states.set(p,s);return s;
}
function persist(s){if(s.id)try{globalThis.localStorage.setItem('alltagshub:calendars:v1:'+s.id,JSON.stringify({ids:s.ids,auto:s.auto}))}catch{}}
function clear(s){s.epoch++;s.week=null;s.events=null;s.failed=[];s.busy=false;s.error=false;s.loaded=false}
function permitted(p){return !!(key(p)&&p.data?.access&&!p.data.access.restricted&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard&&p.tab==='week'&&!p.ownerDocument?.hidden)}
function el(p,tag,txt){const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function currentWeek(p){return p.data?.calendar_week||p.data?.week}
async function load(p,s){
 if(!permitted(p)||s.busy||!s.ids.length)return;
 const epoch=++s.epoch,id=key(p),week=currentWeek(p),ids=[...s.ids],accessEpoch=p.accessEpoch;
 s.week=week;s.busy=true;s.loaded=true;s.events=null;s.failed=[];s.error=false;p.render();
 try{
  const result=await p.request('calendar_read',{calendars:ids,week});
  if(epoch!==s.epoch||id!==key(p)||p.accessEpoch!==accessEpoch||!p.isConnected||!permitted(p)||currentWeek(p)!==week)return;
  s.events=sortEvents(Array.isArray(result?.events)?result.events.filter(x=>ids.includes(x?.calendar)):[]).slice(0,1250);
  s.failed=cleanSelection(result?.failed).filter(x=>ids.includes(x));
 }catch{if(epoch===s.epoch&&id===key(p)&&permitted(p))s.error=true}
 finally{if(epoch===s.epoch){s.busy=false;if(p.isConnected&&permitted(p))p.render()}}
}
function renderCalendar(p,s,t){
 const week=currentWeek(p);
 if(!week||!p.shadowRoot.querySelector('main'))return;
 if(s.week!==week){clear(s);s.week=week}
 const entities=Object.keys(p.hass?.states||{}).filter(x=>pattern.test(x)).sort();
 const valid=s.ids.filter(x=>entities.includes(x));if(valid.length!==s.ids.length){clear(s);s.week=week;s.ids=valid;persist(s)}
 const section=el(p,'section');section.className='native-calendar-overlay';
 const style=el(p,'style','.native-calendar-overlay label{margin:8px 0}.native-calendar-overlay label input{margin-inline-end:8px}.native-calendar-overlay .calendar-controls{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.native-calendar-overlay .calendar-event{display:grid;grid-template-columns:minmax(0,1fr);gap:3px;padding:10px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}.native-calendar-overlay details summary{cursor:pointer;min-height:44px;display:flex;align-items:center}.native-calendar-overlay .calendar-status{margin:8px 0}');
 section.append(style,el(p,'h2',t('Kalendertermine','Calendar events')),el(p,'p',t('Termine aus bis zu fünf Home-Assistant-Kalendern für die angezeigte Woche.','Events from up to five Home Assistant calendars for the visible week.')));
 const name=id=>p.hass?.states?.[id]?.attributes?.friendly_name||id;
 if(!entities.length){section.append(el(p,'small',t('Keine Kalender verfügbar.','No calendars available.')))}
 else{
  const details=el(p,'details'),summary=el(p,'summary',t('Kalender auswählen','Choose calendars')+' ('+s.ids.length+'/5)');details.open=!s.ids.length;details.append(summary);
  for(const id of entities){const label=el(p,'label'),input=el(p,'input');input.type='checkbox';input.dataset.nativeCalendar=id;input.checked=s.ids.includes(id);input.disabled=!input.checked&&s.ids.length>=5;
   input.addEventListener('change',()=>{s.ids=cleanSelection(input.checked?[...s.ids,id]:s.ids.filter(x=>x!==id));clear(s);s.week=week;persist(s);p.render()});label.append(input,el(p,'span',name(id)));details.append(label)}
  const auto=el(p,'label'),check=el(p,'input');check.type='checkbox';check.checked=s.auto;check.dataset.calendarAuto='true';check.addEventListener('change',()=>{s.auto=check.checked;clear(s);s.week=week;persist(s);p.render()});auto.append(check,el(p,'span',t('Beim Öffnen der Woche automatisch laden','Automatically load when opening the week')));details.append(auto);section.append(details);
  const controls=el(p,'div');controls.className='calendar-controls';const reload=el(p,'button',s.busy?t('Wird geladen …','Loading …'):t('Termine laden','Load events'));reload.type='button';reload.dataset.calendarLoad='true';reload.disabled=s.busy||!s.ids.length;reload.addEventListener('click',e=>{e.stopPropagation();load(p,s)});controls.append(reload);section.append(controls);
 }
 const status=el(p,'p');status.className='calendar-status';status.setAttribute('role','status');
 if(s.error)status.textContent=t('Kalendertermine konnten nicht geladen werden.','Unable to load calendar events.');
 else if(s.failed.length)status.textContent=t('Nicht verfügbar: ','Unavailable: ')+s.failed.map(name).join(', ');
 else if(s.events?.length===0)status.textContent=t('Keine Termine in dieser Woche.','No events this week.');
 if(status.textContent)section.append(status);
 if(s.events?.length){const list=el(p,'div');list.setAttribute('aria-label',t('Termine','Events'));
  for(const row of s.events){const item=el(p,'div');item.className='calendar-event';const date=eventTime(row,p.hass?.locale?.language||undefined,p.hass?.config?.time_zone);item.append(el(p,'strong',typeof row.summary==='string'&&row.summary?row.summary:t('Termin','Event')),el(p,'small',date+' · '+name(row.calendar)));list.append(item)}
  section.append(list);
 }
 const main=p.shadowRoot.querySelector('main'),target=main.querySelector('.calendar');if(target)target.before(section);else main.append(section);
 if(s.auto&&!s.loaded&&!s.busy&&s.ids.length)queueMicrotask(()=>{if(p.isConnected&&permitted(p)&&s.week===currentWeek(p)&&!s.loaded&&!s.busy)load(p,s)});
}
export function installCalendarUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,original=Panel.prototype.render,connect=Panel.prototype.connectedCallback,disconnect=Panel.prototype.disconnectedCallback;
 Panel.prototype.connectedCallback=function(){this._calendarVisibility=()=>{if(this.ownerDocument.hidden){clear(record(this));if(!this.activeDialog)this.render()}else if(permitted(this)&&!this.activeDialog)this.render()};this.ownerDocument.addEventListener('visibilitychange',this._calendarVisibility);connect.call(this)};
 Panel.prototype.disconnectedCallback=function(){this.ownerDocument.removeEventListener('visibilitychange',this._calendarVisibility);clear(record(this));disconnect.call(this)};
 Panel.prototype.render=function(){original.call(this);const s=record(this);if(!permitted(this)){clear(s);return}if(this.activeDialog)return;renderCalendar(this,s,t)};
}

// The planning surface shares the native calendar selection; content stays in memory.
import {householdType} from './household-words.js?v=0.92.0-beta.10';
import {micInField,fillAppointment} from './dictation.js?v=0.92.0-beta.10';
import {uiLanguage} from './i18n.js?v=0.92.0-beta.10';
import {photoText,photoUpload} from './photo-text.js?v=0.92.0-beta.10';
import {hiddenLabel,visibilityEditor} from './calendar-privacy.js?v=0.92.0-beta.10';
import {isSchool,openSchool,schoolFacts,schoolRows,schoolTitle} from './school-calendar.js?v=0.92.0-beta.10';
import {connectHelp} from './calendar-connect.js?v=0.92.0-beta.10';
import {CALENDAR_PLANNER_CSS} from './design-rules.js?v=0.92.0-beta.10';
import {eventAgendaDays,eventBars,barRows,calendarLocalDate,sortEvents,calendarProjection,CALENDAR_PAGE_SIZE} from './calendar-ui.js?v=0.92.0-beta.10';
const records=new WeakMap(), DATE=/^\d{4}-\d{2}-\d{2}$/, TTL=5*60*1000;
const dayAt=(d,n)=>{const a=new Date(d+'T12:00:00Z');a.setUTCDate(a.getUTCDate()+n);return a.toISOString().slice(0,10)};
const monthStart=d=>d.slice(0,7)+'-01';
export function monthGrid(day){
 const first=monthStart(day),d=new Date(first+'T12:00:00Z'),start=dayAt(first,-((d.getUTCDay()+6)%7));
 d.setUTCMonth(d.getUTCMonth()+1);const next=d.toISOString().slice(0,10),last=dayAt(next,-1),end=dayAt(last,7-((new Date(last+'T12:00:00Z').getUTCDay()+6)%7));
 return {start,end,days:Array.from({length:Math.round((Date.parse(end)-Date.parse(start))/86400000)},(_,i)=>dayAt(start,i))};
}
function monthMove(day,n){const d=new Date(monthStart(day)+'T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,10)}
function localDateTime(value,zone){
 if(DATE.test(value||''))return value;
 if(!value||!Number.isFinite(Date.parse(value)))return '';
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value));
 const f=k=>parts.find(p=>p.type===k)?.value;
 return f('year')+'-'+f('month')+'-'+f('day')+'T'+f('hour')+':'+f('minute');
}
function importTime(value,zone){return !value?'':DATE.test(value)?value:/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(value)?value.slice(0,16):localDateTime(value,zone)}
function clock(value,zone){return DATE.test(value)?'':localDateTime(value,zone).slice(11)}
export function timeInZone(local,zone){
 // Solve the local wall clock against the selected zone, independent of the browser zone.
 const desired=Date.parse(local+'Z');let guess=desired;
 for(let i=0;i<4;i++){const rendered=localDateTime(new Date(guess).toISOString(),zone),diff=desired-Date.parse(rendered+'Z');if(!diff)return guess;guess+=diff}
 return NaN;
}
export function moveEventDraft(row,day,zone){
 const start=localDateTime(row.start,zone),end=localDateTime(row.end,zone),offset=Math.round((Date.parse(day)-Date.parse(start.slice(0,10)))/86400000);
 return {...row,start:dayAt(start.slice(0,10),offset)+start.slice(10),end:dayAt(end.slice(0,10),offset)+end.slice(10)};
}
export function commonFreeSlots({day,people,selected,mapping,rows,incomplete=[],duration=60,zone='UTC',from=8,to=20}){
 if(!DATE.test(day)||!selected.length||!Number.isInteger(duration)||duration<15||duration>720)return [];
 const members=people.filter(p=>selected.includes(p.id));
 if(members.length!==selected.length||members.some(p=>!mapping[p.id]?.length||mapping[p.id].some(c=>incomplete.includes(c))||(p.absences||[]).some(a=>a.start<=day&&a.end>=day)))return [];
 const calendars=new Set(members.flatMap(p=>mapping[p.id])),busy=[];
 for(const row of rows.filter(r=>calendars.has(r.calendar))){
  if(DATE.test(row.start)){if(row.start<=day&&day<row.end)return [];continue}
  const a=Date.parse(row.start),b=Date.parse(row.end);if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a)return [];
  busy.push([a,b]);
 }
 const slots=[];for(let m=from*60;m+duration<=to*60;m+=30){
  const local=min=>day+'T'+String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0');
  const start=local(m),end=local(m+duration),a=timeInZone(start,zone),b=timeInZone(end,zone);
  if(Number.isFinite(a)&&Number.isFinite(b)&&b-a===duration*60000&&!busy.some(([x,y])=>a<y&&b>x))slots.push({start,end});
 }return slots;
}
function node(p,tag,txt,cls){const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n}
function button(p,label,fn,attr){const b=node(p,'button',label);b.type='button';if(attr)b.setAttribute(attr,'');b.addEventListener('click',e=>{e.stopPropagation();fn(e)});return b}
function field(p,label,tag,value,change,options={}){
 const l=node(p,'label',label),n=node(p,tag);if(options.type)n.type=options.type;if(options.maxLength)n.maxLength=options.maxLength;
 if(options.required)n.required=true;if(options.min)n.min=options.min;if(options.max)n.max=options.max;
 if(options.choices)for(const [v,title] of options.choices){const o=node(p,'option',title);o.value=v;n.append(o)}
 n.value=value??'';n.addEventListener('input',()=>change(n.value));l.append(n);return [l,n];
}
function scope(p,s){return JSON.stringify([p.hass?.user?.id,p.accessEpoch,s.ids,s.ids.filter(id=>p.platformClient.entityStates('calendar')[id]&& !['unavailable','unknown'].includes(p.platformClient.entityStates('calendar')[id].state))])}
function allowed(p){return !!(p.isConnected&&p.tab==='week'&&p.hass?.user?.id&&p.data?.access&&!p.data.access.restricted&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard&&!p.ownerDocument.hidden&&p.getAttribute('data-device-mode')!=='kiosk')}
export function calendarPlannerHasDraft(p){const r=records.get(p);return !!(r&&allowed(p)&&(r.draft||r.busy&&r.mode!=='week'))}
export function clearCalendarPlanner(p){const r=records.get(p);if(r)r.generation++;records.delete(p)}
function record(p,s){const key=scope(p,s);let r=records.get(p);if(r?.key!==key){clearCalendarPlanner(p);r={key,mode:'week',day:p.data.today,generation:0,rows:[],caps:{},incomplete:[],loaded:false,busy:false,error:'',filter:'',duration:60,selected:[],draft:null,importDrafts:[],importText:'',status:''};records.set(p,r)}return r}
function live(p,r,s){return allowed(p)&&records.get(p)===r&&r.key===scope(p,s)}
function range(r){return r.mode==='month'?monthGrid(r.day):{start:r.day,end:dayAt(r.day,1),days:[r.day]}}
function planMapping(p,s){const out={};for(const person of p.data.people||[]){const ids=p.dashboardLayout?.calendars?.people?.[person.id];if(Array.isArray(ids))out[person.id]=ids.filter(id=>s.ids.includes(id));else out[person.id]=s.ids.includes(person.calendar?.entity)?[person.calendar.entity]:[]}return out}
// Apple and other CalDAV calendars: single events can be changed here, series only in the calendar app.
const fixedSeries=(r,row)=>r.caps[row?.calendar]?.series===false&&!!(row.rrule||row.recurrence_id);
function permittedRow(r,row,action){return !!(!fixedSeries(r,row)&&r.loaded&&Date.now()<r.expires&&!r.busy&&!r.error&&!r.incomplete.includes(row.calendar)&&r.caps[row.calendar]?.[action]&&row.uid)}
async function load(p,s,r,ids,force=false){
 if(!live(p,r,s)||r.mode==='week'&&!r.compose||r.busy||!p.platformClient.isOnline()||(!ids.length&&r.mode!=='month'))return;
 const win=range(r),key=JSON.stringify([ids,win.start,win.end]);
 if(!force&&r.loaded&&r.range===key&&Date.now()<r.expires)return;
 r.busy=true;r.error='';r.loaded=false;r.rows=[];r.tasks=[];r.caps={};const generation=++r.generation;r.range=key;p.render();
 try{
  const result=await p.request('calendar_plan',{action:'read',calendars:ids,start:win.start,end:win.end,include_tasks:r.mode==='month'});
  if(!live(p,r,s)||r.generation!==generation||!p.platformClient.isOnline())return;
  if(result?.start!==win.start||result?.end!==win.end||!Array.isArray(result.events)||!result.capabilities)throw Error('Invalid calendar response');
  r.tasks=Array.isArray(result.tasks)?result.tasks:[];
  r.rows=sortEvents(result.events.filter(x=>ids.includes(x?.calendar))).slice(0,10000);
  r.caps=Object.fromEntries(ids.filter(id=>result.capabilities[id]).map(id=>[id,result.capabilities[id]]));
  r.incomplete=[...new Set([...(Array.isArray(result.incomplete)?result.incomplete.filter(id=>ids.includes(id)):ids),...s.ids.filter(id=>!ids.includes(id))])];r.loaded=true;r.expires=Date.now()+TTL;
 }catch(e){if(live(p,r,s)&&r.generation===generation){r.error=e?.code||'unavailable';r.loaded=false;r.expires=Date.now()+TTL}}
 finally{if(live(p,r,s)&&r.generation===generation){r.busy=false;p.render()}}
}
function newDraft(r,day,calendar,start,end){
 r.draft={calendar,summary:'',description:'',location:'',start:start||day+'T09:00',end:end||day+'T10:00',rrule:'',scope:'single',allDay:DATE.test(start||''),original:null,kind:'event'};r.status='';
}
function editDraft(r,row,zone,moveTo){
 const d=moveTo?moveEventDraft(row,moveTo,zone):{...row,start:localDateTime(row.start,zone),end:localDateTime(row.end,zone)};
 r.draft={...d,allDay:DATE.test(row.start),original:row,scope:row.rrule&&!row.recurrence_id?'series':'single',kind:'event'};r.status='';
}
function resetRange(r){r.monthSelection=null;r.generation++;r.loaded=false;r.busy=false;r.rows=[];r.tasks=[];r.caps={};r.error='';r.expires=0;r.draft=null;r.shownDraft=null;r.importDrafts=[];r.importText='';r.status='';r.importOpen=false;r.drag=null;r.compose=null}
function dateLabel(day,locale){return new Intl.DateTimeFormat(locale,{timeZone:'UTC',weekday:'short',day:'2-digit',month:'2-digit'}).format(new Date(day+'T12:00:00Z'))}
const writableIds=(r,ids)=>ids.filter(id=>r.caps[id]?.create&&!r.incomplete.includes(id));
/** Which calendar a new event goes to: the last one used, then one of your own, then the first that allows it. */
function firstCalendar(p,s,r,ids){const free=writableIds(r,ids),own=planMapping(p,s)[p.data.self_person]||[];return free.includes(r.lastCalendar)?r.lastCalendar:own.find(id=>free.includes(id))||free[0]||''}
/** A new event, or a tapped one, from any calendar view. The week view first asks what its calendars allow. */
export function composeEvent(p,s,ids,row=null){
 if(!allowed(p)||!DATE.test(p.data.today||''))return;
 const r=record(p,s);if(r.busy||r.draft)return;
 r.status='';p.notice='';r.importOpen=false;r.compose={row};
 if(r.mode==='week'){r.day=row?localDateTime(row.start,p.platformClient.timeZone()).slice(0,10):p.selectedDay||(p.data.calendar_week===p.data.week?p.data.today:(p.data.calendar_week||p.data.today));r.loaded=false;r.range=null;r.error=''}
 p.render();
}
/** Turn the wish into an open form as soon as the calendars have answered. Returns true while the help is shown instead. */
function prepareCompose(p,s,r,ids,t,zone){
 if(!r.compose||r.draft||r.busy)return false;
 if(!r.compose.row&&(!ids.length||r.loaded&&!r.incomplete.length&&!writableIds(r,ids).length))return true;
 if(!r.loaded)return false;
 const row=r.compose.row;
 if(row){const found=r.rows.find(x=>x.calendar===row.calendar&&(x.summary||'')===(row.summary||'')&&(DATE.test(x.start)?x.start===row.start:Date.parse(x.start)===Date.parse(row.start)));if(found)editDraft(r,found,zone);else{r.compose=null;p.notice=t('Der Termin wurde zwischenzeitlich geändert. Bitte neu laden.','The event changed. Please reload.')}}
 else{const id=firstCalendar(p,s,r,ids);if(id)newDraft(r,r.mode==='month'&&r.monthSelection||r.day,id);else{r.compose=null;r.status=t('Kalenderdaten nicht verfügbar. Aktualisiere die Ansicht.','Calendar data unavailable. Refresh the view.')}}
 return false;
}
function helpBox(p,r,t){const box=connectHelp(p,t);box.classList.add('calendar-planner-editor');const close=button(p,t('Schließen','Close'),()=>{r.compose=null;p.render()});box.querySelector('.connect-guide-choose').append(close);return box}
async function mutate(p,s,r,ids,action,t){
 const d=r.draft;if(!d||!live(p,r,s)||r.busy||!p.platformClient.isOnline()||!r.loaded||!r.caps[d.calendar]?.[action]||r.incomplete.includes(d.calendar))return;
 if(Date.now()>=r.expires){r.status=t('Kalenderdaten sind veraltet. Aktualisiere vor dem Speichern.','Calendar data is stale. Refresh before saving.');p.render();return}
 const original=d.original;
 if(action!=='create'&&(!original||!permittedRow(r,original,action)))return;
 if(action!=='delete'&&(!d.summary.trim()||!d.start||!d.end||d.end<=d.start||DATE.test(d.start)!==DATE.test(d.end))){r.status=t('Prüfe Titel, Beginn und Ende.','Check title, start and end.');p.render();return}
 if(action==='delete'&&!await p.confirmDialog(t('Diesen Termin wirklich löschen?','Delete this event?')+(d.scope==='series'?t(' Die gesamte Serie wird gelöscht.',' The entire series will be deleted.'):d.scope==='future'?t(' Auch alle zukünftigen Termine der Serie werden gelöscht.',' Future occurrences will also be deleted.'):'')))return;
 if(!live(p,r,s)||r.draft!==d||!p.platformClient.isOnline())return;
 const start=original&&d.start===localDateTime(original.start,p.platformClient.timeZone())?original.start:d.start,end=original&&d.end===localDateTime(original.end,p.platformClient.timeZone())?original.end:d.end;
 const payload={action,calendar:d.calendar,...(original?{uid:original.uid,recurrence_id:original.recurrence_id||'',scope:d.scope,expected:original}:{}),...(action!=='delete'?{event:{summary:d.summary,start,end,description:d.description||'',location:d.location||'',rrule:d.rrule||''}}:{}),...(action==='create'&&d.hide?.length?{hide:d.hide}:{})};
 r.busy=true;r.status='';p.render();
 try{const response=await p.request('calendar_plan',payload);if(!live(p,r,s))return;if(response?.saved!==true)throw Error('Failed');if(Number.isInteger(d.importIndex))r.importDrafts=r.importDrafts.filter((_,i)=>i!==d.importIndex);r.lastCalendar=d.calendar;r.draft=null;r.shownDraft=null;r.compose=null;r.status=action==='delete'?t('Termin gelöscht.','Event deleted.'):t('Termin gespeichert.','Event saved.');if(r.mode==='week')p.notice=r.status;s.expires=1;}
 catch(e){if(live(p,r,s)){r.status=e?.code==='conflict'?t('Der Termin wurde zwischenzeitlich geändert. Bitte neu laden.','The event changed. Please reload.'):e?.code==='calendar_people'?t('Zu diesem Termin sind Personen eingeladen. Ändere ihn in deiner Kalender-App, damit alle Bescheid bekommen.','People are invited to this event. Change it in your calendar app so everyone is told.'):e?.code==='calendar_series'?t('Dieser Termin wiederholt sich. Serien änderst du in deiner Kalender-App.','This event repeats. Change series in your calendar app.'):t('Änderung nicht bestätigt. Bitte aktualisieren, bevor du es erneut versuchst.','Change not confirmed. Refresh before trying again.');r.draft=null;r.compose=null;if(r.mode==='week'){p.notice=r.status;s.expires=1}}}
 finally{if(live(p,r,s)){r.busy=false;r.loaded=false;r.error='';r.expires=0;if(r.mode==='week')p.render();else await load(p,s,r,ids,true)}}
}
const wallMinutes=v=>Date.parse((DATE.test(v||'')?v+'T00:00':v)+':00Z')/6e4,wallText=(m,day)=>new Date(m*6e4).toISOString().slice(0,day?10:16);
function renderEditor(p,s,r,ids,name,t,zone,box){
 const d=r.draft;if(!d)return;
 const form=node(p,'form',undefined,'calendar-planner-editor');form.dataset.calendarPlannerEditor='true';
 form.append(node(p,'h3',d.original?t('Termin bearbeiten','Edit Event'):t('Neuer Termin','New Event')));
 const inputs=node(p,'div',undefined,'calendar-planner-fields');
 const bind=(key)=>(v)=>{d[key]=v};
 const writable=ids.filter(id=>r.caps[id]?.create&&!r.incomplete.includes(id));
 const [source]=field(p,t('Kalender','Calendar'),'select',d.calendar,v=>{d.calendar=v;p.render()},{choices:(d.original?[d.calendar]:writable).map(id=>[id,name(id)])});
 const fixed=!!d.original&&fixedSeries(r,d.original),readOnly=!!(d.original&&(fixed||!d.original.uid||!r.caps[d.calendar]?.update||d.original.rrule&&!d.original.recurrence_id||r.incomplete.includes(d.calendar)));
 {const [label,input]=field(p,t('Titel','Title'),'input',d.summary,bind('summary'),{required:true,maxLength:250});inputs.append(label);
  // A new appointment takes day and time from what was said. An existing one only gets the title.
  if(!r.busy&&!readOnly)micInField(p,t,input,{hint:d.original?'':t('Zum Beispiel: Zahnarzt morgen um 15 Uhr.','For example: dentist tomorrow at 3 pm.'),use:text=>{if(d.original)d.summary=text.slice(0,250);else Object.assign(d,fillAppointment(text,p.data.today,uiLanguage(p.hass),d,day=>dayAt(day,1)));d.summary=d.summary.slice(0,250);p.render()}})}
 const dayLabel=node(p,'label',t('Ganztägig','All day')),check=node(p,'input');check.type='checkbox';check.checked=d.allDay;
 check.addEventListener('change',()=>{d.allDay=check.checked;d.start=d.allDay?d.start.slice(0,10):d.start+'T09:00';d.end=d.allDay?d.end.slice(0,10):d.end+'T10:00';if(d.end<=d.start)d.end=d.allDay?dayAt(d.start,1):d.start.slice(0,10)+'T10:00';p.render()});dayLabel.prepend(check);inputs.append(dayLabel);
 const [from,fromInput]=field(p,t('Beginn','Starts'),'input',d.start,bind('start'),{type:d.allDay?'date':'datetime-local',required:true}),[to,toInput]=field(p,d.allDay?t('Letzter Tag','Last day'):t('Ende','Ends'),'input',d.allDay&&d.end?dayAt(d.end,-1):d.end,d.allDay?v=>{d.end=DATE.test(v)?dayAt(v,1):''}:bind('end'),{type:d.allDay?'date':'datetime-local',required:true});
 // A later start takes the end along, so an event keeps its length.
 let before=d.start;fromInput.addEventListener('change',()=>{const a=wallMinutes(before),b=wallMinutes(d.start),end=wallMinutes(d.end);if(Number.isFinite(a)&&Number.isFinite(b)&&Number.isFinite(end)&&end>a){d.end=wallText(end+b-a,d.allDay);toInput.value=d.allDay?dayAt(d.end,-1):d.end}if(Number.isFinite(b))before=d.start});
 inputs.append(from,to,source);
 if(!d.original){
  const kinds=[[ 'event',t('Termin','Event')],['pickup',t('Abholen','Pick-up')],['dropoff',t('Bringen','Drop-off')]];
  inputs.append(field(p,t('Art','Type'),'select',d.kind,v=>{d.kind=v;p.render()},{choices:kinds})[0]);
 }
 if(d.kind!=='event'&&!d.original){
  const people=p.data.people||[],opts=[['',t('Bitte auswählen','Select')],...people.map(x=>[x.id,x.name])];
  const assign=()=>{const child=people.find(x=>x.id===d.child),driver=people.find(x=>x.id===d.driver);if(child&&driver){d.summary=(d.kind==='pickup'?t('Abholen','Pick-up'):t('Bringen','Drop-off'))+': '+child.name+' · '+driver.name;d.description=t('Kind: ','Child: ')+child.name+'\n'+t('Fahrdienst: ','Driver: ')+driver.name+'\nAlltagshub transport: '+d.kind;const match=planMapping(p,s)[driver.id]?.find(id=>writable.includes(id));if(match)d.calendar=match;p.render()}};
  inputs.append(field(p,t('Kind','Child'),'select',d.child,v=>{d.child=v;assign()},{choices:opts})[0],field(p,t('Fahrdienst','Driver'),'select',d.driver,v=>{d.driver=v;assign()},{choices:opts})[0]);
 }
 inputs.append(field(p,t('Ort','Location'),'input',d.location,bind('location'),{maxLength:500})[0],field(p,t('Notizen','Notes'),'textarea',d.description,bind('description'),{maxLength:8000})[0]);
 if(!fixed&&d.original&&(d.original.recurrence_id||d.original.rrule)){
  inputs.append(field(p,t('Serienänderung','Recurring event scope'),'select',d.scope,v=>{d.scope=v;p.render()},{choices:[...(d.original.recurrence_id?[['single',t('Nur diesen Termin','This occurrence only')],['future',t('Diesen und zukünftige Termine','This and future occurrences')]]:[]),['series',t('Ganze Serie löschen','Delete Entire Series')]]})[0]);
 }
 if(!d.original||d.scope==='future'){
  const repeat=[['',t('Keine Wiederholung','Does not repeat')],['FREQ=DAILY',t('Täglich','Daily')],['FREQ=WEEKLY',t('Wöchentlich','Weekly')],['FREQ=MONTHLY',t('Monatlich','Monthly')],['FREQ=YEARLY',t('Jährlich','Yearly')]];
  if(d.rrule&&!repeat.some(([v])=>v===d.rrule))repeat.push([d.rrule,t('Bestehende Regel','Existing rule')+' · '+d.rrule]);
  inputs.append(field(p,t('Wiederholung','Repeat'),'select',d.rrule,v=>{d.rrule=v;p.render()},{choices:repeat})[0]);
  if(d.rrule)inputs.append(field(p,t('Wiederholungsregel (optional anpassen)','Recurrence rule (optional edit)'),'input',d.rrule,bind('rrule'),{maxLength:500})[0]);
 }
 if(readOnly||r.busy)for(const n of inputs.querySelectorAll('input,textarea,select'))if(!n.closest('label')?.textContent.includes(t('Serienänderung','Recurring event scope'))||r.busy)n.disabled=true;
 if(d.kind!=='event'&&!d.original&&d.driver){
  const person=(p.data.people||[]).find(x=>x.id===d.driver),mapped=planMapping(p,s)[d.driver]||[],day=(d.start||'').slice(0,10),a=d.allDay?NaN:timeInZone(d.start,zone),b=d.allDay?NaN:timeInZone(d.end,zone);
  const known=mapped.length&&mapped.every(id=>!r.incomplete.includes(id)&&ids.includes(id))&&Number.isFinite(a)&&Number.isFinite(b)&&eventAgendaDays({start:d.start,end:d.end},range(r).days,zone).length;
  const clash=person?.absences?.some(x=>x.start<=day&&x.end>=day)||r.rows.some(row=>mapped.includes(row.calendar)&&(DATE.test(row.start)?row.start<=day&&day<row.end:a<Date.parse(row.end)&&b>Date.parse(row.start)));
  if(clash||!known)form.append(node(p,'p',clash?t('Die fahrende Person ist möglicherweise verhindert. Prüfe den Termin.','Driver may be unavailable. Review this appointment.'):t('Verfügbarkeit der fahrenden Person nicht bestätigt.','Driver availability is not confirmed.')));
 }
 if(d.warnings?.length)form.append(node(p,'p',t('Prüfe alle Angaben mit dem Original. Ausnahmen, unklare Daten und Einladungsantworten werden nicht automatisch übernommen.','Review all fields against the original. Exceptions, unclear dates and invitation responses are not imported automatically.')));
 if(readOnly)form.append(node(p,'p',fixed?t('Dieser Termin wiederholt sich. Serien änderst du in deiner Kalender-App, zum Beispiel in Apple Kalender.','This event repeats. Change series in your calendar app, for example in Apple Calendar.'):t('Diesen Kalender kannst du hier nur ansehen. Ändere den Termin dort, wo er herkommt.','You can only view this calendar here. Change the event where it comes from.'),'calendar-planner-note'));
 const visibility=visibilityEditor(p,t,d,{busy:r.busy,saved:()=>{r.expires=0}});form.append(inputs,visibility);
 const actions=node(p,'div',undefined,'calendar-planner-actions'),save=node(p,'button',t('Speichern','Save'));save.type='submit';save.className='active';save.dataset.calendarPlanSave='';
 save.disabled=r.busy||readOnly||d.scope==='series'||!r.loaded||!r.caps[d.calendar]?.[d.original?'update':'create'];
 form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();if(d.kind!=='event'&&!d.original&&(!d.child||!d.driver||d.child===d.driver)){r.status=t('Wähle ein Kind und eine andere Person für den Fahrdienst.','Choose a child and a different driver.');p.render();return}if(!save.disabled)mutate(p,s,r,ids,d.original?'update':'create',t)});
 if(!readOnly)actions.append(save);
 if(d.original?.uid&&!fixed&&r.caps[d.calendar]?.delete&&!r.incomplete.includes(d.calendar)){const del=button(p,t('Löschen','Delete'),()=>mutate(p,s,r,ids,'delete',t),'data-calendar-plan-delete');del.disabled=r.busy;actions.append(del)}
 const cancel=button(p,readOnly?t('Schließen','Close'):t('Verwerfen','Discard'),()=>{r.draft=null;r.shownDraft=null;r.compose=null;r.status='';p.render()},'data-calendar-plan-cancel');cancel.disabled=r.busy;actions.append(cancel);form.append(actions);box.append(form);
 if(r.shownDraft!==d){r.shownDraft=d;queueMicrotask(()=>{if(form.isConnected){const top=form.getBoundingClientRect().top;if(top<0||top>innerHeight*.6)form.scrollIntoView({block:'start'});form.querySelector('input:not(:disabled),button:not(:disabled)')?.focus({preventScroll:true})}})}
}
// Pulling the end of an event opens the same editable draft with a new last day. Nothing is saved before someone confirms it.
export function lastDayDraft(row,day,zone){
 const start=localDateTime(row.start,zone),end=localDateTime(row.end,zone);if(DATE.test(start))return {start,end:dayAt(day<start?start:day,1)};
 const next=day+end.slice(10);return {start,end:next>start?next:end};
}
function growHandle(p,r,row,zone,t,grid){
 const grip=node(p,'span',undefined,'calendar-plan-grow'),bar=()=>grip.closest('button');grip.setAttribute('aria-hidden','true');grip.title=t('Ziehen, um den Termin zu verlängern','Drag to make the event longer');
 const start=localDateTime(row.start,zone).slice(0,10);let to='';
 const show=()=>{for(const cell of grid.querySelectorAll('[data-calendar-plan-day]')){const day=cell.dataset.calendarPlanDay;cell.classList.toggle('is-planned',!!to&&day>=start&&day<=to)}};
 grip.addEventListener('pointerdown',e=>{if(e.button>0||r.draft)return;e.preventDefault();e.stopPropagation();bar().draggable=false;grip.setPointerCapture(e.pointerId);to='';r.growing=true});
 grip.addEventListener('pointermove',e=>{if(!grip.hasPointerCapture?.(e.pointerId))return;const day=dayUnder(grid,e);if(day){to=day<start?start:day;show()}});
 const end=(e,keep)=>{if(!r.growing)return;r.growing=false;const day=to;to='';show();bar().draggable=true;if(!keep||!day)return;const next=lastDayDraft(row,day,zone);if(next.end===localDateTime(row.end,zone))return;editDraft(r,row,zone);Object.assign(r.draft,next);p.render()};
 grip.addEventListener('pointerup',e=>end(e,true));grip.addEventListener('pointercancel',e=>end(e,false));
 return grip;
}
const dayUnder=(grid,e)=>[...grid.querySelectorAll('[data-calendar-plan-day]')].find(cell=>{const x=cell.getBoundingClientRect();return e.clientX>=x.left&&e.clientX<x.right&&e.clientY>=x.top&&e.clientY<x.bottom})?.dataset.calendarPlanDay||'';
function eventButton(p,r,row,day,name,t,zone){
 if(isSchool(row)){
  // Shown here, changed on the timetable page.
  const b=button(p,'',()=>{if(!r.busy&&!r.draft)openSchool(p)},'data-calendar-school');b.className='calendar-plan-event is-school';b.classList.toggle('is-off',row.off);
  b.append(node(p,'small',clock(row.start,zone)||t('Ganztägig','All day')),schoolTitle(p,t,'strong',row),schoolFacts(p,t,row));b.disabled=!!r.draft||r.busy;return b;
 }
 const b=button(p,'',()=>{if(r.busy||r.draft||!r.loaded)return;editDraft(r,row,zone);p.render()},'data-calendar-plan-event');
 b.className='calendar-plan-event';b.append(node(p,'small',clock(row.start,zone)||t('Ganztägig','All day')),node(p,'strong',row.summary||t('Termin','Event')),node(p,'small',name(row.calendar)));
 if(row.hide?.length)b.append(node(p,'small',hiddenLabel(p,t,row.hide),'calendar-hidden-mark'));
 if(row.rrule||row.recurrence_id)b.append(node(p,'small',t('Wiederholt','Repeats')));
 b.disabled=!!r.draft||r.busy||!r.loaded;
 b.draggable=!r.draft&&permittedRow(r,row,'update');
 // Dragging opens the same editable draft. A drop never submits a calendar mutation.
 b.addEventListener('dragstart',e=>{if(!b.draggable){e.preventDefault();return}r.drag=row;e.dataTransfer.setData('text/plain','calendar-event');e.dataTransfer.effectAllowed='move'});
 b.addEventListener('dragend',()=>{r.drag=null});
 return b;
}
function renderMonth(p,s,r,ids,rows,name,t,locale,zone,box){
 const grid=node(p,'div',undefined,'calendar-planner-month'),days=monthGrid(r.day).days,byDay=new Map(days.map(day=>[day,[]]));
 const saved=new Map(days.map(day=>[day,[]]));
 const visible=row=>(p.calendarTaskVisible?.(row)??true)&&(!p.filter||row.person===p.filter)&&
  (p.roomVisible?.(row)??true)&&(!p.focusFilter||p.focusFilter==='all'||(!row.done&&!row.skipped&&
  (p.focusFilter==='priority'?row.priority==='high':!row.person)));
 const known=new Map();
 for(const task of [...(r.tasks||[]),...(p.data.calendar_rows||p.data.rows||[])]){
  if(task.id&&saved.has(task.date)&&!task.private&&!['private','confidential'].includes(task.visibility))known.set(task.id,task);
 }
 for(const task of known.values())if(visible(task))saved.get(task.date).push(task);
 for(const row of rows)for(const day of eventAgendaDays(row,days,zone))byDay.get(day).push(row);
 const bars=eventBars(rows,days,zone),place=(n,week,column,wide=1)=>{n.style.gridRow=String(week+2);n.style.gridColumn=(column+1)+' / span '+wide;return n};
 for(const day of days.slice(0,7))grid.append(node(p,'div',new Intl.DateTimeFormat(locale,{weekday:'short',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z')),'calendar-plan-weekday'));
 for(const [index,day] of days.entries()){
  const week=Math.floor(index/7),column=index%7,used=barRows(bars,week,column),barred=new Set(bars.filter(x=>x.week===week&&x.from<=column&&column<=x.to).map(x=>x.row));
  const cell=node(p,'section',undefined,'calendar-plan-day');cell.dataset.calendarPlanDay=day;if(day.slice(0,7)!==r.day.slice(0,7))cell.classList.add('outside-month');if(day===p.data.today)cell.classList.add('is-today');
  const items=byDay.get(day);
  const head=button(p,String(Number(day.slice(-2))),()=>{
   r.monthSelection=day;
   selectDay(day);
  },'data-calendar-plan-open-day');
  head.className='calendar-plan-date';
  head.setAttribute('aria-label',dateLabel(day,locale)+' · '+t('Termine','Events')+' '+items.length+' · '+t('Aufgaben','Tasks')+' '+saved.get(day).length);
  head.setAttribute('aria-pressed','false');
  if(day===p.data.today)head.setAttribute('aria-current','date');
  if(items.some(x=>!barred.has(x))||saved.get(day).length)head.dataset.hasEvents='true';
  head.disabled=r.busy||!!r.draft;
  cell.append(head);place(cell,week,column);
  // Bars lie over the days. The cell keeps their space free.
  if(used){const space=node(p,'span',undefined,'calendar-plan-space');space.setAttribute('aria-hidden','true');space.style.setProperty('--bars',String(used));cell.append(space)}
  const single=items.filter(x=>!barred.has(x)),fits=used>1?1:2;
  for(const row of single.slice(0,fits)){const entry=eventButton(p,r,row,day,name,t,zone);if(DATE.test(row.start)&&entry.draggable)entry.append(growHandle(p,r,row,zone,t,grid));cell.append(entry)}
  if(single.length>fits){
   const more=button(p,'+'+(single.length-fits)+' '+t('weitere','more'),()=>{
    head.click();detail.scrollIntoView({block:'nearest'});detail.focus({preventScroll:true});
   });
   more.className='month-more';more.disabled=head.disabled;cell.append(more)
  }
  const tasks=saved.get(day);
  if(tasks.length)cell.append(node(p,'small',tasks.length+' '+t(tasks.length===1?'Aufgabe':'Aufgaben',tasks.length===1?'task':'tasks'),'month-task-count'));
  grid.append(cell);
 }
 for(const bar of bars){
  const n=place(eventButton(p,r,bar.row,days[bar.week*7+bar.from],name,t,zone),bar.week,bar.from,bar.to-bar.from+1);n.classList.add('calendar-plan-bar');n.classList.toggle('goes-on',bar.after);n.classList.toggle('came-before',bar.before);n.style.setProperty('--lane',String(bar.lane));
  const last=eventAgendaDays(bar.row,Array.from({length:400},(_,i)=>dayAt(localDateTime(bar.row.start,zone).slice(0,10),i)),zone).at(-1);n.append(node(p,'span',t('bis ','until ')+dateLabel(last,locale),'calendar-plan-until'));
  if(!bar.after&&n.draggable)n.append(growHandle(p,r,bar.row,zone,t,grid));grid.append(n);
 }
 // A long event moves by as many days as it was pulled, no matter where it was taken hold of.
 grid.addEventListener('dragstart',e=>{r.dragDay=dayUnder(grid,e)});
 grid.addEventListener('dragover',e=>{if(r.drag&&permittedRow(r,r.drag,'update')&&dayUnder(grid,e)){e.preventDefault();e.dataTransfer.dropEffect='move'}});
 grid.addEventListener('drop',e=>{
  const day=dayUnder(grid,e);if(!day)return;e.preventDefault();if(!live(p,r,s)||r.draft||!r.drag||!permittedRow(r,r.drag,'update'))return;
  const row=r.drag,first=localDateTime(row.start,zone).slice(0,10),held=eventAgendaDays(row,[r.dragDay||first],zone)[0]||first;r.drag=null;
  editDraft(r,row,zone,dayAt(first,Math.round((Date.parse(day)-Date.parse(held))/864e5)));p.render();
 });
 const detail=node(p,'div',undefined,'month-agenda');
 detail.tabIndex=-1;detail.setAttribute('aria-live','polite');
 function selectDay(day){
  for(const cell of grid.querySelectorAll('[data-calendar-plan-day]')){
   cell.firstElementChild.setAttribute('aria-pressed',String(cell.dataset.calendarPlanDay===day));
  }
  const heading=node(p,'div',undefined,'month-agenda-heading');
  heading.append(node(p,'h3',new Intl.DateTimeFormat(locale,{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(day+'T12:00Z'))));
  detail.replaceChildren(heading);
  const items=byDay.get(day);
  for(const row of items){
   const entry=eventButton(p,r,row,day,name,t,zone);
   entry.removeAttribute('data-calendar-plan-event');
   if(!isSchool(row))entry.querySelector('strong').prepend(t('Termin · ','Event · '));
   detail.append(entry);
  }
  const tasks=saved.get(day);
  for(const task of tasks){
   const state=task.skipped?t('Ausgesetzt','Skipped'):task.done?t('Erledigt','Completed'):t('Offen','Open');
   const entry=node(p,'div',undefined,'month-task');entry.append(node(p,'small',state),node(p,'strong',task.name));
   if(task.done||task.skipped)entry.classList.add('is-done');detail.append(entry);
  }
  if(!items.length&&!tasks.length&&r.loaded&&!r.incomplete.length)detail.append(node(p,'small',t('Keine passenden Einträge','No matching entries')));
  if(s.eventFilter?.kind!=='events')detail.append(node(p,'small',t('Nur gespeicherte Aufgaben im Wochenplan.','Only saved tasks from the weekly planner.')));
 }
 const selected=byDay.has(r.monthSelection)?r.monthSelection:r.day;
 selectDay(selected);box.append(grid,detail);
}
async function saveMapping(p,s,r,mapping,t){
 if(!live(p,r,s)||!p.dashboardLoaded||!p.dashboardLayout||r.busy)return;
 const layout={...p.dashboardLayout,calendars:{ids:[...s.ids],kinds:s.kinds,dashboard:s.dashboard,people:mapping}};
 r.busy=true;p.render();
 try{const result=await p.request('dashboard',{action:'save',layout});if(live(p,r,s)){if(!result?.calendars)throw Error('Invalid layout');p.dashboardLayout=result;r.status=t('Kalenderzuordnung gespeichert.','Calendar assignments saved.');r.assignOpen=false;r.mappingDraft=null}}
 catch{if(live(p,r,s))r.status=t('Kalenderzuordnung konnte nicht gespeichert werden.','Calendar assignments could not be saved.')}
 finally{if(live(p,r,s)){r.busy=false;p.render()}}
}
function renderPeople(p,s,r,ids,rows,name,t,locale,zone,box){
 const people=p.data.people||[],mapping=planMapping(p,s),details=node(p,'details',undefined,'calendar-plan-assign');details.open=r.assignOpen===true;
 details.append(node(p,'summary',t('Kalender Personen zuordnen','Assign Calendars to People')));
 details.addEventListener('toggle',()=>{if(details.isConnected)r.assignOpen=details.open});
 const mapped=r.mappingDraft||(r.mappingDraft=structuredClone(mapping));
 for(const person of people){
  const group=node(p,'fieldset');group.append(node(p,'legend',person.name));
  for(const id of s.ids){const label=node(p,'label',name(id)),check=node(p,'input');check.type='checkbox';check.checked=(mapped[person.id]||[]).includes(id);check.addEventListener('change',()=>{mapped[person.id]=[...new Set(check.checked?[...(mapped[person.id]||[]),id]:(mapped[person.id]||[]).filter(x=>x!==id))]});label.prepend(check);group.append(label)}
  details.append(group);
 }
 const save=button(p,t('Zuordnung speichern','Save Assignments'),()=>saveMapping(p,s,r,mapped,t));save.disabled=r.busy||!p.dashboardLoaded||!!r.draft;details.append(save);box.append(details);
 const grid=node(p,'div',undefined,'calendar-plan-people');const selectedRows=rows.filter(x=>eventAgendaDays(x,[r.day],zone).length);
 for(const person of [...people,{id:'',name:t('Ohne Zuordnung','Unassigned')}]){
  const col=node(p,'section',undefined,'calendar-plan-person');col.append(node(p,'h3',person.name));
  const sources=person.id?mapping[person.id]||[]:s.ids.filter(id=>!Object.values(mapping).some(v=>v.includes(id)));
  if(person.id&&(person.absences||[]).some(a=>a.start<=r.day&&a.end>=r.day))col.append(node(p,'p',t('Abwesend','Away')));
  if(!sources.length)col.append(node(p,'small',t('Kein Kalender zugeordnet','No calendar assigned')));
  else if(sources.some(id=>r.incomplete.includes(id)||!ids.includes(id)))col.append(node(p,'small',t('Kalenderdaten unvollständig','Calendar data incomplete')));
  const items=selectedRows.filter(x=>sources.includes(x.calendar));
  for(const row of items)col.append(eventButton(p,r,row,r.day,name,t,zone));
  if(sources.length&&!items.length&&r.loaded)col.append(node(p,'small',t('Keine Termine','No events')));
  const add=button(p,t('Termin hinzufügen','Add Event'),()=>{const id=sources.find(x=>r.caps[x]?.create&&!r.incomplete.includes(x));if(id){newDraft(r,r.day,id);p.render()}});add.disabled=r.busy||!!r.draft||!r.loaded||!sources.some(x=>r.caps[x]?.create&&!r.incomplete.includes(x));if(sources.length)col.append(add);grid.append(col)
 }box.append(grid);
}
function renderTransport(p,s,r,ids,rows,name,t,zone,box){
 const section=node(p,'section',undefined,'calendar-plan-transport');section.append(node(p,'h3',t('Abholen und Bringen','Pick-Up and Drop-Off')));
 const actions=node(p,'div',undefined,'calendar-planner-actions');
 for(const [kind,label] of [['pickup',t('Abholung planen','Plan pick-up')],['dropoff',t('Bringdienst planen','Plan drop-off')]]){
  const b=button(p,label,()=>{const id=ids.find(x=>r.caps[x]?.create&&!r.incomplete.includes(x));if(id){newDraft(r,r.day,id);r.draft.kind=kind;p.render()}});b.disabled=r.busy||!!r.draft||!r.loaded||!ids.some(x=>r.caps[x]?.create&&!r.incomplete.includes(x));actions.append(b)
 }section.append(actions);
 const trips=rows.filter(row=>String(row.description||'').includes('Alltagshub transport:')&&eventAgendaDays(row,[r.day],zone).length);
 if(!trips.length)section.append(node(p,'p',t('Keine geplanten Fahrdienste an diesem Tag.','No planned transport on this day.')));
 for(const row of trips){const item=node(p,'div',undefined,'calendar-plan-import-row');item.append(eventButton(p,r,row,r.day,name,t,zone));if(row.location)item.append(node(p,'small',row.location));section.append(item)}
 box.append(section)
}
function renderAvailability(p,s,r,ids,name,t,zone,box){
 const people=p.data.people||[],mapping=planMapping(p,s),group=node(p,'div',undefined,'calendar-plan-availability');
 group.append(node(p,'h3',t('Gemeinsam freie Zeit finden','Find a Common Free Time')),node(p,'p',t('Vorschläge berücksichtigen zugeordnete Kalender und Abwesenheiten. Nur die geladenen Kalender sind bekannt.','Suggestions include assigned calendars and absences. Only loaded calendars are known.')));
 const controls=node(p,'div',undefined,'calendar-planner-actions');
 for(const person of people){const label=node(p,'label',person.name),input=node(p,'input');input.type='checkbox';input.checked=r.selected.includes(person.id);input.addEventListener('change',()=>{r.selected=input.checked?[...new Set([...r.selected,person.id])]:r.selected.filter(x=>x!==person.id);p.render()});label.prepend(input);controls.append(label)}
 controls.append(field(p,t('Dauer','Duration'),'select',String(r.duration),v=>{r.duration=Number(v);p.render()},{choices:[15,30,45,60,90,120,180].map(v=>[String(v),v+' min'])})[0]);group.append(controls);box.append(group);
 const incomplete=[...r.incomplete,...s.ids.filter(id=>!ids.includes(id))],valid=r.loaded&&!r.error&&!r.busy&&r.selected.length&&Date.now()<r.expires;
 const slots=valid?commonFreeSlots({day:r.day,people,selected:r.selected,mapping,rows:r.rows,incomplete,duration:r.duration,zone}):[];
 if(!slots.length){group.append(node(p,'p',t('Keine bestätigten freien Zeitfenster. Wähle Personen mit vollständig geladenen Kalendern und ohne Abwesenheit.','No confirmed free slots. Select people with fully loaded calendars and no absence.')));return}
 const options=node(p,'div',undefined,'calendar-planner-actions');for(const slot of slots){const b=button(p,slot.start.slice(11)+' – '+slot.end.slice(11),()=>{const id=ids.find(x=>r.caps[x]?.create&&!r.incomplete.includes(x));if(id){newDraft(r,r.day,id,slot.start,slot.end);p.render()}});b.disabled=!!r.draft||!ids.some(id=>r.caps[id]?.create&&!r.incomplete.includes(id));options.append(b)}group.append(options)
}
async function importSource(p,s,r,ids,t,file){
 if(r.busy||!live(p,r,s)||!p.platformClient.isOnline()||!file&&!r.importText.trim())return;
 const picture=file&&/\.(?:jpe?g|png)$/i.test(file.name);
 if(file&&!picture&&file.size>1536*1024){r.status=t('Datei ist größer als 1,5 MiB.','File exceeds 1.5 MiB.');p.render();return}
 r.busy=true;r.status='';p.render();
 try{
  let payload={action:'import',consent:true,language:t('de','en'),kind:'text',text:r.importText};
  if(picture){try{payload.text=await photoText(p.ownerDocument,file)}catch(e){if(e.code!=='reader_unavailable')throw e;payload={action:'import',consent:true,language:t('de','en'),kind:'image',file:await photoUpload(p.ownerDocument,file)}}}
  else if(file){const ext=file.name.split('.').at(-1).toLowerCase(),kind=({ics:'ics',eml:'eml',pdf:'pdf',png:'image',jpg:'image',jpeg:'image',txt:'text'})[ext];if(!kind)throw Error('Invalid file');const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=16000)binary+=String.fromCharCode(...bytes.subarray(i,i+16000));payload={action:'import',consent:true,language:t('de','en'),kind,file:btoa(binary)}}
  if(!live(p,r,s))return;
  const response=await p.request('calendar_plan',payload);if(!live(p,r,s))return;if(!Array.isArray(response?.drafts))throw Error('Invalid import');r.importDrafts=response.drafts.slice(0,30);r.importText=String(response.text||'').slice(0,48000);
 }catch{if(live(p,r,s))r.status=t('Import nicht möglich. Prüfe Dateiformat und Größe oder füge den Text ein.','Import unavailable. Check file type and size or paste the text.')}
 finally{if(live(p,r,s)){r.busy=false;p.render()}}
}
function renderImport(p,s,r,ids,t,box,zone){
 const section=node(p,'section',undefined,'calendar-plan-import'),form=node(p,'form');
 section.append(node(p,'h3',t('Termin importieren','Import Event')),node(p,'p',t('Füge E-Mail-Text ein oder lade eine ICS-, EML-, Text-, PDF-, JPG- oder PNG-Datei hoch. Die Verarbeitung erfolgt lokal. Prüfe den Entwurf vor dem Speichern.','Paste email text or upload an ICS, EML, text, PDF, JPG or PNG file. Processing is local. Review the draft before saving.')));
 form.append(field(p,t('Originaltext','Original text'),'textarea',r.importText,v=>{r.importText=v},{maxLength:48000})[0]);
 const lbl=node(p,'label',t('Datei (max. 1,5 MiB)','File (max. 1.5 MiB)')),file=node(p,'input');file.type='file';file.accept='.ics,.eml,.txt,.pdf,.jpg,.jpeg,.png';lbl.append(file);form.append(lbl);
 const submit=node(p,'button',t('Entwurf erstellen','Create Draft'));submit.type='submit';submit.disabled=r.busy;form.append(submit);form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();importSource(p,s,r,ids,t,file.files[0])});section.append(form);
 for(const [index,d] of r.importDrafts.entries()){
  const draft=node(p,'div',undefined,'calendar-plan-import-row');draft.append(node(p,'strong',d.summary||t('Ohne Titel','Untitled')),node(p,'small',[d.start,d.end].filter(Boolean).join(' → ')||t('Datum prüfen','Review date')));
  const adopt=button(p,t('Entwurf prüfen','Review Draft'),()=>{const id=ids.find(x=>r.caps[x]?.create&&!r.incomplete.includes(x));if(!id)return;newDraft(r,r.day,id);Object.assign(r.draft,{summary:d.summary||'',start:importTime(d.start,zone),end:importTime(d.end,zone),allDay:DATE.test(d.start||''),description:d.description||'',location:d.location||'',rrule:d.rrule||'',warnings:d.warnings||['review'],importIndex:index});p.render()});adopt.disabled=r.busy||!!r.draft||!ids.some(x=>r.caps[x]?.create&&!r.incomplete.includes(x));draft.append(adopt);section.append(draft)
 }box.append(section)
}
/** The same button in the page head of every calendar view. */
export function addEventButton(p,s,t,ids){
 const r=record(p,s),label=t('Termin','Event'),add=button(p,label,()=>composeEvent(p,s,ids),'data-calendar-add');add.className='active month-action';add.title=label;add.setAttribute('aria-label',t('Neuer Termin','New Event'));
 add.replaceChildren(node(p,'span','+ '+label));
 add.disabled=r.busy||!!r.draft||!!r.compose||!!p.busy||!p.platformClient.isOnline();return add;
}
/** Tap or Enter on an event in the week and in the list opens it. */
export function openable(p,s,ids,row,item,t){
 if(!allowed(p)||p.readOnlySample||isSchool(row)||!ids.includes(row.calendar))return;
 item.tabIndex=0;item.setAttribute('role','button');item.classList.add('is-openable');item.setAttribute('aria-label',t('Termin öffnen: ','Open event: ')+(row.summary||t('Termin','Event')));item.dataset.calendarOpen='';
 item.addEventListener('click',e=>{e.stopPropagation();composeEvent(p,s,ids,row)});
 item.addEventListener('keydown',e=>{if(e.target===item&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();composeEvent(p,s,ids,row)}});
}
export function renderCalendarPlanner(p,s,t,calendar,legacyGrid,ids,name){
 if(!allowed(p)||!DATE.test(p.data.today||'')){clearCalendarPlanner(p);return false}
 const r=record(p,s),tabbar=node(p,'div',undefined,'calendar-planner-tabs');tabbar.setAttribute('role','group');tabbar.setAttribute('aria-label',t('Kalenderplanung','Calendar Planning'));
 const style=node(p,'style',CALENDAR_PLANNER_CSS+`\n.calendar-planner-tabs{align-items:center;gap:6px;flex-wrap:wrap}.calendar-planner-tabs .calendar-family-menu{min-width:0;max-width:100%;margin:0}.calendar-family-menu>summary{cursor:pointer;padding:10px 12px;list-style:none;border-radius:12px;background:var(--secondary-background-color);min-height:44px;box-sizing:border-box}.calendar-family-menu>summary::-webkit-details-marker{display:none}.calendar-family-menu>div{display:flex;flex-wrap:wrap;gap:6px;padding-top:6px}.calendar-family-menu>summary:focus-visible{outline:2px solid currentColor;outline-offset:2px}\n:host main .calendar-planner-tabs:not(#x){display:flex;flex-wrap:wrap;overflow:visible;min-width:0}:host main .calendar-planner-tabs>.calendar-family-menu{flex:1 1 auto;min-width:0}:host main .calendar-family-menu[open]{flex-basis:100%}:host main .calendar-family-menu>summary{background:var(--soft);color:var(--ink);display:flex;align-items:center;justify-content:center;overflow-wrap:anywhere}:host main .calendar-family-menu>div>button{flex:1 1 100px;min-width:0;min-height:44px;white-space:normal}@media(max-width:360px){:host main .calendar-planner-tabs>.calendar-family-menu{flex-basis:100%}}`);
 const family=node(p,'details',undefined,'calendar-family-menu');family.open=r.familyMenuOpen??['people','availability','transport'].includes(r.mode);family.addEventListener('toggle',()=>{if(family.isConnected)r.familyMenuOpen=family.open});const familySummary=node(p,'summary',householdType(p)==='family'?t('Familienplanung','Family Planning'):t('Personen planen','Plan People'));const familyActions=node(p,'div');familySummary.title=familySummary.textContent;familySummary.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3.5"/><path d="M2 21v-2a7 6 0 0 1 14 0v2 M15 5a3 3 0 0 1 0 6 M17 14q5 1 5 7"/></svg>';
 familySummary.append(node(p,'span',familySummary.title,'calendar-label-full'),node(p,'span',householdType(p)==='family'?t('Familie','Family'):t('Personen','People'),'calendar-label-short'));family.append(familySummary,familyActions);
 const primary=['week','month','agenda','sources'];
 const current=r.mode==='week'?s.eventView||'week':r.mode;
 for(const [key,label] of [['week',t('Woche','Week')],['month',t('Monat','Month')],['agenda',t('Liste','List')],['sources',t('Nach Quelle','By Source')],['people',t('Personen','People')],['availability',t('Freie Zeit','Free Time')],['transport',t('Fahrdienste','Transport')]]){
  const list=key==='agenda'||key==='sources';
  const attr=list?'data-calendar-event-view':'data-calendar-plan-mode';
  const b=button(p,label,()=>{
   if(!live(p,r,s)||r.busy||r.draft||current===key)return;
   if(r.mode==='week')r.day=p.selectedDay||(p.data.calendar_week===p.data.week?p.data.today:(p.data.calendar_week||p.data.today));
   r.mode=list?'week':key;s.eventView=list?key:'week';s.visible=CALENDAR_PAGE_SIZE;
   s.filterOpen=false;r.familyMenuOpen=!primary.includes(key);resetRange(r);p.render();
   p.shadowRoot.querySelector('['+attr+'="'+key+'"]')?.focus({preventScroll:true});
  },attr);
  b.setAttribute(attr,key);b.setAttribute('aria-pressed',String(current===key));b.disabled=r.busy||!!r.draft;
  if(primary.includes(key)){
   const icon={week:'M4 5h16v14H4z M4 10h16 M9 10v9 M15 10v9',month:'M4 5h16v14H4z M4 10h16 M9 10v9 M15 10v9 M4 14h16 M8 3v4 M16 3v4',agenda:'M8 6h13 M8 12h13 M8 18h13 M3 6h1 M3 12h1 M3 18h1',sources:'M12 3 2 8l10 5 10-5z M2 12l10 5 10-5 M2 16l10 5 10-5'}[key];
   b.title=label;
   b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icon+'"/></svg>';
   b.append(node(p,'span',label,'calendar-label-full'));
   b.append(node(p,'span',key==='sources'?t('Quellen','Sources'):label,'calendar-label-short'));
  }
  (primary.includes(key)?tabbar:familyActions).append(b);
 }
 tabbar.append(family);calendar.append(style,tabbar);
 if(r.mode==='week'){
  if(!r.compose)return false;
  const zone=p.platformClient.timeZone(),help=prepareCompose(p,s,r,ids,t,zone);if(!r.compose)return false;
  const box=node(p,'div',undefined,'calendar-planner-content calendar-composer');
  if(help)box.append(helpBox(p,r,t));
  else if(r.draft)renderEditor(p,s,r,ids,name,t,zone,box);
  else{
   const online=p.platformClient.isOnline(),line=node(p,'p',!online?t('Offline. Keine Kalenderänderungen möglich.','Offline. Calendar changes are unavailable.'):r.error?t('Kalenderdaten nicht verfügbar. Aktualisiere die Ansicht.','Calendar data unavailable. Refresh the view.'):t('Kalender wird geladen …','Loading calendar …'));line.setAttribute('role','status');box.append(line);
   if(!online||r.error)box.append(button(p,t('Schließen','Close'),()=>{r.compose=null;p.render()}));
   else if(!r.busy)queueMicrotask(()=>load(p,s,r,ids));
  }
  calendar.prepend(box);return false;
 }
 calendar.dataset.calendarPlannerActive='true';if(legacyGrid)legacyGrid.hidden=true;
 const legacyRefresh=calendar.querySelector('[data-calendar-load]');legacyRefresh?.remove();
 const quickTools=calendar.querySelector('.calendar-quick-tools');
 for(const el of calendar.querySelectorAll('.calendar-top,.calendar-dates,.calendar-strip,.calendar-week-strip,.day-strip'))el.hidden=true;
 const box=node(p,'div',undefined,'calendar-planner-content'),locale=t('de-DE','en-GB'),zone=p.platformClient.timeZone();
 const bar=node(p,'div',undefined,'calendar-planner-actions'),prev=button(p,'',()=>{r.day=r.mode==='month'?monthMove(r.day,-1):dayAt(r.day,-1);resetRange(r);p.render()}),next=button(p,'',()=>{r.day=r.mode==='month'?monthMove(r.day,1):dayAt(r.day,1);resetRange(r);p.render()});
 prev.setAttribute('aria-label',r.mode==='month'?t('Vorheriger Monat','Previous Month'):t('Vorheriger Tag','Previous Day'));next.setAttribute('aria-label',r.mode==='month'?t('Nächster Monat','Next Month'):t('Nächster Tag','Next Day'));
 prev.disabled=next.disabled=r.busy||!!r.draft;const today=button(p,t('Heute','Today'),()=>{r.day=p.data.today;resetRange(r);p.render()});today.disabled=r.busy||!!r.draft;
 for(const [control,path] of [[prev,'m15 5-7 7 7 7'],[next,'m9 5 7 7-7 7']])control.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
 const steps=node(p,'div',undefined,'calendar-planner-steps');steps.append(prev,today,next);
 bar.classList.add('calendar-planner-head');bar.append(node(p,'h2',r.mode==='month'?new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(r.day+'T12:00:00Z')):dateLabel(r.day,locale)),steps);
 const refresh=button(p,t('Aktualisieren','Refresh'),()=>load(p,s,r,ids,true));refresh.disabled=r.busy||(!ids.length&&r.mode!=='month')||!p.platformClient.isOnline();bar.append(refresh);
 const add=addEventButton(p,s,t,ids);if(!p.readOnlySample)bar.append(add);
 const imp=button(p,t('Importieren','Import'),()=>{r.importOpen=!r.importOpen;p.render()});imp.disabled=r.busy||!!r.draft;if(!p.readOnlySample)bar.append(imp);
 for(const [control,path] of [[refresh,'M20 11a8 8 0 1 0-2 6 M20 4v7h-7'],[imp,'M12 3v12 M6 9l6 6 6-6 M4 15v5h16v-5']]){
  control.title=control.textContent;control.setAttribute('aria-label',control.title);
  control.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
  control.append(node(p,'span',control.title));control.classList.add('month-action');
 }
 const actions=node(p,'div',undefined,'month-tools');
 // Only the main action stays visible. Refresh and import join the ellipsis menu, as in the week view.
 const menuList=quickTools?.querySelector('.calendar-more-list');
 for(const control of [add,imp,refresh])if(control.parentNode===bar){
  if(menuList&&control!==add){control.className='calendar-refresh-icon';control.removeAttribute('title');menuList.prepend(control)}
  else actions.append(control);
 }
 if(quickTools)actions.append(quickTools);
 bar.append(actions);box.append(bar);
 const help=prepareCompose(p,s,r,ids,t,zone);
 const status=node(p,'p',r.busy?t('Kalender wird geladen …','Loading calendar …'):r.status||(!p.platformClient.isOnline()?t('Offline. Keine Kalenderänderungen möglich.','Offline. Calendar changes are unavailable.'):r.error?t('Kalenderdaten nicht verfügbar. Aktualisiere die Ansicht.','Calendar data unavailable. Refresh the view.'):r.incomplete.length?t('Unvollständige Kalender: ','Incomplete calendars: ')+r.incomplete.map(name).join(', '):!ids.length&&r.mode!=='month'?t('Verbinde zuerst Home-Assistant-Kalender.','Connect Home Assistant calendars first.'):''));status.setAttribute('role','status');if(status.textContent)box.append(status);
 if(!p.platformClient.isOnline()){r.loaded=false;r.rows=[];r.tasks=[];r.caps={};r.draft=null;r.shownDraft=null;r.importDrafts=[];r.importText='';r.error='';r.range=null}
 const rows=calendarProjection(p,r.rows,s.eventFilter,ids);
 if(r.mode==='month')rows.push(...schoolRows(p,t,monthGrid(r.day).days,zone,s.eventFilter,r.rows));
 if(help)box.append(helpBox(p,r,t));
 if(r.draft)renderEditor(p,s,r,ids,name,t,zone,box);
 if(r.importOpen&&!r.draft)renderImport(p,s,r,ids,t,box,zone);
 if(r.mode==='month')renderMonth(p,s,r,ids,rows,name,t,locale,zone,box);
 else if(r.mode==='people')renderPeople(p,s,r,ids,rows,name,t,locale,zone,box);
 else if(r.mode==='transport')renderTransport(p,s,r,ids,rows,name,t,zone,box);
 else renderAvailability(p,s,r,ids,name,t,zone,box);
 calendar.append(box);
 if(!r.busy&&!r.draft&&!r.importOpen&&(ids.length||r.mode==='month')&&p.platformClient.isOnline()&&(!r.range||(!r.loaded&&!r.error)||r.loaded&&Date.now()>=r.expires))queueMicrotask(()=>load(p,s,r,ids));
 return true
}

import {canPrefer} from './homeoffice-days.js?v=0.93.0-beta.2';
import {rememberFold} from './task-help.js?v=0.93.0-beta.2';
import {displayDate,resetScroll,settingInfo} from './design-system.js?v=0.93.0-beta.2';
import {arrangeIntegrations} from './integrations-ui.js?v=0.93.0-beta.2';
import {followStart} from './repeat-ui.js?v=0.93.0-beta.2';
import {taskLinks} from './task-links.js?v=0.93.0-beta.2';
// Task creation and project views share the existing editor and change endpoint.
const installed=new WeakSet(),states=new WeakMap();
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const count=value=>Number.isSafeInteger(value)&&value>=0?value:0;
function state(p){const scope=JSON.stringify([p.hass?.user?.id,p.accessEpoch]);let s=states.get(p);if(!s||s.scope!==scope){s={scope,quickId:'',pending:null,query:'',filter:'all',sort:'default',visible:new Map()};states.set(p,s)}return s}
function allowed(p){return !!p.data&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.data.access?.restricted}
function canCreate(p){return allowed(p)&&(p.hass?.user?.is_admin||p.canAddTask?.())}
// My tasks and all tasks are two views of one page. The menus list it once.
export function sharedTaskPage(p){
 if(p.demoActive||!p.data||!p.navigationGroups)return false;
 const keys=new Set(p.navigationGroups().flatMap(g=>g[3]).map(x=>x[0]));return keys.has('my-tasks')&&keys.has('catalog');
}
function taskSwitch(p,t){
 const intro=p.shadowRoot?.querySelector('main>.pageintro');
 if(!intro||p.shadowRoot.querySelector('.task-pages')||!sharedTaskPage(p))return;
 const row=p.ownerDocument.createElement('section');row.className='segmented task-pages';row.setAttribute('aria-label',t('Ansicht der Aufgaben','Task View'));
 for(const [key,title] of [['my-tasks',t('Meine Aufgaben','My Tasks')],['catalog',t('Alle Aufgaben','All Tasks')]]){
  const b=p.ownerDocument.createElement('button'),on=p.tab===key;b.type='button';b.dataset.action=key;b.textContent=title;b.disabled=!!p.busy;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));row.append(b);
 }
 intro.after(row);
}
// The general settings start as a short list of areas. Every area holds the groups that belong together.
const AREAS=[
 ['household','Haushalt','Household','Module, Räume, Einkauf, Fortschritt und Geräte','Modules, rooms, shopping, progress and devices',['modules','rooms','shopping','progress','home','sources']],
 ['dates','Termine & Erinnerungen','Dates & Reminders','Urlaub, Kalender und Benachrichtigungen','Vacation, calendar and notifications',['vacations','calendar','notifications']],
 ['access','Zugriff & Wandansicht','Access & Wall Display','Wer was sehen darf und das Tablet an der Wand','Who can see what and the tablet on the wall',['access','wall']],
 ['data','Daten & Sicherheit','Data & Security','Sicherung, Übernahme, Passwort und Löschen','Backup, import, password and deletion',['backup','import','security','danger']],
 ['help','Hilfe & Informationen','Help & Information','Einrichtung, Demo und Unterstützung','Setup, demo and support',['help','support']]
];
/** Call before openSettings: the group and the area around it are then open. */
export function showSettingsGroup(p,key){
 p.settingOpen=[...new Set([...(p.settingOpen||[]),key])];
 const area=AREAS.find(x=>x[5].includes(key));if(area)(p.settingAreas||(p.settingAreas=new Set())).add(area[0]);
}
function keepAreas(p){
 if(p.tab!=='settings'&&p.tab!=='locked'){if(p.shadowRoot?.querySelector('[data-settings-area]'))p.settingAreas=new Set();return}
 const areas=p.settingAreas||(p.settingAreas=new Set());
 for(const area of p.shadowRoot?.querySelectorAll?.('[data-settings-area]')||[])if(area.open)areas.add(area.dataset.settingsArea);else areas.delete(area.dataset.settingsArea);
}
export function quickTaskDate(today,when='today'){
 if(typeof today!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(today)||!['today','tomorrow'].includes(when))throw Error('Invalid quick task date');
 const date=new Date(today+'T00:00:00Z');
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==today)throw Error('Invalid quick task date');
 if(when==='tomorrow')date.setUTCDate(date.getUTCDate()+1);
 const result=date.toISOString().slice(0,10);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(result))throw Error('Invalid quick task date');
 return result;
}
// A one-time task is due on the chosen day, a recurring one starts there.
function setQuickDate(panel,task,date){if(task.mode==='once'){task.due_date=date;return}const was=task.start_date;task.start_date=date;followStart(panel,task,was)}
export function quickTaskValues(data,project=''){
 const due_date=quickTaskDate(data?.today);
 const self=(data.people||[]).some(x=>x.id===data.self_person)?data.self_person:'';
 return {planned:true,mode:'once',due_date,minutes:15,days:[],count:1,fixed:self,project:String(project||'').trim().slice(0,100)};
}
const searchText=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/ß/g,'ss').trim();
const searchTerms=query=>searchText(query).split(/\s+/).filter(Boolean);
const groupMatches=(group,terms)=>terms.every(term=>searchText(group.name).includes(term));
export const PROJECT_FILTERS=['all','open','overdue','today','unscheduled','done'];
const validDay=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value);
export function projectDeadline(task,today){
 if(!task||task.done||!task.scheduled||!validDay(today)||!validDay(task.due_date))return '';
 return task.due_date<today?'overdue':task.due_date===today?'today':'upcoming';
}
export function projectDeadlineCounts(group,today){
 const result={overdue:0,today:0};for(const task of group.tasks||[]){const key=projectDeadline(task,today);if(key==='overdue'||key==='today')result[key]++}return result;
}
export function filterProjects(groups,query='',filter='all',today=''){
 const terms=searchTerms(query);
 return (groups||[]).filter(g=>{
  if(filter==='overdue'||filter==='today')return projectPreviewTasks(g,query,filter,today).length>0;
  const status=filter==='open'?count(g.total)>count(g.done):filter==='unscheduled'?count(g.unscheduled)>0:filter==='done'?count(g.total)>0&&count(g.done)===count(g.total):true;
  return status&&(groupMatches(g,terms)||projectPreviewTasks(g,query,filter,today).length>0);
 });
}
export function projectPreviewTasks(group,query='',filter='all',today=''){
 const terms=searchTerms(query);
 return (group.tasks||[]).filter(task=>terms.every(term=>searchText([group.name,task.name].join(' ')).includes(term))&&(filter==='overdue'||filter==='today'?projectDeadline(task,today)===filter:filter==='open'?!task.done:filter==='unscheduled'?!task.scheduled&&!task.done:filter==='done'?task.done:true));
}
export const PROJECT_SORTS=['default','due','priority','name'];
export function sortProjectTasks(tasks,sort='default',locale='en'){
 const rows=[...tasks];if(!PROJECT_SORTS.includes(sort)||sort==='default')return rows;
 const names=(a,b)=>String(a.name??'').localeCompare(String(b.name??''),locale,{numeric:true,sensitivity:'base'});
 const deadline=t=>/^\d{4}-\d{2}-\d{2}$/.test(t.due_date||'')?t.due_date:'9999-99-99';
 const dates=(a,b)=>deadline(a).localeCompare(deadline(b));
 const priorities=t=>t.priority==='high'?0:t.priority==='low'?2:1;
 return rows.sort((a,b)=>sort==='name'?names(a,b):Number(!!a.done)-Number(!!b.done)||(sort==='priority'?priorities(a)-priorities(b)||dates(a,b):dates(a,b)||priorities(a)-priorities(b))||names(a,b));
}
export const PROJECT_PREVIEW_SIZE=5;
export function projectVisibleCount(requested,total){
 return Math.min(count(total),Math.max(PROJECT_PREVIEW_SIZE,count(requested)));
}
// Reorder existing controls, preserving their bindings and validation.
function compactTaskDetails(panel,t,editor,task){
 if(!task||editor.classList.contains('quick-task-editor'))return;
 const card=editor.querySelector('.task-library-card'),plan=card?.querySelector('.task-primary-plan');
 if(!card||!plan||card.dataset.compactDetails)return;
 card.dataset.compactDetails='true';
 const doc=panel.ownerDocument,field=key=>card.querySelector('[data-field="'+key+'"]')?.closest('label');
 const name=field('name'),due=task.mode==='once'?field('due_date'):null,fixed=field('fixed'),minutes=field('minutes');
 const core=doc.createElement('div');core.className='task-core-fields';
 if(name){name.after(core);for(const n of [due,fixed,minutes])if(n)core.append(n)}
 const openState=state(panel);if(openState.detailTask!==task.id){openState.detailTask=task.id;openState.detailSections={}}
 const group=(key,title,nodes,initial=false)=>{
  nodes=nodes.filter(Boolean);if(!nodes.length)return;
  const details=doc.createElement('details');details.className='task-detail-section';details.dataset.taskDetailSection=key;
  const summary=doc.createElement('summary');summary.textContent=title;details.append(summary,...nodes);
  details.open=openState.detailSections[key]??initial;
  details.addEventListener('toggle',()=>{if(details.isConnected)openState.detailSections[key]=details.open});
  card.append(details);
 };
 const description=field('description'),checklist=card.querySelector('[data-task-checklist]')?.closest('label'),metadata=card.querySelector('.task-library-metadata');
 const automation=plan.querySelector('.task-automation-settings');
 // Keep scheduling controls together; device-related fields remain in their original order.
 group('planning',t('Wiederholung & Planung','Recurrence & Scheduling'),[plan],!task.planned||task.mode!=='once'||task.assignment_kind==='device');
 group('description',t('Beschreibung & Checkliste','Description & Checklist'),[description,checklist],!!task.description||!!task.checklist?.length);
 group('metadata',t('Räume, Projekt & Priorität','Rooms, Project & Priority'),[metadata],false);
 group('automation',t('Automatische Erledigung','Automatic Completion'),[automation],false);
 // A previously opened automation disclosure must remain usable without nested disclosure.
 if(automation){const outer=automation.parentElement;const summary=automation.querySelector(':scope > summary');if(summary)summary.remove();const body=doc.createElement('div');body.className='task-automation-settings';body.append(...automation.childNodes);automation.replaceWith(body);if(automation.open)outer.open=true;}
}
function planningFields(panel,t,editor,task){
 if(!task||task.planned===false||editor.querySelector('[data-allocation-fields]')||editor.classList.contains('quick-task-editor')||!panel.hass?.user?.is_admin)return;
 const doc=panel.ownerDocument,create=(tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e},group=create('details');group.className='allocation-fields';group.dataset.allocationFields='';group.append(create('summary',t('Intelligente Aufgabenverteilung','Intelligent Task Assignment')));
 const fields=create('div');fields.className='allocation-grid';group.append(fields);
 const change=(e,key,value)=>{e.stopPropagation();task[key]=value;panel.updateSettingsSavebar?.()};
 const select=(title,choices,value,fn)=>{const label=create('label',title),input=create('select');for(const [v,n] of choices){const option=create('option',n);option.value=v;input.append(option)}input.value=value;input.addEventListener('change',e=>fn(e,input.value));input.addEventListener('input',e=>e.stopPropagation());label.append(input);fields.append(label)};
 select(t('Freigabe nach Erledigung','Review after completion'),[['',t('Keine Freigabe','No approval')],['@admin',t('Administration','Administrator')],...(panel.draft?.people||[]).map(x=>[x.id,x.name])],task.reviewer||'',(e,v)=>{change(e,'reviewer',v);if(!v)task.photo_proof=false;panel.render()});
 if(task.reviewer){const proofLabel=create('label');proofLabel.className='checkline';const proof=create('input');proof.type='checkbox';proof.checked=task.photo_proof===true;proof.dataset.photoProof='';proof.addEventListener('input',e=>e.stopPropagation());proof.addEventListener('change',e=>change(e,'photo_proof',proof.checked));proofLabel.append(proof,doc.createTextNode(' '+t('Foto als Nachweis verlangen','Ask for a photo as proof')));fields.append(proofLabel)}
 const clocks=[0,1].map(index=>{
  const label=create('label',index?t('Spätestens fertig','Finish by'):t('Frühester Beginn','Earliest start')),input=create('input');
  input.type='time';input.value=task.window?.[index]||'';
  input.addEventListener('input',e=>{const values=clocks.map(c=>c.value);change(e,'window',values.some(Boolean)?values:[])});
  input.addEventListener('change',e=>e.stopPropagation());label.append(input);fields.append(label);return input;
 });
 fields.append(create('small',t('Beide Zeiten leer lassen oder ein Zeitfenster für den gesamten Aufwand wählen. Freigaben können auch andere Administratoren übernehmen.','Leave both times empty or allow enough time for the whole task. Another administrator can also review it.')));
 select(t('Verteilungsart','Assignment mode'),[['fair',t('Faire automatische Verteilung','Fair automatic assignment')],['rotation',t('Rotation','Rotation')],['pool',t('Freiwilliger Aufgabenpool','Voluntary task pool')],['home',t('Wer gerade zu Hause ist','Whoever is home')]],task.allocation||'fair',(e,v)=>{change(e,'allocation',v);if(v==='pool'){task.fixed='';task.substitutes=[];panel.render()}});
 if(canPrefer(task)&&(panel.draft?.preferences?.homeoffice_enabled===true||task.prefer_home)){const label=create('label'),check=create('input');label.className='checkline';check.type='checkbox';check.checked=task.prefer_home===true;check.dataset.preferHome='';check.addEventListener('input',e=>e.stopPropagation());check.addEventListener('change',e=>change(e,'prefer_home',check.checked));label.append(check,doc.createTextNode(' '+t('Zuerst an Personen im Homeoffice','First to people working from home')));fields.append(label)}
 const hint=create('small',t('Rotation berücksichtigt die letzten zwölf Wochen. Vertretungen greifen nur, wenn die feste Person nicht verfügbar ist oder ihr Budget nicht reicht.','Rotation considers the last twelve weeks. Substitutes are used only when the fixed person is unavailable or over budget.'));fields.append(hint);
 const skills=create('label',t('Benötigte Fähigkeiten (kommagetrennt)','Required skills (comma separated)')),input=create('input');input.type='text';input.maxLength=800;input.value=(task.required_skills||[]).join(', ');input.addEventListener('input',e=>change(e,'required_skills',input.value.split(',').map(x=>x.trim()).filter(Boolean)));input.addEventListener('change',e=>e.stopPropagation());skills.append(input);fields.append(skills);
 if(task.fixed&&task.assignment_kind!=='device'){fields.append(create('strong',t('Vertretungen','Substitutes')));for(const person of panel.draft?.people||[]){if(person.id===task.fixed)continue;const label=create('label');label.className='checkline';const check=create('input');check.type='checkbox';check.checked=(task.substitutes||[]).includes(person.id);check.addEventListener('input',e=>e.stopPropagation());check.addEventListener('change',e=>change(e,'substitutes',check.checked?[...new Set([...(task.substitutes||[]),person.id])]:(task.substitutes||[]).filter(x=>x!==person.id)));label.append(check,doc.createTextNode(' '+person.name));fields.append(label)}}
 const conditions=create('details');conditions.append(create('summary',t('Wetter und Sensoren','Weather and Sensors')));
 const grid=create('div');grid.className='allocation-grid';conditions.append(grid);group.before(conditions);
 const config=task.conditions||{};
 function setting(key,title,type='number',options=[]){
  const label=create('label',title),i=create(type==='select'?'select':'input');i.dataset.condition=key;
  if(type==='select'){for(const [v,n] of options){const o=create('option',n);o.value=v;i.append(o)}}else i.type=type;
  if(type==='checkbox'){i.checked=!!config[key];label.className='checkline'}else i.value=config[key]??options[0]?.[0]??'';
  i.addEventListener('input',e=>{e.stopPropagation();config[key]=type==='checkbox'?i.checked:i.value;
   if(key==='event'){delete config.threshold;delete config.lead;task.event_only=!!i.value;delete task.create_trigger}
   change(e,'conditions',config);if(key==='event')panel.render()});
  label.append(i);grid.append(label);return i
 }
 setting('event',t('Wetterauslöser','Weather trigger'),'select',[['',t('Keiner','None')],['frost','Frost'],['storm',t('Sturm','Storm')],['heat',t('Hitze','Heat')],['rain',t('Starkregen','Heavy rain')]]);
 if(config.event){
  const [v,u]={frost:[0,'°C'],storm:[75,'km/h'],heat:[30,'°C'],rain:[25,'mm']}[config.event];
  setting('threshold',t('Schwelle','Threshold')+' ('+u+')').placeholder=v;
  setting('lead',t('Vorlauf in Tagen (0–7)','Days ahead (0–7)')).placeholder='1'
 }
 for(const [k,de,en] of [['rain','Regen höchstens (%)','Maximum rain probability (%)'],['min','Mindestens °C','Minimum °C'],['max','Höchstens °C','Maximum °C'],['wind','Wind bis km/h','Maximum wind km/h'],['gust','Böen bis km/h','Maximum gusts km/h']])setting(k,t(de,en));
 setting('frost',t('Kein Frost','No frost'),'checkbox');
 setting('entity',t('Entität','Entity'),'select',[['','–'],...Object.keys(panel.hass.states||{}).sort().map(id=>[id,id])]);
 setting('op',t('Vergleich','Comparison'),'select',[['is',t('Zustand','State')],['above',t('Über','Above')],['below',t('Unter','Below')]]);
 setting('value',t('Wert','Value'),'text');
 (editor.querySelector('.task-editor-actions')||editor.lastElementChild)?.before(conditions);
 if(!config.event){
 const eventLabel=create('label');eventLabel.className='checkline';const eventOnly=create('input');eventOnly.type='checkbox';eventOnly.checked=task.event_only===true;eventOnly.addEventListener('input',e=>e.stopPropagation());eventOnly.addEventListener('change',e=>{change(e,'event_only',eventOnly.checked);panel.render()});eventLabel.append(eventOnly,doc.createTextNode(' '+t('Nur durch Geräteereignis erstellen','Create only on device event')));fields.append(eventLabel);
 if(task.event_only){
 const trigger=()=>task.create_trigger||{},redraw=()=>panel.render();
 const label=create('label',t('Auslöser-Entität','Trigger entity')),entity=create('select'),none=create('option',t('Deaktiviert / keine Entität','Disabled / no entity'));none.value='';entity.append(none);
 const ids=Object.keys(panel.hass?.states||{}).filter(x=>/^(sensor|binary_sensor|input_boolean|switch|vacuum|button|input_select|select)\./.test(x)).sort();if(trigger().entity&&!ids.includes(trigger().entity))ids.push(trigger().entity);
 for(const id of ids){const option=create('option',panel.hass?.states?.[id]?.attributes?.friendly_name||id);option.value=id;entity.append(option)}entity.value=trigger().entity||'';entity.addEventListener('input',e=>e.stopPropagation());entity.addEventListener('change',e=>{const old=trigger(),keep=old.kind==='below'&&entity.value.startsWith('sensor.')?old:{from:old.from||'',to:old.to||''};change(e,'create_trigger',entity.value?{...keep,entity:entity.value}:{});redraw()});label.append(entity);fields.append(label);
 const below=trigger().kind==='below';
 if(trigger().entity?.startsWith('sensor.'))select(t('Erkennung','Detection'),[['state',t('Zustand wechselt','State changes')],['below',t('Messwert fällt unter eine Grenze','Reading drops below a limit')]],below?'below':'state',(e,v)=>{change(e,'create_trigger',v==='below'?{kind:'below',entity:trigger().entity,below:5,hold:3}:{entity:trigger().entity,from:'',to:''});redraw()});
 if(below)for(const [key,title,min,max,step] of [['below',t('Grenzwert','Limit'),'0.1','100000','any'],['hold',t('So viele Minuten darunter','Minutes below it'),'1','120','1']]){const l=create('label',title),i=create('input');i.type='number';i.min=min;i.max=max;i.step=step;i.required=true;i.value=String(trigger()[key]??'');i.addEventListener('input',e=>{if(i.validity.valid)change(e,'create_trigger',{...trigger(),[key]:i.valueAsNumber});else e.stopPropagation()});i.addEventListener('change',e=>e.stopPropagation());l.append(i);fields.append(l)}
 else for(const [key,title] of [['from',t('Vorheriger Zustand (leer = beliebig)','Previous state (empty = any)')],['to',t('Neuer Zustand','New state')]]){const l=create('label',title),i=create('input');i.type='text';i.maxLength=100;i.value=trigger()[key]||'';i.addEventListener('input',e=>change(e,'create_trigger',{...trigger(),[key]:i.value}));i.addEventListener('change',e=>e.stopPropagation());l.append(i);fields.append(l)}
 for(const [key,title] of [['event_repeat',t('Auch mehrmals am Tag','Several times a day as well')],['event_notify',t('Nachricht aufs Handy, wenn Push für die Person an ist','Message on the phone if push is on for that person')]]){const l=create('label'),i=create('input');l.className='checkline';i.type='checkbox';i.checked=task[key]===true;i.dataset.eventFlag=key;i.addEventListener('input',e=>e.stopPropagation());i.addEventListener('change',e=>change(e,key,i.checked));l.append(i,doc.createTextNode(' '+title));fields.append(l)}
 fields.append(create('small',t('Es ist immer nur eine Aufgabe dieser Art offen. Das Gerät selbst wird nicht geschaltet.','Only one task of this kind is open at a time. The device itself is not switched.')))
 }
 }
 (editor.querySelector('.task-editor-actions')||editor.lastElementChild)?.before(group)
}
function personPlanningFields(panel,t){
 if(panel.tab!=='settings'||panel.editTab!=='people'||!panel.draft||!panel.hass?.user?.is_admin)return;
 const doc=panel.ownerDocument,create=(tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e};
 for(const card of panel.shadowRoot.querySelectorAll('.person-editor-card')){
  const id=card.querySelector('[data-kind="people"][data-field="name"]')?.dataset.id,person=panel.draft.people.find(x=>x.id===id);if(!person||card.querySelector('[data-person-planning]'))continue;
  const group=create('details');group.className='allocation-fields';group.dataset.personPlanning='';group.append(create('summary',t('Aufgabenverteilung & Erinnerungen','Assignment & Reminders')));const fields=create('div');fields.className='allocation-grid';group.append(fields);
  for(const [key,title] of [['skills',t('Fähigkeiten (kommagetrennt)','Skills (comma separated)')],['task_preferences',t('Bevorzugte Fähigkeiten (kommagetrennt)','Preferred skills (comma separated)')]]){const l=create('label',title),i=create('input');i.type='text';i.maxLength=800;i.value=(person[key]||[]).join(', ');i.addEventListener('input',e=>{e.stopPropagation();person[key]=i.value.split(',').map(x=>x.trim()).filter(Boolean);panel.updateSettingsSavebar?.()});i.addEventListener('change',e=>e.stopPropagation());l.append(i);fields.append(l)}
  for(const [key,title] of [['presence_planning',t('Anwesenheit für heutige Verteilungsvorschläge berücksichtigen','Consider presence for today’s assignment suggestions')],['priority_only',t('Nur hochpriorisierte Aufgabenerinnerungen','Only high-priority task reminders')],['private_push',t('Erinnerungen ohne private Aufgabentitel','Reminders without task titles')],['tomorrow',t('Abends eine Vorschau auf morgen','A preview of tomorrow in the evening')]]){const l=create('label');l.className='checkline';const i=create('input');i.type='checkbox';if(key==='tomorrow')i.dataset.reminderTomorrow='';i.checked=key==='presence_planning'?person[key]===true:person.reminder?.[key]===true;i.addEventListener('input',e=>e.stopPropagation());i.addEventListener('change',e=>{e.stopPropagation();if(key==='presence_planning')person[key]=i.checked;else{person.reminder=person.reminder||{};person.reminder[key]=i.checked}panel.updateSettingsSavebar?.()});l.append(i,doc.createTextNode(' '+title));fields.append(l)}
  for(const [key,title,type] of [['escalation_days',t('Zusätzliche Erinnerung nach Tagen überfällig (0 = aus)','Extra reminder after overdue days (0 = off)'),'number'],['escalation_time',t('Uhrzeit der Eskalation','Escalation time'),'time'],['tomorrow_time',t('Uhrzeit der Vorschau auf morgen','Time of the preview'),'time']]){const l=create('label',title),i=create('input');i.type=type;if(type==='number'){i.min='0';i.max='30';i.step='1'}i.value=String(person.reminder?.[key]??(type==='number'?0:key==='tomorrow_time'?'19:00':'20:00'));i.addEventListener('input',e=>{e.stopPropagation();if(i.value===''||!i.validity.valid)return;person.reminder=person.reminder||{};person.reminder[key]=type==='number'?Number(i.value):i.value;panel.updateSettingsSavebar?.()});i.addEventListener('change',e=>e.stopPropagation());l.append(i);fields.append(l)}
  fields.append(create('small',t('Anwesenheit wird nur beim Abruf der Vorschläge geprüft. Unbekannte Zustände werden nicht als Anwesenheit gewertet.','Presence is checked only when requesting suggestions. Unknown states are not treated as home.')));card.append(group)
 }
}
function settingsHelp(p,t){
 const add=(target,title,body)=>settingInfo(target,title,body,t);
 const hints={
  modules:t('Die geplante Zeit ist eure Schätzung. Die tatsächliche Zeit tragt ihr beim Erledigen ein.','Planned time is your estimate. Record actual time when completing a task.'),
  progress:t('Wählt, ob jedes Mitglied eigene Fortschritte sieht oder ihr gemeinsam sammelt.','Choose whether members track progress individually or together.'),
  vacations:t('Die Simulation zeigt, was sich für diesen Zeitraum im gespeicherten Plan ändern würde. Erst Speichern übernimmt eure Abwesenheit.','Simulate to see how this period would affect the saved plan. Save to apply the absence.'),
  rooms:t('Verknüpft einen Raum mit einem Bereich aus Home Assistant, damit beide denselben Ort bezeichnen.','Link a room to the corresponding area in Home Assistant.'),
  sources:t('Alle Quellen sind optional. Eingeschaltete Dienste werden direkt von Home Assistant abgefragt.','All sources are optional. Home Assistant queries the services you turn on directly.'),
  access:t('Hier entscheidet ihr, wer welche Inhalte sehen darf. Der Gerätemodus ändert diese Rechte nicht.','Choose who can see each area. Device mode leaves these permissions unchanged.'),
  ai:t('KI ist optional. Wählt für Text und Bilder die Dienste, die ihr in Home Assistant eingerichtet habt.','AI is optional. Choose text and image services configured in Home Assistant.'),
  'calendar-link':t('Wählt die Kalender aus Home Assistant, deren Termine ihr im Alltagshub sehen möchtet.','Choose which Home Assistant calendars to show in Alltagshub.'),
  automations:t('Mit einer Vorlage könnt ihr auf Ereignisse im Haushalt reagieren, zum Beispiel mit einer Nachricht.','Use a template to respond to household events, for example with a notification.'),
  backup:t('Ladet vor dem Wiederherstellen eine aktuelle Sicherung herunter. So könnt ihr zum jetzigen Stand zurückkehren.','Download a current backup before restoring so you can return to this version.')
 };
 const root=p.shadowRoot;
 for(const [key,body] of Object.entries(hints)){
  const group=root.querySelector('[data-settings-group="'+key+'"]');
  if(group)add(group.querySelector('.settings-content'),group.querySelector('summary span').textContent,body);
 }
 const tabs={
  tasks:t('Legt hier Aufgaben für eure Bibliothek an. Im Bereich Planung bestimmt ihr, wann sie anfallen.','Create tasks for your library here. Set their schedule under Scheduling.'),
  planning:t('Nehmt eine Aufgabe in die Planung auf, um Wiederholung und Zuständigkeit festzulegen. Deaktivierte Aufgaben bleiben in der Bibliothek.','Enable scheduling to choose recurrence and assignment. Disabled tasks remain in the library.'),
  people:t('Das Wochenbudget gibt an, wie viele Minuten diese Person für Aufgaben zur Verfügung hat. Bei 0 gibt es keine Grenze.','The weekly budget is the time available for chores in minutes. Enter 0 for no limit.')
 };
 if(tabs[p.editTab])add(root.querySelector('main form > section:not([hidden])'),root.querySelector('.settings-tabs .active')?.textContent,tabs[p.editTab]);
}
// A late task on the phone is one compact row: the box ticks, the name opens description and person,
// the checklist and catching up are two buttons on one line. Wider screens keep the normal row.
const PHONE=600;
function lateRows(p,t){
 const w=p.ownerDocument?.defaultView,d=p.data||{},root=p.shadowRoot;if(!w||w.innerWidth>PHONE||!root?.querySelectorAll)return;
 const rows=new Map([...(d.rows||[]),...(d.overdue||[]),...(d.calendar_rows||[])].map(r=>[r.id,r])),el=(tag,cls,text)=>{const n=p.ownerDocument.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 p.lateOpen??=new Set();
 for(const card of root.querySelectorAll('main .task')){
  const label=card.querySelector(':scope>label.taskcheck'),box=label?.querySelector(':scope>input[data-toggle]'),r=rows.get(box?.dataset.toggle),copy=label?.querySelector(':scope>span'),name=copy?.querySelector(':scope>strong');
  if(!r||!name||r.done||r.skipped||!(r.date<d.today)||card.classList.contains('late-row'))continue;
  const line=copy.querySelector(':scope>small:not(.description)'),about=copy.querySelector(':scope>.description'),open=p.lateOpen.has(r.id),id='late-'+[...rows.keys()].indexOf(r.id);
  // Your own name says nothing on your own page. It stays in the details.
  if(line&&p.tab==='my-tasks'&&r.person&&r.person===d.self_person&&line.textContent.endsWith(' · '+r.person_name))line.textContent=line.textContent.slice(0,-(' · '+r.person_name).length);
  const title=el('button','late-name'),more=el('div','late-more'),who=el('p','late-who',t('Zuständig','Assigned to')+': '+(r.person?r.person_name:t('Nicht zugeteilt','Unassigned')));
  title.type='button';title.dataset.lateOpen=r.id;title.setAttribute('aria-expanded',String(open));title.setAttribute('aria-controls',id);more.id=id;more.hidden=!open;
  box.setAttribute('aria-label',r.name);copy.classList.add('late-copy');name.before(title);title.append(name);
  if(about)more.append(about);if(r.assignment_kind!=='device')more.append(who);
  if(more.childElementCount)copy.append(more);else{title.replaceWith(name)}
  label.after(copy);card.classList.add('late-row');card.dataset.lateRow=r.id;
  title.addEventListener('click',()=>{const on=more.hidden;more.hidden=!on;title.setAttribute('aria-expanded',String(on));p.lateOpen[on?'add':'delete'](r.id)});
  const list=[card.nextElementSibling,card.nextElementSibling?.nextElementSibling].find(n=>n?.matches?.('.task-checklist')&&n.dataset.checklistOpen===r.id),late=card.querySelector(':scope>.task-overdue'),claim=card.querySelector(':scope>.claim-button');
  if(list||late||claim){
   const actions=el('div','late-actions');
   if(list){
    const count=list.querySelector('.task-checklist-count'),step=el('button','late-check');step.type='button';step.dataset.lateCheck=r.id;step.append(el('span','',t('Checkliste','Checklist')),' ');step.append(count.cloneNode(true));
    const show=()=>step.setAttribute('aria-expanded',String(list.open));show();step.addEventListener('click',()=>{list.open=!list.open;show();rememberFold(p,list)});list.addEventListener('toggle',show);actions.append(step);
   }
   if(claim)actions.append(claim);if(late)actions.append(late);if(list)actions.append(list);card.append(actions);
  }
 }
}
export function installTaskWorkspace(Panel,locale){
 if(installed.has(Panel))return;installed.add(Panel);
 const t=(de,en)=>locale==='de'?de:en,originalStart=Panel.prototype.startTaskEditor,originalClose=Panel.prototype.closeTaskEditor;
 const originalSingle=Panel.prototype.singleTaskView,originalMy=Panel.prototype.myTasksView,originalCatalog=Panel.prototype.catalog;
 const originalClick=Panel.prototype.click,originalInput=Panel.prototype.input,originalQuick=Panel.prototype.quickCreate;
 const originalRender=Panel.prototype.render;
 Panel.prototype.render=function(...args){
  keepAreas(this);
  const result=originalRender.apply(this,args),form=this.shadowRoot?.querySelector('.quick-task-editor');
  const editor=this.shadowRoot?.querySelector('.single-task-editor');if(editor){const style=this.ownerDocument.createElement('style');style.textContent='@media(max-width:600px){.single-task-editor .task-editor-actions{position:sticky;bottom:calc(var(--mobile-bar-height,72px) + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)) + 6px);z-index:5;background:var(--surface);padding:8px;display:flex;flex-wrap:wrap;gap:6px;border-radius:12px}.single-task-editor .task-editor-actions button{flex:1;min-height:44px}.quick-task-editor .task-editor-card{padding:10px;gap:6px}.quick-task-editor h3{margin:0}.single-task-editor .task-editor-notice{margin:0 0 8px;overflow-wrap:anywhere}}';this.shadowRoot.append(style);const notice=this.shadowRoot.querySelector('.notice[role=status]');if(notice&&/Entwurf|draft/i.test(notice.textContent)){notice.classList.add('task-editor-notice');notice.style.position='static';notice.style.width='auto';notice.style.maxWidth='100%';notice.style.inset='auto';const actions=editor.querySelector('.task-editor-actions');if(actions){const message=this.ownerDocument.createElement('span');message.textContent=t('Ungespeicherte Änderungen – weiterbearbeiten oder verwerfen.','Unsaved changes – continue editing or discard.');notice.replaceChildren(message);const discard=this.ownerDocument.createElement('button');discard.type='button';discard.textContent=t('Verwerfen','Discard');discard.addEventListener('click',()=>editor.querySelector('[data-action="task-cancel-single"]')?.click());const keep=this.ownerDocument.createElement('button');keep.type='button';keep.textContent=t('Weiterbearbeiten','Continue Editing');keep.addEventListener('click',()=>{this.notice='';notice.remove();editor.querySelector('[data-field="name"]')?.focus()});notice.append(keep,discard);actions.before(notice)}}}
  if(allowed(this)){if(editor&&this.taskFocusId){const task=this.draft?.tasks?.find(x=>x.id===this.taskFocusId);compactTaskDetails(this,t,editor,task);planningFields(this,t,editor,task);taskLinks(this,t,editor,task);}personPlanningFields(this,t);
   for(const input of this.shadowRoot?.querySelectorAll?.('main .task [data-toggle]')||[]){
    const a=this.data.conditions?.[input.dataset.toggle],card=input.closest('.task');if(!a||card.querySelector('[data-advice]'))continue;
    const hint=this.ownerDocument.createElement('small');hint.dataset.advice='';
    hint.textContent=['weather','sensor'].filter(k=>k in a).map(k=>(k==='weather'?t('Wetter','Weather'):'Sensor')+' · '+(a[k]==null?t('Unbekannt','Unknown'):a[k]?t('Passt','Suitable'):t('Passt nicht','Unsuitable'))).join(' / ');
    if(a.next)hint.textContent+=' · '+t('Vorschlag ','Suggested ')+displayDate(a.next);
    input.parentElement.querySelector('span')?.append(hint);
    const move=card.querySelector('[data-move]');
    if(a.next&&move&&Array.from(move.options).some(o=>o.value===a.next)){
     const b=this.ownerDocument.createElement('button');b.textContent=t('Verschieben auf ','Move to ')+displayDate(a.next);
     b.onclick=async e=>{e.preventDefault();e.stopPropagation();if(await this.confirmDialog(b.textContent+'?'))this.mutate({action:'move',single_occurrence:true,id:input.dataset.toggle,date:a.next})};move.parentElement.after(b)
    }
   }
   if(['shopping','pantry','dashboard'].includes(this.tab)){
    const main=this.shadowRoot?.querySelector('main');
    for(const r of this.data.recalls||[]){
     const key='ah-recall-'+this.hass.user.id+'-'+r.id;
     try{if(localStorage.getItem(key))continue}catch{}
     const box=this.ownerDocument.createElement('section'),a=this.ownerDocument.createElement('a'),b=this.ownerDocument.createElement('button');
     a.textContent=t('Mögliche Übereinstimmung','Possible match')+' · '+r.product+' · '+r.title;a.href=r.link;a.target='_blank';a.rel='noopener noreferrer';
     b.textContent=t('Ausblenden','Dismiss');b.onclick=()=>{try{localStorage.setItem(key,'1')}catch{}box.remove()};box.append(a,b);main?.prepend(box)
    }
   }
   const rows=[...(this.data?.rows||[]),...(this.data?.overdue||[]),...(this.data?.calendar_rows||[])],byId=new Map(rows.map(r=>[r.id,r]));
   for(const node of this.shadowRoot?.querySelectorAll?.('main [data-action="toggle"]')||[]){const row=byId.get(node.dataset.id);if(!row?.dependency_blockers?.length||row.done)continue;node.disabled=true;node.title=t('Wartet auf: ','Waiting for: ')+row.dependency_blockers.join(', ');const parent=node.closest('.task');if(parent&&!parent.querySelector('[data-dependency-hint]')){const hint=this.ownerDocument.createElement('small');hint.dataset.dependencyHint='';hint.textContent=node.title;parent.append(hint)}}
  }
  if(form&&!form.dataset.quickBound){form.dataset.quickBound='true';form.querySelector('[data-quick-task-custom-date]')?.addEventListener('change',e=>{const task=this.draft?.tasks?.find(x=>x.id===this.taskFocusId),value=e.target.value;if(!this.busy&&!this.conflict&&task&&state(this).quickId===task.id&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&e.target.validity.valid){setQuickDate(this,task,value);this.render();this.shadowRoot.querySelector('[data-quick-task-custom-date]')?.focus({preventScroll:true})}});const save=()=>{if(!this.busy&&!this.activeDialog&&!this.conflict)form.querySelector('[data-action="save"]')?.click()};form.addEventListener('submit',e=>{e.preventDefault();save()});form.querySelector('[data-field="name"]')?.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();save()}})}
  if(['my-tasks','catalog'].includes(this.tab)&&!this.taskFocusId)taskSwitch(this,t);
  // The menu above the page on tablets lists the page once as well.
  const all=this.shadowRoot?.querySelector('nav.group-nav [data-action="catalog"]'),own=this.shadowRoot?.querySelector('nav.group-nav [data-action="my-tasks"]');
  if(all&&own&&sharedTaskPage(this)){all.hidden=true;if(this.tab==='catalog'&&!this.taskFocusId){own.classList.add('selected');own.setAttribute('aria-current','page')}}
  if(['my-tasks','week'].includes(this.tab)&&!this.taskFocusId){
   const own=this.tab==='my-tasks';
   for(const row of this.shadowRoot?.querySelectorAll?.('main .task')||[]){
    if(own)row.classList.add('r5-task');const claim=row.querySelector(':scope>.claim-button');if(!claim||row.closest('.task-help-wanted'))continue;
    // In the week taking over stays a button; giving a task back is rare and waits behind the dots.
    if(!own&&claim.dataset.action!=='release-task')continue;
    let options=row.querySelector(':scope>.task-options:not(.task-overdue)');
    if(!options){options=this.ownerDocument.createElement('details');options.className='task-options';const summary=this.ownerDocument.createElement('summary');summary.textContent='⋯';summary.setAttribute('aria-label',t('Aufgabenaktionen','Task Actions'));options.append(summary);row.append(options)}
    let menu=options.querySelector(':scope>.task-menu');if(!menu){menu=this.ownerDocument.createElement('div');menu.className='task-menu';options.append(menu)}menu.append(claim);
   }
  }
  if(['my-tasks','week'].includes(this.tab)&&!this.taskFocusId)lateRows(this,t);
  // Reorder only existing settings groups; keep their original form, permissions and bindings.
  if(this.tab==='settings'&&!this.wizard&&this.shadowRoot?.querySelector('.settings-tabs'))settingsHelp(this,t);
  if(this.tab==='settings'&&['general','ai'].includes(this.editTab)&&!this.wizard){
   const modules=this.shadowRoot.querySelector('.settings-group[data-settings-group]'),parent=modules?.parentElement;
   if(parent&&!parent.dataset.settingsHierarchy){
    parent.dataset.settingsHierarchy='true';
    const doc=this.ownerDocument;
    const groups=new Map([...parent.querySelectorAll(':scope > [data-settings-group]')].map(e=>[e.dataset.settingsGroup,e]));
    for(const heading of parent.querySelectorAll(':scope > .settings-category'))heading.remove();
    if(this.editTab==='ai')arrangeIntegrations(this,t,parent,groups);
    else for(const [key,de,en,hintDe,hintEn,keys] of AREAS){
     const nodes=keys.map(k=>groups.get(k)).filter(Boolean);if(!nodes.length)continue;
     const area=doc.createElement('details'),summary=doc.createElement('summary'),title=doc.createElement('span'),hint=doc.createElement('small'),body=doc.createElement('div');
     area.className='settings-area';area.dataset.settingsArea=key;area.open=this.settingAreas.has(key);body.className='settings-area-body';
     title.textContent=t(de,en);hint.textContent=t(hintDe,hintEn);title.append(hint);summary.append(title);body.append(...nodes);area.append(summary,body);parent.append(area);
    }
   }
  }
  const tabs=this.shadowRoot?.querySelector('.settings-tabs');
  if(tabs&&!tabs.closest('.r5-settings-nav')){
   const doc=this.ownerDocument,shell=doc.createElement('div'),menu=doc.createElement('details'),summary=doc.createElement('summary'),choices=doc.createElement('div');
   shell.className='r5-settings-nav';menu.className='r5-settings-switcher';choices.className='r5-settings-choices';
   const items=Array.from(tabs.querySelectorAll('button[data-action]')),active=items.find(b=>b.classList.contains('active'));
   summary.textContent=active?.textContent?.trim()||t('Bereich wählen','Choose Section');summary.setAttribute('aria-label',t('Einstellungsbereich','Settings Section')+': '+summary.textContent);
   for(const item of items){const selected=item===active;item.setAttribute('aria-pressed',String(selected));const choice=item.cloneNode(true);choice.setAttribute('aria-pressed',String(selected));choice.textContent=item.textContent.trim();choice.classList.remove('active');if(selected)choice.setAttribute('aria-current','page');choices.append(choice)}
   menu.append(summary,choices);tabs.before(shell);shell.append(tabs,menu);
   menu.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){e.preventDefault();e.stopPropagation();menu.open=false;summary.focus()}});
   menu.addEventListener('click',e=>{if(e.target.closest('button'))menu.open=false});
  }
  return result;
 };
 Panel.prototype.openQuickTask=async function(project='',quick=true){
  if(!canCreate(this)||this.busy||this.activeDialog||this.hasActiveEditor?.()){this.editorNotice?.();return}
  const s=state(this);s.pending={project:String(project||'').slice(0,100),quick};
  try{await this.openTaskEditor()}finally{if(this.tab!=='locked')s.pending=null}
 };
 Panel.prototype.startTaskEditor=function(...args){
  const s=state(this),pending=s.pending;originalStart.apply(this,args);s.quickId='';
  if(pending&&!args[0]&&this.taskFocusId&&this.draft&&canCreate(this)){
   const task=this.draft.tasks.find(x=>x.id===this.taskFocusId);
   if(task){if(pending.quick){Object.assign(task,quickTaskValues(this.data,pending.project));s.quickId=task.id}else task.project=pending.project;this.taskEditorBaseline=JSON.stringify(this.draft)}s.pending=null;
  }
 };
 Panel.prototype.closeTaskEditor=function(...args){const s=state(this);s.pending=null;s.quickId='';s.detailsFrom='';return originalClose.apply(this,args)};
 // The global add menu and the task page use one creation flow; retain the old quick-task key as an internal alias.
 Panel.prototype.quickCreate=async function(key){if(key==='task'||key==='quick-task'){if(this.quickOptions().some(([k])=>k==='task'))await this.openQuickTask();return}return originalQuick.call(this,key)};
 Panel.prototype.singleTaskView=function(){
  const s=state(this),task=this.draft?.tasks?.find(x=>x.id===this.taskFocusId);
  // AH-094: the full form opened from the quick task offers a way back; the draft stays the same.
  if(task&&s.detailsFrom===task.id&&s.quickId!==task.id){const back=`<button type="button" class="quick-task-back" data-action="quick-task-back">${t('← Zurück zur schnellen Aufgabe','← Back to quick task')}</button>`;return back+originalSingle.call(this)}
  if(!task||s.quickId!==task.id)return originalSingle.call(this);
  const today=quickTaskDate(this.data.today),tomorrow=quickTaskDate(today,'tomorrow');
  const recurring=task.mode!=='once',date=recurring?task.start_date:task.due_date,selected=date===today?'today':date===tomorrow?'tomorrow':'';
  return `<div class="pageintro"><div><h2>${t('Schnelle Aufgabe','Quick Task')}</h2><p>${t('Einmalig oder wiederkehrend','One time or recurring')}</p></div></div><form class="single-task-editor quick-task-editor"><article class="task-editor-card task-library-card"><h3>${t('Was steht an?','What needs doing?')}</h3>${this.field(task,'tasks','name',t('Aufgabe','Task'),'text','maxlength="100"')}<div class="quick-task-date" role="group" aria-label="${recurring?t('Startdatum','Start date'):t('Fälligkeit','Due date')}"><span>${recurring?t('Beginnt am','Starts on'):t('Fällig am','Due on')} · ${esc(displayDate(date))}</span><div class="quick-task-date-actions">${[['today',t('Heute','Today')],['tomorrow',t('Morgen','Tomorrow')]].map(([key,title])=>`<button type="button" data-action="quick-task-date" data-id="${key}" aria-pressed="${selected===key}" class="${selected===key?'active':''}" ${this.busy||this.conflict?'disabled':''}>${title}</button>`).join('')}</div><label class="quick-task-custom-date">${t('Datum wählen','Choose date')}<input type="date" data-quick-task-custom-date value="${esc(date||today)}" ${this.busy||this.conflict?'disabled':''}></label></div>${this.interval(task,{quick:true})}<label class="quick-task-assignee">${t('Zuständigkeit','Assignee')}<select data-kind="tasks" data-id="${esc(task.id)}" data-field="fixed" ${this.busy||this.conflict?'disabled':''}><option value="">${t('Automatisch','Automatic')}</option>${(this.draft?.people||this.data.people||[]).map(person=>`<option value="${esc(person.id)}" ${task.fixed===person.id?'selected':''}>${esc(person.name)}</option>`).join('')}</select></label>${this.taskRoomsField(task)}${task.project?`<p class="quick-task-context">${esc(task.project)}</p>`:''}<button type="button" data-action="quick-task-details">${t('Weitere Details','More Details')}</button></article><div class="head task-editor-actions"><button type="button" data-action="task-cancel-single">${t('Abbrechen','Cancel')}</button><button type="button" class="active" data-action="save" ${this.busy||this.conflict?'disabled':''}>${t('Aufgabe speichern','Save Task')}</button></div></form>`;
 };
 Panel.prototype.myTasksView=function(){
  let html=originalMy.call(this);if(this.taskFocusId||!canCreate(this))return html;
  const action=`<button class="active" data-action="quick-task-today">${t('+ Aufgabe','+ Task')}</button>`;
  const pattern=/<button class="active" data-action="new-task">[^<]*<\/button>/;
  html=pattern.test(html)?html.replace(pattern,action):html.replace('<div class="head task-workspace-actions">','<div class="head task-workspace-actions">'+action);
  return html;
 };
 Panel.prototype.catalog=function(){const unplanned=(this.data.tasks||[]).some(x=>!(x.planned??Array.isArray(x.days)));return unplanned?originalCatalog.call(this).replace('<section data-catalog-results>',`<p class="catalog-note">${t('Aufgaben ohne Planung erscheinen nicht im Tagesplan.','Tasks without scheduling stay out of the daily plan.')}</p><section data-catalog-results>`):originalCatalog.call(this)};
 Panel.prototype.projectView=function(){
  const s=state(this),all=this.data.projects||[],today=this.data.today,groups=filterProjects(all,s.query,s.filter,today),admin=this.hass?.user?.is_admin;
  return `<div class="pageintro"><div><h2>${t('Projekte','Projects')}</h2><p></p></div>${admin?`<button data-action="project-create" class="active">+ ${t('Projekt','Project')}</button>`:''}</div>${all.length?`<section class="project-toolbar"><label>${t('Projekte und Aufgaben suchen','Search projects and tasks')}<input type="search" data-project-search maxlength="120" value="${esc(s.query)}"></label><label>${t('Aufgaben sortieren','Sort tasks')}<select data-project-sort>${[['default',t('Standard','Default')],['due',t('Fälligkeit','Due date')],['priority',t('Priorität','Priority')],['name',t('Name (A–Z)','Name (A–Z)')]].map(([key,title])=>`<option value="${key}" ${s.sort===key?'selected':''}>${title}</option>`).join('')}</select></label><label class="project-status-field">${t('Status','Status')}<select data-project-status>${[['all',t('Alle','All')],['open',t('Offene','Open')],['overdue',t('Überfällig','Overdue')],['today',t('Heute fällig','Due Today')],['unscheduled',t('Ohne Termin','Unscheduled')],['done',t('Erledigte','Completed')]].map(([key,title])=>`<option value="${key}" ${s.filter===key?'selected':''}>${title}</option>`).join('')}</select></label><small role="status">${groups.length} / ${all.length} ${t('Projekte','projects')}</small>${s.query||s.filter!=='all'||s.sort!=='default'?`<button data-action="project-reset">${t('Filter zurücksetzen','Reset Filters')}</button>`:''}</section>`:''}<div class="project-grid">${groups.map(g=>{const deadlines=projectDeadlineCounts(g,today),tasks=sortProjectTasks(projectPreviewTasks(g,s.query,s.filter,today),s.sort,locale),visible=projectVisibleCount(s.visible.get(g.name),tasks.length);return `<section class="project-card"><div class="head"><h3>${esc(g.name)}</h3><strong>${count(g.done)}/${count(g.total)}</strong></div><progress max="${Math.max(1,count(g.total))}" value="${Math.min(count(g.done),count(g.total))}" aria-label="${t('Projektfortschritt','Project Progress')} · ${esc(g.name)}"></progress><small>${Math.max(0,count(g.total)-count(g.done))} ${t('offen','open')} · ${count(g.unscheduled)} ${t('ohne Termin','unscheduled')}</small>${deadlines.overdue||deadlines.today?`<div class="project-deadline-summary">${deadlines.overdue?`<span class="project-deadline overdue">${deadlines.overdue} ${t('überfällig','overdue')}</span>`:''}${deadlines.today?`<span class="project-deadline today">${deadlines.today} ${t('heute fällig','due today')}</span>`:''}</div>`:''}<div class="project-items">${tasks.slice(0,visible).map(task=>`<div class="project-item${task.done?' is-done':''}"><div><strong>${esc(task.name)}</strong><span class="task-badges">${this.priorityBadge?.(task.priority)||''}${projectDeadline(task,today)==='overdue'?`<span class="project-deadline overdue">${t('Überfällig','Overdue')}</span>`:projectDeadline(task,today)==='today'?`<span class="project-deadline today">${t('Heute fällig','Due Today')}</span>`:''}</span><small>${task.done?t('Erledigt','Completed'):task.due_date?esc(displayDate(task.due_date)):task.scheduled?t('Eingeplant','Scheduled'):t('Noch nicht eingeplant','Not scheduled yet')}</small></div>${admin?`<button data-action="task-edit-single" data-id="${esc(task.id)}" aria-label="${t('Aufgabe bearbeiten','Edit Task')} · ${esc(task.name)}">${this.actionIcon('edit')}</button>`:''}</div>`).join('')}</div>${!tasks.length?`<p class="project-empty">${t('Keine Aufgaben passend zur Auswahl.','No tasks match the selection.')}</p>`:''}${tasks.length>PROJECT_PREVIEW_SIZE?`<div class="head project-preview-controls"><small role="status">${visible} / ${tasks.length} ${t('Aufgaben','tasks')}</small>${visible<tasks.length? `<button data-action="project-preview-toggle" data-id="${esc(g.name)}" aria-label="${t('Weitere Aufgaben anzeigen','Show More Tasks')} · ${esc(g.name)}">${t('Weitere anzeigen','Show More')}</button>`:''}${visible>PROJECT_PREVIEW_SIZE?`<button data-action="project-preview-collapse" data-id="${esc(g.name)}" aria-label="${t('Weniger Aufgaben anzeigen','Show Fewer Tasks')} · ${esc(g.name)}">${t('Weniger anzeigen','Show Fewer')}</button>`:''}</div>`:''}<div class="project-card-actions"><button data-action="project-open" data-id="${esc(g.name)}">${t('Alle Aufgaben anzeigen','Show All Tasks')}</button>${admin?`<button data-action="project-quick-task" data-id="${esc(g.name)}">${t('+ Aufgabe','+ Task')}</button><button data-action="project-new-template" data-id="${esc(g.name)}">${t('+ Aufgabe mit Details','+ Task with Details')}</button>`:''}</div></section>`}).join('')||`<section class="info-panel"><p>${all.length?t('Keine passenden Projekte. Passe die Filter an.','No matching projects. Adjust the filters.'):t('Noch keine Projekte. Lege ein Projekt mit seiner ersten Aufgabe an.','No projects yet. Create a project with its first task.')}</p></section>`}</div>`;
 };
 Panel.prototype.click=async function(e){
  const b=e.composedPath?.().find(x=>x?.dataset?.action)||e.target?.closest?.('[data-action]'),action=b?.dataset?.action;
  if(!allowed(this)||this.activeDialog||this.busy)return originalClick.call(this,e);
  const route=this.editorNavigationTarget?.(action);
  if(route&&this.taskFocusId&&this.draft&&JSON.stringify(this.draft)===this.taskEditorBaseline){this.closeTaskEditor();if(this.tab===route)return;const nav=this.shadowRoot.querySelector('nav [data-action="'+route+'"]');if(nav&&!nav.disabled)nav.click();return}
  if(action==='quick-task-today'||action==='project-quick-task'){if(action==='project-quick-task'&&(this.tab!=='projects'||!this.data.projects?.some(g=>g.name===b.dataset.id)))return;await this.openQuickTask(action==='project-quick-task'?b.dataset.id:'');return}
  if(action==='quick-task-date'){
   const s=state(this),task=this.draft?.tasks?.find(x=>x.id===this.taskFocusId);
   if(!canCreate(this)||this.conflict||!task||s.quickId!==task.id||!['today','tomorrow'].includes(b.dataset.id))return;
   setQuickDate(this,task,quickTaskDate(this.data.today,b.dataset.id));this.render();
   this.shadowRoot.querySelector('[data-action="quick-task-date"][data-id="'+b.dataset.id+'"]')?.focus();return;
  }
  if(action==='quick-task-details'){const s=state(this);if(s.quickId===this.taskFocusId){s.detailsFrom=s.quickId;s.quickId='';this.render();resetScroll(this);this.shadowRoot.querySelector('[data-action="quick-task-back"]')?.focus({preventScroll:true})}return}
  if(action==='quick-task-back'){const s=state(this);if(s.detailsFrom&&s.detailsFrom===this.taskFocusId&&this.draft?.tasks?.some(x=>x.id===this.taskFocusId)){s.quickId=s.detailsFrom;s.detailsFrom='';this.render();resetScroll(this);this.shadowRoot.querySelector('.quick-task-editor [data-field="name"],.quick-task-editor input')?.focus({preventScroll:true})}return}
  if(['project-preview-toggle','project-preview-collapse'].includes(action)&&this.tab==='projects'){
   const s=state(this),g=filterProjects(this.data.projects,s.query,s.filter,this.data.today).find(g=>g.name===b.dataset.id);if(!g)return;
   const total=projectPreviewTasks(g,s.query,s.filter,this.data.today).length,visible=projectVisibleCount(s.visible.get(g.name),total);if(total<=PROJECT_PREVIEW_SIZE)return;
   const next=action==='project-preview-collapse'?PROJECT_PREVIEW_SIZE:Math.min(total,visible+PROJECT_PREVIEW_SIZE);
   s.visible.set(g.name,next);this.render();
   const focusAction=next<total?'project-preview-toggle':'project-preview-collapse';
   Array.from(this.shadowRoot.querySelectorAll('[data-action="'+focusAction+'"]')).find(el=>el.dataset.id===g.name)?.focus();return;
  }
  if(action==='project-filter'&&this.tab==='projects'){if(PROJECT_FILTERS.includes(b.dataset.id)){state(this).filter=b.dataset.id;state(this).visible.clear();this.render();Array.from(this.shadowRoot.querySelectorAll('[data-action="project-filter"]')).find(el=>el.dataset.id===b.dataset.id)?.focus()}return}
  if(action==='project-reset'&&this.tab==='projects'){Object.assign(state(this),{query:'',filter:'all',sort:'default'});state(this).visible.clear();this.render();this.shadowRoot.querySelector('[data-project-search]')?.focus();return}
  if(action==='project-new-template'&&this.tab==='projects'&&this.hass?.user?.is_admin&&this.data.projects?.some(g=>g.name===b.dataset.id)){
   await this.openQuickTask(b.dataset.id,false);return;
  }
  const result=await originalClick.call(this,e);if(state(this).pending&&this.tab!=='locked')state(this).pending=null;return result;
 };
 Panel.prototype.input=function(e){
  if(e.target?.dataset?.projectStatus!==undefined&&this.tab==='projects'&&allowed(this)&&!this.activeDialog&&!this.busy){const filter=e.target.value;if(PROJECT_FILTERS.includes(filter)){state(this).filter=filter;state(this).visible.clear();this.render();this.shadowRoot.querySelector('[data-project-status]')?.focus()}return}

  if(e.target?.dataset?.projectSort!==undefined&&this.tab==='projects'&&allowed(this)&&!this.activeDialog&&!this.busy){const sort=e.target.value;if(PROJECT_SORTS.includes(sort)){const s=state(this);s.sort=sort;s.visible.clear();this.render();this.shadowRoot.querySelector('[data-project-sort]')?.focus()}return}

  if(e.target?.dataset?.projectSearch!==undefined&&this.tab==='projects'&&allowed(this)&&!this.activeDialog&&!this.busy){const input=e.target,start=input.selectionStart,end=input.selectionEnd;state(this).query=input.value.slice(0,120);state(this).visible.clear();this.render();const next=this.shadowRoot.querySelector('[data-project-search]');next?.focus();next?.setSelectionRange(start,end);return}
  return originalInput.call(this,e);
 };
}

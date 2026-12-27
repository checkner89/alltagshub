// Medicines: today's doses, medicines taken when needed, stock and who may see what. The data has
// its own endpoint and never enters the household snapshot, so this file keeps it only in memory.
// Alltagshub reminds. It does not judge doses and knows no active ingredients.
import {serverMessage} from './server-messages.js?v=0.92.0-beta.10';
import {displayDate,drawSoon} from './design-system.js?v=0.92.0-beta.10';
import {rowMenu} from './menu-ui.js?v=0.92.0-beta.10';
import {readDue,readDone,readLost,offlineNote} from './own-page.js?v=0.92.0-beta.10';
import {el,button} from './wall-widgets.js?v=0.92.0-beta.10';

const installed=new WeakSet(),records=new WeakMap(),TTL=45000;
const scopeOf=p=>JSON.stringify([p.hass?.user?.id||'',p.accessEpoch||0,p.accessSession||'']);
const child=p=>p.data?.access?.role==='child';
export const careOn=p=>p.data?.preferences?.medicine_enabled===true&&!p.demoActive&&(!p.data?.access?.restricted||child(p));
function record(p){let r=records.get(p);const scope=scopeOf(p);if(!r||r.scope!==scope){clearTimeout(r?.timer);r={scope,list:null,phones:[],person:'',at:0,pending:null,error:'',filter:'',draft:null,given:null,log:null};records.set(p,r)}return r}
const pad=n=>String(n).padStart(2,'0');
const clockNow=p=>{try{return new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:p.hass?.config?.time_zone||undefined}).format(new Date())}catch{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())}};
const timeOf=stamp=>String(stamp||'').slice(11,16);
const number=(p,v)=>new Intl.NumberFormat(p.getAttribute?.('lang')==='en'?'en-GB':'de-DE',{maximumFractionDigits:2}).format(v);
function accept(p,r,result){r.list=result?.medicines||[];if(result?.phones){r.phones=result.phones;r.person=result.person||''}r.at=Date.now();r.error=''}
// Reads quietly in the background. Something that is being typed is never interrupted.
export function loadCare(p,force=false){
 const r=record(p);if(!careOn(p)||r.pending||!readDue(p,r,TTL,force))return r.pending;
 r.pending=p.request('care',{action:'list'}).then(x=>{if(records.get(p)!==r)return;const before=JSON.stringify(r.list),back=readDone(r);accept(p,r,x);if((back||JSON.stringify(r.list)!==before)&&!r.draft&&!p.activeDialog)drawSoon(p)})
  .catch(e=>{if(records.get(p)!==r||readLost(p,r,e,()=>loadCare(p,true),()=>{if(!r.draft&&!p.activeDialog)p.render()}))return;r.error=serverMessage(p,e);if(!r.list){r.list=[];r.failed=true;p.render()}}).finally(()=>{r.pending=null});
 return r.pending;
}
async function send(p,t,payload,notice=''){
 const r=record(p);if(p.busy)return false;p.busy=true;r.error='';
 try{const result=await p.request('care',payload);if(records.get(p)!==r)return false;accept(p,r,result);p.notice=notice;return true}
 catch(e){const message=serverMessage(p,e);if(message==='too_early')return 'early';r.error=message;return false}
 finally{p.busy=false;p.render()}
}
const doseLine=x=>[x.dose,x.person_name].filter(Boolean).join(' · ');
const label=(b,text)=>{b.setAttribute('aria-label',text);return b};

// ---- one planned dose ----------------------------------------------------------------------
export function openDoses(list){return (list||[]).flatMap(m=>m.today.filter(d=>d.status==='open').map(dose=>({m,dose}))).sort((a,b)=>a.dose.slot.localeCompare(b.dose.slot)||a.m.name.localeCompare(b.m.name))}
function doneDoses(list){return (list||[]).flatMap(m=>m.today.filter(d=>d.status!=='open').map(dose=>({m,dose}))).sort((a,b)=>a.dose.slot.localeCompare(b.dose.slot))}
function skipMenu(p,t,m,dose,what){const b=button(p,t('Diesmal auslassen','Skip This Dose'),()=>send(p,t,{action:'take',id:m.id,slot:dose.slot,status:'skipped'}));b.dataset.menuIcon='skip';return rowMenu(p,t('Weitere Aktionen: ','More actions: ')+what,[b])}
/** A reminder that reached no phone is said here. Nobody should rely on a message that never went out. */
export const untold=(t,phones,person)=>phones.includes(person)?t('Erinnerung nicht zugestellt','Reminder not delivered'):t('Erinnerung nicht gesendet · Kein Handy verbunden','Reminder not sent · no phone connected');
function doseRow(p,t,{m,dose},{compact=false}={}){
 const row=el(p,'div',null,'care-row'),copy=el(p,'div',null,'care-copy'),open=dose.status==='open',late=open&&dose.time<=clockNow(p);
 row.dataset.careDose=m.id+'|'+dose.slot;row.classList.toggle('is-done',!open);
 const time=el(p,'time',dose.time,'care-time');time.dateTime=dose.slot;
 copy.append(el(p,'strong',m.name),el(p,'small',doseLine(m)));
 if(!open)copy.append(el(p,'small',(dose.status==='taken'?t('Genommen','Taken'):t('Ausgelassen','Skipped'))+' '+timeOf(dose.at)+(dose.by?' · '+dose.by:'')));
 else if(late)copy.append(el(p,'small',t('Noch offen','Still open'),'care-late'));
 if(open&&dose.untold&&!child(p))copy.append(el(p,'small',untold(t,record(p).phones,m.person),'care-late'));
 if(m.note&&!compact)copy.append(el(p,'small',m.note));
 row.append(time,copy);
 const what=m.name+', '+dose.time+(m.person_name?', '+m.person_name:'');
 if(open){
  const actions=el(p,'div',null,'care-actions');
  actions.append(label(button(p,t('Genommen','Taken'),()=>send(p,t,{action:'take',id:m.id,slot:dose.slot},t('Eingetragen.','Recorded.')),'active'),t('Genommen: ','Taken: ')+what));
  if(!child(p)&&!compact)actions.append(skipMenu(p,t,m,dose,what));
  row.append(actions);
 }else row.append(label(button(p,t('Rückgängig','Undo'),()=>send(p,t,{action:'undo',id:m.id,entry:dose.entry})),t('Rückgängig: ','Undo: ')+what));
 return row;
}

// ---- medicines without fixed times -----------------------------------------------------------
function limits(t,m){return [m.gap_hours?t('mindestens '+m.gap_hours+' Std. Abstand','at least '+m.gap_hours+' h apart'):'',m.max_day?t('höchstens '+m.max_day+' in 24 Std.','at most '+m.max_day+' in 24 h'):''].filter(Boolean).join(' · ')}
function needed(p,t,r,m){
 const row=el(p,'div',null,'care-row care-needed'),copy=el(p,'div',null,'care-copy'),state=m.needed||{},today=p.data.today;
 const when=stamp=>(stamp.slice(0,10)===today?'':displayDate(stamp.slice(0,10))+', ')+timeOf(stamp);
 copy.append(el(p,'strong',m.name),el(p,'small',doseLine(m)));
 copy.append(el(p,'small',state.last?t('Zuletzt ','Last ')+when(state.last)+(m.max_day?' · '+state.count+t(' von ',' of ')+m.max_day+t(' in 24 Std.',' in 24 h'):''):t('Noch nicht eingetragen','Nothing recorded yet')));
 if(state.ready)copy.append(el(p,'small',t('Nach euren Angaben wieder ab ','By your own limits again from ')+when(state.ready),'care-late'));
 row.append(copy);
 if(r.given?.id===m.id){
  const form=el(p,'form',null,'care-given'),time=el(p,'input'),field=el(p,'label',t('Gegeben um','Given at'));time.type='time';time.required=true;time.value=r.given.time;field.append(time);
  for(const type of ['input','change'])time.addEventListener(type,e=>{e.stopPropagation();r.given.time=time.value});
  const ok=el(p,'button',t('Eintragen','Record'),'active');ok.type='submit';
  form.append(field,ok,button(p,t('Abbrechen','Cancel'),()=>{r.given=null;p.render()}));
  form.addEventListener('submit',async e=>{
   e.preventDefault();e.stopPropagation();const payload={action:'take',id:m.id,time:time.value};
   let done=await send(p,t,payload,t('Eingetragen.','Recorded.'));
   if(done==='early'&&await p.confirmDialog(t('Das ist früher, als ihr für dieses Medikament festgelegt habt. Trotzdem eintragen?','This is sooner than the limit you set for this medicine. Record it anyway?')+'\n'+m.name))done=await send(p,t,{...payload,confirm:true},t('Eingetragen.','Recorded.'));
   if(done===true){r.given=null;p.render()}
  });
  row.append(form);row.classList.add('is-open');
 }else row.append(label(button(p,t('Gegeben','Given'),()=>{r.given={id:m.id,time:clockNow(p)};p.render();p.shadowRoot.querySelector('.care-given input')?.focus({preventScroll:true})}),t('Gegeben: ','Given: ')+m.name));
 return row;
}

// ---- all medicines -----------------------------------------------------------------------------
const days=(p,list)=>list.map(d=>new Intl.DateTimeFormat(p.hass?.locale?.language||'en',{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2024,0,1+d)))).join(', ');
function rhythm(p,t,m){
 const times=m.times.join(', ');
 if(m.kind==='needed')return [t('Bei Bedarf','When Needed'),limits(t,m)].filter(Boolean).join(' · ');
 const base=m.kind==='daily'?t('Jeden Tag','Every day'):m.kind==='weekdays'?days(p,m.weekdays):t('Alle '+m.every+' Tage','Every '+m.every+' days');
 return base+' · '+times+(m.end?' · '+t('bis ','until ')+displayDate(m.end):'');
}
function planRow(p,t,r,m){
 const row=el(p,'div',null,'care-row care-plan'),copy=el(p,'div',null,'care-copy');row.dataset.careMedicine=m.id;
 copy.append(el(p,'strong',m.name),el(p,'small',doseLine(m)),el(p,'small',rhythm(p,t,m)));
 if(m.paused)copy.append(el(p,'small',t('Pausiert','Paused'),'care-late'));
 if(m.stock!==null){const left=m.days_left===null?'':' · '+t('reicht noch '+m.days_left+(m.days_left===1?' Tag':' Tage'),'lasts '+m.days_left+(m.days_left===1?' more day':' more days'));copy.append(el(p,'small',t('Vorrat: ','Stock: ')+number(p,m.stock)+left,m.low?'care-late':''))}
 row.append(copy);
 const actions=el(p,'div',null,'care-actions');
 const edit=label(button(p,t('Bearbeiten','Edit'),()=>{r.draft=toDraft(m);p.render()}),t('Bearbeiten: ','Edit: ')+m.name);
 const items=[];
 if(m.stock!==null){const add=button(p,t('Vorrat auffüllen','Add Stock'),()=>{r.stock={id:m.id,amount:''};p.render();p.shadowRoot.querySelector('.care-stock input')?.focus({preventScroll:true})});add.dataset.menuIcon='add';items.push(add)}
 const log=button(p,t('Verlauf','History'),async()=>{r.log={id:m.id,rows:null};p.render();try{const x=await p.request('care',{action:'history',id:m.id});if(r.log?.id===m.id)r.log.rows=x.log||[]}catch(e){r.log=null;r.error=serverMessage(p,e)}p.render()});log.dataset.menuIcon='clock';items.push(log);
 actions.append(edit,rowMenu(p,t('Weitere Aktionen: ','More actions: ')+m.name,items));row.append(actions);
 if(r.stock?.id===m.id){
  const form=el(p,'form',null,'care-given care-stock'),input=el(p,'input'),field=el(p,'label',t('Neue Packung mit','New pack with'));input.type='number';input.min='0.25';input.max='10000';input.step='0.25';input.required=true;input.inputMode='decimal';input.value=r.stock.amount;field.append(input);
  for(const type of ['input','change'])input.addEventListener(type,e=>{e.stopPropagation();r.stock.amount=input.value});
  const ok=el(p,'button',t('Auffüllen','Add'),'active');ok.type='submit';form.append(field,ok,button(p,t('Abbrechen','Cancel'),()=>{r.stock=null;p.render()}));
  form.addEventListener('submit',async e=>{e.preventDefault();e.stopPropagation();if(await send(p,t,{action:'restock',id:m.id,amount:Number(input.value)},t('Vorrat aufgefüllt.','Stock updated.'))===true){r.stock=null;p.render()}});row.append(form);
 }
 if(r.log?.id===m.id){
  const box=el(p,'div',null,'care-log');
  if(!r.log.rows)box.append(el(p,'small',t('Wird geladen …','Loading …')));
  else if(!r.log.rows.length)box.append(el(p,'small',t('Noch keine Einträge.','No entries yet.')));
  else for(const x of r.log.rows.slice(0,60))box.append(el(p,'small',displayDate(x.at.slice(0,10))+', '+timeOf(x.at)+' · '+(x.status==='taken'?t('Genommen','Taken'):t('Ausgelassen','Skipped'))+(x.by_name?' · '+x.by_name:'')));
  box.append(button(p,t('Schließen','Close'),()=>{r.log=null;p.render()}));row.append(box);
 }
 return row;
}

// ---- editor --------------------------------------------------------------------------------------
const FIELDS=['person','name','dose','note','kind','weekdays','every','start','end','times','gap_hours','max_day','stock','per_dose','refill_days','carers','self_take','remind','again','missed','show_name','paused'];
function blank(p,r){return {person:r.person||p.data.people?.[0]?.id||'',name:'',dose:'',note:'',kind:'daily',weekdays:[],every:2,start:'',end:'',times:['08:00'],gap_hours:0,max_day:0,stock:null,per_dose:1,refill_days:7,carers:[],self_take:false,remind:true,again:15,missed:60,show_name:false,paused:false}}
const toDraft=m=>({id:m.id,...structuredClone(Object.fromEntries(FIELDS.map(k=>[k,m[k]])))});
export function draftError(d,t){
 if(!d.name.trim())return t('Bitte einen Namen eintragen.','Please enter a name.');
 if(d.kind!=='needed'&&(!d.times.length||d.times.some(x=>!x)))return t('Bitte mindestens eine Uhrzeit angeben.','Please enter at least one time.');
 if(d.kind==='weekdays'&&!d.weekdays.length)return t('Bitte mindestens einen Wochentag wählen.','Please choose at least one weekday.');
 if(d.kind==='interval'&&!d.start)return t('Bitte ein Startdatum angeben.','Please enter a start date.');
 if(d.start&&d.end&&d.end<d.start)return t('Das Ende liegt vor dem Beginn.','The end is before the start.');
 return '';
}
function editor(p,t,r,view){
 const d=r.draft,box=el(p,'section',null,'care-editor'),people=p.data.people||[];
 box.append(el(p,'h2',d.id?t('Medikament bearbeiten','Edit Medicine'):t('Medikament anlegen','Add Medicine')));
 const redraw=focus=>{p.render();if(focus)p.shadowRoot.querySelector(focus)?.focus({preventScroll:true})};
 const hold=(node,set,again=false)=>{for(const type of ['input','change'])node.addEventListener(type,e=>{e.stopPropagation();set();if(r.error){r.error='';box.querySelector('.error')?.remove()}if(again&&type==='change')redraw('[data-care="'+node.dataset.care+'"]')});return node};
 const field=(text,node,hint='')=>{const l=el(p,'label',text);l.append(node);if(hint)l.append(el(p,'small',hint));return l};
 const input=(key,type,attrs={})=>{const i=el(p,'input');i.type=type;i.dataset.care=key;Object.assign(i,attrs);i.value=d[key]??'';return hold(i,()=>{d[key]=type==='number'?(i.value===''?(key==='stock'?null:0):Number(i.value)):i.value})};
 const select=(key,options,again=false)=>{const s=el(p,'select');s.dataset.care=key;for(const [v,n] of options){const o=el(p,'option',n);o.value=v;s.append(o)}s.value=String(d[key]);return hold(s,()=>{d[key]=typeof d[key]==='number'?Number(s.value):s.value},again)};
 const toggle=(key,text,hint='',again=false)=>{const l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input'),copy=el(p,'span',text);i.type='checkbox';i.setAttribute('role','switch');i.dataset.care=key;i.checked=d[key];hold(i,()=>{d[key]=i.checked},again);l.append(i,copy);if(!hint)return [l];return [l,el(p,'small',hint,'care-hint')]};
 const part=(title,...nodes)=>{const s=el(p,'div',null,'care-part');if(title)s.append(el(p,'h3',title));s.append(...nodes.flat().filter(Boolean));box.append(s);return s};
 const grid=(...nodes)=>{const g=el(p,'div',null,'care-fields');g.append(...nodes.filter(Boolean));return g};
 const chips=(name,options,has,flip)=>{const g=el(p,'div',null,'care-chips');g.setAttribute('role','group');g.setAttribute('aria-label',name);for(const [v,n] of options){const b=button(p,n,()=>{flip(v);r.error='';redraw('[data-care-chip="'+v+'"]')});b.dataset.careChip=v;b.setAttribute('aria-pressed',String(has(v)));g.append(b)}return g};

 part('',grid(field(t('Name','Name'),input('name','text',{maxLength:80,required:true,autocomplete:'off'})),field(t('Für wen?','Who is it for?'),select('person',people.map(x=>[x.id,x.name]),true)),field(t('Menge pro Einnahme (optional)','Amount per dose (optional)'),input('dose','text',{maxLength:60,placeholder:t('z. B. 1 Tablette','e.g. 1 tablet')})),field(t('Hinweis (optional)','Note (optional)'),input('note','text',{maxLength:200,placeholder:t('z. B. zum Essen','e.g. with food')}))));

 const when=part(t('Wann?','When?'),grid(field(t('Rhythmus','Schedule'),select('kind',[['daily',t('Jeden Tag','Every day')],['weekdays',t('An bestimmten Wochentagen','On certain weekdays')],['interval',t('Alle paar Tage','Every few days')],['needed',t('Nur bei Bedarf','Only when needed')]],true)),
  d.kind==='interval'&&field(t('Alle … Tage','Every … days'),input('every','number',{min:'2',max:'90'})),
  d.kind==='needed'&&field(t('Mindestabstand in Stunden (0 = keiner)','Shortest gap in hours (0 = none)'),input('gap_hours','number',{min:'0',max:'72'})),
  d.kind==='needed'&&field(t('Höchstens in 24 Stunden (0 = offen)','At most in 24 hours (0 = no limit)'),input('max_day','number',{min:'0',max:'24'}))));
 if(d.kind==='weekdays')when.append(chips(t('Wochentage','Weekdays'),[0,1,2,3,4,5,6].map(i=>[i,days(p,[i])]),v=>d.weekdays.includes(v),v=>{d.weekdays=d.weekdays.includes(v)?d.weekdays.filter(x=>x!==v):[...d.weekdays,v].sort()}));
 if(d.kind==='needed')when.append(el(p,'small',t('Trage hier nur ein, was in der Packungsbeilage steht oder was euch Arztpraxis oder Apotheke gesagt haben.','Only enter what the package leaflet says or what your doctor or pharmacy told you.'),'care-hint'));
 else{
  const times=el(p,'div',null,'care-times');times.setAttribute('role','group');times.setAttribute('aria-label',t('Uhrzeiten','Times'));
  d.times.forEach((value,i)=>{const line=el(p,'div',null,'care-clock'),clock=el(p,'input');clock.type='time';clock.required=true;clock.value=value;clock.dataset.careTime=i;clock.setAttribute('aria-label',t('Uhrzeit ','Time ')+(i+1));hold(clock,()=>{d.times[i]=clock.value});line.append(clock);if(d.times.length>1)line.append(label(button(p,'×',()=>{d.times.splice(i,1);redraw('[data-care-time="0"]')},'care-remove'),t('Uhrzeit entfernen: ','Remove time: ')+value));times.append(line)});
  if(d.times.length<8){const add=button(p,t('+ Uhrzeit','+ Time'),()=>{d.times.push('20:00');redraw('[data-care-time="'+(d.times.length-1)+'"]')});add.dataset.careAddTime='';times.append(add)}
  when.append(times);
 }
 const span=el(p,'details',null,'care-more');span.open=r.span??!!(d.start||d.end||d.kind==='interval');span.addEventListener('toggle',()=>{r.span=span.open});
 span.append(el(p,'summary',t('Zeitraum','Period')),grid(field(d.kind==='interval'?t('Beginn','Start'):t('Beginn (optional)','Start (optional)'),input('start','date')),field(t('Ende (optional)','End (optional)'),input('end','date'))));when.append(span);

 const others=people.filter(x=>x.id!==d.person);
 const reminders=part(t('Erinnerung','Reminder'));
 if(d.kind!=='needed'){
  reminders.append(...toggle('remind',t('Aufs Handy erinnern','Remind on the phone'),'',true));
  if(d.remind)reminders.append(grid(field(t('Noch offen? Erneut erinnern','Still open? Remind again'),select('again',[[0,t('Nein','No')],[10,t('nach 10 Minuten','after 10 minutes')],[15,t('nach 15 Minuten','after 15 minutes')],[30,t('nach 30 Minuten','after 30 minutes')]])),field(t('Andere informieren','Tell the others'),select('missed',[[0,t('Nie','Never')],[30,t('nach 30 Minuten','after 30 minutes')],[60,t('nach 1 Stunde','after 1 hour')],[120,t('nach 2 Stunden','after 2 hours')],[240,t('nach 4 Stunden','after 4 hours')]]))));
 }
 if(others.length)reminders.append(el(p,'span',t('Wer kümmert sich mit?','Who helps to look after it?'),'care-label'),chips(t('Wer kümmert sich mit?','Who helps to look after it?'),others.map(x=>[x.id,x.name]),v=>d.carers.includes(v),v=>{d.carers=d.carers.includes(v)?d.carers.filter(x=>x!==v):[...d.carers,v]}),el(p,'small',t('Diese Personen sehen das Medikament und bekommen Bescheid, wenn eine Einnahme offen bleibt.','These people see the medicine and are told when a dose stays open.'),'care-hint'));
 const targets=d.remind&&d.kind!=='needed'?[d.person,...d.carers].filter(x=>!r.phones.includes(x)).map(x=>people.find(y=>y.id===x)?.name).filter(Boolean):[];
 if(targets.length)reminders.append(el(p,'p',t('Noch kein Handy gewählt: ','No phone chosen yet: ')+targets.join(', ')+'. '+t('Du findest die Auswahl unter Einstellungen, Mitglieder, Erinnerungen.','You find it under Settings, Members, Reminders.'),'care-note'));
 if(d.kind!=='needed'&&d.remind)reminders.append(...toggle('show_name',t('Namen des Medikaments in der Mitteilung zeigen','Show the medicine name in the notification'),t('Aus: Auf dem Sperrbildschirm steht nur, dass es Zeit ist.','Off: the lock screen only says that it is time.')));
 if(d.kind!=='needed')reminders.append(...toggle('self_take',t('Selbst abhaken lassen','Let them tick it off'),t('Zeigt die Einnahme in der Kinderansicht und auf der Anzeige im Zimmer dieser Person.','Shows the dose in the child view and on the display in this person’s room.')));

 const stock=el(p,'details',null,'care-more');stock.open=r.stockOpen??d.stock!==null;stock.addEventListener('toggle',()=>{r.stockOpen=stock.open});
 stock.append(el(p,'summary',t('Vorrat','Stock')),grid(field(t('Noch vorhanden (leer = nicht zählen)','Still there (empty = do not count)'),input('stock','number',{min:'0',max:'10000',step:'0.25'})),field(t('Verbrauch pro Einnahme','Used per dose'),input('per_dose','number',{min:'0',max:'100',step:'0.25'})),field(t('Erinnern, wenn es nur noch für … Tage reicht','Remind when it lasts for … days only'),input('refill_days','number',{min:'0',max:'60'}))));
 part('',stock,d.id?toggle('paused',t('Pausieren','Pause')):[]);

 if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');box.append(err)}
 const actions=el(p,'div',null,'care-footer');
 actions.append(button(p,t('Abbrechen','Cancel'),()=>close(p,r)),button(p,t('Speichern','Save'),async()=>{
  const problem=draftError(d,t);if(problem){r.error=problem;p.render();return}
  const {id,...medicine}=d;medicine.times=[...new Set(medicine.times)];if(await send(p,t,{action:'save',medicine,...(id?{id}:{})},t('Medikament gespeichert.','Medicine saved.'))===true){close(p,r)}},'active'));
 if(d.id)actions.append(button(p,t('Medikament löschen','Delete Medicine'),async()=>{if(await p.confirmDialog(t('Medikament mit seinem Verlauf löschen?','Delete this medicine and its history?')+'\n'+d.name)&&await send(p,t,{action:'delete',id:d.id,confirmation:'DELETE_MEDICINE'},t('Medikament gelöscht.','Medicine deleted.'))===true)close(p,r)},'danger'));
 box.append(actions);view.append(box);
}
function close(p,r){r.draft=null;r.error='';r.span=undefined;r.stockOpen=undefined;p.render()}

// ---- page ------------------------------------------------------------------------------------------
function section(p,title,rows,cls=''){const s=el(p,'section',null,'care-section '+cls);s.append(el(p,'h2',title),...rows);return s}
function render(p,t,main){
 const r=record(p);loadCare(p);
 for(const node of [...main.children])if(!node.matches('nav,aside,.workspace-sidebar,.device-tools,.device-settings,.notice,.error,.error-actionable,style'))node.remove();
 const view=el(p,'div',null,'care-view'),intro=el(p,'div',null,'pageintro'),copy=el(p,'div'),head=el(p,'div',null,'head');
 copy.append(el(p,'h2',t('Medikamente','Medicines')),el(p,'p',''));intro.append(copy,head);view.append(intro);main.append(view);
 const add=cls=>{const b=button(p,t('+ Medikament','+ Medicine'),()=>{r.draft=blank(p,r);r.error='';p.render();p.shadowRoot.querySelector('[data-care=name]')?.focus({preventScroll:true})},cls);b.dataset.careAdd='';return b};
 if(r.draft){editor(p,t,r,view);return}
 if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');view.append(err)}
 view.append(...offlineNote(p,r,t));
 if(!r.list){view.append(el(p,'p',t('Wird geladen …','Loading …'),'caption'));return}
 if(!r.list.length){
  const empty=el(p,'section',null,'care-empty');empty.append(el(p,'h2',t('Noch kein Medikament','No medicine yet')),el(p,'p',t('Lege an, was regelmäßig oder nur bei Bedarf genommen wird. Alltagshub erinnert daran und zeigt, wer es wann gegeben hat.','Add what is taken regularly or only when needed. Alltagshub reminds you and shows who gave it and when.')),add('active'),note(p,t));
  view.append(empty);return;
 }
 head.append(add('active'));
 const people=[...new Map(r.list.map(m=>[m.person,m.person_name])).entries()];
 if(!people.some(x=>x[0]===r.filter))r.filter='';
 if(people.length>1){const seg=el(p,'div',null,'segmented care-people');seg.setAttribute('role','group');seg.setAttribute('aria-label',t('Person wählen','Choose person'));for(const [id,name] of [['',t('Alle','Everyone')],...people]){const b=button(p,name,()=>{r.filter=id;p.render()});b.setAttribute('aria-pressed',String(id===r.filter));seg.append(b)}view.append(seg)}
 const list=r.list.filter(m=>!r.filter||m.person===r.filter),open=openDoses(list),done=doneDoses(list),spare=list.filter(m=>m.kind==='needed'&&!m.paused);
 if(open.length||done.length||list.some(m=>m.kind!=='needed'))view.append(section(p,t('Heute','Today'),[...(open.length?open.map(x=>doseRow(p,t,x)):[el(p,'p',done.length?t('Alles eingetragen für heute.','Everything is recorded for today.'):t('Heute steht nichts an.','Nothing planned today.'),'caption')]),...done.map(x=>doseRow(p,t,x))],'care-today'));
 if(spare.length)view.append(section(p,t('Bei Bedarf','When Needed'),spare.map(m=>needed(p,t,r,m))));
 view.append(section(p,t('Alle Medikamente','All Medicines'),list.map(m=>planRow(p,t,r,m))),note(p,t));
}
function note(p,t){return el(p,'p',t('Alltagshub erinnert nur und ersetzt keinen ärztlichen Rat. Verlass dich bei wichtigen Medikamenten nicht allein auf eine Mitteilung: Handy, Internet oder Home Assistant können ausfallen.','Alltagshub only reminds and does not replace medical advice. For vital medicines, do not rely on a notification alone: phone, internet or Home Assistant can fail.'),'care-note')}

// The medicines this account may see, or null while they are being read.
export function careList(p){const r=record(p);loadCare(p);return r.list}
// ---- card for the start page and for the child view ---------------------------------------------------
export function careCard(p,t,{limit=4}={}){
 const r=record(p),box=el(p,'div',null,'care-card');loadCare(p);
 const open=openDoses(r.list),done=doneDoses(r.list);
 if(!r.list)box.append(el(p,'p',t('Wird geladen …','Loading …'),'caption'));
 else if(!open.length)box.append(el(p,'p',done.length?t('Alles eingetragen für heute.','Everything is recorded for today.'):t('Heute steht nichts an.','Nothing planned today.'),'caption'));
 for(const x of open.slice(0,limit))box.append(doseRow(p,t,x,{compact:true}));
 if(open.length>limit)box.append(el(p,'small','+ '+(open.length-limit)+' '+t('weitere','more')));
 if(r.error)box.append(Object.assign(el(p,'p',r.error,'error'),{role:'alert'}));
 return box;
}
function childCard(p,t){
 const main=p.shadowRoot?.querySelector('main.child-dashboard'),r=record(p);if(!main||!child(p)||!careOn(p)||main.querySelector('.child-medicine'))return;
 loadCare(p);if(!r.list?.some(m=>m.today.length))return;
 const box=el(p,'section',null,'child-week-card child-medicine');box.append(el(p,'h2',t('Meine Medikamente','My Medicines')),...openDoses(r.list).map(x=>doseRow(p,t,x)),...doneDoses(r.list).map(x=>doseRow(p,t,x)));
 (main.querySelector('.child-hero')||main.firstElementChild)?.after(box);
}

export function installCareUI(Panel,lang){
 if(installed.has(Panel))return;installed.add(Panel);
 const t=(de,en)=>lang==='de'?de:en,on=p=>careOn(p)&&!p.data?.access?.restricted;
 const groups=Panel.prototype.navigationGroups,click=Panel.prototype.click,original=Panel.prototype.render,editing=Panel.prototype.hasActiveEditor,target=Panel.prototype.editorNavigationTarget;
 Panel.prototype.medicineSettings=function(){return `<label class="checkline"><input type="checkbox" data-pref="medicine_enabled" ${this.draft?.preferences?.medicine_enabled===true?'checked':''}> ${t('Medikamente','Medicines')}</label>`};
 Panel.prototype.navigationGroups=function(){const g=groups.call(this);if(on(this)){const family=g.find(x=>x[0]==='family')||g.find(x=>x[0]==='household')||g.find(x=>x[0]==='home')||g[0];if(family&&!g.some(x=>x[3].some(y=>y[0]==='medicine')))family[3].push(['medicine',t('Medikamente','Medicines')])}return g};
 if(target)Panel.prototype.editorNavigationTarget=function(a){return a==='medicine'?a:target.call(this,a)};
 Panel.prototype.hasActiveEditor=function(...args){return !!records.get(this)?.draft||editing.apply(this,args)};
 Panel.prototype.click=async function(e){
  const a=e.composedPath?.().find(x=>x?.matches?.('[data-action]'))?.dataset.action;if(a!=='medicine')return click.call(this,e);
  if(!on(this)||this.activeDialog||this.busy||this.tab==='medicine')return;
  if(this.hasActiveEditor()&&!['settings','locked'].includes(this.tab)){this.editorNotice?.();return}
  if(this.settingsDirty?.()&&!await this.confirmDialog(t('Ungespeicherte Änderungen verwerfen?','Discard unsaved changes?')))return;
  if(['family','finance'].includes(this.tab))this.privateClear?.();this.draft=null;this.tab='medicine';this.render();
 };
 Panel.prototype.render=function(...args){
  const old=records.get(this);if(old&&(old.scope!==scopeOf(this)||!careOn(this))){clearTimeout(old.timer);records.delete(this)}
  if(this.tab!=='medicine'&&this.pagePlace?.startsWith('medicine|'))this.pagePlace='';
  if(old&&records.has(this)&&this.tab!=='medicine'){old.draft=null;old.given=null;old.stock=null;old.log=null}
  const out=original.apply(this,args);
  if(this.tab==='medicine'&&!on(this)){this.tab='dashboard';return original.apply(this,args)}
  if(this.activeDialog)return out;
  try{const main=this.shadowRoot?.querySelector('main');if(this.tab==='medicine'&&main){render(this,t,main);this.pagePlace='medicine|'+(records.get(this)?.draft?'form':'list')}else if(child(this))childCard(this,t)}catch(err){console.warn('Alltagshub medicines',err)}
  const r=records.get(this);
  // Someone else may tick a dose off on another phone. Look again while this is on screen.
  if(r&&!r.timer)r.timer=setTimeout(()=>{r.timer=null;if(records.get(this)===r&&this.isConnected&&!this.ownerDocument.hidden&&this.shadowRoot?.querySelector('.care-view,.care-card,.child-medicine'))loadCare(this,true)},60000);
  return out;
 };
}

// Cycle diary: calendar, daily entry, evaluation, sharing in parts and settings.
// The data has its own endpoint and stays in memory only: never in localStorage, never in the
// household snapshot. Every date in the future is an estimate and is shown as one.
import {serverMessage} from './server-messages.js?v=0.90.1';
import {displayDate} from './design-system.js?v=0.90.1';
import {fuelChart,fuelTable} from './fuel-chart.js?v=0.90.1';
import {loadDictionary,uiLanguage} from './i18n.js?v=0.90.1';
import {rowMenu} from './menu-ui.js?v=0.90.1';
import {installOwnPage,scopeOf,readDue,readDone,readLost,offlineNote} from './own-page.js?v=0.90.1';
import {el,button} from './wall-widgets.js?v=0.90.1';

const installed=new WeakSet(),records=new WeakMap(),TTL=120000;
const on=p=>p.data?.preferences?.cycle_enabled===true&&!p.demoActive&&!p.data?.access?.restricted;
function record(p){let r=records.get(p);const scope=scopeOf(p);if(!r||r.scope!==scope){r={scope,view:null,key:'',at:0,pending:null,error:'',tab:'calendar',month:'',day:'',draft:null,dirty:false,form:null,formDirty:false};records.set(p,r)}return r}
const plus=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const between=(a,b)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/864e5);
const label=(b,text)=>{b.setAttribute('aria-label',text);return b};

// ---- words -----------------------------------------------------------------------------------------
const FLOW=[[0,'Keine','No bleeding'],[1,'Schmierblutung','Spotting'],[2,'Leicht','Light bleeding'],[3,'Mittel','Medium bleeding'],[4,'Stark','Heavy bleeding']];
const FEEL=[[1,'Sehr schlecht','Very bad'],[2,'Schlecht','Bad'],[3,'Mittel','So-so'],[4,'Gut','Good'],[5,'Sehr gut','Very good']];
const ENERGY=[[1,'Sehr wenig','Very low'],[2,'Wenig','Low'],[3,'Mittel','So-so'],[4,'Viel','High'],[5,'Sehr viel','Very high']];
const MOODS=[['calm','Ausgeglichen','Balanced'],['happy','Fröhlich','Happy'],['energetic','Voller Tatendrang','Full of drive'],['sensitive','Empfindlich','Sensitive'],['sad','Traurig','Sad'],['irritable','Gereizt','Irritable'],['anxious','Ängstlich','Anxious'],['stressed','Gestresst','Stressed'],['unfocused','Unkonzentriert','Unfocused'],['lonely','Einsam','Lonely']];
const BODY=[['cramps','Krämpfe','Cramps'],['headache','Kopfschmerzen','Headache'],['migraine','Migräne','Migraine'],['back','Rückenschmerzen','Back pain'],['breasts','Empfindliche Brüste','Tender breasts'],['bloating','Blähbauch','Bloating'],['nausea','Übelkeit','Nausea'],['digestion','Verdauung','Digestion'],['tired','Müdigkeit','Tiredness'],['cravings','Heißhunger','Cravings'],['skin','Unreine Haut','Skin blemishes'],['dizzy','Schwindel','Dizziness'],['hot','Hitzewallungen','Hot flushes'],['joints','Gelenkschmerzen','Joint pain'],['spotty','Mittelschmerz','Mid-cycle pain']];
const LEVEL=[[1,'leicht','mild'],[2,'mittel','moderate'],[3,'stark','strong']];
const INTIMATE=[['protected','Sex mit Verhütung','Sex with protection'],['unprotected','Sex ohne Verhütung','Sex without protection'],['solo','Selbstbefriedigung','Masturbation'],['low','Wenig Lust','Low desire'],['high','Viel Lust','High desire']];
const MUCUS=[['dry','Trocken','Dry'],['sticky','Klebrig','Sticky'],['creamy','Cremig','Creamy'],['watery','Wässrig','Watery'],['stretchy','Spinnbar','Stretchy']];
const TESTS=[['ovulation_no','Eisprungtest negativ','Ovulation test negative'],['ovulation_yes','Eisprungtest positiv','Ovulation test positive'],['pregnancy_no','Schwangerschaftstest negativ','Pregnancy test negative'],['pregnancy_yes','Schwangerschaftstest positiv','Pregnancy test positive']];
const TRACK=[['moods','Stimmung','Mood'],['body','Beschwerden','Symptoms'],['energy','Energie','Energy'],['sleep','Schlaf','Sleep'],['intimate','Intimes','Intimacy'],['mucus','Zervixschleim','Cervical fluid'],['temp','Aufwachtemperatur','Waking temperature'],['tests','Tests','Tests']];
const MODES=[['track','Zyklus beobachten','Follow my cycle'],['hormonal','Ich verhüte hormonell','I use hormonal contraception'],['pregnant','Ich bin schwanger','I am pregnant'],['pause','Pause ohne Schätzung','Pause without estimates']];
const PARTS=[['period','Periode und Zyklustag','Period and cycle day'],['fertile','Fruchtbare Tage','Fertile days'],['feeling','Wie es dir geht','How you feel'],['body','Beschwerden','Symptoms']];
const PHASES={period:['Periode','Menstrual period'],middle:['Zwischen den Perioden','Between periods'],before:['Kurz vor der Periode','Shortly before the period'],fertile:['Fruchtbare Tage (geschätzt)','Fertile days (estimate)'],late:['Später als geschätzt','Later than estimated'],none:['Keine Schätzung','No estimate']};
const word=(t,list,id)=>{const x=list.find(x=>x[0]===id);return x?t(x[1],x[2]):''};

// ---- talking to the server ---------------------------------------------------------------------------
function accept(p,r,x){
 r.view=x;r.at=Date.now();r.error='';if(x.key)r.key=x.key;
 if(x.locked){Object.assign(r,{key:'',draft:null,dirty:false,form:null,formDirty:false,tab:'calendar'})}
 if(!r.month)r.month=x.today.slice(0,7);if(!r.day)r.day=x.today;
 if(x.diary&&!r.dirty)r.draft=null;
}
function load(p,force=false){
 const r=record(p);if(!on(p)||r.pending||!readDue(p,r,TTL,force))return r.pending;
 r.pending=p.request('cycle',{action:'read',...(r.key?{key:r.key}:{})}).then(x=>{if(records.get(p)!==r)return;const before=JSON.stringify(r.view),back=readDone(r);accept(p,r,x);if((back||JSON.stringify(r.view)!==before)&&!r.dirty&&!r.formDirty&&!p.activeDialog)p.render()})
  .catch(e=>{if(records.get(p)!==r||readLost(p,r,e,()=>load(p,true),()=>{if(!r.dirty&&!r.formDirty&&!p.activeDialog)p.render()}))return;r.error=serverMessage(p,e);if(!r.view)p.render()}).finally(()=>{r.pending=null});
 return r.pending;
}
async function send(p,payload,notice=''){
 const r=record(p);if(p.busy)return false;p.busy=true;r.error='';
 try{const x=await p.request('cycle',{...payload,...(r.key?{key:r.key}:{})});if(records.get(p)!==r)return false;accept(p,r,x);p.notice=notice;return true}
 catch(e){const message=serverMessage(p,e);if(message==='locked'){r.key='';r.view={...r.view,locked:true,diary:undefined};r.dirty=false;r.draft=null}else r.error=message;return false}
 finally{p.busy=false;p.render()}
}

// ---- small parts --------------------------------------------------------------------------------------
function chips(p,name,options,has,flip,{text=n=>n,cls=''}={}){const g=el(p,'div',null,'care-chips '+cls);g.setAttribute('role','group');g.setAttribute('aria-label',name);for(const [id,n] of options){const b=button(p,text(n,id),()=>flip(id));b.dataset.cycleChip=id;b.setAttribute('aria-pressed',String(!!has(id)));g.append(b)}return g}
function face(p,level){
 const mouth={1:'M8 16.5c1.2-2.4 6.8-2.4 8 0',2:'M8.5 15.8c1.2-1.2 5.8-1.2 7 0',3:'M8.5 15h7',4:'M8.5 14.2c1.2 1.4 5.8 1.4 7 0',5:'M8 13.6c1 3.4 7 3.4 8 0z'}[level],span=el(p,'span',null,'cyc-face');
 span.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 9.6v.2M15 9.6v.2"/><path d="'+mouth+'"/></svg>';return span;
}
function phaseLine(t,state){return state.phase==='late'?t(state.late===1?'1 Tag später als geschätzt':state.late+' Tage später als geschätzt',state.late===1?'1 day later than estimated':state.late+' days later than estimated'):t(...PHASES[state.phase])}
function nextLine(p,t,view){
 const x=view.forecast?.find(x=>x.start);if(!x)return '';const left=between(view.today,x.start);
 if(view.state.phase==='late')return t('Die Periode kann jederzeit beginnen.','The period may start any day.');
 return t('Nächste Periode (geschätzt): ','Next period (estimate): ')+displayDate(x.start)+(left>0?' · '+t(left===1?'noch 1 Tag':'noch '+left+' Tage',left===1?'1 day left':left+' days left'):'');
}

// One month. The same grid is used for the own diary and for what others released.
function month(p,t,{at,today,periods=[],forecast=[],days={},picked='',pick=null,move}){
 const box=el(p,'div',null,'cyc-month'),head=el(p,'div',null,'cyc-month-head'),lang=p.hass?.locale?.language||'en';
 const title=el(p,'h3',new Intl.DateTimeFormat(lang,{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(at+'-15T12:00:00Z')));title.setAttribute('aria-live','polite');
 const step=n=>{const [y,m]=at.split('-').map(Number),d=new Date(Date.UTC(y,m-1+n,15));move(d.toISOString().slice(0,7))};
 const prev=label(button(p,'‹',()=>step(-1),'cyc-step'),t('Voriger Monat','Previous month')),next=label(button(p,'›',()=>step(1),'cyc-step'),t('Nächster Monat','Next month'));
 next.disabled=at>=plus(today,190).slice(0,7);head.append(prev,title,next);box.append(head);
 const grid=el(p,'div',null,'cyc-grid'),first=at+'-01',lead=(new Date(first+'T12:00:00Z').getUTCDay()+6)%7,count=new Date(Date.UTC(+at.slice(0,4),+at.slice(5),0)).getUTCDate();
 for(let i=0;i<7;i++){const h=el(p,'span',new Intl.DateTimeFormat(lang,{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2024,0,1+i))),'cyc-weekday');h.setAttribute('aria-hidden','true');grid.append(h)}
 for(let i=0;i<lead;i++)grid.append(el(p,'span'));
 for(let i=1;i<=count;i++){
  const day=at+'-'+String(i).padStart(2,'0'),entry=days[day],cell=pick?button(p,'',()=>pick(day)):el(p,'span'),said=[displayDate(day)];cell.classList.add('cyc-day');cell.dataset.cycleDay=day;cell.append(el(p,'span',String(i)));
  const bled=entry?.flow>=2||!entry&&periods.some(x=>x[0]<=day&&day<=x[1]),expected=day>=today&&!bled&&forecast.some(x=>x.start&&x.start<=day&&day<=x.end),fertile=forecast.some(x=>x.fertile&&x.fertile[0]<=day&&day<=x.fertile[1]),egg=forecast.some(x=>x.ovulation===day);
  if(bled){cell.classList.add('is-period');said.push(t('Periode','Menstrual period'))}
  else if(entry?.flow===1){cell.classList.add('is-spotting');said.push(t('Schmierblutung','Spotting'))}
  if(expected){cell.classList.add('is-expected');said.push(t('Periode (geschätzt)','Menstrual period (estimate)'))}
  if(fertile&&!bled){cell.classList.add('is-fertile');said.push(t('fruchtbar (geschätzt)','fertile (estimate)'))}
  if(egg){cell.classList.add('is-ovulation');said.push(t('Eisprung (geschätzt)','ovulation (estimate)'))}
  if(entry&&Object.keys(entry).some(k=>!['flow','keep'].includes(k))){cell.classList.add('has-entry');said.push(t('mit Eintrag','with an entry'))}
  if(day===today){cell.classList.add('is-today');cell.setAttribute('aria-current','date')}
  if(pick){cell.setAttribute('aria-label',said.join(' · '));cell.setAttribute('aria-pressed',String(day===picked));cell.disabled=day>today}
  grid.append(cell);
 }
 box.append(grid);
 const legend=el(p,'div',null,'cyc-legend'),mark=(cls,text)=>{const x=el(p,'span'),i=el(p,'i',null,'cyc-key '+cls);i.setAttribute('aria-hidden','true');x.append(i,el(p,'span',text));legend.append(x)};
 mark('is-period',t('Periode','Menstrual period'));if(forecast.some(x=>x.start))mark('is-expected',t('Geschätzt','Estimate'));if(forecast.some(x=>x.fertile))mark('is-fertile',t('Fruchtbar (geschätzt)','Fertile (estimate)'));
 if(pick)mark('has-entry',t('Mit Eintrag','With entry'));box.append(legend);return box;
}
// Where today is, as one line of days.
function strip(p,t,d,today){
 const s=d.state;if(!s.day)return null;const total=Math.max(d.usual.cycle,s.day),box=el(p,'div',null,'cyc-strip'),row=d.forecast[0];
 box.setAttribute('role','img');box.setAttribute('aria-label',t('Zyklustag '+s.day+' von ungefähr '+d.usual.cycle,'Cycle day '+s.day+' of about '+d.usual.cycle));
 for(let i=1;i<=total;i++){const day=plus(s.start,i-1),n=el(p,'i');if(d.days[day]?.flow>=2||i<=d.usual.period&&day>=today&&s.phase==='period')n.classList.add('is-period');if(row?.fertile&&row.fertile[0]<=day&&day<=row.fertile[1])n.classList.add('is-fertile');if(i===s.day)n.classList.add('is-today');else if(i<s.day)n.classList.add('is-past');box.append(n)}
 return box;
}

// ---- one day ---------------------------------------------------------------------------------------------
const copy=x=>JSON.parse(JSON.stringify(x||{}));
async function saveDay(p,t,r,quiet=false){
 if(!r.draft||!r.dirty)return true;const {day,entry}=r.draft,out=copy(entry);
 if(typeof out.temp==='string'){const v=Number(out.temp.replace(',','.'));if(out.temp.trim()==='')delete out.temp;else if(!Number.isFinite(v)||v<34||v>42){r.error=t('Bitte eine Temperatur zwischen 34 und 42 Grad eintragen.','Please enter a temperature between 34 and 42 degrees.');p.render();return false}else out.temp=v}
 const ok=await send(p,{action:'day',date:day,entry:out},quiet?'':t('Gespeichert.','Saved.'));if(ok){r.dirty=false;r.draft=null;p.render()}return ok;
}
async function openDay(p,t,day,focus=true){const r=record(p);if(day===r.day&&r.draft)return;if(!await saveDay(p,t,r,true))return;r.day=day;r.month=day.slice(0,7);r.draft=null;r.tab='calendar';p.render();if(focus){const n=p.shadowRoot.querySelector('.cyc-entry h2');n?.focus?.({preventScroll:true});n?.scrollIntoView?.({block:'nearest',behavior:'smooth'})}}
function dayForm(p,t,r,d){
 const box=el(p,'section',null,'care-section cyc-entry');if(!r.draft||r.draft.day!==r.day)r.draft={day:r.day,entry:copy(d.days[r.day])};
 const e=r.draft.entry,track=d.settings.track,title=el(p,'h2',r.day===r.view.today?t('Heute','Today'):displayDate(r.day));title.tabIndex=-1;box.append(title);
 const redraw=(key,id)=>{r.dirty=true;r.error='';p.render();p.shadowRoot.querySelector('[data-cycle-part="'+key+'"] [data-cycle-chip="'+id+'"]')?.focus({preventScroll:true})};
 const part=(key,name,node,hint='')=>{const s=el(p,'div',null,'care-part');s.dataset.cyclePart=key;s.append(el(p,'h3',name));if(hint)s.append(el(p,'small',hint,'care-hint'));s.append(node);box.append(s)};
 const one=(key,name,list)=>part(key,name,chips(p,name,list.map(x=>[x[0],t(x[1],x[2])]),id=>e[key]===id,id=>{if(e[key]===id)delete e[key];else e[key]=id;redraw(key,id)}));
 const many=(key,name,list)=>part(key,name,chips(p,name,list.map(x=>[x[0],t(x[1],x[2])]),id=>e[key]?.includes(id),id=>{const v=e[key]||[];e[key]=v.includes(id)?v.filter(x=>x!==id):[...v,id];if(!e[key].length)delete e[key];redraw(key,id)}));
 const feel=el(p,'div',null,'cyc-faces');feel.setAttribute('role','group');feel.setAttribute('aria-label',t('Wie geht es dir?','How are you?'));
 for(const [id,de,en] of FEEL){const b=button(p,'',()=>{if(e.feel===id)delete e.feel;else e.feel=id;redraw('feel',id)});b.dataset.cycleChip=id;b.setAttribute('aria-pressed',String(e.feel===id));b.append(face(p,id),el(p,'span',t(de,en)));feel.append(b)}
 part('feel',t('Wie geht es dir?','How are you?'),feel);
 one('flow',t('Blutung','Bleeding'),FLOW);
 if(track.includes('moods'))many('moods',t('Stimmung','Mood'),MOODS);
 if(track.includes('body')){
  const group=chips(p,t('Beschwerden','Symptoms'),BODY.map(x=>[x[0],t(x[1],x[2])]),id=>e.body?.[id],id=>{const now=e.body?.[id]||0,b=e.body||(e.body={});if(now===3)delete b[id];else b[id]=now+1;if(!Object.keys(b).length)delete e.body;redraw('body',id)},{text:(n,id)=>e.body?.[id]?n+' · '+word(t,LEVEL,e.body[id]):n});
  part('body',t('Beschwerden','Symptoms'),group,t('Tippe mehrmals für leicht, mittel oder stark.','Tap several times for mild, moderate or strong.'));
 }
 if(track.includes('energy'))one('energy',t('Energie','Energy'),ENERGY);
 if(track.includes('sleep'))one('sleep',t('Schlaf','Sleep'),FEEL);
 if(track.includes('intimate'))many('intimate',t('Intimes','Intimacy'),INTIMATE);
 if(track.includes('mucus'))one('mucus',t('Zervixschleim','Cervical fluid'),MUCUS);
 if(track.includes('tests'))many('tests',t('Tests','Tests'),TESTS);
 const write=(node,set)=>{for(const type of ['input','change'])node.addEventListener(type,ev=>{ev.stopPropagation();set();r.dirty=true;save.disabled=false;if(r.error){r.error='';box.querySelector('.error')?.remove()}});return node};
 const fields=el(p,'div',null,'care-fields'),save=button(p,t('Speichern','Save'),()=>saveDay(p,t,r),'active');
 if(track.includes('temp')){const l=el(p,'label',t('Aufwachtemperatur in °C','Waking temperature in °C')),i=el(p,'input');i.inputMode='decimal';i.autocomplete='off';i.placeholder='36,55';i.dataset.cycle='temp';i.value=e.temp===undefined?'':typeof e.temp==='number'?e.temp.toFixed(2).replace('.',t(',','.')):e.temp;write(i,()=>{e.temp=i.value;if(!i.value)delete e.temp});l.append(i);fields.append(l)}
 const l=el(p,'label',t('Notiz','Note')),note=el(p,'textarea');note.rows=2;note.maxLength=500;note.dataset.cycle='note';note.value=e.note||'';write(note,()=>{e.note=note.value;if(!note.value)delete e.note});l.append(note);l.className='cyc-note';fields.append(l);box.append(fields);
 if(d.shares.some(x=>x.parts.some(y=>['feeling','body'].includes(y)))){const line=el(p,'label',null,'checkline setting-switch'),i=el(p,'input');i.type='checkbox';i.setAttribute('role','switch');i.checked=e.keep===true;write(i,()=>{if(i.checked)e.keep=true;else delete e.keep});line.append(i,el(p,'span',t('Diesen Tag für mich behalten','Keep this day to myself')));box.append(line)}
 if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');box.append(err)}
 const foot=el(p,'div',null,'care-footer');save.disabled=!r.dirty;foot.append(save);if(r.dirty)foot.append(button(p,t('Verwerfen','Discard'),()=>{r.dirty=false;r.draft=null;r.error='';p.render()}));box.append(foot);return box;
}

// ---- views ---------------------------------------------------------------------------------------------------
function note(p,t){return el(p,'p',t('Alle Angaben zur Zukunft sind Schätzungen aus deinen Einträgen. Sie eignen sich nicht zur Verhütung und ersetzen keinen ärztlichen Rat.','Everything about the future is an estimate from your entries. It is not suitable as contraception and does not replace medical advice.'),'care-note')}
function today(p,t,r,d){
 const box=el(p,'section',null,'care-section cyc-today'),s=d.state;
 if(s.day){box.append(el(p,'strong',t('Tag ','Day ')+s.day,'cyc-big'),el(p,'p',phaseLine(t,s),'cyc-phase'));const line=strip(p,t,d,r.view.today);if(line)box.append(line);const next=nextLine(p,t,{...d,today:r.view.today});if(next){const f=d.forecast[0];box.append(el(p,'p',next));if(s.phase!=='late')box.append(el(p,'small',t('Frühestens: ','Earliest: ')+displayDate(f.from)+' · '+t('Spätestens: ','Latest: ')+displayDate(f.to)+(d.usual.known<3?' · '+t('Nach drei Zyklen wird es genauer','It gets more precise after three cycles'):'')))}}
 else if(['pregnant','pause'].includes(d.settings.mode))box.append(el(p,'strong',word(t,MODES,d.settings.mode),'cyc-phase'),el(p,'p',t('Du kannst weiter eintragen, wie es dir geht. Schätzungen und Erinnerungen zur Periode ruhen.','You can keep noting how you feel. Estimates and period reminders are paused.')));
 else box.append(el(p,'strong',t('Wann hat deine letzte Periode begonnen?','When did your last period start?'),'cyc-phase'),el(p,'p',t('Tippe den Tag im Kalender an und trage die Blutung ein. Danach siehst du, wo du im Zyklus stehst.','Tap the day in the calendar and note the bleeding. You then see where you are in your cycle.')));
 const actions=el(p,'div',null,'care-footer');
 if(s.phase!=='period'&&!['pregnant'].includes(d.settings.mode))actions.append(button(p,t('Periode hat heute begonnen','My period started today'),async()=>{if(!await saveDay(p,t,r,true))return;await send(p,{action:'day',date:r.view.today,entry:{...copy(d.days[r.view.today]),flow:3}},t('Eingetragen.','Recorded.'))}));
 if(r.day!==r.view.today)actions.append(button(p,t('Heute eintragen','Add today'),()=>openDay(p,t,r.view.today)));
 if(actions.children.length)box.append(actions);return box;
}
function calendarView(p,t,r,d,view){
 const columns=el(p,'div',null,'cyc-columns'),left=el(p,'div',null,'cyc-column'),cal=el(p,'section',null,'care-section');
 cal.append(month(p,t,{at:r.month,today:r.view.today,periods:d.periods,forecast:d.forecast,days:d.days,picked:r.day,pick:day=>openDay(p,t,day),move:m=>{r.month=m;p.render()}}));
 left.append(today(p,t,r,d),cal);columns.append(left,dayForm(p,t,r,d));view.append(columns,note(p,t));
}
const TIPS={
 short:['Deine Zyklen waren zuletzt mehrmals kürzer als 24 Tage.','Your recent cycles were shorter than 24 days more than once.'],
 long:['Deine Zyklen waren zuletzt mehrmals länger als 38 Tage.','Your recent cycles were longer than 38 days more than once.'],
 vary:['Deine Zyklen waren zuletzt sehr unterschiedlich lang.','Your recent cycles varied a lot in length.'],
 bleeding:['Deine Periode dauerte zuletzt mehrmals länger als 8 Tage.','Your recent periods lasted longer than 8 days more than once.']
};
function evaluation(p,t,r,d,view){
 const s=d.statistics,num=v=>v===null?'–':v.toLocaleString(t('de-DE','en-GB')),unit=v=>num(v)+' '+t('Tage','days');
 if(!s.counted){const box=el(p,'section',null,'care-empty');box.append(el(p,'h2',t('Noch zu wenig Einträge','Not enough entries yet')),el(p,'p',t('Sobald zwei Perioden eingetragen sind, siehst du hier deine Zyklen. Frühere Perioden kannst du nachtragen.','As soon as two periods are entered you see your cycles here. You can add earlier periods.')));view.append(box)}
 else{
  const tiles=el(p,'div',null,'cyc-tiles');for(const [name,value] of [[t('Zykluslänge im Schnitt','Average cycle length'),unit(s.average)],[t('Kürzester und längster','Shortest and longest'),s.shortest===s.longest?unit(s.shortest):num(s.shortest)+t(' bis ',' to ')+unit(s.longest)],[t('Dauer der Periode','Length of the period'),unit(s.period)]]){const x=el(p,'section',null,'care-section');x.append(el(p,'small',name),el(p,'strong',value));tiles.append(x)}view.append(tiles);
  if(s.check.length){const box=el(p,'section',null,'care-section');box.append(el(p,'h2',t('Gut zu wissen','Good to know')));for(const k of s.check)box.append(el(p,'p',t(...TIPS[k])));box.append(el(p,'p',t('Das kommt oft vor und kann harmlos sein. Wenn du unsicher bist oder Beschwerden hast, sprich es in der Arztpraxis an.','This is common and can be harmless. If you are unsure or have symptoms, mention it to your doctor.')));view.append(box)}
  if(s.curve.length>2){
   const last=s.curve.at(-1).day,by=new Map(s.curve.map(x=>[x.day,x])),rows=Array.from({length:last},(_,i)=>({at:String(i+1),value:by.get(i+1)?.feel||0})),dayName=t('Zyklustag','Cycle day'),name=t('Wie es dir ging','How you felt'),short=[t('schlecht','bad'),t('gut','good')];
   const format={value:v=>v?num(v)+t(' von 5',' of 5'):t('Kein Eintrag','No entry'),tick:v=>v===1?short[0]:v===5?short[1]:v===0?'':String(v),date:(x,small)=>small?x:dayName+' '+x},best=[...s.curve].sort((a,b)=>b.feel-a.feel)[0],worst=[...s.curve].sort((a,b)=>a.feel-b.feel)[0];
   const box=el(p,'section',null,'care-section cyc-curve');box.append(el(p,'h2',t('An welchen Tagen es dir wie geht','How you feel on which days')),el(p,'small',t('Schnitt je Zyklustag aus deinen letzten Zyklen. Tag 1 ist der erste Tag der Periode.','Average per cycle day from your recent cycles. Day 1 is the first day of the period.'),'care-hint'));
   box.append(fuelChart(p,t,null,'cost',{height:180,rows,label:name,format,scale:[0,1,2,3,4,5],summary:t('Bester Tag: ','Best day: ')+best.day+' · '+t('Schlechtester Tag: ','Worst day: ')+worst.day}),fuelTable(p,t,null,'cost',{rows:rows.filter(x=>x.value).reverse(),label:name,format,axis:dayName}));view.append(box);
  }
  if(s.common.length){const box=el(p,'section',null,'care-section');box.append(el(p,'h2',t('Kommt öfter vor','Comes up often')));for(const x of s.common){const row=el(p,'div',null,'care-row'),c=el(p,'div',null,'care-copy');c.append(el(p,'strong',word(t,x.kind==='moods'?MOODS:BODY,x.id)),el(p,'small',t(x.cycles+' von '+s.of+' Zyklen',x.cycles+' of '+s.of+' cycles')+' · '+t('meist: ','mostly: ')+t(...PHASES[x.phase])));row.append(c);box.append(row)}view.append(box)}
 }
 const box=el(p,'section',null,'care-section');box.append(el(p,'h2',t('Deine Zyklen','Your cycles')));
 const top=Math.max(35,...s.cycles.filter(x=>!x.odd).map(x=>x.length));
 for(const x of s.cycles){
  const row=el(p,'div',null,'care-row cyc-cycle'+(x.skipped||x.odd?' is-off':'')),c=el(p,'div',null,'care-copy'),bar=el(p,'span',null,'cyc-bar');bar.setAttribute('aria-hidden','true');bar.style.setProperty('--length',Math.min(100,x.length/top*100)+'%');bar.style.setProperty('--period',Math.min(100,x.period/x.length*100)+'%');bar.append(el(p,'i'));
  c.append(el(p,'strong',displayDate(x.start)+' · '+unit(x.length)),bar,el(p,'small',t('Blutung: ','Bleeding: ')+x.period+' '+(x.period===1?t('Tag','day'):t('Tage','days'))+(x.odd?' · '+t('zählt nicht mit, vermutlich fehlt ein Eintrag','not counted, an entry is probably missing'):x.skipped?' · '+t('zählt nicht mit','not counted'):'')));
  const items=[];if(!x.odd){const b=button(p,x.skipped?t('Wieder mitzählen','Count again'):t('Nicht mitzählen','Do not count'),()=>send(p,{action:'skip',start:x.start,on:!x.skipped}));b.dataset.menuIcon=x.skipped?'restore':'skip';items.push(b)}
  const show=button(p,t('Im Kalender zeigen','Show in calendar'),()=>openDay(p,t,x.start));show.dataset.menuIcon='move';items.push(show);
  const del=button(p,t('Periode löschen','Delete period'),async()=>{if(await p.confirmDialog(t('Die Blutung dieser Periode löschen? Andere Einträge bleiben.','Delete the bleeding of this period? Other entries stay.')+'\n'+displayDate(x.start)))await send(p,{action:'period_remove',start:x.start},t('Gelöscht.','Deleted.'))},'danger');del.dataset.menuIcon='delete';items.push(del);
  row.append(c,rowMenu(p,t('Weitere Aktionen: ','More actions: ')+displayDate(x.start),items));box.append(row);
 }
 const add=el(p,'form',null,'care-given'),f=r.past||(r.past={start:'',end:''}),field=(name,key)=>{const l=el(p,'label',name),i=el(p,'input');i.type='date';i.max=r.view.today;i.value=f[key];i.required=key==='start';i.dataset.cyclePast=key;for(const type of ['input','change'])i.addEventListener(type,e=>{e.stopPropagation();f[key]=i.value});l.append(i);return l},ok=el(p,'button',t('Nachtragen','Add'),'active');ok.type='submit';
 add.append(field(t('Erster Tag','First day'),'start'),field(t('Letzter Tag (optional)','Last day (optional)'),'end'),ok);add.addEventListener('submit',async e=>{e.preventDefault();e.stopPropagation();if(await send(p,{action:'period',start:f.start,...(f.end?{end:f.end}:{end:[plus(f.start,d.settings.period-1),r.view.today].sort()[0]})},t('Eingetragen.','Recorded.'))){r.past=null;p.render()}});
 const h=el(p,'h3',t('Frühere Periode nachtragen','Add an earlier period'));box.append(h,add);if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');box.append(err)}
 view.append(box,note(p,t));
}

// ---- sharing ------------------------------------------------------------------------------------------------------
function sharedCard(p,t,r,x,preview=false){
 const box=el(p,'section',null,'care-section cyc-shared');box.append(el(p,'h2',x.name));
 if(x.state){const s=x.state;if(s.day)box.append(el(p,'p',t('Tag ','Day ')+s.day+' · '+phaseLine(t,s),'cyc-phase'));else box.append(el(p,'p',t('Gerade gibt es keine Schätzung.','There is no estimate right now.'),'caption'));const next=x.forecast?.length?nextLine(p,t,{...x,today:r.view.today}):'';if(next)box.append(el(p,'p',next))}
 if(!preview&&(x.periods||x.forecast)){const key=x.id,at=r.sharedMonth?.[key]||r.view.today.slice(0,7);box.append(month(p,t,{at,today:r.view.today,periods:x.periods||[],forecast:x.forecast||[],move:m=>{r.sharedMonth={...r.sharedMonth,[key]:m};p.render()}}))}
 if(x.days){
  if(!x.days.length)box.append(el(p,'p',t('In den letzten zwei Wochen gibt es keine Einträge.','There are no entries in the last two weeks.'),'caption'));
  for(const row of x.days.slice(0,preview?3:14)){const line=el(p,'div',null,'care-row'),c=el(p,'div',null,'care-copy');if(row.feel)line.append(face(p,row.feel));
   c.append(el(p,'strong',(row.date===r.view.today?t('Heute','Today'):displayDate(row.date))+(row.feel?' · '+word(t,FEEL,row.feel):'')));const more=[row.energy&&t('Energie: ','Energy: ')+word(t,ENERGY,row.energy),row.sleep&&t('Schlaf: ','Sleep: ')+word(t,FEEL,row.sleep),...(row.moods||[]).map(k=>word(t,MOODS,k)),...Object.entries(row.body||{}).map(([k,v])=>word(t,BODY,k)+' ('+word(t,LEVEL,v)+')')].filter(Boolean);
   if(more.length)c.append(el(p,'small',more.join(' · ')));line.append(c);box.append(line)}
 }
 return box;
}
function shares(p,t,r,d,view){
 const people=(p.data.people||[]).filter(x=>r.view.people.includes(x.id)),form=r.form?.kind==='shares'?r.form:(r.form={kind:'shares',value:copy(d.shares).filter?.(x=>r.view.people.includes(x.person))||[]});
 const box=el(p,'section',null,'care-section');box.append(el(p,'h2',t('Teilen','Share')),el(p,'p',t('Du entscheidest für jede Person einzeln, was sie sieht. Ohne Freigabe sieht niemand etwas, auch nicht, wer Alltagshub verwaltet.','You decide for each person what they see. Without a share nobody sees anything, not even whoever manages Alltagshub.')));
 if(!people.length)box.append(el(p,'p',t('Teilen geht mit Personen, die ein eigenes Home Assistant Konto haben und damit verknüpft sind. Kinderkonten sind ausgenommen.','You can share with people who have their own Home Assistant account linked to them. Child accounts are excluded.'),'care-note'));
 for(const person of people){
  const row=form.value.find(x=>x.person===person.id),set=next=>{form.value=[...form.value.filter(x=>x.person!==person.id),...(next.parts.length?[next]:[])];r.formDirty=true;p.render()},part=el(p,'div',null,'care-part cyc-person');part.dataset.cycleShare=person.id;part.append(el(p,'h3',person.name));
  part.append(chips(p,person.name,PARTS.filter(x=>x[0]!=='fertile'||d.settings.fertile).map(x=>[x[0],t(x[1],x[2])]),id=>row?.parts.includes(id),id=>{const parts=row?.parts||[];set({person:person.id,tell:row?.tell||false,parts:parts.includes(id)?parts.filter(x=>x!==id):[...parts,id]});p.shadowRoot.querySelector('[data-cycle-share="'+person.id+'"] [data-cycle-chip="'+id+'"]')?.focus({preventScroll:true})}));
  if(row?.parts.includes('period')){const l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input');i.type='checkbox';i.setAttribute('role','switch');i.checked=row.tell===true;for(const type of ['input','change'])i.addEventListener(type,e=>{e.stopPropagation();if(type==='change')set({...row,tell:i.checked})});l.append(i,el(p,'span',t('Aufs Handy Bescheid geben, kurz bevor die Periode erwartet wird','Send a note to the phone shortly before the period is expected')));part.append(l);
   if(row.tell&&!r.view.phones.includes(person.id))part.append(el(p,'p',t('Für diese Person ist noch kein Handy gewählt.','No phone is chosen for this person yet.')+' '+t('Du findest die Auswahl unter Einstellungen, Mitglieder, Erinnerungen.','You find it under Settings, Members, Reminders.'),'care-note'))}
  box.append(part);
 }
 box.append(el(p,'p',t('Notizen, Intimes, Temperatur, Zervixschleim, Tests und dein Modus bleiben immer nur bei dir. Von Befinden und Beschwerden sind höchstens die letzten 14 Tage zu sehen.','Notes, intimacy, temperature, cervical fluid, tests and your mode always stay with you. Of feelings and symptoms, at most the last 14 days are visible.'),'care-note'));
 if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');box.append(err)}
 if(people.length){const foot=el(p,'div',null,'care-footer'),save=button(p,t('Speichern','Save'),async()=>{if(await send(p,{action:'shares',shares:form.value},t('Gespeichert.','Saved.'))){r.form=null;r.formDirty=false;p.render()}},'active');save.disabled=!r.formDirty;foot.append(save);box.append(foot)}
 view.append(box);
 if(!r.formDirty)for(const x of d.shares.filter(x=>d.previews[x.person]&&people.some(y=>y.id===x.person)))view.append(sharedCard(p,t,r,{...d.previews[x.person],name:t('So sieht es ','What this person sees: ')+people.find(y=>y.id===x.person).name},true));
}

// ---- settings --------------------------------------------------------------------------------------------------------
export function cycleCsv(days,t){
 const names=(list,ids)=>(ids||[]).map(id=>word(t,list,id)).join(', '),safe=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return /[";\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
 const rows=[[t('Datum','Date'),t('Blutung','Bleeding'),t('Befinden','Feeling'),t('Energie','Energy'),t('Schlaf','Sleep'),t('Stimmung','Mood'),t('Beschwerden','Symptoms'),t('Intimes','Intimacy'),t('Zervixschleim','Cervical fluid'),t('Aufwachtemperatur','Waking temperature'),t('Tests','Tests'),t('Notiz','Note')]];
 for(const [day,e] of Object.entries(days).sort())rows.push([day,e.flow===undefined?'':word(t,FLOW,e.flow),word(t,FEEL,e.feel),word(t,ENERGY,e.energy),word(t,FEEL,e.sleep),names(MOODS,e.moods),Object.entries(e.body||{}).map(([k,v])=>word(t,BODY,k)+' ('+word(t,LEVEL,v)+')').join(', '),names(INTIMATE,e.intimate),word(t,MUCUS,e.mucus),e.temp===undefined?'':String(e.temp).replace('.',t(',','.')),names(TESTS,e.tests),e.note||'']);
 return '\ufeff'+rows.map(x=>x.map(safe).join(';')).join('\r\n')+'\r\n';
}
function settings(p,t,r,d,view){
 const form=r.form?.kind==='settings'?r.form:(r.form={kind:'settings',value:copy(d.settings)}),v=form.value,box=el(p,'section',null,'care-section cyc-settings');box.append(el(p,'h2',t('Einstellungen','Settings')));
 const changed=again=>{r.formDirty=true;if(r.error){r.error='';box.querySelector('.error')?.remove()}save.disabled=false;if(again)p.render()},save=button(p,t('Speichern','Save'),async()=>{if(await send(p,{action:'settings',settings:v},t('Gespeichert.','Saved.'))){r.form=null;r.formDirty=false;p.render()}},'active');
 const hold=(n,set,again)=>{for(const type of ['input','change'])n.addEventListener(type,e=>{e.stopPropagation();set();changed(again&&type==='change')});return n};
 const field=(name,node)=>{const l=el(p,'label',name);l.append(node);return l},grid=(...n)=>{const g=el(p,'div',null,'care-fields');g.append(...n);return g},part=(name,...n)=>{const s=el(p,'div',null,'care-part');s.append(el(p,'h3',name),...n.flat());box.append(s)};
 const select=(key,list,again)=>{const s=el(p,'select');s.dataset.cycle=key;for(const [id,name] of list){const o=el(p,'option',name);o.value=id;s.append(o)}s.value=String(v[key]);return hold(s,()=>{v[key]=typeof v[key]==='number'?Number(s.value):s.value},again)};
 const number=(key,min,max)=>{const i=el(p,'input');i.type='number';i.min=min;i.max=max;i.inputMode='numeric';i.dataset.cycle=key;i.value=v[key];return hold(i,()=>{v[key]=Math.round(Number(i.value))})};
 const toggle=(key,name,hint='',again=true)=>{const l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input');i.type='checkbox';i.setAttribute('role','switch');i.dataset.cycle=key;i.checked=v[key];hold(i,()=>{v[key]=i.checked},again);l.append(i,el(p,'span',name));return hint?[l,el(p,'small',hint,'care-hint')]:[l]};
 const clock=(key,name)=>{const i=el(p,'input');i.type='time';i.value=v[key];i.dataset.cycle=key;return field(name,hold(i,()=>{v[key]=i.value||(key==='time'?'09:00':'')}))};
 part(t('Gerade','Right now'),grid(field(t('Was passt zu dir?','What fits you?'),select('mode',MODES.map(x=>[x[0],t(x[1],x[2])]),true)),field(t('Übliche Zykluslänge in Tagen','Usual cycle length in days'),number('cycle',15,90)),field(t('Übliche Dauer der Periode in Tagen','Usual period length in days'),number('period',1,14))),el(p,'small',t('Die Längen zählen nur, bis genug eigene Zyklen eingetragen sind.','The lengths only count until enough cycles of your own are entered.'),'care-hint'));
 if(v.mode==='track')part(t('Fruchtbare Tage','Fertile days'),toggle('fertile',t('Fruchtbare Tage schätzen','Estimate fertile days'),t('Nur eine grobe Rechnung: Der Eisprung liegt oft etwa zwei Wochen vor der nächsten Periode, kann aber deutlich abweichen. Nicht zur Verhütung geeignet.','Only a rough calculation: ovulation is often about two weeks before the next period, but it can differ clearly. Not suitable as contraception.')));
 part(t('Was möchtest du eintragen?','What do you want to note?'),chips(p,t('Was möchtest du eintragen?','What do you want to note?'),TRACK.map(x=>[x[0],t(x[1],x[2])]),id=>v.track.includes(id),id=>{v.track=v.track.includes(id)?v.track.filter(x=>x!==id):[...v.track,id];changed(true);p.shadowRoot.querySelector('.cyc-settings [data-cycle-chip="'+id+'"]')?.focus({preventScroll:true})}),el(p,'small',t('Befinden, Blutung und Notiz sind immer dabei. Für die Pille passt der Bereich Medikamente.','Feeling, bleeding and note are always included. For the pill, use the Medicines area.'),'care-hint'));
 const remind=[...toggle('remind',t('Aufs Handy erinnern','Remind on the phone'))];
 if(v.remind){
  if(!r.view.phones.includes(r.view.person))remind.push(el(p,'p',t('Für dich ist noch kein Handy gewählt.','No phone is chosen for you yet.')+' '+t('Du findest die Auswahl unter Einstellungen, Mitglieder, Erinnerungen.','You find it under Settings, Members, Reminders.'),'care-note'));
  remind.push(grid(field(t('Vor der Periode','Before the period'),select('before',[[0,t('Nicht erinnern','Do not remind')],[1,t('1 Tag vorher','1 day before')],[2,t('2 Tage vorher','2 days before')],[3,t('3 Tage vorher','3 days before')],[5,t('5 Tage vorher','5 days before')]])),clock('time',t('Uhrzeit','Time')),clock('log',t('Täglich fragen, wie es geht (leer = nie)','Ask daily how it is going (empty = never)'))),...toggle('late',t('Bescheid geben, wenn die Periode später kommt','Tell me when the period is later'),'',false));
 }
 remind.push(...toggle('plain',t('Klartext in Mitteilungen','Plain words in notifications'),t('Aus: Auf dem Sperrbildschirm steht nur „Schau kurz in dein Tagebuch“.','Off: the lock screen only says "Take a quick look at your diary".'),false));part(t('Erinnerungen','Reminders'),remind);
 if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');box.append(err)}
 const foot=el(p,'div',null,'care-footer');save.disabled=!r.formDirty;foot.append(save);box.append(foot);view.append(box);

 const lock=el(p,'section',null,'care-section');lock.append(el(p,'h2',t('Schutz','Protection')),el(p,'p',t('Mit einer PIN bleibt das Tagebuch auch zu, wenn jemand dein Handy oder ein gemeinsames Tablet in der Hand hat. Nach 15 Minuten ohne Nutzung schließt es wieder.','With a PIN the diary stays closed even when someone holds your phone or a shared tablet. It closes again after 15 minutes without use.')));
 if(d.reset_at){lock.append(el(p,'p',t('Jemand hat in deinem Konto „PIN vergessen“ gewählt.','Someone chose "Forgot PIN" in your account.'),'care-note'),el(p,'p',t('Die PIN entfällt: ','The PIN is removed: ')+displayDate(d.reset_at.slice(0,10))+' · '+d.reset_at.slice(11,16)),button(p,t('PIN behalten','Keep the PIN'),()=>send(p,{action:'pin_keep'},t('Die PIN bleibt.','The PIN stays.'))))}
 const pin=el(p,'form',null,'care-given'),i=el(p,'input'),pl=el(p,'label',d.pin?t('Neue PIN','New PIN'):t('PIN mit 4 bis 8 Ziffern','PIN with 4 to 8 digits')),ok=el(p,'button',d.pin?t('PIN ändern','Change PIN'):t('PIN festlegen','Set PIN'),'active');i.type='password';i.inputMode='numeric';i.autocomplete='new-password';i.pattern='[0-9]{4,8}';i.minLength=4;i.maxLength=8;i.required=true;i.dataset.cyclePin='new';for(const type of ['input','change'])i.addEventListener(type,e=>e.stopPropagation());ok.type='submit';pl.append(i);pin.append(pl,ok);
 if(d.pin)pin.append(button(p,t('PIN entfernen','Remove PIN'),()=>send(p,{action:'pin',pin:''},t('PIN entfernt.','PIN removed.'))));pin.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();send(p,{action:'pin',pin:i.value},t('PIN gespeichert.','PIN saved.'))});lock.append(pin);view.append(lock);

 const data=el(p,'section',null,'care-section');data.append(el(p,'h2',t('Deine Daten','Your data')),el(p,'p',t('Das Tagebuch liegt nur auf eurem Home Assistant. Es ist nicht in der Haushalts-Sicherung von Alltagshub und geht an keine KI. Wer Zugriff auf den Server oder dessen Sicherungen hat, könnte es dort trotzdem lesen.','The diary is stored only on your Home Assistant. It is not part of the Alltagshub household backup and goes to no AI. Whoever has access to the server or its backups could still read it there.')));
 const row=el(p,'div',null,'care-footer'),dl=button(p,t('Als Tabelle speichern (CSV)','Save as a table (CSV)'),async()=>{const doc=p.ownerDocument,words=await loadDictionary(uiLanguage(p.hass)).catch(()=>null),say=(de,en)=>{const v=t(de,en);return words?.translate(v)??v},url=URL.createObjectURL(new Blob([cycleCsv(d.days,say)],{type:'text/csv;charset=utf-8'})),a=doc.createElement('a');a.href=url;a.download=t('zyklus','cycle')+'-'+r.view.today+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)});dl.dataset.cycleExport='';
 row.append(dl,button(p,t('Tagebuch löschen','Delete diary'),async()=>{if(await p.confirmDialog(t('Das ganze Tagebuch mit allen Einträgen und Freigaben löschen? Das lässt sich nicht rückgängig machen.','Delete the whole diary with all entries and shares? This cannot be undone.'))&&await send(p,{action:'delete',confirmation:'DELETE_DIARY'},t('Tagebuch gelöscht.','Diary deleted.'))){r.key='';r.tab='calendar';r.form=null;r.formDirty=false;p.render()}},'danger'));data.append(row);view.append(data);
}

// ---- first start and lock ------------------------------------------------------------------------------------------------
function begin(p,t,r,view){
 const f=r.start||(r.start={last:'',cycle:28,period:5}),box=el(p,'section',null,'care-section cyc-start');
 box.append(el(p,'h2',t('Dein Zyklustagebuch','Your cycle diary')),el(p,'p',t('Halte fest, wann deine Periode ist und wie es dir an welchen Tagen geht. Alltagshub schätzt daraus die nächste Periode. Nur du siehst das Tagebuch, bis du etwas davon teilst.','Note when your period is and how you feel on which days. Alltagshub uses this to estimate the next period. Only you see the diary until you share a part of it.')));
 const form=el(p,'form',null,'care-part'),grid=el(p,'div',null,'care-fields'),field=(name,key,type,extra={})=>{const l=el(p,'label',name),i=el(p,'input');i.type=type;i.dataset.cycleStart=key;Object.assign(i,extra);i.value=f[key];for(const kind of ['input','change'])i.addEventListener(kind,e=>{e.stopPropagation();f[key]=type==='number'?Math.round(Number(i.value)):i.value});l.append(i);grid.append(l)};
 field(t('Erster Tag der letzten Periode (optional)','First day of your last period (optional)'),'last','date',{max:r.view.today});field(t('Übliche Zykluslänge in Tagen','Usual cycle length in days'),'cycle','number',{min:15,max:90});field(t('Übliche Dauer der Periode in Tagen','Usual period length in days'),'period','number',{min:1,max:14});
 const ok=el(p,'button',t('Tagebuch beginnen','Start the diary'),'active');ok.type='submit';const foot=el(p,'div',null,'care-footer');foot.append(ok);form.append(grid,el(p,'small',t('Du weißt es nicht genau? Lass die Werte stehen. Sie passen sich deinen Einträgen an.','Not sure? Leave the values as they are. They adapt to your entries.'),'care-hint'),foot);
 form.addEventListener('submit',async e=>{e.preventDefault();e.stopPropagation();if(await send(p,{action:'start',settings:{cycle:f.cycle,period:f.period},...(f.last?{last:f.last}:{})},t('Dein Tagebuch ist bereit.','Your diary is ready.'))){r.start=null;r.draft=null;p.render()}});
 box.append(form);if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');box.append(err)}view.append(box,note(p,t));
}
function locked(p,t,r,view){
 const box=el(p,'section',null,'care-empty cyc-lock'),form=el(p,'form',null,'care-given'),i=el(p,'input'),l=el(p,'label',t('PIN','PIN')),ok=el(p,'button',t('Tagebuch öffnen','Open diary'),'active');i.type='password';i.inputMode='numeric';i.autocomplete='off';i.maxLength=8;i.required=true;i.dataset.cyclePin='open';for(const type of ['input','change'])i.addEventListener(type,e=>e.stopPropagation());ok.type='submit';l.append(i);form.append(l,ok);
 form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();send(p,{action:'unlock',pin:i.value})});box.append(el(p,'h2',t('Tagebuch gesperrt','Diary locked')),form);
 if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');box.append(err)}
 if(r.view.reset_at)box.append(el(p,'p',t('Die PIN entfällt: ','The PIN is removed: ')+displayDate(r.view.reset_at.slice(0,10))+' · '+r.view.reset_at.slice(11,16),'caption'));
 else box.append(button(p,t('PIN vergessen','Forgot PIN'),async()=>{if(await p.confirmDialog(t('Die PIN wird nach 24 Stunden entfernt. Die Wartezeit schützt dich, falls jemand anderes diesen Knopf drückt. Einträge bleiben erhalten.','The PIN is removed after 24 hours. The wait protects you in case someone else presses this button. Entries are kept.')))await send(p,{action:'pin_forgot'})}));
 view.append(box);
}

// ---- page ---------------------------------------------------------------------------------------------------------------------
function render(p,t,main){
 const r=record(p);load(p);
 const view=el(p,'div',null,'care-view cycle-view'),intro=el(p,'div',null,'pageintro'),head=el(p,'div',null,'head'),text=el(p,'div');text.append(el(p,'h2',t('Zyklus','Cycle')),el(p,'p',''));intro.append(text,head);view.append(intro,...offlineNote(p,r,t));main.append(view);
 if(!r.view){view.append(r.error?Object.assign(el(p,'p',r.error,'error'),{role:'alert'}):el(p,'p',t('Wird geladen …','Loading …'),'caption'));return}
 const d=r.view.diary;
 if(d){
  const more=(name,tab,icon)=>{const b=button(p,name,async()=>{if(r.formDirty){p.editorNotice?.();return}if(!await saveDay(p,t,r,true))return;r.tab=tab;r.form=null;r.error='';p.render()});b.dataset.pageMore='';b.dataset.menuIcon=icon;b.dataset.cycleTab=tab;head.append(b)};
  more(t('Teilen','Share'),'shares','share');more(t('Einstellungen','Settings'),'settings','edit');
  if(d.pin){const b=button(p,t('Jetzt sperren','Lock now'),async()=>{if(await saveDay(p,t,r,true)){await send(p,{action:'lock'});r.key='';r.draft=null;p.render()}});b.dataset.pageMore='';b.dataset.menuIcon='lock';head.append(b)}
  const seg=el(p,'div',null,'segmented');seg.setAttribute('role','group');seg.setAttribute('aria-label',t('Ansicht','View'));
  for(const [id,name] of [['calendar',t('Kalender','Calendar')],['evaluation',t('Auswertung','Evaluation')],...(r.view.shared.length?[['others',t('Mit mir geteilt','Shared with me')]]:[])]){const b=button(p,name,async()=>{if(r.formDirty){p.editorNotice?.();return}if(!await saveDay(p,t,r,true))return;r.tab=id;r.form=null;r.error='';p.render()});b.setAttribute('aria-pressed',String(r.tab===id));b.classList.toggle('active',r.tab===id);seg.append(b)}
  view.append(seg);
  if(['shares','settings'].includes(r.tab)){const back=button(p,t('Zurück zum Kalender','Back to the calendar'),async()=>{if(r.formDirty&&!await p.confirmDialog(t('Ungespeicherte Änderungen verwerfen?','Discard unsaved changes?')))return;r.form=null;r.formDirty=false;r.tab='calendar';r.error='';p.render()});back.className='cyc-back';seg.replaceWith(back)}
  if(r.tab==='others'&&!r.view.shared.length)r.tab='calendar';
  if(r.tab==='evaluation')evaluation(p,t,r,d,view);else if(r.tab==='shares')shares(p,t,r,d,view);else if(r.tab==='settings')settings(p,t,r,d,view);else if(r.tab==='others')for(const x of r.view.shared)view.append(sharedCard(p,t,r,x));else calendarView(p,t,r,d,view);
  return;
 }
 for(const x of r.view.shared)view.append(sharedCard(p,t,r,x));
 if(r.view.locked)locked(p,t,r,view);
 else if(r.view.shared.length&&!r.begin)view.append(button(p,t('Eigenes Tagebuch beginnen','Start your own diary'),()=>{r.begin=true;p.render()}));
 else begin(p,t,r,view);
}

// ---- start page --------------------------------------------------------------------------------------------------------------------
export function cycleCard(p,t,size,{metric,empty,button:btn}){
 const r=record(p),nodes=[];load(p);const x=r.view;if(!x)return [empty(r.error||t('Wird geladen …','Loading …'))];
 const go=()=>{if(p.busy||p.activeDialog)return;p.tab='cycle';p.render()};
 if(x.locked)return [empty(t('Mit PIN geschützt.','Protected by a PIN.')),btn(t('Tagebuch öffnen','Open diary'),go)];
 const lines=[...(x.diary?[{state:x.diary.state,forecast:x.diary.forecast,today:x.today}]:[]),...x.shared.filter(s=>s.state).map(s=>({...s,today:x.today}))];
 if(!lines.length)return [empty(t('Noch kein Tagebuch.','No diary yet.')),btn(t('Beginnen','Start'),go)];
 for(const s of lines.slice(0,size==='s'?1:3)){nodes.push(metric(s.state.day?t('Tag ','Day ')+s.state.day:'–',(s.name?s.name+': ':'')+phaseLine(t,s.state)));if(size!=='s'){const next=s.forecast?.length?nextLine(p,t,s):'';if(next)nodes.push(empty(next))}}
 if(size!=='s'&&x.diary&&!Object.keys(x.diary.days[x.today]||{}).some(k=>k!=='flow'))nodes.push(btn(t('Heute eintragen','Add today'),()=>{r.tab='calendar';r.day=x.today;r.month=x.today.slice(0,7);go()}));
 return nodes;
}

export function installCycleUI(Panel,lang){
 if(installed.has(Panel))return;installed.add(Panel);
 installOwnPage(Panel,lang,{id:'cycle',pref:'cycle_enabled',label:['Zyklus','Cycle'],setting:['Zykluskalender','Cycle diary'],group:['family','household','home'],render,
  editing:p=>{const r=records.get(p);return !!r&&(r.dirty||r.formDirty)},
  leave:(p,allowed)=>{const r=records.get(p);if(!r)return;if(!allowed||r.scope!==scopeOf(p)){records.delete(p);return}r.draft=null;r.dirty=false;r.form=null;r.formDirty=false;if(['shares','settings'].includes(r.tab))r.tab='calendar'}});
}

// Cycle diary: calendar, daily entry, evaluation, sharing in parts and settings.
// The data has its own endpoint and stays in memory only: never in localStorage, never in the
// household snapshot. Every date in the future is an estimate and is shown as one.
import {serverMessage} from './server-messages.js?v=0.92.0-beta.11';
import {displayDate,drawSoon} from './design-system.js?v=0.92.0-beta.11';
import {fuelChart,fuelTable} from './fuel-chart.js?v=0.92.0-beta.11';
import {loadDictionary,uiLanguage} from './i18n.js?v=0.92.0-beta.11';
import {rowMenu} from './menu-ui.js?v=0.92.0-beta.11';
import {installOwnPage,scopeOf,readDue,readDone,readLost,offlineNote} from './own-page.js?v=0.92.0-beta.11';
import {el,button} from './wall-widgets.js?v=0.92.0-beta.11';
import {Found,readFile,readText} from './cycle-import.js?v=0.92.0-beta.11';

const installed=new WeakSet(),records=new WeakMap(),TTL=120000;
const on=p=>p.data?.preferences?.cycle_enabled===true&&!p.demoActive&&!p.data?.access?.restricted;
function record(p){let r=records.get(p);const scope=scopeOf(p);if(!r||r.scope!==scope){r={scope,view:null,key:'',at:0,pending:null,error:'',tab:'calendar',month:'',day:'',draft:null,dirty:false,form:null,formDirty:false,open:new Set(),ask:'',askMonth:'',past:null,found:null};records.set(p,r)}return r}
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
const PARTS=[['period','Periode und Zyklustag','Period and cycle day'],['fertile','Fruchtbare Tage','Fertile Days'],['feeling','Wie es dir geht','How you feel'],['body','Beschwerden','Symptoms']];
const PHASES={period:['Periode','Menstrual period'],middle:['Zwischen den Perioden','Between periods'],before:['Kurz vor der Periode','Shortly before the period'],fertile:['Fruchtbare Tage (geschätzt)','Fertile days (estimate)'],late:['Später als geschätzt','Later than estimated'],none:['Keine Schätzung','No estimate']};
// What each strength of bleeding means for the diary.
const FLOW_HELP={none:['Ab „Leicht“ zählt der Tag zur Periode.','From "Light flow" on, the day belongs to the period.'],0:['Heute kein Blut. So weiß Alltagshub, dass die Periode vorbei ist.','No blood on this day. This tells Alltagshub that the period is over.'],1:['Nur Spuren. Der Tag zählt nicht als Periode.','Only traces. The day does not count as a period.'],2:['Wenig Blut. Der Tag zählt zur Periode.','A little blood. The day belongs to the period.'],3:['Normal viel Blut. Der Tag zählt zur Periode.','A normal amount of blood. The day belongs to the period.'],4:['Viel Blut. Der Tag zählt zur Periode.','A lot of blood. The day belongs to the period.']};
const PHASE_HELP={period:['Tag 1 ist der erste Tag mit Blutung.','Day 1 is the first day of bleeding.'],middle:['Deine Periode ist vorbei, die nächste dauert noch etwas.','Your period is over, the next one is still some time away.'],before:['Deine nächste Periode ist nicht mehr weit weg.','Your next period is not far away.'],fertile:['In diesen Tagen ist eine Schwangerschaft am ehesten möglich.','A pregnancy is most likely on these days.'],late:['So lange hat es in deinen letzten Zyklen nicht gedauert.','It did not take this long in your recent cycles.']};
const KINDS=[['flow','Periode und Blutung','Period and bleeding'],['feel','Befinden','Feeling'],['moods','Stimmung','Mood'],['body','Beschwerden','Symptoms'],['energy','Energie','Energy'],['sleep','Schlaf','Sleep'],['intimate','Intimes','Intimacy'],['mucus','Zervixschleim','Cervical fluid'],['temp','Aufwachtemperatur','Waking temperature'],['tests','Tests','Tests'],['note','Notizen','Notes']];
const word=(t,list,id)=>{const x=list.find(x=>x[0]===id);return x?t(x[1],x[2]):''};

// ---- talking to the server ---------------------------------------------------------------------------
function accept(p,r,x){
 r.view=x;r.at=Date.now();r.error='';if(x.key)r.key=x.key;
 if(x.locked){Object.assign(r,{key:'',found:null,past:null,ask:'',draft:null,dirty:false,form:null,formDirty:false,tab:'calendar'})}
 if(!r.month)r.month=x.today.slice(0,7);if(!r.day)r.day=x.today;
 if(x.diary&&!r.dirty)r.draft=null;
}
function load(p,force=false){
 const r=record(p);if(!on(p)||r.pending||!readDue(p,r,TTL,force))return r.pending;
 r.pending=p.request('cycle',{action:'read',...(r.key?{key:r.key}:{})}).then(x=>{if(records.get(p)!==r)return;const before=JSON.stringify(r.view),back=readDone(r);accept(p,r,x);if((back||JSON.stringify(r.view)!==before)&&!r.dirty&&!r.formDirty&&!p.activeDialog)drawSoon(p)})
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
const svg=(p,inner,cls='cyc-face')=>{const span=el(p,'span',null,cls);span.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+inner+'</svg>';return span};
function face(p,level){
 const mouth={1:'M8 16.5c1.2-2.4 6.8-2.4 8 0',2:'M8.5 15.8c1.2-1.2 5.8-1.2 7 0',3:'M8.5 15h7',4:'M8.5 14.2c1.2 1.4 5.8 1.4 7 0',5:'M8 13.6c1 3.4 7 3.4 8 0z'}[level];
 return svg(p,'<circle cx="12" cy="12" r="9"/><path d="M9 9.6v.2M15 9.6v.2"/><path d="'+mouth+'"/>');
}
// A drop that fills up, and a battery.
const drop=(p,level)=>svg(p,(level>1?'<path class="cyc-fill" stroke="none" d="'+{2:'M7.1 17.5h9.8a5.9 5.9 0 0 1-9.8 0Z',3:'M6 14h12a6 6 0 0 1-12 0Z',4:'M12 4.5c3 4 6 6.6 6 9.8a6 6 0 0 1-12 0c0-3.2 3-5.8 6-9.8Z'}[level]+'"/>':'')+(level===1?'<path class="cyc-fill" stroke="none" d="M12 13.500a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600Z"/>':'')+'<path d="M12 3.500c3.200 4.200 6.200 7 6.200 10.600a6.200 6.200 0 0 1-12.400 0C5.800 10.500 8.800 7.700 12 3.500Z"/>'+(level===0?'<path d="M4.500 4.500l15 15"/>':''));
const battery=(p,level)=>svg(p,'<rect x="3" y="7.500" width="16" height="9" rx="2.500"/><path d="M21.500 10.500v3"/><rect class="cyc-fill" stroke="none" x="5" y="9.500" width="'+(level*2.4)+'" height="5" rx="1"/>');
const ICON={moods:'<circle cx="12" cy="12" r="9"/><path d="M9 9.600v.2M15 9.600v.2M8.500 14.200c1.200 1.600 5.800 1.600 7 0"/>',body:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.800 5.800l2.600 2.600M15.600 15.600l2.600 2.600M18.200 5.800l-2.600 2.600M8.400 15.600l-2.600 2.600"/>',energy:'<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',sleep:'<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z"/>',intimate:'<path d="M12 20s-7-4.400-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.600-9 9-9 9Z"/>',mucus:'<path d="M12 3.500c3.200 4.200 6.200 7 6.200 10.600a6.200 6.200 0 0 1-12.400 0C5.800 10.500 8.800 7.700 12 3.500Z"/>',tests:'<path d="M9 3h6v18H9zM9 8h6M12 11v4"/>',temp:'<path d="M10 14.500V5a2 2 0 0 1 4 0v9.500a4 4 0 1 1-4 0ZM12 9v8"/>',note:'<path d="M5 4h10l4 4v12H5zM8 12h8M8 16h6"/>'};
// Long German words may break at their joint, never in the middle of a syllable.
const soft=n=>n.replace(/(schmerzen|temperatur|schleim)$/,'\u00ad$1');
// Five steps side by side, each with a picture.
function steps(p,name,options,value,pick,picture){const g=el(p,'div',null,'cyc-faces');g.setAttribute('role','group');g.setAttribute('aria-label',name);for(const [id,n] of options){const b=button(p,'',()=>pick(id));b.dataset.cycleChip=id;b.setAttribute('aria-pressed',String(value===id));b.append(picture(p,id),el(p,'span',n));g.append(b)}return g}
// Several answers: a tidy grid, a tick shows what is chosen.
function picks(p,name,options,has,flip){const g=el(p,'div',null,'cyc-picks');g.setAttribute('role','group');g.setAttribute('aria-label',name);for(const [id,n] of options){const b=button(p,'',()=>flip(id)),tick=el(p,'i');tick.setAttribute('aria-hidden','true');b.dataset.cycleChip=id;b.setAttribute('aria-pressed',String(!!has(id)));b.append(tick,el(p,'span',soft(n)));g.append(b)}return g}
// A row that opens. What was chosen can be read without opening it.
function fold(p,r,key,icon,name,value,...content){
 const d=el(p,'details',null,'cyc-fold'),h=el(p,'summary'),text=el(p,'span',null,'cyc-fold-text');d.dataset.cyclePart=key;d.open=r.open.has(key);text.append(el(p,'strong',name));if(value){const n=el(p,'small',value,r.draft?.entry?.[key]!==undefined?'is-set':'');if(key==='note'&&r.draft?.entry?.note)n.dataset.noI18n='';text.append(n)}
 h.append(svg(p,icon,'cyc-fold-icon'),text);d.append(h);const body=el(p,'div',null,'cyc-fold-body');body.append(...content);d.append(body);d.addEventListener('toggle',()=>{if(d.isConnected){if(d.open)r.open.add(key);else r.open.delete(key)}});return d;
}
function phaseLine(t,state){return state.phase==='late'?t(state.late===1?'1 Tag später als geschätzt':state.late+' Tage später als geschätzt',state.late===1?'1 day later than estimated':state.late+' days later than estimated'):t(...PHASES[state.phase])}
// More than nine days between the earliest and the latest day: one single date would promise too much.
const wide=x=>between(x.from,x.to)>9;
function nextLine(p,t,view){
 const x=view.forecast?.find(x=>x.start);if(!x)return '';const left=between(view.today,x.start);
 if(view.state.phase==='late'||wide(x)&&view.today>=x.from)return t('Die Periode kann jederzeit beginnen.','The period may start any day.');
 if(wide(x))return t('Nächste Periode frühestens: ','Next period at the earliest: ')+displayDate(x.from)+' · '+t('Spätestens: ','Latest: ')+displayDate(x.to);
 return t('Nächste Periode (geschätzt): ','Next period (estimate): ')+displayDate(x.start)+(left>0?' · '+t(left===1?'noch 1 Tag':'noch '+left+' Tage',left===1?'1 day left':left+' days left'):'');
}

// One month. The same grid is used for the own diary and for what others released.
function month(p,t,{at,today,periods=[],forecast=[],days={},picked='',range=null,marks=true,pick=null,move}){
 const box=el(p,'div',null,'cyc-month'),head=el(p,'div',null,'cyc-month-head'),lang=p.hass?.locale?.language||'en';
 const title=el(p,'h3',new Intl.DateTimeFormat(lang,{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(at+'-15T12:00:00Z')));title.setAttribute('aria-live','polite');
 const step=n=>{const [y,m]=at.split('-').map(Number),d=new Date(Date.UTC(y,m-1+n,15));move(d.toISOString().slice(0,7))};
 const prev=label(button(p,'‹',()=>step(-1),'cyc-step'),t('Voriger Monat','Previous Month')),next=label(button(p,'›',()=>step(1),'cyc-step'),t('Nächster Monat','Next Month'));
 next.disabled=at>=(marks?plus(today,190):today).slice(0,7);head.append(prev,title,next);box.append(head);
 const grid=el(p,'div',null,'cyc-grid'),first=at+'-01',lead=(new Date(first+'T12:00:00Z').getUTCDay()+6)%7,count=new Date(Date.UTC(+at.slice(0,4),+at.slice(5),0)).getUTCDate();
 for(let i=0;i<7;i++){const h=el(p,'span',new Intl.DateTimeFormat(lang,{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2024,0,1+i))),'cyc-weekday');h.setAttribute('aria-hidden','true');grid.append(h)}
 for(let i=0;i<lead;i++)grid.append(el(p,'span'));
 for(let i=1;i<=count;i++){
  const day=at+'-'+String(i).padStart(2,'0'),entry=days[day],cell=pick?button(p,'',()=>pick(day)):el(p,'span'),said=[displayDate(day)];cell.classList.add('cyc-day');cell.dataset.cycleDay=day;cell.append(el(p,'span',String(i)));
  const bled=entry?.flow>=2||!entry&&periods.some(x=>x[0]<=day&&day<=x[1]),expected=day>=today&&!bled&&forecast.some(x=>x.start&&x.start<=day&&day<=x.end),fertile=forecast.some(x=>x.fertile&&x.fertile[0]<=day&&day<=x.fertile[1]),egg=forecast.some(x=>x.ovulation===day);
  const soon=!bled&&!expected&&day>=today&&forecast[0]?.start&&wide(forecast[0])&&forecast[0].from<=day&&day<=forecast[0].to;
  if(bled){cell.classList.add('is-period');said.push(t('Periode','Menstrual period'))}
  else if(entry?.flow===1){cell.classList.add('is-spotting');said.push(t('Schmierblutung','Spotting'))}
  if(expected){cell.classList.add('is-expected');said.push(t('Periode (geschätzt)','Menstrual period (estimate)'))}
  if(soon){cell.classList.add('is-soon');said.push(t('Periode möglich','Menstrual period possible'))}
  if(fertile&&!bled){cell.classList.add('is-fertile');said.push(t('fruchtbar (geschätzt)','fertile (estimate)'))}
  if(egg&&!wide(forecast[0])){cell.classList.add('is-ovulation');said.push(t('Eisprung (geschätzt)','ovulation (estimate)'))}
  if(entry&&Object.keys(entry).some(k=>!['flow','keep'].includes(k))){cell.classList.add('has-entry');said.push(t('mit Eintrag','with an entry'))}
  if(day===today){cell.classList.add('is-today');cell.setAttribute('aria-current','date')}
  if(pick){cell.setAttribute('aria-label',said.join(' · '));const chosen=range?range[0]&&range[0]<=day&&day<=(range[1]||range[0]):day===picked;if(range&&chosen)cell.classList.add('is-range');cell.setAttribute('aria-pressed',String(!!chosen));cell.disabled=day>today}
  grid.append(cell);
 }
 box.append(grid);if(!marks)return box;
 const legend=el(p,'div',null,'cyc-legend'),mark=(cls,text)=>{const x=el(p,'span'),i=el(p,'i',null,'cyc-key '+cls);i.setAttribute('aria-hidden','true');x.append(i,el(p,'span',text));legend.append(x)};
 mark('is-period',t('Periode','Menstrual period'));if(forecast.some(x=>x.start))mark('is-expected',t('Geschätzt','Estimate'));if(forecast[0]?.start&&wide(forecast[0]))mark('is-soon',t('Möglich','Possible'));if(forecast.some(x=>x.fertile))mark('is-fertile',t('Fruchtbar (geschätzt)','Fertile (estimate)'));
 if(pick)mark('has-entry',t('Mit Eintrag','With entry'));box.append(legend);return box;
}
// Where today is in the cycle, as a ring. The period starts at the top.
function ring(p,t,d,today){
 const s=d.state,total=Math.max(d.usual.cycle,s.day),row=d.forecast[0],R=52,all=2*Math.PI*R,box=el(p,'div',null,'cyc-ring'),n=x=>x.toFixed(2);
 const arc=(from,to,cls,r=R)=>{const c=2*Math.PI*r,gap=2.5*r/R,a=(from-1)/total*c+gap/2,b=Math.max(1,(to-from+1)/total*c-gap);return '<circle class="'+cls+'" cx="64" cy="64" r="'+r+'" stroke-dasharray="'+n(b)+' '+n(c-b)+'" stroke-dashoffset="'+n(-a)+'"/>'};
 let bleeding=0;for(let i=1;i<=s.day;i++)if((d.days?.[plus(s.start,i-1)]?.flow||0)>=2||s.phase==='period'&&i<=d.usual.period&&!d.days?.[plus(s.start,i-1)])bleeding=i;
 let inner='<circle class="cyc-ring-track" cx="64" cy="64" r="'+R+'"/>';if(s.day>bleeding)inner+=arc(bleeding+1,s.day,'cyc-ring-past');if(bleeding)inner+=arc(1,bleeding,'cyc-ring-period');
 if(row?.fertile){const a=between(s.start,row.fertile[0])+1,b=Math.min(total,between(s.start,row.fertile[1])+1);if(b>=a)inner+=arc(Math.max(1,a),b,'cyc-ring-fertile',42)}
 const turn=(s.day-.5)/total*2*Math.PI;inner+='<circle class="cyc-ring-today" cx="'+n(64+R*Math.cos(turn))+'" cy="'+n(64+R*Math.sin(turn))+'" r="8"/>';
 box.setAttribute('role','img');box.setAttribute('aria-label',t('Zyklustag '+s.day+' von ungefähr '+d.usual.cycle,'Cycle day '+s.day+' of about '+d.usual.cycle));
 const pic=el(p,'div',null,'cyc-ring-pic');pic.innerHTML='<svg viewBox="0 0 128 128" aria-hidden="true"><g transform="rotate(-90 64 64)" fill="none">'+inner+'</g></svg>';
 const mid=el(p,'div',null,'cyc-ring-text');mid.append(el(p,'strong',t('Tag ','Day ')+s.day,'cyc-big'),el(p,'small',t('von etwa ','of about ')+d.usual.cycle));box.append(pic,mid);return box;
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
 const e=r.draft.entry,track=d.settings.track,now=r.view.today,name=r.day===now?t('Heute','Today'):r.day===plus(now,-1)?t('Gestern','Yesterday'):'';
 const head=el(p,'div',null,'cyc-day-head'),middle=el(p,'div'),title=el(p,'h2',name||displayDate(r.day));title.tabIndex=-1;middle.append(title);if(name)middle.append(el(p,'small',displayDate(r.day)));
 const back=label(button(p,'‹',()=>openDay(p,t,plus(r.day,-1),false),'cyc-step'),t('Einen Tag zurück','One Day Back')),on=label(button(p,'›',()=>openDay(p,t,plus(r.day,1),false),'cyc-step'),t('Einen Tag weiter','One Day Forward'));on.disabled=r.day>=now;head.append(back,middle,on);
 box.append(head,el(p,'p',t('Trag ein, was du magst. Nichts davon ist Pflicht.','Note what you like. Nothing here is required.'),'care-hint'));
 const redraw=(key,sel)=>{r.dirty=true;r.error='';p.render();p.shadowRoot.querySelector('[data-cycle-part="'+key+'"] '+sel)?.focus({preventScroll:true})},chip=id=>'[data-cycle-chip="'+id+'"]';
 const part=(key,title,...nodes)=>{const s=el(p,'div',null,'care-part');s.dataset.cyclePart=key;s.append(el(p,'h3',title),...nodes);box.append(s)};
 const one=(key,id)=>{if(e[key]===id)delete e[key];else e[key]=id;redraw(key,chip(id))},many=(key,id)=>{const v=e[key]||[];e[key]=v.includes(id)?v.filter(x=>x!==id):[...v,id];if(!e[key].length)delete e[key];redraw(key,chip(id))};
 const texts=list=>list.map(x=>[x[0],t(x[1],x[2])]),none=t('Noch nichts eingetragen','Nothing entered yet'),names=(list,ids)=>(ids||[]).map(id=>word(t,list,id)).join(' · ');
 part('feel',t('Wie geht es dir?','How are you?'),steps(p,t('Wie geht es dir?','How are you?'),texts(FEEL),e.feel,id=>one('feel',id),face));
 const short={0:t('Keine','None'),1:t('Schmier-blutung','Spotting'),2:t('Leicht','Light flow'),3:t('Mittel','Medium'),4:t('Stark','Heavy')},help=el(p,'p',t(...FLOW_HELP[e.flow??'none']),'cyc-said');help.setAttribute('role','status');
 part('flow',t('Blutest du?','Are you bleeding?'),steps(p,t('Blutung','Bleeding'),FLOW.map(x=>[x[0],short[x[0]].replace('-','\u00ad')]),e.flow,id=>one('flow',id),drop),help);
 // The end can also be set right on its day, no matter how long ago that was.
 const run=[...d.periods].reverse().find(x=>x[0]<=r.day&&between(x[0],r.day)<=20&&!d.periods.some(y=>y[0]>x[0]&&y[0]<=r.day));
 if(run&&between(run[1],r.day)<=5&&(run[1]!==r.day||r.day===now&&!d.state.ended)){const last=button(p,t('Das war der letzte Tag der Periode','This was the last day of the period'),async()=>{const day=r.day;if(await saveDay(p,t,r,true)&&await send(p,{action:'period_end',start:run[0],end:day},t('Eingetragen. Der letzte Tag war der ','Recorded. The last day was ')+displayDate(day)+'.')){r.draft=null;p.render()}},'cyc-quiet');last.dataset.cycleLast='';box.querySelector('[data-cycle-part=flow]').append(last)}
 const list=el(p,'div',null,'cyc-folds'),add=(key,title,value,...nodes)=>list.append(fold(p,r,key,ICON[key],title,value||none,...nodes));
 if(track.includes('moods'))add('moods',t('Stimmung','Mood'),names(MOODS,e.moods),el(p,'p',t('Mehreres ist möglich.','You can choose several.'),'care-hint'),picks(p,t('Stimmung','Mood'),texts(MOODS),id=>e.moods?.includes(id),id=>many('moods',id)));
 if(track.includes('body')){
  const chosen=BODY.filter(x=>e.body?.[x[0]]),levels=el(p,'div',null,'cyc-levels');
  // How strong is asked in plain sight for everything that was chosen.
  if(chosen.length)levels.append(el(p,'h4',t('Wie stark?','How strong?')));
  for(const [id,de,en] of chosen){const row=el(p,'div',null,'cyc-level'),seg=el(p,'div',null,'segmented');seg.setAttribute('role','group');seg.setAttribute('aria-label',t(de,en));for(const [n,a,b] of LEVEL){const x=button(p,t(a,b),()=>{e.body[id]=n;redraw('body','[data-cycle-level="'+id+n+'"]')});x.dataset.cycleLevel=id+n;x.setAttribute('aria-pressed',String(e.body[id]===n));x.classList.toggle('active',e.body[id]===n);seg.append(x)}row.append(el(p,'span',soft(t(de,en))),seg);levels.append(row)}
  add('body',t('Beschwerden','Symptoms'),chosen.map(x=>t(x[1],x[2])+' ('+word(t,LEVEL,e.body[x[0]])+')').join(' · '),el(p,'p',t('Wähle aus, was du spürst. Danach gibst du an, wie stark es ist.','Choose what you feel. Then say how strong it is.'),'care-hint'),picks(p,t('Beschwerden','Symptoms'),texts(BODY),id=>e.body?.[id],id=>{const b=e.body||(e.body={});if(b[id])delete b[id];else b[id]=1;if(!Object.keys(b).length)delete e.body;redraw('body',chip(id))}),...(chosen.length?[levels]:[]));
 }
 if(track.includes('energy'))add('energy',t('Energie','Energy'),word(t,ENERGY,e.energy),steps(p,t('Energie','Energy'),texts(ENERGY),e.energy,id=>one('energy',id),battery));
 if(track.includes('sleep'))add('sleep',t('Schlaf','Sleep'),word(t,FEEL,e.sleep),el(p,'p',t('Wie hast du in der Nacht davor geschlafen?','How did you sleep the night before?'),'care-hint'),steps(p,t('Schlaf','Sleep'),texts(FEEL),e.sleep,id=>one('sleep',id),face));
 if(track.includes('intimate'))add('intimate',t('Intimes','Intimacy'),names(INTIMATE,e.intimate),el(p,'p',t('Das wird nie mit anderen geteilt.','This is never shared with others.'),'care-hint'),picks(p,t('Intimes','Intimacy'),texts(INTIMATE),id=>e.intimate?.includes(id),id=>many('intimate',id)));
 if(track.includes('mucus'))add('mucus',t('Zervixschleim','Cervical fluid'),word(t,MUCUS,e.mucus),picks(p,t('Zervixschleim','Cervical fluid'),texts(MUCUS),id=>e.mucus===id,id=>one('mucus',id)));
 if(track.includes('tests'))add('tests',t('Tests','Tests'),names(TESTS,e.tests),picks(p,t('Tests','Tests'),texts(TESTS),id=>e.tests?.includes(id),id=>many('tests',id)));
 const foot=el(p,'div',null,'care-footer cyc-save'),save=button(p,t('Speichern','Save'),()=>saveDay(p,t,r),'active'),off=button(p,t('Verwerfen','Discard'),()=>{r.dirty=false;r.draft=null;r.error='';p.render()});
 const bar=()=>{save.disabled=off.hidden=!r.dirty;off.disabled=false;foot.classList.toggle('is-dirty',r.dirty)};
 const write=(node,set)=>{for(const type of ['input','change'])node.addEventListener(type,ev=>{ev.stopPropagation();set();r.dirty=true;bar();if(r.error){r.error='';box.querySelector('.error')?.remove()}});return node};
 if(track.includes('temp')){const l=el(p,'label',t('Aufwachtemperatur in °C','Waking temperature in °C')),i=el(p,'input'),shown=typeof e.temp==='number'?e.temp.toFixed(2).replace('.',t(',','.')):e.temp||'';i.inputMode='decimal';i.autocomplete='off';i.placeholder=t('36,55','36.55');i.dataset.cycle='temp';i.value=shown;write(i,()=>{e.temp=i.value;if(!i.value)delete e.temp});l.append(i);const g=el(p,'div',null,'care-fields');g.append(l);add('temp',t('Aufwachtemperatur','Waking temperature'),shown?shown+' °C':'',el(p,'p',t('Miss gleich nach dem Aufwachen, noch im Bett.','Measure right after waking up, while still in bed.'),'care-hint'),g)}
 const l=el(p,'label',null,'cyc-note'),note=el(p,'textarea');note.rows=3;note.maxLength=500;note.dataset.cycle='note';note.setAttribute('aria-label',t('Notiz','Note'));note.value=e.note||'';write(note,()=>{e.note=note.value;if(!note.value)delete e.note});l.append(note);const g=el(p,'div',null,'care-fields');g.append(l);
 add('note',t('Notiz','Note'),e.note||'',el(p,'p',t('Nur für dich. Notizen werden nie geteilt.','Only for you. Notes are never shared.'),'care-hint'),g);box.append(list);
 if(d.shares.some(x=>x.parts.some(y=>['feeling','body'].includes(y)))){const line=el(p,'label',null,'checkline setting-switch'),i=el(p,'input');i.type='checkbox';i.setAttribute('role','switch');i.checked=e.keep===true;write(i,()=>{if(i.checked)e.keep=true;else delete e.keep});line.append(i,el(p,'span',t('Diesen Tag für mich behalten','Keep this day to myself')));box.append(line)}
 if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');box.append(err)}
 foot.append(save,off);bar();box.append(foot);
 if(d.days[r.day]&&!r.dirty){const x=button(p,t('Eintrag dieses Tages löschen','Delete the Entry of This Day'),async()=>{if(await p.confirmDialog(t('Alles löschen, was du an diesem Tag eingetragen hast?','Delete everything you entered for this day?')+'\n'+displayDate(r.day))&&await send(p,{action:'day',date:r.day,entry:{}},t('Gelöscht.','Deleted.'))){r.draft=null;p.render()}},'cyc-quiet');box.append(x)}
 return box;
}

// ---- views ---------------------------------------------------------------------------------------------------
function note(p,t){return el(p,'p',t('Alle Angaben zur Zukunft sind Schätzungen aus deinen Einträgen. Sie eignen sich nicht zur Verhütung und ersetzen keinen ärztlichen Rat.','Everything about the future is an estimate from your entries. It is not suitable as contraception and does not replace medical advice.'),'care-note')}
// The last day of a period: of the current one on the start tab, of an earlier one in the list of cycles.
function endAsk(p,t,r,d,start,{running=false}={}){
 const now=r.view.today,own=d.periods.find(x=>x[0]===start)||[start,start],from=[plus(start,20),now].sort()[0],box=el(p,'div',null,'cyc-ask'),row=el(p,'div',null,'cyc-answers');box.dataset.cycleEnd=start;
 const over=async day=>{if(day<start){r.endError=t('Das liegt vor dem Beginn der Periode.','That is before the start of the period.');p.render();return}
  if(!await saveDay(p,t,r,true))return;if(await send(p,{action:'period_end',start,end:day},t('Eingetragen. Der letzte Tag war der ','Recorded. The last day was ')+displayDate(day)+'.')){r.ask='';r.end='';r.endError='';r.draft=null;p.render()}};
 const other=button(p,t('Anderer Tag','Another Day'),()=>{r.endOpen=!r.endOpen;r.askMonth=own[1].slice(0,7);p.render()});other.setAttribute('aria-expanded',String(!!r.endOpen));
 if(running)row.append(button(p,t('Heute','Today'),()=>over(now),'active'),...(start<now?[button(p,t('Gestern','Yesterday'),()=>over(plus(now,-1))),other]:[]));
 box.append(el(p,'h3',t('Wann war der letzte Tag mit Blutung?','When was the last day of bleeding?')),el(p,'p',t('Beginn: ','Start: ')+displayDate(start),'care-hint'));if(running)box.append(row);
 if(r.endError){const err=el(p,'p',r.endError,'error');err.setAttribute('role','alert');box.append(err)}
 if(!running||r.endOpen)box.append(el(p,'p',t('Tippe auf den letzten Tag mit Blutung.','Tap the last day of bleeding.'),'cyc-said'),month(p,t,{at:r.askMonth||own[1].slice(0,7),today:from,periods:d.periods,days:d.days,marks:false,pick:over,move:m=>{r.askMonth=m;p.render()}}));
 box.append(button(p,running?t('Sie ist noch nicht vorbei','It is not over yet'):t('Abbrechen','Cancel'),()=>{r.ask='';r.end='';r.endError='';p.render()},'cyc-quiet'));return box;
}
// The question that fits today. It only stands open when an answer is due; otherwise one small button is enough.
function periodAsk(p,t,r,d){
 const s=d.state,now=r.view.today,entry=d.days[now],box=el(p,'div',null,'cyc-ask'),row=el(p,'div',null,'cyc-answers');if(d.settings.mode==='pregnant')return null;
 const end=(text,cls='')=>{const b=button(p,text,()=>{r.ask='end';r.endOpen=false;r.endError='';p.render()},cls);b.dataset.cycleAsk='end';return b};
 if(r.ask==='end'&&s.start)return endAsk(p,t,r,d,s.start,{running:true});
 const note=(flow,text)=>async()=>{if(!await saveDay(p,t,r,true))return;await send(p,{action:'day',date:now,entry:{...copy(d.days[now]),flow}},text)};
 if(s.phase==='period'){
  if(entry?.flow>=2){box.append(el(p,'p',s.ended?t('Heute ist als letzter Tag eingetragen.','Today is recorded as the last day.'):t('Für heute ist die Blutung eingetragen.','Bleeding is recorded for today.'),'care-hint'),end(s.ended?t('Letzten Tag ändern','Change the Last Day'):t('Ende der Periode eintragen','Record the End of the Period')));return box}
  row.append(button(p,t('Ja, ich blute noch','Yes, still bleeding'),note(3,t('Eingetragen. Die Stärke kannst du unten ändern.','Recorded. You can change the strength below.')),'active'),button(p,t('Nein, sie ist vorbei','No, it is over'),()=>{r.ask='end';r.endOpen=false;r.endError='';p.render()}));
  box.append(el(p,'h3',t('Blutest du heute noch?','Are you still bleeding today?')),row);return box;
 }
 const next=d.forecast[0],due=!s.day||s.phase==='late'||next&&(now>=next.from||between(now,next.start)<=3);
 if(!due&&!r.ask){const b=button(p,t('Beginn der Periode eintragen','Record the Start of a Period'),()=>{r.ask='ask';p.render()});b.dataset.cycleAsk='open';box.append(b);if(s.last&&between(s.last,now)<=14){const line=el(p,'div',null,'cyc-last'),text=el(p,'div'),change=end(t('Ändern','Change'),'cyc-change');change.setAttribute('aria-label',t('Ende der letzten Periode ändern','Change the end of the last period'));text.append(el(p,'span',t('Letzte Periode','Last period')),el(p,'strong',displayDate(s.start)+' '+t('bis','to')+' '+displayDate(s.last)));line.append(text,change);box.append(line)}return box}
 const begun=async day=>{
  if(!await saveDay(p,t,r,true))return;const end=[plus(day,d.usual.period-1),now].sort()[0];
  if(await send(p,{action:'period',start:day,end},end===day?t('Eingetragen. Die Stärke kannst du unten ändern.','Recorded. You can change the strength below.'):t('Eingetragen, auch die Tage danach. Stimmt einer nicht, tippe ihn im Kalender an.','Recorded, with the days after it. If one is wrong, tap it in the calendar.'))){r.ask=day<now?'end':'';r.endOpen=false;r.endError='';r.month=day.slice(0,7);r.draft=null;p.render()}
 };
 const other=button(p,t('Anderer Tag','Another Day'),()=>{r.ask=r.ask==='day'?'ask':'day';r.askMonth=now.slice(0,7);p.render()});other.setAttribute('aria-expanded',String(r.ask==='day'));
 row.append(button(p,t('Heute','Today'),()=>begun(now),'active'),button(p,t('Gestern','Yesterday'),()=>begun(plus(now,-1))),other);
 box.append(el(p,'h3',s.day?t('Wann hat deine Periode begonnen?','When did your period start?'):t('Wann hat deine letzte Periode begonnen?','When did your last period start?')),el(p,'p',s.day?t('Hat sie noch nicht begonnen, musst du nichts tun.','If it has not started yet, there is nothing to do.'):t('Gemeint ist der erste Tag mit Blutung. Danach siehst du, wo du im Zyklus stehst.','This means the first day of bleeding. You then see where you are in your cycle.'),'care-hint'),row);
 if(r.ask==='day')box.append(el(p,'p',t('Tippe auf den ersten Tag mit Blutung.','Tap the first day of bleeding.'),'cyc-said'),month(p,t,{at:r.askMonth,today:now,periods:d.periods,days:d.days,marks:false,pick:begun,move:m=>{r.askMonth=m;p.render()}}));
 if(r.ask&&!due)box.append(button(p,t('Abbrechen','Cancel'),()=>{r.ask='';p.render()},'cyc-quiet'));
 return box;
}
function today(p,t,r,d){
 const box=el(p,'section',null,'care-section cyc-today'),s=d.state,ask=periodAsk(p,t,r,d);
 if(s.day){
  const top=el(p,'div',null,'cyc-status'),text=el(p,'div',null,'cyc-status-text'),f=d.forecast[0];text.append(el(p,'strong',phaseLine(t,s),'cyc-phase'));if(PHASE_HELP[s.phase])text.append(el(p,'p',t(...PHASE_HELP[s.phase]),'care-hint'));top.append(ring(p,t,d,r.view.today),text);box.append(top);
  const next=nextLine(p,t,{...d,today:r.view.today});if(next){const n=el(p,'div',null,'cyc-next');n.append(el(p,'p',next));if(s.phase!=='late'&&!wide(f))n.append(el(p,'small',t('Frühestens: ','Earliest: ')+displayDate(f.from)+' · '+t('Spätestens: ','Latest: ')+displayDate(f.to)));if(wide(f)&&s.phase!=='late'&&r.view.today>=f.from)n.append(el(p,'small',t('Spätestens: ','Latest: ')+displayDate(f.to)));if(d.usual.varies)n.append(el(p,'small',t('Deine Zyklen sind verschieden lang, darum ist die Spanne größer.','Your cycles vary in length, so the range is wider.')));else if(d.usual.known<3)n.append(el(p,'small',t('Nach drei Zyklen wird es genauer','It gets more precise after three cycles')));box.append(n)}
 }else if(['pregnant','pause'].includes(d.settings.mode))box.append(el(p,'strong',word(t,MODES,d.settings.mode),'cyc-phase'),el(p,'p',t('Du kannst weiter eintragen, wie es dir geht. Schätzungen und Erinnerungen zur Periode ruhen.','You can keep noting how you feel. Estimates and period reminders are paused.')));
 if(ask)box.append(ask);return box;
}
// How the estimate comes about, with the owner's own numbers.
function explain(p,t,r,d){
 const u=d.usual,days=t('Tage','days'),lines=[];
 if(u.known){lines.push([t('Deine letzten Zyklen','Your Recent Cycles'),u.recent.join(' · ')+' '+days],[t('Gerechnet wird mit','Used for the Estimate'),u.cycle+' '+days]);if(u.known>=3)lines.push([t('Kürzester und längster','Shortest and longest'),(u.cycle-u.low)+t(' bis ',' to ')+(u.cycle+u.high)+' '+days])}
 else lines.push([t('Deine Angabe','What You Entered'),u.cycle+' '+days]);
 const dl=el(p,'dl',null,'cyc-facts');for(const [a,b] of lines){const x=el(p,'div');x.append(el(p,'dt',a),el(p,'dd',b));dl.append(x)}
 return fold(p,r,'explain','<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v6M12 7.800v.2"/>',t('So entsteht die Schätzung','How the Estimate Works'),u.known<3?t('Noch wenige eigene Zyklen','Only a few cycles of your own yet'):t('Aus deinen letzten Zyklen','From your recent cycles'),dl,
  el(p,'p',u.known>=3?t('Alltagshub nimmt die mittlere Länge deiner letzten sechs Zyklen. Ein einzelner Ausreißer verschiebt sie kaum. Dein kürzester und dein längster Zyklus ergeben den frühesten und den spätesten Tag.','Alltagshub uses the middle length of your last six cycles. A single unusual one hardly moves it. Your shortest and your longest cycle give the earliest and the latest day.'):t('Bis drei eigene Zyklen eingetragen sind, rechnet Alltagshub mit deiner Angabe und einer größeren Spanne.','Until three cycles of your own are entered, Alltagshub uses what you told it and a wider range.')),
  el(p,'p',t('Ist ein Zyklus ungefähr doppelt so lang wie sonst, wurde vermutlich eine Periode vergessen. Er zählt dann nicht mit. Unter „Auswertung“ kannst du das ändern.','If a cycle is about twice as long as usual, a period was probably not entered. It is then not counted. You can change this under "Evaluation".')));
}
function calendarView(p,t,r,d,view){
 const columns=el(p,'div',null,'cyc-columns'),left=el(p,'div',null,'cyc-column'),cal=el(p,'section',null,'care-section'),how=el(p,'section',null,'care-section');
 cal.append(el(p,'p',t('Tippe auf einen Tag, um ihn anzusehen oder etwas nachzutragen.','Tap a day to look at it or to add something.'),'care-hint'));how.append(explain(p,t,r,d));
 cal.append(month(p,t,{at:r.month,today:r.view.today,periods:d.periods,forecast:d.forecast,days:d.days,picked:r.day,pick:day=>openDay(p,t,day),move:m=>{r.month=m;p.render()}}));
 left.append(today(p,t,r,d),cal);const right=el(p,'div',null,'cyc-column');right.append(dayForm(p,t,r,d),...(['pregnant','pause'].includes(d.settings.mode)?[]:[how]));columns.append(left,right);view.append(columns,note(p,t));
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
  if(s.check.length){const box=el(p,'section',null,'care-section');box.append(el(p,'h2',t('Gut zu wissen','Good to Know')));for(const k of s.check)box.append(el(p,'p',t(...TIPS[k])));box.append(el(p,'p',t('Das kommt oft vor und kann harmlos sein. Wenn du unsicher bist oder Beschwerden hast, sprich es in der Arztpraxis an.','This is common and can be harmless. If you are unsure or have symptoms, mention it to your doctor.')));view.append(box)}
  if(s.curve.length>2){
   const last=s.curve.at(-1).day,by=new Map(s.curve.map(x=>[x.day,x])),rows=Array.from({length:last},(_,i)=>({at:String(i+1),value:by.get(i+1)?.feel||0})),dayName=t('Zyklustag','Cycle day'),name=t('Wie es dir ging','How You Felt'),short=[t('schlecht','bad'),t('gut','good')];
   const format={value:v=>v?num(v)+t(' von 5',' of 5'):t('Kein Eintrag','No entry'),tick:v=>v===1?short[0]:v===5?short[1]:v===0?'':String(v),date:(x,small)=>small?x:dayName+' '+x},best=[...s.curve].sort((a,b)=>b.feel-a.feel)[0],worst=[...s.curve].sort((a,b)=>a.feel-b.feel)[0];
   const box=el(p,'section',null,'care-section cyc-curve');box.append(el(p,'h2',t('An welchen Tagen es dir wie geht','How You Feel on Which Days')),el(p,'small',t('Schnitt je Zyklustag aus deinen letzten Zyklen. Tag 1 ist der erste Tag der Periode.','Average per cycle day from your recent cycles. Day 1 is the first day of the period.'),'care-hint'));
   box.append(fuelChart(p,t,null,'cost',{height:180,rows,label:name,format,scale:[0,1,2,3,4,5],summary:t('Bester Tag: ','Best day: ')+best.day+' · '+t('Schlechtester Tag: ','Worst day: ')+worst.day}),fuelTable(p,t,null,'cost',{rows:rows.filter(x=>x.value).reverse(),label:name,format,axis:dayName}));view.append(box);
  }
  if(s.common.length){const box=el(p,'section',null,'care-section');box.append(el(p,'h2',t('Kommt öfter vor','Comes Up Often')));for(const x of s.common){const row=el(p,'div',null,'care-row'),c=el(p,'div',null,'care-copy');c.append(el(p,'strong',word(t,x.kind==='moods'?MOODS:BODY,x.id)),el(p,'small',t(x.cycles+' von '+s.of+' Zyklen',x.cycles+' of '+s.of+' cycles')+' · '+t('meist: ','mostly: ')+t(...PHASES[x.phase])));row.append(c);box.append(row)}view.append(box)}
 }
 const box=el(p,'section',null,'care-section');box.append(el(p,'h2',t('Deine Zyklen','Your Cycles')));
 const top=Math.max(35,...s.cycles.filter(x=>!x.odd).map(x=>x.length));
 for(const x of s.cycles){
  const row=el(p,'div',null,'care-row cyc-cycle'+(x.skipped||x.odd||x.gap?' is-off':'')),c=el(p,'div',null,'care-copy'),bar=el(p,'span',null,'cyc-bar');bar.setAttribute('aria-hidden','true');bar.style.setProperty('--length',Math.min(100,x.length/top*100)+'%');bar.style.setProperty('--period',Math.min(100,x.period/x.length*100)+'%');bar.append(el(p,'i'));
  c.append(el(p,'strong',displayDate(x.start)+' · '+unit(x.length)),bar,el(p,'small',t('Blutung: ','Bleeding: ')+x.period+' '+(x.period===1?t('Tag','day'):t('Tage','days'))+(x.odd?' · '+t('zählt nicht mit, vermutlich fehlt ein Eintrag','not counted, an entry is probably missing'):x.gap&&!x.skipped?' · '+t('zählt nicht mit, vermutlich fehlt dazwischen eine Periode','not counted, a period in between is probably missing'):x.skipped?' · '+t('zählt nicht mit','not counted'):'')));
  const items=[];if(!x.odd){const b=button(p,x.gap?t('Doch mitzählen','Count It Anyway'):x.skipped?t('Wieder mitzählen','Count Again'):t('Nicht mitzählen','Do Not Count'),()=>send(p,{action:'skip',start:x.start,on:!(x.skipped||x.gap)}));b.dataset.menuIcon=x.skipped||x.gap?'restore':'skip';items.push(b)}
  const show=button(p,t('Im Kalender zeigen','Show in Calendar'),()=>openDay(p,t,x.start));show.dataset.menuIcon='move';const ends=button(p,t('Ende der Periode ändern','Change the End of the Period'),()=>{r.end=x.start;r.askMonth='';r.endError='';p.render()});ends.dataset.menuIcon='edit';items.push(ends,show);
  const del=button(p,t('Periode löschen','Delete Period'),async()=>{if(await p.confirmDialog(t('Die Blutung dieser Periode löschen? Andere Einträge bleiben.','Delete the bleeding of this period? Other entries stay.')+'\n'+displayDate(x.start)))await send(p,{action:'period_remove',start:x.start},t('Gelöscht.','Deleted.'))},'danger');del.dataset.menuIcon='delete';items.push(del);
  row.append(c,rowMenu(p,t('Weitere Aktionen: ','More actions: ')+displayDate(x.start),items));box.append(row);if(r.end===x.start)box.append(endAsk(p,t,r,d,x.start));
 }
 // First tap: first day. Second tap: last day. Tapping again starts over.
 const add=el(p,'section',null,'care-section cyc-past');add.append(el(p,'h2',t('Frühere Periode nachtragen','Add an Earlier Period')));
 if(!r.past)add.append(el(p,'p',t('Je mehr Perioden eingetragen sind, desto genauer wird die Schätzung.','The more periods are entered, the more precise the estimate gets.')),button(p,t('Tage auswählen','Choose Days'),()=>{r.past={start:'',end:'',at:(d.periods[0]?.[0]||r.view.today).slice(0,7)};p.render()}));
 else{
  const f=r.past,said=el(p,'p',!f.start?t('Tippe auf den ersten Tag mit Blutung.','Tap the first day of bleeding.'):!f.end?t('Tippe jetzt auf den letzten Tag mit Blutung.','Now tap the last day of bleeding.'):t('Passt das so? Sonst tippe noch einmal auf den ersten Tag.','Is this right? If not, tap the first day again.'),'cyc-said');said.setAttribute('role','status');
  const pick=day=>{if(!f.start||f.end||day<f.start){f.start=day;f.end=''}else f.end=day;p.render();p.shadowRoot.querySelector('.cyc-past [data-cycle-day="'+day+'"]')?.focus({preventScroll:true})},foot=el(p,'div',null,'care-footer');
  const ok=button(p,t('Nachtragen','Add'),async()=>{if(await send(p,{action:'period',start:f.start,end:f.end||f.start},t('Eingetragen.','Recorded.'))){r.past=null;p.render()}},'active');ok.disabled=!f.start||!f.end;foot.append(ok,button(p,t('Abbrechen','Cancel'),()=>{r.past=null;p.render()}));
  add.append(said,month(p,t,{at:f.at,today:r.view.today,periods:d.periods,days:d.days,marks:false,range:[f.start,f.end],pick,move:m=>{f.at=m;p.render()}}),foot);
 }
 if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');add.append(err)}
 view.append(box,add,note(p,t));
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
  part.append(picks(p,person.name,PARTS.filter(x=>x[0]!=='fertile'||d.settings.fertile).map(x=>[x[0],t(x[1],x[2])]),id=>row?.parts.includes(id),id=>{const parts=row?.parts||[];set({person:person.id,tell:row?.tell||false,parts:parts.includes(id)?parts.filter(x=>x!==id):[...parts,id]});p.shadowRoot.querySelector('[data-cycle-share="'+person.id+'"] [data-cycle-chip="'+id+'"]')?.focus({preventScroll:true})}));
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
 const toggle=(key,name,hint='',again=true)=>{const l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input');i.type='checkbox';i.setAttribute('role','switch');i.dataset.cycle=key;i.checked=v[key]===true;hold(i,()=>{v[key]=i.checked},again);l.append(i,el(p,'span',name));return hint?[l,el(p,'small',hint,'care-hint')]:[l]};
 const clock=(key,name)=>{const i=el(p,'input');i.type='time';i.value=v[key];i.dataset.cycle=key;return field(name,hold(i,()=>{v[key]=i.value||(key==='time'?'09:00':'')}))};
 part(t('Gerade','Right Now'),grid(field(t('Was passt zu dir?','What fits you?'),select('mode',MODES.map(x=>[x[0],t(x[1],x[2])]),true)),field(t('Übliche Zykluslänge in Tagen','Usual cycle length in days'),number('cycle',15,90)),field(t('Übliche Dauer der Periode in Tagen','Usual period length in days'),number('period',1,14))),...toggle('irregular',t('Mein Zyklus ist unregelmäßig','My cycle is irregular'),t('Dann zeigt Alltagshub von Anfang an eine größere Spanne.','Alltagshub then shows a wider range from the start.')),el(p,'small',t('Die Längen zählen nur, bis genug eigene Zyklen eingetragen sind.','The lengths only count until enough cycles of your own are entered.'),'care-hint'));
 if(v.mode==='track')part(t('Fruchtbare Tage','Fertile Days'),toggle('fertile',t('Fruchtbare Tage schätzen','Estimate fertile days'),t('Nur eine grobe Rechnung: Der Eisprung liegt oft etwa zwei Wochen vor der nächsten Periode, kann aber deutlich abweichen. Nicht zur Verhütung geeignet.','Only a rough calculation: ovulation is often about two weeks before the next period, but it can differ clearly. Not suitable as contraception.')));
 part(t('Was möchtest du eintragen?','What do you want to note?'),picks(p,t('Was möchtest du eintragen?','What do you want to note?'),TRACK.map(x=>[x[0],t(x[1],x[2])]),id=>v.track.includes(id),id=>{v.track=v.track.includes(id)?v.track.filter(x=>x!==id):[...v.track,id];changed(true);p.shadowRoot.querySelector('.cyc-settings [data-cycle-chip="'+id+'"]')?.focus({preventScroll:true})}),el(p,'small',t('Befinden, Blutung und Notiz sind immer dabei. Für die Pille passt der Bereich Medikamente.','Feeling, bleeding and note are always included. For the pill, use the Medicines area.'),'care-hint'));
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

 const data=el(p,'section',null,'care-section');data.append(el(p,'h2',t('Deine Daten','Your Data')),el(p,'p',t('Das Tagebuch liegt nur auf eurem Home Assistant. Es ist nicht in der Haushalts-Sicherung von Alltagshub und geht an keine KI. Wer Zugriff auf den Server oder dessen Sicherungen hat, könnte es dort trotzdem lesen.','The diary is stored only on your Home Assistant. It is not part of the Alltagshub household backup and goes to no AI. Whoever has access to the server or its backups could still read it there.')));
 const row=el(p,'div',null,'care-footer'),dl=button(p,t('Als Tabelle speichern (CSV)','Save as a Table (CSV)'),async()=>{const doc=p.ownerDocument,words=await loadDictionary(uiLanguage(p.hass)).catch(()=>null),say=(de,en)=>{const v=t(de,en);return words?.translate(v)??v},url=URL.createObjectURL(new Blob([cycleCsv(d.days,say)],{type:'text/csv;charset=utf-8'})),a=doc.createElement('a');a.href=url;a.download=t('zyklus','cycle')+'-'+r.view.today+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)});dl.dataset.cycleExport='';
 row.append(dl,openTab(p,t,r,t('Aus anderer App übernehmen','Bring In from Another App'),'import'),openTab(p,t,r,t('Daten löschen','Delete Data'),'erase'));data.append(row);view.append(data);
}

// ---- bring in and delete ------------------------------------------------------------------------------------------
const openTab=(p,t,r,name,tab)=>{const b=button(p,name,async()=>{if(r.formDirty){p.editorNotice?.();return}if(!await saveDay(p,t,r,true))return;r.tab=tab;r.form=null;r.found=null;r.error='';p.render()});b.dataset.cycleTab=tab;return b};
const FILES={format:['In dieser Datei wurden keine Zyklusdaten erkannt.','No cycle data was recognised in this file.'],locked:['Die ZIP-Datei ist mit einem Passwort geschützt. Entpacke sie zuerst und wähle dann die Datei darin.','The ZIP file is protected by a password. Unpack it first and then choose the file inside.'],unzip:['Diese ZIP-Datei lässt sich hier nicht öffnen. Entpacke sie zuerst und wähle dann die Datei darin.','This ZIP file cannot be opened here. Unpack it first and then choose the file inside.'],large:['Die Datei ist zu groß.','The file is too large.']};
// The words of our own table, in the language of the page as well as in German and English.
async function ownWords(p,t){
 const words=await loadDictionary(uiLanguage(p.hass)).catch(()=>null),all=(de,en)=>[...new Set([de,en,words?.translate(en)??en].map(x=>x.toLowerCase()))],map=(list,value=id=>id)=>new Map(list.flatMap(([id,de,en])=>all(de,en).map(x=>[x,value(id)])));
 return {head:{date:all('Datum','Date'),flow:all('Blutung','Bleeding'),feel:all('Befinden','Feeling'),energy:all('Energie','Energy'),sleep:all('Schlaf','Sleep'),temp:all('Aufwachtemperatur','Waking temperature'),note:all('Notiz','Note')},
  flow:map(FLOW),feel:map(FEEL),energy:map(ENERGY),sleep:map(FEEL),level:map(LEVEL),words:new Map([...map(MOODS,id=>['moods',id]),...map(BODY,id=>['body',id])])};
}
function bringIn(p,t,r,d,view){
 const box=el(p,'section',null,'care-section cyc-import'),dayFirst=p.hass?.locale?.date_format!=='MDY',fresh=()=>new Found(r.view.today);
 const show=found=>{const x=found.result(d.usual.period);if(!x.from){r.found=null;r.error=t(...FILES.format)}else{r.error='';r.found=x}p.render();p.shadowRoot.querySelector('.cyc-found h3')?.focus({preventScroll:true})};
 box.append(el(p,'h2',t('Aus anderer App übernehmen','Bring In from Another App')),el(p,'p',t('Die Datei wird auf diesem Gerät gelesen. Nur die gefundenen Tage gehen an euren Home Assistant.','The file is read on this device. Only the days found go to your Home Assistant.')));
 const file=el(p,'input');file.type='file';file.accept='.zip,.xml,.json,.cluedata,.csv,.tsv,.txt,application/zip,application/json,text/csv,text/xml,text/plain';file.hidden=true;file.dataset.cycleFile='';
 file.addEventListener('change',async e=>{e.stopPropagation();const x=file.files?.[0];if(!x||r.reading)return;r.reading=true;r.found=null;r.error='';p.render();const found=fresh();let bad='';try{await readFile(x,found,{dayFirst,own:await ownWords(p,t)})}catch(err){bad=t(...(FILES[err?.code]||FILES.format))}r.reading=false;if(records.get(p)!==r)return;if(bad){r.error=bad;p.render()}else show(found)});
 const go=button(p,r.reading?t('Datei wird gelesen …','Reading the file …'):t('Datei auswählen','Choose a File'),()=>file.click(),'active');go.disabled=!!r.reading;const foot=el(p,'div',null,'care-footer');foot.append(go);box.append(foot,file);
 if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');box.append(err)}
 if(r.found){
  const x=r.found,part=el(p,'div',null,'cyc-found'),h=el(p,'h3',t('Das wurde gefunden','This was found')),dl=el(p,'dl',null,'cyc-facts'),known=Object.keys(x.days).filter(k=>d.days[k]).length;h.tabIndex=-1;part.setAttribute('role','status');
  for(const [a,b] of [[t('Perioden','Periods'),String(x.periods)],[t('Tage mit Befinden oder Beschwerden','Days with feelings or symptoms'),String(x.entries)],[t('Erster Tag','First day'),displayDate(x.from)],[t('Letzter Tag','Last day'),displayDate(x.to)]]){const row=el(p,'div');row.append(el(p,'dt',a),el(p,'dd',b));dl.append(row)}
  part.append(h,dl);if(known)part.append(el(p,'p',t('Was du schon eingetragen hast, bleibt. Ergänzt wird nur, was fehlt.','What you already entered stays. Only what is missing is added.'),'care-hint'));if(x.entries)part.append(el(p,'p',t('Fehlt bei Beschwerden die Stärke, wird „mittel“ eingetragen.','If a symptom has no strength, "moderate" is entered.'),'care-hint'));
  const row=el(p,'div',null,'care-footer');row.append(button(p,t('Übernehmen','Bring In'),async()=>{if(await send(p,{action:'import',days:x.days},t('Übernommen.','Done, your entries are here.'))){r.found=null;r.draft=null;r.tab='evaluation';p.render()}},'active'),button(p,t('Abbrechen','Cancel'),()=>{r.found=null;p.render()}));part.append(row);box.append(part);
 }
 const ways=el(p,'div',null,'cyc-folds'),way=(key,name,...lines)=>ways.append(fold(p,r,'way-'+key,'<path d="M12 4v11M8 11l4 4 4-4M5 20h14"/>',name,'',...lines.map(x=>el(p,'p',x))));
 way('health','Apple Health',t('Öffne die Health-App, tippe oben auf dein Profilbild und wähle „Alle Gesundheitsdaten exportieren“. Sichere die ZIP-Datei und wähle sie hier aus. Alltagshub liest daraus nur Zyklus und Beschwerden.','Open the Health app, tap your profile picture and choose "Export All Health Data". Save the ZIP file and choose it here. Alltagshub only reads cycle and symptoms from it.'),t('Schreibt deine bisherige App in Apple Health, kommst du so auch an ihre Einträge.','If your current app writes to Apple Health, this also gets you its entries.'));
 way('clue','Clue',t('Fordere in der App eine Kopie deiner Daten an. Wähle hier die Datei, die du bekommst.','Ask for a copy of your data in the app. Choose the file you receive here.'));
 way('flo','Flo',t('Bitte in der App unter Hilfe um den Export deiner Daten, am besten als JSON. Kommt die Datei mit Passwort, entpacke sie zuerst.','Ask for the export of your data under Help in the app, preferably as JSON. If the file comes with a password, unpack it first.'));
 way('drip','drip.',t('Exportiere deine Daten als CSV und wähle die Datei hier aus.','Export your data as CSV and choose the file here.'));
 way('other',t('Andere App oder Tabelle','Another App or a Table'),t('Eine CSV-Tabelle mit einer Spalte für das Datum und einer für die Blutung genügt. Auch die eigene Tabelle von Alltagshub lässt sich wieder einlesen.','A CSV table with one column for the date and one for bleeding is enough. The table Alltagshub saves can also be read again.'));
 box.append(el(p,'h3',t('So bekommst du die Datei','How to Get the File')),ways);
 const paste=el(p,'section',null,'care-section'),area=el(p,'textarea'),l=el(p,'label',null,'cyc-note'),read=button(p,t('Prüfen','Check'),()=>{const f=fresh();readText(area.value,f,dayFirst);show(f)});area.rows=5;area.value=r.paste||'';area.dataset.cyclePaste='';area.placeholder=dayFirst?'03.09.2026\n01.10.2026, 05.10.2026':'09/03/2026\n10/01/2026, 10/05/2026';area.setAttribute('aria-label',t('Tage deiner Perioden','Days of your periods'));for(const type of ['input','change'])area.addEventListener(type,e=>{e.stopPropagation();r.paste=area.value;read.disabled=!area.value.trim()});read.disabled=!area.value.trim();l.append(area);
 const f=el(p,'div',null,'care-footer');f.append(read);paste.append(el(p,'h2',t('Oder Tage einfügen','Or Paste the Days')),el(p,'p',t('Eine Zeile je Periode: der erste Tag, dahinter gern auch der letzte.','One line per period: the first day, and the last one after it if you like.')),l,f);view.append(box,paste);
}
function eraseView(p,t,r,d,view){
 const f=r.form?.kind==='erase'?r.form:(r.form={kind:'erase',kinds:[],time:'all',before:''}),box=el(p,'section',null,'care-section cyc-erase'),rows=Object.entries(d.days),count=key=>rows.filter(([,e])=>e[key]!==undefined).length,used=KINDS.filter(x=>count(x[0])),now=r.view.today;
 box.append(el(p,'h2',t('Einzelne Daten löschen','Delete Some of the Data')));
 if(!used.length)box.append(el(p,'p',t('Es ist noch nichts eingetragen.','Nothing has been entered yet.')));
 else{
  const part=(name,...n)=>{const s=el(p,'div',null,'care-part');s.append(el(p,'h3',name),...n);box.append(s)};
  part(t('Was soll weg?','What should go?'),picks(p,t('Was soll weg?','What should go?'),used.map(x=>[x[0],t(x[1],x[2])]),id=>f.kinds.includes(id),id=>{f.kinds=f.kinds.includes(id)?f.kinds.filter(x=>x!==id):[...f.kinds,id];p.render();p.shadowRoot.querySelector('.cyc-erase [data-cycle-chip="'+id+'"]')?.focus({preventScroll:true})}));
  const seg=chips(p,t('Aus welcher Zeit?','From which time?'),[['all',t('Alles','Everything')],['y1',t('Älter als ein Jahr','Older than one year')],['y3',t('Älter als drei Jahre','Older than three years')]],id=>f.time===id,id=>{f.time=id;p.render()});part(t('Aus welcher Zeit?','From which time?'),seg);
  const before=f.time==='all'?'':plus(now,f.time==='y1'?-365:-1096),hit=rows.filter(([day,e])=>(!before||day<before)&&f.kinds.some(k=>e[k]!==undefined)).length;
  if(f.kinds.length)box.append(el(p,'p',t('Betroffene Tage: ','Days affected: ')+hit,'cyc-said'));if(f.kinds.includes('flow')&&hit)box.append(el(p,'p',t('Ohne die Blutung gibt es für diese Zeit keine Zyklen und keine Schätzung mehr.','Without the bleeding there are no cycles and no estimate for that time any more.'),'care-hint'));
  const foot=el(p,'div',null,'care-footer'),go=button(p,t('Auswahl löschen','Delete Selection'),async()=>{if(await p.confirmDialog(t('Die gewählten Einträge löschen? Das lässt sich nicht rückgängig machen.','Delete the chosen entries? This cannot be undone.')+'\n'+KINDS.filter(x=>f.kinds.includes(x[0])).map(x=>t(x[1],x[2])).join(', '))&&await send(p,{action:'erase',kinds:f.kinds,...(before?{before}:{}),confirmation:'ERASE'},t('Gelöscht.','Deleted.'))){r.form=null;r.draft=null;p.render()}},'danger');go.disabled=!f.kinds.length||!hit;foot.append(go);box.append(foot);
 }
 if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');box.append(err)}
 const more=el(p,'section',null,'care-section'),row=el(p,'div',null,'care-footer');
 more.append(el(p,'h2',t('Einen Tag oder eine Periode löschen','Delete One Day or One Period')),el(p,'p',t('Einen Tag: Tippe ihn im Kalender an. Unter dem Eintrag findest du „Eintrag dieses Tages löschen“. Eine Periode: Öffne die Auswertung und dort die drei Punkte neben dem Zyklus.','One day: tap it in the calendar. Below the entry you find "Delete the Entry of This Day". One period: open the evaluation and the three dots next to the cycle.')));
 const all=el(p,'section',null,'care-section');row.append(button(p,t('Tagebuch löschen','Delete Diary'),async()=>{if(await p.confirmDialog(t('Das ganze Tagebuch mit allen Einträgen und Freigaben löschen? Das lässt sich nicht rückgängig machen.','Delete the whole diary with all entries and shares? This cannot be undone.'))&&await send(p,{action:'delete',confirmation:'DELETE_DIARY'},t('Tagebuch gelöscht.','Diary deleted.'))){r.key='';r.tab='calendar';r.form=null;r.formDirty=false;p.render()}},'danger'));
 all.append(el(p,'h2',t('Ganzes Tagebuch löschen','Delete the Whole Diary')),el(p,'p',t('Entfernt alle Einträge, Freigaben, Einstellungen und die PIN. Der Rest von Alltagshub bleibt, wie er ist.','Removes all entries, shares, settings and the PIN. The rest of Alltagshub stays as it is.')),row);view.append(box,more,all);
}

// ---- first start and lock ------------------------------------------------------------------------------------------------
function begin(p,t,r,view){
 const now=r.view.today,f=r.start||(r.start={last:'',cycle:28,period:5,irregular:false,at:now.slice(0,7)}),box=el(p,'section',null,'care-section cyc-start');
 box.append(el(p,'h2',t('Dein Zyklustagebuch','Your Cycle Diary')),el(p,'p',t('Halte fest, wann deine Periode ist und wie es dir an welchen Tagen geht. Alltagshub schätzt daraus die nächste Periode. Nur du siehst das Tagebuch, bis du etwas davon teilst.','Note when your period is and how you feel on which days. Alltagshub uses this to estimate the next period. Only you see the diary until you share a part of it.')));
 const part=(name,hint,...n)=>{const s=el(p,'div',null,'care-part');s.append(el(p,'h3',name));if(hint)s.append(el(p,'p',hint,'care-hint'));s.append(...n);box.append(s)};
 const said=el(p,'p',f.last?t('Erster Tag: ','First day: ')+displayDate(f.last):t('Noch kein Tag gewählt. Du kannst das auch später eintragen.','No day chosen yet. You can also add this later.'),'cyc-said');said.setAttribute('role','status');
 part(t('Wann hat deine letzte Periode begonnen?','When did your last period start?'),t('Tippe auf den ersten Tag mit Blutung. Mit ‹ gehst du in frühere Monate.','Tap the first day of bleeding. Use ‹ to go to earlier months.'),month(p,t,{at:f.at,today:now,marks:false,picked:f.last,pick:day=>{f.last=f.last===day?'':day;p.render();p.shadowRoot.querySelector('.cyc-start [data-cycle-day="'+day+'"]')?.focus({preventScroll:true})},move:m=>{f.at=m;p.render()}}),said);
 const grid=el(p,'div',null,'care-fields');for(const [name,key,min,max] of [[t('Übliche Zykluslänge in Tagen','Usual cycle length in days'),'cycle',15,90],[t('Übliche Dauer der Periode in Tagen','Usual period length in days'),'period',1,14]]){const l=el(p,'label',name),i=el(p,'input');i.type='number';i.inputMode='numeric';i.min=min;i.max=max;i.dataset.cycleStart=key;i.value=f[key];for(const kind of ['input','change'])i.addEventListener(kind,e=>{e.stopPropagation();f[key]=Math.round(Number(i.value))});l.append(i);grid.append(l)}
 const line=el(p,'label',null,'checkline setting-switch'),sw=el(p,'input');sw.type='checkbox';sw.setAttribute('role','switch');sw.dataset.cycleStart='irregular';sw.checked=f.irregular;sw.addEventListener('change',e=>{e.stopPropagation();f.irregular=sw.checked});line.append(sw,el(p,'span',t('Mein Zyklus ist unregelmäßig','My cycle is irregular')));
 part(t('Wie ist es bei dir üblich?','What is usual for you?'),t('Die Zykluslänge zählt vom ersten Tag einer Periode bis zum Tag vor der nächsten. Du weißt es nicht genau? Lass die Werte stehen. Sie passen sich deinen Einträgen an.','The cycle length runs from the first day of a period to the day before the next one. Not sure? Leave the values as they are. They adapt to your entries.'),grid,line);
 const start=async()=>{if(!await send(p,{action:'start',settings:{cycle:f.cycle,period:f.period,...(f.irregular?{irregular:true}:{})},...(f.last?{last:f.last}:{})},t('Dein Tagebuch ist bereit.','Your diary is ready.')))return false;r.start=null;r.draft=null;return true};
 const foot=el(p,'div',null,'care-footer');foot.append(button(p,t('Tagebuch beginnen','Start the Diary'),async()=>{if(await start())p.render()},'active'),button(p,t('Aus anderer App übernehmen','Bring In from Another App'),async()=>{if(await start()){r.tab='import';p.render()}}));box.append(foot);
 if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');box.append(err)}view.append(box,note(p,t));
}
function locked(p,t,r,view){
 const box=el(p,'section',null,'care-empty cyc-lock'),form=el(p,'form',null,'care-given'),i=el(p,'input'),l=el(p,'label',t('PIN','PIN')),ok=el(p,'button',t('Tagebuch öffnen','Open Diary'),'active');i.type='password';i.inputMode='numeric';i.autocomplete='off';i.maxLength=8;i.required=true;i.dataset.cyclePin='open';for(const type of ['input','change'])i.addEventListener(type,e=>e.stopPropagation());ok.type='submit';l.append(i);form.append(l,ok);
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
  more(t('Teilen','Share'),'shares','share');more(t('Einstellungen','Settings'),'settings','edit');more(t('Aus anderer App übernehmen','Bring In from Another App'),'import','export');more(t('Daten löschen','Delete Data'),'erase','delete');
  if(d.pin){const b=button(p,t('Jetzt sperren','Lock Now'),async()=>{if(await saveDay(p,t,r,true)){await send(p,{action:'lock'});r.key='';r.draft=null;p.render()}});b.dataset.pageMore='';b.dataset.menuIcon='lock';head.append(b)}
  const seg=el(p,'div',null,'segmented');seg.setAttribute('role','group');seg.setAttribute('aria-label',t('Ansicht','View'));
  for(const [id,name] of [['calendar',t('Kalender','Calendar')],['evaluation',t('Auswertung','Evaluation')],...(r.view.shared.length?[['others',t('Mit mir geteilt','Shared with me')]]:[])]){const b=button(p,name,async()=>{if(r.formDirty){p.editorNotice?.();return}if(!await saveDay(p,t,r,true))return;r.tab=id;r.form=null;r.error='';p.render()});b.setAttribute('aria-pressed',String(r.tab===id));b.classList.toggle('active',r.tab===id);seg.append(b)}
  view.append(seg);
  if(['shares','settings','import','erase'].includes(r.tab)){const back=button(p,t('Zurück zum Kalender','Back to the Calendar'),async()=>{if(r.formDirty&&!await p.confirmDialog(t('Ungespeicherte Änderungen verwerfen?','Discard unsaved changes?')))return;r.form=null;r.formDirty=false;r.tab='calendar';r.error='';p.render()});back.className='cyc-back';seg.replaceWith(back)}
  if(r.tab==='others'&&!r.view.shared.length)r.tab='calendar';
  if(r.tab==='evaluation')evaluation(p,t,r,d,view);else if(r.tab==='shares')shares(p,t,r,d,view);else if(r.tab==='settings')settings(p,t,r,d,view);else if(r.tab==='import')bringIn(p,t,r,d,view);else if(r.tab==='erase')eraseView(p,t,r,d,view);else if(r.tab==='others')for(const x of r.view.shared)view.append(sharedCard(p,t,r,x));else calendarView(p,t,r,d,view);
  return;
 }
 for(const x of r.view.shared)view.append(sharedCard(p,t,r,x));
 if(r.view.locked)locked(p,t,r,view);
 else if(r.view.shared.length&&!r.begin)view.append(button(p,t('Eigenes Tagebuch beginnen','Start Your Own Diary'),()=>{r.begin=true;p.render()}));
 else begin(p,t,r,view);
}

// ---- start page --------------------------------------------------------------------------------------------------------------------
export function cycleCard(p,t,size,{metric,empty,button:btn}){
 const r=record(p),nodes=[];load(p);const x=r.view;if(!x)return [empty(r.error||t('Wird geladen …','Loading …'))];
 const go=()=>{if(p.busy||p.activeDialog)return;p.tab='cycle';p.render()};
 if(x.locked)return [empty(t('Mit PIN geschützt.','Protected by a PIN.')),btn(t('Tagebuch öffnen','Open Diary'),go)];
 const lines=[...(x.diary?[{state:x.diary.state,forecast:x.diary.forecast,today:x.today}]:[]),...x.shared.filter(s=>s.state).map(s=>({...s,today:x.today}))];
 if(!lines.length)return [empty(t('Noch kein Tagebuch.','No diary yet.')),btn(t('Beginnen','Start'),go)];
 for(const s of lines.slice(0,size==='s'?1:3)){nodes.push(metric(s.state.day?t('Tag ','Day ')+s.state.day:'–',(s.name?s.name+': ':'')+phaseLine(t,s.state)));if(size!=='s'){const next=s.forecast?.length?nextLine(p,t,s):'';if(next)nodes.push(empty(next))}}
 if(size!=='s'&&x.diary&&!Object.keys(x.diary.days[x.today]||{}).some(k=>k!=='flow'))nodes.push(btn(t('Heute eintragen','Add Today'),()=>{r.tab='calendar';r.day=x.today;r.month=x.today.slice(0,7);go()}));
 return nodes;
}

export function installCycleUI(Panel,lang){
 if(installed.has(Panel))return;installed.add(Panel);
 installOwnPage(Panel,lang,{id:'cycle',pref:'cycle_enabled',label:['Zyklus','Cycle'],setting:['Zykluskalender','Cycle Diary'],group:['family','household','home'],render,
  place:p=>{const r=records.get(p);return !r?.view?'':r.view.locked?'locked':r.view.diary?r.tab:'begin'},
  editing:p=>{const r=records.get(p);return !!r&&(r.dirty||r.formDirty)},
  leave:(p,allowed)=>{const r=records.get(p);if(!r)return;if(!allowed||r.scope!==scopeOf(p)){records.delete(p);return}r.draft=null;r.dirty=false;r.form=null;r.formDirty=false;r.found=null;r.paste='';r.ask='';r.past=null;if(['shares','settings','import','erase'].includes(r.tab))r.tab='calendar'}});
}

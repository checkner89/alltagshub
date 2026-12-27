// The timetable page: one plan per child with the week as a table or a day as a list, the usual week to fill in by
// tapping, changes for single days, subjects, lesson times and who sees the plan. The server checks every change.
import {el,button} from './wall-widgets.js?v=0.92.0-beta.10';
import {displayDate} from './design-system.js?v=0.92.0-beta.10';
import {uiLanguage} from './i18n.js?v=0.92.0-beta.10';
import {scopeOf} from './own-page.js?v=0.92.0-beta.10';
import {openSetting} from './settings-guide.js?v=0.92.0-beta.10';
import {fields,fold,foot,hint,icon,label,more,problem,row,section} from './page-kit.js?v=0.92.0-beta.10';
import {DATE_KINDS,EXAM_KINDS,datesOn,isDone,lastDay,onDay,agenda,average,blocks,clockOf,current,dayView,isoWeek,makeGrid,minutes,monday,plus,readCalendar,readTable,running,studyPlan,subjectGrade,weekOf,weekday} from './timetable-days.js?v=0.92.0-beta.10';
import {coverParts,dateLines,datesText,livePlans,stateText,titleNode,workTitle,mixed,names,planTitle,LESSON_TYPES,WORK_KINDS,bringLine,dateOf,dayBody,dayLabel,inDays,isStudy,kindName,liveNow,subjectOf,typeName,workLines,workName,own,personName,planName,planSend,restText,shortOf,span,upcoming,weekLetter,when} from './timetable-card.js?v=0.92.0-beta.10';

const records=new WeakMap(),VIEW='timetable-view';
export const COLORS=[['sage','Salbei','Sage'],['ocean','Blau','Blue'],['sky','Hellblau','Light blue'],['violet','Violett','Violet'],['rose','Rosa','Pink'],['red','Rot','Red'],['orange','Orange','Orange'],['amber','Gelb','Yellow'],['lime','Hellgrün','Light green'],['teal','Türkis','Turquoise'],['brown','Braun','Brown'],['slate','Grau','Grey']];
// One tap instead of typing. The bag to pack is only a suggestion and can be changed.
const COMMON=[['Mathe','Maths','ocean'],['Deutsch','Language','red'],['Englisch','English','amber'],['Sport','PE','orange',['Sportbeutel','PE kit']],['Kunst','Art','rose',['Malsachen','Art supplies']],['Musik','Music','violet'],['Sachkunde','General studies','lime'],['Religion','Religion','sky'],['Biologie','Biology','sage'],['Physik','Physics','slate'],['Chemie','Chemistry','teal'],['Geschichte','History','brown'],['Erdkunde','Geography','teal'],['Informatik','Computing','ocean'],['Schwimmen','Swimming','sky',['Schwimmsachen','Swimming kit']],['Förderstunde','Support lesson','slate'],['Betreuung','After-school care','sage'],['AG','Club','lime']];
const PLAN_KEYS=['type','credits_goal','grades_shared','person','name','start','end','days','rotation','anchor','pause_school','pause_public','audience','viewers','wall','calendar','self_edit','show','remind'];
const store=p=>{try{return p.ownerDocument.defaultView.localStorage}catch{return null}};
const record=p=>{let r=records.get(p);if(!r)records.set(p,r={scope:scopeOf(p),plan:'',day:'',mode:store(p)?.getItem('alltagshub:timetable-view')||'',view:'plan',screen:'',form:null,dirty:false,error:'',areas:null});return r};
const show=(p,r,screen,form=null)=>{Object.assign(r,{screen,form,dirty:false,error:''});p.error='';p.render()};
const done=r=>()=>Object.assign(r,{screen:'',form:null,dirty:false,error:''});
const wrong=(p,r,text)=>{r.error=text;p.render()};
const back=async(p,t,r,to='')=>{if(r.dirty&&!await p.confirmDialog(t('Ungespeicherte Änderungen verwerfen?','Discard unsaved changes?')))return;show(p,r,to)};
const can=(p,action)=>typeof p.accessAllowed!=='function'||p.accessAllowed(action)!==false;
const dot=(p,color)=>{const n=el(p,'span',null,'tt-dot');n.dataset.color=color;n.setAttribute('aria-hidden','true');return n};
const lessons=plan=>plan.grid.filter(x=>x.kind==='lesson'),number=(plan,id)=>lessons(plan).findIndex(x=>x.id===id)+1;
const slotName=(t,plan,x)=>x.title||number(plan,x.id)+'. '+(isStudy(plan)?t('Block','slot'):t('Stunde','lesson'));
const weeksOf=(t,plan)=>Array.from({length:plan.rotation},(_,n)=>[n,t('Woche ','Week ')+weekLetter(n)]);
const nextColor=plan=>COLORS.map(x=>x[0]).find(c=>!plan.subjects.some(x=>x.color===c))||COLORS[plan.subjects.length%COLORS.length][0];
const titleDay=(p,day)=>{try{return new Intl.DateTimeFormat(uiLanguage(p.hass),{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'))}catch{return displayDate(day)}};
const dates=(p,a,b)=>{try{return new Intl.DateTimeFormat(uiLanguage(p.hass),{day:'numeric',month:'short',timeZone:'UTC'}).formatRange(new Date(a+'T12:00:00Z'),new Date(b+'T12:00:00Z'))}catch{return displayDate(a)+' – '+displayDate(b)}};
function editor(p,t,r,title,save,{name=t('Speichern','Save'),remove=null,to=''}={}){
 const box=el(p,'section',null,'care-editor');box.append(el(p,'h2',title));
 return {box,end:view=>{box.append(...problem(p,r.error),foot(p,button(p,t('Abbrechen','Cancel'),()=>back(p,t,r,to)),button(p,name,save,'active'),remove));view.append(box)}};
}

// ---- the week as a table ---------------------------------------------------------------------------------------------
/** columns: [{day,date,view}]. cell(column,slot,block) opens or fills a lesson. head(column) is what stands above it. */
function table(p,t,plan,columns,{cell,today='',dates=null}){
 const box=el(p,'div',null,'tt-scroll'),tab=el(p,'table',null,'tt-table'),head=el(p,'thead'),top=el(p,'tr'),body=el(p,'tbody'),taken=columns.map(()=>0),rows=plan.grid.filter(x=>x.kind==='lesson'||plan.show.breaks);
 tab.style.setProperty('--tt-days',columns.length);top.append(el(p,'td',null,'tt-corner'));
 for(const c of columns){const th=el(p,'th');th.scope='col';th.append(own(el(p,'span',dayLabel(p,plus('2024-01-01',c.day),'short'),'tt-day')));if(c.date)th.append(own(el(p,'small',String(Number(c.date.slice(8))))));if(c.date===today&&today){th.classList.add('is-today');th.setAttribute('aria-current','date')}top.append(th)}
 head.append(top);
 // Every date is one bar over its days. Dates that do not touch share a row.
 const lanes=[];for(const x of dates||[]){let lane=lanes.find(y=>y.at(-1).to<x.from);if(!lane)lanes.push(lane=[]);lane.push(x)}
 lanes.forEach((lane,i)=>{const tr=el(p,'tr',null,'tt-dates');if(!i){const th=el(p,'th',t('Termine','Dates'));th.scope='row';th.rowSpan=lanes.length;tr.append(th)}let at=0;for(const x of lane){while(at++<x.from)tr.append(el(p,'td'));const td=el(p,'td');td.colSpan=x.to-x.from+1;td.append(x.node);tr.append(td);at=x.to+1}while(at++<columns.length)tr.append(el(p,'td'));body.append(tr)});
 rows.forEach((slot,index)=>{
  const tr=el(p,'tr',null,slot.kind==='break'?'tt-break':''),th=el(p,'th');th.scope='row';
  if(slot.kind==='break'){th.append(el(p,'span',slot.title||t('Pause','Break')));if(plan.show.times)th.append(own(el(p,'small',slot.start+' – '+slot.end)));th.colSpan=1}
  else{th.append(own(el(p,'span',slot.title||String(number(plan,slot.id)),'tt-number')));if(plan.show.times)th.append(own(el(p,'small',slot.start)),own(el(p,'small',slot.end,'tt-end')));label(th,slotName(t,plan,slot)+', '+slot.start+' – '+slot.end)}
  tr.append(th);
  columns.forEach((c,i)=>{
   if(taken[i]>0){taken[i]--;return}
   const td=el(p,'td');
   if(c.view&&!c.view.items.length&&!['school','none'].includes(c.view.state)){td.rowSpan=rows.length-index;taken[i]=rows.length-index-1;td.className='tt-whole'+(c.view.state==='event'?' is-event':'');const text=c.view.state==='event'?c.view.title:c.view.state==='outside'?'':restText(t,c.view,plan);const n=el(p,'span',text);if(c.view.title)own(n);td.append(n);if(span(c.view))td.append(el(p,'small',span(c.view)));tr.append(td);return}
   if(slot.kind==='break'){td.className='tt-gap';tr.append(td);return}
   const found=c.blocks.find(x=>x.slots[0]===slot.id);if(found&&found.slots.length>1){td.rowSpan=found.slots.length;taken[i]=found.slots.length-1}
   td.append(cell(c,slot,found));tr.append(td);
  });
  body.append(tr);
 });
 tab.append(head,body);box.append(tab);return box;
}
function face(p,t,plan,x,b){
 b.classList.add('tt-cell');b.dataset.color=x.color;if(x.state)b.classList.add('is-'+x.state);
 b.append(own(el(p,'strong',x.name,'tt-long')),own(el(p,'strong',shortOf(x),'tt-short')));
 const slot=plan.grid.find(y=>y.id===x.slots[0]),facts=[plan.show.rooms&&x.room,(plan.show.teachers||x.cover)&&x.teacher].filter(Boolean);if(x.type)b.append(el(p,'small',typeName(t,x.type),'tt-kind'));if(facts.length)b.append(own(el(p,'small',facts.join(' · '))));
 if(slot&&slot.start!==x.start)b.append(own(el(p,'small',x.start)));
 if(x.state)b.append(el(p,'em',stateText(t,x),'tt-flag'));return b;
}

// ---- week and day ------------------------------------------------------------------------------------------------------
const columnsOf=(p,plan,start)=>[0,1,2,3,4,5,6].map(day=>({day,date:plus(start,day)})).map(c=>({...c,view:dayView(plan,c.date,p.data.free_days)})).map(c=>({...c,blocks:blocks(plan,c.view)})).filter(c=>plan.days.includes(c.day)||c.view.items.length||c.view.state==='event'||datesOn(plan,c.date).length);
const openWork=(p,r,plan,x)=>show(p,r,'work',workDraft(p,plan,x,{from:'plan'}));
const openLesson=(p,r,plan,date,slot,x)=>show(p,r,'change',changeDraft(p,plan,date,slot,x));
function weekView(p,t,r,plan,view){
 const start=monday(r.day),columns=columnsOf(p,plan,start),edit=can(p,'timetable_change'),box=el(p,'section',null,'care-section tt-week'),bar=el(p,'div',null,'tt-bar'),copy=el(p,'div',null,'tt-title');
 const step=(n,name,sign)=>{const b=label(button(p,sign,()=>{r.day=plus(r.day,r.mode==='day'?n:n*7);p.render()},'tt-step'),name);b.dataset.ttStep=String(n);return b},parts=[t('KW ','Week ')+isoWeek(start)];if(plan.rotation>1)parts.push(t('Woche ','Week ')+weekLetter(weekOf(plan,start)));
 const short=(p.renderPass?.width||p.ownerDocument.defaultView.innerWidth||1000)<480;
 if(short&&r.mode==='day'&&r.day.slice(0,4)!==p.data.today.slice(0,4))parts.unshift(r.day.slice(0,4));
 if(r.mode==='day')copy.append(own(el(p,'h2',short?titleDay(p,r.day):dateOf(p,r.day,'long'))),el(p,'small',parts.join(' · ')));else copy.append(own(el(p,'h2',dates(p,columns[0]?.date||start,columns.at(-1)?.date||plus(start,4)))),el(p,'small',parts.join(' · ')));
 // "Today" goes away once it did its job. The focus moves on to the arrow beside it instead of getting lost.
 const away=monday(p.data.today)!==start||r.mode==='day'&&r.day!==p.data.today,now=button(p,t('Heute','Today'),()=>{r.day=p.data.today;p.render();p.shadowRoot.querySelector('[data-tt-step="1"]')?.focus({preventScroll:true})},'tt-today');now.dataset.ttToday='';
 bar.append(step(-1,r.mode==='day'?t('Vorheriger Tag','Previous Day'):t('Vorherige Woche','Previous Week'),'‹'),copy,...(away?[now]:[]),step(1,r.mode==='day'?t('Nächster Tag','Next Day'):t('Nächste Woche','Next Week'),'›'));
 const seg=el(p,'div',null,'segmented tt-modes');seg.setAttribute('role','group');seg.setAttribute('aria-label',t('Ansicht','View'));
 for(const [id,name] of [['day',t('Tag','Day')],['week',t('Woche','Week')]]){const b=button(p,name,()=>{r.mode=id;try{store(p)?.setItem('alltagshub:timetable-view',id)}catch{}p.render()});b.dataset.ttMode=id;b.setAttribute('aria-pressed',String(r.mode===id));b.classList.toggle('active',r.mode===id);seg.append(b)}
 const tools=el(p,'div',null,'tt-tools');tools.append(seg);
 box.append(bar,tools);
 if(r.mode==='day'){
  const days=el(p,'div',null,'tt-days');days.setAttribute('role','group');days.setAttribute('aria-label',t('Tag wählen','Choose a Day'));
  for(const c of columns){const b=button(p,'',()=>{r.day=c.date;p.render()});b.append(own(el(p,'span',dayLabel(p,c.date,'short'))),own(el(p,'strong',String(Number(c.date.slice(8))))));if(c.view.changed||datesOn(plan,c.date).length)b.append(el(p,'i'));b.dataset.ttDay=c.date;b.setAttribute('aria-pressed',String(c.date===r.day));label(b,dateOf(p,c.date,'long')+(c.view.changed?', '+t('geändert','changed'):'')+datesOn(plan,c.date).map(x=>', '+workTitle(t,plan,x)).join(''));days.append(b)}
  const day=dayView(plan,r.day,p.data.free_days),dated=dateLines(p,t,plan,r.day,can(p,'timetable_work')?x=>label(button(p,'',()=>openWork(p,r,plan,x),'tt-open'),t('Ändern: ','Change: ')+workTitle(t,plan,x)):null);box.append(days,...(dated?[dated]:[]),...dayBody(p,t,plan,day,{now:liveNow(p,day),action:edit?x=>label(button(p,'',()=>openLesson(p,r,plan,r.day,x.slot,x),'tt-open'),t('Ändern: ','Change: ')+x.name+', '+x.start):null}));
 }else{
  const dated=[...new Set(columns.flatMap(c=>datesOn(plan,c.date)))].map(x=>{
   const on=columns.map((c,i)=>onDay(x,c.date)?i:-1).filter(i=>i>=0),b=button(p,'',()=>can(p,'timetable_work')&&openWork(p,r,plan,x),'tt-cell tt-date');b.dataset.color=subjectOf(plan,x.subject)?.color||'slate';b.dataset.ttDate=x.id;b.append(titleNode(p,t,'strong',plan,x));
   const facts=[x.start,plan.show.rooms&&x.room].filter(Boolean).join(' · ');if(facts)b.append(own(el(p,'small',facts)));if(!can(p,'timetable_work'))b.disabled=true;
   return {from:on[0],to:on.at(-1),node:label(b,datesText(p,x)+', '+[workTitle(t,plan,x),span(x),x.room].filter(Boolean).join(', '))};
  }).sort((a,b)=>a.from-b.from||b.to-a.to);
  box.append(table(p,t,plan,columns,{today:p.data.today,dates:dated,cell:(c,slot,x)=>{
   const name=dayLabel(p,c.date)+', '+slotName(t,plan,slot)+': ';if(!x&&!edit)return el(p,'span',null,'tt-none');
   const b=button(p,'',()=>edit&&openLesson(p,r,plan,c.date,slot.id,x));b.dataset.ttCell=c.date+'|'+slot.id;if(!edit)b.disabled=true;
   if(!x){b.className='tt-cell is-free';return label(b,name+t('frei','free'))}
   return label(face(p,t,plan,x,b),name+[x.name,x.room,x.state&&stateText(t,x)+(x.cover?' '+x.cover:'')].filter(Boolean).join(', '));
  }}));
  if(columns.some(c=>c.view.bring.length)){const packs=el(p,'dl',null,'tt-packs');for(const c of columns)if(c.view.bring.length)packs.append(own(el(p,'dt',dayLabel(p,c.date,'short'))),own(el(p,'dd',c.view.bring.join(', '))));box.append(el(p,'h3',t('Mitnehmen','Take Along')),packs)}
 }
 if((plan.pause_school||plan.pause_public)&&columns.some(c=>c.view.state==='holiday'))box.append(el(p,'small',t('Ferien und Feiertage: OpenHolidays API (ODbL 1.0)','School and public holidays: OpenHolidays API (ODbL 1.0)'),'caption'));
 view.append(box);
}
function nextCard(p,t,plan){
 const view=upcoming(p,plan);if(!view)return null;const box=section(p,view.date===p.data.today||view.date===plus(p.data.today,1)?when(p,t,view.date):dateOf(p,view.date,'long'));box.classList.add('tt-next');
 if(view.state==='event')box.append(own(el(p,'p',view.title,'tt-rest')));if(span(view))box.append(el(p,'p',span(view),'tt-span'));const bring=bringLine(p,t,view);if(bring)box.append(bring);
 const flags=view.items.filter(x=>x.state);if(flags.length)box.append(mixed(p,'p',flags.flatMap((x,i)=>[(i?', ':'')+x.name+': ',[stateText(t,x)]]),'tt-rest',''));return box;
}
function workCard(p,t,r,plan){const list=workLines(p,t,plan,{days:21,limit:4,tick:can(p,'timetable_work_done')});if(!list)return null;const box=section(p,t('Steht an','Coming Up'),list);box.append(foot(p,button(p,t('Alle ansehen','See All'),()=>{r.view='work';p.render()})));return box}
const KINDS=[['cancelled','Stunde entfällt','Lesson cancelled'],['changed','Stunde geändert','Lesson changed'],['free','Ganzer Tag frei','Whole day off'],['event','Besonderer Tag','Special day']];
/** The plans one day off was entered for together. */
const groupOf=(p,x)=>x.group?(p.data.timetables||[]).filter(y=>y.changes.some(z=>z.group===x.group)):[];
function changeList(p,t,r,plan){
 const rows=plan.changes.filter(x=>(x.until||x.date)>=p.data.today).sort((a,b)=>a.date.localeCompare(b.date));if(!rows.length)return null;const box=section(p,t('Änderungen','Changes'));
 for(const x of rows){const slot=plan.grid.find(y=>y.id===x.slot),usual=dayView({...plan,changes:[]},x.date).items.find(y=>y.slot===x.slot),subject=plan.subjects.find(y=>y.id===x.subject)?.name||usual?.name||'',main=x.kind==='event'?x.title:x.kind==='free'?x.title||t('Ganzer Tag frei','Whole day off'):x.kind==='cancelled'?t('Entfällt: ','Cancelled: ')+subject:x.title||subject,cover=x.kind==='changed'&&x.teacher&&x.teacher!==usual?.teacher?coverParts(t,{cover:x.teacher,instead:usual?.teacher||''}):null,extra=[x.kind==='changed'&&x.room,x.note].filter(Boolean).join(' · '),shared=groupOf(p,x).length>1;
  const date=dateOf(p,x.date,'short')+(x.until?' – '+dateOf(p,x.until):'')+(slot?' · '+slotName(t,plan,slot):span(x)?' · '+span(x):'');
  box.append(row(p,[x.kind==='cancelled'?mixed(p,'strong',[[t('Entfällt: ','Cancelled: ')],subject],'',''):x.kind==='free'&&!x.title?el(p,'strong',main):own(el(p,'strong',main)),el(p,'small',date),cover?mixed(p,'small',cover,'',''):null,shared?own(el(p,'small',groupOf(p,x).map(y=>planName(p,t,y)).join(', '))):null,extra?own(el(p,'small',extra)):null],[can(p,'timetable_change')?more(p,t,main,[icon(button(p,t('Bearbeiten','Edit'),()=>show(p,r,'change',{...structuredClone(x),id:x.id,plans:groupOf(p,x).map(y=>y.id)})),'edit'),icon(button(p,shared?t('Nur hier löschen','Delete Only Here'):t('Löschen','Delete'),()=>planSend(p,{action:'timetable_change_delete',id:plan.id,change_id:x.id},{notice:t('Gelöscht.','Deleted.')}),'danger'),'delete'),shared?icon(button(p,t('Für alle löschen','Delete for All'),()=>planSend(p,{action:'timetable_change_delete',id:plan.id,change_id:x.id,all:true},{notice:t('Gelöscht.','Deleted.')}),'danger'),'delete'):null].filter(Boolean)):null]))}
 return box;
}

// ---- one day is different -------------------------------------------------------------------------------------------------
function changeDraft(p,plan,date,slot='',x=null){
 const old=plan.changes.find(y=>y.date===date&&y.slot===slot&&slot);if(old)return {...structuredClone(old),id:old.id,plans:[]};
 return {id:'',plans:[plan.id],date,until:'',kind:slot?(x?'cancelled':'changed'):'free',slot,subject:'',title:'',room:'',teacher:'',note:'',bring:'',start:'',end:''};
}
function changeForm(p,t,r,plan,view){
 const d=r.form,m=fields(p,r,d,VIEW),whole=['free','event'].includes(d.kind),usual=dayView({...plan,changes:[]},d.date||p.data.today,p.data.free_days),known=new Map(usual.items.map(x=>[x.slot,x])),family=whole&&!isStudy(plan)&&can(p,'timetable_edit')?livePlans(p).filter(x=>!isStudy(x)):[],several=family.length>1&&family.includes(plan);
 const slots=plan.grid.filter(x=>x.kind==='lesson'&&(d.kind==='changed'||known.has(x.id)||x.id===d.slot)),at=known.get(d.slot);
 const e=editor(p,t,r,d.id?t('Änderung bearbeiten','Edit Change'):t('Was ist anders?','What is different?'),()=>{
  if(!d.date){wrong(p,r,t('Bitte ein Datum eintragen.','Please enter a date.'));return}if(!whole&&!d.slot){wrong(p,r,t('Bitte eine Stunde wählen.','Please choose a lesson.'));return}
  if(d.kind==='event'&&!d.title.trim()){wrong(p,r,t('Bitte einen Namen eintragen.','Please enter a name.'));return}
  if(d.kind==='changed'&&!['subject','title','room','teacher','note','bring'].some(k=>d[k].trim())){wrong(p,r,t('Bitte eintragen, was sich ändert.','Please enter what is different.'));return}
  const change=Object.fromEntries(['date','until','kind','slot','subject','title','room','teacher','note','bring','start','end'].map(k=>[k,d[k]]));if(whole)Object.assign(change,{slot:'',subject:'',room:'',teacher:''});else Object.assign(change,{until:'',start:'',end:''});if(d.kind==='cancelled')Object.assign(change,{subject:'',title:'',room:'',teacher:'',bring:''});
  planSend(p,{action:'timetable_change',id:plan.id,...(d.id?{change_id:d.id}:{}),...(several?{plans:[...new Set([plan.id,...d.plans])].filter(id=>(p.data.timetables||[]).some(y=>y.id===id))}:{}),change},{notice:t('Gespeichert.','Saved.'),after:()=>{r.day=d.date;done(r)()}});
 },{remove:d.id?button(p,t('Wieder wie immer','Back to Usual'),()=>planSend(p,{action:'timetable_change_delete',id:plan.id,change_id:d.id,...(several&&d.plans.length>1?{all:true}:{})},{notice:t('Gespeichert.','Saved.'),after:done(r)}),'danger'):null});
 e.box.append(m.chips(t('Was ist anders?','What is different?'),[...KINDS.map(x=>[x[0],t(x[1],x[2])]),...(!d.id&&can(p,'timetable_work')?[['school',isStudy(plan)?t('Termin','Date'):t('Schultermin','School date')]]:[])],v=>d.kind===v,v=>{if(v==='school'){show(p,r,'work',workDraft(p,plan,null,{kind:isStudy(plan)?'other':'parents',date:d.date,from:'plan',school:true}));return}d.kind=v;if(v==='cancelled'&&d.slot&&!known.has(d.slot))d.slot=''}));
 const day=m.input('date','date',{required:true},d,'',true),first=[m.field(whole?t('Datum','Date'):t('Tag','Day'),day,d.date?dayLabel(p,d.date):'')];
 if(whole)first.push(m.field(t('Bis (optional)','Until (optional)'),m.input('until','date',{min:d.date})));
 else first.push(m.field(t('Stunde','Lesson'),m.select('slot',[['',t('Bitte wählen','Please choose')],...slots.map(x=>[x.id,slotName(t,plan,x)+(known.get(x.id)?' · '+known.get(x.id).name:'')])],true)));
 e.box.append(m.grid(first));
 if(!whole&&!slots.length)e.box.append(hint(p,t('An diesem Tag ist kein Unterricht eingetragen.','No lessons are entered for this day.')));
 if(several)e.box.append(m.part(t('Für wen gilt das?','Who is it for?'),own(m.chips(t('Für wen gilt das?','Who is it for?'),family.map(x=>[x.id,planName(p,t,x)]),v=>v===plan.id||d.plans.includes(v),v=>{if(v!==plan.id)d.plans=d.plans.includes(v)?d.plans.filter(y=>y!==v):[...d.plans,v]}))));
 if(d.kind==='event')e.box.append(hint(p,isStudy(plan)?t('An diesem Tag ist kein normaler Unterricht. Bleiben die Stunden, nimm „Termin“.','There are no usual lessons on this day. If the lessons stay, use "Date".'):t('An diesem Tag ist kein normaler Unterricht. Bleiben die Stunden, nimm „Schultermin“.','There are no usual lessons on this day. If the lessons stay, use "School date".')),m.grid(m.field(t('Was ist los?','What is on?'),m.input('title','text',{maxLength:80,placeholder:t('z. B. Wandertag','e.g. class trip')})),m.field(t('Beginn (optional)','Start (optional)'),m.input('start','time')),m.field(t('Ende (optional)','End (optional)'),m.input('end','time'))),m.grid(m.field(t('Mitnehmen (optional)','Take along (optional)'),m.input('bring','text',{maxLength:200})),m.field(t('Notiz (optional)','Note (optional)'),m.input('note','text',{maxLength:200}))));
 else if(d.kind==='free')e.box.append(m.grid(m.field(t('Grund (optional)','Reason (optional)'),m.input('title','text',{maxLength:80,placeholder:t('z. B. Schließtag oder Fortbildung','e.g. closing day or staff training')})),m.field(t('Notiz (optional)','Note (optional)'),m.input('note','text',{maxLength:200}))));
 else if(d.kind==='cancelled')e.box.append(m.grid(m.field(t('Notiz (optional)','Note (optional)'),m.input('note','text',{maxLength:200,placeholder:t('z. B. Schulschluss schon um 11:30','e.g. school ends at 11:30')}))));
 else e.box.append(hint(p,t('Trage nur ein, was anders ist. Der Rest bleibt wie immer.','Only enter what is different. The rest stays as usual.')),m.grid(m.field(t('Fach','Subject'),names(m.select('subject',[['',at?t('Wie immer: ','As usual: ')+at.name:t('Bitte wählen','Please choose')],...plan.subjects.map(x=>[x.id,x.name])]))),m.field(t('Oder ein anderer Name','Or another name'),m.input('title','text',{maxLength:80})),m.field(t('Raum','Room'),m.input('room','text',{maxLength:40,placeholder:at?.room||''})),m.field(t('Lehrkraft','Teacher'),m.input('teacher','text',{maxLength:80,placeholder:at?.teacher||''})),m.field(t('Mitnehmen','Take Along'),m.input('bring','text',{maxLength:200,placeholder:at?.bring||''})),m.field(t('Notiz','Note'),m.input('note','text',{maxLength:200}))));
 if(!whole&&d.slot&&!d.id&&can(p,'timetable_cells')){const wd=weekday(d.date);e.box.append(foot(p,button(p,at?t('Nicht nur an diesem Tag, sondern immer ändern','Change It Always, Not Only on This Day'):t('Hier jede Woche eine Stunde eintragen','Enter a Lesson Here Every Week'),()=>show(p,r,'cell',cellDraft(plan,wd,d.slot,weekOf(plan,d.date))))))}
 e.end(view);
}

// ---- the usual week -----------------------------------------------------------------------------------------------------------
const cellAt=(cells,week,day,slot)=>cells.find(x=>x.day===day&&x.slot===slot&&(x.week===-1||x.week===week));
function cellDraft(plan,day,slot,week){const x=cellAt(plan.cells,week,day,slot);return {day,slot,at:week,week:x&&x.week>=0?x.week:-1,subject:x?.subject||'',room:x?.room||'',teacher:x?.teacher||'',note:x?.note||'',start:x?.start||'',end:x?.end||'',type:x?.type||'',had:!!x}}
function cellFields(p,t,plan,m,d){
 const slot=plan.grid.find(x=>x.id===d.slot),subject=plan.subjects.find(x=>x.id===d.subject);
 return [m.grid(m.field(t('Fach','Subject'),names(m.select('subject',[['',t('Bitte wählen','Please choose')],...plan.subjects.map(x=>[x.id,x.name])],true))),plan.rotation>1?m.field(t('Wie oft?','How often?'),m.select('week',[[-1,t('Jede Woche','Every week')],...weeksOf(t,plan).map(x=>[x[0],t('Nur in Woche ','Only in week ')+weekLetter(x[0])])])):null,isStudy(plan)||d.type?m.field(t('Art','Kind'),m.select('type',[['',t('Ohne Angabe','Not specified')],...LESSON_TYPES.map(x=>[x[0],t(x[1],x[2])])])):null),
  m.grid(m.field(t('Raum (wenn anders)','Room (if different)'),m.input('room','text',{maxLength:40,placeholder:subject?.room||''})),m.field(t('Lehrkraft (wenn anders)','Teacher (if different)'),m.input('teacher','text',{maxLength:80,placeholder:subject?.teacher||''})),m.field(t('Beginnt um (wenn anders)','Starts at (if different)'),m.input('start','time',{title:slot?.start||''})),m.field(t('Endet um (wenn anders)','Ends at (if different)'),m.input('end','time',{title:slot?.end||''})),m.field(t('Notiz (optional)','Note (optional)'),m.input('note','text',{maxLength:200})))];
}
const cellTitle=(p,t,plan,d)=>dayLabel(p,plus('2024-01-01',d.day))+', '+slotName(t,plan,plan.grid.find(x=>x.id===d.slot));
function cellForm(p,t,r,plan,view){
 const d=r.form,m=fields(p,r,d,VIEW),send=cells=>planSend(p,{action:'timetable_cells',id:plan.id,cells},{notice:t('Gespeichert.','Saved.'),after:done(r)});
 const e=editor(p,t,r,cellTitle(p,t,plan,d),()=>{if(!d.subject){wrong(p,r,t('Bitte ein Fach wählen.','Please choose a subject.'));return}send([{week:d.week,day:d.day,slot:d.slot,subject:d.subject,room:d.room.trim(),teacher:d.teacher.trim(),note:d.note.trim(),start:d.start,end:d.end,type:d.type}])},{remove:d.had?button(p,t('Stunde leeren','Clear Lesson'),()=>send([{week:d.week,day:d.day,slot:d.slot,clear:true}]),'danger'):null});
 e.box.append(...cellFields(p,t,plan,m,d));if(!plan.subjects.length)e.box.append(foot(p,button(p,t('+ Fach','+ Subject'),()=>show(p,r,'subject',subjectDraft(plan,null,'')))));e.end(view);
}
const paintEdit=(p,r,plan)=>show(p,r,'paint',{cells:structuredClone(plan.cells),week:0,all:true,pick:plan.subjects[0]?.id||'',at:null});
/** Choose a subject, then tap the lessons. Nothing is sent before "Save". */
function put(plan,cells,weeks,day,slot,value){
 const rest=cells.filter(x=>!(x.day===day&&x.slot===slot)),now=Array.from({length:plan.rotation},(_,n)=>cellAt(cells,n,day,slot)||null);for(const n of weeks)now[n]=value;
 const bare=x=>x&&JSON.stringify({...x,week:0}),same=now.every(x=>bare(x)===bare(now[0]));
 return [...rest,...(same?now[0]?[{...now[0],week:-1}]:[]:now.flatMap((x,n)=>x?[{...x,week:n}]:[]))];
}
function paintView(p,t,r,plan,view){
 const d=r.form,m=fields(p,r,d,VIEW),every=Array.from({length:plan.rotation},(_,n)=>n),weeks=d.all?every:[d.week],shown=d.week;
 const clean=cells=>cells.map(({week,day,slot,subject,room,teacher,note,start,end,type})=>({week,day,slot,subject,room,teacher,note,start,end,type:type||''}));
 const e=editor(p,t,r,t('Stunden eintragen','Fill In the Lessons'),()=>{
  // Send what differs, so that somebody else working on another day is not overwritten.
  const out=[];for(const day of [0,1,2,3,4,5,6])for(const slot of lessons(plan))for(const n of every){const a=cellAt(plan.cells,n,day,slot.id),b=cellAt(d.cells,n,day,slot.id),bare=x=>x?JSON.stringify([x.subject,x.room,x.teacher,x.note,x.start,x.end,x.type]):'';if(bare(a)!==bare(b))out.push(b?{...clean([b])[0],week:n}:{week:n,day,slot:slot.id,clear:true})}
  if(!out.length){done(r)();p.render();return}planSend(p,{action:'timetable_cells',id:plan.id,cells:out},{notice:t('Gespeichert.','Saved.'),after:done(r)});
 });
 e.box.classList.add('tt-paint');e.box.append(hint(p,t('Wähle ein Fach und tippe dann auf die Stunden. Noch einmal tippen leert die Stunde.','Choose a subject, then tap the lessons. Tapping again clears the lesson.')));
 const palette=m.chips(t('Fach wählen','Choose a subject'),plan.subjects.map(x=>[x.id,x.name]),v=>d.pick===v,v=>{d.pick=v},v=>dot(p,plan.subjects.find(x=>x.id===v)?.color));own(palette);palette.classList.add('tt-palette');
 const tool=(id,name)=>{const b=button(p,name,()=>{d.pick=id;p.render()});b.dataset.kitChip=id;delete b.dataset.noI18n;b.setAttribute('aria-pressed',String(d.pick===id));return b};
 const tools=el(p,'div',null,'care-chips');tools.append(tool('-clear',t('Leeren','Clear')),tool('-detail',t('Einzelheiten','Details')),icon(button(p,t('+ Fach','+ Subject'),()=>{d.add={name:'',color:nextColor(plan)};p.render();p.shadowRoot.querySelector('[data-kit=tt-new]')?.focus({preventScroll:true})}),'add'));
 e.box.append(palette);
 if(d.add||!plan.subjects.length){
  d.add??={name:'',color:nextColor(plan)};const saveSubject=(subject,more)=>planSend(p,{action:'timetable_subject_save',id:plan.id,subject},{after:()=>{const now=p.data.timetables.find(x=>x.id===plan.id);d.pick=now?.subjects.at(-1)?.id||d.pick;if(!more)d.add=null}});
  const name=el(p,'input');name.dataset.kit='tt-new';name.maxLength=60;name.value=d.add.name;name.addEventListener('input',e=>{e.stopPropagation();d.add.name=name.value});name.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();go()}});const go=()=>{if(name.value.trim())saveSubject({name:name.value.trim(),color:nextColor(plan)})};
  const wrap=el(p,'div',null,'tt-newsubject'),line=el(p,'div',null,'tt-inline');line.append(m.field(t('Neues Fach','New Subject'),name),button(p,t('Hinzufügen','Add'),go,'active'));wrap.append(line);
  if(!isStudy(plan)){const quick=el(p,'div',null,'care-chips');quick.setAttribute('role','group');quick.setAttribute('aria-label',t('Häufige Fächer','Common subjects'));for(const [de,en,color,bring] of COMMON){if(plan.subjects.some(x=>x.name===t(de,en)))continue;quick.append(button(p,'+ '+t(de,en),e=>{const text=e.currentTarget.textContent.replace(/^\+ /,'');saveSubject({name:text,color:plan.subjects.some(x=>x.color===color)?nextColor(plan):color,...(bring?{bring:t(...bring)}:{})},true)}))}wrap.append(quick)}e.box.append(wrap);
 }
 e.box.append(tools);
 if(plan.rotation>1){const which=m.chips(t('Für welche Woche?','For which week?'),[['all',t('Alle Wochen','All weeks')],...weeksOf(t,plan).map(x=>[String(x[0]),x[1]])],v=>v==='all'?d.all:!d.all&&d.week===Number(v),v=>{d.all=v==='all';d.week=d.all?0:Number(v)});e.box.append(which)}
 if(d.at){const box=el(p,'div',null,'care-given tt-detail'),now=fields(p,r,d.at,VIEW);box.append(el(p,'h3',cellTitle(p,t,plan,d.at)),...cellFields(p,t,{...plan,rotation:1},now,d.at),foot(p,button(p,t('Übernehmen','Apply'),()=>{const x=d.at;d.cells=put(plan,d.cells,weeks,x.day,x.slot,x.subject?clean([x])[0]:null);d.at=null;r.dirty=true;p.render()},'active'),button(p,t('Abbrechen','Cancel'),()=>{d.at=null;p.render()})));e.box.append(box)}
 const subjects=new Map(plan.subjects.map(x=>[x.id,x])),columns=[0,1,2,3,4,5,6].filter(x=>plan.days.includes(x)).map(day=>({day,blocks:lessons(plan).flatMap(slot=>{const x=cellAt(d.cells,shown,day,slot.id),s=x&&subjects.get(x.subject);return s?[{slots:[slot.id],name:s.name,short:s.short,color:s.color,room:x.room||s.room,teacher:x.teacher||s.teacher,type:x.type,start:x.start||slot.start,state:'',mixed:d.all&&x.week>=0}]:[]})}));
 e.box.append(table(p,t,plan,columns,{cell:(c,slot,x)=>{
  const b=button(p,'',()=>{const was=cellAt(d.cells,shown,c.day,slot.id);if(d.pick==='-detail'){d.at={...cellDraft({cells:d.cells},c.day,slot.id,shown)};p.render();return}
   const next=d.pick==='-clear'||!d.pick||was?.subject===d.pick&&!x?.mixed?null:{day:c.day,slot:slot.id,subject:d.pick,room:'',teacher:'',note:'',start:'',end:'',type:''};d.cells=put(plan,d.cells,weeks,c.day,slot.id,next);r.dirty=true;p.render();p.shadowRoot.querySelector('[data-tt-cell="'+c.day+'|'+slot.id+'"]')?.focus({preventScroll:true})});b.dataset.ttCell=c.day+'|'+slot.id;
  const name=dayLabel(p,plus('2024-01-01',c.day))+', '+slotName(t,plan,slot)+': ';if(!x){b.className='tt-cell is-free';return label(b,name+t('frei','free'))}face(p,t,plan,x,b);if(x.mixed)b.append(el(p,'em',t('Je nach Woche','Varies by week'),'tt-flag'));return label(b,name+x.name);
 }}));e.end(view);
}

// ---- subjects -------------------------------------------------------------------------------------------------------------------
const subjectDraft=(plan,x,to='subjects',p=null)=>({link:x?.link||'',credits:x?.credits==null?'':shown(p,x.credits),grade:x?.grade==null?'':shown(p,x.grade),passed:x?.passed||false,id:x?.id||'',name:x?.name||'',short:x?.short||'',color:x?.color||nextColor(plan),teacher:x?.teacher||'',room:x?.room||'',bring:x?.bring||'',to});
function subjectsView(p,t,r,plan,view){
 const box=section(p,isStudy(plan)?t('Kurse','Courses'):t('Fächer','Subjects'));if(!plan.subjects.length)box.append(el(p,'p',t('Noch kein Fach. Lege eins an oder trage gleich Stunden ein.','No subject yet. Add one or fill in the lessons right away.'),'caption'));
 for(const x of plan.subjects){const line=row(p,[own(el(p,'strong',x.name+(x.short?' ('+x.short+')':''))),x.room||x.teacher?own(el(p,'small',[x.room,x.teacher].filter(Boolean).join(' · '))):null,x.bring?own(el(p,'small',x.bring)):null],[more(p,t,x.name,[icon(button(p,t('Bearbeiten','Edit'),()=>show(p,r,'subject',subjectDraft(plan,x,'subjects',p))),'edit'),icon(button(p,t('Löschen','Delete'),async()=>{const used=plan.cells.filter(y=>y.subject===x.id).length;if(await p.confirmDialog(t('Dieses Fach löschen?','Delete this subject?')+'\n'+x.name+(used?'\n'+t('Die Stunden dieses Fachs werden aus dem Plan genommen.','The lessons of this subject are taken out of the plan.'):'')))planSend(p,{action:'timetable_subject_delete',id:plan.id,subject_id:x.id},{notice:t('Gelöscht.','Deleted.')})},'danger'),'delete')])]);line.prepend(dot(p,x.color));line.classList.add('tt-subject');box.append(line)}
 box.append(foot(p,button(p,t('+ Fach','+ Subject'),()=>show(p,r,'subject',subjectDraft(plan,null,'subjects',p)),'active')));view.append(box);
}
function subjectForm(p,t,r,plan,view){
 const d=r.form,m=fields(p,r,d,VIEW),e=editor(p,t,r,d.id?t('Fach bearbeiten','Edit Subject'):t('Neues Fach','New Subject'),()=>{if(!d.name.trim()){wrong(p,r,t('Bitte einen Namen eintragen.','Please enter a name.'));return}
  const credits=numberOf(d.credits),grade=numberOf(d.grade),link=d.link.trim();if(Number.isNaN(credits)||Number.isNaN(grade)){wrong(p,r,t('Bitte Note und ECTS als Zahl eintragen.','Please enter grade and ECTS as numbers.'));return}if(link&&!/^https:\/\/[^\s]+$/.test(link)){wrong(p,r,t('Bitte eine Adresse eingeben, die mit https:// beginnt.','Please enter an address that starts with https://.'));return}
  planSend(p,{action:'timetable_subject_save',id:plan.id,...(d.id?{subject_id:d.id}:{}),subject:{name:d.name.trim(),short:d.short.trim(),color:d.color,teacher:d.teacher.trim(),room:d.room.trim(),bring:d.bring.trim(),link,credits,grade,passed:!!d.passed}},{notice:t('Gespeichert.','Saved.'),after:()=>Object.assign(r,{screen:d.to,form:null,dirty:false,error:''})})},{to:d.to});
 const colors=m.chips(t('Farbe','Colour'),COLORS.map(x=>[x[0],t(x[1],x[2])]),v=>d.color===v,v=>{d.color=v},v=>dot(p,v));colors.classList.add('tt-colors');
 e.box.append(m.grid(m.field(t('Name','Name'),m.input('name','text',{maxLength:60})),m.field(t('Kurzname (optional)','Short name (optional)'),m.input('short','text',{maxLength:8}),t('Steht auf dem Handy in der Wochenansicht.','Shown in the week view on a phone.'))),m.part(t('Farbe','Colour'),colors),m.grid(m.field(t('Raum (optional)','Room (optional)'),m.input('room','text',{maxLength:40})),m.field(t('Lehrkraft (optional)','Teacher (optional)'),m.input('teacher','text',{maxLength:80}))),m.grid(m.field(t('Mitnehmen (optional)','Take along (optional)'),m.input('bring','text',{maxLength:200,placeholder:t('z. B. Sportbeutel','e.g. PE kit')}),t('Alltagshub erinnert am Abend vorher daran, wenn die Erinnerung an ist.','Alltagshub mentions it the evening before when the reminder is on.')),m.field(t('Link zum Online-Raum (optional)','Link to the online room (optional)'),m.input('link','url',{maxLength:500,placeholder:'https://'}))));
 if(isStudy(plan)||d.credits||d.grade)e.box.append(m.part(isStudy(plan)?t('ECTS und Note','ECTS and Grade'):t('Note','Grade'),m.grid(isStudy(plan)?m.field(t('ECTS (optional)','ECTS (optional)'),m.input('credits','text',{inputMode:'decimal',maxLength:5})):null,plan.grades?m.field(t('Endnote (optional)','Final grade (optional)'),m.input('grade','text',{inputMode:'decimal',maxLength:6}),t('Ohne Eintrag rechnet Alltagshub mit den Noten der Prüfungen.','Without an entry Alltagshub works with the grades of the exams.')):null),plan.grades&&isStudy(plan)?m.toggle('passed',t('Bestanden','Passed')):null));e.end(view);
}

// ---- lesson times ------------------------------------------------------------------------------------------------------------------
const TIMES={start:'08:00',length:45,count:6,gap:5,breaks:[[2,20],[4,15]]},STUDY_TIMES={start:'08:15',length:90,count:6,gap:30,breaks:[]};
/** Reads the numbers back from a grid, so that the form starts with what the household has. */
function guess(grid){
 const list=grid.filter(x=>x.kind==='lesson');if(!list.length)return structuredClone(TIMES);const breaks=[],gaps=[];list.slice(1).forEach((x,i)=>{const n=minutes(x.start)-minutes(list[i].end);if(grid.some(y=>y.kind==='break'&&y.start>=list[i].end&&y.end<=x.start))breaks.push([i+1,n]);else gaps.push(n)});
 return {start:list[0].start,length:minutes(list[0].end)-minutes(list[0].start),count:list.length,gap:gaps[0]||0,breaks};
}
function timesPart(p,t,m,d,change){
 const o=d.times,redo=()=>{change();m.redraw()},n=(key,name,min,max)=>{const i=m.input(key,'number',{min,max,inputMode:'numeric'},o);i.addEventListener('change',redo);return m.field(name,i)},start=m.input('start','time',{},o,'-times');start.addEventListener('change',redo);
 const box=m.part('',m.grid(m.field(t('Erste Stunde beginnt','First lesson starts'),start),n('length',t('Eine Stunde dauert (Minuten)','One lesson takes (minutes)'),10,180),n('count',t('Stunden am Tag','Lessons per day'),1,14),n('gap',t('Kurze Pause dazwischen (Minuten)','Short break in between (minutes)'),0,60)));
 o.breaks.forEach((x,i)=>{const line=el(p,'div',null,'tt-inline'),after=el(p,'select'),long=el(p,'input');for(let k=1;k<Math.max(2,o.count);k++){const q=el(p,'option',t('nach der ','after lesson ')+k+t('. Stunde',''));q.value=k;after.append(q)}after.value=String(x[0]);after.addEventListener('change',e=>{e.stopPropagation();x[0]=Number(after.value);m.touch();redo()});long.type='number';long.min=5;long.max=180;long.value=x[1];long.addEventListener('change',e=>{e.stopPropagation();x[1]=Number(long.value)||0;m.touch();redo()});
  line.append(m.field(t('Große Pause','Long Break'),after),m.field(t('Minuten','Minutes'),long),label(button(p,'×',()=>{o.breaks.splice(i,1);m.touch();redo()},'care-remove'),t('Pause entfernen','Remove Break')));box.append(line)});
 if(o.breaks.length<4)box.append(foot(p,button(p,t('+ Große Pause','+ Long Break'),()=>{o.breaks.push([Math.min(o.count-1||1,(o.breaks.at(-1)?.[0]||0)+2),20]);m.touch();redo()})));return box;
}
const valid=o=>/^\d\d:\d\d$/.test(o.start)&&[['length',10,180],['count',1,14],['gap',0,60]].every(([k,a,b])=>Number.isInteger(o[k])&&o[k]>=a&&o[k]<=b)&&o.breaks.every(x=>x[1]>=1&&x[1]<=180);
function gridForm(p,t,r,plan,view){
 const d=r.form,m=fields(p,r,d,VIEW),redo=()=>{const next=valid(d.times)&&makeGrid(d.times,d.grid);if(next){d.grid=next;r.error=''}else r.error=t('Bitte prüfe die Zeiten.','Please check the times.')};
 const e=editor(p,t,r,t('Stunden und Pausen','Lessons and Breaks'),async()=>{const grid=d.grid.map(x=>({id:x.id,kind:x.kind,title:x.title.trim(),start:x.start,end:x.end})).sort((a,b)=>a.start.localeCompare(b.start));
  if(grid.some(x=>!x.start||!x.end||x.end<=x.start)||grid.some((x,i)=>i&&x.start<grid[i-1].end)){wrong(p,r,t('Die Zeiten überschneiden sich oder fehlen.','Times overlap or are missing.'));return}if(!grid.some(x=>x.kind==='lesson')){wrong(p,r,t('Bitte mindestens eine Stunde anlegen.','Please add at least one lesson.'));return}
  const keep=new Set(grid.filter(x=>x.kind==='lesson').map(x=>x.id));if(plan.cells.some(x=>!keep.has(x.slot))&&!await p.confirmDialog(t('In den entfernten Stunden steht Unterricht. Er wird mit gelöscht.','There are lessons in the removed rows. They are deleted as well.')))return;planSend(p,{action:'timetable_grid',id:plan.id,grid},{notice:t('Gespeichert.','Saved.'),after:done(r)})});
 e.box.append(fold(p,t('Aus wenigen Angaben berechnen','Work Out from a Few Numbers'),!!d.open,timesPart(p,t,m,d,()=>{d.open=true;redo()})));
 const list=el(p,'div',null,'tt-grid');let n=0;d.grid.forEach((x,i)=>{const line=el(p,'div',null,'tt-slot'+(x.kind==='break'?' is-break':'')),name=m.input('title','text',{maxLength:40,placeholder:x.kind==='break'?t('Pause','Break'):++n+'. '+t('Stunde','lesson')},x,'-'+i);line.append(m.field(t('Name','Name'),name),m.field(t('Von','From'),m.input('start','time',{required:true},x,'-'+i)),m.field(t('Bis','Until'),m.input('end','time',{required:true},x,'-'+i)),label(button(p,'×',()=>{d.grid.splice(i,1);m.touch();p.render()},'care-remove'),t('Entfernen: ','Remove: ')+(x.title||x.start)));list.append(line)});e.box.append(list);
 const add=kind=>()=>{const last=d.grid.at(-1),from=last?.end||'08:00',at=Math.min(minutes(from)+(kind==='lesson'?d.times.length||45:15),23*60+59);d.grid.push({id:'n'+Math.random().toString(36).slice(2,12),kind,title:'',start:from,end:clockOf(at)});m.touch();p.render()};
 if(d.grid.length<20)e.box.append(foot(p,button(p,t('+ Stunde','+ Lesson'),add('lesson')),button(p,t('+ Pause','+ Break'),add('break'))));e.end(view);
}

// ---- plan: name, dates, who sees it --------------------------------------------------------------------------------------------------
function planDraft(p,plan){
 if(plan)return {...structuredClone(Object.fromEntries(PLAN_KEYS.map(k=>[k,plan[k]]))),show:{family:true,...plan.show},id:plan.id,version:plan.version,now:weekOf(plan,p.data.today)};
 const free=(p.data.people||[]).find(x=>!(p.data.timetables||[]).some(y=>y.person===x.id));
 return {id:'',person:free?.id||'',name:'',start:p.data.today,end:'',days:[0,1,2,3,4],rotation:1,now:0,type:'school',pause_school:true,pause_public:true,times:structuredClone(TIMES)};
}
function holidayNote(p,t){
 const prefs=p.data.preferences||{},missing=!prefs.holiday_region||!prefs.holiday_school;if(!missing)return hint(p,t('Ferien und Feiertage kommen aus der Region, die in den Einstellungen unter Kalender steht.','School and public holidays come from the region set in the settings under Calendar.'));
 const box=el(p,'div',null,'tt-region');box.append(hint(p,t('Dafür muss Alltagshub euer Bundesland kennen. Bis dahin läuft der Plan auch in den Ferien weiter.','For this Alltagshub needs to know your region. Until then the plan runs on during holidays, too.')));
 if(p.hass?.user?.is_admin)box.append(foot(p,button(p,t('Region wählen','Choose Region'),()=>{if(p.busy)return;const r=record(p);Object.assign(r,{screen:'',form:null,dirty:false});openSetting(p,'general','calendar','[data-pref="holiday_region"]')})));return box;
}
function planForm(p,t,r,plan,view){
 const d=r.form,m=fields(p,r,d,VIEW),people=p.data.people||[],flip=(list,v)=>list.includes(v)?list.filter(x=>x!==v):[...list,v];
 const e=editor(p,t,r,d.id?t('Angaben zum Stundenplan','About This Timetable'):t('Neuer Stundenplan','New Timetable'),()=>{
  if(!d.start){wrong(p,r,t('Bitte eintragen, ab wann der Plan gilt.','Please enter when the plan starts.'));return}if(d.end&&d.end<d.start){wrong(p,r,t('Das Ende liegt vor dem Beginn.','The end is before the start.'));return}if(!d.days.length){wrong(p,r,t('Bitte Wochentage wählen.','Please choose the days.'));return}
  if(!d.person&&!d.name.trim()){wrong(p,r,t('Bitte wähle, für wen der Plan ist, oder gib ihm einen Namen.','Please choose who the plan is for or give it a name.'));return}
  const sent=Object.fromEntries(PLAN_KEYS.filter(k=>d[k]!==undefined).map(k=>[k,typeof d[k]==='string'?d[k].trim():d[k]]));sent.days=[...d.days].sort();sent.anchor=plus(monday(p.data.today),-7*(d.rotation>1?d.now:0));
  if(!d.id){const grid=valid(d.times)&&makeGrid(d.times);if(!grid){wrong(p,r,t('Bitte prüfe die Zeiten.','Please check the times.'));return}planSend(p,{action:'timetable_add',...sent,grid},{after:()=>{const now=p.data.timetables.at(-1);r.plan=now.id;r.day='';Object.assign(r,{screen:'paint',dirty:false,error:'',form:{cells:[],week:0,all:true,pick:'',at:null}})}});return}
  planSend(p,{action:'timetable_edit',id:d.id,version:d.version,...sent},{notice:t('Gespeichert.','Saved.'),after:done(r)});
 },{name:d.id?t('Speichern','Save'):t('Weiter','Next')});
 e.box.append(m.part(t('Wofür ist der Plan?','What is the plan for?'),m.chips(t('Wofür ist der Plan?','What is the plan for?'),[['school',t('Schule oder Ausbildung','School or training')],['study',t('Studium','University')]],v=>d.type===v,v=>{if(d.type===v)return;d.type=v;if(!d.id){d.times=structuredClone(v==='study'?STUDY_TIMES:TIMES);d.pause_school=v!=='study'}})));
 e.box.append(m.grid(m.field(t('Für wen?','Who is it for?'),names(m.select('person',[...people.map(x=>[x.id,x.name]),...(d.person&&!people.some(x=>x.id===d.person)?[[d.person,plan?planName(p,t,plan):'']]:[]),['',t('Nicht im Haushalt angelegt','Not a household member')]],true))),m.field(t('Name (optional)','Name (optional)'),m.input('name','text',{maxLength:60,placeholder:isStudy(d)?t('z. B. 3. Semester','e.g. 3rd semester'):t('z. B. Klasse 3b','e.g. class 3b')})),m.field(t('Gilt ab','Valid from'),m.input('start','date',{required:true})),m.field(t('Gilt bis (optional)','Valid until (optional)'),m.input('end','date',{min:d.start}),t('So liegt der Plan für das nächste Halbjahr schon bereit.','That way the plan for the next term can wait ready.'))),
  m.part(t('An welchen Tagen?','On which days?'),own(m.chips(t('Wochentage','Days of the week'),[0,1,2,3,4,5,6].map(x=>[x,dayLabel(p,plus('2024-01-01',x),'short')]),v=>d.days.includes(Number(v)),v=>{d.days=flip(d.days,Number(v))}))),
  m.part(t('Wechselnde Wochen','Alternating Weeks'),m.grid(m.field(t('Rhythmus','Rhythm'),m.select('rotation',[[1,t('Jede Woche gleich','The same every week')],[2,t('Zwei Wochen im Wechsel (A und B)','Two weeks in turn (A and B)')],[3,t('Drei Wochen im Wechsel','Three weeks in turn')],[4,t('Vier Wochen im Wechsel','Four weeks in turn')]],true)),d.rotation>1?m.field(t('Diese Woche ist','This week is'),m.select('now',weeksOf(t,d))):null)));
 if(!d.id){e.box.append(m.part(isStudy(d)?t('Wann sind die Veranstaltungen?','When are the classes?'):t('Wann ist Unterricht?','When are the lessons?'),timesPart(p,t,m,d,()=>{r.error=valid(d.times)&&makeGrid(d.times)?'':t('Bitte prüfe die Zeiten.','Please check the times.')}),own(el(p,'p',(valid(d.times)&&makeGrid(d.times)||[]).filter(x=>x.kind==='lesson').map(x=>x.start+' – '+x.end).join(' · '),'care-hint'))));e.end(view);return}
 e.box.append(m.part(t('Ferien und Feiertage','School and Public Holidays'),isStudy(d)?hint(p,t('Die vorlesungsfreie Zeit trägst du über „+ Änderung“ und „Ganzer Tag frei“ mit Beginn und Ende ein.','You enter the break between lectures with "+ Change" and "Whole day off", with a start and an end.')):null,m.toggle('pause_school',t('In den Schulferien ist frei','Off during school holidays'),'',true),m.toggle('pause_public',t('An Feiertagen ist frei','Off on public holidays'),'',true),d.pause_school||d.pause_public?holidayNote(p,t):null),
  m.part(t('Was soll zu sehen sein?','What should be shown?'),m.toggle('times',t('Uhrzeiten','Times'),'',false,d.show),m.toggle('rooms',t('Räume','Rooms'),'',false,d.show),m.toggle('teachers',t('Lehrkräfte','Teachers'),'',false,d.show),m.toggle('breaks',t('Pausen','Breaks between lessons'),'',false,d.show),m.toggle('family',t('Freie Tage, Prüfungen und Schultermine im Familienkalender','Days off, exams and school dates in the family calendar'),t('Auf der Seite Kalender, für alle, die diesen Plan sehen.','On the calendar page, for everybody who sees this plan.'),false,d.show)));
 if(isStudy(d))e.box.append(m.part(t('Studienziel','Study Goal'),m.grid(m.field(t('ECTS bis zum Abschluss (0 = kein Ziel)','ECTS until graduation (0 = no goal)'),m.input('credits_goal','number',{min:0,max:1000,inputMode:'numeric'})))));
 const some=d.audience==='people';
 e.box.append(m.part(t('Wer sieht den Plan?','Who sees the plan?'),m.chips(t('Wer sieht den Plan?','Who sees the plan?'),[['home',t('Alle im Haushalt','Everybody at home')],['people',t('Nur bestimmte Personen','Only certain people')]],v=>d.audience===v,v=>{d.audience=v}),
  some?own(m.chips(t('Personen','People'),people.filter(x=>x.id!==d.person).map(x=>[x.id,x.name]),v=>d.viewers.includes(v),v=>{d.viewers=flip(d.viewers,v)})):null,some?hint(p,t('Du selbst und die Person, für die der Plan ist, sehen ihn immer. Auf dem Wanddisplay und im Kalender von Home Assistant steht er dann nicht.','You and the person the plan is for always see it. It is then not on the wall display and not in the Home Assistant calendar.')):null,
  ...(some?[]:[...m.toggle('wall',t('Auf dem Wanddisplay zeigen','Show on the wall display')),...m.toggle('calendar',t('Als Kalender in Home Assistant bereitstellen','Provide as a calendar in Home Assistant'),t('Dann kannst du die Stunden in Karten und Automationen nutzen. Alle Konten in Home Assistant können diesen Kalender sehen.','Then you can use the lessons in cards and automations. Every Home Assistant account can see this calendar.'))]),
  plan.grades?m.toggle('grades_shared',t('Alle, die den Plan sehen, sehen auch die Noten','Everybody who sees the plan also sees the grades')):null,
  d.person?m.toggle('self_edit',t('Das Kind darf Ausfälle, Hausaufgaben und Arbeiten selbst eintragen','The child may enter cancelled lessons, homework and tests'),t('Gilt für ein Konto mit der Rolle Kind.','Applies to an account with the role child.')):null));
 const told=['on','changes','work','learn'].some(k=>d.remind[k]);e.box.append(m.part(t('Erinnerungen aufs Handy','Reminders on the Phone'),m.toggle('on',t('Am Abend vorher: Beginn, Ende und was mitkommt','The evening before: start, end and what to pack'),'',true,d.remind),d.remind.on||d.remind.work?m.grid(m.field(t('Uhrzeit am Abend','Time in the evening'),m.input('time','time',{required:true},d.remind)),d.remind.on&&m.field(t('Wann?','When?'),m.select('when',[['always',t('Vor jedem Schultag','Before every school day')],['bring',t('Nur wenn etwas mitkommt','Only when something has to be packed')],['changes',t('Nur wenn etwas anders ist','Only when something is different')]],false,d.remind))):null,m.toggle('changes',t('Wenn jemand eine Änderung einträgt','When somebody enters a change'),'',true,d.remind),
  m.toggle('work',t('Vor Arbeiten, Klausuren, Abgaben und Schulterminen','Before tests, exams, deadlines and school dates'),'',true,d.remind),m.toggle('learn',t('Wenn laut Lernplan etwas dran ist','When the study plan has something for today'),'',true,d.remind),d.remind.learn?m.grid(m.field(t('Uhrzeit zum Lernen','Time for studying'),m.input('learn_time','time',{required:true},d.remind))):null,
  told?own(m.chips(t('Wer bekommt sie?','Who gets them?'),people.map(x=>[x.id,x.name]),v=>d.remind.people.includes(v),v=>{d.remind.people=flip(d.remind.people,v)})):null,told?hint(p,t('Welches Handy zu wem gehört, steht unter Einstellungen, Mitglieder, Erinnerungen.','Which phone belongs to whom is set under Settings, Members, Reminders.')):null));
 e.end(view);
}

// ---- exams, homework, study plan ------------------------------------------------------------------------------------------------------
const numberOf=text=>{const x=String(text??'').trim().replace(',','.');return x===''?null:/^\d{1,3}(?:\.\d{1,2})?$/.test(x)?Number(x):NaN};
const shown=(p,n)=>n==null?'':new Intl.NumberFormat(uiLanguage(p.hass),{maximumFractionDigits:2}).format(n);
const workDraft=(p,plan,x=null,more={})=>({id:x?.id||'',kind:x?.kind||'exam',subject:x?.subject||'',title:x?.title||'',date:x?.date||'',start:x?.start||'',end:x?.end||'',until:x?.until||'',room:x?.room||'',note:x?.note||'',ahead:x?.ahead??3,grade:x?shown(p,x.grade):'',weight:x?shown(p,x.weight):'1',done:x?.done||false,...more});
const isExam=kind=>EXAM_KINDS.includes(kind),OWN=DATE_KINDS.filter(x=>x!=='other');
/** Over once the day is over. Everything else waits for a tick. */
const passes=kind=>isExam(kind)||OWN.includes(kind);
/** Only the grade: subject, grade, how much it counts, and the exam it belongs to when there is one. */
const gradeDraft=(p,plan,subject='')=>({grading:true,subject:subject||(plan.subjects.length===1?plan.subjects[0].id:''),work:'',kind:'exam',title:'',date:p.data.today,grade:'',weight:'1'});
function gradeForm(p,t,r,plan,view){
 const d=r.form,m=fields(p,r,d,VIEW),open=plan.work.filter(x=>x.grade==null&&isExam(x.kind)&&x.date<=p.data.today&&(!d.subject||x.subject===d.subject)).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,20);
 if(d.work&&!open.some(x=>x.id===d.work))d.work='';
 const e=editor(p,t,r,t('Note eintragen','Enter Grade'),()=>{
  const linked=plan.work.find(x=>x.id===d.work),subject=d.subject||linked?.subject||'',grade=numberOf(d.grade),weight=numberOf(d.weight);
  if(!subject){wrong(p,r,isStudy(plan)?t('Bitte einen Kurs wählen.','Please choose a course.'):t('Bitte ein Fach wählen.','Please choose a subject.'));return}
  if(grade==null||Number.isNaN(grade)||Number.isNaN(weight)){wrong(p,r,t('Bitte die Note als Zahl eintragen, zum Beispiel 1,7.','Please enter the grade as a number, for example 1.7.'));return}
  if(!linked&&!d.date){wrong(p,r,t('Bitte ein Datum eintragen.','Please enter a date.'));return}
  const base=linked?Object.fromEntries(['kind','title','date','start','end','room','note','ahead'].map(k=>[k,linked[k]])):{kind:d.kind,title:d.title.trim(),date:d.date,start:'',end:'',room:'',note:'',ahead:3};
  planSend(p,{action:'timetable_work',id:plan.id,...(linked?{work_id:linked.id}:{}),work:{...base,subject,grade,weight:weight||1}},{notice:t('Note gespeichert.','Grade saved.'),after:()=>{done(r)();r.view='grades'}});
 });
 e.box.append(m.grid(m.field(isStudy(plan)?t('Kurs','Course'):t('Fach','Subject'),names(m.select('subject',[['',t('Bitte auswählen','Select')],...plan.subjects.map(x=>[x.id,x.name])],true))),m.field(t('Note oder Punkte','Grade or points'),m.input('grade','text',{inputMode:'decimal',maxLength:6,placeholder:t('z. B. 1,7','e.g. 1.7')})),m.field(t('Zählt wie viel?','How much does it count?'),m.input('weight','text',{inputMode:'decimal',maxLength:6}),t('1 ist normal, 2 zählt doppelt.','1 is normal, 2 counts twice.'))));
 if(open.length)e.box.append(m.field(t('Gehört zu (optional)','Belongs to (optional)'),names(m.select('work',[['',t('Keinem Eintrag','No entry')],...open.map(x=>[x.id,workName(plan,x)+' · '+dateOf(p,x.date,'short')])],true))));
 if(!d.work)e.box.append(m.grid(m.field(t('Art','Type'),m.select('kind',WORK_KINDS.filter(x=>isExam(x[0])).map(x=>[x[0],kindName(t,plan,x[0])]))),m.field(t('Datum','Date'),m.input('date','date',{required:true})),m.field(t('Thema (optional)','Topic (optional)'),m.input('title','text',{maxLength:120}))));
 e.end(view);
}
function workForm(p,t,r,plan,view){
 const d=r.form,m=fields(p,r,d,VIEW),exam=isExam(d.kind),dated=DATE_KINDS.includes(d.kind),kinds=WORK_KINDS.filter(x=>(!d.school||DATE_KINDS.includes(x[0]))&&(!isStudy(plan)||x[0]!=='parents'||d.kind==='parents'));
 const e=editor(p,t,r,d.id?t('Eintrag bearbeiten','Edit Entry'):t('Was steht an?','What is coming up?'),()=>{
  const grade=numberOf(d.grade),weight=numberOf(d.weight);if(!d.subject&&!d.title.trim()&&!OWN.includes(d.kind)){wrong(p,r,t('Bitte ein Fach wählen oder einen Namen eintragen.','Please choose a subject or enter a name.'));return}if(!d.date){wrong(p,r,t('Bitte ein Datum eintragen.','Please enter a date.'));return}
  if(dated&&d.until&&d.until<d.date){wrong(p,r,t('Das Ende liegt vor dem Beginn.','The end is before the start.'));return}
  if(d.end&&d.end<=d.start&&!(dated&&d.until&&d.until!==d.date)){wrong(p,r,t('Das Ende liegt vor dem Beginn.','The end is before the start.'));return}if(Number.isNaN(grade)||Number.isNaN(weight)){wrong(p,r,t('Bitte die Note als Zahl eintragen, zum Beispiel 1,7.','Please enter the grade as a number, for example 1.7.'));return}
  const isNew=!d.id;planSend(p,{action:'timetable_work',id:plan.id,...(d.id?{work_id:d.id}:{}),work:{kind:d.kind,subject:d.subject,title:d.title.trim(),date:d.date,until:dated?d.until:'',start:d.start,end:d.end,room:d.room.trim(),note:d.note.trim(),ahead:d.ahead,grade,weight:weight||1}},{notice:t('Gespeichert.','Saved.'),after:()=>{const now=p.data.timetables.find(x=>x.id===plan.id),x=isNew&&now?.work.at(-1);if(x&&isExam(x.kind)&&x.date>p.data.today)show(p,r,'learn',learnDraft(p,t,x));else done(r)();if(d.from==='plan'){r.view='plan';r.day=d.date}else r.view='work'}});
 },{remove:d.id?button(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Diesen Eintrag löschen?','Delete this entry?')+'\n'+workTitle(t,plan,d)))planSend(p,{action:'timetable_work_delete',id:plan.id,work_id:d.id},{notice:t('Gelöscht.','Deleted.'),after:done(r)})},'danger'):null});
 e.box.append(m.chips(t('Was steht an?','What is coming up?'),kinds.map(x=>[x[0],kindName(t,plan,x[0])]),v=>d.kind===v,v=>{d.kind=v}),
  ...(dated?[m.grid(m.field(OWN.includes(d.kind)?t('Worum geht es? (optional)','What is it about? (optional)'):t('Worum geht es?','What is it about?'),m.input('title','text',{maxLength:120,placeholder:{parents:t('z. B. Wahl der Elternvertretung','e.g. electing the parent reps'),trip:t('z. B. Zoo','e.g. zoo'),project:t('z. B. Zirkuswoche','e.g. circus week')}[d.kind]||t('z. B. Schulfest','e.g. school fair')})),m.field(t('Datum','Date'),m.input('date','date',{required:true})),m.field(t('Bis (optional)','Until (optional)'),m.input('until','date',{min:d.date}))),m.grid(m.field(t('Beginn (optional)','Start (optional)'),m.input('start','time')),m.field(t('Ende (optional)','End (optional)'),m.input('end','time')),m.field(t('Raum oder Ort (optional)','Room or place (optional)'),m.input('room','text',{maxLength:40})))]:[
  m.grid(m.field(isStudy(plan)?t('Kurs','Course'):t('Fach','Subject'),names(m.select('subject',[['',t('Ohne Fach','Without a subject')],...plan.subjects.map(x=>[x.id,x.name])]))),m.field(exam?t('Thema (optional)','Topic (optional)'):t('Was ist zu tun?','What is to be done?'),m.input('title','text',{maxLength:120,placeholder:exam?t('z. B. Bruchrechnung','e.g. fractions'):t('z. B. Seite 12, Aufgabe 3','e.g. page 12, exercise 3')})),m.field(exam?t('Datum','Date'):t('Bis wann?','By when?'),m.input('date','date',{required:true}))),
  m.grid(m.field(t('Beginn (optional)','Start (optional)'),m.input('start','time')),m.field(t('Ende (optional)','End (optional)'),m.input('end','time')),exam?m.field(t('Raum (optional)','Room (optional)'),m.input('room','text',{maxLength:40})):null)]),
  m.field(t('Notiz (optional)','Note (optional)'),m.area('note',{maxLength:1000,rows:2})),
  m.grid(m.field(t('Erinnern','Remind'),m.select('ahead',[[0,t('Nur am Tag vorher','Only the day before')],...[2,3,5,7,14,21,30].map(n=>[n,n+' '+t('Tage vorher','days before')])]),plan.remind.work?t('Am Tag vorher kommt immer noch eine Erinnerung.','There is always another reminder the day before.'):t('Die Erinnerungen sind aus. Du schaltest sie unter „Angaben, Sichtbarkeit und Erinnerungen“ ein.','Reminders are off. You switch them on under "Details, Visibility and Reminders".'))));
 if(plan.grades&&d.id&&!OWN.includes(d.kind))e.box.append(m.grid(m.field(t('Note oder Punkte (optional)','Grade or points (optional)'),m.input('grade','text',{inputMode:'decimal',maxLength:6,placeholder:t('z. B. 1,7','e.g. 1.7')})),m.field(t('Zählt wie viel?','How much does it count?'),m.input('weight','text',{inputMode:'decimal',maxLength:6}),t('1 ist normal, 2 zählt doppelt.','1 is normal, 2 counts twice.'))));
 e.end(view);
}
function learnDraft(p,t,x){return {id:x.id,steps:structuredClone(x.steps),topics:'',from:p.data.today,days:[0,1,2,3,4,5,6],minutes:30,repeat:true,open:!x.steps.length}}
/** The topics are spread over the days before the exam. Every step stays free to move. */
function learnForm(p,t,r,plan,view){
 const d=r.form,x=plan.work.find(y=>y.id===d.id);if(!x){r.screen='';return}
 const m=fields(p,r,d,VIEW),e=editor(p,t,r,t('Lernplan','Study Plan'),()=>{const steps=d.steps.map(s=>({...s,text:s.text.trim(),minutes:Math.max(0,Math.min(600,Math.round(Number(s.minutes)||0)))}));if(steps.some(s=>!s.text||!s.date)){wrong(p,r,t('Bitte bei jedem Schritt Tag und Thema eintragen.','Please enter a day and a topic for every step.'));return}planSend(p,{action:'timetable_steps',id:plan.id,work_id:x.id,steps},{notice:t('Gespeichert.','Saved.'),after:()=>{done(r)();r.view='work'}})});
 e.box.append(own(el(p,'p',workName(plan,x)+' · '+dateOf(p,x.date,'short'),'tt-found')));
 const make=()=>{const steps=studyPlan({topics:d.topics.split('\n'),from:d.from<p.data.today?p.data.today:d.from,exam:x.date,days:d.days,minutes:Number(d.minutes)||0,repeat:d.repeat?t('Alles wiederholen','Repeat Everything'):''});if(!steps.length){wrong(p,r,d.topics.trim()?t('Bis dahin ist kein Tag mehr frei. Bitte wähle andere Tage.','There is no free day left until then. Please choose other days.'):t('Schreib zuerst auf, was drankommt.','First write down what will come up.'));return}d.steps=[...d.steps.filter(s=>s.done),...steps].slice(0,60);d.open=false;r.dirty=true;r.error='';p.render()};
 e.box.append(fold(p,t('Stoff auf die Tage verteilen','Spread the Material Over the Days'),d.open,m.field(t('Was kommt dran? Ein Thema pro Zeile.','What will come up? One topic per line.'),(()=>{const a=own(m.area('topics',{rows:5,maxLength:4000}));a.placeholder=[t('Brüche kürzen','Reducing fractions'),t('Brüche addieren','Adding fractions'),t('Textaufgaben','Word problems')].join('\n');return a})()),
  m.grid(m.field(t('Los geht es am','Starting on'),m.input('from','date',{min:p.data.today,max:x.date})),m.field(t('Minuten je Schritt','Minutes per step'),m.input('minutes','number',{min:0,max:600,inputMode:'numeric'}))),
  m.part(t('An welchen Tagen lernen?','Study on which days?'),own(m.chips(t('Wochentage','Days of the week'),[0,1,2,3,4,5,6].map(n=>[n,dayLabel(p,plus('2024-01-01',n),'short')]),v=>d.days.includes(Number(v)),v=>{v=Number(v);d.days=d.days.includes(v)?d.days.filter(y=>y!==v):[...d.days,v]}))),
  ...m.toggle('repeat',t('Am letzten Tag alles wiederholen','Repeat everything on the last day')),foot(p,button(p,t('Verteilen','Spread'),make,'active'))));
 const list=el(p,'div',null,'tt-grid tt-steps');d.steps.sort((a,b)=>a.date.localeCompare(b.date));d.steps.forEach((s,i)=>{const line=el(p,'div',null,'tt-slot'+(s.done?' is-done':''));line.append(m.field(t('Thema','Topic'),own(m.input('text','text',{maxLength:120},s,'-'+i))),m.field(t('Tag','Day'),m.input('date','date',{required:true},s,'-'+i)),m.field(t('Minuten','Minutes'),m.input('minutes','number',{min:0,max:600,inputMode:'numeric'},s,'-'+i)),label(button(p,'×',()=>{d.steps.splice(i,1);m.touch();p.render()},'care-remove'),t('Entfernen: ','Remove: ')+s.text));list.append(line)});
 if(d.steps.length)e.box.append(list);if(d.steps.length<60)e.box.append(foot(p,button(p,t('+ Schritt','+ Step'),()=>{d.steps.push({id:'l'+Math.random().toString(36).slice(2,12),date:p.data.today<x.date?p.data.today:x.date,text:'',minutes:Number(d.minutes)||0,done:false});m.touch();p.render()})));e.end(view);
}
function tickBox(p,name,on,run){const b=button(p,'',run,'tt-tick');b.setAttribute('role','checkbox');b.setAttribute('aria-checked',String(on));return label(b,name)}
function workView(p,t,r,plan,view){
 const a=agenda(plan,p.data.today),may=can(p,'timetable_work'),mark=(x,done,step)=>()=>planSend(p,{action:'timetable_work_done',id:plan.id,work_id:x.id,...(step?{step_id:step.id}:{}),done});
 if(!plan.work.length){const empty=el(p,'section',null,'care-empty');empty.append(el(p,'h2',t('Noch nichts eingetragen','Nothing entered yet')),el(p,'p',isStudy(plan)?t('Trage Klausuren, Abgaben und Referate ein. Alltagshub verteilt den Stoff auf die Tage davor und erinnert dich.','Enter exams, deadlines and presentations. Alltagshub spreads the material over the days before and reminds you.'):t('Trage Klassenarbeiten, Tests, Hausaufgaben und Schultermine ein. Alltagshub verteilt den Stoff auf die Tage davor und erinnert euch.','Enter class tests, homework and school dates. Alltagshub spreads the material over the days before and reminds you.')));view.append(empty);return}
 if(a.study.length){const box=section(p,t('Heute lernen','To Study Today'));for(const {work:x,step:s} of a.study){const one=row(p,[own(el(p,'strong',s.text)),own(el(p,'small',[workName(plan,x),s.minutes?s.minutes+' min':'',s.date<p.data.today?dateOf(p,s.date,'short'):''].filter(Boolean).join(' · ')))]);one.prepend(tickBox(p,t('Gelernt: ','Studied: ')+s.text,false,mark(x,true,s)));one.classList.add('tt-subject');box.append(one)}view.append(box)}
 const entry=x=>{
  const name=workTitle(t,plan,x),facts=[workName(plan,x)&&[kindName(t,plan,x.kind)],datesText(p,x),span(x),x.room],copy=[titleNode(p,t,'strong',plan,x),mixed(p,'small',facts),x.note?own(el(p,'small',x.note)):null];
  const over=isDone(x,p.data.today);if(!over)copy.push(el(p,'small',x.until&&x.date<p.data.today?t('Läuft gerade','On now'):inDays(p,t,x.date),'tt-when'+(lastDay(x)<p.data.today?' is-late':'')));if(plan.grades&&x.grade!=null)copy.push(el(p,'small',t('Note: ','Grade: ')+shown(p,x.grade),'tt-when'));
  if(x.steps.length){const n=x.steps.filter(s=>s.done).length,bar=el(p,'progress');bar.max=x.steps.length;bar.value=n;label(bar,t('Lernplan: ','Study plan: ')+n+' / '+x.steps.length);const wrap=el(p,'span',null,'tt-progress');wrap.append(bar,el(p,'small',n+' '+t('von','of')+' '+x.steps.length+' '+t('gelernt','studied')));copy.push(wrap)}
  if(may&&isExam(x.kind)&&x.date>p.data.today)copy.push(label(button(p,x.steps.length?t('Lernplan','Study Plan'):t('Lernplan erstellen','Make a Study Plan'),()=>show(p,r,'learn',learnDraft(p,t,x))),t('Lernplan: ','Study plan: ')+name));
  const line=row(p,copy,may?[more(p,t,name,[icon(button(p,t('Bearbeiten','Edit'),()=>show(p,r,'work',workDraft(p,plan,x))),'edit'),plan.grades&&isExam(x.kind)?icon(button(p,t('Note eintragen','Enter Grade'),()=>show(p,r,'work',workDraft(p,plan,x))),'check'):null,icon(button(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Diesen Eintrag löschen?','Delete this entry?')+'\n'+name))planSend(p,{action:'timetable_work_delete',id:plan.id,work_id:x.id},{notice:t('Gelöscht.','Deleted.')})},'danger'),'delete')])]:[]);
  if(passes(x.kind)){line.prepend(dot(p,subjectOf(plan,x.subject)?.color||'slate'));line.classList.add('tt-exam')}else line.prepend(tickBox(p,(x.done?t('Wieder offen: ','Open again: '):t('Erledigt: ','Done: '))+name,x.done,mark(x,!x.done)));line.classList.add('tt-subject');line.dataset.color=subjectOf(plan,x.subject)?.color||'slate';if(!passes(x.kind))line.querySelector('.care-copy strong')?.prepend(dot(p,line.dataset.color));line.dataset.ttWork=x.id;return line;
 };
 const block=(title,list)=>{if(list.length)view.append(section(p,title,...list.map(entry)))},week=plus(p.data.today,7);block(t('Noch offen','Still open'),a.late);block(t('Die nächsten 7 Tage','The next 7 days'),a.next.filter(x=>x.date<=week));block(t('Später','Later'),a.next.filter(x=>x.date>week));
 if(!a.open.length)view.append(section(p,'',el(p,'p',t('Alles erledigt.','All done.'),'caption')));if(a.done.length)view.append(fold(p,t('Erledigt','Done')+' ('+a.done.length+')',false,...a.done.slice(0,60).map(entry)));
}
/** Only for the person the plan is for and whoever looks after it, unless they share it. */
function gradesView(p,t,r,plan,view){
 const study=isStudy(plan),mine=(p.data.timetables||[]).filter(x=>x.grades&&x.type===plan.type&&(x.id===plan.id||plan.person&&x.person===plan.person)),box=section(p,study?t('Kurse und Noten','Courses and Grades'):t('Noten','Grades')),lines=plan.subjects.map(x=>({x,grade:subjectGrade(plan,x),parts:plan.work.filter(y=>y.subject===x.id&&y.grade!=null)})),all=study?mine.flatMap(z=>z.subjects.map(x=>({grade:subjectGrade(z,x),weight:x.credits||0}))):lines.map(x=>({grade:x.grade,weight:1})),mean=average(all),got=mine.flatMap(z=>z.subjects).filter(x=>x.passed).reduce((n,x)=>n+(x.credits||0),0),goal=plan.credits_goal;
 if(mean!=null||got||goal){const head=el(p,'div',null,'tt-totals'),tile=(name,value,small)=>{const n=el(p,'div');n.append(el(p,'small',name),own(el(p,'strong',value)));if(small)n.append(el(p,'small',small));return n};if(mean!=null)head.append(tile(t('Schnitt','Average'),shown(p,mean),study?t('nach ECTS gewichtet','weighted by ECTS'):''));if(study&&(got||goal))head.append(tile(t('ECTS geschafft','ECTS Earned'),shown(p,got)+(goal?' / '+goal:'')));box.append(head)}
 for(const {x,grade,parts} of lines){const line=row(p,[own(el(p,'strong',x.name)),own(el(p,'small',[study&&x.credits?shown(p,x.credits)+' ECTS':'',...parts.map(y=>shown(p,y.grade)+(y.weight!==1?' (×'+shown(p,y.weight)+')':''))].filter(Boolean).join(' · '))),study&&x.passed?el(p,'small',t('Bestanden','Passed')):null],[own(el(p,'span',grade==null?'–':shown(p,grade),'tt-grade')),more(p,t,x.name,[icon(button(p,t('Bearbeiten','Edit'),()=>show(p,r,'subject',subjectDraft(plan,x,'',p))),'edit'),icon(button(p,t('Note eintragen','Enter Grade'),()=>show(p,r,'grade',gradeDraft(p,plan,x.id))),'add')])]);line.prepend(dot(p,x.color));line.classList.add('tt-subject');box.append(line)}
 if(!lines.length)box.append(el(p,'p',t('Noch kein Fach.','No subject yet.'),'caption'));view.append(box,hint(p,plan.grades_shared?t('Alle, die diesen Plan sehen, sehen auch die Noten.','Everybody who sees this plan also sees the grades.'):t('Noten sehen nur die Person, für die der Plan ist, und wer ihn angelegt hat. Auf dem Wanddisplay stehen sie nie.','Grades are only visible to the person the plan is for and whoever created it. They are never on the wall display.')));
}

// ---- lessons from a calendar file --------------------------------------------------------------------------------------------------------
function calendarForm(p,t,r,plan,view){
 const d=r.form,m=fields(p,r,d,VIEW),found=d.found,e=editor(p,t,r,t('Kalenderdatei übernehmen','Bring In a Calendar File'),async()=>{
  if(!found){wrong(p,r,t('Bitte zuerst eine Kalenderdatei wählen.','Please choose a calendar file first.'));return}if(found.events.length&&plan.cells.length&&!await p.confirmDialog(t('Die bisherigen Stunden werden ersetzt. Fortfahren?','The present lessons are replaced. Continue?')))return;
  const free=COLORS.map(x=>x[0]).filter(c=>!plan.subjects.some(x=>x.color===c));planSend(p,{action:'timetable_import',id:plan.id,rotation:found.rotation,anchor:found.anchor,events:found.events,subjects:found.subjects.map((name,i)=>({name,color:free[i]||COLORS[i%COLORS.length][0]})),work:d.work?found.work:[]},{notice:t('Übernommen.','Done.'),after:()=>{done(r)();r.day=found.start>p.data.today?found.start:p.data.today}});
 },{name:t('Übernehmen','Bring In')});
 e.box.append(hint(p,t('Viele Hochschulen und Schulen bieten den Stundenplan als Kalenderdatei (.ics) an, zum Beispiel zum Abonnieren oder Exportieren. Lade sie herunter und wähle sie hier aus. Sie wird nur auf diesem Gerät gelesen.','Many universities and schools offer the timetable as a calendar file (.ics), for example to subscribe to or export. Download it and choose it here. It is only read on this device.')));
 const file=el(p,'input');file.type='file';file.accept='.ics,text/calendar';file.addEventListener('change',async ev=>{ev.stopPropagation();const x=file.files?.[0];if(!x)return;if(x.size>5e6){wrong(p,r,t('Die Datei ist zu groß.','The file is too large.'));return}const text=await x.text();if(records.get(p)!==r||r.form!==d)return;d.found=readCalendar(text,{today:p.data.today,zone:p.hass?.config?.time_zone});d.name=x.name;r.dirty=true;r.error=d.found?'':t('In dieser Datei wurde kein Unterricht gefunden.','No lessons were found in this file.');p.render()});e.box.append(m.field(t('Kalenderdatei','Calendar file'),file));
 if(found){e.box.append(own(el(p,'p',d.name,'care-hint')),el(p,'p',t('Gefunden: ','Found: ')+found.events.length+' '+t('Stunden pro Woche','lessons per week')+', '+found.subjects.length+' '+t('Fächer','subjects')+(found.rotation>1?', '+t('zwei Wochen im Wechsel','two weeks in turn'):''),'tt-found'));
  const list=el(p,'ul',null,'tt-strip');for(const x of found.events){const li=el(p,'li'),c=el(p,'span');li.append(own(el(p,'strong',dayLabel(p,plus('2024-01-01',x.day),'short'))),c);c.append(own(el(p,'span',x.name)),mixed(p,'small',[x.start+' – '+x.end,x.week>=0&&[t('Woche ','Week ')+weekLetter(x.week)],x.type&&[typeName(t,x.type)],x.room]));list.append(li)}e.box.append(list);
  if(found.work.length)e.box.append(...m.toggle('work',t('Auch Prüfungen und Abgaben übernehmen','Also bring in exams and deadlines')+' ('+found.work.length+')'));
  if(found.clash.length)e.box.append(mixed(p,'p',[[t('Liegt gleichzeitig mit etwas anderem und fehlt deshalb: ','Overlaps with something else and is therefore left out: ')],found.clash.join(', ')],'care-hint',''));if(found.odd)e.box.append(hint(p,t('Einzelne Termine, die sich nicht wiederholen, wurden nicht übernommen: ','Single dates that do not repeat were not brought in: ')+found.odd))}
 e.end(view);
}

// ---- copy, paste, print, bring along ---------------------------------------------------------------------------------------------------
function copyForm(p,t,r,plan,view){
 const d=r.form,m=fields(p,r,d,VIEW),people=p.data.people||[],e=editor(p,t,r,t('Plan kopieren','Copy the Plan'),()=>{if(!d.start){wrong(p,r,t('Bitte eintragen, ab wann der Plan gilt.','Please enter when the plan starts.'));return}planSend(p,{action:'timetable_copy',id:plan.id,person:d.person,name:d.name.trim(),start:d.start,end:d.end,anchor:monday(d.start)},{notice:t('Kopiert.','Copied.'),after:()=>{r.plan=p.data.timetables.at(-1).id;r.day=d.start;done(r)()}})},{name:t('Kopieren','Copy')});
 e.box.append(hint(p,t('Fächer, Zeiten und Stunden kommen mit, Änderungen für einzelne Tage nicht. Gut für das nächste Halbjahr oder ein Geschwisterkind.','Subjects, times and lessons come along, changes for single days do not. Good for the next term or a brother or sister.')),m.grid(m.field(t('Für wen?','Who is it for?'),names(m.select('person',[...people.map(x=>[x.id,x.name]),['',t('Nicht im Haushalt angelegt','Not a household member')]]))),m.field(t('Name (optional)','Name (optional)'),m.input('name','text',{maxLength:60})),m.field(t('Gilt ab','Valid from'),m.input('start','date',{required:true})),m.field(t('Gilt bis (optional)','Valid until (optional)'),m.input('end','date'))));e.end(view);
}
function pasteForm(p,t,r,plan,view){
 const d=r.form,m=fields(p,r,d,VIEW),found=readTable(d.text),list=lessons(plan);
 const e=editor(p,t,r,t('Tabelle einfügen','Paste a Table'),async()=>{
  if(!found){wrong(p,r,t('Darin wurde kein Unterricht gefunden.','No lessons were found in it.'));return}if(plan.cells.length&&!await p.confirmDialog(t('Die bisherigen Stunden werden ersetzt. Fortfahren?','The present lessons are replaced. Continue?')))return;
  let grid=null;if(found.timed&&d.times)grid=found.slots.map((x,i)=>({id:list[i]?.id||'n'+Math.random().toString(36).slice(2,12),kind:'lesson',title:'',...x}));else if(found.slots.length>list.length){grid=makeGrid({...guess(plan.grid),count:found.slots.length},plan.grid);if(!grid){wrong(p,r,t('Bitte prüfe die Zeiten.','Please check the times.'));return}}
  const slots=(grid||plan.grid).filter(x=>x.kind==='lesson'),days=[...new Set([...plan.days,...found.days])].sort(),free=COLORS.map(x=>x[0]).filter(c=>!plan.subjects.some(x=>x.color===c));
  if(grid&&!await planSend(p,{action:'timetable_grid',id:plan.id,grid}))return;const now=p.data.timetables.find(x=>x.id===plan.id);if(days.length!==plan.days.length&&!await planSend(p,{action:'timetable_edit',id:plan.id,version:now.version,days}))return;
  planSend(p,{action:'timetable_fill',id:plan.id,replace:true,subjects:found.subjects.map((name,i)=>({name,color:free[i]||COLORS[i%COLORS.length][0]})),cells:found.cells.map(x=>({name:x.name,day:x.day,slot:slots[x.row].id,room:x.room}))},{notice:t('Übernommen.','Done.'),after:done(r)});
 },{name:t('Übernehmen','Bring In')});
 e.box.append(hint(p,t('Kopiere die Tabelle aus Excel, Numbers oder einer Webseite und füge sie hier ein. Zeilen sind Stunden, Spalten sind Tage. Uhrzeiten und Wochentage dürfen dabei sein, ein Raum in Klammern auch.','Copy the table from Excel, Numbers or a web page and paste it here. Rows are lessons, columns are days. Times and days of the week may be included, and so may a room in brackets.')),m.field(t('Tabelle','Table'),(()=>{const a=own(m.area('text',{rows:8,maxLength:20000,placeholder:'\tMo\tDi\tMi\n08:00-08:45\tMathe (104)\tDeutsch\tSport'}));a.addEventListener('change',()=>p.render());return a})()));
 if(d.text.trim())e.box.append(found?el(p,'p',t('Gefunden: ','Found: ')+found.cells.length+' '+t('Stunden','lessons')+', '+found.subjects.length+' '+t('Fächer','subjects'),'tt-found'):hint(p,t('Darin wurde kein Unterricht gefunden.','No lessons were found in it.')));else e.box.append(foot(p,button(p,t('Prüfen','Check'),()=>p.render())));
 if(found?.timed)e.box.append(...m.toggle('times',t('Die Uhrzeiten aus der Tabelle übernehmen','Take over the times from the table')));if(found)e.box.append(own(el(p,'p',found.subjects.join(', '),'care-hint')));e.end(view);
}
async function areas(p,r){r.areas=[];if(p.data.preferences?.family_enabled!==true)return;try{const list=await p.request('private',{module:'family',action:'list'});r.areas=(list||[]).filter(x=>x.profile_type!=='pet'&&x.can_manage)}catch{}if(records.get(p)===r&&r.screen==='bring')p.render()}
function bringView(p,t,r,view){
 const box=section(p,t('Schuleinträge aus dem Familienbereich','School Entries from the Family Area'));if(!r.areas)areas(p,r);
 box.append(hint(p,t('Regelmäßiger Unterricht wird zu einem Stundenplan. Kommende Klassenarbeiten, Hausaufgaben, Elternabende und Schultermine kommen mit. Noten und Notizen bleiben privat, das Original bleibt, wie es ist.','Regular lessons become a timetable. Upcoming tests, homework, parent meetings and school dates come along. Grades and notes stay private, and the original stays as it is.')));
 for(const x of r.areas||[])box.append(row(p,[own(el(p,'strong',x.name)),el(p,'small',t('Danach sieht der ganze Haushalt diese Einträge.','After that the whole household sees these entries.'),'care-late')],[button(p,t('Übernehmen','Bring In'),async()=>{if(await p.confirmDialog(t('Diese privaten Schuleinträge für den ganzen Haushalt sichtbar machen?','Make these private school entries visible to the whole household?')+'\n'+x.name))planSend(p,{action:'timetable_family',ref:x.id,confirmation:'SHARE_WITH_HOUSEHOLD'},{notice:t('Übernommen.','Done.'),after:()=>{r.plan=p.data.timetables.at(-1).id;done(r)()}})},'active')]));
 if(!r.areas?.length)box.append(el(p,'p',t('Hier gibt es nichts zu übernehmen.','There is nothing to bring along here.'),'caption'));view.append(box);
}
function print(p,t,plan,start){
 const w=p.ownerDocument.defaultView.open('','_blank');if(!w){p.error=t('Drucken geht hier nicht. Bitte erlaube Fenster für diese Seite.','Printing does not work here. Please allow windows for this page.');p.render();return}
 w.opener=null;const doc=w.document,n=(tag,text='',at=null)=>{const x=doc.createElement(tag);x.textContent=text;at?.append(x);return x},columns=[0,1,2,3,4,5,6].filter(x=>plan.days.includes(x)),title=planName(p,t,plan)+(plan.name&&personName(p,plan)?' · '+plan.name:''),style=n('style','body{font:14px/1.4 system-ui,sans-serif;margin:24px;color:#2B2620}table{border-collapse:collapse;width:100%;margin:0 0 24px}th,td{border:1px solid #B9AE9C;padding:8px;text-align:left;vertical-align:top}small{display:block;color:#6B6157}h1{font-size:22px}h2{font-size:16px}@page{size:landscape}');
 doc.title=title;doc.head.append(style);n('h1',title,doc.body);const subjects=new Map(plan.subjects.map(x=>[x.id,x]));
 for(let k=0;k<plan.rotation;k++){if(plan.rotation>1)n('h2',t('Woche ','Week ')+weekLetter(k),doc.body);const tab=n('table','',doc.body),top=n('tr','',n('thead','',tab)),body=n('tbody','',tab);n('th','',top);for(const day of columns)n('th',dayLabel(p,plus('2024-01-01',day)),top);
  for(const slot of plan.grid){if(slot.kind==='break'&&!plan.show.breaks)continue;const tr=n('tr','',body),th=n('th',slot.kind==='break'?slot.title||t('Pause','Break'):slot.title||String(number(plan,slot.id)),tr);n('small',slot.start+' – '+slot.end,th);for(const day of columns){const x=cellAt(plan.cells,k,day,slot.id),s=x&&subjects.get(x.subject),td=n('td',s?.name||'',tr);if(s){const extra=[plan.show.rooms&&(x.room||s.room),plan.show.teachers&&(x.teacher||s.teacher),x.note].filter(Boolean).join(' · ');if(extra)n('small',extra,td)}}}}
 w.focus();w.print();
}

// ---- page ----------------------------------------------------------------------------------------------------------------------------------
function render(p,t,main){
 const r=record(p),view=el(p,'div',null,'care-view '+VIEW),intro=el(p,'div',null,'pageintro'),head=el(p,'div',null,'head'),copy=el(p,'div'),plans=p.data.timetables||[];copy.append(el(p,'h2',t('Schule & Uni','School & Uni')),el(p,'p',''));intro.append(copy,head);view.append(intro);main.append(view);
 if(p.timetableOpen!==undefined){if(p.timetableOpen&&!r.dirty)Object.assign(r,{plan:p.timetableOpen,day:'',screen:'',form:null});delete p.timetableOpen}
 const chosen=current(plans,p.data.today);let plan=plans.find(x=>x.id===r.plan)||chosen.find(x=>x.person&&x.person===p.data.self_person)||chosen[0]||null;if(plan&&r.plan!==plan.id){r.plan=plan.id;if(r.day&&(r.day<plan.start||plan.end&&r.day>plan.end))r.day=''}
 if(!r.mode)r.mode=(p.ownerDocument.defaultView.innerWidth||1000)<700?'day':'week';if(plan&&!r.day)r.day=upcoming(p,plan)?.date||(plan.start>p.data.today?plan.start:p.data.today);
 if(r.screen){
  if(['subjects','bring'].includes(r.screen))view.append(button(p,t('Zurück','Back'),()=>back(p,t,r),'cyc-back'));
  if(r.screen==='plan'){planForm(p,t,r,r.form.id?plan:null,view);return}if(r.screen==='bring'){bringView(p,t,r,view);return}
  const f=plan&&{change:changeForm,cell:cellForm,paint:paintView,subjects:subjectsView,subject:subjectForm,grid:gridForm,work:workForm,learn:learnForm,grade:gradeForm,calendar:calendarForm,copy:copyForm,paste:pasteForm}[r.screen];if(f){f(p,t,r,plan,view);return}r.screen='';
 }
 const add=cls=>{const b=button(p,t('+ Stundenplan','+ Timetable'),()=>show(p,r,'plan',planDraft(p,null)),cls);b.dataset.timetableAdd='';return b},edit=can(p,'timetable_edit');
 if(!plan){const empty=el(p,'section',null,'care-empty');empty.append(el(p,'h2',t('Noch kein Stundenplan','No timetable yet')),el(p,'p',t('Für Schule, Ausbildung und Studium: Stunden, Ausfälle, was mitkommt, Klassenarbeiten und Klausuren mit Lernplan und Noten.','For school, training and university: lessons, cancellations, what to pack, tests and exams with a study plan, and grades.')),edit?foot(p,add('active'),p.data.preferences?.family_enabled===true?button(p,t('Schuleinträge aus dem Familienbereich übernehmen','Bring School Entries from the Family Area Along'),()=>{r.areas=null;show(p,r,'bring')}):null):null);view.append(empty);return}
 if(edit){
  const go=r.view==='plan'?button(p,t('+ Änderung','+ Change'),()=>show(p,r,'change',changeDraft(p,plan,r.day)),'active'):r.view==='grades'&&plan.grades&&plan.subjects.length?button(p,t('+ Note','+ Grade'),()=>show(p,r,'grade',gradeDraft(p,plan)),'active'):button(p,t('+ Eintrag','+ Entry'),()=>show(p,r,'work',workDraft(p,plan)),'active');go.dataset.ttChange='';head.append(go);const extra=(name,ic,fn,cls='')=>{const b=icon(button(p,name,fn,cls),ic);b.dataset.pageMore='';head.append(b);return b};
  extra(t('Stunden eintragen','Fill In the Lessons'),'edit',()=>paintEdit(p,r,plan));extra(isStudy(plan)?t('Kurse','Courses'):t('Fächer','Subjects'),'list',()=>show(p,r,'subjects'));extra(t('Stunden und Pausen','Lessons and Breaks'),'clock',()=>show(p,r,'grid',{grid:structuredClone(plan.grid),times:guess(plan.grid),open:false}));extra(t('Angaben, Sichtbarkeit und Erinnerungen','Details, Visibility and Reminders'),'settings',()=>show(p,r,'plan',planDraft(p,plan)));
  extra(t('Kalenderdatei übernehmen','Bring In a Calendar File'),'import',()=>show(p,r,'calendar',{found:null,work:true}));extra(t('Tabelle einfügen','Paste a Table'),'import',()=>show(p,r,'paste',{text:'',times:true}));extra(t('Plan kopieren','Copy the Plan'),'copy',()=>show(p,r,'copy',{person:plan.person,name:plan.name,start:plan.end?plus(plan.end,1):p.data.today,end:''}));extra(t('Drucken','Print'),'print',()=>print(p,t,plan));extra(t('Weiterer Stundenplan','Another Timetable'),'add',()=>show(p,r,'plan',planDraft(p,null))).dataset.timetableAdd='';if(p.data.preferences?.family_enabled===true)extra(t('Schuleinträge aus dem Familienbereich','School Entries from the Family Area'),'export',()=>{r.areas=null;show(p,r,'bring')});
  extra(t('Stundenplan löschen','Delete Timetable'),'delete',async()=>{if(await p.confirmDialog(t('Diesen Stundenplan mit allen Stunden löschen?','Delete this timetable with all lessons?')+'\n'+planName(p,t,plan)+(plan.name?' · '+plan.name:'')))planSend(p,{action:'timetable_delete',id:plan.id,confirmation:'DELETE_TIMETABLE'},{notice:t('Gelöscht.','Deleted.'),after:()=>{r.plan='';r.day=''}})},'danger');
 }
 const choose=(name,list,text)=>{const nav=el(p,'div',null,'care-chips tt-pick');nav.setAttribute('role','group');nav.setAttribute('aria-label',name);for(const x of list){const b=button(p,'',()=>{r.plan=x.id;r.error='';if(r.day&&(r.day<x.start||x.end&&r.day>x.end))r.day='';p.render()});b.append(text===personText?planTitle(p,t,'span',x):mixed(p,'span',text(x)));b.dataset.ttPlan=x.id;b.setAttribute('aria-pressed',String(x===plan||text===personText&&x.person&&x.person===plan.person));nav.append(b)}return nav},personText=x=>planName(p,t,x),sameChild=plans.filter(x=>plan.person&&x.person===plan.person).sort((a,b)=>a.start.localeCompare(b.start));
 if(chosen.length>1)view.append(choose(t('Wessen Plan?','Whose plan?'),chosen,personText));
 if(sameChild.length>1)view.append(choose(t('Welcher Zeitraum?','Which period?'),sameChild,x=>[x.name,[x.end?t('bis ','until ')+dateOf(p,x.end):t('ab ','from ')+dateOf(p,x.start)]]));
 const facts=[plan.name,plan.start>p.data.today&&[t('ab ','from ')+dateOf(p,plan.start)],plan.end&&[t('bis ','until ')+dateOf(p,plan.end)]].filter(Boolean);if(facts.length&&sameChild.length<2)view.append(mixed(p,'p',facts,'tt-facts'));
 // A plan without grades shows the lessons. Going back to the first person opens the grades again.
 if(r.view==='grades'&&!plan.grades){r.view='plan';r.wanted='grades'}else if(r.wanted&&plan.grades){r.view=r.wanted;r.wanted=''}
 const tabs=el(p,'div',null,'segmented tt-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label',t('Bereich','Area'));for(const [id,name] of [['plan',t('Plan','Lessons')],['work',isStudy(plan)?t('Klausuren & Lernen','Exams & Study'):t('Arbeiten & Lernen','Tests & Study')],...(plan.grades?[['grades',t('Noten','Grades')]]:[])]){const b=button(p,name,()=>{r.view=id;r.wanted='';p.render()});b.dataset.ttTab=id;b.setAttribute('aria-pressed',String(r.view===id));b.classList.toggle('active',r.view===id);tabs.append(b)}view.append(tabs);
 if(r.view==='work'){workView(p,t,r,plan,view);return}if(r.view==='grades'){gradesView(p,t,r,plan,view);return}
 if(!plan.cells.length&&edit){const empty=el(p,'section',null,'care-empty');empty.append(el(p,'h2',t('Jetzt die Stunden eintragen','Now Fill In the Lessons')),el(p,'p',t('Wähle ein Fach und tippe auf die Stunden. Oder füge eine Tabelle ein, die du schon hast.','Choose a subject and tap the lessons. Or paste a table you already have.')),foot(p,button(p,t('Stunden eintragen','Fill In the Lessons'),()=>paintEdit(p,r,plan),'active'),button(p,t('Tabelle einfügen','Paste a Table'),()=>show(p,r,'paste',{text:'',times:true})),button(p,t('Kalenderdatei übernehmen','Bring In a Calendar File'),()=>show(p,r,'calendar',{found:null,work:true}))));view.append(empty)}
 const side=[nextCard(p,t,plan),workCard(p,t,r,plan),changeList(p,t,r,plan)].filter(Boolean),wrap=el(p,'div',null,'tt-columns'+(side.length?'':' is-single')),left=el(p,'div',null,'cyc-column');weekView(p,t,r,plan,left);wrap.append(left);if(side.length){const s=el(p,'div',null,'cyc-column');s.append(...side);wrap.append(s)}view.append(wrap);
 if(!running(plan,p.data.today)&&plan.end&&plan.end<p.data.today)view.append(hint(p,t('Dieser Plan ist abgelaufen. Kopiere ihn für den nächsten Zeitraum oder lösche ihn.','This plan has ended. Copy it for the next period or delete it.')));
}

/** Everything later-pages.js needs of this page. */
export const page={render,
 place:p=>{const r=records.get(p);return r?r.plan+r.screen+r.view:''},
 editing:p=>!!records.get(p)?.dirty,
 leave:(p,allowed)=>{const r=records.get(p);if(!r)return;if(!allowed||r.scope!==scopeOf(p)){records.delete(p);return}Object.assign(r,{screen:'',form:null,dirty:false,error:'',areas:null,day:''})}
};

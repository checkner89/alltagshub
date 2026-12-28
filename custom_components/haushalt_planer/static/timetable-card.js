// What every view of the timetables shares: names, colours, one school day as a list, and the cards for the start
// page, the wall display, the child view and tomorrow. The page itself is in timetable-ui.js.
import {el,button} from './wall-widgets.js?v=0.92.0-beta.11';
import {serverMessage} from './server-messages.js?v=0.92.0-beta.11';
import {uiLanguage} from './i18n.js?v=0.92.0-beta.11';
import {displayDate} from './design-system.js?v=0.92.0-beta.11';
import {DATE_KINDS,agenda,blocks,current,datesOn,dayView,daysTo,lastDay,nextDay,plus,running,weekday} from './timetable-days.js?v=0.92.0-beta.11';

export const timetableOn=p=>p.data?.preferences?.timetable_enabled===true&&!p.demoActive;
export const plansOf=p=>timetableOn(p)?p.data.timetables||[]:[];
export const livePlans=p=>current(plansOf(p),p.data.today).filter(x=>running(x,p.data.today)||x.start<=plus(p.data.today,14)&&x.start>p.data.today);
export const own=n=>{n.dataset.noI18n='';return n};
/** One line made of our own words and of names people typed. Our words are given as [text] and get translated, names stay as they are. */
export const mixed=(p,tag,parts,cls='',sep=' · ')=>{const n=el(p,tag,null,cls);parts.filter(Boolean).forEach((x,i)=>{if(i&&sep)n.append(sep);n.append(Array.isArray(x)?el(p,'span',x[0]):own(el(p,'span',x)))});return n};
/** A choice of names. Only the empty choice is ours. */
export const names=n=>{for(const o of (n.matches('select')?n:n.querySelector('select')).options)if(o.value)own(o);return n};
export const planTitle=(p,t,tag,plan)=>{const known=personName(p,plan)||plan.name;return known?own(el(p,tag,known)):el(p,tag,planName(p,t,plan))};
export const personName=(p,plan)=>plan.person_name||(p.data.people||[]).find(x=>x.id===plan.person)?.name||'';
export const planName=(p,t,plan)=>personName(p,plan)||plan.name||t('Stundenplan','Timetable');
export const nowAt=p=>{try{return new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:p.hass?.config?.time_zone||undefined}).format(new Date())}catch{return new Date().toTimeString().slice(0,5)}};
export const dayLabel=(p,day,style='long')=>{try{return new Intl.DateTimeFormat(uiLanguage(p.hass),{weekday:style,timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'))}catch{return displayDate(day)}};
/** A date the way people say it: with the weekday, and with the year only when it is another one. */
export const dateOf=(p,day,weekday='')=>{try{return new Intl.DateTimeFormat(uiLanguage(p.hass),{...(weekday?{weekday}:{}),day:'numeric',month:weekday==='long'?'long':'short',...(day.slice(0,4)!==String(p.data.today).slice(0,4)?{year:'numeric'}:{}),timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'))}catch{return displayDate(day)}};
export const when=(p,t,day)=>day===p.data.today?t('Heute','Today'):day===plus(p.data.today,1)?t('Morgen','Tomorrow'):dayLabel(p,day);
export const weekLetter=n=>'ABCD'[n]||'';
export const span=x=>x.start?x.start+(x.end?' – '+x.end:''):'';
export const shortOf=x=>x.short||(x.name.length<=5?x.name:x.name.slice(0,3));
export const isStudy=plan=>plan?.type==='study';
export const LESSON_TYPES=[['lecture','Vorlesung','Lecture'],['exercise','Übung','Exercise'],['seminar','Seminar','Seminar'],['tutorial','Tutorium','Tutorial'],['lab','Praktikum','Lab'],['project','Projekt','Project'],['other','Sonstiges','Other']];
export const typeName=(t,type)=>{const x=LESSON_TYPES.find(y=>y[0]===type);return x?t(x[1],x[2]):''};
export const WORK_KINDS=[['exam','Klassenarbeit oder Klausur','Exam'],['test','Test','Test'],['oral','Mündliche Prüfung','Oral exam'],['talk','Referat','Presentation'],['homework','Hausaufgabe','Homework'],['deadline','Abgabe','Deadline'],['parents','Elternabend','Parents’ evening'],['trip','Ausflug','School trip'],['project','Projekt','Project'],['other','Termin','Date']];
export const kindName=(t,plan,kind)=>kind==='exam'?isStudy(plan)?t('Klausur','Exam'):t('Klassenarbeit','Class test'):(x=>x?t(x[1],x[2]):'')(WORK_KINDS.find(x=>x[0]===kind));
export const subjectOf=(plan,id)=>plan.subjects.find(x=>x.id===id);
export const workName=(plan,x)=>[subjectOf(plan,x.subject)?.name,x.title].filter(Boolean).join(': ');
/** What an entry is called: what somebody typed, and otherwise its kind. A parents' evening needs no name of its own. */
export const workTitle=(t,plan,x)=>workName(plan,x)||kindName(t,plan,x.kind);
export const titleNode=(p,t,tag,plan,x)=>{const n=el(p,tag,workTitle(t,plan,x));return workName(plan,x)?own(n):n};
/** Who stands in for whom, in parts for mixed(). */
export const coverParts=(t,x)=>x.cover?[[t('Vertretung:','Substitute:')],' ',x.cover,...(x.instead?[' ',[t('für','for')],' ',x.instead]:[])]:null;
const coverLine=(p,t,x)=>{const parts=coverParts(t,x);return parts?mixed(p,'small',parts,'tt-cover',''):null};
/** What is different about a lesson, in one word. */
export const stateText=(t,x)=>x.state==='cancelled'?t('Entfällt','Cancelled'):x.cover?t('Vertretung','Substitute'):t('Geändert','Changed');
export const datesText=(p,x)=>dateOf(p,x.date,'short')+(x.until?' – '+dateOf(p,x.until,'short'):'');
export const inDays=(p,t,day)=>{const n=daysTo(day,p.data.today);return n===0?t('Heute','Today'):n===1?t('Morgen','Tomorrow'):n===-1?t('Gestern','Yesterday'):n>0?t('in ','in ')+n+' '+t('Tagen','days'):t('vor ','')+-n+' '+t('Tagen','days ago')};
/** What a day without lessons is called. Empty for a normal school day. */
export const restText=(t,view,plan=null)=>isStudy(plan)&&!view.title&&['none','free'].includes(view.state)?t('Keine Veranstaltungen','No classes'):view.state==='holiday'?view.title||t('Ferien','Holidays'):view.state==='free'?view.title||t('Kein Unterricht','No school'):view.state==='none'?t('Kein Unterricht','No school'):view.state==='outside'?t('Der Plan gilt an diesem Tag nicht.','The plan does not apply on this day.'):'';

/** One change. The page keeps its place and shows a problem in plain words. */
export async function planSend(p,payload,{notice='',after=null,extra={}}={}){
 if(p.busy)return false;let done=false;p.busy=true;p.error='';p.notice='';
 try{p.data=await p.request('change',{...payload,...extra});p.notice=notice;done=true;after?.()}
 catch(e){p.error=serverMessage(p,e)}
 finally{p.busy=false;p.render()}
 return done;
}

const details=(x,show)=>[show.rooms!==false&&x.room,show.teachers&&!x.cover&&x.teacher].filter(Boolean);
/** The lessons of one day, double lessons as one line. action(block) may add a button. */
export function lessonList(p,t,plan,view,options={}){
 const {action=null,limit=0,now=''}=options;
 const list=el(p,'ul',null,'tt-list'),rows=blocks(plan,view),show=plan.show||{};
 for(const x of limit?rows.slice(0,limit):rows){
  const row=el(p,'li',null,'tt-lesson'+(x.state?' is-'+x.state:'')+(now&&x.state!=='cancelled'&&x.start<=now&&now<x.end?' is-now':'')+(now&&x.end<=now?' is-past':'')),time=el(p,'time',show.times===false?'':x.start,'tt-time'),dot=el(p,'span',null,'tt-dot'),copy=el(p,'span',null,'tt-copy'),name=own(el(p,'strong',x.name)),facts=[x.type&&[typeName(t,x.type)],...details(x,show)].filter(Boolean);
  row.dataset.color=x.color;row.dataset.ttLesson=x.slot;time.dateTime=x.start;if(show.times!==false)time.append(el(p,'small',x.end));dot.setAttribute('aria-hidden','true');copy.append(name);
  if(facts.length)copy.append(mixed(p,'small',facts));const cover=coverLine(p,t,x);if(cover)copy.append(cover);
  if(x.state&&!cover)copy.append(el(p,'em',stateText(t,x),'tt-flag'));if(x.note)copy.append(own(el(p,'small',x.note)));
  if(x.link&&options.links!==false&&x.state!=='cancelled'){const a=el(p,'a',t('Online teilnehmen','Join Online'),'tt-link');a.href=x.link;a.target='_blank';a.rel='noopener noreferrer';copy.append(a)}
  row.append(time,dot,copy);const extra=action?.(x);if(extra)row.append(extra);list.append(row);
 }
 if(limit&&rows.length>limit)list.append(el(p,'li','+ '+(rows.length-limit)+' '+t('weitere','more'),'tt-more'));
 return list;
}
export function bringLine(p,t,view){if(!view.bring.length)return null;const n=el(p,'p',null,'tt-bring');n.append(el(p,'span',t('Mitnehmen','Take Along')),own(el(p,'strong',view.bring.join(', '))));return n}
/** A day with everything that matters on it, for cards that show one child at a time. */
export function dayBody(p,t,plan,view,options={}){
 const out=[],rest=restText(t,view,plan);
 if(view.state==='event'){const n=el(p,'p',null,'tt-event');n.append(own(el(p,'strong',view.title)));if(span(view))n.append(el(p,'span',span(view)));out.push(n)}
 else if(rest){const n=el(p,'p',rest,'tt-rest');if(view.title)own(n);out.push(n)}
 if(view.note)out.push(own(el(p,'p',view.note,'tt-note')));if(view.items.length)out.push(lessonList(p,t,plan,view,options));const bring=bringLine(p,t,view);if(bring)out.push(bring);return out;
}
/** Exams and school dates of one day. They stand above the lessons and do not take their place. */
export function dateLines(p,t,plan,day,action=null){
 const found=datesOn(plan,day);if(!found.length)return null;const list=el(p,'ul',null,'tt-list tt-dates');
 for(const x of found){
  const row=el(p,'li',null,'tt-lesson'),dot=el(p,'span',null,'tt-dot'),copy=el(p,'span',null,'tt-copy');row.dataset.color=subjectOf(plan,x.subject)?.color||'slate';dot.setAttribute('aria-hidden','true');
  copy.append(titleNode(p,t,'strong',plan,x),mixed(p,'small',[workName(plan,x)&&[kindName(t,plan,x.kind)],span(x),x.until&&[t('bis ','until ')+dateOf(p,x.until,'short')],plan.show?.rooms!==false&&x.room]));if(x.note)copy.append(own(el(p,'small',x.note)));
  row.append(dot,copy);const extra=action?.(x);if(extra)row.append(extra);list.append(row);
 }
 return list;
}
/** What is coming up: exams and homework, and what is to be studied today. tick may be left out on a shared screen. */
export function workLines(p,t,plan,{days=14,limit=3,tick=false}={}){
 const a=agenda(plan,p.data.today),next=[...a.late.filter(x=>x.kind==='homework'||x.kind==='deadline'),...a.next.filter(x=>daysTo(x.date,p.data.today)<=days)],list=el(p,'ul',null,'tt-list tt-work');if(!next.length&&!a.study.length)return null;
 const line=(color,name,small,done,ours=false)=>{const row=el(p,'li',null,'tt-lesson'),dot=el(p,'span',null,'tt-dot'),copy=el(p,'span',null,'tt-copy');row.dataset.color=color||'slate';dot.setAttribute('aria-hidden','true');copy.append(ours?el(p,'strong',name):own(el(p,'strong',name)),small);
  if(done){const b=button(p,'',done,'tt-tick');b.setAttribute('role','checkbox');b.setAttribute('aria-checked','false');b.setAttribute('aria-label',t('Erledigt: ','Done: ')+name);row.append(b,copy)}else row.append(dot,copy);list.append(row)};
 const send=(x,step)=>()=>planSend(p,{action:'timetable_work_done',id:plan.id,work_id:x.id,...(step?{step_id:step.id}:{}),done:true});
 for(const {work,step} of a.study.slice(0,limit)){const s=el(p,'small');s.append(el(p,'span',t('Heute lernen','To Study Today')),own(el(p,'span',' · '+workName(plan,work))));if(step.minutes)s.append(own(el(p,'span',' · '+step.minutes+' min')));line(subjectOf(plan,work.subject)?.color,step.text,s,tick&&send(work,step))}
 for(const x of next.slice(0,limit)){
  const named=workName(plan,x),dated=DATE_KINDS.includes(x.kind),going=x.until&&x.date<p.data.today,facts=[named&&[kindName(t,plan,x.kind)],[going?t('bis ','until ')+dateOf(p,x.until,'short'):inDays(p,t,x.date)],dated&&span(x),dated&&plan.show?.rooms!==false&&x.room];
  line(subjectOf(plan,x.subject)?.color,workTitle(t,plan,x),mixed(p,'small',facts),tick&&['homework','deadline'].includes(x.kind)&&send(x),!named);
 }
 return list;
}
/** Today until school is out, then the next day that brings something. */
export const upcoming=(p,plan)=>nextDay(plan,p.data.today,nowAt(p),p.data.free_days);
export const liveNow=(p,view)=>view.date===p.data.today?nowAt(p):'';

// ---- start page ----------------------------------------------------------------------------------------------------
export function timetableCard(p,t,size,s,{metric,empty,button:btn}){
 const plans=livePlans(p).filter(x=>!s.plan||x.id===s.plan||x.person&&x.person===plansOf(p).find(y=>y.id===s.plan)?.person),go=id=>{if(p.busy||p.activeDialog)return;p.timetableOpen=id||'';p.tab='timetable';p.render()};
 if(!plans.length)return [empty(t('Noch kein Stundenplan','No timetable yet')),btn(t('Anlegen','Add'),()=>go())];
 const days=plans.map(plan=>({plan,view:upcoming(p,plan)})).sort((a,b)=>(a.view?.date||'9').localeCompare(b.view?.date||'9'));
 if(size==='s'){const first=days[0];return [metric(first.view?.start||'–',first.view?when(p,t,first.view.date)+' · '+planName(p,t,first.plan):t('Nichts geplant','Nothing planned'))]}
 const box=el(p,'div',null,'tt-card'),full=size!=='m'||plans.length===1;
 if(s.range==='week'&&plans.length){for(const {plan} of days.slice(0,size==='m'?1:3)){box.append(cardHead(p,t,plan,null,plans.length>1,go),weekStrip(p,t,plan))}return [box]}
 for(const {plan,view} of days){
  const one=el(p,'div',null,'tt-child');one.append(cardHead(p,t,plan,view,true,go));
  if(!view)one.append(el(p,'p',restText(t,dayView(plan,p.data.today,p.data.free_days))||t('Nichts geplant','Nothing planned'),'tt-rest'));
  else if(full)one.append(...dayBody(p,t,plan,view,{limit:size==='m'?5:0,now:liveNow(p,view)}));
  else{if(view.state==='event')one.append(own(el(p,'p',view.title,'tt-rest')));const bring=bringLine(p,t,view);if(bring)one.append(bring)}
  const work=workLines(p,t,plan,{limit:size==='l'?4:2,days:size==='l'?14:7,tick:true});if(work)one.append(work);box.append(one);
 }
 return [box];
}
function cardHead(p,t,plan,view,named,go){
 const head=el(p,'div',null,'tt-card-head'),b=button(p,'',()=>go(plan.id),'tt-card-name');b.append(named||!plan.name?planTitle(p,t,'strong',plan):own(el(p,'strong',plan.name)));head.append(b);
 if(view){const at=el(p,'span',null,'tt-card-when');at.append(el(p,'span',when(p,t,view.date)));if(span(view))at.append(' ',el(p,'span',span(view)));head.append(at)}return head;
}
/** The coming days as one line each: how long school lasts and what has to be packed. */
export function weekStrip(p,t,plan,count=5){
 const list=el(p,'ul',null,'tt-strip');let shown=0;
 for(let n=0;n<14&&shown<count;n++){const day=plus(p.data.today,n),view=dayView(plan,day,p.data.free_days),due=datesOn(plan,day);if(['none','outside'].includes(view.state)&&!due.length)continue;shown++;
  const row=el(p,'li'),what=el(p,'span');row.append(own(el(p,'strong',dayLabel(p,day,'short'))),what);what.append(el(p,'span',view.state==='event'?view.title:restText(t,view,plan)||span(view)));for(const x of due)what.append(mixed(p,'small',[[kindName(t,plan,x.kind)],workName(plan,x)],'',': '));if(view.bring.length)what.append(own(el(p,'small',view.bring.join(', '))));if(view.changed&&view.state!=='event'&&!restText(t,view,plan))row.append(el(p,'em',t('Geändert','Changed'),'tt-flag'));list.append(row)}
 if(!shown)list.append(el(p,'li',t('Nichts geplant','Nothing planned'),'tt-rest'));return list;
}

// ---- tomorrow at a glance --------------------------------------------------------------------------------------------
export const schoolTomorrow=(p,t,options)=>schoolDay(p,t,plus(p.data.today,1),options);
export function schoolDay(p,t,day,{people=null}={}){
 const out=[];
 for(const plan of current(plansOf(p),day)){if(people&&plan.person&&!people.includes(plan.person))continue;const view=dayView(plan,day,p.data.free_days),due=(plan.work||[]).filter(x=>!x.done&&x.date<=day&&day<=lastDay(x)).map(x=>[kindName(t,plan,x.kind),workName(plan,x)].filter(Boolean).join(': ')+(DATE_KINDS.includes(x.kind)&&x.start?', '+span(x):''));if(['none','outside'].includes(view.state)&&!due.length)continue;
  out.push({name:planName(p,t,plan),title:isStudy(plan)?t('Uni','University'):t('Schule','School'),due,text:view.state==='event'?[view.title,span(view)].filter(Boolean).join(', '):view.state==='outside'?'':restText(t,view,plan)||span(view),bring:view.bring,changed:view.items.filter(x=>x.state).map(x=>x.name+': '+stateText(t,x))})}
 return out;
}

// ---- wall display ------------------------------------------------------------------------------------------------------
/** One column per child. In the evening the next day is what counts, so it is shown by itself. */
export function timetableWall(p,t,{people=null,evening=false,week=false}={}){
 const card=el(p,'div',null,'wall-card tt-wall'),plans=livePlans(p).filter(x=>x.wall!==false&&(!people||!x.person||people.includes(x.person)));card.append(el(p,'div',t('Stundenplan','Timetable'),'wall-card-title'));
 const cols=el(p,'div',null,'tt-wall-children'),clock=evening?'23:59':nowAt(p);
 for(const plan of plans){const view=nextDay(plan,p.data.today,clock,p.data.free_days),one=el(p,'div',null,'tt-child'),head=el(p,'div',null,'tt-card-head');head.append(planTitle(p,t,'strong',plan));
  if(week){one.append(head,weekStrip(p,t,plan));cols.append(one);continue}
  if(view)head.append(el(p,'span',when(p,t,view.date),'tt-card-when'));one.append(head,...(view?dayBody(p,t,plan,view,{now:liveNow(p,view),links:false}):[el(p,'p',t('Nichts geplant','Nothing planned'),'tt-rest')]));const work=workLines(p,t,plan,{limit:2,days:7});if(work)one.append(work);cols.append(one)}
 if(plans.length>1)card.classList.add('is-wide');card.append(plans.length?cols:el(p,'div',t('Noch kein Stundenplan','No timetable yet'),'wall-empty'));return card;
}

// ---- family calendar ---------------------------------------------------------------------------------------------------
/** Closing days, special days, exams and school dates of all plans, the same one for several children only once. */
export function schoolEntries(p,t,from,to){
 const found=new Map();
 const add=(plan,key,entry)=>{const at=found.get(key);if(at){if(!at.plans.includes(plan))at.plans.push(plan)}else found.set(key,{...entry,plans:[plan]})};
 for(const plan of plansOf(p)){
  if(plan.show?.family===false||plan.start>to||plan.end&&plan.end<from)continue;
  for(const x of plan.changes)if(['free','event'].includes(x.kind)&&x.date<=to&&lastDay(x)>=from)add(plan,[x.kind,x.date,x.until,x.title,x.start].join('|'),{kind:x.kind,date:x.date,until:lastDay(x),title:x.title,start:x.start,end:x.end,room:'',note:x.note,named:!!x.title});
  for(const x of plan.work||[])if(!x.done&&!['homework','deadline'].includes(x.kind)&&x.date<=to&&lastDay(x)>=from)add(plan,x.id,{kind:x.kind,date:x.date,until:lastDay(x),title:workName(plan,x),start:x.start,end:x.end,room:x.room,note:x.note,named:!!workName(plan,x)});
 }
 return [...found.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start));
}
export const schoolLabel=(t,x)=>x.kind==='free'?isStudy(x.plans[0])?t('Vorlesungsfrei','No lectures'):t('Schulfrei','No school'):x.kind==='event'?t('Besonderer Tag','Special day'):kindName(t,x.plans[0],x.kind);

// ---- child view --------------------------------------------------------------------------------------------------------
export function timetableChild(p,t){
 const main=p.shadowRoot?.querySelector('main.child-dashboard');if(!main||p.data?.access?.role!=='child'||main.querySelector('.child-school'))return;
 for(const plan of livePlans(p)){
  const view=upcoming(p,plan),work=workLines(p,t,plan,{limit:5,tick:p.accessAllowed?p.accessAllowed('timetable_work_done')!==false:true});if(!view&&!work)continue;const box=el(p,'section',null,'child-week-card child-school'),head=el(p,'div',null,'tt-card-head'),can=plan.self_edit&&view?.state==='school'&&(p.accessAllowed?p.accessAllowed('timetable_change')!==false:true);
  head.append(el(p,'h2',isStudy(plan)?t('Uni','University'):t('Schule','School')));if(view)head.append(el(p,'span',when(p,t,view.date)+(span(view)?' · '+span(view):''),'tt-card-when'));box.append(head);if(view)box.append(...dayBody(p,t,plan,view,{now:liveNow(p,view),action:can?x=>childButton(p,t,plan,view,x):null}));
  if(work)box.append(el(p,'h3',t('Steht an','Coming Up')),work);if(plan.self_edit)box.append(childWork(p,t,plan));
  (main.querySelector('.child-hero')||main.firstElementChild)?.after(box);
 }
}
const drafts=new WeakMap();
/** Homework in two fields, so that a child can note it down right after school. */
function childWork(p,t,plan){
 const all=drafts.get(p)||drafts.set(p,new Map()).get(p),d=all.get(plan.id)||all.set(plan.id,{open:false,subject:'',title:'',date:plus(p.data.today,1)}).get(plan.id),box=el(p,'details',null,'tt-homework');box.open=d.open;box.addEventListener('toggle',()=>{d.open=box.open});box.append(el(p,'summary',t('Hausaufgabe eintragen','Add Homework')));
 const field=(name,node,key)=>{const l=el(p,'label',name);node.value=d[key];for(const type of ['input','change'])node.addEventListener(type,e=>{e.stopPropagation();d[key]=node.value});l.append(node);return l},subject=el(p,'select'),title=el(p,'input'),date=el(p,'input');for(const [v,n] of [['',t('Fach wählen','Choose a subject')],...plan.subjects.map(x=>[x.id,x.name])]){const o=el(p,'option',n);o.value=v;subject.append(o)}names(subject);title.maxLength=120;date.type='date';
 box.append(field(t('Fach','Subject'),subject,'subject'),field(t('Was ist zu tun?','What is to be done?'),title,'title'),field(t('Bis wann?','By when?'),date,'date'),button(p,t('Speichern','Save'),()=>{if(!d.title.trim()&&!d.subject||!d.date)return;planSend(p,{action:'timetable_work',id:plan.id,work:{kind:'homework',subject:d.subject,title:d.title.trim(),date:d.date}},{after:()=>all.delete(plan.id)})},'active'));return box;
}
function childButton(p,t,plan,view,x){
 const off=x.state==='cancelled',entry=off&&plan.changes.filter(c=>c.date===view.date&&x.slots.includes(c.slot)),b=button(p,off?t('Findet statt','Takes Place'):t('Entfällt','Cancelled'),async()=>{
  if(p.busy)return;if(!off&&!await p.confirmDialog(t('Fällt diese Stunde aus?','Is this lesson cancelled?')+'\n'+x.name+' · '+x.start))return;
  for(const slot of x.slots){const done=off?await planSend(p,{action:'timetable_change_delete',id:plan.id,change_id:entry.find(c=>c.slot===slot)?.id}):await planSend(p,{action:'timetable_change',id:plan.id,change:{date:view.date,kind:'cancelled',slot}});if(!done)return}
 });b.setAttribute('aria-label',b.textContent+': '+x.name);return b;
}
export {weekday};

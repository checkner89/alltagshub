// Who works from home on which day: the usual days, a new choice every week and single weeks that differ.
// Time off is entered here too: at home (no work, tasks go on) or away (nothing is planned for the person).
// Everybody taps their own days, administrators those of others as well. The server plans with it and checks every change.
import {el,button} from './wall-widgets.js?v=0.92.0-beta.10';
import {paintAvatar} from './person-photo.js?v=0.92.0-beta.10';
import {displayDate} from './design-system.js?v=0.92.0-beta.10';
import {uiLanguage} from './i18n.js?v=0.92.0-beta.10';
import {serverMessage} from './server-messages.js?v=0.92.0-beta.10';
import {scopeOf} from './own-page.js?v=0.92.0-beta.10';
import {openSetting} from './settings-guide.js?v=0.92.0-beta.10';
import {fields,foot,hint,label,problem,row,section} from './page-kit.js?v=0.92.0-beta.10';
import {isoWeek,monday,plus} from './timetable-days.js?v=0.92.0-beta.10';
import {canPrefer,homeDays,timeOff,usesHome as uses} from './homeoffice-days.js?v=0.92.0-beta.10';
import {wellAgain} from './task-help.js?v=0.92.0-beta.10';
import {dateOf,dayLabel,own,planSend} from './timetable-card.js?v=0.92.0-beta.10';

const records=new WeakMap(),VIEW='homeoffice-view',WEEK=[0,1,2,3,4,5,6],AHEAD=26;
const record=p=>{let r=records.get(p);if(!r||r.scope!==scopeOf(p)){r={scope:scopeOf(p),week:'',screen:'',form:null,dirty:false,error:'',taps:new Map(),timer:0,extra:''};records.set(p,r)}return r};
const admin=p=>!!p.hass?.user?.is_admin,mine=(p,x)=>x.id===p.data.self_person,may=(p,x)=>(admin(p)||mine(p,x))&&(typeof p.accessAllowed!=='function'||p.accessAllowed('homeoffice_set')!==false);
const dayNames=(p,days)=>days.map(n=>dayLabel(p,plus('2024-01-01',n),'short')).join(', ');
const span=(p,a,b)=>{try{return new Intl.DateTimeFormat(uiLanguage(p.hass),{day:'numeric',month:'short',timeZone:'UTC'}).formatRange(new Date(a+'T12:00:00Z'),new Date(b+'T12:00:00Z'))}catch{return displayDate(a)+' – '+displayDate(b)}};
const same=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));

// ---- saving: several quick taps become one change ------------------------------------------------------------------------
const key=(who,week)=>who+'|'+week,daysOf=(r,x,week)=>r.taps.get(key(x.id,week))||homeDays(x,week);
async function flush(p,t,r){
 clearTimeout(r.timer);r.timer=0;if(!r.taps.size)return;if(p.busy){r.timer=setTimeout(()=>flush(p,t,r),400);return}
 const [k,days]=[...r.taps][0],[who,week]=k.split('|'),before=new Map((p.data.rows||[]).map(x=>[x.id,x.person]));p.busy=true;r.error='';
 try{
  const data=await p.request('change',{action:'homeoffice_set',person:who,week,days});p.data=data;if(r.taps.get(k)===days)r.taps.delete(k);
  const moved=(data.rows||[]).some(x=>before.get(x.id)!==x.person);p.notice=moved?t('Gespeichert. Offene Aufgaben dieser Woche sind neu verteilt.','Saved. Open tasks of this week are shared out again.'):'';
 }catch(e){r.taps.delete(k);r.error=serverMessage(p,e)}finally{p.busy=false}
 if(p.tab==='homeoffice')p.render();if(r.taps.size)r.timer=setTimeout(()=>flush(p,t,r),0);
}
function tap(p,t,r,x,week,n){
 const now=daysOf(r,x,week),next=now.includes(n)?now.filter(d=>d!==n):[...now,n].sort();r.taps.set(key(x.id,week),next);clearTimeout(r.timer);r.timer=setTimeout(()=>flush(p,t,r),700);
 p.render();p.shadowRoot.querySelector('[data-home-day="'+x.id+'|'+n+'"]')?.focus({preventScroll:true});
}

// ---- week ------------------------------------------------------------------------------------------------------------------
const family=p=>p.data.preferences?.vacations||[];
const offDays=(p,x,week)=>WEEK.map(n=>timeOff(x,plus(week,n),family(p)));
const KIND={away:['Verreist','Away'],sick:['Krank','Ill'],home:['Frei, zu Hause','Off, at home']};
function state(p,t,r,x,week){
 const off=offDays(p,x,week),days=daysOf(r,x,week).filter(n=>!off[n]),usual=x.homeoffice_mode==='weekly'?null:x.homeoffice||[],entered=x.homeoffice_weeks?.[week]!==undefined||r.taps.has(key(x.id,week)),line=el(p,'small',null,'ho-state');
 if(!usual&&!entered)line.append(el(p,'span',t('Noch nicht eingetragen','Not entered yet')));
 else if(!days.length&&off.some(Boolean));
 else if(!days.length)line.append(el(p,'span',t('Nicht im Homeoffice','Not working from home')));
 else line.append(own(el(p,'span',dayNames(p,days))));
 if(usual&&entered&&!same(daysOf(r,x,week),usual))line.append(...(line.childNodes.length?[el(p,'span',' · ')]:[]),el(p,'span',t('anders als sonst','different from usual')));
 for(const kind of ['home','sick','away']){const list=WEEK.filter(n=>off[n]===kind);if(!list.length)continue;if(line.childNodes.length)line.append(el(p,'span',' · '));line.append(el(p,'span',t(...KIND[kind])));if(list.length<7)line.append(el(p,'span',': '),own(el(p,'span',dayNames(p,list))))}
 return {line,changed:!!usual&&entered&&!same(daysOf(r,x,week),usual)};
}
function weekCard(p,t,r,people){
 const now=monday(p.data.today),week=r.week,box=el(p,'section',null,'care-section ho-week'),bar=el(p,'div',null,'tt-bar'),copy=el(p,'div',null,'tt-title');
 const step=(n,name,sign)=>{const b=label(button(p,sign,()=>{r.week=plus(week,n*7);p.render();p.shadowRoot.querySelector('[data-home-step="'+n+'"]:not(:disabled)')?.focus({preventScroll:true})},'tt-step'),name);b.dataset.homeStep=String(n);b.disabled=n<0?week<=now:week>=plus(now,AHEAD*7);return b};
 const near=week===now?t('Diese Woche','This Week'):week===plus(now,7)?t('Nächste Woche','Next Week'):'',small=el(p,'small');if(near)small.append(el(p,'span',near),el(p,'span',' · '));small.append(el(p,'span',t('KW ','Week ')+isoWeek(week)));
 copy.append(own(el(p,'h2',span(p,week,plus(week,6)))),small);bar.append(step(-1,t('Vorherige Woche','Previous Week'),'‹'),copy,step(1,t('Nächste Woche','Next Week'),'›'));box.append(bar);
 for(const x of people){
  const line=el(p,'div',null,'ho-person'),who=el(p,'div',null,'ho-who'),avatar=el(p,'span',String(x.name||'?').trim().charAt(0).toLocaleUpperCase(),'studio-avatar'),name=el(p,'div',null,'care-copy'),s=state(p,t,r,x,week),days=daysOf(r,x,week),off=offDays(p,x,week),edit=may(p,x);avatar.setAttribute('aria-hidden','true');paintAvatar(p,avatar,x);name.append(own(el(p,'strong',x.name)),s.line);who.append(avatar,name);
  if(edit&&s.changed){const undo=label(button(p,t('Wie immer','As Usual'),()=>{r.taps.delete(key(x.id,week));planSend(p,{action:'homeoffice_set',person:x.id,week,days:null})},'ho-undo'),t('Wie immer: ','As usual: ')+x.name);who.append(undo)}
  const group=el(p,'div',null,'tt-days');group.setAttribute('role','group');group.setAttribute('aria-label',t('Homeoffice: ','Working from home: ')+x.name);
  for(const n of WEEK){
   const date=plus(week,n),on=!off[n]&&days.includes(n),b=button(p,'',()=>tap(p,t,r,x,week,n));b.append(own(el(p,'span',dayLabel(p,date,'short'))),own(el(p,'strong',String(Number(date.slice(8))))));b.dataset.homeDay=x.id+'|'+n;b.setAttribute('aria-pressed',String(on));b.disabled=!edit||date<p.data.today||!!off[n];if(off[n])b.dataset.off=off[n];if(date===p.data.today)b.setAttribute('aria-current','date');
   label(b,dateOf(p,date,'long')+(off[n]?', '+t(...KIND[off[n]]):''));group.append(b);
  }
  line.append(who,group);box.append(line);
 }
 box.append(hint(p,t('Tippe auf die Tage, an denen jemand zu Hause arbeitet.','Tap the days somebody works from home.')));return box;
}

// ---- time off ----------------------------------------------------------------------------------------------------------------
const periods=x=>[['away',x.absences],['sick',x.sick],['home',x.leave]].flatMap(([kind,rows])=>(rows||[]).map(y=>({kind,start:y.start,end:y.end})));
const leave=(p,r,x,old,kind='home')=>{const today=p.data.today;Object.assign(r,{screen:'leave',dirty:false,error:'',form:{people:x?[x.id]:[],old:old||null,kind:old?.kind||kind,start:old?.start||today,end:old?.end||today}});p.render()};
function leaveCard(p,t,r){
 const all=p.data.people||[],self=all.find(x=>mine(p,x)),who=admin(p)?all:self&&may(p,self)?[self]:[],today=p.data.today,box=section(p,t('Urlaub und krank','Time Off and Sick Days'));
 const rows=[...family(p).map(y=>({...y,kind:'away'})),...all.flatMap(x=>periods(x).map(y=>({...y,x})))].filter(y=>y.end>=today).sort((a,b)=>a.start.localeCompare(b.start)||a.end.localeCompare(b.end));
 for(const y of rows.slice(0,20)){
  const small=el(p,'small');small.append(own(el(p,'span',y.start===y.end?displayDate(y.start):span(p,y.start,y.end))),el(p,'span',' · '),el(p,'span',t(...KIND[y.kind])));
  const b=y.x&&may(p,y.x)?label(button(p,t('Ändern','Change'),()=>leave(p,r,y.x,{kind:y.kind,start:y.start,end:y.end})),t('Urlaub ändern: ','Change time off: ')+y.x.name):null;if(b)b.dataset.homeLeave=y.x.id;
  const well=b&&y.kind==='sick'&&y.start<=today?label(button(p,t('Wieder gesund','Well Again'),()=>save(p,r,wellAgain(y.x.id,y,today),t('Schön, dass es wieder geht. Neue Aufgaben kommen wieder dazu.','Good to have you back. New tasks come in again.'))),t('Wieder gesund: ','Well again: ')+y.x.name):null;if(well)well.dataset.homeWell=y.x.id;
  // Away with a night in between and no trip yet: the packing list is one tap away.
  const trip=y.x&&(typeof p.accessAllowed!=='function'||p.accessAllowed('trip_save')!==false)&&rows.find(z=>z.x&&z.kind==='away'&&z.start===y.start&&z.end===y.end)===y&&y.kind==='away'&&y.end>y.start&&y.start>=today&&p.data.preferences?.trips_enabled===true&&!(p.data.trips?.rows||[]).some(z=>z.people.includes(y.x.id)&&z.start<=y.end&&z.end>=y.start)?label(button(p,t('Reise planen','Plan a Trip'),()=>{p.tripSpan={start:y.start,end:y.end,people:all.filter(z=>periods(z).some(q=>q.kind==='away'&&q.start===y.start&&q.end===y.end)).map(z=>z.id)};p.flatStart='away';p.tab='trips';p.render()}),t('Reise planen: ','Plan a trip: ')+y.x.name):null;if(trip)trip.dataset.homeTrip=y.x.id;
  box.append(row(p,[y.x?own(el(p,'strong',y.x.name)):el(p,'strong',t('Ganze Familie','Whole family')),small],[well,trip,b]));
 }
 if(!rows.length)box.append(hint(p,t('An freien Tagen ist niemand im Homeoffice. Wer verreist oder krank ist, bekommt auch keine Aufgaben.','Nobody works from home on days off. Whoever is away or ill gets no tasks either.')));
 if(!who.length&&!rows.length)return null;
 if(who.length){const b=button(p,t('Urlaub eintragen','Enter Time Off'),()=>leave(p,r,who.length===1?who[0]:self));b.dataset.homeLeaveNew='';const ill=button(p,t('Krank melden','Call In Sick'),()=>leave(p,r,who.length===1?who[0]:self,null,'sick'));ill.dataset.homeSick='';box.append(foot(p,ill,b))}
 return box;
}
function leaveForm(p,t,r,view){
 const d=r.form,m=fields(p,r,d,VIEW),box=el(p,'section',null,'care-editor'),all=p.data.people||[],one=d.old||!admin(p)||all.length<2,name=id=>all.find(x=>x.id===id)?.name||'',ill=d.kind==='sick',ask=ill?t('Wer ist krank?','Who is ill?'):t('Wer hat frei?','Who has time off?');
 box.append(el(p,'h2',ill?d.old?t('Krankmeldung ändern','Change Sick Days'):t('Krank melden','Call In Sick'):d.old?t('Urlaub ändern','Change Time Off'):t('Urlaub eintragen','Enter Time Off')));
 if(one)box.append(own(el(p,'p',name(d.people[0]))));
 else{const chips=m.chips(ask,all.map(x=>[x.id,x.name]),v=>d.people.includes(v),v=>{d.people=d.people.includes(v)?d.people.filter(x=>x!==v):[...d.people,v]});own(chips);box.append(m.part(ask,chips))}
 if(ill)box.append(hint(p,t('Keine Aufgaben und kein Homeoffice. Die anderen übernehmen oder sehen, wo Hilfe fehlt. Essen bleibt eingeplant, Medikamente erinnern weiter, Serien laufen danach weiter. Der ganze Haushalt sieht das.','No tasks and no work from home. The others take over or see where help is wanted. Meals stay planned, medicine reminders go on and streaks continue afterwards. The whole household can see it.')));
 else box.append(m.part(t('Wo seid ihr?','Where are you?'),m.chips(t('Wo seid ihr?','Where are you?'),['home','away'].map(k=>[k,t(...KIND[k])]),v=>d.kind===v,v=>{d.kind=v}),hint(p,d.kind==='home'?t('Kein Homeoffice an diesen Tagen. Aufgaben und Essen laufen weiter wie sonst.','No work from home on these days. Tasks and meals go on as usual.'):t('Kein Homeoffice, keine Aufgaben und nicht beim Essen eingeplant. Serien laufen nach der Reise weiter.','No work from home, no tasks and not planned for meals. Streaks go on after the trip.'))));
 const start=m.input('start','date',{required:true}),end=m.input('end','date',{required:true,min:d.start});start.addEventListener('change',()=>{end.min=d.start;if(d.end<d.start){d.end=d.start;end.value=d.start}});
 box.append(m.grid(m.field(t('Erster Tag','First day'),start),m.field(t('Letzter Tag','Last day'),end)));
 const payload=x=>({action:'time_off_set',people:d.people,...(d.old?{old:d.old}:{}),...x}),store=()=>{
  if(!d.people.length||!d.start||!d.end||d.end<d.start){r.error=!d.people.length?t('Wähle mindestens eine Person.','Choose at least one person.'):t('Der letzte Tag liegt vor dem ersten.','The last day is before the first.');p.render();return}
  save(p,r,payload({new:{kind:d.kind,start:d.start,end:d.end}}),t('Gespeichert. Offene Aufgaben sind neu verteilt.','Saved. Open tasks are shared out again.'));
 };
 const remove=d.old?button(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(ill?t('Diese Krankmeldung löschen?','Delete these sick days?'):t('Diesen Urlaub löschen?','Delete this time off?')))save(p,r,payload({}),t('Gelöscht.','Deleted.'))},'danger'):null;
 box.append(...problem(p,r.error),foot(p,remove,button(p,t('Abbrechen','Cancel'),()=>close(p,t,r)),button(p,t('Speichern','Save'),store,'active')));view.append(box);
}

// ---- usual days --------------------------------------------------------------------------------------------------------------
function rulesCard(p,t,r,people){
 const rows=people.filter(x=>may(p,x));if(!rows.length)return null;
 const box=section(p,t('Feste Tage','Usual Days'));
 for(const x of rows){
  const text=x.homeoffice_mode==='weekly'?t('Jede Woche neu','New every week'):x.homeoffice?.length?null:t('Keine festen Tage','No usual days'),small=text?el(p,'small',text):own(el(p,'small',dayNames(p,x.homeoffice)));
  const b=label(button(p,t('Ändern','Change'),()=>rule(p,r,x)),t('Feste Tage ändern: ','Change usual days: ')+x.name);b.dataset.homeRule=x.id;box.append(row(p,[own(el(p,'strong',x.name)),small],[b]));
 }
 const rest=admin(p)?(p.data.people||[]).filter(x=>!people.includes(x)):[];
 if(rest.length){const s=el(p,'select');s.dataset.homeAdd='';s.append(Object.assign(el(p,'option',t('Weitere Person','Another Person')),{value:''}));for(const x of rest)s.append(Object.assign(own(el(p,'option',x.name)),{value:x.id}));label(s,t('Weitere Person','Another Person'));for(const type of ['input','change'])s.addEventListener(type,e=>{e.stopPropagation();if(type==='change'&&s.value)rule(p,r,rest.find(x=>x.id===s.value))});box.append(s)}
 return box;
}
const rule=(p,r,x,choose=false)=>{Object.assign(r,{screen:'rule',dirty:false,error:'',form:{person:x.id,name:x.name,mode:x.homeoffice_mode==='weekly'?'weekly':'fixed',days:[...(x.homeoffice||[])],ask:x.homeoffice_ask===true,...(choose?{choose:true}:{})}});p.render()};
const close=async(p,t,r)=>{if(r.dirty&&!await p.confirmDialog(t('Ungespeicherte Änderungen verwerfen?','Discard unsaved changes?')))return;Object.assign(r,{screen:'',form:null,dirty:false,error:''});p.render()};
const after=r=>()=>Object.assign(r,{screen:'',form:null,dirty:false,error:''});
async function save(p,r,payload,notice){if(!await planSend(p,payload,{notice,after:after(r)})&&p.error){r.error=p.error;p.error='';p.render()}}
function ruleForm(p,t,r,view){
 const d=r.form,m=fields(p,r,d,VIEW),box=el(p,'section',null,'care-editor');
 if(d.choose){const chips=m.chips(t('Wer arbeitet zu Hause?','Who works from home?'),p.data.people.map(x=>[x.id,x.name]),v=>d.person===v,v=>{d.person=v;d.name=p.data.people.find(x=>x.id===v).name});own(chips);box.append(el(p,'h2',t('Homeoffice-Tage eintragen','Enter Days at Home')),m.part(t('Wer arbeitet zu Hause?','Who works from home?'),chips))}else box.append(own(el(p,'h2',d.name)));
 box.append(m.part(t('Wie arbeitet diese Person zu Hause?','How does this person work from home?'),m.chips(t('Wie arbeitet diese Person zu Hause?','How does this person work from home?'),[['fixed',t('Immer gleich','Always the same')],['weekly',t('Jede Woche neu','New every week')]],v=>d.mode===v,v=>{d.mode=v}),hint(p,d.mode==='fixed'?t('Einzelne Wochen und Tage lassen sich trotzdem ändern.','Single weeks and days can still be changed.'):t('Die Tage tippt ihr jede Woche auf der Seite Homeoffice an.','You tap the days every week on this page.'))));
 if(d.mode==='fixed'){const days=m.chips(t('An welchen Tagen?','On which days?'),WEEK.map(n=>['day'+n,dayLabel(p,plus('2024-01-01',n),'short')]),v=>d.days.includes(Number(v.slice(3))),v=>{const n=Number(v.slice(3));d.days=d.days.includes(n)?d.days.filter(x=>x!==n):[...d.days,n].sort()});days.classList.add('ho-days');box.append(m.part(t('An welchen Tagen?','On which days?'),days))}
 else box.append(...m.toggle('ask',t('Sonntags nach der nächsten Woche fragen','Ask on Sunday about the next week'),t('Kommt aufs Handy, wenn für die Person Erinnerungen eingeschaltet sind.','Arrives on the phone when reminders are switched on for this person.')));
 box.append(...problem(p,r.error),foot(p,button(p,t('Abbrechen','Cancel'),()=>close(p,t,r)),button(p,t('Speichern','Save'),()=>save(p,r,{action:'homeoffice_set',person:d.person,mode:d.mode,days:d.days,ask:d.mode==='weekly'&&d.ask},t('Gespeichert.','Saved.')),'active')));view.append(box);
}

// ---- tasks ---------------------------------------------------------------------------------------------------------------------
function tasksCard(p,t,r){
 const all=(p.data.tasks||[]).filter(canPrefer),chosen=all.filter(x=>x.prefer_home);if(!all.length)return null;
 const box=section(p,t('Zuerst ins Homeoffice','First to Whoever Is at Home'));
 if(chosen.length){const list=el(p,'ul',null,'ho-tasks');for(const x of chosen.slice(0,8))list.append(own(el(p,'li',x.name)));box.append(list);if(chosen.length>8)box.append(el(p,'small','+ '+(chosen.length-8)))}
 box.append(hint(p,t('Diese Aufgaben bekommt, wer an dem Tag zu Hause arbeitet. Die anderen Aufgaben gleichen aus, damit es fair bleibt.','These tasks go to whoever works from home that day. The other tasks even it out, so it stays fair.')));
 if(admin(p)){const b=button(p,t('Aufgaben auswählen','Choose Tasks'),()=>{if(!p.data.settings_unlocked){openSetting(p,'tasks');return}Object.assign(r,{screen:'tasks',dirty:false,error:'',form:{ids:chosen.map(x=>x.id)}});p.render()});b.dataset.homeTasks='';box.append(foot(p,b))}
 return box;
}
function tasksForm(p,t,r,view){
 const d=r.form,box=el(p,'section',null,'care-editor'),list=el(p,'div',null,'ho-choices'),names=new Map((p.data.people||[]).map(x=>[x.id,x.name]));box.append(el(p,'h2',t('Welche Aufgaben zuerst ins Homeoffice?','Which tasks go to whoever is at home first?')),hint(p,t('Zum Beispiel Wäsche, Spülmaschine oder Pakete annehmen.','For example laundry, the dishwasher or parcels.')));
 for(const x of (p.data.tasks||[]).filter(canPrefer).sort((a,b)=>a.name.localeCompare(b.name))){
  const line=el(p,'label',null,'checkline'),i=el(p,'input'),copy=el(p,'span',null,'care-copy'),facts=el(p,'small');i.type='checkbox';i.checked=d.ids.includes(x.id);i.dataset.homeTask=x.id;facts.append(el(p,'span',x.minutes+' '+t('Min.','min')));if(x.fixed&&names.has(x.fixed))facts.append(el(p,'span',' · '),own(el(p,'span',names.get(x.fixed))));
  for(const type of ['input','change'])i.addEventListener(type,e=>{e.stopPropagation();if(type!=='change')return;d.ids=i.checked?[...new Set([...d.ids,x.id])]:d.ids.filter(y=>y!==x.id);r.dirty=true});
  copy.append(own(el(p,'strong',x.name)),facts);line.append(i,copy);list.append(line);
 }
 box.append(list,hint(p,t('Steht eine Person fest drin, landet die Aufgabe auf einem ihrer Tage zu Hause. Ist niemand zu Hause, wird verteilt wie sonst.','When a person is set for good, the task lands on one of their days at home. When nobody is at home, it is shared out as usual.')),...problem(p,r.error),foot(p,button(p,t('Abbrechen','Cancel'),()=>close(p,t,r)),button(p,t('Speichern','Save'),()=>save(p,r,{action:'homeoffice_tasks',ids:d.ids,...(p.token?{token:p.token}:{})},t('Gespeichert.','Saved.')),'active')));view.append(box);
}

// ---- page ------------------------------------------------------------------------------------------------------------------------
function render(p,t,main){
 const r=record(p),view=el(p,'div',null,'care-view '+VIEW),intro=el(p,'div',null,'pageintro'),copy=el(p,'div');copy.append(el(p,'h2',t('Homeoffice & Urlaub','Home Office & Time Off')),el(p,'p',''));intro.append(copy);view.append(intro);main.append(view);
 if(r.screen==='rule'){ruleForm(p,t,r,view);return}if(r.screen==='tasks'){tasksForm(p,t,r,view);return}if(r.screen==='leave'){leaveForm(p,t,r,view);return}
 const everybody=p.data.people||[],self=everybody.find(x=>mine(p,x)),people=[...(self?[self]:[]),...everybody.filter(x=>x!==self&&(uses(x)))];
 if(!r.week||r.week<monday(p.data.today))r.week=monday(p.data.today);
 view.append(...problem(p,r.error));
 if(!people.length||!people.some(uses)&&!r.taps.size){
  const box=el(p,'section',null,'care-empty'),first=self||(admin(p)?everybody[0]:null),many=admin(p)&&everybody.length>1,start=first?[button(p,t('Homeoffice-Tage eintragen','Enter Days at Home'),()=>rule(p,r,first,many),'active')]:[];box.append(el(p,'h2',t('Wer arbeitet wann zu Hause?','Who works from home and when?')),el(p,'p',t('Alltagshub plant damit: Wer zu Hause ist, bekommt zum Beispiel zuerst die Wäsche.','Alltagshub plans with it: whoever is at home gets the laundry first, for example.')));if(start.length){start[0].dataset.homeStart='';box.append(foot(p,...start))}view.append(box);
  const off=leaveCard(p,t,r);if(off)view.append(off);return;
 }
 const wrap=el(p,'div',null,'tt-columns'),left=el(p,'div',null,'cyc-column'),side=el(p,'div',null,'cyc-column'),cards=[leaveCard(p,t,r),rulesCard(p,t,r,people),tasksCard(p,t,r)].filter(Boolean);left.append(weekCard(p,t,r,people));wrap.append(left);if(cards.length){side.append(...cards);wrap.append(side)}else wrap.classList.add('is-single');view.append(wrap);
}
/** Everything later-pages.js needs of this page. */
export const page={render,
 place:p=>{const r=records.get(p);return r?r.screen:''},
 editing:p=>!!records.get(p)?.dirty,
 leave:(p,allowed,t)=>{const r=records.get(p);if(!r)return;if(!allowed||r.scope!==scopeOf(p)){clearTimeout(r.timer);records.delete(p);return}if(r.taps.size)flush(p,t,r);Object.assign(r,{screen:'',form:null,dirty:false,error:'',week:''})}
};

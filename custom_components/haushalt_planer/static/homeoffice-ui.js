// Who works from home on which day: the usual days, a new choice every week and single weeks that differ.
// Everybody taps their own days, administrators those of others as well. The server plans with it and checks every change.
import {el,button} from './wall-widgets.js?v=0.91.0-beta.4';
import {paintAvatar} from './person-photo.js?v=0.91.0-beta.4';
import {displayDate} from './design-system.js?v=0.91.0-beta.4';
import {uiLanguage} from './i18n.js?v=0.91.0-beta.4';
import {serverMessage} from './server-messages.js?v=0.91.0-beta.4';
import {installOwnPage,scopeOf} from './own-page.js?v=0.91.0-beta.4';
import {openSetting} from './settings-guide.js?v=0.91.0-beta.4';
import {fields,foot,hint,label,problem,row,section} from './page-kit.js?v=0.91.0-beta.4';
import {isoWeek,monday,plus} from './timetable-days.js?v=0.91.0-beta.4';
import {canPrefer,homeDays,usesHome as uses} from './homeoffice-days.js?v=0.91.0-beta.4';
import {dateOf,dayLabel,own,planSend} from './timetable-card.js?v=0.91.0-beta.4';

const installed=new WeakSet(),records=new WeakMap(),VIEW='homeoffice-view',WEEK=[0,1,2,3,4,5,6],AHEAD=26;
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
function state(p,t,r,x,week){
 const days=daysOf(r,x,week),usual=x.homeoffice_mode==='weekly'?null:x.homeoffice||[],entered=x.homeoffice_weeks?.[week]!==undefined||r.taps.has(key(x.id,week)),line=el(p,'small',null,'ho-state');
 if(!usual&&!entered)line.append(el(p,'span',t('Noch nicht eingetragen','Not entered yet')));
 else if(!days.length)line.append(el(p,'span',t('Nicht im Homeoffice','Not working from home')));
 else line.append(own(el(p,'span',dayNames(p,days))));
 if(usual&&entered&&!same(days,usual))line.append(el(p,'span',' · '),el(p,'span',t('anders als sonst','different from usual')));
 return {line,changed:!!usual&&entered&&!same(days,usual)};
}
function weekCard(p,t,r,people){
 const now=monday(p.data.today),week=r.week,box=el(p,'section',null,'care-section ho-week'),bar=el(p,'div',null,'tt-bar'),copy=el(p,'div',null,'tt-title');
 const step=(n,name,sign)=>{const b=label(button(p,sign,()=>{r.week=plus(week,n*7);p.render();p.shadowRoot.querySelector('[data-home-step="'+n+'"]:not(:disabled)')?.focus({preventScroll:true})},'tt-step'),name);b.dataset.homeStep=String(n);b.disabled=n<0?week<=now:week>=plus(now,AHEAD*7);return b};
 const near=week===now?t('Diese Woche','This week'):week===plus(now,7)?t('Nächste Woche','Next week'):'',small=el(p,'small');if(near)small.append(el(p,'span',near),el(p,'span',' · '));small.append(el(p,'span',t('KW ','Week ')+isoWeek(week)));
 copy.append(own(el(p,'h2',span(p,week,plus(week,6)))),small);bar.append(step(-1,t('Vorherige Woche','Previous week'),'‹'),copy,step(1,t('Nächste Woche','Next week'),'›'));box.append(bar);
 for(const x of people){
  const line=el(p,'div',null,'ho-person'),who=el(p,'div',null,'ho-who'),avatar=el(p,'span',String(x.name||'?').trim().charAt(0).toLocaleUpperCase(),'studio-avatar'),name=el(p,'div',null,'care-copy'),s=state(p,t,r,x,week),days=daysOf(r,x,week),edit=may(p,x);avatar.setAttribute('aria-hidden','true');paintAvatar(p,avatar,x);name.append(own(el(p,'strong',x.name)),s.line);who.append(avatar,name);
  if(edit&&s.changed){const undo=label(button(p,t('Wie immer','As usual'),()=>{r.taps.delete(key(x.id,week));planSend(p,{action:'homeoffice_set',person:x.id,week,days:null})},'ho-undo'),t('Wie immer: ','As usual: ')+x.name);who.append(undo)}
  const group=el(p,'div',null,'tt-days');group.setAttribute('role','group');group.setAttribute('aria-label',t('Homeoffice: ','Working from home: ')+x.name);
  for(const n of WEEK){
   const date=plus(week,n),on=days.includes(n),b=button(p,'',()=>tap(p,t,r,x,week,n));b.append(own(el(p,'span',dayLabel(p,date,'short'))),own(el(p,'strong',String(Number(date.slice(8))))));b.dataset.homeDay=x.id+'|'+n;b.setAttribute('aria-pressed',String(on));b.disabled=!edit||date<p.data.today;if(date===p.data.today)b.setAttribute('aria-current','date');
   label(b,dateOf(p,date,'long'));group.append(b);
  }
  line.append(who,group);box.append(line);
 }
 box.append(hint(p,t('Tippe auf die Tage, an denen jemand zu Hause arbeitet.','Tap the days somebody works from home.')));return box;
}

// ---- usual days --------------------------------------------------------------------------------------------------------------
function rulesCard(p,t,r,people){
 const rows=people.filter(x=>may(p,x));if(!rows.length)return null;
 const box=section(p,t('Feste Tage','Usual days'));
 for(const x of rows){
  const text=x.homeoffice_mode==='weekly'?t('Jede Woche neu','New every week'):x.homeoffice?.length?null:t('Keine festen Tage','No usual days'),small=text?el(p,'small',text):own(el(p,'small',dayNames(p,x.homeoffice)));
  const b=label(button(p,t('Ändern','Change'),()=>rule(p,r,x)),t('Feste Tage ändern: ','Change usual days: ')+x.name);b.dataset.homeRule=x.id;box.append(row(p,[own(el(p,'strong',x.name)),small],[b]));
 }
 const rest=admin(p)?(p.data.people||[]).filter(x=>!people.includes(x)):[];
 if(rest.length){const s=el(p,'select');s.dataset.homeAdd='';s.append(Object.assign(el(p,'option',t('Weitere Person','Another person')),{value:''}));for(const x of rest)s.append(Object.assign(own(el(p,'option',x.name)),{value:x.id}));label(s,t('Weitere Person','Another person'));for(const type of ['input','change'])s.addEventListener(type,e=>{e.stopPropagation();if(type==='change'&&s.value)rule(p,r,rest.find(x=>x.id===s.value))});box.append(s)}
 return box;
}
const rule=(p,r,x)=>{Object.assign(r,{screen:'rule',dirty:false,error:'',form:{person:x.id,name:x.name,mode:x.homeoffice_mode==='weekly'?'weekly':'fixed',days:[...(x.homeoffice||[])],ask:x.homeoffice_ask===true}});p.render()};
const close=async(p,t,r)=>{if(r.dirty&&!await p.confirmDialog(t('Ungespeicherte Änderungen verwerfen?','Discard unsaved changes?')))return;Object.assign(r,{screen:'',form:null,dirty:false,error:''});p.render()};
const after=r=>()=>Object.assign(r,{screen:'',form:null,dirty:false,error:''});
async function save(p,r,payload,notice){if(!await planSend(p,payload,{notice,after:after(r)})&&p.error){r.error=p.error;p.error='';p.render()}}
function ruleForm(p,t,r,view){
 const d=r.form,m=fields(p,r,d,VIEW),box=el(p,'section',null,'care-editor');box.append(own(el(p,'h2',d.name)));
 box.append(m.part(t('Wie arbeitet diese Person zu Hause?','How does this person work from home?'),m.chips(t('Wie arbeitet diese Person zu Hause?','How does this person work from home?'),[['fixed',t('Immer gleich','Always the same')],['weekly',t('Jede Woche neu','New every week')]],v=>d.mode===v,v=>{d.mode=v}),hint(p,d.mode==='fixed'?t('Einzelne Wochen und Tage lassen sich trotzdem ändern.','Single weeks and days can still be changed.'):t('Die Tage tippt ihr jede Woche auf der Seite Homeoffice an.','You tap the days every week on this page.'))));
 if(d.mode==='fixed'){const days=m.chips(t('An welchen Tagen?','On which days?'),WEEK.map(n=>['day'+n,dayLabel(p,plus('2024-01-01',n),'short')]),v=>d.days.includes(Number(v.slice(3))),v=>{const n=Number(v.slice(3));d.days=d.days.includes(n)?d.days.filter(x=>x!==n):[...d.days,n].sort()});days.classList.add('ho-days');box.append(m.part(t('An welchen Tagen?','On which days?'),days))}
 else box.append(...m.toggle('ask',t('Sonntags nach der nächsten Woche fragen','Ask on Sunday about the next week'),t('Kommt aufs Handy, wenn für die Person Erinnerungen eingeschaltet sind.','Arrives on the phone when reminders are switched on for this person.')));
 box.append(...problem(p,r.error),foot(p,button(p,t('Abbrechen','Cancel'),()=>close(p,t,r)),button(p,t('Speichern','Save'),()=>save(p,r,{action:'homeoffice_set',person:d.person,mode:d.mode,days:d.days,ask:d.mode==='weekly'&&d.ask},t('Gespeichert.','Saved.')),'active')));view.append(box);
}

// ---- tasks ---------------------------------------------------------------------------------------------------------------------
function tasksCard(p,t,r){
 const all=(p.data.tasks||[]).filter(canPrefer),chosen=all.filter(x=>x.prefer_home);if(!all.length)return null;
 const box=section(p,t('Zuerst ins Homeoffice','First to whoever is at home'));
 if(chosen.length){const list=el(p,'ul',null,'ho-tasks');for(const x of chosen.slice(0,8))list.append(own(el(p,'li',x.name)));box.append(list);if(chosen.length>8)box.append(el(p,'small','+ '+(chosen.length-8)))}
 box.append(hint(p,t('Diese Aufgaben bekommt, wer an dem Tag zu Hause arbeitet. Die anderen Aufgaben gleichen aus, damit es fair bleibt.','These tasks go to whoever works from home that day. The other tasks even it out, so it stays fair.')));
 if(admin(p)){const b=button(p,t('Aufgaben auswählen','Choose tasks'),()=>{if(!p.data.settings_unlocked){openSetting(p,'tasks');return}Object.assign(r,{screen:'tasks',dirty:false,error:'',form:{ids:chosen.map(x=>x.id)}});p.render()});b.dataset.homeTasks='';box.append(foot(p,b))}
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
 const r=record(p),view=el(p,'div',null,'care-view '+VIEW),intro=el(p,'div',null,'pageintro'),copy=el(p,'div');copy.append(el(p,'h2',t('Homeoffice','Working from home')),el(p,'p',''));intro.append(copy);view.append(intro);main.append(view);
 if(r.screen==='rule'){ruleForm(p,t,r,view);return}if(r.screen==='tasks'){tasksForm(p,t,r,view);return}
 const everybody=p.data.people||[],self=everybody.find(x=>mine(p,x)),people=[...(self?[self]:[]),...everybody.filter(x=>x!==self&&(uses(x)))];
 if(!r.week||r.week<monday(p.data.today))r.week=monday(p.data.today);
 view.append(...problem(p,r.error));
 if(!people.length||!people.some(uses)&&!r.taps.size){
  const box=el(p,'section',null,'care-empty'),start=self?[button(p,t('Meine Tage eintragen','Enter my days'),()=>rule(p,r,self),'active')]:[];box.append(el(p,'h2',t('Wer arbeitet wann zu Hause?','Who works from home and when?')),el(p,'p',t('Alltagshub plant damit: Wer zu Hause ist, bekommt zum Beispiel zuerst die Wäsche.','Alltagshub plans with it: whoever is at home gets the laundry first, for example.')));if(start.length){start[0].dataset.homeStart='';box.append(foot(p,...start))}view.append(box);
  const rules=admin(p)?rulesCard(p,t,r,people):null;if(rules)view.append(rules);return;
 }
 const wrap=el(p,'div',null,'tt-columns'),left=el(p,'div',null,'cyc-column'),side=el(p,'div',null,'cyc-column'),cards=[rulesCard(p,t,r,people),tasksCard(p,t,r)].filter(Boolean);left.append(weekCard(p,t,r,people));wrap.append(left);if(cards.length){side.append(...cards);wrap.append(side)}else wrap.classList.add('is-single');view.append(wrap);
}
export function installHomeofficeUI(Panel,lang){
 if(installed.has(Panel))return;installed.add(Panel);const t=(de,en)=>lang==='de'?de:en;
 // The person cards in the settings lead to the weeks.
 Panel.prototype.homeofficeLink=function(name){return this.data?.preferences?.homeoffice_enabled===true?`<p><button type="button" data-action="homeoffice">${name}</button></p>`:`<small>${t('Dafür schaltest du unter „Module“ das Homeoffice ein.','Switch on Working from home under "Modules" for this.')}</small>`};
 installOwnPage(Panel,lang,{id:'homeoffice',pref:'homeoffice_enabled',label:['Homeoffice','Working from home'],setting:['Homeoffice','Working from home'],group:['home','household'],render,
  place:p=>{const r=records.get(p);return r?r.screen:''},
  editing:p=>!!records.get(p)?.dirty,
  leave:(p,allowed)=>{const r=records.get(p);if(!r)return;if(!allowed||r.scope!==scopeOf(p)){clearTimeout(r.timer);records.delete(p);return}if(r.taps.size)flush(p,t,r);Object.assign(r,{screen:'',form:null,dirty:false,error:'',week:''})}});
}

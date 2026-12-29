// Small helpers on the task pages: something that fits into a short break, why a task is with somebody,
// how long a task really takes, and calling in sick. Plain functions, panel_de.js puts the markup in place.
import {displayDate} from './design-system.js?v=0.93.0-beta.2';
import {timeOff} from './homeoffice-days.js?v=0.93.0-beta.2';
import {openSetting} from './settings-guide.js?v=0.93.0-beta.2';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export const BREAKS=[15,30,60];

// ---- the tasks page: tomorrow, the others, what is done --------------------------------------------------------------------------
/** Open tasks of one person for tomorrow, also on Sundays, when tomorrow belongs to a week that is only a preview yet. */
export function tomorrowRows(data,person=data.self_person){
 if(!data.today)return [];
 const day=next(data.today,1),all=new Map();
 for(const r of [...(data.next_rows||[]),...(data.rows||[])])if(r.date===day&&(person===''||r.person===person)&&!r.done&&!r.skipped&&!r.review_pending)all.set(r.id,r);
 return person===undefined||person===null?[]:[...all.values()].sort((a,b)=>Number(b.priority==='high')-Number(a.priority==='high')||String(a.name).localeCompare(String(b.name)));
}
/** What the others still have today, so that a new task never seems to be lost. */
export const othersToday=data=>data.self_person?(data.rows||[]).filter(r=>r.date===data.today&&r.person&&r.person!==data.self_person&&!r.done&&!r.skipped).sort((a,b)=>String(a.person_name).localeCompare(String(b.person_name))||String(a.name).localeCompare(String(b.name))):[];
export const DONE_STEP=10;
/** The latest first. Without a time of its own the day counts. */
export const latestDone=rows=>{const at=r=>Date.parse(r.completed_at||'')||Date.parse(r.date+'T00:00:00Z')||0;return [...rows].sort((a,b)=>at(b)-at(a)||String(b.date).localeCompare(String(a.date))||String(a.name).localeCompare(String(b.name)))};
const foldKey=p=>'alltagshub:task-folds:v1:'+(p.hass?.user?.id||'');
/** Groups that stay closed until somebody opens them. The choice stays on this device. */
export function foldOpen(p,key){
 if(!p.taskFolds){try{p.taskFolds=(JSON.parse(localStorage.getItem(foldKey(p)))||[]).filter(x=>['others','done'].includes(x))}catch{p.taskFolds=[]}}
 return p.taskFolds.includes(key);
}
export function rememberFold(p,box){
 // A checklist that was opened stays open when the page is drawn again.
 const list=box?.dataset?.checklistOpen;if(list){if(box.isConnected&&Array.isArray(p.openChecklists))p.openChecklists=[...p.openChecklists.filter(x=>x!==list),...(box.open?[list]:[])].slice(-100);return}
 const key=box?.dataset?.myFold;if(!key||!box.isConnected||foldOpen(p,key)===box.open)return;
 p.taskFolds=box.open?[...p.taskFolds,key]:p.taskFolds.filter(x=>x!==key);
 try{localStorage.setItem(foldKey(p),JSON.stringify(p.taskFolds))}catch{}
}
/** One group. "folded" makes it a closed line with its number that opens on tap. */
export function taskGroup(p,tr,{key,name,rows,hint='',folded=false,limit=0},row){
 const shown=limit?rows.slice(0,limit):rows,rest=rows.length-shown.length,count=`<span class="count">${rows.length}</span>`,
  body=`${hint?`<p class="my-task-hint">${hint}</p>`:''}${shown.map(row).join('')||`<p>${tr('Keine Aufgaben.','No tasks.')}</p>`}${rest?`<button class="my-task-more" data-action="my-more">${tr('Weitere anzeigen','Show More')} (${rest})</button>`:''}`;
 const cls={overdue:'overdue',help:'task-help-wanted'}[key]||'';
 return folded?`<section class="my-task-fold"><details data-my-fold="${key}" ${foldOpen(p,key)?'open':''}><summary><h2>${name}</h2>${count}</summary>${body}</details></section>`:`<section class="${cls}" data-my-group="${key}"><div class="head"><h2>${name}</h2>${count}</div>${body}</section>`;
}
/** After a new task: who has it and when, because it is often shared out to somebody else. */
export function newTaskNotice(data,before,tr,label){
 const task=(data.tasks||[]).find(x=>!before.has(x.id));if(!task)return '';
 const row=[...(data.overdue||[]),...(data.rows||[]),...(data.next_rows||[])].filter(r=>r.task===task.id&&!r.skipped&&!r.done).sort((a,b)=>a.date.localeCompare(b.date))[0];if(!row)return '';
 const day=row.date===data.today?tr('Heute','Today'):row.date===next(data.today,1)?tr('Morgen','Tomorrow'):label(row.date),who=!row.person?'':row.person===data.self_person?tr('bei dir','with you'):tr('bei','with')+' '+row.person_name;
 return ' '+day+(who?' '+who:'')+'.';
}

// ---- a short break ---------------------------------------------------------------------------------------------------------------
/** Tasks somebody can do now: their own up to today and those nobody has yet, then their own of this week. */
export function doable(data,claimable){
 const self=data.self_person,all=new Map();
 for(const r of [...(data.overdue||[]),...(data.rows||[]),...tomorrowRows(data)])if(!r.done&&!r.skipped&&!r.review_pending&&!r.dependency_blockers?.length&&r.assignment_kind!=='device'&&r.minutes>0&&(r.person===self||!r.person&&r.date<=data.today&&claimable(r)))all.set(r.id,r);
 const rank=r=>[r.date<=data.today?0:1,r.priority==='high'?0:1,r.person===self?0:1,r.date,r.minutes,r.name];
 return [...all.values()].map(r=>[rank(r),r]).sort(([a],[b])=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]<b[i]?-1:1;return 0}).map(x=>x[1]);
}
/** Goes down the list and takes what still fits. The same task only once. */
export function fitting(rows,minutes){
 let left=minutes;const seen=new Set(),out=[];
 for(const r of rows)if(r.minutes<=left&&!seen.has(r.task||r.id)){seen.add(r.task||r.id);out.push(r);left-=r.minutes}
 return out;
}
export function breakChoice(p,tr,rows){
 if(!rows.length&&!p.taskBreak)return '';
 return `<div class="task-break" role="group" aria-label="${tr('Kurz Zeit?','Got a moment?')}"><span>${tr('Kurz Zeit?','Got a moment?')}</span>${BREAKS.map(n=>`<button data-action="task-break" data-id="${n}" aria-pressed="${p.taskBreak?.minutes===n}">${n} ${tr('Min.','min')}</button>`).join('')}</div>`;
}
/** The choice stays as it was made, so ticking a task never shuffles the list. */
export function breakRows(p){
 const all=new Map([...(p.data.next_rows||[]),...(p.data.overdue||[]),...(p.data.rows||[])].map(r=>[r.id,r]));
 return (p.taskBreak?.ids||[]).map(id=>all.get(id)).filter(r=>r&&!r.skipped);
}
export function toggleBreak(p,minutes,claimable){
 p.taskBreak=p.taskBreak?.minutes===minutes?null:{minutes,at:Date.now(),ids:fitting(doable(p.data,claimable),minutes).map(r=>r.id)};
}
export function breakSection(p,tr,row){
 const rows=breakRows(p),open=rows.filter(r=>!r.done),sum=open.reduce((n,r)=>n+r.minutes,0);
 return `<section class="task-break-list"><div class="head"><h2>${tr('Das passt jetzt','This Fits Now')}</h2><span class="count">${sum} ${tr('Min.','min')}</span></div>${rows.map(row).join('')||`<p>${tr('Dafür ist gerade keine Aufgabe kurz genug.','No task is short enough for that right now.')}</p>`}</section>`;
}

// ---- why is this task with me? ------------------------------------------------------------------------------------------------------
/** Parts of an explanation: the reason first, then the numbers behind it as [label,value]. */
export function why(row,data,tr){
 const task=(data.tasks||[]).find(x=>x.id===row.task),a=row.allocation_info,min=' '+tr('Min.','min'),facts=[],me=row.person===data.self_person;let reason;
 if(!row.person)return {reason:tr('Noch hat niemand die Aufgabe. Wer mag, übernimmt sie.','Nobody has this task yet. Whoever likes can take it.'),facts};
 if(row.manual)return {reason:tr('Von Hand zugeteilt oder selbst übernommen.','Assigned by hand or taken over.'),facts};
 if(row.assignment_reason==='substitute'){const owner=(data.people||[]).find(x=>x.id===task?.fixed),off=owner&&timeOff(owner,row.date,data.preferences?.vacations);return {reason:off==='sick'?tr('Vertretung, weil die feste Person krank ist.','Standing in, because the usual person is ill.'):tr('Vertretung für die feste Person.','Standing in for the usual person.'),facts}}
 if(task?.fixed===row.person)reason=me?tr('Diese Aufgabe ist fest bei dir eingetragen.','This task is always yours.'):tr('Diese Aufgabe ist fest bei dieser Person eingetragen.','This task always goes to this person.');
 else if(a?.home)reason=tr('Wer an dem Tag zu Hause arbeitet, bekommt sie zuerst.','Whoever works from home that day gets it first.');
 else if(task?.allocation==='rotation'){reason=tr('Ihr wechselt euch ab. Dran ist, wer sie am seltensten hatte.','You take turns. It goes to whoever had it least often.');if(a)facts.push([tr('In den letzten 12 Wochen','In the Last 12 Weeks'),a.rotations+' ×'])}
 else reason=a?.choices===1?me?tr('An dem Tag konntest nur du.','Only you were available that day.'):tr('An dem Tag konnte nur diese Person.','Only this person was available that day.'):me?tr('Du hattest in dieser Woche noch am wenigsten vor.','You had the least to do this week.'):tr('Sie ging an die Person, die in dieser Woche am wenigsten vorhatte.','It went to the person with the least to do this week.');
 if(a&&task?.fixed!==row.person)facts.push([tr('Davor in dieser Woche verplant','Already planned this week'),a.week_before+min],[tr('Davon am selben Tag','Of that on the same day'),a.day_before+min]);
 return {reason,facts};
}
export function whyMarkup(p,row,tr){
 if(p.whyTask!==row.id)return '';const x=why(row,p.data,tr);
 return `<div class="task-why" role="note"><p>${x.reason}</p>${x.facts.length?`<dl>${x.facts.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:''}<button data-action="why-task" data-id="${esc(row.id)}">${tr('Verstanden','Got It')}</button></div>`;
}

// ---- what a task really takes ---------------------------------------------------------------------------------------------------------
export function durationMarkup(p,tr){
 const rows=p.hass?.user?.is_admin?p.data.insights?.durations||[]:[];if(!rows.length)return '';const min=' '+tr('Min.','min');
 return `<section class="task-durations"><h2>${tr('Dauert meistens anders','Usually Takes a Different Time')}</h2><p>${tr('Aus euren eingetragenen Zeiten. Mit der richtigen Dauer verteilt Alltagshub fairer.','From the times you recorded. With the right duration Alltagshub shares tasks out more fairly.')}</p>${rows.slice(0,3).map(x=>`<div class="care-row"><div class="care-copy"><strong data-no-i18n>${esc(x.name)}</strong><small><span>${tr('Eingetragen','Entered')}</span> <b>${x.minutes}${min}</b> · <span>${tr('Meistens','Usually')}</span> <b>${x.usual}${min}</b></small></div><div class="care-actions"><button data-action="duration-keep" data-id="${esc(x.task)}" aria-label="${tr('So lassen','Keep It')}: ${esc(x.name)}">${tr('So lassen','Keep It')}</button><button class="active" data-action="duration-take" data-id="${esc(x.task)}" aria-label="${tr('Übernehmen','Use It')}: ${esc(x.name)}">${tr('Übernehmen','Use It')}</button></div></div>`).join('')}</section>`;
}

// ---- a week that gets too full -----------------------------------------------------------------------------------------------------------
const heavyKey=p=>'alltagshub:heavy-seen:v1:'+(p.hass?.user?.id||'');
const heavyId=x=>x.week+'|'+x.person+'|'+Math.ceil(x.planned/30);
function heavySeen(p){const now=p.heavySeen||[];try{const list=JSON.parse(localStorage.getItem(heavyKey(p))||'[]');return Array.isArray(list)?[...new Set([...list,...now])]:now}catch{return now}}
/** Said once for every week, and again only when it has become clearly more. The own week first. */
export const heavyWeeks=p=>{const seen=heavySeen(p);return (p.data.insights?.heavy||[]).filter(x=>!seen.includes(heavyId(x))).sort((a,b)=>Number(b.mine)-Number(a.mine)||a.week.localeCompare(b.week))};
export function heavyMarkup(p,tr,onlyMine=false){
 const rows=heavyWeeks(p).filter(x=>!onlyMine||x.mine||!x.person&&p.hass?.user?.is_admin).slice(0,3);if(!rows.length)return '';const min=' '+tr('Min.','min');
 return `<section class="task-heavy">${rows.map(x=>{const id=esc(heavyId(x)),title=!x.person?x.next?tr('Nächste Woche: Aufgaben ohne Zuständigkeit','Next week: tasks with nobody in charge'):tr('Diese Woche: Aufgaben ohne Zuständigkeit','This week: tasks with nobody in charge'):x.mine?x.next?tr('Nächste Woche wird voll für dich','Next week is getting full for you'):tr('Diese Woche ist voll für dich','This week is full for you'):x.next?tr('Nächste Woche wird voll für','Next week is getting full for'):tr('Diese Woche ist voll für','This week is full for');
  const facts=x.person?`<span>${tr('Geplant','Planned')}</span> <b>${x.planned}${min}</b> · <span>${x.budget?tr('Vorgesehen','Intended'):tr('Sonst etwa','Usually about')}</span> <b>${x.limit}${min}</b> · <span>${tr('Am meisten','Most of it')}</span> <b data-no-i18n>${esc(displayDate(x.day))}</b>`:`<b>${x.tasks}</b> <span>${x.tasks===1?tr('Aufgabe','task'):tr('Aufgaben','tasks')}</span> · <b>${x.planned}${min}</b>`;
  return `<div class="care-row"><div class="care-copy"><strong><span>${title}</span>${x.person&&!x.mine?` <span data-no-i18n>${esc(x.name)}</span>`:''}</strong><small>${facts}</small></div><div class="care-actions"><button data-action="heavy-ok" data-id="${id}">${tr('Verstanden','Got It')}</button>${!x.person&&p.hass?.user?.is_admin&&p.data.settings_unlocked?`<button class="active" data-action="heavy-share" data-id="${id}">${tr('Verteilen','Share Out')}</button>`:`<button data-action="heavy-week" data-id="${id}">${tr('Woche ansehen','View Week')}</button>`}</div></div>`}).join('')}</section>`;
}

// ---- calling in sick --------------------------------------------------------------------------------------------------------------------
const next=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
export const sickNow=(person,day)=>(person?.sick||[]).find(x=>x.start<=day&&day<=x.end)||null;
/** Tasks that usually belong to somebody who is ill or away. They are free, so the others can step in. */
export function helpWanted(data){
 const tasks=new Map((data.tasks||[]).map(x=>[x.id,x])),people=new Map((data.people||[]).map(x=>[x.id,x]));
 return [...(data.overdue||[]),...(data.rows||[])].filter((r,i,all)=>{
  const owner=people.get(tasks.get(r.task)?.fixed);if(!owner||r.person||r.done||r.skipped||r.review_pending||owner.id===data.self_person||all.findIndex(x=>x.id===r.id)!==i)return false;
  return ['sick','away'].includes(timeOff(owner,r.date<data.today?data.today:r.date,data.preferences?.vacations))&&(r.date>=data.today||sickNow(owner,data.today));
 }).sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name));
}
const maySet=p=>typeof p.accessAllowed!=='function'||p.accessAllowed('time_off_set')!==false;
export const sickButton=(p,tr)=>maySet(p)&&(p.hass?.user?.is_admin||p.data.self_person)?`<button data-action="sick-report" data-page-more>${tr('Krank melden','Call In Sick')}</button>`:'';
export function sickMarkup(p,tr){
 const all=p.data.people||[],rows=all.map(x=>[x,sickNow(x,p.data.today)]).filter(([x,s])=>s&&(x.id===p.data.self_person||p.hass?.user?.is_admin));
 return rows.map(([x,s])=>`<section class="task-sick"><div class="care-row"><div class="care-copy">${x.id===p.data.self_person?`<strong>${tr('Gute Besserung!','Get well soon!')}</strong>`:`<strong data-no-i18n>${esc(x.name)}</strong>`}<small><span>${tr('Krank bis','Ill until')}</span> <span data-no-i18n>${esc(displayDate(s.end))}</span> · <span>${tr('die anderen helfen aus','the others help out')}</span></small></div>${maySet(p)?`<div class="care-actions"><button data-action="sick-over" data-id="${esc(x.id)}">${tr('Wieder gesund','Well Again')}</button></div>`:''}</div></section>`).join('');
}
/** Ended yesterday, or gone when it only started today. */
export const wellAgain=(person,s,today)=>({action:'time_off_set',people:[person],old:{kind:'sick',start:s.start,end:s.end},...(s.start<today?{new:{kind:'sick',start:s.start,end:next(today,-1)}}:{})});

/** Every click of this file. Returns true when it was one. */
/** Clicks this module answers. The page asks first, so every other click stays in step. */
export const HELP_ACTIONS=new Set(['task-break','why-task','duration-take','duration-keep','sick-over','sick-report','heavy-ok','heavy-week','heavy-share']);
export async function helpClick(p,a,k,tr,claimable){
 const saved=async(payload,notice)=>{const before=p.data.revision;await p.mutate(payload,true);if(p.data.revision!==before&&!p.error){p.notice=notice;p.render()}};
 if(a==='task-break'){toggleBreak(p,Number(k),claimable);p.render();p.shadowRoot.querySelector('[data-action="task-break"][data-id="'+Number(k)+'"]')?.focus({preventScroll:true});return true}
 if(a==='heavy-ok'){p.heavySeen=[...heavySeen(p).slice(-39),k];try{localStorage.setItem(heavyKey(p),JSON.stringify(p.heavySeen))}catch{}p.render();return true}
 if(a==='heavy-share'){
  // The suggestions cover the coming weeks as well and stand on the page of this week.
  p.weekStart=null;p.selectedDay=null;p.tab='week';void(async()=>{await p.load();if(p.tab!=='week')return;await p.householdAdviceLoad();const box=p.shadowRoot.querySelector('.household-advice');if(box){box.open=true;box.scrollIntoView({block:'start'});box.querySelector('summary')?.focus({preventScroll:true})}})();return true;
 }
 if(a==='heavy-week'){const week=k.slice(0,10);p.weekStart=week===p.data.week?null:week;p.selectedDay=null;p.tab='week';p.load();return true}
 if(a==='why-task'){p.whyTask=p.whyTask===k?'':k;p.render();return true}
 if(a==='duration-take'||a==='duration-keep'){
  const x=(p.data.insights?.durations||[]).find(y=>y.task===k);if(!x)return true;if(!p.data.settings_unlocked){openSetting(p,'tasks');return true}
  await saved({action:'task_duration',id:k,minutes:x.usual,...(a==='duration-keep'?{keep:true}:{}),...(p.token?{token:p.token}:{})},a==='duration-keep'?tr('Bleibt, wie es ist.','Stays as it is.'):tr('Dauer übernommen.','Duration updated.'));return true;
 }
 if(a==='sick-over'){const x=(p.data.people||[]).find(y=>y.id===k),s=sickNow(x,p.data.today);if(s)await saved(wellAgain(k,s,p.data.today),tr('Schön, dass es wieder geht. Neue Aufgaben kommen wieder dazu.','Good to have you back. New tasks come in again.'));return true}
 if(a==='sick-report'){
  const today=p.data.today,all=(p.data.people||[]).filter(x=>!sickNow(x,today));let who=p.data.self_person;if(!all.length)return true;
  if(p.hass?.user?.is_admin&&all.length>1)who=await p.askDialog(tr('Wer ist krank?','Who is ill?'),{title:tr('Krank melden','Call In Sick'),choices:all.map(x=>[x.id,x.name])});
  if(!who||!all.some(x=>x.id===who))return true;
  const days=await p.askDialog(tr('Bis dahin gibt es keine Aufgaben. Die anderen übernehmen oder sehen, wo Hilfe fehlt. Serien laufen danach weiter. Der ganze Haushalt sieht das.','Until then there are no tasks. The others take over or see where help is wanted. Streaks go on afterwards. The whole household can see it.'),{title:tr('Wie lange ungefähr?','For about how long?'),choices:[['0',tr('Nur heute','Just today')],['1',tr('Bis morgen','Until tomorrow')],['2',tr('Bis übermorgen','Until the day after tomorrow')],['6',tr('Eine Woche','One week')]]});
  if(!['0','1','2','6'].includes(days))return true;
  await saved({action:'time_off_set',people:[who],new:{kind:'sick',start:today,end:next(today,Number(days))}},tr('Gute Besserung! Offene Aufgaben sind neu verteilt.','Get well soon! Open tasks are shared out again.'));return true;
 }
 return false;
}

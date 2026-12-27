// How often a task comes back: plain choices first, then only what belongs to the chosen one.
import {displayDate,dayFormat,dateLocale} from './design-system.js?v=0.92.0-beta.10';
const DAY=86400000,ALL=[0,1,2,3,4,5,6];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dayNo=iso=>Date.parse(iso)/DAY,isoOf=n=>new Date(n*DAY).toISOString().slice(0,10),weekday=n=>((n+3)%7+7)%7;
const monthDay=iso=>Number(String(iso).slice(8,10))||1;
const startOf=(task,today)=>task.start_date||task.anchor||today;
export const CHOICES=['once','daily','weekly','monthly','yearly','after'];
// The usual intervals. Every other one from 1 to 52 is behind "Other interval".
const STEPS={daily:[1,2,3,4,5,6,7,10,14,21,28],weekly:[1,2,3,4,5,6,8,10,12],months:[1,2,3,4,5,6,9,12],quarters:[1,2,3],yearly:[1,2,3,4,5,10]};
const KEEP=['every','count','days','monthly_unit','monthday','monthly_flexible','after_every','after_unit'];
export const repeatChoice=task=>{const mode=task.mode||'weekly';return mode==='monthly'?task.monthly_unit==='years'?'yearly':'monthly':mode};

// What the form remembers while it is open: the settings of each choice, so that trying another one loses nothing.
const memories=new WeakMap();
function memory(panel,task){
 const key=panel.draft||panel;let all=memories.get(key);if(!all)memories.set(key,all=new Map());
 let own=all.get(task.id);if(!own)all.set(task.id,own={choices:{},styles:{},custom:false});return own;
}
export function repeatStyle(panel,task){
 if(task.mode==='monthly')return task.monthly_flexible?'flexible':'fixed';
 // Decided once from the stored rule and kept while the form is open: a second weekday must not turn "fixed" into "flexible".
 const own=memory(panel,task);return own.style||=(task.days||[]).length===Number(task.count??1)?'fixed':'flexible';
}
const defaults=(choice,start)=>({every:1,count:1,days:choice==='weekly'?[weekday(dayNo(start))]:[...ALL],...(choice==='monthly'||choice==='yearly'?{monthly_unit:choice==='yearly'?'years':'months',monthday:monthDay(start),monthly_flexible:false}:{}),...(choice==='after'?{after_every:1,after_unit:'weeks'}:{})});
const snapshot=task=>Object.fromEntries(KEEP.filter(k=>task[k]!==undefined).map(k=>[k,Array.isArray(task[k])?[...task[k]]:task[k]]));

export function setChoice(panel,task,choice){
 const today=panel.data.today,own=memory(panel,task),before=repeatChoice(task);if(!CHOICES.includes(choice)||choice===before)return;
 own.choices[before]={...snapshot(task),style:own.style};
 if(choice==='once'){const start=task.start_date;task.mode='once';task.due_date=start&&start>=today?start:task.due_date||today}
 else{
  if(before==='once'||!task.start_date)task.start_date=task.due_date||startOf(task,today);
  task.mode=choice==='yearly'?'monthly':choice;const {style,...kept}=own.choices[choice]||{};
  Object.assign(task,defaults(choice,task.start_date),kept);own.style=style;repeatStyle(panel,task);
 }
 own.custom=false;
}
export function setStyle(panel,task,style){
 const own=memory(panel,task),before=repeatStyle(panel,task);if(style===before)return;
 if(task.mode==='monthly'){task.monthly_flexible=style==='flexible';return}
 own.styles[before]={days:[...(task.days||[])],count:task.count};own.style=style;
 const kept=own.styles[style];
 if(style==='fixed'){task.days=kept?.days?.length?kept.days:[weekday(dayNo(startOf(task,panel.data.today)))];task.count=task.days.length}
 else{task.count=Math.max(1,task.days?.length||1);if(task.count===7)task.count=1;task.days=kept?.days?.length?kept.days:[...ALL];if(kept?.count)task.count=kept.count}
}
export function setEvery(panel,task,value){
 const own=memory(panel,task);if(value==='other'){own.custom=true;return}
 const [step,unit]=String(value).split(':');own.custom=false;task.every=Number(step)||1;if(unit)task.monthly_unit=unit;
}
// A weekday or a day of the month that came from the start date moves along with it.
export function followStart(panel,task,old){
 const next=task.start_date;if(!old||!next||old===next||!Number.isFinite(dayNo(next)))return;
 if(task.mode==='weekly'&&repeatStyle(panel,task)==='fixed'&&task.days?.length===1&&task.days[0]===weekday(dayNo(old)))task.days=[weekday(dayNo(next))];
 if(task.mode==='monthly'&&Number(task.monthday||1)===monthDay(old))task.monthday=monthDay(next);
}
export function syncDays(panel,task){if((task.mode||'weekly')==='weekly'&&repeatStyle(panel,task)==='fixed')task.count=Math.max(1,(task.days||[]).length)}

// The next three dates, or periods when Alltagshub picks the day. Calendar days in UTC, so a clock change never shifts them.
export function nextRepeats(task,today,style){
 const mode=task.mode||'weekly',choice=repeatChoice(task),from=startOf(task,today),start=dayNo(from),now=dayNo(today),step=Number(task.every??1),count=Number(task.count??1),days=[...(task.days||[])].sort((a,b)=>a-b),out=[];
 if(!Number.isInteger(start))return {error:'start'};
 if(mode==='after')return {dates:start>=now?[[start,start]]:[]};
 if(!Number.isInteger(step)||step<1||step>52)return {error:'every'};
 if(!days.length)return {error:'days'};
 if(mode==='weekly'&&(!Number.isInteger(count)||count<1||count>days.length))return {error:'count'};
 const add=(a,b=a)=>{if(out.length<3)out.push([a,b])};
 if(mode==='daily'){
  // A daily interval reaches every weekday it can within seven steps.
  for(let d=start+Math.max(0,Math.ceil((now-start)/step))*step,i=0;i<28&&out.length<3;i++,d+=step)if(days.includes(weekday(d)))add(d);
 }else if(mode==='weekly'){
  const base=start-weekday(start),stride=step*7;
  for(let d=base+Math.max(0,Math.floor((now-base)/stride))*stride,i=0;i<8&&out.length<3;i++,d+=stride){
   const open=days.map(n=>d+n).filter(n=>n>=Math.max(start,now));if(!open.length)continue;
   if(style==='fixed'||days.length===1)open.forEach(n=>add(n));else if(count===1&&open[0]===start)add(start);else add(open[0],open.at(-1));
  }
 }else{
  const months=step*({months:1,quarters:3}[task.monthly_unit||'months']||(choice==='yearly'?12:1)),first=new Date(start*DAY);
  for(let i=0;i<1300&&out.length<3;i++){
   const y=first.getUTCFullYear(),m=first.getUTCMonth()+i*months,a=Date.UTC(y,m,1)/DAY,b=Date.UTC(y,m+1,0)/DAY,open=[];
   if(new Date(a*DAY).getUTCFullYear()>2200)break;
   for(let d=a;d<=b;d++)if(days.includes(weekday(d)))open.push(d);
   if(!open.length)continue;
   if(style==='flexible'){const free=open.filter(d=>d>=Math.max(start,now));if(free.length)free[0]===start?add(start):add(free[0],free.at(-1));continue}
   const target=Math.min(b,a+Math.max(1,Number(task.monthday)||1)-1),hit=open.find(d=>d>=target)??open.at(-1);
   if(hit>=now&&hit>=start)add(hit);
  }
 }
 return out.length?{dates:out}:{error:'none'};
}

const ERRORS={start:['Wähle ein Startdatum.','Choose a start date.'],every:['Gib einen Abstand von 1 bis 52 ein.','Enter an interval from 1 to 52.'],days:['Wähle mindestens einen Wochentag.','Select at least one weekday.'],count:['Wähle für jede Ausführung einen eigenen Wochentag.','Allow a separate weekday for each occurrence.'],none:['Kein passender Termin. Ändere das Startdatum oder die Wochentage.','No matching date. Change the start date or weekdays.']};
const everyText=(n,unit,t)=>{
 const one={days:['Jeden Tag','Every day'],weeks:['Jede Woche','Every week'],months:['Jeden Monat','Every month'],quarters:['Jedes Quartal','Every quarter'],years:['Jedes Jahr','Every year']}[unit];
 const many={days:['Alle '+n+' Tage','Every '+n+' days'],weeks:['Alle '+n+' Wochen','Every '+n+' weeks'],months:['Alle '+n+' Monate','Every '+n+' months'],quarters:['Alle '+n+' Quartale','Every '+n+' quarters'],years:['Alle '+n+' Jahre','Every '+n+' years']}[unit];
 return Number(n)===1?t(...one):t(...many);
};
const unitOf=task=>({daily:'days',weekly:'weeks',yearly:'years'}[repeatChoice(task)]||(task.monthly_unit==='quarters'?'quarters':'months'));
const nameOf=n=>dayFormat(dateLocale(),{weekday:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2026,10,30+n)));
const own=text=>'<span data-no-i18n>'+esc(text)+'</span>',part=text=>'<span>'+esc(text)+'</span>';

/** One clear sentence and the next dates. Every part is its own text, so that all languages can translate it. */
export function repeatSummary(panel,task,t){
 const style=repeatStyle(panel,task),choice=repeatChoice(task),today=panel.data.today,next=nextRepeats(task,today,style),days=[...(task.days||[])].sort((a,b)=>a-b);
 if(next.error)return part(t(...ERRORS[next.error]));
 const line=[];
 if(choice==='after'){const n=Number(task.after_every||1),u=task.after_unit||'days',word={days:[['Tag','day'],['Tage','days']],weeks:[['Woche','week'],['Wochen','weeks']],months:[['Monat','month'],['Monate','months']],quarters:[['Quartal','quarter'],['Quartale','quarters']],years:[['Jahr','year'],['Jahre','years']]}[u]?.[n===1?0:1]||['',''];line.push(part(n+' '+t(...word))+' '+part(t('nach dem Erledigen','after completion')))}
 else line.push(part(everyText(Number(task.every??1),unitOf(task),t)));
 if(choice==='weekly'&&style==='flexible')line.push(own(Number(task.count??1)+'×')+' '+part(t('Tag nach Bedarf','flexible day')));
 else if(choice==='weekly')line.push(own(days.map(nameOf).join(', ')));
 if(['monthly','yearly'].includes(choice)){
  if(style==='flexible')line.push(part(t('Tag nach Bedarf','flexible day')));
  else if(choice==='yearly'&&next.dates[0])line.push(own(dayFormat(dateLocale(),{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(next.dates[0][0]*DAY))));
  else line.push(part(t('am','on day'))+' '+own(Number(task.monthday||1)+(t('d','e')==='d'?'.':'')));
 }
 if(choice!=='weekly'&&days.length&&days.length<7)line.push(part(t('nur','only on'))+' '+own(days.map(nameOf).join(', ')));
 const flexible=next.dates.some(([a,b])=>a!==b),dates=next.dates.map(([a,b])=>'<span class="repeat-date" data-no-i18n>'+esc(displayDate(isoOf(a))+(a===b?'':' – '+displayDate(isoOf(b))))+'</span>');
 const note=choice==='after'?t('Zum ersten Mal','For the first time'):flexible?t('Mögliche Zeiträume','Possible Periods'):t('Nächste Termine','Next Dates');
 return '<strong>'+line.join(' · ')+'</strong>'+(dates.length?'<small>'+part(note)+': '+dates.join(' · ')+'</small>':'');
}

const chip=(id,kind,value,text,on)=>`<button type="button" data-action="repeat-${kind}" data-id="${esc(id)}" data-value="${value}" aria-pressed="${on}">${esc(text)}</button>`;
/** The recurrence part of the task form. `quick` leaves out the date, which the quick form already has. */
export function repeatFields(panel,task,t,{quick=false}={}){
 const id=esc(task.id),choice=repeatChoice(task),style=repeatStyle(panel,task),today=panel.data.today,step=Number(task.every??1),names={once:t('Einmalig','One Time'),daily:t('Täglich','Daily'),weekly:t('Wöchentlich','Weekly'),monthly:t('Monatlich','Monthly'),yearly:t('Jährlich','Yearly'),after:t('Nach Erledigung','After Completion')};
 const attrs=field=>`data-kind="tasks" data-id="${id}" data-field="${field}"`,number=(field,title,value,max)=>`<label>${esc(title)}<input required type="number" inputmode="numeric" ${attrs(field)} value="${esc(value)}" min="1" max="${max}"></label>`;
 const rows=[`<div class="repeat-choice" role="group" aria-label="${esc(t('Wiederholung','Recurrence'))}"><span class="field-label">${esc(t('Wiederholung','Recurrence'))}</span><div class="care-chips">${CHOICES.map(x=>chip(task.id,'choice',x,names[x],x===choice)).join('')}</div></div>`];
 const start=quick?'':`<label>${esc(t('Startdatum','Start date'))}<input required type="date" ${attrs('start_date')} value="${esc(startOf(task,today))}" min="1900-01-01" max="2200-12-31"></label>`;
 const picks=(title,hint='')=>`<div class="repeat-days"><span class="field-label">${esc(title)}</span>${panel.days({...task,days:task.days||[]},'tasks')}${hint?`<small>${esc(hint)}</small>`:''}</div>`;
 const styles=(fixed)=>`<div class="segmented repeat-style" role="group" aria-label="${esc(t('Tag','Day'))}">${chip(task.id,'style','fixed',fixed,style==='fixed')}${chip(task.id,'style','flexible',t('Flexibel','Flexible'),style==='flexible')}</div>`;
 const helper=t('Alltagshub nimmt einen Tag, an dem es gut passt, und verteilt die Aufgaben fair.','Alltagshub picks a day that fits well and shares the tasks fairly.');
 if(choice==='once'){if(!quick)rows.push(`<label>${esc(t('Fälligkeit','Due date'))}<input required type="date" ${attrs('due_date')} value="${esc(task.due_date||today)}" min="1900-01-01" max="2200-12-31"></label>`)}
 else if(choice==='after'){
  const units=[['days',t('Tage','days')],['weeks',t('Wochen','weeks')],['months',t('Monate','months')],['quarters',t('Quartale','quarters')],['years',t('Jahre','years')]];
  rows.push(`<div class="repeat-row">${number('after_every',t('Wieder fällig nach','Due again after'),task.after_every||1,365)}<label>${esc(t('Einheit','Unit'))}<select ${attrs('after_unit')}>${units.map(([v,n])=>`<option value="${v}" ${(task.after_unit||'days')===v?'selected':''}>${esc(n)}</option>`).join('')}</select></label>${start}</div>`,`<small>${esc(t('Gezählt ab dem Tag, an dem die Aufgabe zuletzt erledigt wurde.','Counted from the day the task was last completed.'))}</small>`);
 }else{
  const unit=unitOf(task),monthly=choice==='monthly',list=STEPS[monthly?unit:choice],custom=memory(panel,task).custom;
  const options=[...(monthly&&unit==='quarters'?STEPS.quarters.map(n=>[n,'quarters']):[]),...STEPS[monthly?'months':choice].map(n=>[n,monthly?'months':unit])];
  if(!list.includes(step)&&step>=1&&step<=52)options.push([step,unit]);
  const value=n=>n[0]+(monthly?':'+n[1]:'');
  rows.push(`<div class="repeat-row"><label>${esc(t('Wie oft','How often'))}<select data-repeat-every data-id="${id}">${options.map(n=>`<option value="${value(n)}" ${!custom&&n[0]===step&&n[1]===unit?'selected':''}>${esc(everyText(n[0],n[1],t))}</option>`).join('')}<option value="other" ${custom?'selected':''}>${esc(t('Anderer Abstand …','Other interval …'))}</option></select></label>${custom?number('every',{days:t('Abstand in Tagen','Interval in days'),weeks:t('Abstand in Wochen','Interval in weeks'),months:t('Abstand in Monaten','Interval in months'),quarters:t('Abstand in Quartalen','Interval in quarters'),years:t('Abstand in Jahren','Interval in years')}[unit],task.every??1,52):''}${start}</div>`);
  if(choice==='daily')rows.push(picks(t('An diesen Tagen','On these days')));
  if(choice==='weekly')rows.push(styles(t('Feste Tage','Fixed Days')),style==='flexible'?`<div class="repeat-row">${number('count',t('Wie oft pro Woche','Times per week'),task.count??1,7)}</div>`+picks(t('Diese Tage kommen infrage','Possible days'),helper):picks(t('An diesen Tagen','On these days')));
  if(monthly||choice==='yearly')rows.push(styles(t('Fester Tag','Fixed day')),style==='flexible'?`<small>${esc(helper)}</small>`:`<div class="repeat-row">${number('monthday',t('Tag im Monat','Day of month'),task.monthday||1,31)}</div>`);
 }
 if(choice!=='once')rows.push(`<div class="task-rhythm" role="status">${repeatSummary(panel,task,t)}</div>`);
 return `<div class="task-recurrence-fields">${rows.join('')}</div>`;
}
/** Rules most households never need. They stay behind "More scheduling rules". */
export function repeatRules(panel,task,t){
 const choice=repeatChoice(task);if(choice==='once')return '';const id=esc(task.id),attrs=field=>`data-kind="tasks" data-id="${id}" data-field="${field}"`,rows=[];
 if(['monthly','yearly','after'].includes(choice))rows.push(`<div class="repeat-days"><span class="field-label">${esc(t('Nur an diesen Wochentagen','Only on these weekdays'))}</span>${panel.days({...task,days:task.days||[]},'tasks')}</div>`);
 if(choice!=='after'&&!task.event_only)rows.push(`<label>${esc(t('Mindestabstand nach dem Erledigen in Tagen (0 = keiner)','Minimum gap after completion in days (0 = none)'))}<input required type="number" inputmode="numeric" ${attrs('min_gap_days')} value="${esc(task.min_gap_days||0)}" min="0" max="365"></label>`);
 if(choice==='after'||task.min_gap_days)rows.push(panel.countFrom(task));
 if(task.assignment_kind!=='device'&&!task.event_only)rows.push(`<label>${esc(t('Wenn nicht rechtzeitig erledigt','When overdue'))}<select ${attrs('overdue_policy')}>${[['keep',t('Offen halten','Keep Open')],['move',t('Verschieben','Reschedule')],['redistribute',t('Neu verteilen','Redistribute')],['skip',t('Überspringen','Skip')]].map(([v,n])=>`<option value="${v}" ${(task.overdue_policy||'keep')===v?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`);
 rows.push(`<label class="checkline"><input type="checkbox" data-task-flag="vacation_keep" data-id="${id}" ${task.vacation_keep?'checked':''}> ${esc(t('Auch während des Urlaubs einplanen','Schedule even during vacation'))}</label>`);
 return rows.join('');
}
/** How many of the folded rules differ from the usual, so that nothing set stays unnoticed. */
export function activeRules(task){
 const after=task.mode==='after',limited=['after','monthly'].includes(task.mode)&&(task.days||[]).length<7;
 return task.mode==='once'?[task.assignment_kind==='device',Number(task.reward_points??-1)!==-1,!!task.routine_period].filter(Boolean).length:[limited,!!task.min_gap_days&&!after,task.count_from==='done'&&!!task.checklist?.length&&(after||!!task.min_gap_days),(task.overdue_policy||'keep')!=='keep',!!task.vacation_keep,task.assignment_kind==='device',Number(task.reward_points??-1)!==-1,!!task.routine_period].filter(Boolean).length;
}
/** Buttons of the form. Returns true when the page has to be drawn again. */
export function repeatClick(panel,action,id,value){
 const task=panel.draft?.tasks?.find(x=>x.id===id);if(!task||panel.busy||panel.conflict)return false;
 if(action==='repeat-choice')setChoice(panel,task,value);else if(action==='repeat-style')setStyle(panel,task,value);else return false;
 return true;
}
/** Bring the sentence, the day of the month and the weekdays up to date without drawing the page again. */
export function refreshRepeat(panel,el,task,t){
 syncDays(panel,task);const box=el.closest?.('.quick-task-editor,.task-editor-card,.task-primary-plan,.settings-content,article');if(!box)return;
 const hint=box.querySelector('.task-rhythm');if(hint)hint.innerHTML=repeatSummary(panel,task,t);
 if(el.dataset.day===undefined)box.querySelectorAll('.repeat-days [data-day]').forEach(x=>{x.checked=(task.days||[]).includes(Number(x.dataset.day))});
 const day=box.querySelector('[data-field="monthday"]');if(day&&day!==el)day.value=String(task.monthday||1);
}

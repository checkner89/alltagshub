// Everything the wall display can show, in one list. The wall itself, the live editor and
// the settings form all read it, so a new widget only has to be described here.
export function el(p,tag,text,cls){const d=p.ownerDocument||document;const n=d.createElement(tag);if(text!==undefined&&text!==null)n.textContent=String(text);if(cls)n.className=cls;return n}
export function button(p,text,handler,cls=''){const b=el(p,'button',text,cls);b.type='button';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();handler(e)});return b}

import {personStack} from './person-photo.js?v=0.92.1-beta.4';

// id, German, English, shown by default, module that must be switched on
const WIDGETS=[
 ['calendar','Termine','Appointments',true,''],
 ['meals','Essensplan','Meal Plan',true,'meals_enabled'],
 ['shopping','Einkaufsliste','Shopping List',true,'shopping_enabled'],
 ['weather','Wetter','Weather',false,''],
 ['tomorrow','Morgen im Blick','Tomorrow at a Glance',false,''],
 ['progress','Hubits','Hubits',false,'challenges_enabled'],
 ['missions','Missionen','Missions',false,'challenges_enabled'],
 ['overdue','Überfällige Aufgaben','Overdue Tasks',false,''],
 ['unassigned','Freie Aufgaben','Unassigned Tasks',false,''],
 ['pantry','Niedrige Vorräte','Low Stock',false,'pantry_enabled'],
 ['maintenance','Hauswartung','Maintenance',false,'maintenance_enabled'],
 ['projects','Projekte','Projects',false,'projects_enabled'],
 ['pets','Haustiere','Pets',true,'pets_enabled'],
 ['timetable','Stundenplan','Timetable',false,'timetable_enabled'],
 ['waste','Müllabfuhr','Waste Collection',false,''],
 ['countdown','Countdown','Countdown',false,''],
 ['note','Notiz','Note',false,''],
 ['devices','Geräte','Devices',false,''],
 ['booking','Belegt oder frei','Taken or Free',false,'booking_enabled'],
 ['polls','Abstimmungen','Polls',false,'polls_enabled'],
 ['board','Pinnwand','Board',false,'board_enabled'],
 ['trips','Nächste Reise','Next Trip',false,'trips_enabled']
];
const OPT_IN=new Set(['challenges_enabled','pets_enabled','timetable_enabled','booking_enabled','polls_enabled','board_enabled','trips_enabled']);
export const WALL_WIDGETS=WIDGETS.map(w=>w[0]);
export const WALL_WIDGET_LABELS=Object.fromEntries(WIDGETS.map(([id,de,en])=>[id,[de,en]]));
// [preference, German, English, default]: header, task area, then every widget.
export const WALL_SWITCHES=[
 ['wall_clock','Uhrzeit','Clock',true],['wall_date','Datum','Date',true],['wall_season','Jahreszeiten','Seasonal Effects',false],
 ['wall_tasks','Aufgaben','Tasks',true],['wall_empty_people','Personen ohne Aufgaben','People without tasks',false],
 ...WIDGETS.flatMap(([id,de,en,def])=>[['wall_'+id,de,en,def],...(id==='weather'?[['wall_forecast','Wettervorhersage','Weather Forecast',true]]:[])])
];
const SWITCH_DEFAULT=Object.fromEntries(WALL_SWITCHES.map(([key,,,def])=>[key,def]));
export function wallSwitch(settings,key){return settings?.[key]??SWITCH_DEFAULT[key]}
// A widget of a module that is switched off cannot be shown anywhere.
export function widgetAvailable(settings,id){const module=WIDGETS.find(w=>w[0]===id)?.[4];return !module||(OPT_IN.has(module)?settings?.[module]===true:settings?.[module]!==false)}
export function widgetVisible(settings,id){return widgetAvailable(settings,id)&&wallSwitch(settings,'wall_'+id)===true}
// Saved orders may predate newer widgets. Those follow at the end.
export function widgetOrder(layout){const known=(layout?.order||[]).filter(id=>WALL_WIDGETS.includes(id));return [...known,...WALL_WIDGETS.filter(id=>!known.includes(id))]}
export function widgetZone(layout,id){return layout?.zones?.[id]==='main'?'main':'side'}

export function sideCard(p,title,rows,empty,limit=8){
 const card=el(p,'div',null,'wall-card');card.append(el(p,'div',title,'wall-card-title'));
 if(!rows.length){card.append(el(p,'div',empty,'wall-empty'));return card}
 const list=el(p,'div',null,'wall-list');
 // [time or date, text, something at the end]. Without the text, the first entry takes its place.
 for(const [a,b,extra] of rows.slice(0,limit)){const li=el(p,'div',null,'wall-row');if(a&&b!==null)li.append(el(p,'span',a,'wall-meta'));li.append(el(p,'span',b===null?a:b,extra?'wall-row-text':''));if(extra)li.append(extra);list.append(li)}
 card.append(list);return card;
}
function meter(p,label,current,target){
 const bar=el(p,'div',null,'wall-meter'),fill=el(p,'span'),share=target>0?Math.min(100,Math.max(0,current/target*100)):0;
 bar.setAttribute('role','progressbar');bar.setAttribute('aria-label',label);bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',String(Math.max(target,0)));bar.setAttribute('aria-valuenow',String(Math.min(current,Math.max(target,0))));bar.setAttribute('aria-valuetext',current+' / '+target);
 fill.style.width=share+'%';bar.append(fill);return bar;
}
function goalRow(p,name,current,target,unit=''){
 const row=el(p,'div',null,'wall-goal'),head=el(p,'div',null,'wall-goal-head');
 head.append(el(p,'span',name),el(p,'strong',unit?current+' '+unit:current+' / '+target));row.append(head,meter(p,name,current,target));return row;
}
// One subject, one heading: the points of the household, then the shared goals. The goal that counts the same points is
// left out, but only when it really says the same. A mission with equal numbers and another purpose stays.
export function weekCard(p,t,people){
 const c=p.data?.challenges,home=c?.household,card=el(p,'div',null,'wall-card wall-week'),list=el(p,'div',null,'wall-goals'),of=(a,b)=>t(a+' von '+b,a+' of '+b);
 card.dataset.wallWidget='week';card.append(el(p,'div',t('Diese Woche','This Week'),'wall-card-title'));
 const add=(name,current,target,{bar=true,words=of(current,target)}={})=>{const row=goalRow(p,name,current,target);row.querySelector('strong').textContent=words;if(!bar)row.querySelector('.wall-meter').remove();list.append(row);return row};
 if(home?.target>0){const points=add(c.mode==='minimal'?t('Zielpunkte','goal points'):'Hubits',home.points,home.target);points.querySelector('.wall-meter').setAttribute('aria-label',t('Wochenziel des Haushalts','Household weekly goal'));if(home.goal_met)points.append(el(p,'div',t('Wochenziel erreicht','Weekly Goal Reached'),'wall-goal-done'))}
 else list.append(el(p,'div',t('Noch kein Wochenziel','No weekly goal yet'),'wall-empty'));
 const same=g=>g.id==='xp'&&home?.target>0&&g.current===home.points&&g.target===home.target,names={xp:t('Gemeinsam Hubits sammeln','Earn Hubits together'),tasks:t('Aufgaben','Tasks'),team:t('Mitgemacht','Took Part')};
 for(const g of (c?.goals||[]).filter(g=>names[g.id]&&g.target>0&&!same(g)))add(names[g.id],Math.min(g.current,g.target),g.target,{bar:g.id!=='team'});
 for(const m of sharedMissions(c).slice(0,6))add(m.title,Math.min(m.current,m.target),m.target);
 for(const x of teamShares(p,c,people))add(x.name,x.percent,100,{words:x.percent+' %'}).querySelector('.wall-goal-head span').dataset.noI18n='';
 card.append(list);return card;
}
const sharedMissions=c=>(c?.missions||[]).filter(m=>m.shared&&m.status==='active'&&!m.hidden);
// The server only sends people who agreed to be compared, and only as a share of their own goal.
const teamShares=(p,c,people)=>{const names=people&&new Set((p.data.people||[]).filter(x=>people.includes(x.id)).map(x=>x.name));return (c?.team||[]).filter(x=>Number.isFinite(x.percent)&&(!names||names.has(x.name)))};
function progressCard(p,t,people){
 const c=p.data?.challenges,unit=c?.mode==='minimal'?t('Zielpunkte','goal points'):'Hubits',card=sideCard(p,c?.mode==='minimal'?t('Wochenziel','Weekly Goal'):t('Hubits diese Woche','Hubits This Week'),[],'');
 card.lastElementChild.remove();
 if(!c?.household?.target){card.append(el(p,'div',t('Noch kein Wochenziel','No weekly goal yet'),'wall-empty'));return card}
 const total=el(p,'div',null,'wall-goal-total');total.append(el(p,'strong',c.household.points),el(p,'span','/ '+c.household.target+' '+unit));
 card.append(total,meter(p,t('Wochenziel des Haushalts','Household weekly goal'),c.household.points,c.household.target));
 if(c.household.goal_met)card.append(el(p,'div',t('Wochenziel erreicht','Weekly Goal Reached'),'wall-goal-done'));
 const team=teamShares(p,c,people);
 if(team.length){const list=el(p,'div',null,'wall-goals');for(const x of team)list.append(goalRow(p,x.name,x.percent,100,'%'));card.append(list)}
 return card;
}
function missionCard(p,t){
 const c=p.data?.challenges,names={xp:t('Gemeinsam Hubits sammeln','Earn Hubits together'),tasks:t('Aufgaben gemeinsam meistern','Complete tasks together'),team:t('Alle geplanten Mitglieder machen mit','Every scheduled member contributes')};
 const rows=[...sharedMissions(c).map(m=>[m.title,m.current,m.target]),...(c?.goals||[]).filter(g=>names[g.id]&&g.target>0).map(g=>[names[g.id],g.current,g.target])];
 const card=sideCard(p,t('Gemeinsame Missionen','Shared Missions'),[],t('Noch keine Missionen','No missions yet'));
 if(rows.length){card.lastElementChild.remove();const list=el(p,'div',null,'wall-goals');for(const [name,current,target] of rows.slice(0,6))list.append(goalRow(p,name,Math.min(current,target),target));card.append(list)}
 return card;
}
const shortDay=(p,day)=>{try{return new Intl.DateTimeFormat(p.hass?.locale?.language||'en',{day:'numeric',month:'numeric',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'))}catch{return day}};
const byDate=(a,b)=>String(a.date).localeCompare(String(b.date))||String(a.name).localeCompare(String(b.name));
// The widgets that only need the data already loaded for this account. Calendar and weather
// load their own data and stay in wall-ui.js.
export function dataWidget(p,t,id,people){
 const d=p.data||{},mine=r=>!people||!r.person||people.includes(r.person),count=(title,n)=>title+(n?' · '+n:''),quiet=(rows,...lists)=>{if(!rows.length&&lists.every(Array.isArray))card.dataset.wallQuiet=''};
 let card;
 if(id==='meals'){
  const slots={breakfast:t('Frühstück','Breakfast'),lunch:t('Mittag','Lunch'),dinner:t('Abend','Dinner'),snack:'Snack'};
  card=sideCard(p,t('Essen','Meals'),(d.today_meals?.items||[]).map(m=>{
   return [slots[m.slot]||'',m.title,personStack(p,(m.diners||[]).filter(x=>!people||people.includes(x)),t('Isst mit','Eating'))];
  }),t('Noch nichts geplant','Nothing planned yet'),20);quiet(d.today_meals?.items||[],d.today_meals?.items);
 }else if(id==='shopping'){
  const items=(d.shopping||[]).filter(x=>!x.done);card=sideCard(p,count(t('Einkaufsliste','Shopping List'),items.length),items.map(x=>[x.name,null,x.quantity?el(p,'span',x.quantity,'wall-end'):null]),t('Alles da','All stocked'),30);quiet(items,d.shopping);
 }else if(id==='progress')card=progressCard(p,t,people);
 else if(id==='missions')card=missionCard(p,t);
 else if(id==='overdue'){
  const seen=new Set(),rows=[...(d.overdue||[]),...(d.rows||[]).filter(r=>r.date<d.today)].filter(r=>!r.done&&!r.skipped&&mine(r)&&!seen.has(r.id)&&seen.add(r.id)).sort(byDate);
  card=sideCard(p,count(t('Überfällig','Overdue'),rows.length),rows.map(r=>[shortDay(p,r.date),r.name]),t('Nichts überfällig','Nothing overdue'));quiet(rows,d.rows,d.overdue);
 }else if(id==='unassigned'){
  const rows=[...(d.overdue||[]),...(d.rows||[])].filter((r,i,all)=>!r.done&&!r.skipped&&!r.person&&all.findIndex(x=>x.id===r.id)===i).sort(byDate);
  card=sideCard(p,count(t('Freie Aufgaben','Unassigned Tasks'),rows.length),rows.map(r=>[shortDay(p,r.date),r.name]),t('Alles verteilt','Everything is assigned'));quiet(rows,d.rows,d.overdue);
 }else if(id==='pantry'){
  const rows=(d.pantry||[]).filter(x=>x.quantity<x.minimum).sort((a,b)=>a.name.localeCompare(b.name)),units=typeof p.pantryUnits==='function'?p.pantryUnits():[];
  card=sideCard(p,count(t('Geht zur Neige','Running low'),rows.length),rows.map(x=>[x.name,null,el(p,'span',x.quantity+' '+(units.find(u=>u[0]===x.unit)?.[1]||x.unit||''),'wall-end')]),t('Alles da','All stocked'),30);quiet(rows,d.pantry);
 }else if(id==='maintenance'){
  const rows=(d.maintenance||[]).filter(x=>['overdue','soon'].includes(x.status)).sort((a,b)=>String(a.due).localeCompare(String(b.due)));
  card=sideCard(p,count(t('Hauswartung','Maintenance'),rows.length),rows.map(x=>[shortDay(p,x.due),x.name+(x.status==='overdue'?' · '+t('überfällig','overdue'):'')]),t('Nichts fällig','Nothing due'));quiet(rows,d.maintenance);
 }else if(id==='projects'){
  const rows=(d.projects||[]).filter(x=>x.total>0&&x.done<x.total);
  card=sideCard(p,t('Projekte','Projects'),[],t('Keine offenen Projekte','No open projects'));
  if(rows.length){card.lastElementChild.remove();const list=el(p,'div',null,'wall-goals');for(const x of rows.slice(0,6))list.append(goalRow(p,x.name,x.done,x.total));card.append(list)}
 }
 return card;
}

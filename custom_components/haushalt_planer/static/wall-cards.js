// The cards that came with 0.91 and everything a single display can set for itself: when it dims, how
// fast the photos change, what it shows in the morning and in the evening. Pure rules first, drawing after.
import {el,button,sideCard,WALL_WIDGETS,widgetAvailable} from './wall-widgets.js?v=0.91.0-beta.13';
import {timetableWall} from './timetable-card.js?v=0.91.0-beta.13';

const DEFAULTS={night_from:'22:00',night_to:'06:00',night_dim:45,photo_seconds:20,clock_size:100,done_tasks:'line',rest_first:false,waste:'',note_title:'',note:'',countdowns:[],devices:[],devices_tap:true,timetable_range:'day',parts:{},home_only:false,home_cards:{},motion:[],motion_dark:0,burn_in:false};
/** A display follows the default display in everything it does not set itself. */
export function wallOptions(prefs,profile){
 const own=profile?.options||{},base={...DEFAULTS,...(prefs?.wall_options||{})};
 return {...base,rest_first:false,...(profile?{}:{rest_first:base.rest_first}),idle:Number(prefs?.wall_idle??5),photos:prefs?.wall_photos||'',night:prefs?.wall_night!==false,...own};
}
const minutes=clock=>Number(clock.slice(0,2))*60+Number(clock.slice(3,5));
/** Is it between two clock times? A span may run over midnight. */
export function within(from,to,now){const a=minutes(from),b=minutes(to),n=minutes(now);return a<=b?n>=a&&n<b:n>=a||n<b}
export function dayPart(options,now){return Object.keys(options.parts||{}).find(k=>within(options.parts[k].from,options.parts[k].to,now))||''}
/** The cards of the current time of day, or null for the usual ones. A switched off module stays away. */
export function partCards(options,part,prefs){const row=options.parts?.[part];return row?row.cards.filter(id=>id==='tasks'||WALL_WIDGETS.includes(id)&&widgetAvailable(prefs,id)):null}
const DAY=86400000,at=day=>Date.parse(day+'T12:00:00Z');
export function countdownRows(rows,today){
 return (rows||[]).map(x=>{
  let date=x.date;
  if(x.yearly){const next=y=>{const d=y+date.slice(4);return date.endsWith('-02-29')&&!(y%4===0&&y%100!==0||y%400===0)?y+'-02-28':d},year=Number(today.slice(0,4));date=next(year)<today?next(year+1):next(year);if(date<x.date)date=x.date}
  return {title:x.title,date,days:Math.round((at(date)-at(today))/DAY)};
 }).filter(x=>x.days>=0).sort((a,b)=>a.days-b.days||a.title.localeCompare(b.title));
}

const language=p=>p.hass?.locale?.language||'en';
const longDay=(p,day,weekday=true)=>{try{return new Intl.DateTimeFormat(language(p),{...(weekday?{weekday:'short'}:{}),day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'))}catch{return day}};
const inDays=(t,n)=>n===0?t('Heute','Today'):n===1?t('Morgen','Tomorrow'):t('in '+n+' Tagen','in '+n+' days');
const own=node=>{node.dataset.noI18n='';return node};

function countdownCard(p,t,o){
 const rows=countdownRows(o.countdowns,p.data?.today||'').slice(0,6),card=sideCard(p,t('Countdown','Countdown'),[],t('Noch nichts eingetragen','Nothing entered yet'));
 if(!rows.length)return card;
 card.lastElementChild.remove();const list=el(p,'div',null,'wall-countdowns');
 for(const x of rows){const row=el(p,'div',null,'wall-countdown'),copy=el(p,'div',null,'wall-countdown-copy');copy.append(own(el(p,'strong',x.title)),el(p,'span',longDay(p,x.date),'wall-meta'));
  if(x.days<2)row.append(copy,el(p,'span',inDays(t,x.days),'wall-countdown-near'));
  else{const count=el(p,'span',null,'wall-countdown-days');count.append(el(p,'strong',x.days),el(p,'span',t('Tage','days')));row.append(copy,count)}list.append(row)}
 card.append(list);return card;
}
function noteCard(p,t,o){
 const card=sideCard(p,o.note_title||t('Notiz','Note'),[],t('Noch keine Notiz','No note yet'));if(o.note_title)own(card.firstElementChild);
 if(o.note){card.lastElementChild.remove();card.append(own(el(p,'p',o.note,'wall-note')))}return card;
}
export const wasteCalendar=(p,o)=>o.waste||p.data?.collection?.calendar||'';
function wasteCard(p,t,o,rows){
 const id=wasteCalendar(p,o),live=p.hass?.states?.[id],a=live?.attributes||{},today=p.data?.today||'',seen=new Set();
 let list=(rows||[]).map(e=>({day:String(e.start||'').slice(0,10),name:String(e.summary||'')}));
 // Without the list, the calendar itself still names its next event.
 if(!list.some(x=>x.name)&&a.message&&a.start_time)list=[{day:String(a.start_time).slice(0,10),name:String(a.message)}];
 list=list.filter(x=>x.name&&x.day>=today&&!seen.has(x.day+x.name)&&seen.add(x.day+x.name)).sort((x,y)=>x.day.localeCompare(y.day)).slice(0,6);
 const card=sideCard(p,t('Müllabfuhr','Waste collection'),list.map(x=>[x.name,null,el(p,'span',at(x.day)-at(today)<2*DAY?inDays(t,Math.round((at(x.day)-at(today))/DAY)):longDay(p,x.day),'wall-end')]),!id?t('Wähle in der Einrichtung den Abfallkalender','Choose the collection calendar in the setup'):live?t('Keine Abholung geplant','No pickup planned'):t('Kalender nicht verfügbar','Calendar unavailable'));
 for(const n of card.querySelectorAll('.wall-row-text'))own(n);
 if(list[0]&&at(list[0].day)-at(today)===DAY)card.append(el(p,'p',t('Heute Abend rausstellen','Put it out tonight'),'wall-card-hint'));
 return card;
}

// ---- devices --------------------------------------------------------------------------------------------------------
const TOGGLE=new Set(['light','switch','input_boolean','fan']),RUN=new Set(['scene','script']),ON=new Set(['on','open','opening','playing','heat','cool','auto','heat_cool','unlocked']);
const PATH={light:'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z',plug:'M9 3v5M15 3v5M6.5 8h11v3a5.500 5.500 0 0 1-11 0ZM12 16.500V21',temperature:'M10 13.800V5.500a2 2 0 1 1 4 0v8.300a4 4 0 1 1-4 0ZM12 9.500v6',cover:'M4 4h16M5.500 4v16M18.500 4v16M5.500 8.500h13M5.500 13h13M5.500 17.500h13',lock:'M6 11h12v9H6ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3',run:'M8 5.500v13l10-6.500Z',door:'M6 21V4h12v17M4 21h16M14.500 12.500v.1',media:'M4 6h16v10H4ZM9 20h6',value:'M4 18V9M10 18V5M16 18v-7M21 18H3'};
function picture(id,a){const kind=id.split('.')[0],c=a.device_class||'';return PATH[kind==='light'?'light':['switch','input_boolean','fan'].includes(kind)?'plug':kind==='climate'||c==='temperature'?'temperature':kind==='cover'?'cover':kind==='lock'?'lock':RUN.has(kind)?'run':kind==='binary_sensor'?'door':kind==='media_player'?'media':'value']}
function stateText(p,t,entity,id){
 if(!entity||['unavailable','unknown'].includes(entity.state))return RUN.has(id.split('.')[0])&&entity?.state==='unknown'?t('Starten','Run'):t('Nicht erreichbar','Unavailable');
 const a=entity.attributes||{};if(RUN.has(id.split('.')[0]))return entity.state==='on'?t('Läuft','Running'):t('Starten','Run');
 if(id.startsWith('climate.')&&Number.isFinite(a.current_temperature))return a.current_temperature+' '+(p.hass?.config?.unit_system?.temperature||'°C');
 try{const text=p.hass.formatEntityState?.(entity);if(typeof text==='string'&&text)return text}catch{}
 if(a.unit_of_measurement)return entity.state+' '+a.unit_of_measurement;
 return {on:t('An','On'),off:t('Aus','Off'),open:t('Offen','Open'),closed:t('Geschlossen','Closed'),locked:t('Verschlossen','Locked'),unlocked:t('Offen','Open')}[entity.state]||entity.state;
}
const deviceKey=(p,o)=>JSON.stringify(o.devices.map(id=>[p.hass?.states?.[id]?.state,p.hass?.states?.[id]?.attributes?.current_temperature,p.wallState?.pressed?.[id]]));
function devicesCard(p,t,o,api){
 const card=sideCard(p,t('Zuhause','Home'),[],t('Wähle in der Einrichtung Lampen, Temperaturen und andere Geräte','Choose lamps, temperatures and other devices in the setup'));card.dataset.wallDevices=deviceKey(p,o);
 if(!o.devices.length)return card;
 card.lastElementChild.remove();const grid=el(p,'div',null,'wall-devices');
 for(const id of o.devices){
  const entity=p.hass?.states?.[id],kind=id.split('.')[0],can=o.devices_tap!==false&&api.allowed()&&!!entity&&entity.state!=='unavailable'&&(TOGGLE.has(kind)||RUN.has(kind)),wait=p.wallState?.pressed?.[id];
  const on=ON.has(wait||entity?.state),tile=can?button(p,'',()=>press(p,id,kind,on,api),'wall-device'):el(p,'div',null,'wall-device'),mark=el(p,'span',null,'wall-device-icon'),copy=el(p,'span',null,'wall-device-copy');
  mark.setAttribute('aria-hidden','true');mark.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+picture(id,entity?.attributes||{})+'"/></svg>';
  copy.append(own(el(p,'span',entity?.attributes?.friendly_name||id,'wall-device-name')),el(p,'strong',wait?t(wait==='on'?'An':'Aus',wait==='on'?'On':'Off'):stateText(p,t,entity,id)));tile.append(mark,copy);
  if(on)tile.classList.add('is-on');if(can){tile.dataset.wallFocus='device-'+id;if(TOGGLE.has(kind))tile.setAttribute('aria-pressed',String(on))}grid.append(tile);
 }
 card.append(grid);return card;
}
/** Switches with the rights of the signed-in Home Assistant account. The tile answers at once and follows the real state. */
async function press(p,id,kind,on,api){
 const s=p.wallState;if(!s)return;api.touched();const pressed=s.pressed||(s.pressed={});
 if(pressed[id])return;if(TOGGLE.has(kind))pressed[id]=on?'off':'on';api.refresh();
 try{await p.hass.callService(TOGGLE.has(kind)?'homeassistant':kind,TOGGLE.has(kind)?(on?'turn_off':'turn_on'):'turn_on',{entity_id:id})}catch{delete pressed[id];api.refresh();return}
 setTimeout(()=>{delete pressed[id];if(p.wallState===s)api.refresh()},1500);
}
export function refreshDevices(p,t,o,api,place){const old=p.shadowRoot?.querySelector('.wall [data-wall-devices]');if(!old||old.dataset.wallDevices===deviceKey(p,o))return;const focus=old.contains(p.shadowRoot.activeElement)?p.shadowRoot.activeElement.dataset.wallFocus:'',card=devicesCard(p,t,o,api);place(card);old.replaceWith(card);if(focus)[...card.querySelectorAll('[data-wall-focus]')].find(n=>n.dataset.wallFocus===focus)?.focus({preventScroll:true})}

/** One of the cards above, or undefined for every other card. */
export function newCard(p,t,id,{options:o,people,part,waste,api}){
 if(id==='timetable')return timetableWall(p,t,{people,evening:part==='evening',week:o.timetable_range==='week'});
 if(id==='waste')return wasteCard(p,t,o,waste);
 if(id==='countdown')return countdownCard(p,t,o);
 if(id==='note')return noteCard(p,t,o);
 if(id==='devices')return devicesCard(p,t,o,api);
}

/** Lists give up their last lines before a card is cut off at the bottom of the screen. */
export function fitWall(p,t,root,{expand,open,fixed=new Set()}){
 const body=root.querySelector('.wall-body');if(!body)return;
 const flows=getComputedStyle(body).overflowY==='auto',areas=flows?[body]:[...root.querySelectorAll('.wall-main,.wall-side')];
 // A phone is scrolled anyway. There every line stays.
 if(flows&&root.clientWidth<600)return;
 const over=n=>n.scrollHeight-n.clientHeight>2;
 const [main,side]=['.wall-main','.wall-side'].map(x=>root.querySelector(x));
 // A full column hands cards over while the other one has room. Cards that were placed by hand stay.
 if(!flows&&main&&side&&over(side)&&!over(main)){
  let more=main.querySelector('.wall-main-widgets');const made=!more;if(made){more=el(p,'div',null,'wall-main-widgets');main.append(more)}
  for(const card of [...side.children].reverse()){if(!over(side)||side.childElementCount<2)break;if(fixed.has(card.dataset.wallWidget))continue;const next=card.nextSibling,first=more.querySelector('[data-wall-moved]');card.dataset.wallMoved='';more.insertBefore(card,first);if(over(main)){delete card.dataset.wallMoved;side.insertBefore(card,next)}}
  if(made&&!more.childElementCount)more.remove();
 }
 for(const area of areas){
  if(over(area))for(const x of area.querySelectorAll('.tt-wall .is-past'))x.hidden=true;
  const lists=[...area.querySelectorAll('.wall-card[data-wall-widget] .wall-list')].filter(x=>!open.has(x.closest('[data-wall-widget]').dataset.wallWidget)).map(list=>({list,rows:[...list.children],shown:list.children.length,more:null}));
  for(let turn=0;turn<40&&area.scrollHeight>area.clientHeight+2;turn++){
   const x=lists.filter(x=>x.shown>3).sort((a,b)=>b.shown-a.shown)[0];if(!x)break;
   const height=x.rows[0].offsetHeight+8,cut=Math.min(x.shown-3,Math.max(1,Math.floor((area.scrollHeight-area.clientHeight)/height/Math.max(1,lists.filter(y=>y.shown>=x.shown).length))));
   for(let i=0;i<cut;i++)x.rows[--x.shown].hidden=true;
   if(!x.more){const id=x.list.closest('[data-wall-widget]').dataset.wallWidget;x.more=button(p,'',()=>expand(id),'wall-more');x.more.dataset.wallFocus='more-'+id;x.list.after(x.more);x.rows[--x.shown].hidden=true}
   x.more.textContent='+ '+(x.rows.length-x.shown)+' '+t('weitere','more');
  }
  const fade=()=>area.classList.toggle('is-more',area.scrollHeight-area.clientHeight-area.scrollTop>12);fade();area.addEventListener('scroll',fade,{passive:true});
 }
}

// The standard wall display: one calm page instead of single cards. Time, picture and weather at the top, one strip for
// what matters today, a column per person, the week next to them and the quiet facts at the bottom.
// Nothing is fetched or built twice here. The parts come finished from wall-ui.js, with their rights, buttons and
// listeners, and only move to their place. A display that somebody arranged keeps its own arrangement.
import {el,weekCard,WALL_WIDGETS} from './wall-widgets.js?v=0.93.0-beta.2';

const svg=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+d+'"/></svg>';
const CLOUD='M6 15a4 4 0 1 1 .7-7.900A5.800 5.800 0 0 1 18 8.300a3.500 3.500 0 0 1-.6 6.700Z',SUN='M12 7.500a4.500 4.500 0 1 0 0 9a4.500 4.500 0 1 0 0-9ZM12 2v2.200M12 19.800V22M2 12h2.200M19.800 12H22M4.900 4.900l1.600 1.600M17.500 17.500l1.600 1.600M4.900 19.100l1.600-1.600M17.500 6.500l1.600-1.600',MOON='M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',WIND='M3 9h11a3 3 0 1 0-3-3M3 13h15.500a2.500 2.500 0 1 1-2.500 2.500M3 17h7a2 2 0 1 1-2 2';
const WEATHER={sunny:SUN,'clear-night':MOON,cloudy:'M6 19a5 5 0 1 1 .8-9.900A7 7 0 0 1 20 11a4.100 4.100 0 0 1-1 8Z',partlycloudy:'M8.200 7.700a4 4 0 0 1 7.300 1.500M10.500 1.500v1.700M4.600 3.900l1.200 1.200M2.500 9.700h1.700M16.400 3.900l-1.200 1.200M7 20a4 4 0 1 1 .7-7.900A5.500 5.500 0 0 1 18.300 13.700A3.200 3.200 0 0 1 17.500 20Z',
 rainy:CLOUD+'M8 18l-1 3M13 18l-1 3M18 18l-1 3',pouring:CLOUD+'M7 18l-1.500 4M11 18l-1.500 4M15 18l-1.500 4M19 18l-1.500 4',snowy:CLOUD+'M7.500 19v.1M12 18.500v.1M16.500 19v.1M9.700 22v.1M14.300 22v.1','snowy-rainy':CLOUD+'M8 18l-1 3M12.500 19v.1M12.500 22v.1M18 18l-1 3',hail:CLOUD+'M8 18.500v.1M12.500 21.500v.1M17 18.500v.1M8 22v.1M17 22v.1',
 lightning:CLOUD+'M13 12.500l-3 4.500h4l-3 5','lightning-rainy':CLOUD+'M13 12.500l-3 4.500h4l-3 5M6.500 18l-1 3M18.500 18l-1 3',fog:'M5 8a6 6 0 0 1 11.500 1M3 12.500h15M6 16.500h15M4 20.500h12',windy:WIND,'windy-variant':WIND,exceptional:'M12 3 2.500 20h19ZM12 9.500v5M12 17.300v.1'};
const ICONS={calendar:'M3 5h18v16H3ZM7 3v4m10-4v4M3 10h18',meals:'M2 11h20Q20 21 12 21T2 11ZM8 7q-2-2 0-4m5 4q-2-2 0-4m5 4q-2-2 0-4',shopping:'M2 3h3l3 13h11l3-10H6M10 20h.1m7.900 0h.1',overdue:'M4 12l5 5L20 6',unassigned:'M4 12l5 5L20 6',pantry:'M4 8h16v12H4ZM3 4h18v4H3ZM10 12h4',maintenance:'M14.500 6.500a4 4 0 0 0-5.300 4.900L3.500 17a2 2 0 0 0 3 3l5.600-5.700a4 4 0 0 0 4.900-5.300l-2.500 2.500-2.500-2.500Z',
 pay:'M3 6h18v12H3ZM3 10h18M7 14.500h4',pet:'M6 13v3q0 6 6 6t6-6v-3M8 5q4-2 8 0M8 4 6 2Q2 3 1 12q2 3 5 1ZM16 4l2-2q4 1 5 10-2 3-5 1ZM9 11v1m6-1v1m-4 4h2l-1 1Z'};
const icon=(p,d,cls)=>{const n=el(p,'span',null,cls);n.setAttribute('aria-hidden','true');n.innerHTML=svg(d);return n};
const own=n=>{n.dataset.noI18n='';return n};

/** Nobody arranged anything: the cards stand in their usual order, size and column. */
export function plainLayout(layout={}){
 const places=(layout.order||[]).map(id=>WALL_WIDGETS.indexOf(id)).filter(i=>i>=0),sizes=Object.values(layout.card_sizes||{});
 return places.every((x,i)=>!i||places[i-1]<x)&&(layout.size||'balanced')==='balanced'&&(layout.density||'normal')==='normal'&&(layout.side||'right')==='right'&&
  (layout.width_percent??null)===null&&!Object.keys(layout.zones||{}).length&&sizes.every(x=>x==='normal');
}
/** The switches that fill the page. What a household does not use stays in one line at the bottom. */
export const PAGE_CARDS=['clock','date','season','tasks','weather','calendar','meals','shopping','overdue','progress','missions','pets'];
/** What a display shows: one finished page, cards somebody arranges, or only the calendar. */
export const viewKind=(layout,background,calendar)=>calendar?'calendar':plainLayout(layout)&&background==='theme'?'page':'cards';
/** Cards of their own differ from the page in one value only, the column width everybody sees in the settings. Older versions know it too. */
export const OWN_WIDTH=30;
/** Old browsers without container queries keep the cards, they could not lay this page out. */
const able=p=>{const css=p.ownerDocument?.defaultView?.CSS;return !css?.supports||css.supports('container-type','size')};
export const householdFits=(p,{layout,background,part,calendar,room,locked,edit})=>!room&&!locked&&!edit&&!calendar&&!part&&background==='theme'&&p.getAttribute?.('data-look')==='new'&&plainLayout(layout)&&able(p);

/** The head shows the weather without a frame. Place, unit, condition and lows stay, so nothing is lost. */
export function headWeather(p,t,{state,rows,name,unit,condition}){
 const card=el(p,'div',null,'wall-weather wall-head-weather'),attrs=state?.attributes||{};card.dataset.wallWeather='';card.dataset.wallWidget='weather';
 if(!state){if(name)card.dataset.wallMissing='';card.append(el(p,'div',name?t('Wetter nicht verfügbar','Weather unavailable'):t('Wetterentität auswählen','Choose a weather entity'),'wall-empty'));return card}
 const language=p.hass?.locale?.language||'en',number=v=>{try{return new Intl.NumberFormat(language,{maximumFractionDigits:1}).format(v)}catch{return String(v)}};
 const known=typeof attrs.temperature==='number'&&Number.isFinite(attrs.temperature),temp=own(el(p,'div',null,'wall-weather-temp')),words=condition(state.state);
 // One unit, one size: the degree sign and its letter stay together behind the number.
 temp.append(known?number(attrs.temperature):'—');if(known&&unit)temp.append(el(p,'small','\u202f'+unit));
 const summary=el(p,'div',null,'wall-weather-summary'),side=el(p,'div',null,'wall-weather-side');
 if(attrs.friendly_name)side.append(own(el(p,'strong',attrs.friendly_name,'wall-weather-source')));side.append(el(p,'span',t(words[0],words[1]),'wall-weather-condition'));
 summary.append(icon(p,WEATHER[state.state]||CLOUD,'wall-weather-icon'),temp,side);card.append(summary);
 if(rows?.length){
  const list=el(p,'div',null,'wall-forecast');let format;try{format=new Intl.DateTimeFormat(language,{weekday:'short',timeZone:p.hass?.config?.time_zone||undefined})}catch{format=new Intl.DateTimeFormat('en',{weekday:'short'})}
  for(const r of rows.slice(0,3)){
   const day=el(p,'div',null,'wall-forecast-day'),high=Number.isFinite(r.temperature)?Math.round(r.temperature)+'°':'—',low=Number.isFinite(r.templow)?Math.round(r.templow)+'°':'',about=typeof r.condition==='string'?condition(r.condition):null;
   day.append(own(el(p,'span',format.format(new Date(r.datetime)).replace(/\.$/,''))));
   if(about){const mark=icon(p,WEATHER[r.condition]||CLOUD,'wall-forecast-icon');day.append(mark,el(p,'span',t(about[0],about[1]),'wall-hear'));day.title=t(about[0],about[1])}
   day.append(own(el(p,'strong',high)));if(low)day.append(own(el(p,'span',low,'wall-forecast-low')));list.append(day);
  }
  // Two digits below zero are longer than the line: weekday and symbol above, both numbers below.
  if(rows.slice(0,3).some(r=>r.temperature<=-9.5||r.templow<=-9.5))list.dataset.wallTight='';
  card.append(list);
 }else if(Array.isArray(rows))card.append(el(p,'small',t('Keine Tagesvorhersage verfügbar','Daily forecast unavailable'),'wall-weather-note'));
 return card;
}

const QUIET={calendar:['Heute keine Termine','No appointments today'],meals:['Essen noch offen','Meals still open'],shopping:['Einkaufsliste leer','Shopping list is empty'],overdue:['Nichts überfällig','Nothing overdue'],unassigned:['Alles verteilt','Everything is assigned'],pantry:['Vorräte reichen','Stock is fine'],maintenance:['Keine Wartung fällig','No maintenance due'],pets:['Für die Tiere nichts geplant','Nothing planned for the pets']};
/** The dog on the strip gets a face, so the line is understood from the other side of the room. */
export function markLeash(p,box){for(const line of box.querySelectorAll('.wall-leash'))if(!line.querySelector('svg'))line.prepend(icon(p,ICONS.pet,'wall-note-icon'));return box}

/**
 * Puts the finished parts in their places. `root` already holds .wall-top and .wall-body. Everything that moves keeps its
 * node, and a card that cannot be shortened without losing something stays a card.
 */
export function composeHousehold(p,t,root,{top,body,when,season,controls=[],events=null,failed=false,people=null,dues=[]}){
 root.dataset.wallLayoutView='household';
 const find=id=>body.querySelector('.wall-card[data-wall-widget="'+id+'"],.wall-weather[data-wall-widget="'+id+'"]');
 // ---- head
 const head=el(p,'div',null,'wall-head'),found=find('weather'),missing=!!found&&'wallMissing' in found.dataset,weather=missing?null:found,parts=[];if(missing)found.remove();
 if(when?.childElementCount){head.append(when);parts.push('when')}else when?.remove();
 if(season){head.append(season);parts.push('season')}
 if(weather){head.append(weather);parts.push('weather')}
 head.dataset.wallHead=parts.join(' ');
 // ---- the strip: pets that stay on the lead, and the one thing that lasts all day
 const notes=el(p,'div',null,'wall-notes'),calendar=find('calendar');
 const single=events?.length===1&&!failed&&String(events[0].start||'').length<=10&&calendar&&!calendar.dataset.wallDiscreet&&calendar.querySelector('.wall-row');
 if(single){
  // The words come from the finished row, so the strip can never say more than the card was allowed to.
  const [time,name]=single.children,line=el(p,'div',null,'wall-day-event');line.dataset.wallWidget='calendar';name.className='wall-day-title';name.dataset.noI18n='';time.className='wall-day-time';
  line.append(icon(p,ICONS.calendar,'wall-note-icon'),name,time);notes.append(line);calendar.remove();
 }
 // A payment that is due stands with the warnings, without the amount: everybody who walks past can read this.
 for(const x of dues.slice(0,2)){const line=el(p,'div',null,'wall-due');line.append(icon(p,ICONS.pay,'wall-note-icon'),own(el(p,'strong',x.title)),el(p,'span',x.late?t('Zahlung überfällig','Payment overdue'):t('Zahlung heute fällig','Payment due today')));notes.prepend(line)}
 top.replaceChildren(...(parts.length?[head]:[]),notes);
 // ---- the week: points and shared goals are one subject
 const progress=find('progress'),missions=find('missions');
 if(progress&&missions){const week=weekCard(p,t,people);progress.replaceWith(week);missions.remove()}
 // ---- what is empty needs one line at the bottom, not a card
 const foot=el(p,'div',null,'wall-foot'),quiet=el(p,'div',null,'wall-quiet');
 for(const card of [...body.querySelectorAll('[data-wall-quiet]')]){
  const id=card.dataset.wallWidget;if(!QUIET[id])continue;
  const line=el(p,'span',null,'wall-quiet-item');line.dataset.wallWidget=id;line.append(icon(p,ICONS[id==='pets'?'pet':id],'wall-quiet-icon'),el(p,'span',t(...QUIET[id])));quiet.append(line);card.remove();
 }
 if(missing){const line=el(p,'span',null,'wall-quiet-item');line.dataset.wallWidget='weather';line.append(icon(p,CLOUD,'wall-quiet-icon'),el(p,'span',t('Wetter gerade nicht verfügbar','Weather unavailable right now')));quiet.append(line)}
 if(quiet.childElementCount)foot.append(quiet);foot.append(...controls);
 // ---- the columns
 // Upright, everything stands in one column: today's appointments, the tasks, and then the rest under a name of its own.
 const main=body.querySelector('.wall-main'),side=body.querySelector('.wall-side'),persons=main?.querySelectorAll('.wall-person').length||0;
 if(side&&!side.childElementCount)side.remove();if(main&&!main.childElementCount)main.remove();
 body.dataset.wallPersons=persons>3?'many':String(persons);body.classList.toggle('wall-single',body.querySelectorAll('.wall-main,.wall-side').length<2);
 const first=side?.querySelector(':scope>.wall-card[data-wall-widget=calendar]'),others=side?[...side.children].filter(n=>n!==first):[];
 if(main?.parentNode===body&&side?.parentNode===body&&others.length){const rest=el(p,'h2',t('Außerdem','Also Today'),'wall-rest');side.append(rest)}
 // Nothing left but the head and the bottom line: that is a finished display, not a mistake.
 if(!body.querySelector('.wall-main,.wall-side')&&(parts.includes('weather')||notes.childElementCount||quiet.childElementCount))body.replaceChildren();
 root.append(...(foot.childElementCount?[foot]:[]));return foot;
}

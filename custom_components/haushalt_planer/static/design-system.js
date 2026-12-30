import {badgeArt,badgeEarned,badgeReason,badgeTitle,earnedBadges,nextBadges} from './badges.js?v=0.93.0-beta.7';
import {PREMIUM_CSS} from './premium-design.js?v=0.93.0-beta.7';
// Presentation-only dates. ISO values remain unchanged in state, inputs, request payloads and attributes.
// 0.62.0: one format everywhere. This year "Fr., 18. Dez."; other years "18. Dez. 2027"; months "Dez. 2026".
const DATE_LOCALES={de:'de-DE',en:'en-GB',fr:'fr-FR',nl:'nl-NL',pl:'pl-PL',da:'da-DK',es:'es-ES',it:'it-IT',sv:'sv-SE'};
let dateLanguage='de',formatCache=null,weekdayPattern=null;
// The same few formats are needed for every row of a page. Creating one is slow, using it is not.
const dayFormats=new Map();
export function dayFormat(locale,options){const key=locale+JSON.stringify(options);let format=dayFormats.get(key);if(!format)dayFormats.set(key,format=new Intl.DateTimeFormat(locale,options));return format}
// After a redraw the focus goes back to where it was. On a phone the browser takes that for keyboard use and draws a
// frame around the button. So the frame only shows for somebody who really moves with keys (design-rules.js).
const inputs=new WeakMap(),MOVES=/^(Arrow|Page|Enter$|Escape$|Home$|End$| $)/;
const typing=x=>x?.matches?.('textarea,[contenteditable=true],input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=color],[type=button])');
function markTouch(root){
 const win=root.ownerDocument?.defaultView,host=root.host;if(!win?.addEventListener||!host?.toggleAttribute)return;
 let s=inputs.get(win);
 if(!s){
  s={touch:!!win.matchMedia?.('(pointer:coarse)').matches,hosts:new Set()};inputs.set(win,s);
  const set=touch=>{if(s.touch===touch)return;s.touch=touch;for(const x of s.hosts)if(x.isConnected)x.toggleAttribute('data-touch',touch);else s.hosts.delete(x)};
  win.addEventListener('pointerdown',()=>set(true),{capture:true,passive:true});
  // Keys that write into a field say nothing about moving around, and the keyboard on the screen sends them as well.
  win.addEventListener('keydown',e=>{if(e.key==='Tab'||MOVES.test(e.key)&&!typing(e.composedPath()[0]))set(false)},{capture:true,passive:true});
 }
 s.hosts.add(host);if(host.hasAttribute('data-touch')!==s.touch)host.toggleAttribute('data-touch',s.touch);
}
/** Which page is shown, for whom. Another page or a locked one takes a running moment away. */
export const pagePlace=p=>[p?.tab,p?.accessEpoch,!!p?.accessGate].join('|');
// The design is half a megabyte of text. It stays in place while the page below it is drawn anew.
export function drawPage(root,css,html){
 const design=root.firstElementChild,doc=root.ownerDocument;markTouch(root);
 if(!doc||!root.append){root.innerHTML='<style>'+css+'</style>'+html;return}
 if(design?.designText!==css){root.innerHTML='<style></style>';root.firstElementChild.textContent=css;root.firstElementChild.designText=css}
 // A field that loses focus on the way out may draw the page itself. Whatever that left behind goes as well.
 // Only a short moment after a tick may finish, as long as the page stays the same.
 else{const next=design.nextSibling,stay=next?.tickPlace!==undefined&&next.tickPlace===pagePlace(root.host)?next:design;while(stay.nextSibling)try{stay.nextSibling.remove()}catch(e){if(e?.name!=='NotFoundError')throw e}if(stay===design&&next?.isConnected)next.remove()}
 const template=doc.createElement('template');template.innerHTML=html;root.append(template.content);
}
// After the start many answers arrive one by one: calendar, holidays, medicine, messages. Each one used to draw the
// whole page again. They now wait a moment for each other and are drawn together. Any other redraw takes them along.
const SOON=90,LATEST=260,arriving=new WeakMap();
export function drawSoon(p){
 const win=p.ownerDocument?.defaultView;if(!win?.setTimeout||!p.isConnected){p.render();return}
 watchPress(win);const now=Date.now(),w=arriving.get(p),since=w?.since??now;if(w)win.clearTimeout(w.timer);
 const wait=ms=>arriving.set(p,{since,timer:win.setTimeout(()=>{if(pressed(win)){wait(40);return}arriving.delete(p);if(!p.isConnected)return;if(p.activeDialog)drawSoon(p);else p.render()},ms)});
 wait(Math.max(0,Math.min(SOON,since+LATEST-now)));
}
// A tap only counts when the same button is there from touching to letting go. While a finger or the mouse is down,
// and until its click has arrived, nothing is drawn in the background. A press that never ends holds it up for 5 seconds at most.
// Timers instead of the time of day, so a clock that is set in between changes nothing.
const presses=new WeakMap();
function watchPress(win){
 if(presses.has(win)||!win.addEventListener)return;const s={held:false,timer:0};presses.set(win,s);
 const hold=ms=>{s.held=true;win.clearTimeout(s.timer);s.timer=win.setTimeout(()=>{s.held=false},ms)};
 win.addEventListener('pointerdown',()=>hold(5000),{capture:true,passive:true});
 for(const type of ['pointerup','pointercancel'])win.addEventListener(type,()=>hold(60),{capture:true,passive:true});
}
const pressed=win=>!!presses.get(win)?.held;
// The tick shows at once, the page around it follows a moment later. On a slow phone that is easy to feel.
// Where nothing shows the new state yet, such as after "Undo", the page is drawn right away.
const settling=new WeakMap(),SETTLE=450;
export function tickFirst(p,{id,done}){
 const win=p.ownerDocument?.defaultView,box=[...p.shadowRoot?.querySelectorAll('input[type=checkbox][data-toggle]')||[]].find(x=>x.dataset.toggle===String(id)&&x.checked===done),shown=!!box;
 if(!shown||!win?.requestAnimationFrame||p.ownerDocument.hidden||!p.isConnected){p.renderInPlace();return}
 watchPress(win);const draw=()=>{if(pressed(win))win.setTimeout(draw,40);else if(p.isConnected&&!p.activeDialog)p.renderInPlace()};
 // In a long list only the row itself changes at first. The page follows once nobody taps for a moment, so ten quick taps cost one redraw.
 win.clearTimeout(settling.get(p));settling.delete(p);
 if(p.shadowRoot.querySelector('main')?.hasAttribute('data-long-list')){
  const row=box.closest('.task'),count=row?.closest('[data-my-group]')?.querySelector(':scope>.head .count');row?.classList.toggle('done',done);
  if(count&&/^\d+$/.test(count.textContent))count.textContent=Math.max(0,Number(count.textContent)+(done?-1:1));
  settling.set(p,win.setTimeout(()=>{settling.delete(p);draw()},SETTLE));return;
 }
 win.requestAnimationFrame(()=>win.setTimeout(draw));
}
export function drawnNow(p){const win=p.ownerDocument?.defaultView;if(win)watchPress(win);if(settling.has(p)){win?.clearTimeout(settling.get(p));settling.delete(p)}const w=arriving.get(p);if(w){arriving.delete(p);p.ownerDocument.defaultView.clearTimeout(w.timer)}}
// "3 days ago" in the chosen language; the browser knows the plural forms.
export function displayAgo(iso,today){return new Intl.RelativeTimeFormat(DATE_LOCALES[dateLanguage],{numeric:'auto'}).format(Math.min(0,Math.round((Date.parse(iso)-Date.parse(today))/86400000)),'day')}
/** 4.3 or 4,3, whatever the language writes. */
export const displayNumber=n=>new Intl.NumberFormat(DATE_LOCALES[dateLanguage],{maximumFractionDigits:1}).format(n);
export function setDateLanguage(lang){const next=DATE_LOCALES[lang]?lang:'en';if(next!==dateLanguage){dateLanguage=next;formatCache=null}}
export const dateLocale=()=>DATE_LOCALES[dateLanguage];
function formats(){
 if(formatCache)return formatCache;const locale=DATE_LOCALES[dateLanguage],utc={timeZone:'UTC'};
 formatCache={day:new Intl.DateTimeFormat(locale,{...utc,weekday:'short',day:'numeric',month:'short'}),year:new Intl.DateTimeFormat(locale,{...utc,day:'numeric',month:'short',year:'numeric'}),month:new Intl.DateTimeFormat(locale,{...utc,month:'short',year:'numeric'})};
 return formatCache;
}
function weekdayNames(){
 if(weekdayPattern)return weekdayPattern;const names=new Set();
 for(const locale of Object.values(DATE_LOCALES))for(const style of ['long','short']){const day=new Intl.DateTimeFormat(locale,{weekday:style,timeZone:'UTC'});for(let i=0;i<7;i++){const n=day.format(new Date(Date.UTC(2026,10,30+i)));names.add(n.replace(/\.$/,''));names.add(n.charAt(0).toUpperCase()+n.slice(1).replace(/\.$/,''))}}
 for(const n of ['Mo','Di','Mi','Do','Fr','Sa','So','Mon','Tue','Wed','Thu','Fri','Sat','Sun'])names.add(n);
 const list=[...names].filter(Boolean).sort((a,b)=>b.length-a.length).map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 weekdayPattern=new RegExp('(?:(?<![\\p{L}])(?:'+list.join('|')+')\\.?\\s*[·,]\\s*)?\\b(\\d{4}-\\d{2}-\\d{2})\\b','gu');
 return weekdayPattern;
}
function validIso(s){const date=new Date(s+'T12:00:00Z');return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===s?date:null}
export function displayDate(value){
 const s=String(value??'');if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return s;const date=validIso(s);if(!date)return s;
 const f=formats();return Number(s.slice(0,4))===new Date().getFullYear()?f.day.format(date):f.year.format(date);
}
export function displayMonth(value){
 const m=/^(\d{4})-(\d{2})$/.exec(String(value??''));if(!m||Number(m[2])<1||Number(m[2])>12)return String(value??'');
 return formats().month.format(new Date(Date.UTC(Number(m[1]),Number(m[2])-1,1,12)));
}
/** The name of a month, 1 to 12: "April" or "Apr". */
/** A day of every year, for example 10. Jan. or 10 Jan. */
export const displayDay=(month,day)=>new Intl.DateTimeFormat(DATE_LOCALES[dateLanguage],{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2028,month-1,Math.min(day,29),12)));
export const monthName=(n,style='long')=>new Intl.DateTimeFormat(DATE_LOCALES[dateLanguage],{month:style,timeZone:'UTC'}).format(new Date(Date.UTC(2027,n-1,1,12))).replace(/\.$/,'');
// Date and time from an ISO timestamp in the browser's time zone: "Fr., 18. Dez., 19:00".
export function displayDateTime(value){
 const d=new Date(value);if(!value||!Number.isFinite(d.getTime()))return '';const pad=n=>String(n).padStart(2,'0');
 return displayDate(d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()))+', '+pad(d.getHours())+':'+pad(d.getMinutes());
}
// Durations in whole minutes: "25 Min.", "1 Std. 30 Min." / "25 min", "1 h 30 min".
export function formatDuration(minutes){
 const total=Math.max(0,Math.round(Number(minutes)||0)),h=Math.floor(total/60),m=total%60,de=dateLanguage==='de';
 const hours=h?h+(de?' Std.':' h'):'',mins=m||!h?m+(de?' Min.':' min'):'';return [hours,mins].filter(Boolean).join(' ');
}
// Reads dates the way people type them (12.06.2027, 12/06/2027 or 2027-06-12) and returns ISO, or '' if the day does not exist.
export function parseUserDate(value){
 const s=String(value??'').trim();let m=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s),y,mo,d;
 if(m)[y,mo,d]=[m[1],m[2],m[3]];else{m=/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(s);if(!m)return '';[d,mo,y]=[m[1],m[2],m[3]]}
 const iso=y+'-'+mo.padStart(2,'0')+'-'+d.padStart(2,'0'),date=new Date(iso+'T12:00:00Z');
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===iso?iso:'';
}
export function displayDates(value){return String(value??'').replace(weekdayNames(),(_,iso)=>displayDate(iso)).replace(/(?<![\d.-])((?:19|20)\d{2})-(0[1-9]|1[0-2])(?![\d-])/g,(m,y,mo)=>displayMonth(y+'-'+mo))}
export function formatVisibleDates(root){
 if(!root?.ownerDocument)return;
 const walker=root.ownerDocument.createTreeWalker(root,4);let node;
 while((node=walker.nextNode())){if(!node.nodeValue?.includes('-'))continue;const parent=node.parentElement;if(!parent||parent.closest('style,script,textarea,pre,code,[contenteditable=true],option:not([value])'))continue;const next=displayDates(node.nodeValue);if(next!==node.nodeValue)node.nodeValue=next}
}
// Shared local outline icons for navigation, cards and device shortcuts. No external icon dependency.
export const NAV_ICON_PATHS=Object.freeze({
  "dashboard": "M3 10 12 3l9 7v11h-7v-7h-4v7H3z",
  "my-tasks": "M9 5h11M9 12h11M9 19h11M3 5l1 1 2-2M3 12l1 1 2-2M3 19l1 1 2-2",
  "week": "M4 5h16v16H4zM8 3v4m8-4v4M4 10h16",
  "shopping": "M2 3h3l3 12h11l3-9H6M10 19a1 1 0 1 0 0 2 1 1 0 0 0 0-2m8 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2",
  "meals": "M7 3v8m-3-8v5a3 3 0 0 0 6 0V3m-3 8v10m11-18c-4 3-4 9 0 9h2V3m0 9v9",
  "recipes": "M12 5C9 3 5 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-2-1-6-1-9 1v15",
  "catalog": "M3 10 12 3l9 7M5 9v12h14V9M9 13l1.5 1.5L15 10m-6 8h6",
  "family": "M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6m8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2 20v-3a5 5 0 0 1 8-4m4 0a5 5 0 0 1 8 4v3m-10-3a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5m-4 4v-1a4 4 0 0 1 8 0v1",
  "people-view": "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21v-2a7 7 0 0 1 14 0v2m1-17a4 4 0 0 1 0 8m1 3a5 5 0 0 1 4 5v1",
  "finance": "M3 5h16a2 2 0 0 1 2 2v3m0 5v4H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2m12 5h7v5h-7a2.5 2.5 0 0 1 0-5zm1 2.5h.01",
  "rewards": "M3 8h18v5H3zm2 5v8h14v-8M12 8v13M12 8C5 8 4 2 8 3c2 0 4 5 4 5zm0 0c7 0 8-6 4-5-2 0-4 5-4 5z",
  "maintenance": "M14 6a5 5 0 0 0-6 6L2.5 17.5a2.8 2.8 0 0 0 4 4L12 16a5 5 0 0 0 6-6l-3 3-4-4 3-3z",
  "inventory": "M3 7l9-4 9 4-9 4zm0 0v10l9 4 9-4V7m-9 4v10M7.5 5l9 4",
  "medicine": "M9.5 4.5a4.2 4.2 0 0 1 6 0l4 4a4.2 4.2 0 0 1-6 6l-4-4a4.2 4.2 0 0 1 0-6M11.5 12.5l4-4M8.5 13.5l-3 3a3.5 3.5 0 0 0 5 5l3-3",
  "cycle": "M12 4a8 8 0 1 0 8 8M20 5v5h-5M12 8.5c1.8 2 2.7 3.3 2.7 4.5a2.7 2.7 0 0 1-5.4 0c0-1.2.9-2.5 2.7-4.5",
  "homeoffice": "M3.500 11L12 4l8.500 7M5.500 9.500V19a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.500M9 11.500h6V15H9ZM7.500 17.500h9",
  "kitty": "M4 11a7 6 0 0 1 7-6h3l3-2v3.500a6 6 0 0 1 2 2.500h2v5h-2.500a7 7 0 0 1-2.500 2.500V20h-3v-2h-3v2H7v-3a7 6 0 0 1-3-6M9.500 8h4M16 10.500h.1",
  "booking": "M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8.500 15.500l2.500 2.500 4.500-4.500",
  "polls": "M4 20h16M6 20v-7h3v7M10.500 20V5h3v15M15 20v-10h3v10",
  "board": "M4 4h16v12l-4 4H4zM16 20v-4h4M12 7v5M10 7h4",
  "moves": "M4 11 11 5l7 6M6 10v10h6M10 20v-5h2M14 17h7M18 14l3 3-3 3",
  "trips": "M4 8h16v12H4zM9 8V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3M8 8v12M16 8v12",
  "vitals": "M12 20 4.500 12.500a4.500 4.500 0 0 1 6.400-6.400L12 7.200l1.100-1.100a4.500 4.500 0 0 1 6.400 6.400zM4 13h4l1.500-3 2.500 5 1.500-2H20",
  "timetable": "M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM4 9h16M9.300 9v11M14.700 9v11M4 14.500h16",
  "pets": "M12 12.500c-2.600 0-5 2.500-5 4.900 0 1.700 1.300 2.600 2.700 2.400.9-.1 1.500-.4 2.300-.4s1.400.3 2.300.4c1.400.2 2.700-.7 2.700-2.400 0-2.400-2.400-4.900-5-4.900ZM4.7 9a1.500 2 0 1 0 0 4 1.500 2 0 1 0 0-4ZM9.2 4.2a1.500 2 0 1 0 0 4 1.500 2 0 1 0 0-4ZM14.8 4.2a1.500 2 0 1 0 0 4 1.500 2 0 1 0 0-4ZM19.3 9a1.500 2 0 1 0 0 4 1.500 2 0 1 0 0-4Z",
  "messages": "M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5",
  "connected": "M2 11l5-4 5 4v8H2zM12 19h10v-8l-5-4-2.500 2M7 19v-4",
  "todos": "M5 3h14v18H5zM8.5 8.5l1 1 2-2M14 8.5h2M8.5 14.5l1 1 2-2M14 14.5h2",
  "vehicles": "M5 17h14M3 13l2-6h14l2 6v5h-3m-12 0H3v-5zm2 0h14M7 17a2 2 0 1 0 0 .1M17 17a2 2 0 1 0 0 .1",
  "pantry": "M4 3h16v18H4zM4 10h16m-16 5h16M9 6h6m-6 6.5h6m-6 5.5h6",
  "notifications": "M18 8a6 6 0 0 0-12 0c0 6-3 7-3 8h18c0-1-3-2-3-8m-8 12a2 2 0 0 0 4 0",
  "projects": "M3 4h18v16H3zM9 4v16m6-16v16M5 7h2m4 0h2m4 0h2M5 11h2m4 0h2m4 0h2m-14 4h2",
  "challenges": "M5 21V3m0 1h14l-3 4 3 4H5m3-8v4h4V4m0 4v4h4V8",
  "stats": "M3 3v18h18M7 16v-5m5 5V6m5 10V9",
  "edit-ai": "M9 3v5m6-5v5M7 8h10v4a5 5 0 0 1-5 5v4m-5-9h10m-5 9h-5",
  "edit-general": "M10 3h4l.5 3 2 .9 2.5-1.6 2 3.4-2.2 2 .2 2.3 2.2 2-2 3.4-2.7-1-2 .9-.5 3h-4l-.5-3-2-.9-2.7 1-2-3.4 2.2-2 .2-2.3-2.2-2 2-3.4 2.5 1.6 2-.9zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  "search": "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14m5 12 6 6",
  "more": "M5 12h.01M12 12h.01M19 12h.01",
  "plus": "M12 5v14M5 12h14",
  "arrow": "m9 6 6 6-6 6",
  "sun": "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2",
  "motivation": "M8 3h8v6a4 4 0 0 1-8 0zM8 5H3v2a4 4 0 0 0 5 4m8-6h5v2a4 4 0 0 1-5 4M12 13v5m-4 3h8m-4-3v3",
  "star": "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  "heart": "M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9Z",
  "note": "M5 4h10l4 4v12H5zM15 4v4h4M8 12h8M8 16h6",
  "fallback": "M4 4h16v16H4zM4 12h16M12 4v16"
});
// Own pages (0.77) carry the icon chosen by the person.
export const customNavIcons=new Map();
const NAV_ICON_ALIASES=Object.freeze({'mypage-new':'plus',away:'trips',living:'connected',health:'vitals',calendar:'week',tasks:'catalog',task:'my-tasks',people:'people-view',settings:'edit-general',admin:'edit-general',home:'dashboard',household:'catalog',kitchen:'meals',bell:'notifications'});
export function navIconPath(key){if(typeof key==='string'&&key.startsWith('mypage:'))key=customNavIcons.get(key)||'star';const name=Object.hasOwn(NAV_ICON_ALIASES,key)?NAV_ICON_ALIASES[key]:key;return Object.hasOwn(NAV_ICON_PATHS,name)?NAV_ICON_PATHS[name]:NAV_ICON_PATHS.fallback}
export function navIconMarkup(key){return '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+navIconPath(key)+'"/></svg>'}
export function navIconSvg(doc,key){const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),path=doc.createElementNS(ns,'path');for(const [a,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(a,v);path.setAttribute('d',navIconPath(key));svg.append(path);return svg}
// Shared, trusted stylesheet for both localizations. Keep theme tokens here.
export const DESIGN_CSS = `:host{--radius-control:12px;--radius-field:12px;--radius-card:20px;--radius-card-mobile:16px;--touch-target:44px;--space-1:4px;--space-2:8px;--space-3:12px;--space-4:16px;--space-5:24px;--space-6:32px;--space-20:20px;--checkbox-size:20px;--font-label:13px;--font-body:15px;--font-heading:18px;display:block;min-height:100%;font:400 var(--font-body)/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;--bg:#eeebe3;--surface:#fffefa;--soft:#eeebe3;--ink:#30291c;--muted:#6c624e;--line:#e4dfd3;--control:#8a806c;--accent:#7f6029;--onaccent:#ffffff;--accent-soft:#f3e8cd;--danger:#a42e38;--success:#176b46;--gold:#785414;--gold-soft:#f8f0db;--hero:#f3e8cd;--shadow:rgba(81,70,45,.055);color:var(--ink);background:var(--bg);color-scheme:light}
:host([data-theme=dark]){--bg:#222421;--surface:#2e302c;--soft:#3b3e36;--ink:#f1ede2;--muted:#cbc5b7;--line:#42443b;--control:#9c9b8d;--accent:#d3b575;--onaccent:#2c2415;--accent-soft:#4c422f;--danger:#ffb4ba;--success:#a0e4bd;--gold:#efd194;--gold-soft:#453a25;--hero:#3b382e;--shadow:rgba(0,0,0,.16);color-scheme:dark}
@media(prefers-color-scheme:dark){:host(:not([data-theme])){--bg:#222421;--surface:#2e302c;--soft:#3b3e36;--ink:#f1ede2;--muted:#cbc5b7;--line:#42443b;--control:#9c9b8d;--accent:#d3b575;--onaccent:#2c2415;--accent-soft:#4c422f;--danger:#ffb4ba;--success:#a0e4bd;--gold:#efd194;--gold-soft:#453a25;--hero:#3b382e;--shadow:rgba(0,0,0,.16);color-scheme:dark}}
*{box-sizing:border-box}[hidden]{display:none!important}header{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:12px;padding:12px clamp(14px,3vw,30px);background:var(--surface);border-bottom:1px solid var(--line);color:var(--ink)}header h1{font-size:20px;letter-spacing:-.03em;flex:1;margin:0}header button{border:0;background:var(--soft);min-width:42px}
main{max-width:1320px;margin:auto;padding:20px clamp(12px,3vw,32px) 48px}nav,.segmented{display:flex;gap:5px;padding:4px;background:var(--soft);border:1px solid var(--line);border-radius:16px;margin:0 0 22px;overflow-x:auto}nav button,.segmented button{flex:1 0 auto;white-space:nowrap;border:1px solid transparent;background:transparent;font-weight:650;color:var(--muted)}nav button.active,.segmented button.active{background:var(--surface);color:var(--ink);border-color:var(--line);box-shadow:0 1px 3px #0001}
button,input,select,textarea{font:inherit;color:var(--ink)}button{cursor:pointer;min-height:var(--touch-target);background:var(--surface);border:1px solid var(--control);border-radius:var(--radius-control);padding:9px 13px;font-weight:600;line-height:1.25}button.active{background:var(--accent);color:var(--onaccent);border-color:var(--accent)}button:disabled{opacity:.55;cursor:not-allowed}button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible{outline:3px solid var(--accent);outline-offset:3px}input:not([type=checkbox]),select,textarea{background:var(--surface);border:1px solid var(--control);border-radius:var(--radius-field);padding:10px;min-height:var(--touch-target);min-width:0}label>input:not([type=checkbox]),label>select,label>textarea{display:block;width:100%;margin-top:5px}textarea{resize:vertical;min-height:88px}label:not(.day):not(.taskcheck){display:block;font-size:13px;font-weight:600;color:var(--ink)}
section{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-card);padding:18px;margin-bottom:var(--space-3)}h2{font-size:var(--font-heading);line-height:1.25;letter-spacing:-.025em;margin:0 0 8px}p,small{color:var(--muted);margin:4px 0 8px}small{display:block;font-size:12px;margin:0;line-height:1.45}.head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px}.head h2{margin:0}.pageintro{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin:0 0 18px}.pageintro h2{font-size:clamp(26px,4vw,36px);margin:3px 0;letter-spacing:-.045em}.pageintro p{margin:0}.eyebrow{font-weight:750;letter-spacing:.085em;font-size:11px;color:var(--muted)}.calendar{padding:18px 20px;margin-bottom:16px}.calendar-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.calendar-top h2{font-size:clamp(19px,3vw,26px);margin:4px 0}.view-label{color:var(--muted);font-size:13px}.week-controls{display:flex;gap:6px;align-items:center}.week-controls button{min-width:44px}.week-controls button:first-child,.week-controls button:last-child{font-size:25px;padding:4px 13px}.calendar-strip{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px;margin:18px 0 8px}.calendar-date{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:9px 1px;min-height:90px;background:var(--soft);border-color:transparent;color:var(--ink);border-radius:14px}.calendar-date>span:first-child{font-size:12px;font-weight:650;color:var(--muted)}.calendar-date b{font-size:23px;font-variant-numeric:tabular-nums;letter-spacing:-.04em}.calendar-date.is-today{border:2px solid var(--accent);background:var(--accent-soft)}.calendar-date.chosen{background:var(--accent);color:var(--onaccent);border-color:var(--accent)}.calendar-date.chosen span{color:var(--onaccent)}.date-count{font-size:11px;font-weight:700;color:var(--muted)}.calendar-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;color:var(--muted);font-size:12px}.calendar-foot button{background:transparent;border:0;color:var(--accent);padding:4px 8px}.selected-link{text-decoration:underline;text-underline-offset:3px}
.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:12px}.metrics section{padding:14px;margin:0}.metrics b{display:block;font-size:clamp(22px,4vw,34px);font-weight:700;letter-spacing:-.045em;font-variant-numeric:tabular-nums;white-space:nowrap}.metrics b span{font-size:13px;color:var(--muted);font-weight:550;letter-spacing:0}progress{width:100%;height:8px;accent-color:var(--accent)}.info-panel{border:1px solid var(--line);background:var(--surface)}.overdue{border:1px solid var(--line)}.overdue>.head h2{color:var(--danger)}.agenda-head{margin:22px 0 10px}.week-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,265px),1fr));gap:12px;align-items:start}.week-grid.one-day{grid-template-columns:1fr}.week-grid section{margin:0;min-width:0}.week-grid{margin-bottom:var(--space-4)}.week-grid+.collection-settings{margin-top:var(--space-4)}.day-card{min-height:126px}.current-day{border:2px solid var(--accent)}.day-heading{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}.day-heading h2{font-size:21px;margin:2px 0}.count{background:var(--soft);border:1px solid var(--line);border-radius:20px;font-size:12px;min-width:28px;padding:3px 8px;text-align:center;font-weight:650;color:var(--ink)}.empty-day{font-size:13px;color:var(--muted);margin:12px 0}.task{display:flex;align-items:flex-start;gap:7px;padding:12px 0;border-top:1px solid var(--line);min-height:48px}.taskcheck{display:flex;align-items:flex-start;gap:10px;min-width:0;flex:1;cursor:pointer}.taskcheck input{width:22px;height:22px;accent-color:var(--accent);flex:none;margin:1px 0}.taskcheck span,.tasktext{min-width:0;overflow-wrap:anywhere;flex:1}.taskcheck strong,.tasktext strong{font-size:14px}.done strong{text-decoration:line-through;color:var(--muted)}.state-mark{font-size:21px;line-height:1.2;color:var(--muted)}.state-mark.complete{color:var(--success)}.task:has(details[open]){flex-wrap:wrap}.task-options{max-width:100%;margin-left:auto}.task-options[open]{width:100%;padding:10px;border:1px solid var(--control);border-radius:12px}.task-options summary{cursor:pointer;list-style:none;padding:5px 10px;border:1px solid var(--control);border-radius:10px;font-size:20px;min-height:36px;line-height:1.1}.task-options label{margin:8px 0}.task-options button{width:100%}.draghandle{cursor:grab;color:var(--muted);font-size:22px;padding:3px;line-height:1}.dragging{opacity:.6}.drop-active{outline:3px dashed var(--accent);outline-offset:-4px}
.edit{padding:16px 0;border-top:1px solid var(--line);margin-top:10px}.edit .head label{flex:1;min-width:0}.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}.fields label{margin-bottom:6px}.days{display:flex;gap:5px;flex-wrap:wrap;margin:10px 0}.day{position:relative;cursor:pointer}.day input{position:absolute;opacity:0;width:100%;height:100%;margin:0}.day span{display:grid;place-items:center;min-width:39px;min-height:40px;border:1px solid var(--control);border-radius:10px;color:var(--ink);font-weight:600}.day input:checked+span{background:var(--accent);color:var(--onaccent);border-color:var(--accent)}.day input:focus-visible+span{outline:3px solid var(--accent);outline-offset:3px}.catalog-row{display:flex;gap:13px;align-items:flex-start;padding:15px 0;border-bottom:1px solid var(--line)}.catalog-row:last-child{border-bottom:0}.catalog-main{flex:1;min-width:0;overflow-wrap:anywhere}.catalog-main strong{font-size:16px}.tile-icon{background:var(--accent-soft);border-radius:14px;width:42px;height:42px;display:grid;place-items:center;flex:none;color:var(--accent);font-weight:750}.avatar{border-radius:50%}.mini-days{display:flex;gap:5px;margin:8px 0;flex-wrap:wrap}.mini-days span{font-size:11px;color:var(--muted);padding:3px 7px;border-radius:7px;border:1px solid var(--line)}.mini-days span.selected{color:var(--ink);background:var(--accent-soft);font-weight:650;border-color:var(--accent)}.section-head{align-items:flex-start;margin:8px 0 16px}.section-head p{margin:0}.savebar{position:sticky;bottom:0;background:var(--surface);border:1px solid var(--control);border-radius:14px;padding:10px;display:flex;gap:12px;align-items:center;justify-content:space-between;z-index:1}.notice{display:flex;justify-content:space-between;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin-bottom:12px}.notice button{border:0}.error{color:var(--danger);background:var(--surface);border:1px solid var(--danger);border-radius:12px;padding:12px;margin-bottom:12px;overflow-wrap:anywhere}.empty{padding:20px;text-align:center}.description{white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0}.unplanned{font-weight:600;margin-top:8px}.catalog-main .description{color:var(--ink);font-size:14px}
@media(pointer:coarse){.draghandle{display:none}}@media(max-width:600px){main{padding:14px 12px 36px}header{padding:9px 12px}nav{margin-bottom:16px}nav button{padding:9px 8px;font-size:14px}section{padding:14px;border-radius:var(--radius-card-mobile)}.calendar{padding:14px 10px}.calendar-top{gap:9px}.calendar-top h2{font-size:20px}.calendar-strip{gap:4px;margin-top:14px}.calendar-date{min-height:79px;border-radius:10px}.calendar-date b{font-size:20px}.calendar-date>span:first-child{font-size:11px}.metrics{gap:5px}.metrics section{padding:10px 7px;border-radius:13px}.metrics b{font-size:23px}.metrics b span{font-size:11px}.metrics small{font-size:11px}.week-grid{grid-template-columns:1fr}.fields{grid-template-columns:1fr}.savebar{flex-wrap:wrap}.savebar button{width:100%}.task-options summary{min-height:40px;display:grid;place-items:center}.day span{min-width:37px}.pageintro select{max-width:100%}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}.reminders{border-top:1px solid var(--line);margin-top:16px;padding-top:12px}.reminders h3{margin:0 0 8px;font-size:16px}.reminders label{margin:10px 0}.reminders .checkline{display:flex!important;align-items:center;gap:10px;min-height:44px}.checkline input{width:21px;height:21px;accent-color:var(--accent)}.stat-person{border-top:1px solid var(--line);padding:14px 0 8px}.stat-person .head{margin-bottom:5px}.actual-button{font-size:12px;max-width:130px;flex-shrink:0;white-space:normal}.task:has(.actual-button){flex-wrap:wrap}.task .actual-button{margin-left:auto}@media(max-width:600px){.catalog-row:has(.actual-button){flex-wrap:wrap}.catalog-row .actual-button{margin-left:auto}} .danger-zone{margin-top:20px;padding:14px;border:1px solid var(--danger);border-radius:14px}.danger-zone h3{margin:0;color:var(--danger)}.danger-button{color:var(--danger);border-color:var(--danger)}.secure{max-width:500px;margin:20px auto}.secure .head{margin-top:16px}.checkline{display:flex!important;align-items:center;gap:10px;min-height:44px}.checkline input{width:21px;height:21px;accent-color:var(--accent)}.savebar{flex-wrap:wrap}.brand{display:flex;align-items:center;gap:11px;flex:1;min-width:0}.brand svg{width:37px;height:37px;flex:none}.brand h1{font-size:21px;font-weight:720;letter-spacing:-.045em;line-height:1.15;margin:0}.brand small{font-size:11px;letter-spacing:.01em;margin-top:3px}.brand-version{font-variant-numeric:tabular-nums;background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:4px 8px}header{box-shadow:0 2px 12px var(--shadow)}nav{background:var(--surface);box-shadow:0 2px 14px var(--shadow);border-radius:17px;padding:5px;gap:5px}nav button{display:flex;align-items:center;justify-content:center;gap:8px;color:var(--muted);font-size:14px}nav button svg{width:19px;height:19px;flex:none}nav button.active{background:var(--accent-soft);color:var(--accent);border-color:transparent;box-shadow:none}section{box-shadow:0 2px 10px var(--shadow)}.pageintro{padding:18px 20px;background:var(--hero);border:1px solid var(--line);border-radius:20px}.pageintro .eyebrow{color:var(--accent)}.calendar{border-top:3px solid var(--accent)}.calendar-date{border:1px solid var(--line)}.calendar-date.is-today{background:var(--accent-soft)}.calendar-date.chosen{background:var(--accent);color:var(--onaccent);border-color:var(--accent)}.calendar-date.chosen span{color:var(--onaccent)}.metrics section:first-child{background:var(--accent-soft);border-color:var(--line)}.metrics section:first-child b{color:var(--accent)}.metrics section:nth-child(2) b{color:var(--gold)}.metrics section:nth-child(2){background:var(--gold-soft)}.metrics section:nth-child(3){background:var(--surface)}.current-day{background:var(--hero)}.count{background:var(--soft)}.current-day .count{background:var(--surface)}.tile-icon{background:var(--accent-soft)}button:hover:not(:disabled){filter:brightness(.98)}button.active:hover:not(:disabled){filter:brightness(.95)}.calendar-date:not(.chosen):hover{background:var(--accent-soft)}.notice{border:1px solid var(--line)}@media(max-width:600px){.brand svg{width:32px;height:32px}.brand h1{font-size:19px}.brand small{display:none}.brand-version{padding:3px 5px}nav button{flex-direction:column;gap:4px;min-width:65px;font-size:11px;padding:7px 8px}nav button svg{width:20px;height:20px}.pageintro{padding:15px 13px}.pageintro h2{font-size:27px}.metrics b span{font-size:11px}}.template-picker{background:var(--hero);border:1px solid var(--line);border-radius:16px;padding:15px;margin:12px 0}.template-picker h3{margin:0 0 6px}.template-picker label{margin:8px 0}.template-picker select{width:100%}.template-picker [data-template-preview]{min-height:1.5em}.demo-banner{border:2px solid var(--accent);background:var(--accent-soft)}.demo-banner p{margin:4px 0}.shopping-editor .fields{align-items:end}.shopping-editor button.active{margin-top:12px}.shopping-row{display:flex;align-items:center;gap:8px;border-top:1px solid var(--line);padding:10px 0}.shopping-row .taskcheck{align-items:center}.shopping-row button{min-width:40px;padding:7px}.shopping-row.done strong{text-decoration:line-through}.shopping-row small{white-space:pre-wrap;overflow-wrap:anywhere}.shopping-editor input,.shopping-editor select{width:100%}@media(max-width:600px){.shopping-editor .fields{grid-template-columns:1fr}.shopping-row button{min-width:44px}}.pantry-actions{display:flex;flex-direction:column;gap:6px;max-width:145px}.pantry-actions button{font-size:12px}.pantry-warning{color:var(--gold);font-weight:650}@media(max-width:600px){.pantry-actions{max-width:120px}.pantry-actions button{padding:7px}}.support-link{display:inline-flex;align-items:center;justify-content:center;color:var(--accent);width:38px;height:38px;border:1px solid var(--line);border-radius:11px;flex-shrink:0}.support-link svg{width:20px;height:20px}.recipe-photo{display:block;width:100%;max-height:300px;object-fit:cover;border-radius:12px}.recipe-row .recipe-photo{width:76px;height:76px;flex-shrink:0}.recipe-images{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px}.recipe-text{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7}.recipe-import{max-width:60%;overflow:hidden}.recipe-import input{max-width:100%}.recipe-row button{min-width:40px}nav{flex-wrap:wrap}nav.group-nav{position:relative;display:flex;flex-wrap:nowrap;overflow:visible;gap:4px;padding:4px;z-index:2;margin-bottom:16px;align-items:stretch}.group-nav .nav-group,.group-nav .nav-single{flex:1 1 0;min-width:0;margin:0}.group-nav summary,.group-nav .nav-single{display:flex;align-items:center;justify-content:center;gap:7px;list-style:none;cursor:pointer;min-height:44px;padding:8px 4px;border:1px solid transparent;border-radius:12px;background:transparent;color:var(--muted);font:inherit;font-weight:650;font-size:14px;white-space:nowrap;box-sizing:border-box}.group-nav summary::-webkit-details-marker{display:none}.group-nav summary::marker{content:""}.group-nav .nav-icon{width:20px;height:20px;flex:none}.group-nav .nav-label{display:flex;align-items:center;justify-content:center;gap:2px;min-width:0}.group-nav .nav-chevron{width:12px;height:12px;flex:none}.group-nav details[open] .nav-chevron{transform:rotate(180deg)}.group-nav .active>summary,.group-nav .nav-single.active,.group-nav details[open]>summary{background:var(--accent-soft);color:var(--accent);box-shadow:none}.group-nav .nav-group{position:relative}.group-nav .nav-dropdown{position:absolute;top:calc(100% + 6px);left:0;min-width:170px;width:max-content;max-width:min(240px,calc(100vw - 32px));padding:5px;border:1px solid var(--line);border-radius:14px;background:var(--surface);box-shadow:0 10px 24px rgba(0,0,0,.15);z-index:5}.group-nav .nav-group:last-child .nav-dropdown,.group-nav .nav-group:nth-last-child(2) .nav-dropdown{left:auto;right:0}.group-nav .nav-dropdown button{display:flex;flex-direction:row;justify-content:space-between;align-items:center;width:100%;min-height:44px;min-width:0;padding:9px 12px;text-align:left;white-space:normal;font-size:14px;color:var(--ink);border:0;border-radius:9px}.group-nav .nav-dropdown button.selected,.group-nav .nav-dropdown button:hover{background:var(--accent-soft);color:var(--accent)}.import-progress{display:block;width:100%;margin:12px 0}.import-options{display:flex;align-items:center;gap:8px;margin:10px 0}.import-options input{width:20px;height:20px;flex:none}@media(max-width:600px){.group-nav summary,.group-nav .nav-single{flex-direction:column;gap:3px;font-size:11px;min-height:55px;padding:5px 1px}.group-nav .nav-icon{width:19px;height:19px}.group-nav .nav-chevron{width:9px;height:9px}.group-nav .nav-dropdown{min-width:160px}.group-nav .nav-group:nth-child(2):not(:last-child) .nav-dropdown{left:0;right:auto}}.recipe-pagination{display:flex;align-items:center;justify-content:center;gap:12px;padding:12px 0}.recipe-loading{min-height:80px;background:var(--soft)}.recipe-row .recipe-photo{object-fit:cover}.recipe-pagination button{min-width:44px}.meal-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:12px}.meal-day{margin:0}.meal-today{border-top:3px solid var(--accent)}.meal-day h2{font-size:17px}.meal-slot,.meal-external{border-top:1px solid var(--line);padding:10px 0}.meal-entry{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0}.meal-entry strong,.meal-entry small,.meal-external strong,.meal-external small{display:block;overflow-wrap:anywhere}.meal-actions{display:flex;gap:4px;flex-shrink:0}.meal-actions button{min-width:36px;padding:7px}.meal-external{border:1px solid var(--line);border-radius:8px;padding:10px;margin-top:8px;background:var(--soft)}.meal-picker{margin:12px 0}.meal-picker input{width:100%;margin:8px 0}.meal-choice{display:block;width:100%;text-align:left;margin:3px 0}.meal-editor .fields{align-items:end}.meal-editor .active{margin-top:12px}@media(max-width:600px){.meal-grid{grid-template-columns:1fr}.meal-actions button{min-width:40px}}.room-edit{display:flex;align-items:center;gap:8px;margin:6px 0}.room-edit input{flex:1;min-width:0}.room-tag{display:inline-block;width:fit-content;padding:3px 8px;border-radius:8px;background:var(--accent-soft);color:var(--accent);font-weight:650;margin:3px 0}.ingredient-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--line)}.ingredient-row strong,.ingredient-row small{display:block}.ingredient-row span{text-align:right;font-size:13px}.ingredient-panel .active{margin-top:12px}[hidden]{display:none!important}.group-nav .nav-dropdown{isolation:isolate}.group-nav summary:focus-visible,.support-link:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.room-edit button,.meal-actions button,.shopping-row button{min-height:44px}.recipe-row .catalog-main,.meal-entry>div:first-child,.ingredient-row>div{min-width:0;overflow-wrap:anywhere}.ingredient-row span{flex-shrink:0;max-width:45%;overflow-wrap:anywhere}.pageintro select{min-width:0}.recipe-photo:not([src]){aspect-ratio:4/3}.recipe-pagination small{font-variant-numeric:tabular-nums}@media(max-width:600px){.pageintro{align-items:stretch}.pageintro select{width:100%;max-width:100%}.group-nav .nav-label{font-size:clamp(9px,2.7vw,11px)}.segmented{max-width:100%;scrollbar-width:thin}.settings-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));overflow:visible;gap:4px}.settings-tabs button{min-width:0;min-height:44px;white-space:normal;padding:8px 4px;overflow-wrap:anywhere;font-size:14px}.meal-actions{flex-wrap:wrap;justify-content:flex-end}.ingredient-row{gap:8px}.room-edit input{width:100%}.recipe-row{flex-wrap:wrap}.recipe-row .catalog-main{flex:1 1 130px}.recipe-row button{min-height:44px}.shopping-row .taskcheck{min-width:0;flex:1}}@media(max-width:360px){.brand small:not(.brand-version){display:none}.brand h1{font-size:18px}.group-nav{gap:2px}.group-nav summary,.group-nav .nav-single{padding-inline:0}}.maintenance-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:14px 0;border-top:1px solid var(--line)}.maintenance-row .catalog-main{flex:1;min-width:0;overflow-wrap:anywhere}.maintenance-row small,.maintenance-log small{display:block}.maintenance-actions{display:flex;flex-direction:column;gap:5px;flex-shrink:0;max-width:145px}.maintenance-actions button{min-height:44px;font-size:13px}.maintenance-log{border-top:1px solid var(--line);padding:10px 0;overflow-wrap:anywhere}.maintenance-log p,.maintenance-row p{white-space:pre-wrap}@media(max-width:600px){.maintenance-row{flex-direction:column}.maintenance-actions{flex-direction:row;flex-wrap:wrap;max-width:100%;width:100%}.maintenance-actions button{flex:1 1 auto}}.backup-preview{border:1px solid var(--line);border-radius:14px;padding:12px;margin:12px 0;background:var(--soft)}.backup-preview .head{margin:6px 0}.reminders progress{width:100%;accent-color:var(--accent)}.dashboard-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:12px}.dashboard-card{display:flex;flex-direction:column;gap:12px;margin:0;min-width:0}.dashboard-card-head{display:flex;align-items:center;gap:10px}.dashboard-card-head>div{flex:1;min-width:0}.dashboard-card h3{margin:0;font-size:16px;line-height:1.3}.dashboard-card-head>b{font-size:28px;color:var(--accent);font-variant-numeric:tabular-nums}.dashboard-card-head>b.dashboard-warning{color:var(--gold)}.dashboard-icon{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:12px;background:var(--accent-soft);color:var(--accent)}.dashboard-icon svg{width:21px;height:21px}.dashboard-card-content{flex:1}.dashboard-row{padding:9px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}.dashboard-row small,.dashboard-row strong{display:block}.dashboard-card>button{display:flex;justify-content:space-between;align-items:center;min-height:44px}.dashboard-edit-row{display:flex;align-items:center;gap:6px;border-top:1px solid var(--line);padding:5px 0}.dashboard-edit-row label{flex:1;min-width:0}.dashboard-edit-row button{min-width:44px;min-height:44px}.dashboard-editor{margin:12px 0}.dashboard-hero button{min-height:44px}@media(max-width:600px){.dashboard-grid{grid-template-columns:1fr}.dashboard-edit-row small{display:none}}.area-catalog{display:grid;gap:8px;margin:12px 0}.area-list{max-height:300px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:8px}.area-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid var(--line)}.area-row:last-child{border-bottom:0}.area-row small{display:block}.area-row>div{min-width:0;overflow-wrap:anywhere}.area-row button{min-height:44px}.room-linked{padding:10px 0;border-top:1px solid var(--line)}.area-link-label select{width:100%;min-width:0}.notification-person{border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0}.notification-person h4{margin:16px 0 6px;font-size:14px}.notification-person .checkline{min-height:36px}.notification-person .fields{margin-top:8px}.notification-person small{display:block;overflow-wrap:anywhere}.demo-entry{display:flex;justify-content:flex-end;margin:6px 0}.demo-entry button{font-size:12px;padding:5px 10px}.demo-nav{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}.demo-nav button{min-height:44px}.demo-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}.demo-row small,.demo-row strong{display:block}.demo-actions{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end}.demo-row button,.demo-add button{min-height:44px}.demo-add{display:flex;gap:8px;margin:12px 0}.demo-add input{flex:1;min-width:0}.demo-detail,.demo-tile{padding:12px;border:1px solid var(--line);border-radius:12px;margin:10px 0;background:var(--soft)}.demo-tile{display:grid;gap:8px}.demo-tile b{font-size:26px}.demo-banner .head{flex-wrap:wrap}@media(max-width:600px){.demo-row{flex-wrap:wrap}.demo-nav button{flex:1 1 100px}.demo-actions{width:100%;justify-content:flex-start}}.settings-group{border:1px solid var(--line);border-radius:14px;background:var(--surface);margin:10px 0;overflow:hidden}.settings-group>summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;padding:12px 14px;cursor:pointer;list-style:none;font-weight:650}.settings-group>summary::-webkit-details-marker{display:none}.settings-group>summary::marker{content:""}.settings-group[open]>summary{background:var(--soft);border-bottom:1px solid var(--line)}.settings-chevron{font-size:20px;line-height:1;color:var(--muted)}.settings-group[open] .settings-chevron{transform:rotate(180deg)}.settings-content{padding:12px 14px;min-width:0}.settings-content>.reminders:first-child{margin-top:0;border-top:0;padding-top:0}.settings-content .danger-zone{margin:0}.settings-content input,.settings-content select{max-width:100%;min-width:0}.settings-content small{overflow-wrap:anywhere}.savebar small{flex:1;min-width:120px}.brand{min-width:0;flex:1}.brand>div{min-width:0}.brand h1{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.brand-version{flex:none}.support-link{flex:none}.dashboard-card,.meal-day,.edit,.calendar,.catalog-main{min-width:0}.fields>*{min-width:0}.fields input,.fields select,.fields textarea{max-width:100%;min-width:0}.demo-nav button.active{background:var(--accent);color:var(--onaccent)}button[disabled]{cursor:not-allowed;opacity:.5}.group-nav .nav-dropdown button{white-space:normal;overflow-wrap:anywhere}.group-nav summary:focus-visible,.settings-group>summary:focus-visible{outline-offset:-3px}@media(max-width:600px){header{gap:7px}.brand small:not(.brand-version){display:none}.brand h1{font-size:19px}.brand svg{flex:none}.group-nav .nav-group{position:static}.group-nav .nav-group .nav-dropdown{left:0;right:0;width:auto;max-width:none;min-width:0}.group-nav .nav-label{white-space:normal;line-height:1.15;text-align:center}.settings-content{padding:10px}.settings-group>summary{padding:10px 12px}.savebar{gap:6px;bottom:var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))}.savebar small{flex-basis:100%}.savebar button{flex:1 1 auto;min-height:44px}.metrics.three{grid-template-columns:repeat(3,minmax(0,1fr))}.metrics.three section{min-width:0;overflow-wrap:anywhere;padding:10px 8px}.metrics.three b{font-size:clamp(19px,6vw,27px)}.pageintro h2{overflow-wrap:anywhere}.recipe-row,.shopping-row,.pantry-row,.meal-entry{min-width:0}.recipe-row button,.shopping-row button,.meal-actions button{min-height:44px}input:not([type=checkbox]):not([type=radio]),select,textarea{font-size:16px}}@media(max-width:360px){header{gap:5px;padding-inline:8px}.brand h1{font-size:17px}.brand svg{width:28px;height:28px}.group-nav .nav-label{font-size:10px}.group-nav .nav-chevron{display:none}}.app-dialog{box-sizing:border-box;width:min(440px,calc(100vw - 32px));max-width:calc(100vw - 32px);max-height:calc(100dvh - 32px);overflow:auto;border:1px solid var(--line);border-radius:20px;padding:24px;background:var(--surface);color:var(--ink);box-shadow:0 16px 48px #0004;font:inherit}.app-dialog::backdrop{background:rgba(15,35,30,.46);backdrop-filter:blur(3px)}.app-dialog h2{margin:0 0 10px;font-size:21px;line-height:1.3}.app-dialog p{margin:0 0 18px;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--muted)}.dialog-field{display:block;margin-bottom:16px}.dialog-field input{width:100%;box-sizing:border-box;min-height:44px;font-size:16px}.dialog-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}.dialog-actions button{flex:1 1 120px;min-height:44px}.dialog-danger{background:var(--danger);border-color:var(--danger);color:var(--bg);font-weight:650}.dialog-actions button:focus-visible{outline:2px solid var(--accent);outline-offset:3px}@media(max-width:360px){.app-dialog{padding:18px}.dialog-actions button{flex:1 1 100%}}.catalog-filters{display:grid;grid-template-columns:2fr 1fr 1fr;gap:12px;align-items:end}.catalog-filters label{min-width:0;margin:0}.catalog-filters input,.catalog-filters select{width:100%;min-width:0;box-sizing:border-box}.catalog-summary{margin:8px 0 12px}.catalog-summary button{min-height:44px}@media(max-width:600px){.catalog-filters{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.catalog-filters label:first-child{grid-column:1/-1}.catalog-summary{flex-wrap:wrap}}.recipe-toolbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.recipe-toolbar button,.recipe-tools summary{min-height:44px}.recipe-tools{position:relative}.recipe-tools summary{list-style:none;display:grid;place-items:center;min-width:44px;border:1px solid var(--line);border-radius:12px;background:var(--surface);cursor:pointer;font-weight:700}.recipe-tools summary::-webkit-details-marker{display:none}.recipe-tools-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:4;display:grid;gap:4px;padding:6px;min-width:210px;max-width:calc(100vw - 32px);border:1px solid var(--line);border-radius:14px;background:var(--surface);box-shadow:0 10px 24px #0002}.recipe-tools-menu button{text-align:left;white-space:normal}.recipe-detail{max-width:860px;margin:0 auto}.recipe-detail section{margin-bottom:14px}.recipe-detail .recipe-hero{padding:0;overflow:hidden}.recipe-hero .recipe-images{gap:4px}.recipe-hero .recipe-photo{width:100%;max-height:360px;aspect-ratio:16/10;object-fit:cover;border-radius:0}.recipe-hero-body{padding:18px}.recipe-hero h2{font-size:clamp(23px,5.5vw,32px);line-height:1.22;margin:0 0 12px;overflow-wrap:anywhere;letter-spacing:-.025em}.recipe-description{white-space:pre-wrap;line-height:1.6;color:var(--muted);margin:12px 0 0}.recipe-tags{display:flex;gap:5px;flex-wrap:wrap}.recipe-tags span{background:var(--accent-soft);color:var(--accent);border-radius:8px;padding:3px 8px;font-size:12px}.recipe-meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(85px,1fr));gap:8px;margin:12px 0}.recipe-meta>div{background:var(--soft);border-radius:10px;padding:8px;min-width:0;overflow-wrap:anywhere}.recipe-meta strong,.recipe-meta small{display:block}.recipe-detail h3{margin:0 0 12px;font-size:20px}.recipe-portion-box{display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--accent-soft);border-radius:14px;padding:12px;margin:12px 0}.recipe-portion-box small{display:block}.recipe-stepper{display:flex;align-items:center;gap:5px;flex:none}.recipe-stepper button{width:44px;min-height:44px;padding:0;font-size:22px;color:var(--accent);border-color:var(--line)}.recipe-stepper input{width:56px;min-height:44px;text-align:center;padding:4px;box-sizing:border-box;font-variant-numeric:tabular-nums;appearance:textfield}.recipe-stepper input::-webkit-inner-spin-button,.recipe-stepper input::-webkit-outer-spin-button{appearance:none;margin:0}.recipe-base input{max-width:100%}.recipe-scale-note{display:block;margin-bottom:8px}.ingredient-checkline{display:flex!important;align-items:flex-start;gap:11px;min-height:44px;padding:10px 0;margin:0;border-bottom:1px solid var(--line);box-sizing:border-box;cursor:pointer}.ingredient-checkline:last-child{border-bottom:0}.ingredient-checkline input{width:21px;height:21px;flex:none;margin:2px 0;accent-color:var(--accent)}.ingredient-checkline span{min-width:0;overflow-wrap:anywhere;line-height:1.5}.ingredient-checkline input:checked+span{text-decoration:line-through;color:var(--muted)}.recipe-preparation p{line-height:1.7;margin:0 0 14px;overflow-wrap:anywhere}.recipe-preparation p:last-child{margin:0}.recipe-source{display:inline-flex;color:var(--accent);font-weight:650;min-height:44px;align-items:center;overflow-wrap:anywhere}@media(max-width:360px){.recipe-portion-box{flex-wrap:wrap}.recipe-stepper{width:100%;justify-content:center}.recipe-hero-body{padding:14px}}.recipe-quick-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.recipe-quick-actions button{flex:1 1 105px;min-height:44px}.recipe-shop-button{margin-top:12px;width:100%;min-height:44px;white-space:normal}.cook-mode .cook-step{font-size:clamp(23px,5.5vw,36px);line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;margin:24px 0}.cook-mode progress{width:100%}.cook-navigation{display:flex;gap:8px}.cook-navigation button{flex:1;min-height:48px}.cook-mode section>button{min-height:44px;white-space:normal}.app-dialog-success{text-align:center}.dialog-success-icon{display:grid;place-items:center;width:52px;height:52px;margin:0 auto 16px;border-radius:50%;background:#dff1e7;color:#126447;font-size:30px;font-weight:700}.app-dialog-success .dialog-actions button{flex:1;min-height:44px}.task-priority{display:inline-block;margin:3px 6px 3px 0;padding:2px 7px;border-radius:7px;font-size:12px;font-weight:650}.priority-high{background:#fce5d8;color:#8f3217}.priority-low{background:var(--soft);color:var(--muted)}.task-checklist{margin:0 0 10px 24px;padding:8px 12px;border:1px solid var(--line);border-radius:12px;min-width:0}.task-checklist summary{min-height:36px;cursor:pointer;font-weight:600}.task-checklist-items label{display:flex;align-items:flex-start;gap:8px;min-height:44px;padding:5px 0;overflow-wrap:anywhere}.task-checklist-items input{width:20px;height:20px;flex:none;accent-color:var(--accent)}.task-checklist-items input:checked+span{text-decoration:line-through;color:var(--muted)}.catalog-filters{grid-template-columns:repeat(4,minmax(0,1fr))}@media(max-width:600px){.catalog-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.catalog-filters label:first-child{grid-column:1/-1}}.project-tag{display:inline-block;background:var(--soft);border-radius:8px;color:var(--ink);padding:3px 7px;margin:3px 5px 3px 0;max-width:100%;overflow-wrap:anywhere}.project-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:14px}.project-card{min-width:0}.project-card h3{margin:0;overflow-wrap:anywhere}.project-card progress{width:100%;margin:12px 0}.project-items{margin:12px 0}.project-item{display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere}.project-item>div{min-width:0}.project-item small{display:block;color:var(--muted)}.project-state{color:var(--accent);font-weight:700;flex:none}.project-card button,.claim-button{min-height:44px;white-space:normal}.claim-button{align-self:flex-start}.project-explanation{color:var(--muted)}.catalog-filters{grid-template-columns:repeat(5,minmax(0,1fr))}@media(max-width:600px){.catalog-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.catalog-filters label:first-child{grid-column:1/-1}.task{flex-wrap:wrap}}.demo-checklist{margin:0 0 12px 12px;padding:8px 10px;border:1px solid var(--line);border-radius:12px;min-width:0}.demo-checklist .checkline{min-height:44px;overflow-wrap:anywhere;align-items:flex-start}.demo-checklist input{flex:none}.project-item>div{flex:1;min-width:0}.quick-create{flex:none;min-width:40px;min-height:40px;padding:0!important;background:var(--accent);color:var(--onaccent);font-size:25px;line-height:1;border-radius:12px}.quick-choices{display:grid;gap:8px;margin-bottom:16px}.quick-choices button{display:flex;align-items:center;justify-content:space-between;text-align:left;min-height:48px;white-space:normal}.quick-choices button span{font-size:20px}@media(max-width:360px){.quick-create{min-width:36px;min-height:36px}.brand{gap:4px}.brand svg{width:24px;height:24px}}.my-task-filters{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.my-task-filters button{min-height:44px;white-space:normal}.demo-entry{display:flex;flex-wrap:wrap;gap:8px}.search-controls{display:grid;grid-template-columns:2fr 1fr;gap:12px}.search-controls small{grid-column:1/-1}.search-controls label{min-width:0;margin:0}.search-controls input,.search-controls select{width:100%;min-width:0;box-sizing:border-box}.search-group{margin-bottom:14px}.search-result{display:flex;width:100%;min-height:48px;align-items:center;justify-content:space-between;text-align:left;gap:12px;white-space:normal;margin:6px 0}.search-result>span:first-child{min-width:0;overflow-wrap:anywhere}.search-result small{display:block;color:var(--muted);font-weight:400}.search-result>span:last-child{flex:none;font-size:20px}@media(max-width:600px){.search-controls{grid-template-columns:1fr}}header{gap:10px}header .brand{gap:8px}header .brand>div{flex:1;min-width:0}header .brand h1{overflow:visible;text-overflow:clip;white-space:nowrap}header .header-more{position:relative;flex:none}header .header-more>summary{list-style:none;display:grid;place-items:center;cursor:pointer;width:44px;height:44px;border-radius:12px;background:var(--soft);color:var(--ink)}header .header-more>summary::-webkit-details-marker{display:none}header .header-more>summary svg{width:24px;height:24px}header .header-more-menu{position:absolute;right:0;top:calc(100% + 8px);width:min(235px,calc(100vw - 24px));padding:6px;border:1px solid var(--line);border-radius:14px;background:var(--surface);box-shadow:0 10px 24px #0002;z-index:6}header .header-more-menu button,header .header-more-menu .support-link{width:100%;height:auto;min-height:44px;padding:8px 10px;display:flex;gap:8px;align-items:center;justify-content:flex-start;background:transparent;color:var(--ink);border:0;border-radius:8px;font-size:14px;text-decoration:none;text-align:left}header .header-more-menu button:hover,header .header-more-menu .support-link:hover{background:var(--accent-soft)}header .header-version-row{display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-top:1px solid var(--line);font-size:12px;color:var(--muted)}.module-settings-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px;margin-top:12px}.module-settings-item{border:1px solid var(--line);border-radius:12px;padding:12px;min-width:0}.module-settings-item .reminders{border:0;margin:0;padding:0}.module-settings-item .reminders h3{display:none}.module-settings-item label.checkline{margin:0 0 5px}@media(max-width:600px){header{gap:6px;padding:8px 10px}header>button,header .header-more>summary{min-width:44px;width:44px;min-height:44px;padding:6px}header .brand h1{font-size:clamp(16px,4.7vw,20px)}header .brand svg{width:28px;height:28px}header .brand{gap:6px}header .brand small{display:none}}@media(max-width:340px){header{gap:4px;padding-inline:6px}header .brand h1{font-size:15px}header .brand svg{width:24px;height:24px}}.challenge-profile{background:var(--hero)}.challenge-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px}.challenge-goal{border:1px solid var(--line);border-radius:12px;padding:12px;margin:6px 0;min-width:0}.challenge-goal .head{flex-wrap:wrap;overflow-wrap:anywhere;gap:6px}.challenge-goal progress{width:100%;accent-color:var(--accent);height:12px}.challenge-profile progress{accent-color:var(--accent)}.reward-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.reward-actions button{flex:1 1 auto;min-width:0}.challenge-goal strong{overflow-wrap:anywhere}.demo-compact{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;margin-bottom:10px;border-width:1px;border-radius:12px}.demo-compact strong{font-size:14px}.demo-compact-actions{display:flex;gap:6px;flex-shrink:0}.demo-compact-actions button{min-height:44px;padding:6px 10px;font-size:13px}.demo-nav.group-nav{margin:0 0 12px}.demo-nav.group-nav button{flex:initial}.demo-dashboard-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.demo-dashboard-grid .demo-tile{position:relative;text-align:left;min-width:0;margin:0;padding:12px;gap:4px;overflow-wrap:anywhere;white-space:normal}.demo-dashboard-grid .demo-tile b{font-size:22px}.demo-dashboard-grid .demo-tile span{position:absolute;right:9px;bottom:8px;color:var(--muted)}@media(max-width:600px){.group-nav summary,.group-nav .nav-single{min-height:46px;padding:4px 1px;gap:2px}.group-nav .nav-icon{width:17px;height:17px}.demo-compact-actions button{padding-inline:7px}.demo-dashboard-grid .demo-tile small{font-size:11px}} .challenge-analysis .challenge-goal{padding:9px 10px}.challenge-analysis .challenge-goal progress{height:8px}.challenge-analysis .challenge-goal small{overflow-wrap:anywhere}
/* Shared component states: preserve semantic accent and danger colors in both themes. */
button:disabled{filter:none;box-shadow:none}button:not(:disabled):active{filter:brightness(.95)}input:not([type=checkbox]):not([type=radio]),select,textarea{max-width:100%}input:disabled,select:disabled,textarea:disabled{opacity:.6;cursor:not-allowed}label:not(.day):not(.taskcheck){font-size:var(--font-label)}.fields{gap:var(--space-3)}.savebar{gap:var(--space-3)}.pageintro{border-radius:var(--radius-card)}@media(max-width:600px){.pageintro{border-radius:var(--radius-card-mobile)}}

/* Mobile navigation: keep long menus within a scrollable touch-friendly surface. */
.group-nav .nav-dropdown,header .header-more-menu{max-height:min(350px,48vh);max-height:min(350px,48dvh);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
/* On small phones the open header menu leaves the first navigation entry reachable. */
@media(max-width:360px){header .header-more-menu{width:212px}}
.group-nav .nav-dropdown button{flex:none;min-height:var(--touch-target);gap:10px}
.group-nav .nav-dropdown button span:first-child{min-width:0;overflow-wrap:anywhere}
.group-nav .nav-dropdown button:focus-visible,header .header-more-menu button:focus-visible,header .header-more-menu a:focus-visible{outline-offset:-3px}
.group-nav summary,.group-nav .nav-single,header .header-more>summary{touch-action:manipulation}
@media(max-width:600px){
 nav.group-nav{gap:3px;padding:4px;margin-bottom:12px}
 .group-nav summary,.group-nav .nav-single{min-height:52px;padding:5px 2px}
 .group-nav .nav-label{font-size:clamp(10px,2.8vw,12px);line-height:1.15}
 .group-nav .nav-icon{width:19px;height:19px}
 .group-nav .nav-group .nav-dropdown{left:0;right:0;width:auto;min-width:0;max-width:none;padding:6px}
 .group-nav .nav-dropdown button{padding:10px 12px;font-size:14px}
 main{padding-bottom:max(36px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))}
 header{padding-left:max(10px,var(--safe-area-inset-left,env(safe-area-inset-left,0px)));padding-right:max(10px,var(--safe-area-inset-right,env(safe-area-inset-right,0px)))}
}
@media(max-width:340px){header{padding-left:max(6px,var(--safe-area-inset-left,env(safe-area-inset-left,0px)));padding-right:max(6px,var(--safe-area-inset-right,env(safe-area-inset-right,0px)))}}

/* Consistent, actionable empty states and long-content resilience. */
.module-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:24px 12px;min-width:0}
.module-empty .empty-mark{display:grid;place-items:center;width:44px;height:44px;border-radius:var(--radius-control);color:var(--accent);background:var(--accent-soft)}
.module-empty .empty-mark svg{width:24px;height:24px}
.module-empty strong{font-size:var(--font-heading);line-height:1.3;overflow-wrap:anywhere}
.module-empty p{max-width:42ch;margin:0;overflow-wrap:anywhere}
.module-empty button{margin-top:4px;max-width:100%;white-space:normal}
.pageintro>div,.pageintro .head{min-width:0;max-width:100%}
.pageintro .head{margin-bottom:0}
.pageintro h2,.pageintro p,.catalog-main strong,.meal-entry strong{overflow-wrap:anywhere}
@media(max-width:600px){.module-empty{padding:18px 8px}.pageintro .head{width:100%;gap:6px;justify-content:flex-start}.pageintro .head button{flex:1 1 auto;min-width:0;white-space:normal}}

/* Dashboard and gamification: calm hierarchy, clear numeric measures. */
.goal-progress{display:block;width:100%;height:10px;accent-color:var(--accent)}
.challenge-profile,.reward-balance{display:flex;flex-direction:column;gap:12px;background:var(--hero)}
.challenge-profile .head{margin:0;gap:8px;flex-wrap:wrap}
.challenge-profile p{margin:0}
.xp-total{display:flex;flex-direction:column;gap:4px;min-width:0}
.xp-total strong{font-size:clamp(28px,5vw,40px);line-height:1.15;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.level-pill{background:var(--accent-soft);color:var(--accent);border-radius:100px;padding:8px 12px;white-space:nowrap}
.reward-summary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding-top:12px;border-top:1px solid var(--line)}
.reward-summary div{display:flex;flex-direction:column;gap:4px;min-width:0}
.reward-summary b{font-size:20px;overflow-wrap:anywhere}
.reward-affordability{display:block;color:var(--muted);margin:4px 0}
.dashboard-card-content>.goal-progress{margin:2px 0 12px}
.dashboard-card-head>b{flex:none}
.challenge-goal{box-shadow:none;background:transparent}
.challenge-grid .challenge-goal{margin:0}
.challenge-analysis .challenge-goal{border:0;border-bottom:1px solid var(--line);border-radius:0;margin:0;padding:12px 0}
.challenge-analysis .challenge-goal:last-child{border-bottom:0}
@media(max-width:600px){.reward-actions button{white-space:normal;min-height:44px}.challenge-profile .xp-total strong,.reward-balance .xp-total strong{font-size:32px}.dashboard-card h3{overflow-wrap:anywhere}}

/* Setup and isolated demo: visible steps, stable mobile actions. */
.setup-progress{display:flex;flex-direction:column;gap:10px}
.setup-progress h2,.setup-progress p{margin:0}
.setup-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.setup-steps button{min-width:0;white-space:normal;overflow-wrap:anywhere;text-align:left}
.setup-demo .reminders{margin:0;border:0;padding:0}
.demo-compact>div:first-child{min-width:0}
.demo-compact small{display:block;overflow-wrap:anywhere}
.demo-add input{min-width:0}
@media(max-width:600px){.setup-steps{grid-template-columns:repeat(2,minmax(0,1fr))}.setup-steps button{min-height:44px}.demo-compact{align-items:flex-start}.demo-compact small{font-size:11px}}

/* Recipe library and portion controls. Icons use geometric SVG strokes. */
button.quick-create{width:44px;height:44px;min-width:44px;min-height:44px;display:grid;place-items:center;padding:0!important;line-height:0}
.quick-create svg{display:block;width:24px;height:24px;flex:none}
.recipe-library-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:12px}
.recipe-library-actions>button,.recipe-import-card summary{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;box-sizing:border-box}
.recipe-library-actions svg,.portion-controls svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.recipe-import-card{min-width:0;border:1px solid var(--line);border-radius:var(--radius-control);padding:0 12px}
.recipe-import-card summary{cursor:pointer;list-style:none;font-weight:600}
.recipe-import-card summary::-webkit-details-marker{display:none}
.recipe-import-card[open]{padding-bottom:12px}.recipe-library-actions>.recipe-import-card[open]{grid-column:1/-1}.recipe-import-option{display:grid;gap:8px;min-width:0;padding:12px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}.recipe-import-option>button{width:100%;min-width:0}.recipe-import-option>strong{font-size:14px}.recipe-import-option>small{line-height:1.45}
.recipe-import-card .recipe-import{display:block;max-width:100%;margin-bottom:10px}
.recipe-import-card input[type=file]{display:block;width:100%;font-size:13px;overflow:hidden}
.recipe-import-card input::file-selector-button{border:0;border-radius:8px;padding:8px;background:var(--accent-soft);color:var(--accent);font:inherit;margin-right:8px;cursor:pointer}
.recipe-base-card{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--line);border-radius:var(--radius-control)}
.recipe-base-card small{display:block;margin-top:3px}
.recipe-portion-box{display:flex;flex-direction:column;align-items:stretch;gap:14px;padding:16px}
.portion-heading{display:flex;justify-content:space-between;align-items:center;gap:8px}
.portion-number{font-size:32px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums;color:var(--accent)}
.portion-controls{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:10px}
.portion-controls button{display:grid;place-items:center;width:44px;height:44px;padding:0;line-height:0}
input.portion-slider{appearance:auto;accent-color:var(--accent);width:100%;min-width:0;min-height:44px;padding:0;border:0;background:transparent;box-shadow:none}
.portion-shortcuts{display:flex;gap:6px;flex-wrap:wrap}
.portion-shortcuts button{flex:1 1 60px;min-width:0;background:var(--surface);white-space:normal}
.meal-portion-label{font-size:20px;font-weight:700;color:var(--accent)}
@media(max-width:600px){.recipe-library-actions{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.recipe-library-actions>button,.recipe-import-card summary{min-width:0;padding-inline:8px;overflow-wrap:anywhere;font-size:13px}.recipe-portion-box{padding:12px}.portion-controls{gap:6px}button.quick-create{width:36px;height:36px;min-width:36px;min-height:36px}.quick-create svg{width:22px;height:22px}}

.action-icon{display:inline-block;width:20px;height:20px;vertical-align:middle;flex:none}
button:has(>.action-icon),summary:has(>.action-icon){display:inline-flex;align-items:center;justify-content:center;gap:6px}
header button[data-action="menu"],button[data-action="dismiss"],.recipe-row button[data-action="recipe-favorite"],.recipe-tools summary{display:grid;place-items:center;line-height:0;padding:0;min-width:36px}

/* Compact chronological week: avoid masonry gaps and keep details optional. */
.week-grid{grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;gap:12px}.week-grid.one-day{grid-template-columns:1fr}.week-grid .day-card{min-height:0;padding:14px}.week-grid .day-heading{margin-bottom:8px}.week-grid .task{padding:9px 0}.week-grid .task-checklist,.week-grid .demo-checklist{margin:0 0 8px 32px;padding:4px 8px;border:0;background:var(--accent-soft);border-radius:8px}.week-grid .demo-checklist summary,.week-grid .task-checklist summary{cursor:pointer;min-height:32px;display:flex;align-items:center;font-size:13px;font-weight:600}.week-grid .demo-checklist summary::before,.week-grid .task-checklist summary::before{content:'›';margin-right:8px}.week-grid details[open]>summary::before{transform:rotate(90deg)}.week-grid .demo-checklist .checkline{min-height:40px}.week-grid .taskcheck small{line-height:1.4}.recipe-base-card select{width:100%}.recipe-base-card small[role=status]{margin:0}
@media(min-width:1200px){.week-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:750px){.week-grid{grid-template-columns:1fr}}

/* Compact accessible feedback, library filters and navigation. */
.notice[role=status]{position:fixed;inset:auto max(16px,var(--safe-area-inset-right,env(safe-area-inset-right,0px))) max(20px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))) auto;width:max-content;max-width:calc(100% - 32px);box-sizing:border-box;z-index:90;gap:12px;padding:8px 12px;border:1px solid var(--line);box-shadow:0 6px 24px var(--shadow);margin:0}
.notice[role=status] button{min-width:36px;min-height:36px;flex:none}
.recipe-filterbar{display:flex;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap}
.recipe-search-field{display:flex;align-items:center;flex:1 1 190px;min-width:0;gap:10px;border:1px solid var(--line);border-radius:12px;padding:0 12px;background:var(--surface);margin:0}
.recipe-search-field:focus-within{outline:2px solid var(--accent);outline-offset:1px}
.recipe-search-field>svg{width:20px;height:20px;flex:none;color:var(--muted)}
.recipe-search-field input[type=search]{border:0;background:transparent;box-shadow:none;outline:0;min-width:0;width:100%;margin:0;padding:10px 0;min-height:44px}
.recipe-favorite-filter{position:relative;margin:0;flex:none;cursor:pointer}
.recipe-favorite-filter>input{position:absolute;inset:0;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}
.recipe-favorite-filter>span{display:flex;align-items:center;justify-content:center;gap:8px;border:1px solid var(--line);border-radius:12px;padding:0 12px;min-height:44px;box-sizing:border-box}
.recipe-favorite-filter>span>svg{width:19px;height:19px}
.recipe-favorite-filter>input:checked+span,.recipe-row button[aria-pressed=true]{color:var(--accent);background:var(--accent-soft);border-color:var(--accent)}
.recipe-favorite-filter>input:focus-visible+span{outline:2px solid var(--accent);outline-offset:2px}
.group-nav .nav-group .nav-dropdown{min-width:min(240px,calc(100vw - 32px));padding:8px;border-radius:14px;max-height:min(48vh,520px);overflow-y:auto;scrollbar-width:thin;box-shadow:0 10px 28px var(--shadow)}
.group-nav .nav-dropdown button{justify-content:space-between;text-align:left;gap:12px;border-radius:9px;min-height:42px}
.group-nav .nav-group:last-child .nav-dropdown{left:auto;right:0}
.points-help{margin:12px 0;padding:10px 14px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
.points-help summary{cursor:pointer;color:var(--muted);font-size:13px;font-weight:600;min-height:32px;display:flex;align-items:center;gap:8px}
.points-help summary::before{content:'›';font-size:18px}.points-help[open] summary::before{transform:rotate(90deg)}
.points-help small{display:block;line-height:1.55;padding:6px 0}
@media(max-width:600px){.group-nav .nav-group .nav-dropdown{position:absolute;left:0;right:0;width:auto;min-width:0;max-width:none}.recipe-filterbar{gap:8px}.recipe-favorite-filter>span{padding:0 10px}}
@media(max-width:360px){.recipe-favorite-filter>span>span{display:none}.recipe-search-field{flex-basis:140px}}

/* Private module cards: responsive and local-first, no shared-data badges. */
.private-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:12px 0}
.private-metric{min-width:0;padding:14px;border:1px solid var(--line);border-radius:14px;background:var(--soft)}
.private-metric small{display:block;color:var(--muted);font-size:12px;margin-bottom:6px;overflow-wrap:anywhere}
.private-metric strong{display:block;font-size:clamp(17px,2.4vw,25px);font-variant-numeric:tabular-nums;letter-spacing:-.03em;overflow-wrap:anywhere}
.private-actions,.private-row-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.private-actions{margin-top:12px}.private-actions button,.private-row-actions button{min-height:44px}
.private-quick{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:12px 0}
.private-quick button{min-height:56px;white-space:normal;overflow-wrap:anywhere;font-weight:650;text-align:center;padding:10px}
.private-running{display:flex;justify-content:space-between;align-items:center;gap:12px;border:1px solid var(--accent);border-radius:12px;background:var(--accent-soft);padding:12px;margin-top:8px}
.private-running small{display:block;font-variant-numeric:tabular-nums}
.private-form{border:2px solid var(--accent);margin-bottom:16px}
.private-form label,.private-filter label{display:block;min-width:0}
.private-filter{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap;margin:12px 0}
.private-filter label{flex:1 1 120px}.private-filter button{min-height:44px}
.private-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--line);min-width:0}
.private-row:last-child{border-bottom:0}.private-row-main{flex:1;min-width:0;overflow-wrap:anywhere}
.private-row-main small{display:block;margin-top:4px;color:var(--muted)}.private-row-main p{white-space:pre-wrap;margin:6px 0 0}
.private-row-main progress{display:block;width:100%;margin-top:8px;accent-color:var(--accent)}
.private-amount{font-variant-numeric:tabular-nums;color:var(--ink);white-space:nowrap}
.private-row-actions{justify-content:flex-end;max-width:60%;flex-shrink:0}
.private-upcoming{padding:10px 0;border-bottom:1px solid var(--line)}.private-upcoming small{display:block}
@media(max-width:850px){.private-metrics,.private-quick{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.private-metric{padding:10px}.private-metric strong{font-size:17px}.private-row{flex-direction:column;align-items:stretch;gap:8px}.private-row-actions{max-width:none;justify-content:flex-start}.private-row-actions .private-amount{margin-right:auto}.private-filter label{flex:1 1 120px}.private-filter button{flex:1 1 100%}.private-actions button{flex:1 1 auto}.private-form .head{align-items:flex-start}}

.private-chart-row{display:grid;grid-template-columns:minmax(65px,1fr) minmax(40px,2fr) minmax(64px,auto);align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);font-size:13px}.private-chart-row span,.private-chart-row strong{overflow-wrap:anywhere;min-width:0}.private-chart-row strong{text-align:right;font-variant-numeric:tabular-nums}.private-chart-track{height:8px;border-radius:20px;background:var(--line);overflow:hidden}.private-chart-fill{height:100%;background:var(--accent);border-radius:20px}
@media(max-width:360px){.private-chart-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px}.private-chart-track{grid-row:2;grid-column:1/-1}}

/* Restricted and administrative access surfaces. */
.access-header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 20px;min-height:56px}
.access-header small{color:var(--muted);overflow-wrap:anywhere}
.access-main{max-width:1120px;margin:0 auto;padding:16px;box-sizing:border-box}
.access-main h2{margin:0 0 12px}.access-main section{min-width:0}
.access-login{max-width:440px;margin:clamp(16px,7vh,72px) auto;padding:24px}
.access-login label,.access-user label:not(.checkline){display:block;margin:10px 0}
.access-login input,.access-user input:not([type=checkbox]),.access-user select{min-height:44px;width:100%;box-sizing:border-box}
.access-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:12px 0}
.access-actions button,.access-main button{min-height:44px;white-space:normal}
.access-actions input{min-width:0;flex:1 1 160px}
.access-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.access-user{padding:16px}.access-user .checkline{margin:10px 0}
.access-person{display:flex;align-items:center;gap:12px;margin-bottom:12px;min-width:0}
.access-person>div{min-width:0;overflow-wrap:anywhere}.access-person h3{margin:0}
.access-avatar{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:50%;background:var(--accent);color:var(--onaccent);font-weight:650}
.access-avatar.blue{background:#1d4ed8}.access-avatar.purple{background:#6d28d9}.access-avatar.orange{background:#9a3412}.access-avatar.slate{background:#475569}.access-avatar.green{background:#047857}
.access-device,.access-routine-task{flex-wrap:wrap;align-items:flex-start!important}.access-routine-task>span{width:100%;font-weight:650}.access-routine-step{width:100%;display:grid;gap:8px;padding:12px;background:var(--soft);border-radius:var(--radius-control);min-width:0}.access-routine-step strong{font-size:clamp(18px,4vw,25px);overflow-wrap:anywhere}.access-routine-step progress{width:100%}.access-routine-step button{min-height:52px;font-size:16px}
.access-task{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--line);min-width:0}
.access-device:last-child,.access-task:last-child{border-bottom:0}
.access-device>div:first-child,.access-task>span,.access-task>div{min-width:0;overflow-wrap:anywhere}
.access-device small,.access-task small{display:block;color:var(--muted);margin-top:4px}
.access-task button{flex:none}
@media(max-width:680px){.access-grid{grid-template-columns:minmax(0,1fr)}.access-main{padding:10px}.access-login{padding:16px}.access-header{padding:12px}.access-main .head{align-items:flex-start;flex-wrap:wrap}.access-device{align-items:flex-start;flex-direction:column}.access-actions button{flex:1 1 auto}}
:host([data-access-covered]) header,:host([data-access-covered]) main,:host([data-access-covered]) dialog{visibility:hidden!important}

.platform-status{display:block;padding:9px 10px;color:var(--muted);font-size:12px;line-height:1.4;border-bottom:1px solid var(--line);overflow-wrap:anywhere}.platform-status[data-state=live]{color:var(--success)}.platform-status[data-state=offline]{color:var(--danger)}

.kitchen-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 0}.kitchen-actions button,.kitchen-tools button,.kitchen-product-form button{min-height:44px;white-space:normal}.kitchen-tools details,.kitchen-starters{border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0}.kitchen-tools summary,.kitchen-starters summary{cursor:pointer;font-weight:650;min-height:36px}.kitchen-order{display:flex;justify-content:space-between;align-items:center;gap:12px;border-top:1px solid var(--line);padding:6px 0}.kitchen-order>span{min-width:0;overflow-wrap:anywhere}.kitchen-product-form{border:1px solid var(--accent);border-radius:12px;padding:12px;margin:12px 0}.kitchen-products .private-row-main small{overflow-wrap:anywhere}.kitchen-products{min-width:0}.kitchen-search{display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap}.kitchen-search label{flex:1 1 180px;min-width:0}
@media(max-width:600px){.kitchen-order{flex-wrap:wrap;gap:4px}.kitchen-order .kitchen-actions{margin:0}.kitchen-actions button{flex:1 1 auto}.kitchen-product-form{padding:10px}.kitchen-tools .head{flex-wrap:wrap}}

/* Compact recipe list: search and independent accessible favourite controls. */
.recipe-filterbar{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;margin:0 0 6px}
.recipe-search-field{display:flex;align-items:center;gap:8px;min-width:0;height:46px;padding:0 10px;box-sizing:border-box}
.recipe-search-field>svg{width:19px;height:19px;flex:0 0 19px}
.recipe-search-field input[type=search]{display:block;flex:1 1 0;min-width:0;width:0;height:44px;min-height:44px;max-width:100%;font-size:16px;line-height:1.25;font-weight:400;padding:0;margin:0;border:0;border-radius:0}
.recipe-search-field input[type=search]::placeholder{font-weight:400;color:var(--muted);opacity:.85}
.recipe-favorite-filter>span{height:46px;min-height:46px;padding:0 10px;gap:6px;white-space:nowrap;font-size:13px}
.catalog-row.recipe-row{display:grid;grid-template-columns:minmax(0,1fr) 44px;align-items:center;gap:6px;padding:8px 0;min-width:0}
.recipe-row .recipe-open-row{display:grid;grid-template-columns:64px minmax(0,1fr);align-items:center;gap:10px;width:100%;min-width:0;min-height:64px;margin:0;padding:4px 2px;border:0;border-radius:12px;background:transparent;color:var(--ink);box-shadow:none;text-align:left;white-space:normal;line-height:1.3}
.recipe-row .recipe-open-row:hover{background:var(--soft)}
.recipe-row .recipe-open-row:focus-visible,.recipe-row .recipe-row-favorite:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.recipe-row .recipe-thumb{display:grid;place-items:center;align-self:start;width:64px;height:64px;border-radius:10px;overflow:hidden;background:var(--accent-soft);color:var(--accent)}
.recipe-row .recipe-thumb .recipe-photo{width:100%;height:100%;max-height:none;object-fit:cover;border-radius:0;aspect-ratio:1}
.recipe-thumb>svg{width:26px;height:26px}
.recipe-row-copy{display:grid;gap:3px;min-width:0;overflow-wrap:anywhere}
.recipe-row-copy strong{font-size:var(--font-body);font-weight:650;line-height:1.32}
.recipe-row-copy small{font-size:var(--font-label);font-weight:400;line-height:1.3;color:var(--muted);margin:0}
.recipe-row-copy .recipe-row-categories{font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.recipe-row button.recipe-row-favorite{width:44px;min-width:44px;min-height:44px;height:44px;align-self:center;border:0;border-radius:11px;background:transparent;padding:0;box-shadow:none;color:var(--muted)}
.recipe-row button.recipe-row-favorite[aria-pressed=true]{color:var(--accent);background:var(--accent-soft)}
.recipe-row-favorite svg{width:22px;height:22px}
@media(max-width:600px){.recipe-favorite-filter>span{width:46px;padding:0}.recipe-favorite-filter>span>span{display:none}.recipe-row .recipe-open-row{grid-template-columns:56px minmax(0,1fr);gap:10px;min-height:56px}.recipe-row .recipe-thumb{width:56px;height:56px}}
@media(min-width:900px){.recipe-row .recipe-open-row{grid-template-columns:76px minmax(0,1fr);gap:14px;min-height:76px}.recipe-row .recipe-thumb{width:76px;height:76px}}

/* List-first shopping and consistent compact mobile layout */
.shopping-source{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-items:end}.shopping-source>small{grid-column:1/-1;margin:0}
.shopping-quick .shopping-add-line{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:end}.shopping-quick .shopping-add-line label{min-width:0}.shopping-quick .shopping-add-line button.active{margin:0;min-height:44px;font-size:13px;padding:8px 10px}.shopping-quick .shopping-extra{margin-top:8px;border:0;padding:0}.shopping-extra summary,.shopping-management-details>summary,.kitchen-starters summary{min-height:44px;display:flex;align-items:center;gap:8px;cursor:pointer;list-style:none;font-size:13px;font-weight:600;color:var(--muted);padding:4px 0}.shopping-extra summary::before,.shopping-management-details>summary::before,.kitchen-starters summary::before{content:'›';font-size:20px;color:var(--accent);line-height:1}.shopping-extra[open]>summary::before,.shopping-management-details[open]>summary::before,.kitchen-starters[open]>summary::before{transform:rotate(90deg)}.shopping-extra summary::-webkit-details-marker,.shopping-management-details>summary::-webkit-details-marker,.kitchen-starters summary::-webkit-details-marker{display:none}.shopping-quick .shopping-cancel{min-height:44px;font-size:12px;padding:6px 10px;color:var(--muted);border:0;background:transparent}.shopping-counts{gap:6px}.shopping-counts section{padding:8px 10px}.shopping-counts b{font-size:20px}.shopping-management.kitchen-tools>.shopping-management-details{margin:0;padding:0;border:0;border-radius:0}.shopping-management-details+.shopping-management-details{border-top:1px solid var(--line)!important}.shopping-management-details[open]{padding-bottom:10px!important}.shopping-management-details>.head{margin:8px 0}.kitchen-starters{padding:0 10px;margin:8px 0 0}.kitchen-starters summary{min-height:44px}.task-badges{display:flex!important;flex-wrap:wrap;align-items:center;gap:5px;margin:4px 0;min-width:0;max-width:100%}.task-badges:empty{display:none!important}.task-badges .task-priority,.task-badges .room-tag,.task-badges .project-tag{display:inline-block;flex:0 1 auto;width:auto;max-width:100%;margin:0;padding:3px 7px;font-size:12px;line-height:1.3;white-space:normal;overflow-wrap:anywhere}.taskcheck>span>strong,.catalog-main:has(.task-badges)>strong{display:block;line-height:1.35}.group-nav .nav-dropdown{box-sizing:border-box}.group-nav .nav-dropdown button{width:100%;box-sizing:border-box}.group-nav:has(.nav-group[open]) .nav-group.active:not([open])>summary,.group-nav:has(.nav-group[open]) .nav-single.active{background:transparent;color:var(--muted)}
@media(max-width:600px){.shopping-source{grid-template-columns:1fr;padding:10px;gap:6px}.shopping-source select{margin-top:3px}.shopping-quick{padding:10px}.shopping-quick .shopping-add-line input{font-size:16px}.shopping-counts section{padding:6px 8px}.shopping-counts b{font-size:18px}.shopping-counts small{font-size:11px}.group-nav .nav-group{position:static!important}.group-nav .nav-group .nav-dropdown,.group-nav .nav-group:last-child .nav-dropdown,.group-nav .nav-group:nth-last-child(2) .nav-dropdown,.group-nav .nav-group:nth-child(2):not(:last-child) .nav-dropdown{position:absolute;top:calc(100% + 6px);left:0;right:0;width:100%;min-width:0;max-width:100%;z-index:10}.group-nav .nav-dropdown button{min-height:44px}.group-nav .nav-dropdown{max-height:min(350px,48vh)}}

/* Shared experience foundation: hierarchy, readable controls and adaptive safe areas. */
.settings-category{margin:20px 0 8px;color:var(--muted);font-size:var(--font-label);font-weight:650;letter-spacing:.04em;text-transform:uppercase}.setup-choices{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.setup-choices button{flex:1 1 150px;min-height:44px}.setup-presets small{display:block;color:var(--muted)}
:host{--radius-control:12px;--radius-field:12px;--font-body:16px;--font-label:13px;--font-heading:19px}
button,input,select,textarea,summary{-webkit-tap-highlight-color:transparent}
button{font-weight:550;transition:background-color .12s ease,border-color .12s ease;max-width:100%;overflow-wrap:break-word}
button:not(.active):not(.danger-button):not([aria-current=page]):not([aria-pressed=true]):hover{background-color:var(--soft)}
button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
button.danger-button{border-color:var(--danger);color:var(--danger)}
h2,h3{overflow-wrap:break-word;text-wrap:pretty}
.pageintro{margin-bottom:20px}.pageintro h2{line-height:1.15;font-weight:720;letter-spacing:-.035em}
.settings-group>summary{min-height:48px;line-height:1.35;padding-block:12px}
.settings-group>summary>span:first-child{min-width:0;overflow-wrap:break-word}
.module-settings-item small{line-height:1.5}
input:not([type=checkbox]),select,textarea{font-size:max(16px,1em)}
input[type=checkbox]{accent-color:var(--accent)}
dialog.app-dialog{max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px - var(--safe-area-inset-top,env(safe-area-inset-top,0px)) - var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));overscroll-behavior:contain}
@media(max-width:600px){
 /* Home Assistant owns the top safe area; do not apply it a second time inside the panel. */
 header{padding-block:9px}
 header button{min-width:44px;min-height:44px}
 main{padding-left:max(12px,var(--safe-area-inset-left,env(safe-area-inset-left,0px)));padding-right:max(12px,var(--safe-area-inset-right,env(safe-area-inset-right,0px)))}
 .pageintro h2{font-size:clamp(24px,6.6vw,32px)}
 .settings-group>summary{min-height:48px}
 .task-badges .task-priority,.task-badges .room-tag,.task-badges .project-tag{font-size:11px;padding:3px 6px}
}
@media(prefers-reduced-motion:reduce){button{transition:none!important}}


.access-wall-summary{display:flex;flex-wrap:wrap;gap:12px;margin:12px 0}.access-wall-summary>div{flex:1 1 130px;padding:14px;background:var(--surface);border:1px solid var(--line);border-radius:16px}.access-wall-summary strong{display:block;font-size:30px;font-variant-numeric:tabular-nums}.access-wall-grid{display:grid;grid-template-columns:1fr;gap:14px;align-items:start}.access-wall-grid>section{min-width:0;margin:0}.access-wall-grid .access-task{gap:12px}.access-wall-grid .access-task>span,.access-wall-grid .access-task>div{min-width:0;overflow-wrap:break-word}.access-wall-grid .access-task button{min-height:44px}.recipe-category-filter{margin:8px 0 12px}.recipe-category-filter select{max-width:100%}.app-dialog #app-dialog-description{white-space:pre-wrap;overflow-wrap:break-word}
@media(min-width:740px){.access-wall[data-access-wall-role=kiosk] .access-wall-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.access-wall[data-access-wall-role=kiosk] .access-wall-grid button{min-height:52px}.access-wall[data-access-wall-role=display] .access-wall-grid{font-size:clamp(16px,2vw,24px)}}


/* Product accessibility and dedicated wall-display density. */
@media(min-width:740px){
 .access-wall[data-access-wall-role=kiosk],.access-wall[data-access-wall-role=display]{max-width:1440px;padding:24px}
 .access-wall[data-access-wall-role=kiosk] .access-wall-grid .access-task{padding-block:14px;font-size:clamp(16px,1.8vw,22px)}
 .access-wall[data-access-wall-role=display] .access-wall-grid .access-task{padding-block:16px}
 .access-wall[data-access-wall-role=kiosk] .access-wall-summary strong,.access-wall[data-access-wall-role=display] .access-wall-summary strong{font-size:clamp(30px,4vw,48px)}
}
@media(max-width:600px){
 .shopping-row>button,.recipe-toolbar button,.recipe-row-favorite,.taskcheck{min-height:44px}
 .shopping-row .taskcheck{min-width:0}
 .pageintro{padding-block:14px;margin-bottom:12px}
 .pageintro .eyebrow{display:none}
}
button:disabled,select:disabled,input:disabled{cursor:not-allowed}
[role=alert]{overflow-wrap:anywhere}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:0.01ms!important;transition-duration:0.01ms!important}}

/* Shared spacing contract: real checkboxes, form fields and settings sections.
   Day chips and favourite-icon toggles use visually hidden native inputs. */
label:not(.day):not(.recipe-favorite-filter):not(.taskcheck):has(>input[type=checkbox]){
 display:flex;align-items:center;gap:var(--space-3);min-width:0;min-height:var(--touch-target);
 line-height:1.45;overflow-wrap:anywhere;cursor:pointer;box-sizing:border-box
}
label:not(.day):not(.recipe-favorite-filter):has(>input[type=checkbox])>input[type=checkbox]{
 inline-size:var(--checkbox-size);block-size:var(--checkbox-size);flex:0 0 var(--checkbox-size);
 margin:0;padding:0;accent-color:var(--accent);box-sizing:border-box
}
label:not(.day):not(.recipe-favorite-filter):has(>input[type=checkbox])>span{min-width:0;overflow-wrap:anywhere}
label.taskcheck,label.ingredient-checkline{gap:var(--space-3);align-items:flex-start}
label.taskcheck>input[type=checkbox],label.ingredient-checkline>input[type=checkbox]{margin-block-start:2px}
label:has(>input[type=checkbox]:disabled){cursor:default}
label>input:not([type=checkbox]):not([type=radio]),label>select,label>textarea{margin-top:var(--space-2)}
.fields{gap:var(--space-4)}.fields>label{margin-bottom:0;min-width:0}
.head{gap:var(--space-3);margin-bottom:var(--space-3)}
section>h2:not(:last-child){margin-bottom:var(--space-3)}
.settings-group>summary{padding-block:var(--space-3)}
.settings-category{margin-block:var(--space-5) var(--space-2)}
.dialog-actions{gap:var(--space-3)}
.task-badges{gap:var(--space-1)}
@media(max-width:600px){.fields{gap:var(--space-3)}.head{gap:var(--space-2)}}

/* Native input retains keyboard, focus, form and change behaviour. */
label.setting-switch:not(.day):not(.recipe-favorite-filter)>input[type=checkbox][role=switch]{
 appearance:none;-webkit-appearance:none;position:relative;inline-size:46px;block-size:28px;flex:0 0 46px;order:2;margin-inline-start:auto;border:1px solid var(--control);border-radius:999px;background:var(--soft);cursor:pointer
}
label.setting-switch>input[role=switch]::after{content:'';position:absolute;inset-block-start:3px;inset-inline-start:3px;width:20px;height:20px;border-radius:50%;background:var(--surface);border:1px solid var(--control);box-sizing:border-box}
label.setting-switch>input[role=switch]:checked{background:var(--accent);border-color:var(--accent)}
label.setting-switch>input[role=switch]:checked::after{transform:translateX(18px);background:var(--onaccent);border-color:transparent}
label.setting-switch>input[role=switch]:disabled{opacity:.55;cursor:not-allowed}
label.setting-switch>span{flex:1;min-width:0}
.mobile-options>label.mobile-toggle.setting-switch+small{padding-inline-start:0}
@media(forced-colors:active){label.setting-switch>input[role=switch]{appearance:auto;-webkit-appearance:auto}}

.demo-today-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--space-3);align-items:start}
.demo-today-grid>div{min-width:0;padding:var(--space-3);border:1px solid var(--line);border-radius:var(--radius-card-mobile)}
.demo-today-grid h3{margin:0 0 var(--space-2)}
@media(min-width:740px){.demo-today-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:1100px){.demo-today-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
.setup-choices button{text-align:start;padding:var(--space-3)}
.setup-choices button small{margin-top:var(--space-1);font-weight:400}
.ai-setup-steps{padding-inline-start:24px;line-height:1.55}.ai-setup-steps li+li{margin-top:var(--space-2)}
[data-ai-settings] a{display:block;color:var(--accent);padding-block:var(--space-2);overflow-wrap:anywhere}
[data-ai-settings]>*+*{margin-top:var(--space-2)}

/* 0.12 product experience: quieter surfaces and accessible, responsive controls. */
.pageintro{background:var(--hero);border:1px solid var(--line);border-radius:var(--radius-card);box-shadow:none;padding:18px 20px;margin-block-end:var(--space-4);min-width:0}
.pageintro h2{line-height:1.16;font-weight:720}
section{box-shadow:none}
.dashboard-hero{box-shadow:none}
.demo-today-grid>div{border:0;border-radius:0;padding:var(--space-3) 0}
.demo-today-grid>div+div{border-block-start:1px solid var(--line)}
@media(min-width:740px){.demo-today-grid>div+div{border-block-start:0;border-inline-start:1px solid var(--line);padding-inline-start:var(--space-4)}}
@media(min-width:740px) and (max-width:1099px){.demo-today-grid>div:nth-child(odd){border-inline-start:0;padding-inline-start:0}}
.demo-dashboard-grid .demo-tile{background:var(--surface);text-align:start}
.recipe-hero .recipe-images{gap:var(--space-2);grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr))}
.recipe-hero .recipe-images:has(> :only-child){grid-template-columns:minmax(0,1fr)}
.recipe-hero .recipe-photo{width:100%;height:auto;max-height:340px;aspect-ratio:16/10;object-fit:cover;border-radius:var(--radius-card-mobile)}
.recipe-hero-body h2{font-size:clamp(23px,4vw,32px);line-height:1.2}
.recipe-quick-actions button:not(.active){border-color:var(--line)}
.recipe-step-list{line-height:1.65}
.shopping-row .taskcheck{min-height:44px;align-items:center}
.shopping-row .taskcheck strong{font-size:var(--font-body)}
.shopping-row button{min-width:44px;min-height:44px}
.shopping-row .taskcheck:focus-within{outline:2px solid var(--accent);outline-offset:2px;border-radius:8px}
.task-options summary,.day span,.support-link{min-height:44px}
.support-link{min-width:44px}
@media(max-width:600px){
 .pageintro{padding:14px 13px;border-radius:var(--radius-card-mobile);margin-block-end:var(--space-3)}
 .pageintro h2{font-size:clamp(23px,7vw,29px)}
 input:not([type=checkbox]):not([type=radio]),select,textarea{font-size:max(16px,var(--font-body))}
 .recipe-hero .recipe-photo{max-height:260px}
 .shopping-row{gap:var(--space-2)}
 .shopping-row .taskcheck{min-width:0}
}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
@media(forced-colors:active){button[aria-current=page],button[aria-pressed=true]{outline:2px solid Highlight;outline-offset:-2px}}

/* 0.14 consistent surfaces and resilient text sizing */
main{box-sizing:border-box;min-width:0}
main>section+section,main>div.week-grid+section{margin-block-start:var(--space-4)}
.recipe-hero .recipe-images{border-radius:var(--radius-card-mobile);overflow:hidden}
.recipe-hero .recipe-photo{object-fit:cover;aspect-ratio:16/10;max-height:360px}
.recipe-ingredients .recipe-scale{padding:var(--space-2)}
.collection-disclosure>summary{min-height:44px;display:flex;align-items:center;font-size:var(--font-heading);font-weight:650;cursor:pointer;color:var(--ink)}.collection-disclosure>div{padding-block-start:var(--space-2)}
.device-capture-actions{display:flex;flex-wrap:wrap;gap:var(--space-2);margin:var(--space-2) 0}.device-capture-actions button{flex:1 1 170px;min-height:44px;white-space:normal}.setup-choices button[aria-pressed=true]{border-color:var(--accent);background:var(--accent-soft);color:var(--ink)}
.recipe-quick-actions{gap:var(--space-2);flex-wrap:wrap}
.recipe-quick-actions button{white-space:normal;min-height:44px}
button:focus-visible,summary:focus-visible,a:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
@media(max-width:600px){.pageintro h2,.head h2,.head h3{overflow-wrap:anywhere}.head{min-width:0}.recipe-hero .recipe-photo{max-height:280px}.recipe-quick-actions button{flex:1 1 auto}.recipe-detail section{margin-block-end:var(--space-3)}}
@media(forced-colors:active){button:focus-visible,summary:focus-visible,a:focus-visible{outline:2px solid Highlight}button[aria-pressed=true],button[aria-current=page]{border:2px solid Highlight}}

/* 0.15.4: keep small-screen controls usable without clipping large text. */
@media(max-width:600px){
 button.quick-create{width:44px;height:44px;min-width:44px;min-height:44px}
 .calendar-header>button,.family-calendar-controls>button,.family-calendar-row>button{min-height:44px;white-space:normal;overflow-wrap:anywhere;max-width:100%}
 .private-row-actions button,.reward-actions button,.experience-journey button{min-height:44px;white-space:normal;overflow-wrap:anywhere;max-width:100%}
 .calendar-date{min-width:0;overflow-wrap:anywhere}
}
@media(forced-colors:active){
 button:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid Highlight;outline-offset:2px}
 .calendar-date.chosen,[aria-current=page]{border:2px solid Highlight}
}

/* 0.17: calm, compact settings; native inputs and existing draft actions remain intact. */
.settings-group>summary{min-height:44px;padding:12px 16px}
.settings-content{padding:16px;min-width:0}
.settings-content> .reminders:first-child{margin:0;padding:0;border-top:0}
.settings-content> .reminders>h3{margin:0 0 8px}
.settings-content> .reminders>p{margin:0 0 16px;line-height:1.55}
.settings-content .module-settings-grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));grid-auto-rows:1fr;gap:12px;margin:12px 0 0}
.module-settings-item{display:flex;flex-direction:column;justify-content:flex-start;gap:8px;min-width:0;padding:14px;border:1px solid var(--line);border-radius:var(--radius-card-mobile);background:var(--surface)}
.module-settings-item:has(input:checked){border-color:var(--control);background:color-mix(in srgb,var(--accent-soft) 26%,var(--surface))}
.module-settings-item .reminders{display:flex;flex-direction:column;gap:8px}
.module-settings-item label.checkline{min-height:44px;margin:0;font-size:14px;font-weight:650;line-height:1.35;gap:10px}
.module-settings-item label.checkline>span{overflow-wrap:anywhere}
.module-settings-item small{margin:0;line-height:1.5;color:var(--muted);overflow-wrap:anywhere}
.module-calendar-settings{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:12px;margin-top:16px;padding:14px;border:1px solid var(--line);border-radius:var(--radius-card-mobile);background:var(--soft)}
.module-calendar-settings label,.module-calendar-settings small{margin:0;min-width:0;overflow-wrap:anywhere}
.settings-room-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:12px;margin-top:16px;align-items:start}
.settings-room-grid .room-linked{display:grid;gap:8px;min-width:0;margin:0;padding:12px;border:1px solid var(--line);border-radius:var(--radius-card-mobile);background:var(--surface)}
.settings-room-grid .room-edit{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:8px;align-items:center;margin:0;min-width:0}
.settings-room-grid .room-edit input{width:100%;min-width:0;margin:0;min-height:44px}
.settings-room-grid .room-edit button{min-width:44px;min-height:44px;padding:0;display:grid;place-items:center}
.settings-room-grid .room-source{margin:0;line-height:1.45;overflow-wrap:anywhere;color:var(--muted)}
.settings-room-grid .area-link-label{margin:0;min-width:0}
.settings-content .area-catalog{justify-items:start;gap:8px;margin:12px 0}
.settings-content .area-catalog>.area-list{width:100%;box-sizing:border-box}
.settings-content [data-action=room-add]{background:var(--accent);border-color:var(--accent);color:var(--onaccent)}
.settings-notification-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:12px;align-items:start}
.settings-notification-grid .notification-person{display:grid;gap:10px;min-width:0;margin:0;padding:14px;border-radius:var(--radius-card-mobile);background:var(--surface)}
.settings-notification-grid .notification-person>.head{margin:0;flex-wrap:wrap}
.settings-notification-grid .notification-person>.head strong{min-width:0;overflow-wrap:anywhere}
.settings-notification-grid .notification-person label{margin:0;min-width:0}
.settings-notification-grid .notification-person .checkline{min-height:44px;gap:10px}
.settings-notification-grid .notification-person h4{margin:8px 0 0;padding-top:12px;border-top:1px solid var(--line)}
.settings-notification-grid .notification-person small{margin:0;line-height:1.5}
.settings-status{display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:999px;padding:4px 10px;min-height:26px;font-size:12px;font-weight:650;white-space:nowrap;line-height:1.3;border:1px solid currentColor}
.settings-status::before{content:'';display:block;width:7px;height:7px;flex:none;border-radius:50%;background:currentColor}
.settings-status.is-on{color:var(--success);background:color-mix(in srgb,var(--success) 10%,var(--surface))}
.settings-status.is-off{color:var(--danger);background:color-mix(in srgb,var(--danger) 10%,var(--surface))}
.settings-status.is-neutral{color:var(--muted);background:var(--soft);border-color:var(--line)}
.settings-content .settings-security,.settings-content .settings-integration{display:grid;gap:16px;min-width:0}
.settings-security-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.settings-security-heading h3{margin:0}
.settings-security .fields{margin:0;gap:16px}
.settings-security small{margin:0;line-height:1.5}
.settings-password-actions,.settings-integration-actions{display:flex;align-items:center;flex-wrap:wrap;gap:10px}
.settings-password-actions button,.settings-integration-actions button{min-height:44px;white-space:normal;max-width:100%}
.settings-integration-info{padding:16px;border:1px solid var(--line);border-radius:var(--radius-card-mobile);background:var(--soft);display:grid;gap:10px;min-width:0}
.settings-integration-info h3,.settings-integration-info p,.settings-integration-info small{margin:0;line-height:1.55;overflow-wrap:anywhere}
input[type=file]{font:inherit;line-height:1.4;color:var(--muted);width:100%;max-width:100%;min-width:0;box-sizing:border-box;overflow:hidden;padding:5px;border:1px solid var(--control);border-radius:var(--radius-control);background:var(--surface)}
input[type=file]::file-selector-button{appearance:none;min-height:40px;padding:8px 12px;border:0;border-radius:8px;background:var(--accent-soft);color:var(--accent);font:inherit;font-weight:650;margin-inline-end:10px;cursor:pointer}
input[type=file]:disabled::file-selector-button{cursor:not-allowed;opacity:.65}
input[type=file]:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
@media(max-width:600px){
 .settings-content{padding:12px}
 .settings-content .module-settings-grid,.settings-room-grid,.settings-notification-grid{grid-template-columns:minmax(0,1fr);grid-auto-rows:auto;gap:10px}
 .module-calendar-settings{grid-template-columns:minmax(0,1fr)}
 .settings-security .fields{grid-template-columns:minmax(0,1fr);gap:12px}
 .settings-password-actions button,.settings-integration-actions button{flex:1 1 auto}
 .settings-integration-info{padding:12px}
}
@media(forced-colors:active){.settings-status{border:1px solid currentColor}.settings-status::before{forced-color-adjust:none;background:currentColor}}

/* Unified module title surface: dashboard and all standard module views. */
.pageintro{gap:var(--space-3);align-items:flex-end}
.pageintro>div:first-child{flex:1 1 240px;min-width:0}
.pageintro>button,.pageintro>.head button{min-height:44px;max-width:100%;white-space:normal}
.pageintro select{min-width:0;max-width:100%}
.pageintro .eyebrow{color:var(--accent)}
.pageintro.settings-pageintro .head{margin:0;flex:0 1 auto}
.pageintro.settings-pageintro h2{margin:3px 0}
.recipe-toolbar{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-card-mobile);padding:var(--space-2) var(--space-3);gap:var(--space-2);flex-wrap:wrap}
@media(max-width:600px){
 .pageintro{align-items:flex-start;gap:var(--space-2)}
 .pageintro>div:first-child{flex-basis:100%}
 .pageintro>button{flex:0 1 auto}
 .pageintro select{width:100%}
 .pageintro .eyebrow{display:block;font-size:10px}
 .pageintro.settings-pageintro .head{flex-basis:100%;width:100%;justify-content:flex-start}
 .recipe-toolbar{padding:var(--space-2)}
}
@container (max-width:480px){
 .pageintro>div:first-child{flex-basis:100%}
 .pageintro>button{max-width:100%}
}

/* Distinct household-member editors; no data or save-semantics changes. */
.people-settings{display:grid;gap:var(--space-4)}
.people-settings>.head,.people-settings>p{margin:0}
.person-editor-card{container-type:inline-size;min-width:0;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-card);padding:var(--space-4);display:grid;gap:var(--space-4)}
.person-card-heading{display:flex;align-items:center;gap:12px;padding:0 0 12px;border-bottom:1px solid var(--line);min-width:0}
.person-card-heading h3,.person-availability h3{margin:0;font-size:var(--font-heading)}
.person-card-heading>div:last-child{min-width:0;overflow-wrap:anywhere}
.person-name-row{align-items:flex-end;margin:0}
.person-name-row label{flex:1;min-width:0;margin:0}
.person-name-row button{min-width:44px}
.person-card-body{display:grid;gap:var(--space-4);min-width:0}
.person-card-body>div{min-width:0}
.person-card-body .food-profile{margin:0 0 var(--space-4);padding:var(--space-3);background:var(--bg)}
.person-card-body .food-profile-fields{grid-template-columns:repeat(2,minmax(0,1fr))!important;align-items:end}
.person-card-body .food-profile-fields label{display:flex;flex-direction:column;justify-content:flex-end;min-width:0;margin:0;overflow-wrap:anywhere}
.person-card-body .food-profile-fields textarea{display:block;width:100%;min-height:80px;margin-top:8px;resize:vertical}
.person-card-body .reminders{margin:0}
.person-card-body .days{margin-bottom:0}
@container (max-width:560px){
 .person-card-body .food-profile-fields{grid-template-columns:minmax(0,1fr)!important}
}
@media(max-width:600px){
 .person-editor-card{padding:var(--space-3);border-radius:var(--radius-card-mobile)}
 .person-card-body .food-profile-fields{grid-template-columns:minmax(0,1fr)!important}
}

/* Mobile Safari: explicit field bounds and equal family action targets. */
.private-form{min-width:0}
.private-form label{display:block;min-width:0;max-width:100%;margin-bottom:var(--space-3)}
.private-form input:not([type=checkbox]):not([type=radio]),.private-form select,.private-form textarea{display:block;box-sizing:border-box;width:100%;inline-size:100%;max-inline-size:100%;min-inline-size:0;min-width:0;margin-inline:0}
.private-form input[type=date],.private-form input[type=datetime-local],.private-form input[type=time]{-webkit-appearance:none;appearance:none;text-align:start}
.private-form input::-webkit-date-and-time-value{text-align:start;min-width:0}
.family-quick-actions{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch!important;gap:var(--space-2)}
.family-quick-actions button{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:2px;min-width:0;min-height:58px;white-space:normal;overflow-wrap:anywhere;padding:8px 4px;line-height:1.2}
.family-quick-actions button>span{font-size:20px;line-height:1}
@media(max-width:600px){
 nav.group-nav .nav-group,nav.group-nav .nav-single{flex:1 1 0;min-width:0;max-width:100%}
 .group-nav summary,.group-nav .nav-single{min-width:0;width:100%;white-space:normal;overflow-wrap:anywhere}
 .group-nav .nav-label{display:block;max-width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere}
}

/* 0.21 shared interaction and layout primitives */
main :is(section,article,.head,.fields,.private-actions,.private-row-actions){min-width:0}
:is(main,dialog) input[type=date],:is(main,dialog) input[type=datetime-local],:is(main,dialog) input[type=time],:is(main,dialog) input[type=month],:is(main,dialog) input[type=week]{box-sizing:border-box;min-inline-size:0;max-inline-size:100%;-webkit-appearance:none;appearance:none;text-align:start}
:is(main,dialog) input::-webkit-date-and-time-value{min-width:0;margin:0;text-align:start}
main label> input:not([type=checkbox]):not([type=radio]),main label> select:not(._._),main label> textarea:not(._._){box-sizing:border-box;min-inline-size:0;max-inline-size:100%}
main .fields{grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));align-items:end}
main .fields label{min-width:0;overflow-wrap:anywhere}
main .private-actions,main .private-row-actions,main .org-actions,main .experience-quick,main .meal-actions{align-items:stretch}
main :is(.private-actions,.private-row-actions,.org-actions,.experience-quick,.meal-actions) button{min-height:44px;min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere}
main input,main textarea,main select,main button,main summary{scroll-margin-block:96px 90px}
main .task-editor-card{display:grid;gap:12px;border:1px solid var(--line);border-radius:var(--radius-card);padding:16px;margin-block:16px;background:var(--surface)}
main .task-editor-card>.head{margin:0;align-items:flex-end}
main .task-editor-card>.head label{margin:0}
main .task-editor-card>.head button{flex:none}
main .task-library-card{min-width:0;gap:12px}
main .task-library-card>.task-library-heading{display:flex;flex-wrap:nowrap;align-items:center;gap:12px;margin:0}
main .task-library-heading h3{margin:0;font-weight:600;min-width:0;overflow-wrap:anywhere}
main .task-library-heading button{width:44px;min-height:44px;flex:0 0 44px;margin:0}
main .task-library-card>label,main .task-library-metadata>label{display:grid;gap:8px;min-width:0;margin:0}
main .task-library-card>label>input,main .task-library-card>label>textarea,main .task-library-metadata input,main .task-library-metadata select{width:100%;min-width:0;box-sizing:border-box;margin:0}
main .task-library-metadata{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:12px;min-width:0}
main .task-editor-card details{border-top:1px solid var(--line);padding-top:8px}
main .task-editor-card summary{min-height:44px;display:flex;align-items:center;font-weight:650;color:var(--accent);cursor:pointer}
main .task-editor-card summary::before{content:"›";margin-inline-end:8px}
main .task-editor-card details[open]>summary::before{transform:rotate(90deg)}
main .private-management{border:1px solid var(--line);border-radius:var(--radius-control);padding:0 12px;margin:12px 0}
main .private-management>summary{min-height:44px;cursor:pointer;display:flex;align-items:center;font-weight:650;color:var(--accent)}
main .private-management .private-actions{margin-block:0 12px}
@media(max-width:600px){
 main .fields{grid-template-columns:minmax(0,1fr)}
 main .task-editor-card{padding:12px;border-radius:var(--radius-card-mobile)}
 main :is(.private-actions,.private-row-actions,.org-actions) button{flex:1 1 120px}
 nav.group-nav{flex-wrap:wrap}
 nav.group-nav>.nav-group,nav.group-nav>.nav-single{flex:1 1 28%;min-width:0}
}

nav.group-nav summary,nav.group-nav button{scroll-margin-block:110px 16px}
@media(max-width:600px){nav.group-nav summary,nav.group-nav button{scroll-margin-block:110px 16px}}
main .alltagshub-ai details>summary[hidden]{display:none!important}
#app-dialog-description{white-space:pre-wrap;overflow-wrap:anywhere;max-height:42dvh;overflow-y:auto}
main .org-related{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
main .org-related small{flex:1 1 180px}
main .org-notification-settings summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:var(--accent);font-weight:650}
main .org-notification-settings label{display:flex;align-items:center;gap:10px;min-height:44px}
main .experience-family-overview>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:var(--accent);font-weight:650}
main .experience-family-overview>summary::before{content:"›";margin-right:8px}
main .experience-family-overview[open]>summary::before{transform:rotate(90deg)}
@media(max-width:600px){main .org-related button{width:100%}}
/* WebKit: fixed grid tracks avoid flex min-content overflow at 320px. */
@media(max-width:600px){
 nav.group-nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));min-width:0;max-width:100%;gap:4px}
 nav.group-nav>.nav-group,nav.group-nav>.nav-single{width:100%;min-width:0;max-width:100%;box-sizing:border-box}
 nav.group-nav>.nav-group>summary,nav.group-nav>.nav-single{min-width:0;max-width:100%;width:100%;box-sizing:border-box;overflow-wrap:anywhere;white-space:normal}
 nav.group-nav .nav-label{display:block;min-width:0;max-width:100%;overflow-wrap:anywhere;white-space:normal}
}
/* Bound navigation at the actual content width, not just viewport width. */
nav.group-nav{min-width:0;max-width:100%;flex-wrap:wrap}
nav.group-nav>.nav-group,nav.group-nav>.nav-single{flex:1 1 110px;min-width:0;max-width:100%;margin:0}
nav.group-nav>.nav-group>summary,nav.group-nav>.nav-single{width:100%;min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere}
nav.group-nav .nav-label{display:block;min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;text-align:center}
nav.group-nav .nav-group:not([open])>.nav-dropdown{display:none}
@media(max-width:600px){nav.group-nav .nav-chevron{display:none}}

.pageintro.settings-pageintro .head{gap:6px;flex-wrap:wrap}
.pageintro.settings-pageintro .head button{flex:0 0 auto;width:auto;min-width:44px;min-height:44px;padding:8px 14px}
@media(max-width:600px){
 .pageintro.settings-pageintro{display:flex;flex-direction:row;align-items:center;gap:8px;flex-wrap:wrap}
 .pageintro.settings-pageintro>div:first-child{flex:1 1 180px;min-width:0}
 .pageintro.settings-pageintro .head{flex:0 1 auto;width:auto;max-width:100%;margin-inline-start:auto}
}
.error.error-actionable,.offline-note.error-actionable{display:flex;align-items:center;gap:10px;justify-content:space-between}
:is(.error,.offline-note).error-actionable span{min-width:0;overflow-wrap:anywhere}
:is(.error,.offline-note).error-actionable button{flex:none;min-width:44px;min-height:44px;width:44px;padding:4px;border:0;background:transparent;color:inherit}


/* Explicit disclosure geometry avoids hidden content reserving space on WebKit rotation. */
.recipe-library-actions{height:auto;min-height:0;grid-auto-rows:max-content;align-content:start}
.recipe-library-actions>.recipe-import-card:not([open])>:not(summary),.kitchen-starters:not([open])>:not(summary){display:none!important}
.recipe-library-actions>.recipe-import-card:not([open]),.kitchen-starters:not([open]){height:auto;min-height:0;max-height:none;align-content:start}
.recipe-filterbar,.recipe-category-filter,[data-recipe-list]{min-width:0;height:auto}
@media (max-width:1100px) and (max-height:500px) and (pointer:coarse){
 header{padding-block:5px;min-height:0}
 .brand small{display:none}
 .recipe-library-actions>button,.recipe-import-card summary{min-height:44px}
}

/* Recipe rows: intrinsic block height only. Avoid nested grid/replaced-element
   percentage-height sizing in iOS WKWebView after device rotation. */
[data-recipe-list]{display:block;min-block-size:0;block-size:auto;max-block-size:none;min-inline-size:0}
[data-recipe-list]>.catalog-row.recipe-row{display:flex;flex-flow:row nowrap;align-items:center;justify-content:flex-start;gap:6px;min-block-size:0;block-size:auto;max-block-size:none;min-inline-size:0;padding:8px 0}
[data-recipe-list] .recipe-open-row{display:flex;flex-flow:row nowrap;align-items:center;justify-content:flex-start;flex:1 1 0;inline-size:0;min-inline-size:0;max-inline-size:100%;block-size:auto;min-block-size:0;max-block-size:none;gap:10px;padding:4px 2px}
[data-recipe-list] .recipe-thumb{--recipe-thumb-size:64px;display:flex;align-items:center;justify-content:center;position:relative;flex:0 0 var(--recipe-thumb-size);align-self:flex-start;inline-size:var(--recipe-thumb-size);block-size:var(--recipe-thumb-size);min-inline-size:var(--recipe-thumb-size);min-block-size:var(--recipe-thumb-size);max-inline-size:var(--recipe-thumb-size);max-block-size:var(--recipe-thumb-size);overflow:hidden}
[data-recipe-list] .recipe-thumb .recipe-photo{position:absolute;inset:0;display:block;inline-size:var(--recipe-thumb-size);block-size:var(--recipe-thumb-size);min-block-size:0;max-block-size:var(--recipe-thumb-size);max-inline-size:var(--recipe-thumb-size);aspect-ratio:auto;object-fit:cover}
[data-recipe-list] .recipe-row-copy{display:flex;flex-direction:column;justify-content:center;align-items:stretch;flex:1 1 0;min-inline-size:0;min-block-size:0;block-size:auto;max-block-size:none;gap:3px}
[data-recipe-list] .recipe-row-copy strong{display:block;white-space:normal;overflow-wrap:anywhere}
[data-recipe-list] .recipe-row-copy small{display:block}
[data-recipe-list] .recipe-row-favorite{flex:0 0 44px;align-self:center}
@media(min-width:900px){[data-recipe-list] .recipe-thumb{--recipe-thumb-size:76px}}
@media(max-width:600px){[data-recipe-list] .recipe-thumb{--recipe-thumb-size:56px}}
:host([data-mobile-layout=portrait]) [data-recipe-list] .recipe-thumb{--recipe-thumb-size:56px}

${PREMIUM_CSS}

.group-nav .nav-dropdown button{justify-content:flex-start;gap:10px}
.group-nav .nav-dropdown button>.nav-icon{width:20px;height:20px;flex:0 0 20px}
.group-nav .nav-dropdown button>span:not([aria-hidden]){flex:1;min-width:0;overflow-wrap:anywhere}
.group-nav .nav-dropdown button>span[aria-hidden]{flex:none;margin-inline-start:auto}
/* One disclosure indicator throughout the app, including compact menus. */
:host details>summary{list-style:none!important;cursor:pointer}
:host details>summary::-webkit-details-marker{display:none!important}
:host details>summary::marker{content:""}
:host details>summary::before,:host button[aria-expanded]:not([aria-haspopup="dialog"]):not([data-mobile-more])::after{
 content:""!important;display:inline-block!important;box-sizing:border-box!important;width:8px!important;height:8px!important;flex:0 0 8px!important;border:solid currentColor!important;border-width:0 2px 2px 0!important;transform:rotate(-45deg)!important;margin:0 8px 0 0!important;vertical-align:1px;color:var(--accent)!important;transition:transform 150ms ease
}
:host details[open]>summary::before,:host button[aria-expanded="true"]:not([aria-haspopup="dialog"]):not([data-mobile-more])::after{transform:rotate(45deg)!important}
:host .settings-group>summary{justify-content:flex-start;gap:8px}
:host .settings-group>summary>.settings-chevron{display:none!important}
/* Icon-only menus and the More sheet already communicate their purpose; no corner arrow. */
:host :is(.header-more,.recipe-tools,.task-options,.focused-row-actions)>summary::before,:host nav.group-nav>.nav-group>summary::before,:host button[data-mobile-more]::after{content:none!important;display:none!important;border:0!important;margin:0!important}
:host nav.group-nav>.nav-group>summary .nav-chevron{display:inline-block!important;width:10px;height:10px;margin-inline-start:4px;vertical-align:middle;flex:none;color:currentColor}
:host nav.group-nav>.nav-group[open]>summary .nav-chevron{transform:rotate(180deg)}
:host button[aria-expanded]:not([aria-haspopup="dialog"]):not([data-mobile-more])::after{margin:0 0 0 8px!important}
@media(prefers-reduced-motion:reduce){:host details>summary::before,:host button[aria-expanded]::after{transition:none!important}}
/* Collection configuration and diagnostic results. */
:host main .collection-settings{padding:10px 16px}
:host main .collection-disclosure>summary{gap:4px;font-size:15px;overflow-wrap:anywhere}
:host main .collection-state{margin-inline-start:auto;border-radius:999px;background:var(--soft);padding:3px 8px;color:var(--muted);font-size:12px;white-space:nowrap}
:host main .collection-body{display:grid;gap:12px;padding:8px 0 12px}
:host main .collection-disclosure:not([open])>.collection-body{display:none}
:host main .collection-body>p,:host main .collection-body>label{margin:0}
:host main .collection-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px;min-width:0}
:host main .collection-fields label{margin:0;min-width:0}
:host main .collection-fields select{width:100%;min-width:0;min-height:44px}
:host main .collection-actions{display:flex;flex-wrap:wrap;gap:12px;justify-content:flex-end;margin-top:4px}
:host main .collection-actions button{margin:0;min-height:44px;min-width:0;white-space:normal}
:host main .collection-result{display:grid;gap:8px;padding:12px;border:1px solid var(--line);border-radius:var(--radius-control);background:var(--soft);overflow-wrap:anywhere}
:host main .collection-result p{margin:0}
:host main .collection-preview>summary{min-height:44px;display:flex;align-items:center;font-weight:600}
:host main .collection-pickup{display:grid;gap:3px;border-top:1px solid var(--line);padding-block:8px}
@media(max-width:600px){:host main .collection-actions>button{flex:1 1 120px}}
`;

// Reads an appointment from pasted text (school mail, message). Local only, nothing is saved here.
// Returns {title,date,start,end,ambiguous}: date ISO, start/end 'HH:MM' or ''. ambiguous lists other dates found.
const MONTHS={jan:1,januar:1,january:1,feb:2,februar:2,february:2,'mär':3,mar:3,maerz:3,'märz':3,march:3,apr:4,april:4,mai:5,may:5,jun:6,juni:6,june:6,jul:7,juli:7,july:7,aug:8,august:8,sep:9,sept:9,september:9,okt:10,oct:10,oktober:10,october:10,nov:11,november:11,dez:12,dec:12,dezember:12,december:12};
export function parseAppointmentText(text,today){
 const src=String(text||'').slice(0,4000),base=parseUserDate(today)||new Date().toISOString().slice(0,10),year=Number(base.slice(0,4));
 const found=[];const push=(y,m,d,at)=>{const iso=parseUserDate(`${String(d)}.${String(m)}.${String(y)}`);if(iso&&!found.some(f=>f.iso===iso))found.push({iso,at})};
 const nextYear=(m,d)=>{const iso=parseUserDate(`${d}.${m}.${year}`);return iso&&iso<base?year+1:year};
 let m;const re1=/\b(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?!\d)/g;
 while((m=re1.exec(src))){const y=m[3]?(m[3].length===2?2000+Number(m[3]):Number(m[3])):nextYear(m[2],m[1]);push(y,m[2],m[1],m.index)}
 const re2=/\b(\d{4})-(\d{2})-(\d{2})\b/g;while((m=re2.exec(src)))push(m[1],m[2],m[3],m.index);
 const re3=/\b(\d{1,2})\.?\s+([A-Za-zÄÖÜäöü]{3,9})\.?(?:\s+(\d{4}))?/g;while((m=re3.exec(src))){const mo=MONTHS[m[2].toLowerCase()];if(mo)push(m[3]?Number(m[3]):nextYear(mo,m[1]),mo,m[1],m.index)}
 const re4=/\b([A-Za-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?,?(?:\s+(\d{4}))?/g;while((m=re4.exec(src))){const mo=MONTHS[m[1].toLowerCase()];if(mo)push(m[3]?Number(m[3]):nextYear(mo,m[2]),mo,m[2],m.index)}
 found.sort((a,b)=>a.at-b.at);
 const DATES=[/\b\d{1,2}\.\d{1,2}\.(?:\d{2,4})?(?!\d)/g,/\b\d{4}-\d{2}-\d{2}\b/g,/\b\d{1,2}\.?\s+[A-Za-zÄÖÜäöü]{3,9}\.?(?:\s+\d{4})?/g,/\b[A-Za-z]{3,9}\s+\d{1,2}(?:st|nd|rd|th)?,?(?:\s+\d{4})?/g];
 const strip=x=>DATES.reduce((v,r)=>v.replace(r,w=>/\d/.test(w)&&(r!==DATES[2]&&r!==DATES[3]||MONTHS[(w.match(/[A-Za-zÄÖÜäöü]{3,9}/)||[''])[0].toLowerCase()])?' ':w),x);const rest=strip(src);
 const clock=(h,mi,ap)=>{h=Number(h);mi=Number(mi||0);if(ap){const pm=/p/i.test(ap);if(h===12)h=pm?12:0;else if(pm)h+=12}return h<24&&mi<60?String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0'):''};
 let start='',end='';const range=/\b(\d{1,2})(?:[:.](\d{2}))?\s*(?:Uhr\s*)?(?:-|–|bis|to)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(Uhr|am|pm)?/i.exec(rest);
 if(range&&(range[2]||range[4]||range[5])){const ap=/am|pm/i.test(range[5]||'')?range[5]:'';start=clock(range[1],range[2],ap);end=clock(range[3],range[4],ap)}
 if(!start){const t=/\b(\d{1,2})[:.](\d{2})\s*(am|pm|Uhr)?\b|\b(\d{1,2})\s*(Uhr|am|pm)\b/i.exec(rest);if(t)start=t[1]?clock(t[1],t[2],/am|pm/i.test(t[3]||'')?t[3]:''):clock(t[4],0,/am|pm/i.test(t[5])?t[5]:'')}
 const first=src.split(/\r?\n/).map(x=>x.trim()).find(x=>x&&!/^(hallo|hi|liebe|lieber|dear|sehr geehrte)/i.test(x))||'';
 const title=strip(first).replace(/\b\d{1,2}([:.]\d{2})?\s*(-|–|bis|to)\s*\d{1,2}([:.]\d{2})?\s*(Uhr|am|pm)\b/gi,' ').replace(/\b\d{1,2}(?:[:.]\d{2}\s*(?:Uhr|am|pm)?|\s*(?:Uhr|am|pm))(?![\w])/gi,' ').replace(/\b(am|on|um|at|von|from|bis|ab)\b(?=\s*(,|$|\s{2,}|\s*(am|um|von|bis)\b))/gi,' ').replace(/\s+/g,' ').replace(/\s+,/g,',').replace(/^[\s,:;–-]+|[\s,:;–-]+$/g,'').replace(/\s+(am|on|um|at|von|from)$/i,'').slice(0,120);
 return {title,date:found[0]?.iso||'',start,end,ambiguous:found.slice(1).map(f=>f.iso)};
}

// Both language panels and the offline demonstration use the same progress views.
const progressTitles=[
 [1,'Alltagsstarter','Getting Started'],[3,'Routinenprofi','Routine Pro'],
 [6,'Organisationstalent','Organiser'],[10,'Haushaltsheld','Household Hero'],
 [20,'Alltagsmeister','Everyday Expert'],[50,'Haushaltslegende','Household Legend']
];
const progressEscape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const seriesOptions=t=>[['daily',t('Täglich','Daily')],['weekly',t('Wöchentlich','Weekly')],['monthly',t('Monatlich','Monthly')]];
export function progressSettings(cfg,t){
 const field=(key,label,min,max,value)=>`<label>${label}<input type="number" min="${min}" max="${max}" data-pref="${key}" value="${Number(cfg[key]??value)}"></label>`;
 const check=(key,label)=>`<label class="checkline"><input type="checkbox" data-pref="${key}" ${cfg[key]!==false?'checked':''}> ${label}</label>`;
 const mode=cfg.challenges_enabled?cfg.progress_mode||'motivation':'off';
 // Rules most households never touch stay folded.
 const part=(key,title,html)=>`<details class="settings-part" data-part="${key}"><summary>${title}</summary><div>${html}</div></details>`;
 return `<fieldset class="progress-settings"><legend>${t('Fortschritt','Progress')}</legend>
 <label>${t('Modus','Mode')}<select data-pref="progress_mode" data-progress-mode>
 ${[['off',t('Aus','Off')],['minimal','Minimal'],['motivation','Motivation'],['family',t('Familienspiel','Family Game')]].map(([key,title])=>`<option value="${key}" ${mode===key?'selected':''}>${title}</option>`).join('')}</select></label>
 ${mode==='family'?`<label class="checkline"><input type="checkbox" data-pref="progress_ha" ${cfg.progress_ha?'checked':''}> ${t('Haushaltslevel und Hubits mit Home Assistant teilen. Im Verlauf sichtbar.','Share household level and Hubits with Home Assistant. Visible in history.')}</label>`:''}
 ${['motivation','family'].includes(mode)?check('progress_badges',t('Erfolge und Abzeichen anzeigen','Show milestones and badges'))+
 check('progress_missions',t('Missionen und Zielvorschläge aktivieren','Enable missions and goal suggestions'))+
 (mode==='family'?check('progress_seasons',t('Saisonale Vorschläge ermöglichen','Allow seasonal suggestions'))+
 `<details><summary>${t('Saisonale Ereignisse auswählen','Choose Seasonal Events')}</summary>${[['newyear',t('Jahresstart','New year')],['spring',t('Frühjahrsputz','Spring clean')],['easter',t('Ostern','Easter')],['summer',t('Sommer','Summer')],['autumn',t('Herbst','Autumn')],['halloween','Halloween'],['advent',t('Advent','Advent')],['christmas',t('Weihnachten','Christmas')],['yearend',t('Jahresabschluss','Year end')]].map(([key,title])=>`<label class="checkline"><input type="checkbox" data-season-id="${key}" ${!cfg.season_ids||cfg.season_ids.includes(key)?'checked':''}>${title}</label>`).join('')}</details>`:'')+
 check('progress_compare',t('Freiwilligen Vergleich unter Erwachsenen ermöglichen','Allow voluntary adult comparisons'))+
 check('streak_enabled',t('Erfolgsserien anzeigen','Show streaks'))+
 (cfg.streak_enabled!==false?`<label>${t('Häufigkeit','Frequency')}<select data-pref="streak_frequency">${seriesOptions(t).map(([k,label])=>`<option value="${k}" ${(cfg.streak_frequency||'weekly')===k?'selected':''}>${label}</option>`).join('')}</select></label>`+field('streak_target',t('Aufgaben je Zeitraum für die Serie','Tasks per period for a streak'),1,100,1):'')+
 part('levels',t('Stufen anpassen','Adjust Levels'),field('level_step',t('Hubits für Stufe 2','Hubits for level 2'),10,10000,100)+field('level_growth',t('Zusätzliche Hubits je weiterer Stufe','Extra Hubits per subsequent level'),0,1000,0)+
 `<small>${t('0 = gleichbleibende Stufen. Die Kurve gilt für alle gespeicherten Hubits und kann die angezeigte Stufe verändern, ohne Hubits abzuziehen.','0 = constant level costs. The curve applies to all saved Hubits and may change the displayed level without deducting Hubits.')}</small>`+
 `<details><summary>${t('Stufentitel anpassen','Customise Level Titles')}</summary>${(cfg.level_titles||progressTitles).map(([at,de,en],i)=>`<label>${t('Alltagslevel','Everyday Level')}<input type="number" min="${i===0?1:2}" max="1000000" ${i===0?'readonly':''} data-level-title="${i}" data-title-field="0" value="${at}"></label><label>Deutsch<input maxlength="60" required data-level-title="${i}" data-title-field="1" value="${progressEscape(de)}"></label><label>English<input maxlength="60" required data-level-title="${i}" data-title-field="2" value="${progressEscape(en)}"></label>`).join('')}</details>`)+
 part('rules',t('Wie Hubits gezählt werden','How Hubits Are Counted'),check('xp_weighted',t('1 Hubit je angefangene 5 Minuten statt fester Vergabe','1 Hubit per started 5 minutes instead of fixed scoring'))+
 field('xp_fixed',t('Hubits pro Aufgabe (feste Vergabe)','Hubits per task (fixed scoring)'),1,1000,1)+
 ['xp_pool','xp_priority','xp_substitute','xp_difficulty','xp_responsibility'].map((k,i)=>`<label class="checkline"><input type="checkbox" data-pref="${k}" ${cfg[k]?'checked':''}>${[t('Zeit pro Person und Tag vor dem Runden bündeln','Combine time per person and day before rounding'),t('Bei hoher Priorität 25 % mehr Zeit anrechnen','Count 25% extra time for high priority'),t('Bei Vertretung 25 % mehr Zeit anrechnen','Count 25% extra time for substitutions'),t('Vereinbarte Schwierigkeit bei Aufgaben berücksichtigen','Include agreed task difficulty'),t('Vereinbarte Verantwortung bei Aufgaben berücksichtigen','Include agreed task responsibility')][i]}</label>`).join('')+
 `<small>${t('Diese Regeln gelten nur bei zeitbasierter Wertung. Zuschläge addieren sich.','These rules apply only to time-based scoring. Bonuses add up.')}</small>`)+
 part('bonus',t('Bonus-Hubits','Bonus Hubits'),field('weekly_bonus',t('Hubits für ein erreichtes Wochenziel (0 = aus)','Hubits for reaching a weekly goal (0 = off)'),0,1000,0)+
 field('series_bonus',t('Hubits für eine Erfolgsserie (0 = aus)','Hubits for a streak milestone (0 = off)'),0,1000,0)+
 field('series_bonus_every',t('Erfolgreiche Zeiträume pro Serienbonus','Successful periods per streak bonus'),1,52,7)+
 `<small>${t('Boni zählen nur als Hubits. Pro Person und Kalenderwoche gibt es höchstens einen Wochenziel- und einen Serienbonus.','Bonuses count only as Hubits. Each person can earn at most one weekly-goal and one streak bonus per calendar week.')}</small>`):''}
 </fieldset>`;
}
const profileIcons={
 house:['Haus','House','M4 10 12 3 20 10v10h-6v-6h-4v6H4z'],
 leaf:['Blatt','Leaf','M4 17C2 5 13 6 20 3c1 12-4 19-14 16M3 21l12-12'],
 mountain:['Berg','Mountain','M2 20 10 4l5 9 2-4 5 11z M7 10l3 2 3-2'],
 star:['Stern','Star','m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'],
 crown:['Krone','Crown','M3 6l5 5 4-8 4 8 5-5-2 11H5z M6 21h12'],
 compass:['Kompass','Compass','M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20 M16 8l-2 6-6 2 2-6z']
};
export function progressAvatarPath(id){return Object.hasOwn(profileIcons,id)?profileIcons[id][2]:null;}
function activityReceipts(profile,t,format){
 if(!profile.receipts?.length)return '';
 return `<details><summary>${t('Gutschriften je Aufgabe','Credits by Task')}</summary>
 <p>${t('Bis zu 100 Einträge aus gespeicherten Wochen. Gebündelte Zeit wird pro Tag gemeinsam gerundet.','Up to 100 entries from saved weeks. Pooled time is rounded once per day.')}</p>
 ${profile.receipts.map(row=>`<p>${String(row.name).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}<br><small>${format(row.day)} · ${row.xp} Hubits · ${row.points} ${t('Belohnungspunkte','reward points')}${row.pooled?t(' · gebündelt',' · pooled'):row.legacy?t(' · Altbestand',' · legacy'):''}</small></p>`).join('')}</details>`;
}
const badgeText=(b,t)=>progressEscape(badgeTitle(b,t));
/** Badges side by side: the pin, its name and when it was earned or how far it is. */
function badgeShelf(list,t,format,cls=''){
 return `<ul class="badge-shelf${cls}">${list.map(b=>`<li data-badge="${progressEscape(b.id)}">${badgeArt(b)}<strong>${badgeText(b,t)}</strong><small>${badgeEarned(b)?b.date?format(b.date):t('Erreicht','Earned'):b.current+' / '+b.target}</small></li>`).join('')}</ul>`;
}
/** What everybody sees at once: the latest badges and the ones that are close. */
function badgeOverview(all,t,format){
 const earned=earnedBadges(all),next=nextBadges(all);
 return `${earned.length?`<h3 class="badge-heading">${t('Zuletzt erreicht','Latest Badges')}</h3>${badgeShelf(earned.slice(0,6),t,format)}`:''}${next.length?`<h3 class="badge-heading">${t('Als Nächstes','Up Next')}</h3>${badgeShelf(next,t,format)}`:''}`;
}
const badgesOff=profile=>profile.options?.badges===false||profile.badges_enabled===false;
function badgeCatalog(profile,t,format){
 const all=profile.catalog||[];
 if(!all.length||badgesOff(profile))return '';
 const rarity=[t('Gewöhnlich','Common'),t('Ungewöhnlich','Uncommon'),t('Selten','Rare'),t('Episch','Epic'),t('Legendär','Legendary')];
 const categories={tasks:t('Aufgaben','Tasks'),family:t('Zusammenarbeit','Cooperation'),home:t('Haushalt','Home')};
 return `<details><summary>${t('Alle Abzeichen','All Badges')} · ${all.filter(b=>b.unlocked).length} / ${all.length}</summary>
 <p>${t('Grundlage sind gespeicherte Aufgaben und Wochen. Ein Datum erscheint nur bei eindeutigem Nachweis.','Based on recorded tasks and weeks. Dates appear only when supported by records.')}</p>
 ${Object.entries(categories).map(([key,title])=>{
  const items=all.filter(b=>b.category===key);
  if(!items.length)return '';
  return `<h3>${title} · ${items.filter(b=>b.unlocked).length} / ${items.length}</h3>
   <ul class="milestone-grid">${items.map(b=>`<li>${badgeArt(b)}
    <div><strong>${badgeText(b,t)}</strong>${badgeReason(b,t)?`
    <small>${progressEscape(badgeReason(b,t))}</small>`:''}
    <small>${rarity[b.rarity]} · ${b.shared?t('Gemeinsam','Shared'):t('Persönlich','Personal')}</small>
    <small>${b.unlocked?t('Erreicht','Earned')+(b.date?' · '+format(b.date):''):b.current+' / '+b.target}</small></div>
   </li>`).join('')}</ul>`;
 }).join('')}</details>`;
}
export function progressDetails(profile,t,format,shared=false,member=null){
 if(!profile)return '';
 const {level,series,completed,history=[],options={}}=profile;
 const avatar=member?.avatar,featured=!shared&&!badgesOff(profile)&&(profile.catalog||[]).find(b=>b.unlocked&&b.id===options.featured);
 const frame=['sage','blue','gold','berry','aurora'].includes(options.frame)&&(!profile.frames||profile.frames.includes(options.frame))?options.frame:'none';
 const icon=profile.icons?.includes(options.icon)&&Object.hasOwn(profileIcons,options.icon)&&profileIcons[options.icon];
 const portrait=icon?`<svg class="progress-photo" data-frame="${frame}" width="56" height="56" role="img" aria-label="${t(icon[0],icon[1])}" viewBox="-6 -6 36 36" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icon[2]}"/></svg>`:options.picture!==false&&avatar&&/^[A-Za-z0-9+/]+=*$/.test(avatar)?`<img class="progress-photo" data-frame="${frame}" src="data:image/png;base64,${avatar}" width="56" height="56" alt="">`:'';
 const [de,en]=profile.title||(progressTitles.filter(([at])=>at<=level).at(-1)||progressTitles[0]).slice(1);
 const thresholds=[1,5,10,50,100,250,500,1000],next=thresholds.find(n=>n>completed);
 return `<section class="progress-detail${shared?'':' progress-milestones'}"><div class="pd-head">${portrait}${featured?badgeArt(featured):''}<div><h2>${shared?t('Unser Haushalt','Our Household'):profile.title?t('Meilensteine & Verlauf','Milestones & History'):progressEscape(t(de,en))}</h2>${featured?`<small class="badge-featured">${t('Hervorgehoben','Featured')}: ${badgeText(featured,t)}</small>`:''}</div></div>
 ${!shared&&(options.badges===false||profile.badges_enabled===false)?'':shared?`<strong>${t('Alltagslevel','Everyday Level')} ${level} · ${profile.xp} Hubits</strong><progress aria-label="${t('Teamfortschritt','Team Progress')}" max="${profile.next_level_xp}" value="${profile.level_xp}"></progress>`:
 `<div class="pd-stats">${next?`<div class="pd-stat"><small>${t('Nächster Erfolg','Next milestone')}</small><span class="pd-value">${completed} / ${next}</span><small>${t('erledigte Aufgaben','tasks done')}</small></div>`:''}${series?`<div class="pd-stat"><small>${t('Erfolgsserie','Streak')} · ${((seriesOptions(t).find(([key])=>key===(series.frequency||'weekly'))||[])[1])}</small><span class="pd-value">${series.current}</span><small>${t('Bestwert','Best')}: ${series.best} · ${t('Ziel je Zeitraum','Goal per Period')}: ${series.target}</small></div>`:''}</div>${profile.catalog?.length?badgeOverview(profile.catalog,t,format):''}`}
 ${shared||options.badges===false||profile.badges_enabled===false?'':'<div class="pd-list">'}
 ${badgeCatalog(profile,t,format)}
 ${activityReceipts(profile,t,format)}
 ${series&&(shared||options.badges===false||profile.badges_enabled===false)?`<p>${((seriesOptions(t).find(([key])=>key===(series.frequency||'weekly'))||[])[1])} · ${series.current} · ${t('Bestwert','Best')} ${series.best}</p><small>${t('Aufgaben je Zeitraum','Tasks per period')} · ${series.target}</small>`:''}
 ${profile.routine_series?.length?`<details><summary>${t('Routinenserien','Routine Streaks')}</summary><p>${t('Nur gespeicherte Wochen mit eingeplanten Aufgaben zählen. Abwesenheiten und ungeplante Wochen bleiben neutral.','Only recorded weeks with scheduled occurrences count. Absences and unscheduled weeks are neutral.')}</p>${profile.routine_series.map(r=>`<p>${String(r.title).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}<br><small>${t('Aktuell','Current')} ${r.current} · ${t('Bestwert','Best')} ${r.best} · ${t('Erfasst','Recorded')} ${r.recorded}</small></p>`).join('')}</details>`:''}
 ${shared&&profile.badges?.length?`<details><summary>${t('Gemeinsame Erfolge','Shared Achievements')}</summary>${badgeShelf(profile.badges,t,format,' is-all')}</details>`:''}
 ${profile.bonuses?.length?`<details><summary>${t('Hubits-Boni','Hubits Bonuses')}</summary>${profile.bonuses.map(r=>`<p>${format(r.day)} · ${r.kind==='weekly'?t('Wochenziel','Weekly Goal'):t('Erfolgsserie','Streak')} · ${r.active?'+'+r.amount+' Hubits':t('Korrigiert','Corrected')}</p>`).join('')}</details>`:''}
 ${history.length?`<details><summary>${t('Mein Verlauf','My History')}</summary>${history.slice().reverse().map(w=>`<p>${format(w.week)}<br><small>${w.xp} Hubits · ${t('Alltagslevel','Everyday Level')} ${w.level} · ${w.points} ${t('Belohnungspunkte','reward points')}</small></p>`).join('')}</details>`:''}${shared||options.badges===false||profile.badges_enabled===false?'':'</div>'}</section>`;
}

export function personalProgressSettings(panel,t){
 const options=panel.data.challenges?.profile?.options;
 if(!options||panel.demoActive||!panel.data.self_person)return '';
 const toggle=(key,title,on=true)=>`<label class="checkline"><input type="checkbox" data-progress-option="${key}" ${(options[key]??on)?'checked':''}>${title}</label>`;
 return `<details class="progress-detail" data-progress-settings><summary>${t('Mein Profil anpassen','Customise My Profile')}</summary><div class="progress-settings profile-groups">
 <fieldset class="profile-group"><legend>${t('Mitmachen','Taking Part')}</legend>
 ${toggle('participating',t('Für erledigte Aufgaben Hubits und Punkte sammeln','Earn Hubits and points from tasks'))}
 ${panel.data.challenges.mode!=='minimal'&&panel.data.challenges.features?.compare!==false?toggle('compare',t('Meinen Namen und Wochenziel in Prozent mit teilnehmenden Erwachsenen teilen','Share my name and weekly goal percentage with participating adults'),false):''}
 ${panel.data.challenges.mode!=='minimal'&&panel.data.challenges.features?.missions!==false?toggle('suggestions',t('Wochenziele aus offenen Aufgaben vorschlagen','Suggest weekly goals from open tasks'),false):''}
 ${panel.data.challenges.mode==='family'&&panel.data.challenges.features?.seasons!==false&&panel.data.challenges.features?.missions!==false?toggle('seasonal',t('Saisonale Missionen vorschlagen','Suggest seasonal missions'),false)+toggle('celebrations',t('Ostern, Halloween, Advent und Weihnachten einbeziehen','Include Easter, Halloween, Advent and Christmas'),false):''}</fieldset>
 <fieldset class="profile-group"><legend>${t('Meldungen','Notifications')}</legend>
 ${toggle('feedback',t('Meilensteine in der App melden','Show milestones in the app'),false)}
 ${toggle('success_push',t('Erfolge über meinen eingerichteten Erinnerungsdienst melden','Send achievements through my configured reminder service'),false)}
 ${toggle('weekly_only',t('Höchstens einmal pro Kalenderwoche und Sitzung','At most once per calendar week and session'),false)}
 ${toggle('feedback_quiet',t('Erfolgsmeldungen in der Ruhezeit ausblenden','Hide milestone feedback during quiet hours'),false)}
 ${panel.data.challenges.mode==='family'&&panel.data.preferences?.progress_ha?toggle('automation_events',t('Ereignisse ohne Namen in Home Assistant auslösen. Zeitpunkt und Art sind für andere sichtbar.','Send unnamed events to Home Assistant. Others can see the time and type.'),false):''}
 <div class="profile-group-fields"><label>${t('Ruhezeit ab','Quiet hours from')}<input type="time" required pattern="([01][0-9]|2[0-3]):[0-5][0-9]" data-progress-option="feedback_start" value="${options.feedback_start||'22:00'}"></label>
 <label>${t('Ruhezeit bis','Quiet hours until')}<input type="time" required pattern="([01][0-9]|2[0-3]):[0-5][0-9]" data-progress-option="feedback_end" value="${options.feedback_end||'07:00'}"></label></div></fieldset>
 <fieldset class="profile-group"><legend>${t('Meine Serie','My Streak')}</legend>
 ${toggle('show_series',t('Meine Serie anzeigen','Show my streak'))}
 ${toggle('grace',t('Nach vier erfolgreichen Zeiträumen eine Lücke überbrücken','Allow one gap after four successful periods'),false)}
 ${toggle('pause_week',t('Diese Woche für die Serie pausieren','Pause my streak this week'),false)}
 <div class="profile-group-fields"><label>${t('Häufigkeit meiner Serie','My streak frequency')}<select data-progress-option="series_frequency">${[['inherit',t('Haushaltseinstellung','Household default')],...seriesOptions(t)].map(([key,title])=>`<option value="${key}" ${key===(options.series_frequency||'inherit')?'selected':''}>${title}</option>`).join('')}</select></label>
 <label>${t('Meine Aufgaben je Zeitraum (0 übernimmt den Haushaltswert)','My tasks per period (0 uses the household default)')}<input type="number" min="0" max="100" required data-progress-option="weekly_target" value="${Number(options.weekly_target||0)}"></label></div></fieldset>
 <fieldset class="profile-group"><legend>${t('Aussehen','Appearance')}</legend>
 ${toggle('picture',t('Mein Profilbild zeigen','Show my profile photo'))}
 ${panel.data.challenges.features?.badges!==false?toggle('badges',t('Aufgabenabzeichen anzeigen','Show task badges')):''}
 <button type="button" data-tick-settings>${t('Beim Abhaken','When Ticking Off')}</button>
 <div class="profile-group-fields">${panel.data.challenges.profile.icons?.length?`<label>${t('Freigeschaltete Profilbilder','Unlocked avatars')}<select data-progress-option="icon"><option value="photo">${t('Mein Foto','My Photo')}</option>${panel.data.challenges.profile.icons.filter(k=>Object.hasOwn(profileIcons,k)).map(k=>`<option value="${k}" ${options.icon===k?'selected':''}>${t(...profileIcons[k])}</option>`).join('')}</select></label>`:''}
 ${panel.data.challenges.profile.catalog?.some(b=>b.unlocked)?`<label>${t('Erfolg im Profil hervorheben','Feature an achievement')}<select data-progress-option="featured"><option value="">${t('Keinen','None')}</option>${panel.data.challenges.profile.catalog.filter(b=>b.unlocked).map(b=>`<option value="${b.id}" ${options.featured===b.id?'selected':''}>${badgeText(b,t)}</option>`).join('')}</select></label>`:''}
 <label>${t('Profilrahmen','Profile frame')}<select data-progress-option="frame">${[['none',t('Ohne','None')],['sage',t('Salbei','Sage')],['blue',t('Blau','Blue')],['gold','Gold'],['berry',t('Beere','Berry')],...(panel.data.challenges.profile.frames?.includes('aurora')?[['aurora',t('Polarlicht','Aurora')]]:[])].map(([key,title])=>`<option value="${key}" ${key===options.frame?'selected':''}>${title}</option>`).join('')}</select></label></div></fieldset>
 </div><div class="form-action-row"><button data-action="progress-mission" data-op="discard">${t('Verwerfen','Discard')}</button><button data-action="progress-mission" data-op="profile" class="active">${t('Speichern','Save')}</button></div><p role="status" data-profile-message></p></details>`;
}
export function missionPanel(panel,t,esc,format){
 const d=panel.data;
 if(!d.self_person||!Array.isArray(d.challenges?.missions)||d.challenges.features?.missions===false||panel.demoActive)return '';
 const admin=panel.hass?.user?.is_admin&&d.settings_unlocked;
 const seasonal=d.challenges.seasonal;
 const titles={newyear:t('Ordnung zum Jahresstart','Fresh start in January'),spring:t('Frühjahrsputz','Spring clean'),summer:t('Sommer vorbereiten','Get ready for summer'),autumn:t('Herbstvorbereitung','Prepare for autumn'),yearend:t('Jahresabschluss','Year-end tidy-up'),halloween:t('Halloween vorbereiten','Get ready for Halloween'),advent:t('Advent vorbereiten','Prepare for Advent'),christmas:t('Weihnachten vorbereiten','Get ready for Christmas'),easter:t('Ostern vorbereiten','Get ready for Easter')};
 const suggestion=seasonal&&titles[seasonal.id]&&!d.challenges.missions.some(m=>m.title===titles[seasonal.id]&&m.end===seasonal.end);
 const labels={accept:t('Annehmen','Accept'),decline:t('Ablehnen','Decline'),pause:t('Pausieren','Pause'),resume:t('Fortsetzen','Resume'),cancel:t('Beenden','End'),repeat:t('Erneut starten','Repeat Mission'),create:t('Starten','Start')};
 const states={active:t('Aktiv','Active'),paused:t('Pausiert','Paused'),ended:t('Beendet','Ended'),cancelled:t('Beendet','Ended'),completed:t('Geschafft','Completed'),declined:t('Abgelehnt','Declined'),proposed:t('Einladung','Invitation'),waiting:t('Auf Zusagen warten','Waiting for replies')};
 const action=(op,id='')=>`<button type="button" data-action="progress-mission" data-op="${op}" data-id="${esc(id)}">${labels[op]}</button>`;
 const metrics={rooms:t('Vollständig erledigte Raumwochen','Completed Room Weeks'),team_goals:t('Gemeinsame erreichte Wochenziele','Shared Weekly Goals Reached'),morning:t('Morgenroutinen','Morning Routines'),evening:t('Abendroutinen','Evening Routines'),cooking:t('Kochaktivitäten','Cooking Activities'),inventory:t('Bestätigte Vorratsinventuren','Confirmed Stock Reviews'),projects:t('Abgeschlossene Projekte','Completed Projects'),leftovers:t('Tage mit eingeplanten Resten','Days with planned leftovers'),leftover_use:t('Bestätigte Restetage','Confirmed leftover days'),weekly_menu:t('Geplante Wochenmenüs','Planned weekly menus'),shopping:t('Tage mit abgeschlossener Einkaufsliste','Days with a completed shopping list'),tasks:t('Aufgaben','Tasks'),priority:t('Aufgaben mit hoher Priorität','High-priority tasks'),substitute:t('Vertretungen','Substitutions'),recipes:t('Erstmals gekochte Rezepte','Recipes cooked for the first time'),menu:t('Tage mit Essensplan','Days with meal plans'),stock:t('Tage mit Vorratsverbrauch','Days using pantry stock'),maintenance:t('Wartungen','Maintenance jobs')};
 const missionTypes=['tasks','priority','substitute','morning','evening',...(d.challenges.goal_types||[])].filter(k=>Object.hasOwn(metrics,k));
 const periods={daily:t('Tag','Day'),weekly:t('Woche','Week'),monthly:t('Monat','Month'),seasonal:t('Saison','Season'),custom:t('Individuell','Custom')};
 const plan=d.challenges.suggestion;
 const replaceable=d.challenges.missions.filter(m=>!m.organizer_only&&!m.shared&&['active','paused'].includes(m.status));
 const missions=d.challenges.missions.map(m=>{
  const controls=m.organizer_only&&!admin?[]:{waiting:['cancel'],proposed:['accept','decline'],active:['pause','cancel'],paused:['resume','cancel'],completed:m.repeatable&&!m.repeated&&(admin||!m.shared&&!m.bonus_xp&&!m.bonus_points)?['repeat']:[]}[m.status]||[];
  return `<article class="challenge-goal"><div class="head"><strong>${esc(m.title)}</strong><small>${states[m.status]||''}</small></div>
  <small>${metrics[m.metric]||metrics.tasks} · ${format(m.start)} – ${format(m.end)} · ${m.current} / ${m.target}</small>
  ${panel.goalProgress(m.current,m.target,m.title)}
  ${m.badge&&m.status==='completed'&&d.challenges.profile?.options?.badges!==false?`<strong>✓ ${esc(m.badge)}</strong>`:''}
  ${m.reward?`<p>${t('Vereinbarte Belohnung','Agreed reward')} · ${esc(m.reward)}</p>`:''}
  ${m.description?`<p>${esc(m.description)}</p>`:''}
  ${m.bonus_xp||m.bonus_points?`<small>${t('Bonus insgesamt','Total bonus')}: ${m.bonus_xp||0} Hubits · ${m.bonus_points||0} ${t('Belohnungspunkte','reward points')}${m.completed_on?' · '+format(m.completed_on):''}</small>`:''}
  ${m.award_history?.length?`<details><summary>${t('Erfolgsverlauf','Achievement History')}</summary>${m.award_history.map(x=>`<p>${format(x.date)} · ${x.earned?t('Erreicht','Earned'):t('Korrigiert','Corrected')}</p>`).join('')}</details>`:''}
  <div class="row">${controls.filter(op=>admin||!m.shared||!['pause','resume'].includes(op)).map(op=>action(op,m.id)).join('')}</div></article>`;
 }).join('');
 const open=(d.rows||[]).filter(r=>r.person===d.self_person&&!r.done&&!r.skipped&&r.date>=d.today);
 const date=new Date(d.today+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+(7-date.getUTCDay())%7);
 const end=date.toISOString().slice(0,10);
 return `<section class="progress-detail"><h2>${t('Missionen','Missions')}</h2>${missions||`<p>${t('Wähle ein Ziel, das in deine Woche passt.','Pick a goal that fits your week.')}</p>`}
 ${plan?`<button type="button" data-action="progress-mission" data-op="suggest" data-id="${esc(metrics[plan.metric])}">${plan.scope==='household'?t('Haushaltsvorschlag','Household Suggestion'):t('Vorschlag für diese Woche','Suggested This Week')} · ${metrics[plan.metric]} · ${plan.target}</button>`:''}
 ${suggestion?`<button type="button" data-action="progress-mission" data-op="season" data-id="${esc(titles[seasonal.id])}">${t('Vorschlag','Suggestion')} · ${esc(titles[seasonal.id])}</button>`:''}
 <details data-mission-editor><summary>${t('Neue Mission','New Mission')}</summary><div class="progress-settings">
 <label>${t('Name','Name')}<input data-mission="title" maxlength="80" required value="${t('Mein Wochenziel','My Weekly Goal')}"></label>
 <label>${t('Zeitraum','Period')}<select data-mission="period">${Object.entries(periods).map(([k,v])=>`<option value="${k}" ${k==='custom'?'selected':''}>${v}</option>`).join('')}</select></label>
 <label>${t('Ziel','Goal')}<select data-mission="metric">${missionTypes.map(k=>`<option value="${k}">${metrics[k]}</option>`).join('')}</select></label>
 <label>${t('Anzahl','Count')}<input data-mission="target" type="number" min="1" max="1000" required value="${Math.max(1,Math.min(5,open.length))}"></label>
 <label>${t('Von','From')}<input type="date" data-mission="start" min="${esc(d.today)}" value="${esc(d.today)}" required></label>
 <label>${t('Bis','Until')}<input type="date" data-mission="end" min="${esc(d.today)}" value="${end}" required></label>
 <label>${t('Raum','Room')}<select data-mission="room"><option value="">${t('Alle','All')}</option>${(d.rooms||[]).map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label>
 ${replaceable.length?`<label>${t('Persönliche Mission ersetzen','Replace personal mission')}<select data-mission="replace"><option value="">${t('Keine ersetzen','Keep all')}</option>${replaceable.map(m=>`<option value="${esc(m.id)}">${esc(m.title)} · ${format(m.end)}</option>`).join('')}</select></label>`:''}
 <label>${t('Eigenes Abzeichen bei Erfolg','Custom badge on completion')}<input data-mission="badge" maxlength="60"></label>
 <label>${t('Beschreibung des Erfolgs (optional)','Achievement description (optional)')}<input data-mission="description" maxlength="250"></label>
 <label>${t('Seltenheit','Rarity')}<select data-mission="rarity">${[t('Gewöhnlich','Common'),t('Ungewöhnlich','Uncommon'),t('Selten','Rare'),t('Episch','Epic'),t('Legendär','Legendary')].map((r,i)=>`<option value="${i}" ${i===2?'selected':''}>${r}</option>`).join('')}</select></label>
 <label class="checkline"><input type="checkbox" data-mission="hidden">${t('Abzeichen erst bei Erfolg zeigen','Reveal badge on completion')}</label>
 <label class="checkline"><input type="checkbox" data-mission="repeatable">${t('Nach Abschluss erneut startbar','Can be repeated after completion')}</label>
 <label>${t('Belohnung nach Absprache','Agreed reward')}<input data-mission="reward" maxlength="120"></label>
 ${admin?`<label>${t('Hubits-Bonus insgesamt','Total Hubits bonus')}<input data-mission="bonus_xp" type="number" min="0" max="1000" value="0" required></label>${d.preferences?.rewards_enabled?`<label>${t('Belohnungspunkte insgesamt','Total reward points')}<input data-mission="bonus_points" type="number" min="0" max="1000" value="0" required></label>`:''}<small>${t('Gemeinsame Boni werden unter den bestätigten Teilnehmenden aufgeteilt.','Shared bonuses are divided among confirmed participants.')}</small>`:''}
 ${admin?`<label class="checkline"><input type="checkbox" data-include-self checked>${t('Ich nehme teil','I am participating')}</label>`:''}
 ${admin?(d.people||[]).filter(p=>p.id!==d.self_person).map(p=>`<label class="checkline"><input type="checkbox" data-invite value="${esc(p.id)}">${esc(p.name)}</label>`).join(''):''}
 </div>${missionTypes.length>3?`<p>${t('Küche, Einkauf, Vorräte und Wartung zählen dokumentierte Aktivitäten des Haushalts ohne Raumfilter.','Kitchen, shopping, pantry and maintenance use recorded household activity without a room filter.')}</p>`:''}<p>${t('Bis zu 366 Tage. Tag, Woche und Monat haben entsprechend kürzere Grenzen. Pausen gelten für ganze Tage. Gemeinsame Missionen starten nach allen Zusagen.','Up to 366 days. Day, week and month use shorter limits. Pauses cover whole days. Shared missions start once everyone accepts.')}</p>${action('create')}</details><p role="status" data-mission-message></p></section>`;
}
export async function missionAction(panel,button,t){
 if(panel.tab!=='challenges'||panel.demoActive||panel.data.access?.restricted||panel.busy)return;
 const root=panel.shadowRoot,op=button.dataset.op;
 const payload={action:'mission',op,id:button.dataset.id,revision:panel.data.revision,token:panel.token};
 if(op==='suggest'){
  const editor=root.querySelector('[data-mission-editor]'),plan=panel.data.challenges.suggestion;
  if(!editor||!plan)return;
  editor.open=true;
  for(const key of ['start','end','metric','target'])editor.querySelector('[data-mission="'+key+'"]').value=plan[key];
  editor.querySelector('[data-mission="period"]').value='weekly';
  const title=editor.querySelector('[data-mission="title"]');title.value=button.dataset.id;title.focus();return;
 }
 if(op==='season'){
  const editor=root.querySelector('[data-mission-editor]');editor.open=true;
  const title=editor.querySelector('[data-mission="title"]');title.value=button.dataset.id;
  editor.querySelector('[data-mission="end"]').value=panel.data.challenges.seasonal.end;editor.querySelector('[data-mission="period"]').value='seasonal';title.focus();return;
 }
 if(op==='discard'){
  for(const field of root.querySelectorAll('[data-progress-option]')){
   if(field.type==='checkbox')field.checked=field.defaultChecked;
   // Every other input goes back to what the page was drawn with, the saved value or the default. A browser without a
   // time field reports it as plain text, so the type does not decide: otherwise the quiet hours stayed empty here.
   else if(field.tagName==='INPUT')field.value=field.defaultValue;
   else field.value=panel.data.challenges.profile.options[field.dataset.progressOption]||({frame:'none',icon:'photo',series_frequency:'inherit'}[field.dataset.progressOption]||'');
  }
  root.querySelector('[data-progress-settings]').open=false;
  root.querySelector('[data-progress-settings] summary').focus({preventScroll:true});return;
 }
 if(op==='profile'){
  payload.action='progress_preferences';
  const note=root.querySelector('[data-profile-message]');note.textContent='';
  for(const field of root.querySelectorAll('[data-progress-option]')){
   if(!field.checkValidity()){
    const name=node=>[...node.childNodes].filter(x=>x.nodeType===3).map(x=>x.data).join(' ').trim();
    note.replaceChildren(t('Bitte prüfe:','Please check:'),' ',Object.assign(root.ownerDocument.createElement('strong'),{textContent:name(field.closest('label'))}));
    field.focus();field.reportValidity();return;
   }
   payload[field.dataset.progressOption]=field.type==='checkbox'?field.checked:field.type==='number'?field.valueAsNumber:field.value;
  }
 }
 if(op==='create'){
  for(const field of root.querySelectorAll('[data-mission]')){
   if(!field.reportValidity())return;
   payload[field.dataset.mission]=field.type==='checkbox'?field.checked:field.type==='number'?field.valueAsNumber:field.dataset.mission==='rarity'?Number(field.value):field.value.trim();
  }
  if(payload.room&&!['tasks','priority','substitute','morning','evening'].includes(payload.metric)){
   root.querySelector('[data-mission-message]').textContent=t('Wähle für dieses Ziel „Alle“ unter Raum.','Choose All under Room for this goal.');return;
  }
  payload.participants=[...(root.querySelector('[data-include-self]')?.checked===false?[]:[panel.data.self_person]),...Array.from(root.querySelectorAll('[data-invite]:checked'),x=>x.value)];
  if(!payload.participants.length){root.querySelector('[data-mission-message]').textContent=t('Wähle mindestens eine Person.','Choose at least one person.');return}
  if(payload.replace){
   if(payload.participants.length!==1){root.querySelector('[data-mission-message]').textContent=t('Nur durch eine persönliche Mission ersetzbar.','Only a personal mission can replace another.');return}
   if(!await panel.confirmDialog(t('Bisherige Mission beenden und neue starten?','End the previous mission and start a new one?')))return;
  }
 }
 if(op==='repeat'&&!await panel.confirmDialog(t('Eine neue Mission im gleichen Zeitraum nach Ende der bisherigen Mission anlegen?','Create a new mission of the same duration after the previous mission ends?')))return;
 if(op==='cancel'&&!await panel.confirmDialog(t('Mission beenden?','End mission?')))return;
 panel.busy=true;
 const epoch=panel.accessEpoch;
 try{
  await panel.request('reward',payload);
 }catch{
  const note=root.querySelector(op==='profile'?'[data-profile-message]':'[data-mission-message]');
  if(note&&epoch===panel.accessEpoch)note.textContent=op==='profile'?t('Profil nicht gespeichert. Bitte lade neu.','Profile not saved. Please reload.'):t('Mission nicht gespeichert. Prüfe den Zeitraum und lade bei Änderungen neu.','Mission not saved. Check the dates and reload if the plan changed.');
  return;
 }finally{panel.busy=false}
 if(epoch===panel.accessEpoch)await panel.load();
}

// Demo data source for the production progress components. No authenticated
// client, account snapshot, person IDs or calls to Home Assistant are copied.
export function demoProgressPanel(host,t,dayAt){
 const state=host.demoState,week=host.demoWeekStart(),end=dayAt(week,6);
 const people=host.demoChallengeData().team.map((r,i)=>({name:r.name,id:String(i)}));
 const rows=host.demoItems(0).map(r=>({person:String(r.person),date:dayAt(week,r.day),done:host.demoDone.includes(r.key)}));
 const model=host.demoChallengeData(),analytics=host.demoAnalytics();
 model.goal_types=['shopping','recipes','cooking','menu','weekly_menu','stock','inventory','maintenance'];
 const demoDates=state.progressActivity||{};
 const samples=[['shopping_list','shopping',1],['menu','weekly_menu',1],['cook','recipes',1],['inventory','inventory',1],['maintenance','maintenance',1],['pantry','stock',1]];
 model.shared.badges=samples.map(([id,metric,target])=>({id,target,current:(demoDates[metric]||[]).length,date:(demoDates[metric]||[])[0]||null}));
 model.profile.catalog=[1,5,10,50,100,250,500,1000].map((target,i)=>({id:'tasks_'+target,category:'tasks',rarity:Math.min(4,Math.floor(i/2)),current:model.profile.completed,target,unlocked:model.profile.completed>=target,date:null,shared:false}));
 model.mode=state.progressMode||'family';model.personal=model.team[0];model.profile.icons=['photo','house',...(model.profile.level>=2?['leaf']:[])];model.profile.options=state.progressOptions||{seasonal:true};
 if(model.mode==='family'&&model.profile.options.seasonal){
  const month=Number(week.slice(5,7)),day=Number(week.slice(8));
  let id=['newyear','spring','spring','spring','summer','summer','summer','summer','autumn','autumn','yearend','yearend'][month-1];
  if(model.profile.options.celebrations){
   if(month===10&&day>=24)id='halloween';
   if(month===12&&day<=26)id=day<24?'advent':'christmas';
  }
  model.seasonal={id,end};
 }
 model.profile.history=analytics.weeks.filter(w=>w.recorded).map(w=>({week:w.period,xp:w.personal_xp,points:w.personal_points,level:w.level}));
 const target=model.profile.options.weekly_target||3,current=4+Number(model.team[0].completed>=target);
 if(model.profile.options.show_series!==false)model.profile.series={current,best:current,target};
 model.missions=host.demoMissionState();
 if(model.profile.options.suggestions&&rows.some(r=>!r.done&&r.person==='0'))model.suggestion={metric:'tasks',target:rows.filter(r=>r.person==='0').length,start:week,end};
 if(model.mode!=='family')model.shared=null;
 if(['off','minimal'].includes(model.mode)){model.missions=[];model.features={missions:false,badges:false,seasons:false,compare:false};model.suggestion=null}
 const data={today:week,week,people,rows,rooms:[],self_person:'0',challenges:model,preferences:{challenges_enabled:model.mode!=='off',rewards_enabled:!['off','minimal'].includes(model.mode)},settings_unlocked:true,revision:0};
 return {data,hass:{user:{is_admin:true}},tab:'challenges',shadowRoot:host.shadowRoot,
  goalProgress:host.goalProgress.bind(host),emptyState:host.emptyState.bind(host),confirmDialog:host.confirmDialog.bind(host),
  request:async(_,x)=>{
   if(!host.demoActive||host.demoState!==state)throw Error('Demo closed');
   if(x.op==='profile'){state.progressOptions=Object.fromEntries(['participating','badges','picture','show_series','frame','seasonal','celebrations','pause_week','weekly_target','grace','compare','feedback','weekly_only','suggestions','icon','featured','feedback_quiet','feedback_start','feedback_end','series_frequency','success_push'].map(k=>[k,x[k]]));return}
   if(x.op==='create'){
    if(x.start<week||x.end<x.start||(Date.parse(x.end)-Date.parse(x.start))/86400000>365||!x.title)throw Error('Dates');
    if(x.replace){
     const old=state.missions.find(m=>m.id===x.replace);
     if(!old||old.participants.length!==1)throw Error('Missing mission');
     old.status='cancelled';
    }
    state.missions.push({...x,id:'sample'+state.missions.length,status:'active'});return;
   }
   const row=state.missions.find(m=>m.id===x.id);if(!row)throw Error('Mission');
   if(x.op==='repeat'){const original=host.demoMissionState().find(m=>m.id===x.id);if(!original?.completed_on||!row.repeatable||state.missions.some(m=>m.repeated_from===row.id))throw Error('Mission');const start=dayAt(row.end,1),duration=Math.round((Date.parse(row.end)-Date.parse(row.start))/86400000);state.missions.push({...row,id:'sample'+state.missions.length,repeated_from:row.id,start,end:dayAt(start,duration),status:'active'});return}
   row.status={pause:'paused',resume:'active',cancel:'cancelled'}[x.op]||row.status;
  },load:async()=>{if(host.demoActive&&host.demoState===state)host.render()}};
}

// Inline explanations remain readable on touch screens and at high zoom.
export function settingInfo(target,title,body,t){
 if(!target||target.querySelector(':scope > .setting-info'))return;
 const doc=target.ownerDocument,box=doc.createElement('div'),button=doc.createElement('button'),text=doc.createElement('p');
 box.className='setting-info';
 button.type='button';
 button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.1"/></svg>';
 button.setAttribute('aria-label',t('Hilfe zu ','Help for ')+title);
 button.setAttribute('aria-expanded','false');
 text.hidden=true;
 text.textContent=body;
 button.addEventListener('click',()=>{
  text.hidden=!text.hidden;
  button.setAttribute('aria-expanded',String(!text.hidden));
 });
 box.append(button,text);
 target.prepend(box);
}
// AH-023: a new area always opens at its heading, not at the scroll position of the previous one.
export function resetScroll(p){
 const main=p.shadowRoot?.querySelector('main');if(main?.scrollTop)main.scrollTop=0;
 for(let n=p;n;n=n.parentElement||n.getRootNode?.()?.host||null)if(n.scrollTop)n.scrollTop=0;
 const view=p.ownerDocument?.defaultView;if(view?.scrollY)view.scrollTo({top:0,left:view.scrollX,behavior:'instant'});
}

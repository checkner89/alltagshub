import {navIconSvg,displayDate,drawSoon} from './design-system.js?v=0.91.0-beta.15';
import {calendarLocalDate} from './calendar-ui.js?v=0.91.0-beta.15';
import {eventClock} from './wall-calendar.js?v=0.91.0-beta.15';
import {schoolTomorrow} from './timetable-card.js?v=0.91.0-beta.15';
// Tomorrow at a glance: appointments, dinner, what is missing, what has to be used up and who has
// what to do. Everything but the appointments comes from the server's household rules. Appointments
// are read with the rights of this account and only decide here whether the evening needs a quick
// dish, so an event hidden from someone never shows through.
export const EVENING_HOUR=17;
const TTL=5*60000,states=new WeakMap();
const el=(p,tag,text,cls)=>{const n=p.ownerDocument.createElement(tag);if(text!==undefined&&text!==null)n.textContent=String(text);if(cls)n.className=cls;return n};
const zoneOf=p=>p.platformClient?.timeZone?.()||p.hass?.config?.time_zone||'UTC';
export function hourIn(zone,now=new Date()){try{return Number(new Intl.DateTimeFormat('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:zone}).format(now))}catch{return now.getHours()}}
export function isEvening(p){return hourIn(zoneOf(p))>=EVENING_HOUR}
export function nextDay(day){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10)}
// Events that touch this day, all-day ones first, then by time.
export function eventsOn(events,day,zone){
 const local=v=>v.length<=10?v:calendarLocalDate(v,zone),rows=[];
 for(const e of events||[]){
  if(typeof e?.start!=='string'||typeof e.end!=='string')continue;
  const allDay=e.start.length<=10,first=local(e.start),last=local(e.end);
  if(allDay?(first<=day&&day<last)||first===day:first<=day&&day<=last&&!(last===day&&first<day&&eventClock(e.end,zone)==='00:00'))
   rows.push({title:String(e.summary||''),allDay,from:allDay||first<day?'':eventClock(e.start,zone),to:allDay||last>day?'':eventClock(e.end,zone)});
 }
 return rows.sort((a,b)=>Number(b.allDay)-Number(a.allDay)||a.from.localeCompare(b.from)||a.title.localeCompare(b.title));
}
// Something between half past four and half past seven leaves little time to cook.
export function busyEvening(rows){return rows.some(e=>!e.allDay&&(e.from||'00:00')<'19:30'&&(e.to||'24:00')>'16:30')}
function scope(p){return JSON.stringify([p.hass?.user?.id||'',p.accessEpoch||0,p.accessSession||''])}
function record(p){let s=states.get(p);const id=scope(p);if(!s||s.scope!==id){s={scope:id,skip:[],key:'',data:null,events:[],at:0,pending:'',error:false,message:''};states.set(p,s)}return s}
export function tomorrowAllowed(p){return !!(p.isConnected!==false&&p.hass?.user?.id&&p.data?.access&&!p.data.access.restricted&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.wizard)}
const pause=ms=>new Promise(done=>setTimeout(done,ms));
// Home Assistant answers one calendar request per account at a time. The page's own calendar goes
// first; a busy answer is asked again, so it never looks like an evening without appointments.
async function readEvents(p,payload,valid){
 for(let i=0;valid();i++){
  try{return await p.request('calendar_read',payload)}
  catch(e){if(e?.code!=='busy'||i>=7)throw e;await pause(500+250*i)}
 }
 return null;
}
async function load(p,s,key,{calendars,extra,redraw}){
 if(s.pending===key)return;s.pending=key;const epoch=p.accessEpoch,valid=()=>states.get(p)===s&&s.pending===key&&p.accessEpoch===epoch&&tomorrowAllowed(p);
 try{
  const day=nextDay(p.data.today);let events=[],failed=false;
  if(calendars.length)try{await pause(150);const r=await readEvents(p,{calendars,rolling:true,...extra},valid);if(!valid())return;events=eventsOn((r?.events||[]).filter(e=>calendars.includes(e?.calendar)),day,zoneOf(p));failed=!!r?.failed?.length&&!events.length}catch{failed=true}
  if(!valid())return;
  const data=await p.request('home',{action:'tomorrow',quick:busyEvening(events),skip:s.skip});
  if(!valid())return;
  s.events=events;s.eventsFailed=failed;s.data=data?.date===day?data:null;s.error=!s.data;
 }catch{if(valid()){s.error=true;s.data=null}}
 finally{if(s.pending===key){s.pending='';s.key=key;s.at=Date.now();if(states.get(p)===s&&tomorrowAllowed(p))redraw()}}
}
const amount=(x,t)=>[x.quantity,x.unit==='piece'?t('Stk.','pcs'):x.unit==='pack'?t('Pack.','pack'):x.unit].filter(Boolean).join(' ');
/** The card. `wall` leaves out headings and buttons that the wall display brings itself or must not offer. */
export function tomorrowCard(p,t,{calendars=[],extra={},wall=false,readOnly=false,discreet=false,people=null,hide=null,redraw=()=>drawSoon(p)}={}){
 const s=record(p),day=nextDay(p.data.today),key=JSON.stringify([day,p.data.revision,calendars,s.skip]);
 const box=el(p,'section',null,'tomorrow-card'+(wall?' is-wall':''));box.dataset.tomorrow='';box.setAttribute('aria-label',t('Morgen im Blick','Tomorrow at a glance'));
 if(s.key!==key||Date.now()-s.at>TTL)queueMicrotask(()=>{if(states.get(p)===s&&tomorrowAllowed(p))load(p,s,key,{calendars,extra,redraw})});
 if(!wall){
  const head=el(p,'div',null,'tomorrow-head'),icon=el(p,'span',null,'workspace-icon'),copy=el(p,'div');icon.append(navIconSvg(p.ownerDocument,'week'));
  copy.append(el(p,'h3',t('Morgen im Blick','Tomorrow at a glance')),el(p,'small',weekday(p,day)));head.append(icon,copy);box.append(head);
  if(hide){const more=el(p,'details',null,'row-more'),name=t('Mehr zu Morgen im Blick','More about tomorrow at a glance'),sum=el(p,'summary'),list=el(p,'div',null,'row-more-list'),off=button(p,t('Ausblenden','Hide'),hide);sum.setAttribute('aria-label',name);sum.title=name;off.dataset.tomorrowHide='';off.dataset.menuIcon='hide';list.append(off);more.append(sum,list);head.append(more)}
 }
 const v=s.data?.date===day?s.data:null;
 if(!v){box.append(el(p,'p',s.error?t('Gerade nicht verfügbar.','Not available right now.'):t('Lädt …','Loading …'),'tomorrow-empty'));return box}
 const list=el(p,'dl',null,'tomorrow-list');box.append(list);
 const row=(name,title,...content)=>{const wrap=el(p,'div',null,'tomorrow-row');wrap.dataset.tomorrowRow=name;const body=el(p,'dd');body.append(...content);wrap.append(el(p,'dt',title),body);list.append(wrap);return body};
 const chips=rows=>{const n=el(p,'ul',null,'tomorrow-chips');for(const x of rows){const li=el(p,'li',x.name);if(amount(x,t))li.append(' ',el(p,'small',amount(x,t)));n.append(li)}return n};
 const line=(main,sub,cls='')=>{const n=el(p,'div',null,'tomorrow-line'+(cls?' '+cls:''));n.append(el(p,'span',main));if(sub)n.append(el(p,'small',sub));return n};
 if(v.vacation)row('vacation',t('Urlaub','Vacation'),line(t('Morgen ist frei.','Tomorrow is a day off.')));
 if(calendars.length){
  const shown=s.events.slice(0,wall?6:4).map(e=>line(discreet?t('Termin','Appointment'):e.title||t('Ohne Titel','Untitled'),e.allDay?t('Ganztägig','All day'):[e.from,e.to].filter(Boolean).join(' – ')));
  if(s.events.length>shown.length)shown.push(el(p,'small','+ '+(s.events.length-shown.length)+' '+t('weitere','more')));
  row('events',t('Termine','Appointments'),...(shown.length?shown:[line(s.eventsFailed?t('Gerade nicht verfügbar.','Not available right now.'):t('Keine Termine','No appointments'))]));
 }
 const school=schoolTomorrow(p,t,{people});
 if(school.length)row('school',t('Schule','School'),...school.map(x=>line([x.name,x.text].filter(Boolean).join(': '),[x.bring.length?t('Mitnehmen: ','Take along: ')+x.bring.join(', '):'',...x.changed,...x.due].filter(Boolean).join(' · '))));
 const minutes=n=>n?n+' '+t('Min.','min'):'',dish=v.suggestion;
 const slots={breakfast:t('Frühstück','Breakfast'),lunch:t('Mittag','Lunch'),dinner:t('Abend','Dinner'),snack:'Snack'};
 if(v.meals.length||dish){
  const body=row('meals',t('Essen','Meals'),...v.meals.map(m=>line(m.title,[slots[m.slot],minutes(m.minutes)].filter(Boolean).join(' · '))));
  if(dish){
   const n=line(dish.title,minutes(dish.minutes),'is-idea');n.dataset.tomorrowIdea=dish.recipe_id;n.firstChild.append(' ',el(p,'em',t('Vorschlag','Suggestion')));body.append(n);
   if(dish.quick)body.append(el(p,'small',t('Abends steht etwas an, darum geht es schnell.','Something is on in the evening, so this one is quick.')));
   if(v.more&&!readOnly){const other=button(p,t('Anderer Vorschlag','Another suggestion'),()=>{s.skip=[...s.skip,dish.recipe_id].slice(-50);s.message='';redraw()},'tomorrow-other');other.disabled=!!s.pending||p.busy;body.append(other)}
  }
 }else if(!v.vacation&&s.skip.length&&!readOnly){
  const again=button(p,t('Vorschläge von vorn','Start suggestions again'),()=>{s.skip=[];redraw()},'tomorrow-other');row('meals',t('Essen','Meals'),line(t('Keine weiteren Vorschläge','No more suggestions')),again);
 }
 const names=rows=>rows.map(x=>x.name).join(', '),open=v.missing.filter(x=>!x.on_list),listed=v.missing.filter(x=>x.on_list);
 if(v.missing.length)row('missing',t('Fehlt noch','Still missing'),...(open.length?[chips(open)]:[]),...(listed.length?[line(names(listed),t('Schon auf der Liste','Already on the list'))]:[]));
 const used=v.expiring.filter(x=>x.used),left=v.expiring.filter(x=>!x.used);
 if(v.expiring.length)row('expiring',t('Bald aufbrauchen','Use soon'),...(used.length?[line(names(used),t('Kommt morgen auf den Tisch','On the table tomorrow'))]:[]),...left.map(x=>line(x.name,displayDate(x.expiry))));
 const mine=v.tasks.filter(r=>!people||!r.person||people.includes(r.person));
 if(mine.length){
  const groups=new Map();for(const r of mine){const k=r.person||'';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
  row('tasks',t('Aufgaben','Tasks'),...[...groups].slice(0,6).map(([id,rows])=>line(rows.slice(0,3).map(r=>r.name).join(', ')+(rows.length>3?' + '+(rows.length-3):''),id?rows[0].person_name:t('Noch offen, wer es macht','Not assigned yet'))));
 }
 if(!list.childElementCount)box.append(el(p,'p',t('Morgen steht nichts an. Genieß den Abend.','Nothing planned for tomorrow. Enjoy your evening.'),'tomorrow-empty'));
 if(!wall&&v.open_today)box.append(el(p,'small',t('Heute noch offen','Still open today')+': '+v.open_today,'tomorrow-today'));
 const actions=p.data.access.actions||[],prefs=p.data.preferences||{};
 const plan=!!dish&&actions.includes('meal_add'),shop=open.length>0&&prefs.shopping_enabled!==false&&actions.includes('shopping_add');
 if(!readOnly&&(plan||shop)){
  const label=plan&&shop?t('Alles übernehmen','Plan it all'):plan?t('Gericht einplanen','Plan this dish'):t('Auf die Einkaufsliste','Add to shopping list');
  const go=button(p,label,async()=>{
   if(p.busy||s.pending||!tomorrowAllowed(p))return;p.busy=true;p.error='';redraw();
   try{
    const r=await p.request('home',{action:'tomorrow_plan',revision:v.revision,date:v.date,...(plan?{recipe_id:dish.recipe_id,servings:dish.servings}:{}),shop,list_id:p.kitchenListId?.()||''});
    s.skip=[];s.message=r.planned&&r.added?t('Eingeplant, der Einkauf steht auf der Liste.','Planned, the shopping is on the list.'):r.planned?t('Eingeplant.','Planned.'):t('Steht auf der Einkaufsliste.','Added to the shopping list.');
   }catch(e){s.message=t('Das hat sich gerade geändert. Bitte noch einmal ansehen.','This has just changed. Please look again.')}
   finally{p.busy=false;s.key='';await p.load(true);redraw()}
  },'active tomorrow-go');go.disabled=p.busy||!!s.pending;go.dataset.tomorrowGo='';if(wall)go.dataset.wallFocus='tomorrow-go';
  const foot=el(p,'div',null,'tomorrow-actions');foot.append(go);if(plan&&shop)foot.append(el(p,'small',t('Plant das Gericht und setzt alles Fehlende auf die Einkaufsliste.','Plans the dish and puts everything missing on the shopping list.')));box.append(foot);
 }
 if(s.message){const m=el(p,'p',s.message,'tomorrow-message');m.setAttribute('role','status');box.append(m)}
 return box;
}
function button(p,text,fn,cls){const b=el(p,'button',text,cls);b.type='button';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();fn(e)});return b}
function weekday(p,day){try{return new Intl.DateTimeFormat(p.hass?.locale?.language||p.hass?.language||'en',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'))}catch{return displayDate(day)}}

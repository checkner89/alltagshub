// The display beside someone's bed. One idea in two styles: for children a clock that says when it
// is time to get up, for older people a large clock with appointments, medicines and a button that
// calls the family. It runs inside the wall mode, which brings the wake lock, the full screen and
// the PIN for leaving.
import {serverMessage} from './server-messages.js?v=0.91.0-beta.1';
import {el,button} from './wall-widgets.js?v=0.91.0-beta.1';
import {eventsOn,nextDay} from './tomorrow-ui.js?v=0.91.0-beta.1';
import {speak} from './kids-plus.js?v=0.91.0-beta.1';
import {forgetMedia,mediaNode} from './message-media.js?v=0.91.0-beta.1';

const TTL=60000,CALL_TTL=5000,COUNTDOWN=5,SOON=15,FRESH=60;
const SVG={
 sleep:'<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>',
 soon:'<path d="M3 18h18M6 14a6 6 0 0 1 12 0M12 4v2M4.5 7.5l1.5 1.5M19.5 7.5L18 9"/>',
 up:'<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.300l1.4 1.400M17.3 17.300l1.4 1.400M18.7 5.300l-1.4 1.400M6.7 17.300l-1.4 1.4"/>',
 evening:'<path d="M3 18V7M3 14h18v4M21 14v-1a4 4 0 0 0-4-4h-6v5M7 9.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"/>'
};
const minutesOf=clock=>Number(clock.slice(0,2))*60+Number(clock.slice(3));
const wrap=n=>(n%1440+1440)%1440;
// What the clock says right now. The same rule as may_get_up() in care.py.
export function roomPhase(view,now){
 const wake=minutesOf(view.wake_today),sleep=minutesOf(view.sleep),awake=wake<sleep?now>=wake&&now<sleep:now>=wake||now<sleep;
 if(!awake){const next=now<wake?view.wake_today:view.wake_tomorrow,left=wrap(minutesOf(next)-now);return {phase:left<=SOON?'soon':'sleep',left,at:next}}
 const rest=wrap(sleep-now),since=wrap(now-wake);
 if(view.winddown&&rest<=view.winddown)return {phase:'evening',left:rest,at:view.sleep};
 return {phase:since<FRESH?'up':'day',left:rest,at:view.sleep};
}
function zoned(p){
 const zone=p.hass?.config?.time_zone,now=new Date();
 try{const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:zone||undefined,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));return {day:parts.year+'-'+parts.month+'-'+parts.day,clock:parts.hour+':'+parts.minute}}
 catch{const pad=n=>String(n).padStart(2,'0');return {day:now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate()),clock:pad(now.getHours())+':'+pad(now.getMinutes())}}
}
export function roomRecord(p){const id=p.wallRoom;let r=p.roomState;if(!r||r.id!==id){stopRoom(p);r=p.roomState={id,view:null,at:0,pending:false,error:'',offline:false,ask:0,timer:null,drawn:''}}return r}
export function stopRoom(p){const r=p.roomState;if(r){forgetMedia(p);clearInterval(r.timer);clearTimeout(r.poll)}p.roomState=null}
const alive=(p,r)=>p.roomState===r&&p.wallMode&&p.wallRoom===r.id&&p.isConnected!==false;
// While someone waits for help the display asks every few seconds who is on the way.
export function loadRoom(p,force=false){
 const r=roomRecord(p),day=zoned(p).day,ttl=r.view?.call?CALL_TTL:TTL;
 if(r.pending||!force&&Date.now()-r.at<ttl&&(!r.view||r.view.date===day||Date.now()-r.at<CALL_TTL))return;
 r.pending=true;
 p.request('care',{action:'room_read',person:r.id}).then(x=>{if(alive(p,r)){r.view=x;r.offline=false;r.error=''}}).catch(e=>{if(alive(p,r)){r.offline=true;if(!r.view)r.error=serverMessage(p,e)}})
  .finally(()=>{r.pending=false;r.at=Date.now();if(!alive(p,r))return;clearTimeout(r.poll);if(r.view?.call)r.poll=setTimeout(()=>{if(alive(p,r))loadRoom(p,true)},CALL_TTL);if(roomKey(p)!==r.drawn)p.render()});
}
// Everything the picture depends on. An e-ink screen is only redrawn when this changes.
export function roomKey(p){
 const r=roomRecord(p);if(!r.view)return JSON.stringify([r.error,r.offline]);
 const now=zoned(p),state=roomPhase(r.view,minutesOf(now.clock));
 return JSON.stringify([r.view,r.offline,r.error,now.day,state.phase,['soon','evening'].includes(state.phase)?state.left:0,r.ask>0,r.sending||false,unheard(r.view.call),missed(r.view.call),daypart(now.clock)]);
}
// A push is on its way for a moment. After that, nobody notified means nobody was reached.
const far=call=>call?.far||[];
const unheard=call=>!!call&&!call.coming&&!call.sent.length&&!far(call).some(x=>x.state==='got')&&Date.now()-Date.parse(call.at)>(far(call).some(x=>x.state==='wait')?20000:8000);
// A connected home that did not get the call after 20 seconds is named, even when others were told.
const missed=call=>call&&!call.coming?far(call).filter(x=>x.state==='failed'||x.state==='wait'&&Date.now()-Date.parse(call.at)>20000).map(x=>x.name):[];
const daypart=clock=>{const h=Number(clock.slice(0,2));return h<5?0:h<11?1:h<14?2:h<18?3:h<22?4:0};
const PARTS=[['Es ist Nacht','It is night'],['Es ist Vormittag','It is morning'],['Es ist Mittag','It is midday'],['Es ist Nachmittag','It is afternoon'],['Es ist Abend','It is evening']];

async function act(p,r,payload){
 if(r.busy)return;r.busy=true;
 try{const x=await p.request('care',payload);if(alive(p,r)){r.view=x;r.at=Date.now();r.error='';r.offline=false}}
 catch(e){if(alive(p,r))r.error=serverMessage(p,e)}
 finally{r.busy=false;if(alive(p,r))p.render()}
}
// ---- calling for help ------------------------------------------------------------------------------
function startCall(p,r){
 clearInterval(r.timer);r.ask=COUNTDOWN;r.failed=false;
 r.timer=setInterval(()=>{if(!alive(p,r)){clearInterval(r.timer);return}r.ask--;if(r.ask>0){const n=p.shadowRoot.querySelector('.room-help-count');if(n)n.textContent=String(r.ask);return}clearInterval(r.timer);r.timer=null;r.ask=0;callNow(p,r)},1000);
 p.render();
}
async function callNow(p,r){
 r.sending=true;p.render();
 try{const x=await p.request('care',{action:'help',person:r.id});if(alive(p,r)){r.view=x;r.at=0;r.failed=false}}
 catch{if(alive(p,r))r.failed=true}
 finally{r.sending=false;if(alive(p,r)){p.render();loadRoom(p,true)}}
}
function helpBox(p,t,r){
 const box=el(p,'div',null,'room-help'),call=r.view.call,young=r.view.style==='child';box.setAttribute('role','status');box.setAttribute('aria-live','assertive');
 const focus=(b,id)=>{b.dataset.wallFocus=id;return b};
 if(r.ask>0){
  box.classList.add('is-asking');box.append(el(p,'strong',t('Wir sagen gleich Bescheid …','We are about to tell the others …')),el(p,'span',r.ask,'room-help-count'),focus(button(p,t('Doch nicht','Never mind'),()=>{clearInterval(r.timer);r.timer=null;r.ask=0;p.render()},'room-button'),'room-cancel'));return box;
 }
 if(r.sending){box.classList.add('is-asking');box.append(el(p,'strong',t('Wird gesendet …','Sending …')));return box}
 const again=()=>focus(button(p,t('Noch einmal versuchen','Try again'),()=>startCall(p,r),'room-button is-help'),'room-help');
 if(r.failed||unheard(call)){
  box.classList.add('is-failed');box.append(el(p,'strong',t('Niemand wurde erreicht.','Nobody could be reached.')),el(p,'span',young?t('Bitte ruf laut oder geh zu jemandem.','Please call out loud or go to someone.'):t('Bitte ruf selbst an oder hol jemanden. Im Notfall 112.','Please phone someone yourself or get somebody. In an emergency call 112.')),again());return box;
 }
 if(call){
  box.classList.add('is-called');
  box.append(el(p,'strong',call.coming?call.coming+(call.kind==='calling'?t(' ruft dich an.',' is calling you.'):t(' kommt zu dir.',' is coming to you.')):call.sent.length||far(call).some(x=>x.state==='got')?t('Bescheid gesagt.','They have been told.'):t('Wird gesendet …','Sending …')));
  const told=[...call.sent,...far(call).filter(x=>x.state==='got').flatMap(x=>x.to?.length?x.to:[x.name])];if(told.length)box.append(el(p,'span',t('Nachricht an: ','Message sent to: ')+told.join(', ')));
  for(const name of missed(call))box.append(el(p,'span',name+t(' ist gerade nicht erreichbar.',' cannot be reached right now.')+(young?'':' '+t('Im Notfall 112 anrufen.','In an emergency call 112.')),'room-missed'));
  box.append(focus(button(p,t('Alles wieder gut','All good again'),()=>act(p,r,{action:'help_done',person:r.id}),'room-button'),'room-help-done'));return box;
 }
 if(!r.view.help)return null;
 box.setAttribute('aria-live','off');box.append(focus(button(p,young?t('Kommst du bitte?','Can you come, please?'):t('Ich brauche Hilfe','I need help'),()=>startCall(p,r),'room-button is-help'),'room-help'));
 if(!young)box.append(el(p,'small',t('Sagt deiner Familie Bescheid. Kein Ersatz für den Notruf.','Tells your family. Not a replacement for emergency services.')));
 return box;
}

// ---- cards ------------------------------------------------------------------------------------------------
function card(p,title,...nodes){const c=el(p,'section',null,'wall-card room-card');c.append(el(p,'h2',title,'wall-card-title'),...nodes);return c}
function medicines(p,t,r){
 const rows=r.view.medicines.flatMap(m=>m.today.map(dose=>({m,dose}))).sort((a,b)=>a.dose.slot.localeCompare(b.dose.slot));if(!rows.length)return null;
 const list=el(p,'div',null,'wall-tasks');
 for(const {m,dose} of rows){
  const row=el(p,'div',null,'room-dose'),copy=el(p,'div'),done=dose.status!=='open';row.classList.toggle('is-done',done);
  copy.append(el(p,'strong',dose.time+' · '+m.name),el(p,'span',[m.dose,m.note].filter(Boolean).join(' · ')));row.append(copy);
  if(done)row.append(el(p,'span','✓ '+(dose.status==='taken'?t('Genommen','Taken'):t('Ausgelassen','Skipped')),'room-done'));
  else{const b=button(p,t('Genommen','Taken'),()=>act(p,r,{action:'take',room:r.id,id:m.id,slot:dose.slot}),'room-button is-take');b.dataset.wallFocus='dose-'+m.id+dose.slot;b.setAttribute('aria-label',t('Genommen: ','Taken: ')+m.name+', '+dose.time);row.append(b)}
  list.append(row);
 }
 return card(p,t('Medikamente','Medicines'),list);
}
// Large enough to read from the bed, and answered with one tap. Whoever reads aloud needs no glasses.
function letters(p,t,r){
 const rows=r.view.messages||[];if(!rows.length)return null;
 const x=rows[rows.length-1],box=card(p,t('Nachricht von ','Message from ')+x.name),young=r.view.style==='child',focus=(b,id)=>{b.dataset.wallFocus=id;return b};box.classList.add('room-letter');
 if(x.home)box.append(el(p,'small',x.home));if(x.text)box.append(el(p,'p',x.text,'room-letter-text'));
 if(x.media){const key=x.id+x.media.have;r.letter=r.letter?.key===key?r.letter:{key,node:mediaNode(p,t,x.media,x.name,()=>p.request('care',{action:'room_media',person:r.id,room:x.room,id:x.id}))};box.append(r.letter.node)}
 const row=el(p,'div',null,'room-letter-actions'),reply=text=>act(p,r,{action:'room_reply',person:r.id,room:x.room,text});
 for(const text of (r.view.quick||[]).slice(0,young?4:8))row.append(focus(button(p,text,()=>reply(text),'room-button is-take'),'letter-'+text));
 if(!r.view.quick?.length)for(const text of [t('Ja, gerne','Yes, please'),t('Bin gleich da','On my way'),t('Ruf mich bitte an','Please call me')])row.append(focus(button(p,text,()=>reply(text),'room-button is-take'),'letter-'+text));
 if(x.text)row.append(focus(button(p,t('Vorlesen','Read aloud'),()=>{if(!speak(p,x.name+': '+x.text)){r.error=t('Keine lokale Stimme verfügbar.','No local voice available.');p.render()}},'room-button'),'letter-aloud'));
 row.append(focus(button(p,t('Gesehen','Seen'),()=>act(p,r,{action:'room_seen',person:r.id,room:x.room,id:x.id}),'room-button'),'letter-seen'));box.append(row);
 if(rows.length>1)box.append(el(p,'small',t('Weitere Nachrichten: ','More messages: ')+(rows.length-1)));return box;
}
function appointments(p,t,ctx,day,title){
 if(!ctx.calendars.length)return null;
 const zone=p.hass?.config?.time_zone||'UTC',rows=eventsOn((ctx.events||[]).filter(e=>!e.hide?.length),day,zone),list=el(p,'div',null,'wall-list'),seen=new Set();
 for(const e of rows.filter(e=>{const k=[e.allDay,e.from,e.title].join('|');return !seen.has(k)&&seen.add(k)}).slice(0,5)){const row=el(p,'div',null,'wall-row');row.append(el(p,'span',e.allDay?t('Ganztägig','All day'):e.from||t('bis ','until ')+e.to,'wall-meta'),el(p,'span',e.title||t('Belegt','Busy')));list.append(row)}
 if(!rows.length)list.append(el(p,'p',ctx.error?t('Kalender nicht verfügbar','Calendar unavailable'):ctx.events?t('Nichts geplant','Nothing planned'):t('Lädt …','Loading …'),'wall-empty'));
 return card(p,title,list);
}
function tasks(p,t,ctx,title){
 if(!ctx.tasks.length)return null;const list=el(p,'div',null,'wall-tasks');for(const row of ctx.tasks)list.append(ctx.task(row));return card(p,title,list);
}

/** ctx: tasks, task(row) → button, events, calendars, error */
export function roomBody(p,t,ctx){
 const r=roomRecord(p),root=el(p,'div',null,'room');loadRoom(p);r.drawn=roomKey(p);
 if(!r.view){root.append(el(p,'p',r.error||t('Lädt …','Loading …'),'wall-empty'));return root}
 const view=r.view,now=zoned(p),state=roomPhase(view,minutesOf(now.clock)),young=view.style==='child',asleep=['sleep','soon'].includes(state.phase);
 root.dataset.roomPhase=state.phase;root.dataset.roomStyle=view.style;
 const lang=/^[a-z]{2}/.test(String(p.hass?.locale?.language||''))?p.hass.locale.language:'en',date=new Intl.DateTimeFormat(lang,{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'}).format(new Date(now.day+'T12:00:00Z'));
 const head=el(p,'div',null,'room-head'),clock=el(p,'time',now.clock,'room-clock'),copy=el(p,'div',null,'room-copy');
 const min=n=>n+' '+t(n===1?'Minute':'Minuten',n===1?'minute':'minutes');
 const says={
  sleep:[young?t('Noch schlafen','Keep sleeping'):t('Es ist Nacht','It is night'),young?t('Aufstehen um ','Get up at ')+state.at:t('Der Tag beginnt um ','The day starts at ')+state.at],
  soon:[young?t('Gleich darfst du aufstehen','You can get up soon'):t('Bald ist Morgen','Morning is near'),t('Noch ','In ')+min(state.left)],
  up:[young?t('Du darfst aufstehen','You can get up'):t('Guten Morgen','Good morning')+(view.name?', '+view.name:''),''],
  evening:[young?t('Bald ist Schlafenszeit','Bedtime is near'):t('Guten Abend','Good evening')+(view.name?', '+view.name:''),young?t('Noch ','In ')+min(state.left):''],
  day:[young?t('Hallo','Hi')+(view.name?', '+view.name:''):t(...PARTS[daypart(now.clock)]),'']
 }[state.phase];
 if(SVG[state.phase]){const icon=el(p,'span',null,'room-icon');icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+SVG[state.phase]+'</svg>';head.append(icon)}
 copy.append(el(p,'strong',says[0],'room-says'));if(says[1])copy.append(el(p,'span',says[1],'room-more'));
 clock.dataset.roomClock='';head.append(clock,copy);if(!young||!asleep)head.append(el(p,'span',date,'room-date'));root.append(head);
 if(!asleep||r.view.call){const n=r.view.nudges?.at(-1);if(n&&!asleep)root.append(Object.assign(el(p,'p',n.name+t(' erinnert dich freundlich an deine Medikamente.',' kindly reminds you of your medicines.'),'room-nudge'),{role:'status'}))}
 if(!asleep){
  const tomorrow=nextDay(now.day),cards=el(p,'div',null,'room-cards');
  const parts=young
   ?state.phase==='evening'?[medicines(p,t,r),tasks(p,t,ctx,t('Vor dem Schlafen','Before bed')),appointments(p,t,ctx,tomorrow,t('Morgen','Tomorrow'))]:[medicines(p,t,r),tasks(p,t,ctx,t('Heute','Today')),appointments(p,t,ctx,now.day,t('Termine heute','Appointments today'))]
   :[medicines(p,t,r),appointments(p,t,ctx,now.day,t('Heute','Today')),appointments(p,t,ctx,tomorrow,t('Morgen','Tomorrow')),tasks(p,t,ctx,t('Aufgaben','Tasks'))];
  cards.append(...[letters(p,t,r),...parts].filter(Boolean));if(cards.childElementCount)root.append(cards);
 }
 if(r.offline)root.append(Object.assign(el(p,'p',t('Keine Verbindung zu Home Assistant. Die Uhr läuft weiter.','No connection to Home Assistant. The clock keeps running.'),'room-offline'),{role:'status'}));
 if(r.error&&!r.offline)root.append(Object.assign(el(p,'p',r.error,'room-offline'),{role:'alert'}));
 if(view.shared?.length&&!asleep)root.append(el(p,'small',t('Geteilt mit: ','Shared with: ')+view.shared.join(', '),'room-shared'));
 const help=helpBox(p,t,r);if(help)root.append(help);
 return root;
}
// Every 15 seconds: move the clock, and draw again only when something else changed.
export function roomTick(p){
 const r=roomRecord(p),clock=zoned(p).clock;for(const n of p.shadowRoot.querySelectorAll('[data-room-clock]'))if(n.textContent!==clock)n.textContent=clock;
 loadRoom(p);if(roomKey(p)!==r.drawn)p.render();
}

// ---- settings: one display per person ------------------------------------------------------------------------
const drafts=new WeakMap();
const EMPTY=style=>style==='child'?{style,sleep:'19:30',wake:'06:45',wake_free:'08:00',winddown:30,help:false,contacts:[],eink:false,messages:false}:{style,sleep:'22:00',wake:'07:00',wake_free:'07:00',winddown:0,help:true,contacts:[],eink:false,messages:false};
export function bindRooms(p,t,host,start){
 if(!host||!p.hass?.user?.is_admin||!p.data?.settings_unlocked||host.querySelector('[data-room-settings]'))return;
 let s=drafts.get(p);if(!s){s={rooms:null,alarm:{run:[],buttons:{}},far:[],phones:[],id:'',draft:null,error:'',note:'',open:false};drafts.set(p,s)}
 const box=el(p,'details',null,'wall-experience-editor room-settings');box.dataset.roomSettings='';box.open=s.open;host.append(box);
 const send=async payload=>{s.error='';try{const x=await p.request('care',{...payload,...(p.token?{token:p.token}:{})});s.rooms=x.rooms;s.alarm=x.alarm||{run:[],buttons:{}};s.far=x.far||[];s.phones=x.phones||[];return true}catch(e){s.error=serverMessage(p,e);return false}finally{draw()}};
 const people=()=>p.data?.people||[];
 const hold=(node,set,again)=>{for(const type of ['input','change'])node.addEventListener(type,e=>{e.stopPropagation();set();if(s.error){s.error='';box.querySelector('.error')?.remove()}if(again&&type==='change'){draw();box.querySelector('[data-room="'+node.dataset.room+'"]')?.focus({preventScroll:true})}});return node};
 function form(person){
  const d=s.draft,f=el(p,'div',null,'room-form'),grid=el(p,'div',null,'care-fields');
  const seg=el(p,'div',null,'segmented');seg.setAttribute('role','group');seg.setAttribute('aria-label',t('Art der Anzeige','Kind of display'));
  for(const [id,name] of [['child',t('Für Kinder','For children')],['care',t('Für Großeltern','For grandparents')]]){const b=button(p,name,()=>{s.draft=s.rooms?.[person.id]?{...d,style:id}:{...EMPTY(id),contacts:d.contacts};draw();box.querySelector('[data-room="style-'+id+'"]')?.focus({preventScroll:true})});b.dataset.room='style-'+id;b.setAttribute('aria-pressed',String(d.style===id));seg.append(b)}
  const field=(text,node)=>{const l=el(p,'label',text,'settings-field');l.append(node);return l};
  const clock=key=>{const i=el(p,'input');i.type='time';i.required=true;i.value=d[key];i.dataset.room=key;return hold(i,()=>{d[key]=i.value})};
  grid.append(field(d.style==='child'?t('Schlafenszeit','Bedtime'):t('Nachtruhe ab','Night from'),clock('sleep')),field(d.style==='child'?t('Aufstehen ab','Get up from'):t('Der Tag beginnt um','The day starts at'),clock('wake')),field(t('Am Wochenende und in den Ferien ab','At weekends and in the holidays from'),clock('wake_free')));
  if(d.style==='child'){const pick=el(p,'select');pick.dataset.room='winddown';for(const [v,n] of [[0,t('Nicht ankündigen','No notice')],...[15,30,45,60].map(x=>[x,x+' '+t('Minuten vorher','minutes before')])]){const o=el(p,'option',n);o.value=v;pick.append(o)}pick.value=String(d.winddown);hold(pick,()=>{d.winddown=Number(pick.value)});grid.append(field(t('Schlafenszeit ankündigen','Announce bedtime'),pick))}
  const toggle=(key,text)=>{const l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input');i.type='checkbox';i.setAttribute('role','switch');i.checked=d[key];i.dataset.room=key;hold(i,()=>{d[key]=i.checked},key==='help');l.append(i,el(p,'span',text));return l};
  f.append(seg,grid,toggle('help',d.style==='child'?t('Knopf „Kommst du bitte?“ zeigen','Show the button "Can you come, please?"'):t('Knopf „Ich brauche Hilfe“ zeigen','Show the button "I need help"')));
  if(d.help){
   const others=people().filter(x=>x.id!==person.id),chips=el(p,'div',null,'care-chips');chips.setAttribute('role','group');chips.setAttribute('aria-label',t('Wer bekommt die Nachricht?','Who gets the message?'));
   for(const x of others){const b=button(p,x.name,()=>{d.contacts=d.contacts.includes(x.id)?d.contacts.filter(y=>y!==x.id):[...d.contacts,x.id];s.error='';draw();box.querySelector('[data-room="to-'+x.id+'"]')?.focus({preventScroll:true})});b.dataset.room='to-'+x.id;b.setAttribute('aria-pressed',String(d.contacts.includes(x.id)));chips.append(b)}
   f.append(el(p,'span',t('Wer bekommt die Nachricht?','Who gets the message?'),'care-label'),chips);
   if(s.far.includes(person.id))f.append(el(p,'p',t('Der Hilferuf geht auch an einen verbundenen Haushalt.','The call for help also goes to a connected household.'),'care-note'));
   const missing=others.filter(x=>d.contacts.includes(x.id)&&!s.phones.includes(x.id)).map(x=>x.name);
   if(missing.length)f.append(el(p,'p',t('Noch kein Handy gewählt: ','No phone chosen yet: ')+missing.join(', ')+'. '+t('Du findest die Auswahl unter Einstellungen, Mitglieder, Erinnerungen.','You find it under Settings, Members, Reminders.'),'care-note'));
   f.append(el(p,'small',t('Der Knopf schickt eine Mitteilung aufs Handy. Er ersetzt keinen Notruf und kein Hausnotrufgerät.','The button sends a notification to the phone. It does not replace emergency services or a personal alarm.'),'care-hint'));
  }
  if(p.data?.preferences?.messages_enabled)f.append(toggle('messages',t('Nachrichten groß zeigen, mit Antwortknöpfen. Wer im Zimmer ist, kann sie lesen.','Show messages in large type with reply buttons. Whoever is in the room can read them.')));
  f.append(toggle('eink',t('Für E-Ink-Displays: schwarz auf weiß, ohne Bewegung','For e-ink displays: black on white, without motion')));
  if(s.error)f.append(Object.assign(el(p,'p',s.error,'error'),{role:'alert'}));
  const actions=el(p,'div',null,'care-footer'),saved=!!s.rooms?.[person.id];
  actions.append(button(p,t('Abbrechen','Cancel'),()=>{s.draft=null;s.id='';s.error='';draw()}),button(p,t('Anzeige speichern','Save display'),async()=>{if(d.help&&!d.contacts.length&&!s.far.includes(person.id)){s.error=t('Bitte mindestens eine Person wählen, die benachrichtigt wird.','Please choose at least one person to notify.');draw();return}if(await send({action:'room_save',person:person.id,room:d})){s.draft=null;s.id='';s.note=t('Gespeichert. Öffne die Anzeige jetzt auf dem Gerät im Zimmer.','Saved. Now open the display on the device in the room.');draw()}},'active'));
  if(saved)actions.append(button(p,t('Anzeige entfernen','Remove display'),async()=>{if(await p.confirmDialog(t('Anzeige im Zimmer entfernen?','Remove the display in the room?')+'\n'+person.name)&&await send({action:'room_delete',person:person.id})){s.draft=null;s.id='';draw()}},'danger'));
  f.append(actions);return f;
 }
 const entities=domains=>Object.entries(p.hass?.states||{}).filter(([id])=>domains.includes(id.split('.')[0])).map(([id,x])=>[id,x.attributes?.friendly_name||id]).sort((a,b)=>a[1].localeCompare(b[1]));
 const named=id=>p.hass?.states?.[id]?.attributes?.friendly_name||id;
 // Chosen devices as chips to remove, and one list to add another.
 function devices(name,key,list,domains,add,remove){
  const wrap=el(p,'div',null,'care-part'),chips=el(p,'div',null,'care-chips'),pick=el(p,'select'),left=entities(domains).filter(x=>!list.includes(x[0]));wrap.append(el(p,'span',name,'care-label'));
  for(const id of list){const b=button(p,named(id)+' ×',()=>remove(id));b.dataset.noI18n='';b.setAttribute('aria-label',t('Entfernen: ','Remove: ')+named(id));chips.append(b)}if(list.length)wrap.append(chips);
  pick.setAttribute('aria-label',name);pick.dataset.room=key;const first=el(p,'option',left.length?t('Gerät hinzufügen …','Add a device …'):t('Kein passendes Gerät gefunden','No matching device found'));first.value='';pick.append(first);for(const [id,n] of left){const o=el(p,'option',n+' ('+id+')');o.value=id;o.dataset.noI18n='';pick.append(o)}
  for(const type of ['input','change'])pick.addEventListener(type,e=>{e.stopPropagation();if(type==='change'&&pick.value)add(pick.value)});wrap.append(pick);return wrap;
 }
 const RUN=['script','scene','switch','light','siren','button','input_button','input_boolean'],PRESS=['button','input_button','event','binary_sensor','input_boolean','switch'];
 function alarm(){
  const a=s.alarm,saveAlarm=next=>send({action:'alarm_save',alarm:next}),sec=el(p,'div',null,'room-form room-alarm');sec.dataset.roomAlarm='';
  sec.append(el(p,'h3',t('Hilferuf: Klingel und Knöpfe','Call for help: bell and buttons')),el(p,'small',t('Ruft jemand um Hilfe, auch aus einem verbundenen Haushalt, kann hier zusätzlich zur Mitteilung etwas klingeln oder leuchten.','When someone calls for help, from a connected household too, something can ring or light up here in addition to the notification.')));
  sec.append(devices(t('Was soll hier passieren?','What should happen here?'),'alarm-run',a.run,RUN,id=>saveAlarm({...a,run:[...a.run,id]}),id=>saveAlarm({...a,run:a.run.filter(x=>x!==id)})));
  sec.append(el(p,'strong',t('Echter Hilfeknopf','Real help button')),el(p,'small',t('Jeder Knopf, den Home Assistant kennt: ein Funktaster am Bett, ein Notfallband, eine Taste an der Wand. Drücken ruft sofort, ohne Rückfrage.','Any button that Home Assistant knows: a wireless button by the bed, a wrist button, a key on the wall. Pressing it calls right away, without asking.')));
  for(const person of people()){
   const have=a.buttons[person.id],d=s.press?.id===person.id?s.press:null,line=el(p,'div',null,'care-row'),copy=el(p,'div',null,'care-copy');line.dataset.roomButton=person.id;copy.append(Object.assign(el(p,'strong',person.name)),el(p,'small',have?have.entities.map(named).join(', '):t('Kein Knopf','No button')));line.append(copy);
   if(!d){const b=button(p,have?t('Bearbeiten','Edit'):t('Einrichten','Set up'),()=>{s.press={id:person.id,entities:[...(have?.entities||[])],contacts:[...(have?.contacts||s.rooms?.[person.id]?.contacts||[])]};s.error='';draw();box.querySelector('[data-room="press-entities"]')?.focus({preventScroll:true})});b.setAttribute('aria-label',(have?t('Hilfeknopf bearbeiten: ','Edit help button: '):t('Hilfeknopf einrichten: ','Set up help button: '))+person.name);line.append(b);sec.append(line);continue}
   sec.append(line);const chips=el(p,'div',null,'care-chips');chips.setAttribute('role','group');chips.setAttribute('aria-label',t('Wer bekommt die Nachricht?','Who gets the message?'));
   for(const x of people().filter(x=>x.id!==person.id)){const b=button(p,x.name,()=>{d.contacts=d.contacts.includes(x.id)?d.contacts.filter(y=>y!==x.id):[...d.contacts,x.id];s.error='';draw();box.querySelector('[data-room="press-'+x.id+'"]')?.focus({preventScroll:true})});b.dataset.room='press-'+x.id;b.setAttribute('aria-pressed',String(d.contacts.includes(x.id)));chips.append(b)}
   const foot=el(p,'div',null,'care-footer'),store=async entities=>{const buttons={...a.buttons};if(entities.length)buttons[person.id]={entities,contacts:d.contacts};else delete buttons[person.id];if(await saveAlarm({...a,buttons})){s.press=null;draw()}};
   foot.append(button(p,t('Abbrechen','Cancel'),()=>{s.press=null;s.error='';draw()}),...(have?[button(p,t('Knopf entfernen','Remove button'),()=>store([]),'danger')]:[]),button(p,t('Speichern','Save'),()=>{if(!d.entities.length){s.error=t('Bitte einen Knopf auswählen.','Please choose a button.');draw();return}store(d.entities)},'active'));
   sec.append(devices(t('Welcher Knopf?','Which button?'),'press-entities',d.entities,PRESS,id=>{d.entities.push(id);draw()},id=>{d.entities=d.entities.filter(x=>x!==id);draw()}),el(p,'span',t('Wer bekommt die Nachricht?','Who gets the message?'),'care-label'),chips,...(s.far.includes(person.id)?[el(p,'p',t('Der Hilferuf geht auch an einen verbundenen Haushalt.','The call for help also goes to a connected household.'),'care-note')]:[]),foot);
  }
  sec.append(el(p,'small',t('Kein Ersatz für den Notruf oder ein Hausnotrufgerät.','Not a replacement for emergency services or a personal alarm.'),'care-hint'));if(s.error&&!s.draft)sec.append(Object.assign(el(p,'p',s.error,'error'),{role:'alert'}));return sec;
 }
 function draw(){
  if(!box.isConnected&&p.shadowRoot?.querySelector('[data-room-settings]')!==box)return;
  box.replaceChildren(el(p,'summary',t('Anzeige im Zimmer','Display in a room')));if(!s.open)return;
  box.append(el(p,'small',t('Für ein Tablet am Bett: Kinder sehen, wann sie aufstehen dürfen. Großeltern sehen Uhr, Termine und Medikamente groß und können Hilfe rufen.','For a tablet by the bed: children see when they may get up. Grandparents see clock, appointments and medicines in large type and can call for help.')));
  if(!s.rooms){box.append(el(p,'p',s.error||t('Wird geladen …','Loading …'),s.error?'error':'caption'));return}
  if(s.note)box.append(Object.assign(el(p,'p',s.note,'care-note'),{role:'status'}));
  for(const person of people()){
   const room=s.rooms[person.id],row=el(p,'div',null,'room-person'),line=el(p,'div',null,'care-row'),copy=el(p,'div',null,'care-copy'),actions=el(p,'div',null,'care-actions');row.dataset.roomPerson=person.id;
   copy.append(el(p,'strong',person.name),el(p,'small',room?(room.style==='child'?t('Für Kinder','For children'):t('Für Großeltern','For grandparents'))+' · '+room.sleep+' '+t('bis','to')+' '+room.wake:t('Noch nicht eingerichtet','Not set up yet')));
   if(s.id!==person.id){
    const edit=button(p,room?t('Bearbeiten','Edit'):t('Einrichten','Set up'),()=>{s.id=person.id;s.note='';s.error='';s.draft=room?structuredClone({...EMPTY(room.style),...room}):EMPTY('child');draw()});edit.setAttribute('aria-label',(room?t('Anzeige bearbeiten: ','Edit display: '):t('Anzeige einrichten: ','Set up display: '))+person.name);actions.append(edit);
    if(room){const go=button(p,t('Starten','Start'),()=>start(person.id),'active');go.setAttribute('aria-label',t('Anzeige starten: ','Start display: ')+person.name);actions.append(go)}
   }
   line.append(copy,actions);row.append(line);
   if(room&&s.id!==person.id){const url=el(p,'input');url.readOnly=true;url.value='?wall=1&wall_room='+person.id;url.addEventListener('focus',()=>url.select());const l=el(p,'label',t('Adresse zum Anhängen in der Kiosk-App','Address to append in the kiosk app'),'settings-field');l.append(url);row.append(l)}
   if(s.id===person.id)row.append(form(person));box.append(row);
  }
  box.append(alarm());
 }
 box.addEventListener('toggle',()=>{if(s.open===box.open)return;s.open=box.open;draw();if(box.open&&!s.rooms)send({action:'room_list'})});draw();
}

// Messages inside the household and with connected households. The data has its own endpoint, stays
// in memory here and is redrawn in place, so that nobody loses the sentence they are writing.
import {serverMessage} from './server-messages.js?v=0.91.0-beta.14';
import {displayDate,drawSoon} from './design-system.js?v=0.91.0-beta.14';
import {rowMenu} from './menu-ui.js?v=0.91.0-beta.14';
import {paintAvatar} from './person-photo.js?v=0.91.0-beta.14';
import {installOwnPage,scopeOf,readDue,readDone,readLost,offlineText} from './own-page.js?v=0.91.0-beta.14';
import {el,button} from './wall-widgets.js?v=0.91.0-beta.14';
import {MAX_SECONDS,canRecord,clock,forgetMedia,mediaNode,mediaWord,photoOf,record as recordVoice,stopVoice,voicePlayer} from './message-media.js?v=0.91.0-beta.14';

const installed=new WeakSet(),records=new WeakMap(),TTL=30000,LIMIT=2000;
const isChild=p=>p.data?.access?.role==='child';
export const messagesOn=p=>p.data?.preferences?.messages_enabled===true&&!p.demoActive&&(!p.data?.access?.restricted||isChild(p)&&p.data.access.child_messages===true);
function record(p){
 let r=records.get(p);const scope=scopeOf(p);
 if(!r||r.scope!==scope){if(r)drop(p,r);r={scope,view:null,at:0,pending:null,error:'',room:'',open:null,text:{},reply:null,picked:'',mode:'',form:null,query:'',found:null,stick:true,typing:false,nodes:new Map(),attach:null,mic:null};records.set(p,r)}
 return r;
}
function drop(p,r){r.cancel?.();clearTimeout(r.timer);r.mic?.cancel?.();forgetMedia(p)}
// What people wrote themselves is never translated.
const own=n=>{n.dataset.noI18n='';return n};
const label=(b,text)=>{b.setAttribute('aria-label',text);return b};
const lang=p=>/^[a-z]{2}/.test(String(p.hass?.locale?.language||''))?p.hass.locale.language:'en';
const words=p=>p.constructor.messageWords;
function when(p,at){
 const zone=p.hass?.config?.time_zone||undefined,d=new Date(at);
 try{return {day:new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(d),clock:new Intl.DateTimeFormat(lang(p),{timeZone:zone,hour:'2-digit',minute:'2-digit'}).format(d)}}
 catch{return {day:String(at).slice(0,10),clock:String(at).slice(11,16)}}
}
const before=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-n);return d.toISOString().slice(0,10)};
const dayName=(p,t,day)=>day===p.data.today?t('Heute','Today'):day===before(p.data.today,1)?t('Gestern','Yesterday'):displayDate(day);
const roomName=(t,x)=>x.kind==='home'?t('Alle zu Hause','Everyone at home'):x.title||t('Gespräch','Conversation');
export const unreadCount=p=>{const r=records.get(p);return r?.view?r.view.rooms.reduce((n,x)=>n+(x.muted?0:x.unread),0):0};

// ---- data --------------------------------------------------------------------------------------
function accept(p,r,x){
 if(x.open&&x.open.id===r.room){r.open=x.open;delete x.open}
 r.view=x;r.at=Date.now();r.error='';if(r.room&&!x.rooms.some(y=>y.id===r.room)){r.room='';r.open=null}
}
export function loadMessages(p,force=false){
 const r=record(p);if(!messagesOn(p)||r.pending||!readDue(p,r,TTL,force))return r.pending;
 const before=unreadCount(p),first=!r.view;
 r.pending=p.request('messages',r.room?{action:'open',room:r.room}:{action:'read'}).then(x=>{if(records.get(p)!==r)return;readDone(r);accept(p,r,x);refresh(p,r,first||before!==unreadCount(p))})
  .catch(e=>{if(records.get(p)!==r||readLost(p,r,e,()=>loadMessages(p,true),()=>{r.error=offlineText(r,words(p));refresh(p,r)}))return;r.error=serverMessage(p,e);if(r.room&&!r.open)r.room='';refresh(p,r)}).finally(()=>{r.pending=null;if(r.again){r.again=false;loadMessages(p,true)}});
 return r.pending;
}
async function send(p,payload){
 const r=record(p);r.error='';
 try{const x=await p.request('messages',payload);if(records.get(p)!==r)return null;accept(p,r,x);return x}
 catch(e){r.error=serverMessage(p,e);return null}finally{if(records.get(p)===r)refresh(p,r)}
}
// The page listens for "something is new" and then asks. Without a live connection it asks now and then.
function listen(p,r){
 const conn=p.hass?.connection;if(r.conn===conn&&(r.cancel||r.starting))return;
 r.cancel?.();r.cancel=null;r.conn=conn;if(!conn?.subscribeMessage)return;r.starting=true;
 Promise.resolve().then(()=>conn.subscribeMessage(()=>{if(records.get(p)!==r)return;clearTimeout(r.timer);r.timer=setTimeout(()=>{if(r.pending)r.again=true;else loadMessages(p,true);p.constructor.connectedNews?.(p)},150)},{type:'haushalt_planer/messages_live',...(p.accessSession?{session:p.accessSession}:{})}))
  .then(cancel=>{r.starting=false;if(records.get(p)!==r||p.isConnected===false)cancel?.();else r.cancel=cancel}).catch(()=>{r.starting=false});
}
function markSeen(p,r){
 const room=r.view?.rooms.find(x=>x.id===r.room),last=r.open?.rows.at(-1);if(!room?.unread||!last||p.ownerDocument.hidden||r.seen===last.id)return;
 r.seen=last.id;p.request('messages',{action:'seen',room:room.id,id:last.id}).then(x=>{if(records.get(p)===r){accept(p,r,x);refresh(p,r)}}).catch(()=>{r.seen=''});
}

// ---- drawing -----------------------------------------------------------------------------------
/** Draws what changed. The field someone is writing in stays untouched. */
function refresh(p,r,cards=false){
 if(p.isConnected===false)return;badge(p);
 const host=p.shadowRoot?.querySelector('.chat');
 if(!host||r.mode||(host.dataset.chatRoom||'')!==r.room){if(host||cards&&p.shadowRoot?.querySelector('.message-card'))if(!r.mode&&!p.activeDialog)redraw(p,r);return}
 const t=words(p),list=host.querySelector('.chat-rooms');if(!list&&!host.querySelector('.chat-log')){redraw(p,r);return}list?.replaceWith(roomList(p,t,r));
 const log=host.querySelector('.chat-log');if(log)fillLog(p,t,r,log);
 const note=host.querySelector('.chat-error');if(note){note.textContent=r.error;note.hidden=!r.error}
}
function redraw(p,r){const host=p.shadowRoot?.querySelector('.chat');if(!host){drawSoon(p);return}host.replaceWith(chat(p,words(p),r))}
function badge(p){
 const n=unreadCount(p),t=words(p);
 for(const b of p.shadowRoot?.querySelectorAll('nav [data-action="messages"],.workspace-sidebar [data-action="messages"],[data-chat-open]')||[]){
  let mark=b.querySelector('.nav-count');if(!n){mark?.remove();continue}
  if(!mark){mark=el(p,'span',null,'nav-count');b.append(mark)}mark.textContent=n>99?'99+':String(n);mark.title=t('Ungelesen','Unread');
 }
}
const ICONS={home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',group:'M9 5a3.5 3.5 0 1 0 0 7 3.500 3.500 0 0 0 0-7ZM3 20c0-3.500 2.500-5.500 6-5.500s6 2 6 5.500M16 5.500a3 3 0 0 1 0 6M17.500 15c2.300.500 3.500 2.300 3.500 5',link:'M3 11l5-4.500 5 4.500v7H3zM13 18h8v-7l-5-4.500-1.500 1.300',circle:'M12 4l4 3.500V11H8V7.500zM5.500 13l4 3.500V20h-8v-3.500zM18.500 13l4 3.500V20h-8v-3.500z'};
function face(p,room){
 const n=el(p,'span',null,'chat-face');n.setAttribute('aria-hidden','true');
 const person=room.kind==='direct'?(p.data.people||[]).find(x=>x.id===room.people.find(y=>y!==record(p).view.person)):null;
 if(person)paintAvatar(p,n,person);else if(ICONS[room.kind])n.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+ICONS[room.kind]+'"/></svg>';else n.textContent=(room.title||'?').slice(0,1).toUpperCase();
 return n;
}
function openRoom(p,r,id){discard(p,r);stopVoice(p);r.nodes.clear();r.room=id;r.open=null;r.reply=null;r.picked='';r.mode='';r.stick=true;r.error='';r.seen='';redraw(p,r);r.pending?r.again=true:loadMessages(p,true)}
function lastText(p,t,x){const out=[];if(!x.mine)out.push(own(el(p,'span',x.name+': ')));if(x.media)out.push(el(p,'span',mediaWord(t,x.media)+(x.text?': ':'')));if(x.text)out.push(own(el(p,'span',x.text)));return out}
function roomList(p,t,r){
 const box=el(p,'div',null,'chat-rooms');
 for(const x of r.view.rooms){
  const b=button(p,'',()=>openRoom(p,r,x.id),'chat-entry'),copy=el(p,'span',null,'chat-entry-copy'),top=el(p,'span',null,'chat-entry-top');b.dataset.chatEntry=x.id;
  const name=el(p,'strong',roomName(t,x));if(x.kind!=='home')own(name);top.append(name);
  if(x.last){const at=when(p,x.last.at);top.append(el(p,'small',at.day===p.data.today?at.clock:dayName(p,t,at.day)))}
  const last=el(p,'span',null,'chat-entry-last');if(x.last)last.append(...(x.last.gone?[t('Nachricht gelöscht','Message deleted')]:[...lastText(p,t,x.last)]));else last.textContent=x.asked?t('Einladung in diese Gruppe','Invitation to this group'):t('Noch keine Nachrichten','No messages yet');
  copy.append(top,last);b.append(face(p,x),copy);if(x.home&&x.kind==='pair')copy.append(own(el(p,'small',x.home)));
  if(x.muted)copy.append(el(p,'small',t('Stumm','Muted')));if(x.unread){const n=el(p,'span',x.unread>99?'99+':String(x.unread),'nav-count');n.title=t('Ungelesen','Unread');b.append(n)}
  b.setAttribute('aria-current',String(r.room===x.id));box.append(b);
 }
 return box;
}
function stateText(t,x){return x.state==='wait'?t('Wartet auf Verbindung','Waiting for the connection'):x.state==='failed'?t('Nicht zugestellt','Not delivered'):x.read.length?t('Gelesen: ','Read: ')+x.read.join(', '):''}
function messageRow(p,t,r,x,named){
 const row=el(p,'div',null,'chat-row'),at=when(p,x.at);row.classList.toggle('is-mine',x.mine);row.dataset.chatMessage=x.id;
 if(named)row.append(own(el(p,'small',x.name,'chat-name')));
 if(x.media&&!x.gone){const key=x.id+x.media.have;let n=r.nodes.get(key);if(!n){n=mediaNode(p,t,x.media,x.mine?t('dir','you'):x.name,()=>p.request('messages',{action:'media',room:r.room,id:x.id}).then(y=>y.media));r.nodes.set(key,n)}row.classList.add('has-media');row.append(n)}
 const bubble=button(p,'',()=>{r.picked=r.picked===x.id?'':x.id;refresh(p,r);p.shadowRoot.querySelector('[data-chat-message="'+x.id+'"] .chat-bubble')?.focus({preventScroll:true})},'chat-bubble');bubble.setAttribute('aria-expanded',String(r.picked===x.id));bubble.disabled=x.gone;if(x.media&&!x.text&&!x.gone&&!x.reply)bubble.classList.add('is-bare');
 if(x.reply){const q=el(p,'span',null,'chat-quote');q.append(own(el(p,'strong',x.reply.name)));q.append(x.reply.gone?el(p,'span',t('Nachricht gelöscht','Message deleted')):x.reply.text?own(el(p,'span',x.reply.text)):el(p,'span',x.reply.media?mediaWord(t,x.reply.media):''));bubble.append(q)}
 bubble.append(x.gone?el(p,'em',t('Nachricht gelöscht','Message deleted')):own(el(p,'span',x.text,'chat-text')),el(p,'span',at.clock+(x.sent?' · '+t('geschrieben um ','written at ')+when(p,x.sent).clock:''),'chat-time'));row.append(bubble);
 if(x.re.length){const line=el(p,'div',null,'chat-reactions'),sums=new Map();for(const e of x.re)sums.set(e.emoji,[...(sums.get(e.emoji)||[]),e]);for(const [emoji,all] of sums){const n=own(el(p,'span',emoji+(all.length>1?' '+all.length:'')));n.title=all.map(e=>e.name).join(', ');n.setAttribute('role','img');n.setAttribute('aria-label',emoji+' '+n.title);line.append(n)}row.append(line)}
 const state=x.mine&&!x.gone?stateText(t,x):'';if(state)row.append(el(p,'small',state,x.state==='failed'?'chat-state care-late':'chat-state'));
 if(x.state==='failed'&&!x.gone)row.append(button(p,t('Noch einmal senden','Send again'),()=>send(p,{action:'again',room:r.room,id:x.id}),'chat-again'));
 if(r.picked===x.id){
  const bar=el(p,'div',null,'chat-tools'),faces=el(p,'div',null,'chat-emoji');bar.setAttribute('role','group');label(bar,t('Zu dieser Nachricht','For this message'));
  for(const e of r.view.emoji){const mine=x.re.some(y=>y.mine&&y.emoji===e),b=label(button(p,e,()=>{r.picked='';send(p,{action:'react',room:r.room,id:x.id,emoji:mine?'':e})}),t('Reagieren mit ','React with ')+e);b.setAttribute('aria-pressed',String(mine));own(b);faces.append(b)}
  const closed=r.view.rooms.find(y=>y.id===r.room)?.closed;if(!closed)bar.append(faces,button(p,t('Antworten','Reply'),()=>{r.reply=x;r.picked='';redraw(p,r);p.shadowRoot.querySelector('.chat-write textarea')?.focus({preventScroll:true})}));
  if(x.text&&p.ownerDocument.defaultView.navigator.clipboard)bar.append(button(p,t('Kopieren','Copy'),async()=>{try{await p.ownerDocument.defaultView.navigator.clipboard.writeText(x.text)}catch{}r.picked='';refresh(p,r)}));
  if(x.mine)bar.append(button(p,t('Für alle löschen','Delete for everyone'),async()=>{if(await p.confirmDialog(t('Diese Nachricht für alle löschen?','Delete this message for everyone?')))send(p,{action:'delete',room:r.room,id:x.id})},'danger'));
  row.append(bar);
 }
 return row;
}
function fillLog(p,t,r,log){
 const nodes=[],bottom=log.scrollHeight-log.scrollTop-log.clientHeight<60||r.stick,height=log.scrollHeight,top=log.scrollTop;
 if(!r.open)nodes.push(el(p,'p',t('Wird geladen …','Loading …'),'caption'));
 else{
  if(r.open.more)nodes.push(button(p,t('Ältere Nachrichten','Older messages'),async()=>{const old=r.open.rows,first=old[0];try{const x=await p.request('messages',{action:'open',room:r.room,before:first.at});if(records.get(p)!==r||x.open.id!==r.room)return;r.older=true;r.open={...x.open,rows:[...x.open.rows,...old]};fillLog(p,t,r,log)}catch(e){r.error=serverMessage(p,e);refresh(p,r)}},'chat-older'));
  let day='',from='';const several=(r.view.rooms.find(x=>x.id===r.room)?.names.length||0)>2||r.view.rooms.find(x=>x.id===r.room)?.kind==='circle';
  for(const x of r.open.rows){const d=when(p,x.at).day;if(d!==day){nodes.push(el(p,'p',dayName(p,t,d),'chat-day'));day=d;from=''}const who=x.mine?'':x.name;nodes.push(messageRow(p,t,r,x,several&&!x.mine&&who!==from));from=who||'-'}
  if(!r.open.rows.length)nodes.push(el(p,'p',t('Noch keine Nachrichten. Schreib die erste.','No messages yet. Write the first one.'),'caption'));
 }
 log.replaceChildren(...nodes);r.stick=false;
 const place=()=>{log.scrollTop=r.older?log.scrollHeight-height+top:bottom?log.scrollHeight:top;r.older=false};place();if(!log.isConnected)queueMicrotask(place);
 markSeen(p,r);
}
// ---- photos and voice messages -------------------------------------------------------------------------
function discard(p,r){r.mic?.cancel?.();r.mic=null;if(r.attach?.url)p.ownerDocument.defaultView.URL.revokeObjectURL(r.attach.url);r.attach=null}
const GLYPH={photo:'<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.200"/>',mic:'<rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>'};
function icon(p,name,text,run){const b=label(button(p,'',run,'chat-icon'),text);b.title=text;b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+GLYPH[name]+'</svg>';return b}
/** What will go out with the next message: a photo, a recording, or the running recording itself. */
function attachments(p,t,r,form,box,area){
 const again=()=>attachments(p,t,r,form,box,area);form.classList.toggle('is-recording',!!r.mic);box.replaceChildren();
 if(r.mic){
  const time=el(p,'strong',clock(r.mic.secs||0),'chat-rec-time');r.mic.tick=n=>{r.mic.secs=n;time.textContent=clock(n)};
  box.append(el(p,'span',null,'chat-rec-dot'),el(p,'span',t('Aufnahme läuft','Recording')),time,button(p,t('Verwerfen','Discard'),()=>{discard(p,r);again();area.focus({preventScroll:true})}),button(p,t('Fertig','Done'),()=>r.mic?.done?.(),'active'));return;
 }
 if(!r.attach)return;
 if(r.attach.kind==='photo'){const img=el(p,'img');img.src=r.attach.url;img.alt=t('Dein Foto','Your photo');box.append(img)}else box.append(voicePlayer(p,t,Math.round(r.attach.secs),async()=>r.attach.url));
 box.append(label(button(p,'×',()=>{stopVoice(p);discard(p,r);again();area.focus({preventScroll:true})},'chat-x'),t('Entfernen','Remove')));
}
function mediaButtons(p,t,r,form,box,area){
 const w=p.ownerDocument.defaultView,file=el(p,'input'),fail=text=>{r.error=text;refresh(p,r)},again=()=>attachments(p,t,r,form,box,area);file.type='file';file.accept='image/*';file.hidden=true;file.tabIndex=-1;label(file,t('Foto auswählen','Choose a photo'));file.addEventListener('input',e=>e.stopPropagation());
 file.addEventListener('change',async e=>{e.stopPropagation();const picked=file.files?.[0];file.value='';if(!picked)return;try{const x=await photoOf(p,picked);discard(p,r);r.error='';r.attach={...x,url:w.URL.createObjectURL(await (await w.fetch('data:image/jpeg;base64,'+x.data)).blob())};again();refresh(p,r);area.focus({preventScroll:true})}catch{fail(t('Das Foto konnte nicht gelesen werden. Bitte ein anderes wählen.','Could not read the photo. Please choose another one.'))}});
 const out=[file,icon(p,'photo',t('Foto senden','Send a photo'),()=>file.click())];
 if(canRecord(p))out.push(icon(p,'mic',t('Sprachnachricht aufnehmen','Record a voice message'),async()=>{
  if(r.mic)return;discard(p,r);stopVoice(p);r.error='';const mic=r.mic={secs:0,cancel:()=>{mic.off=true}};
  try{
   const rec=await recordVoice(p,n=>mic.tick?.(n));if(mic.off||r.mic!==mic){rec.cancel();return}Object.assign(mic,rec);again();refresh(p,r);box.querySelector('.active')?.focus({preventScroll:true});
   const x=await rec.result;if(r.mic!==mic)return;r.mic=null;r.attach=x;if(!x)r.error=t('Die Aufnahme war zu kurz.','The recording was too short.');again();refresh(p,r);form.querySelector('[type=submit]')?.focus({preventScroll:true});
  }catch{if(r.mic===mic)r.mic=null;again();fail(t('Das Mikrofon ist nicht erlaubt. Bitte erlaube es im Browser oder in der App.','The microphone is not allowed. Please allow it in the browser or in the app.'))}
 }));return out;
}
function writeBox(p,t,r,room){
 const form=el(p,'form',null,'chat-write'),area=el(p,'textarea'),go=el(p,'button',t('Senden','Send'),'active');go.type='submit';area.rows=1;area.maxLength=LIMIT;area.value=r.text[room.id]||'';label(area,t('Nachricht schreiben','Write a message'));area.placeholder=t('Nachricht','Message');area.enterKeyHint='send';own(area);
 const grow=()=>{area.style.height='auto';area.style.height=Math.min(area.scrollHeight+2,160)+'px'};
 for(const type of ['input','change'])area.addEventListener(type,e=>{e.stopPropagation();r.text[room.id]=area.value;grow()});
 area.addEventListener('focus',()=>{r.typing=true});area.addEventListener('blur',()=>{r.typing=false});
 const submit=async()=>{const text=area.value.trim();if(!text&&!r.attach||r.sending||r.mic)return;r.sending=go.disabled=true;r.stick=true;const {url,...media}=r.attach||{},x=await send(p,{action:'send',room:room.id,text,...(r.attach?{media}:{}),...(r.reply?{reply:r.reply.id}:{})});r.sending=go.disabled=false;if(!x)return;discard(p,r);extra.replaceChildren();r.text[room.id]='';area.value='';grow();if(r.reply){r.reply=null;form.querySelector('.chat-replying')?.remove()}area.focus({preventScroll:true})};
 area.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&p.ownerDocument.defaultView.matchMedia('(pointer:fine)').matches){e.preventDefault();submit()}});
 form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();submit()});
 if(r.reply){const q=el(p,'div',null,'chat-replying'),copy=el(p,'span',null,'chat-quote');copy.append(own(el(p,'strong',r.reply.name)),r.reply.text?own(el(p,'span',r.reply.text)):el(p,'span',r.reply.media?mediaWord(t,r.reply.media.kind):''));q.append(copy,label(button(p,'×',()=>{r.reply=null;q.remove();area.focus({preventScroll:true})},'chat-x'),t('Antwort verwerfen','Discard reply')));form.append(q)}
 const extra=el(p,'div',null,'chat-attach');attachments(p,t,r,form,extra,area);form.append(extra,...mediaButtons(p,t,r,form,extra,area),area,go);return form;
}
function roomMenu(p,t,r,room){
 const items=[],entry=(name,icon,run,cls='')=>{const b=button(p,name,run,cls);b.dataset.menuIcon=icon;items.push(b)};
 if(room.muted)entry(t('Wieder Mitteilungen senden','Send notifications again'),'bell',()=>send(p,{action:'mute',room:room.id,until:''}));
 else{entry(t('8 Stunden stumm','Mute for 8 hours'),'hide',()=>send(p,{action:'mute',room:room.id,until:'hours'}));entry(t('Dauerhaft stumm','Mute until I change it'),'hide',()=>send(p,{action:'mute',room:room.id,until:'open'}))}
 if(room.kind==='circle')entry(t('Wer ist dabei?','Who takes part?'),'list',()=>circleForm(p,r,room));
 if(!isChild(p))for(const [days,name] of [[30,t('30 Tage aufbewahren','Keep for 30 days')],[90,t('90 Tage aufbewahren','Keep for 90 days')],[365,t('Ein Jahr aufbewahren','Keep for one year')]])if(days!==room.keep)entry(name,'clock',async()=>{if(days>room.keep||await p.confirmDialog(t('Ältere Nachrichten werden hier für alle im Haushalt gelöscht.','Older messages are deleted here for everyone in the household.')))send(p,{action:'keep',room:room.id,days})});
 entry(t('Verlauf leeren','Clear history'),'delete',async()=>{if(await p.confirmDialog(t('Den Verlauf bei dir leeren? Die anderen sehen ihn weiterhin.','Clear the history for you? The others still see it.')))send(p,{action:'clear',room:room.id}).then(x=>{if(x)openRoom(p,r,room.id)})},'danger');
 entry(t('Meine Nachrichten für alle löschen','Delete my messages for everyone'),'delete',async()=>{if(await p.confirmDialog(t('Alle deine Nachrichten in diesem Gespräch bei allen löschen? Das lässt sich nicht rückgängig machen.','Delete all your messages in this conversation for everyone? This cannot be undone.')))send(p,{action:'clear',room:room.id,mine:true}).then(x=>{if(x)openRoom(p,r,room.id)})},'danger');
 if(['group','direct','pair','circle'].includes(room.kind))entry(t('Gespräch verlassen','Leave conversation'),'skip',async()=>{if(await p.confirmDialog(t('Dieses Gespräch verlassen?','Leave this conversation?')))send(p,{action:'leave',room:room.id}).then(()=>redraw(p,r))},'danger');
 return rowMenu(p,t('Weitere Aktionen: ','More actions: ')+roomName(t,room),items);
}
function circleForm(p,r,room){r.mode='circle';r.error='';r.form={name:room.title,people:[],far:[],remove:[]};redraw(p,r);p.shadowRoot.querySelector('.chat :is(input,button)')?.focus({preventScroll:true})}
function members(p,t,room,leave){
 const list=el(p,'div',null,'chat-members');for(const x of room.circle){const line=el(p,'div',null,'care-row'),copy=el(p,'div',null,'care-copy');copy.append(own(el(p,'strong',x.name)),x.home?own(el(p,'small',x.home)):el(p,'small',t('Bei euch','In your home')));line.append(copy);if(x.state==='asked')line.append(el(p,'small',t('Noch keine Antwort','No answer yet')));if(leave&&!x.mine)line.append(leave(x));list.append(line)}return list;
}
const RELAY=['Der Haushalt, der die Gruppe anlegt, leitet die Nachrichten weiter. Die anderen Haushalte brauchen dafür keine Verbindung untereinander.','The household that creates the group passes the messages on. The other households need no connection with each other.'];
/** Nobody lands in a group by surprise: first the names, then yes or no. */
function askBox(p,t,r,room){
 const box=el(p,'section',null,'care-editor'),answer=yes=>send(p,{action:'circle_answer',room:room.id,yes}).then(x=>{if(!x)return;if(yes)openRoom(p,r,room.id);else{r.room='';r.open=null;redraw(p,r)}});
 box.append(own(el(p,'h2',room.title)),el(p,'p',t('Ihr seid in eine Gruppe über mehrere Haushalte eingeladen. Alle, die mitmachen, sehen deinen Namen und was du dort schreibst.','You are invited to a group across several households. Everyone who takes part sees your name and what you write there.')),members(p,t,room),el(p,'small',t(...RELAY),'care-hint'));if(r.error)box.append(Object.assign(el(p,'p',r.error,'error'),{role:'alert'}));
 const foot=el(p,'div',null,'care-footer');foot.append(button(p,t('Nein, danke','No, thanks'),()=>answer(false)),button(p,t('Mitmachen','Take part'),()=>answer(true),'active'));box.append(foot);return box;
}
function circleBox(p,t,r){
 const f=r.form,room=r.view.rooms.find(x=>x.id===r.room),box=el(p,'section',null,'care-editor'),part=(name,...n)=>{const s=el(p,'div',null,'care-part');s.append(el(p,'h3',name),...n);box.append(s);return s},edit=room.keeper&&!isChild(p)&&!room.closed;
 box.append(edit?el(p,'h2',t('Gruppe bearbeiten','Edit group')):own(el(p,'h2',room.title)));
 if(edit){const i=el(p,'input');i.maxLength=60;i.value=f.name;hold(i,()=>{f.name=i.value});box.append(field(p,t('Name der Gruppe','Name of the group'),i))}
 part(t('Wer ist dabei?','Who takes part?'),members(p,t,{...room,circle:room.circle.filter(x=>!f.remove.includes(x.key))},edit?x=>label(button(p,'×',()=>{f.remove.push(x.key);redraw(p,r)},'chat-x'),t('Aus der Gruppe nehmen: ','Remove from the group: ')+x.name):null));
 if(edit){const has=ref=>room.circle.some(y=>y.ref===ref&&!f.remove.includes(y.key));pickers(p,t,r,part,(x,link)=>!has(link?link+':'+x.id:x.id))}
 box.append(el(p,'small',t(...RELAY),'care-hint'));if(r.error)box.append(Object.assign(el(p,'p',r.error,'error'),{role:'alert'}));
 const foot=el(p,'div',null,'care-footer'),back=()=>{r.mode='';r.error='';redraw(p,r)};foot.append(button(p,edit?t('Abbrechen','Cancel'):t('Schließen','Close'),back));if(edit)foot.append(button(p,t('Speichern','Save'),async()=>{const x=await send(p,{action:'circle_edit',room:room.id,name:f.name,people:f.people,far:f.far,remove:f.remove});if(x)r.mode='';redraw(p,r)},'active'));box.append(foot);return box;
}
function conversation(p,t,r){
 const room=r.view.rooms.find(x=>x.id===r.room);if(room.asked)return askBox(p,t,r,room);const box=el(p,'section',null,'chat-room'),head=el(p,'div',null,'chat-head'),copy=el(p,'div',null,'care-copy');
 const name=el(p,'h2',roomName(t,room));if(room.kind!=='home')own(name);copy.append(name,own(el(p,'small',[room.names.join(', '),room.kind==='pair'?room.home:''].filter(Boolean).join(' · '))));
 head.append(label(button(p,'‹',()=>{const id=r.room;r.room='';r.open=null;r.reply=null;redraw(p,r);p.shadowRoot.querySelector('[data-chat-entry="'+id+'"]')?.focus({preventScroll:true})},'chat-back'),t('Zurück zu allen Gesprächen','Back to all conversations')),copy,roomMenu(p,t,r,room));
 const log=el(p,'div',null,'chat-log');log.setAttribute('role','log');label(log,t('Verlauf','History'));log.tabIndex=0;fillLog(p,t,r,log);
 // The newest message stays in view when the keyboard opens or a tablet is turned.
 let end=true;log.addEventListener('scroll',()=>{if(log.clientHeight===height)end=log.scrollHeight-log.scrollTop-log.clientHeight<60},{passive:true});let height=0;const W=p.ownerDocument.defaultView.ResizeObserver;if(W)new W(()=>{height=log.clientHeight;if(end)log.scrollTop=log.scrollHeight}).observe(log);
 const error=Object.assign(el(p,'p',r.error,'error chat-error'),{role:'alert',hidden:!r.error});
 box.append(head,log,error,room.closed?el(p,'p',t('Dieses Gespräch ist beendet. Du kannst es noch lesen.','This conversation has ended. You can still read it.'),'care-note'):writeBox(p,t,r,room));return box;
}

// ---- new conversation, search, settings -------------------------------------------------------------
const field=(p,name,n)=>{const l=el(p,'label',name);l.append(n);return l};
const hold=(n,set)=>{for(const type of ['input','change'])n.addEventListener(type,e=>{e.stopPropagation();set()});return n};
function pickers(p,t,r,part,free=()=>true){
 const f=r.form,group=(name,options,has,flip)=>{const g=el(p,'div',null,'care-chips');g.setAttribute('role','group');g.setAttribute('aria-label',name);for(const [id,n] of options){const b=own(button(p,n,()=>{flip(id);redraw(p,r);p.shadowRoot.querySelector('[data-chat-pick="'+id+'"]')?.focus({preventScroll:true})}));b.dataset.chatPick=id;b.setAttribute('aria-pressed',String(has(id)));g.append(b)}return g},flip=(list,id)=>list.includes(id)?list.filter(x=>x!==id):[...list,id],people=r.view.people.filter(x=>free(x));
 if(people.length)part(t('Im Haushalt','In the household'),group(t('Im Haushalt','In the household'),people.map(x=>[x.id,x.name]),id=>f.people.includes(id),id=>{f.people=flip(f.people,id)}));
 for(const home of r.view.far){const there=home.people.filter(x=>free(x,home.link)),at=id=>f.far.findIndex(x=>x.link===home.link&&x.peer===id);if(!there.length)continue;const s=part(home.home,group(home.home,there.map(x=>[x.id,x.name]),id=>at(id)>=0,id=>{const i=at(id);if(i>=0)f.far.splice(i,1);else f.far.push({link:home.link,peer:id})}));own(s.querySelector('h3'))}
}
function startForm(p,t,r){
 const f=r.form,box=el(p,'section',null,'care-editor'),part=(name,...n)=>{const s=el(p,'div',null,'care-part');s.append(el(p,'h3',name),...n);box.append(s);return s},several=f.people.length+f.far.length>1;
 box.append(el(p,'h2',t('Neues Gespräch','New conversation')),el(p,'p',t('Mehrere Personen bilden eine Gruppe.','Several people form a group.'),'care-hint'));pickers(p,t,r,part);
 if(!r.view.people.length&&!r.view.far.some(x=>x.people.length))box.append(el(p,'p',t('Zum Schreiben braucht jede Person ein eigenes Home-Assistant-Konto, das unter Mitglieder verbunden ist.','To write, each person needs their own Home Assistant account that is linked under Members.'),'care-note'));
 if(several){const i=el(p,'input');i.maxLength=60;i.value=f.name;i.placeholder=t('z. B. Urlaub','e.g. Holiday');hold(i,()=>{f.name=i.value});box.append(field(p,t('Name der Gruppe','Name of the group'),i))}
 if(several&&f.far.length)box.append(el(p,'p',t('Alle werden zuerst gefragt, ob sie mitmachen möchten. ','Everybody is asked first whether they want to take part. ')+t(...RELAY),'care-note'));
 if(r.error)box.append(Object.assign(el(p,'p',r.error,'error'),{role:'alert'}));
 const foot=el(p,'div',null,'care-footer'),go=button(p,t('Gespräch öffnen','Open conversation'),async()=>{const x=await send(p,{action:'start',people:f.people,...(f.far.length?{far:f.far}:{}),...(several?{name:f.name}:{})});if(x){r.mode='';openRoom(p,r,x.room)}else redraw(p,r)},'active');go.disabled=!f.people.length&&!f.far.length;
 foot.append(button(p,t('Abbrechen','Cancel'),()=>{r.mode='';r.error='';redraw(p,r)}),go);box.append(foot);return box;
}
function searchBox(p,t,r){
 const box=el(p,'section',null,'care-editor'),form=el(p,'form',null,'todo-quick'),i=el(p,'input'),go=el(p,'button',t('Suchen','Search'),'active');go.type='submit';i.type='search';i.value=r.query;i.maxLength=60;label(i,t('Nachrichten durchsuchen','Search messages'));hold(i,()=>{r.query=i.value});form.append(i,go);
 form.addEventListener('submit',async e=>{e.preventDefault();e.stopPropagation();const x=await send(p,{action:'search',query:r.query});r.found=x?.found||null;redraw(p,r)});
 box.append(el(p,'h2',t('Suchen','Search')),form);if(r.error)box.append(Object.assign(el(p,'p',r.error,'error'),{role:'alert'}));
 if(r.found&&!r.found.length)box.append(el(p,'p',t('Nichts gefunden.','Nothing found.'),'caption'));
 if(r.found?.length){const list=el(p,'div',null,'chat-rooms');for(const x of r.found){const at=when(p,x.at),b=button(p,'',()=>{r.mode='';openRoom(p,r,x.room)},'chat-entry'),copy=el(p,'span',null,'chat-entry-copy'),room=r.view.rooms.find(y=>y.id===x.room);copy.append(own(el(p,'strong',x.name)),own(el(p,'span',x.text,'chat-entry-last')),el(p,'small',(room?roomName(t,room)+' · ':'')+dayName(p,t,at.day)+', '+at.clock));b.append(copy);list.append(b)}box.append(list)}
 const foot=el(p,'div',null,'care-footer');foot.append(button(p,t('Schließen','Close'),()=>{r.mode='';r.found=null;r.query='';r.error='';redraw(p,r)}));box.append(foot);return box;
}
function prefsBox(p,t,r){
 const f=r.form,box=el(p,'section',null,'care-editor'),part=(name,...n)=>{const s=el(p,'div',null,'care-part');s.append(el(p,'h3',name),...n);box.append(s)};
 box.append(el(p,'h2',t('Deine Einstellungen','Your settings')));
 const g=el(p,'div',null,'care-chips');g.setAttribute('role','group');label(g,t('Mitteilung aufs Handy','Notification on the phone'));
 for(const [id,name] of [['plain',t('Nur wer schreibt','Only who writes')],['text',t('Mit Text','With text')],['off',t('Aus','Off')]]){const b=button(p,name,()=>{f.push=id;redraw(p,r);p.shadowRoot.querySelector('[data-chat-push="'+id+'"]')?.focus({preventScroll:true})});b.dataset.chatPush=id;b.setAttribute('aria-pressed',String(f.push===id));g.append(b)}
 part(t('Mitteilung aufs Handy','Notification on the phone'),g,...(r.view.phone||f.push==='off'?[]:[el(p,'small',t('Für dich ist noch kein Handy gewählt. Du findest die Auswahl unter Einstellungen, Mitglieder, Erinnerungen.','No phone is chosen for you yet. You find it under Settings, Members, Reminders.'),'care-hint')]));
 const l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input');i.type='checkbox';i.setAttribute('role','switch');i.checked=f.receipts;hold(i,()=>{f.receipts=i.checked});l.append(i,el(p,'span',t('Anderen zeigen, was ich gelesen habe','Show others what I have read')));part(t('Lesebestätigung','Read receipts'),l);
 const area=el(p,'textarea');area.rows=4;area.value=f.quick;area.placeholder=[t('Ja, gerne','Yes, please'),t('Bin gleich da','On my way'),t('Ruf mich bitte an','Please call me')].join('\n');hold(area,()=>{f.quick=area.value});own(area);
 part(t('Schnellantworten','Quick replies'),field(p,t('Eine Antwort pro Zeile, höchstens acht','One reply per line, at most eight'),area),el(p,'small',t('Sie erscheinen als große Knöpfe auf deiner Anzeige im Zimmer.','They appear as large buttons on your display in the room.'),'care-hint'));
 if(r.error)box.append(Object.assign(el(p,'p',r.error,'error'),{role:'alert'}));
 const foot=el(p,'div',null,'care-footer');foot.append(button(p,t('Abbrechen','Cancel'),()=>{r.mode='';r.error='';redraw(p,r)}),button(p,t('Speichern','Save'),async()=>{const x=await send(p,{action:'prefs',prefs:{push:f.push,receipts:f.receipts,quick:f.quick.split('\n').map(y=>y.trim()).filter(Boolean)}});if(x)r.mode='';redraw(p,r)},'active'));box.append(foot);return box;
}
function chat(p,t,r){
 const host=el(p,'div',null,'chat');host.dataset.chatRoom=r.room;
 if(!r.view){host.append(r.error?Object.assign(el(p,'p',r.error,'error'),{role:'alert'}):el(p,'p',t('Wird geladen …','Loading …'),'caption'));return host}
 if(!r.view.person){host.append(el(p,'p',t('Dein Konto ist noch keiner Person im Haushalt zugeordnet. Das geht unter Einstellungen, Mitglieder.','Your account is not linked to a person in the household yet. You can do that under Settings, Members.'),'care-note'));return host}
 if(r.mode){host.append({start:startForm,search:searchBox,prefs:prefsBox,circle:circleBox}[r.mode](p,t,r));return host}
 host.classList.toggle('has-room',!!r.room);const side=el(p,'div',null,'chat-side');side.append(roomList(p,t,r));if(r.error&&!r.room)side.append(Object.assign(el(p,'p',r.error,'error'),{role:'alert'}));
 host.append(side,r.room?conversation(p,t,r):el(p,'p',t('Wähle ein Gespräch aus.','Choose a conversation.'),'chat-hint'));return host;
}
function tools(p,t,r){
 const go=mode=>()=>{if(!r.view?.person)return;r.mode=mode;r.error='';r.form=mode==='start'?{people:[],far:[],name:''}:mode==='prefs'?{...r.view.prefs,quick:r.view.prefs.quick.join('\n')}:null;redraw(p,r);p.shadowRoot.querySelector('.chat :is(input,button,textarea)')?.focus({preventScroll:true})};
 const search=button(p,t('Suchen','Search'),go('search')),prefs=button(p,t('Einstellungen','Settings'),go('prefs'));search.dataset.menuIcon='list';prefs.dataset.menuIcon='bell';
 // The page head puts these two behind the dots, like on every other page.
 search.dataset.pageMore=prefs.dataset.pageMore='true';
 return [button(p,t('+ Gespräch','+ Conversation'),go('start'),'active'),search,prefs];
}
function render(p,t,main){
 const r=record(p);const view=el(p,'div',null,'care-view messages-view'),intro=el(p,'div',null,'pageintro'),head=el(p,'div',null,'head'),text=el(p,'div');text.append(el(p,'h2',t('Nachrichten','Messages')),el(p,'p',''));head.append(...tools(p,t,r));intro.append(text,head);
 r.stick=true;view.append(intro,chat(p,t,r));main.append(view);
 // Two columns have room for a conversation right away. A phone starts with the list.
 if(!r.room&&!r.mode&&r.view?.rooms.length&&p.ownerDocument.defaultView.matchMedia('(min-width:1000px)').matches&&!r.auto){r.auto=true;openRoom(p,r,r.view.rooms[0].id)}else loadMessages(p,!r.open&&!!r.room);
}
export function showRoom(p,id){const r=record(p);if(p.busy||p.activeDialog)return;r.room=id||'';r.open=null;r.mode='';r.at=0;p.tab='messages';p.render()}

// ---- start page and children --------------------------------------------------------------------------
export function messageCard(p,t,size,s,{metric,empty,button:btn}){
 const r=record(p);loadMessages(p);if(!r.view)return [empty(r.error||t('Wird geladen …','Loading …'))];
 const n=unreadCount(p),rooms=r.view.rooms.filter(x=>x.last).sort((a,b)=>(b.unread>0)-(a.unread>0)).slice(0,size==='m'?3:6),box=el(p,'div',null,'care-card message-card');
 if(size==='s'){box.append(metric(n,t('ungelesen','unread')));return [box]}
 if(!rooms.length)box.append(empty(t('Noch keine Nachrichten','No messages yet')));
 for(const x of rooms){const row=el(p,'div',null,'care-row'),copy=el(p,'div',null,'care-copy'),name=el(p,'strong',roomName(t,x));if(x.kind!=='home')own(name);copy.append(name,(()=>{const s=el(p,'small');s.append(...(x.last.gone?[t('Nachricht gelöscht','Message deleted')]:lastText(p,t,x.last)));return s})());row.append(copy);if(x.unread)row.append(el(p,'span',String(x.unread),'nav-count'));row.append(label(btn(t('Öffnen','Open'),()=>showRoom(p,x.id)),t('Öffnen: ','Open: ')+roomName(t,x)));box.append(row)}
 return [box];
}
function childSection(p,t){
 const main=p.shadowRoot?.querySelector('main.child-dashboard'),r=record(p);if(!main||!isChild(p)||!messagesOn(p)||main.querySelector('.child-messages'))return;loadMessages(p);
 const box=el(p,'section',null,'child-week-card child-messages messages-view');box.append(el(p,'h2',t('Meine Nachrichten','My messages')),chat(p,t,r));(main.querySelector('.child-medicine')||main.querySelector('.child-tasks')||main.lastElementChild)?.after(box);
}

export function installMessagesUI(Panel,locale){
 if(installed.has(Panel))return;installed.add(Panel);const t=(de,en)=>locale==='de'?de:en;Panel.messageWords=t;
 installOwnPage(Panel,locale,{id:'messages',pref:'messages_enabled',label:['Nachrichten','Messages'],setting:['Nachrichten im Haushalt','Messages in the household'],group:['home','household'],render,
  editing:p=>{const r=records.get(p);return !!r&&(r.typing||!!r.mic||!!r.attach||['prefs','circle'].includes(r.mode))},
  place:p=>{const r=records.get(p);return (r?.room||'')+'|'+(r?.mode||'')},
  leave:(p,allowed)=>{const r=records.get(p);if(!r)return;if(!allowed&&!messagesOn(p)||r.scope!==scopeOf(p)){drop(p,r);records.delete(p);return}if(isChild(p))return;discard(p,r);stopVoice(p);r.nodes.clear();r.mode='';r.picked='';r.typing=false;r.auto=false},
  watch:p=>{if(!messagesOn(p)){if(p.data?.preferences?.connected_enabled===true&&!p.demoActive&&!p.data?.access?.restricted)listen(p,record(p));return}const r=record(p);listen(p,r);loadMessages(p);childSection(p,t);badge(p)}});
 const gone=Panel.prototype.disconnectedCallback;Panel.prototype.disconnectedCallback=function(...args){const r=records.get(this);if(r){drop(this,r);r.cancel=null;r.mic=null;r.nodes.clear()}return gone?.apply(this,args)};
}

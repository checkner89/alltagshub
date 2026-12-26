// Connected households: two Alltagshubs that share exactly what somebody released. The data has its
// own endpoint and stays in memory here. After an outage nothing is guessed: what is not known is
// called unknown.
import {serverMessage} from './server-messages.js?v=0.91.0-beta.15';
import {displayDate,drawSoon} from './design-system.js?v=0.91.0-beta.15';
import {rowMenu} from './menu-ui.js?v=0.91.0-beta.15';
import {installOwnPage,scopeOf,readDue,readDone,readLost,offlineNote} from './own-page.js?v=0.91.0-beta.15';
import {el,button} from './wall-widgets.js?v=0.91.0-beta.15';
import {canScan,scanQR} from './qr-scan.js?v=0.91.0-beta.15';
import {showRoom,messagesOn} from './messages-ui.js?v=0.91.0-beta.15';

const installed=new WeakSet(),records=new WeakMap(),TTL=60000;
export const connectedOn=p=>p.data?.preferences?.connected_enabled===true&&!p.demoActive&&!p.data?.access?.restricted;
function record(p){let r=records.get(p);const scope=scopeOf(p);if(!r||r.scope!==scope){clearTimeout(r?.timer);r={scope,view:null,at:0,pending:null,error:'',link:'',form:null,open:{}};records.set(p,r)}return r}
// What people wrote themselves is never translated.
const own=n=>{n.dataset.noI18n='';return n};
const label=(b,text)=>{b.setAttribute('aria-label',text);return b};
const alert=(p,text)=>Object.assign(el(p,'p',text,'error'),{role:'alert'});
const lang=p=>/^[a-z]{2}/.test(String(p.hass?.locale?.language||''))?p.hass.locale.language:'en';
const zone=p=>p.hass?.config?.time_zone||undefined;
const plus=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const monday=day=>plus(day,-((new Date(day+'T12:00:00Z').getUTCDay()+6)%7));
const weekday=(p,day,style='short')=>new Intl.DateTimeFormat(lang(p),{weekday:style,timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
function local(p,at){const d=new Date(at);try{return {day:new Intl.DateTimeFormat('en-CA',{timeZone:zone(p),year:'numeric',month:'2-digit',day:'2-digit'}).format(d),clock:new Intl.DateTimeFormat(lang(p),{timeZone:zone(p),hour:'2-digit',minute:'2-digit'}).format(d)}}catch{return {day:String(at).slice(0,10),clock:String(at).slice(11,16)}}}
const dayName=(p,t,day)=>day===p.data.today?t('Heute','Today'):day===plus(p.data.today,1)?t('Morgen','Tomorrow'):day===plus(p.data.today,-1)?t('Gestern','Yesterday'):displayDate(day);
const since=(p,t,at)=>{const x=local(p,at);return x.day===p.data.today?x.clock:dayName(p,t,x.day)+', '+x.clock};

// ---- data --------------------------------------------------------------------------------------
function accept(r,x){r.view=x;r.at=Date.now();r.error='';if(!x.links.some(l=>l.id===r.link))r.link=x.links[0]?.id||''}
const typing=r=>!!r.form&&r.form.kind!=='invite-open';
// Asks once a minute as long as the page is there, so that a lost connection never looks current.
function arm(p,r){clearTimeout(r.timer);r.timer=setTimeout(()=>{if(records.get(p)!==r||p.isConnected===false)return;if(p.ownerDocument.hidden)arm(p,r);else loadConnected(p,true)},TTL)}
export function loadConnected(p,force=false){
 const r=record(p);if(!connectedOn(p)||r.pending||!readDue(p,r,TTL,force))return r.pending;
 r.pending=p.request('connected',{action:'read',...(p.token?{token:p.token}:{})}).then(x=>{if(records.get(p)!==r)return;arm(p,r);const plain=v=>v&&JSON.stringify({...v,now:'',links:v.links.map(l=>({...l,last:''}))}),before=plain(r.view),back=readDone(r);accept(r,x);if(back||plain(r.view)!==before){if(!typing(r)&&!p.activeDialog&&!p.hasActiveEditor?.())drawSoon(p);else banner(p)}else for(const l of x.links)for(const n of p.shadowRoot?.querySelectorAll('[data-link-last="'+l.id+'"]')||[])n.textContent=since(p,p.constructor.connectedWords,l.last)})
  .catch(e=>{if(records.get(p)!==r)return;arm(p,r);if(readLost(p,r,e,()=>loadConnected(p,true),()=>{if(!typing(r)&&!p.activeDialog&&!p.hasActiveEditor?.())p.render()}))return;r.error=serverMessage(p,e);if(!r.view)p.render()}).finally(()=>{r.pending=null;if(r.again){r.again=false;loadConnected(p,true)}});
 return r.pending;
}
async function send(p,payload,notice=''){
 const r=record(p);if(p.busy)return null;p.busy=true;r.error='';
 try{const x=await p.request('connected',{...payload,...(p.token?{token:p.token}:{})});if(records.get(p)!==r)return null;accept(r,x);p.notice=notice;return x}
 catch(e){r.error=serverMessage(p,e);return null}finally{p.busy=false;p.render()}
}

// ---- small parts ----------------------------------------------------------------------------------
const hold=(n,set)=>{for(const type of ['input','change'])n.addEventListener(type,e=>{e.stopPropagation();set()});return n};
function field(p,name,n,cls=''){const l=el(p,'label',name,cls);l.append(n);return l}
function input(p,f,key,type='text',extra={}){const i=el(p,'input');i.type=type;Object.assign(i,extra);i.value=f[key]??'';i.dataset.linkField=key;return hold(i,()=>{f[key]=i.value})}
function toggle(p,f,key,text,again){const l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input');i.type='checkbox';i.setAttribute('role','switch');i.checked=f[key]===true;i.dataset.linkField=key;for(const type of ['input','change'])i.addEventListener(type,e=>{e.stopPropagation();f[key]=i.checked;if(again&&type==='change'){p.render();p.shadowRoot.querySelector('[data-link-field="'+key+'"]')?.focus({preventScroll:true})}});l.append(i,el(p,'span',text));return l}
function chips(p,name,options,has,flip,mine=false){const g=el(p,'div',null,'care-chips');g.setAttribute('role','group');label(g,name);for(const [id,text] of options){const b=button(p,text,()=>{flip(id);p.render();p.shadowRoot.querySelector('[data-link-chip="'+id+'"]')?.focus({preventScroll:true})});if(mine)own(b);b.dataset.linkChip=id;b.setAttribute('aria-pressed',String(has(id)));g.append(b)}return g}
function part(p,box,name,...n){const s=el(p,'div',null,'care-part');s.append(el(p,'h3',name),...n);box.append(s);return s}
const hint=(p,text)=>el(p,'small',text,'care-hint'),note=(p,text)=>el(p,'p',text,'care-note');
function foot(p,...buttons){const f=el(p,'div',null,'care-footer');f.append(...buttons.filter(Boolean));return f}
const cancel=(p,t,r)=>button(p,t('Abbrechen','Cancel'),()=>{r.scan?.stop();r.form=null;r.error='';p.render()});
function row(p,title,lines=[],...actions){const x=el(p,'div',null,'care-row'),copy=el(p,'div',null,'care-copy');copy.append(title,...lines.filter(Boolean));x.append(copy);if(actions.length){const a=el(p,'div',null,'care-actions');a.append(...actions);x.append(a)}return x}
function menu(p,name,entries){return rowMenu(p,name,entries.filter(Boolean).map(([text,icon,run,cls])=>{const b=button(p,text,run,cls||'');b.dataset.menuIcon=icon;return b}))}
function section(p,title,cls=''){const s=el(p,'section',null,'care-section link-section '+cls);if(title)s.append(el(p,'h3',title));return s}
const edit=(p,r,form)=>{r.form=form;r.error='';p.render();p.shadowRoot.querySelector('.link-form :is(input,select,button)')?.focus({preventScroll:true})};
const synced=(p,t,link)=>{const n=el(p,'span',null,'link-synced'),at=el(p,'span',since(p,t,link.last));at.dataset.linkLast=link.id;n.append(el(p,'span',t('Letzter Abgleich','Last sync')),' ',at);return n};
const names=(link,ids)=>link.peers.filter(x=>ids.includes(x.id)).map(x=>x.name).join(', ');

// ---- connecting ------------------------------------------------------------------------------------
function start(p,t,r,view){
 const box=el(p,'section',null,'care-empty');box.append(el(p,'h2',t('Zwei Haushalte, ein Überblick','Two households, one overview')),el(p,'p',t('Verbinde dein Alltagshub mit dem von Angehörigen oder dem anderen Elternteil. Jeder entscheidet selbst, was der andere sieht: Medikamente, Termine, Betreuungsplan oder nur Nachrichten.','Connect your Alltagshub with that of relatives or the other parent. Everyone decides what the other side sees: medicines, appointments, the care plan or just messages.')));
 const list=el(p,'ul',null,'link-facts');for(const [de,en] of [['Direkt von Haus zu Haus und zusätzlich verschlüsselt, ohne Server dazwischen.','Directly from home to home with extra encryption, no server in between.'],['Beide brauchen Alltagshub. Nur wer einlädt, muss von außen erreichbar sein, zum Beispiel über Home Assistant Cloud. Wer von euch das ist, ist egal.','Both need Alltagshub. Only the household that invites has to be reachable from outside, for example through Home Assistant Cloud. It does not matter which of you that is.'],['Am Anfang ist nichts geteilt. Trennen geht jederzeit und ohne Zustimmung.','Nothing is shared at the start. You can disconnect at any time, without asking.']])list.append(el(p,'li',t(de,en)));box.append(list);
 if(!view.admin)box.append(note(p,t('Bitte jemanden mit Administratorrechten, die Verbindung einzurichten.','Ask someone with administrator rights to set up the connection.')));else{if(view.unlocked&&(view.self.kind==='internal'||!view.self.url))box.append(note(p,t('Euer Home Assistant hat noch keine Adresse von außen. Am einfachsten lädt euch der andere Haushalt ein.','Your Home Assistant has no address from outside yet. The easiest way is to let the other household invite you.')));box.append(connectButtons(p,t,r,view))}return box;
}
function connectButtons(p,t,r,view){
 if(!view.unlocked)return foot(p,button(p,t('Einstellungen entsperren','Unlock settings'),()=>p.openSettings('edit-general'),'active'));
 // Without an address from outside, being invited is the way that works.
 const shut=view.self.kind==='internal'||!view.self.url;
 return foot(p,button(p,t('Einladen','Invite'),()=>edit(p,r,{kind:'invite',name:view.self.name,url:view.self.url,private:view.self.kind==='internal'}),shut?'':'active'),button(p,t('Einladung annehmen','Accept invitation'),()=>edit(p,r,{kind:'join',name:view.self.name,invite:'',url:'',code:'',private:false}),shut?'active':''));
}
function inviteForm(p,t,r,view){
 const f=r.form,box=el(p,'section',null,'care-editor link-form');box.append(el(p,'h2',t('Haushalt einladen','Invite a household')));
 box.append(field(p,t('So heißt euer Haushalt für die anderen','Name of your household for the others'),input(p,f,'name','text',{maxLength:60,placeholder:t('z. B. Familie Berg','e.g. Berg family')})),field(p,t('Adresse, unter der dein Home Assistant von außen erreichbar ist','Address where your Home Assistant can be reached from outside'),input(p,f,'url','url',{placeholder:'https://',autocomplete:'off'})));
 if(view.self.kind==='internal'||!view.self.url)box.append(note(p,t('Home Assistant kennt noch keine Adresse von außen. Mit Home Assistant Cloud oder einer eigenen Adresse klappt es überall. Alternative: Der andere Haushalt lädt ein.','Home Assistant does not know an address from outside yet. With Home Assistant Cloud or your own address it works everywhere. Alternative: the other household sends the invitation.')));
 box.append(toggle(p,f,'private',t('Wir sind im selben Netz oder per VPN verbunden','We are in the same network or connected by VPN')));if(r.error)box.append(alert(p,r.error));
 box.append(foot(p,cancel(p,t,r),button(p,t('Einladung erstellen','Create invitation'),async()=>{const x=await send(p,{action:'invite',name:f.name,url:f.url,private:f.private});if(x){r.form=null;p.render()}},'active')));return box;
}
function inviteCard(p,t,r,invite){
 const box=el(p,'section',null,'care-editor'),top=el(p,'div',null,'link-top'),body=el(p,'div',null,'link-invite'),copy=el(p,'div',null,'care-part'),img=el(p,'img');img.src='data:image/png;base64,'+invite.qr;img.alt=t('Einladung als QR-Code','Invitation as a QR code');img.width=img.height=220;
 const text=el(p,'textarea');text.readOnly=true;text.rows=3;text.value=invite.text;own(text);label(text,t('Einladung als Text','Invitation as text'));text.addEventListener('focus',()=>text.select());
 const nav=p.ownerDocument.defaultView.navigator,buttons=[];
 if(nav.clipboard)buttons.push(button(p,t('Kopieren','Copy'),async()=>{try{await nav.clipboard.writeText(invite.text);p.notice=t('Kopiert.','Copied.');p.render()}catch{text.focus()}},'active'));
 if(nav.share)buttons.push(button(p,t('Teilen','Share'),()=>nav.share({text:invite.text}).catch(()=>{})));
 top.append(el(p,'h2',t('Deine Einladung','Your invitation')),label(button(p,t('Zurückziehen','Withdraw'),()=>send(p,{action:'invite_cancel',id:invite.id}),'danger'),t('Einladung zurückziehen','Withdraw invitation')));
 copy.append(el(p,'p',t('Schick diesen Text an den anderen Haushalt oder lass den Code scannen. Dort: Verbundene Haushalte, Einladung annehmen.','Send this text to the other household or let them scan the code. There: Connected households, Accept invitation.')),text,el(p,'p',t('Oder zum Vorlesen: ','Or to read out: ')),own(el(p,'strong',invite.code,'link-code')),hint(p,t('Gültig bis ','Valid until ')+local(p,invite.until).clock+'. '+t('Sie funktioniert nur einmal.','It works only once.')),foot(p,...buttons));
 body.append(img,copy);box.append(top,body);return box;
}
// The camera is an offer: it only starts after a tap, and the text field always works.
function scanPart(p,t,r){
 const f=r.form,box=el(p,'div',null,'care-part');if(!canScan(p)){box.append(hint(p,t('Der Code lässt sich in der Home-Assistant-App auf dem Handy scannen. Hier fügst du den Text ein.','You can scan the code in the Home Assistant app on a phone. Here you paste the text.')));return box}
 const go=button(p,t('QR-Code scannen','Scan QR code'),async()=>{
  r.scan?.stop();const wrong=t('Das ist keine Einladung von Alltagshub.','This is not an Alltagshub invitation.'),scan=r.scan=scanQR(p,t,box,{title:t('Einladung scannen','Scan invitation'),text:t('Halte den Code des anderen Haushalts vor die Kamera.','Hold the other household’s code in front of the camera.'),wrong,fits:x=>/^AH1\.[\w-]{8,2000}$/.test(x)});
  go.disabled=true;const value=await scan.result;if(r.scan!==scan)return;r.scan=null;if(records.get(p)!==r||r.form!==f)return;go.disabled=false;
  if(value){f.invite=value;p.notice=t('Code gelesen.','Code read.');p.render();p.shadowRoot.querySelector(f.name?'.link-form .care-footer .active':'.link-form [data-link-field=name]')?.focus({preventScroll:true})}
 });go.dataset.linkScan='';box.append(go);return box;
}
function joinForm(p,t,r){
 const f=r.form,box=el(p,'section',null,'care-editor link-form'),area=el(p,'textarea');area.rows=4;area.value=f.invite;area.dataset.linkField='invite';area.placeholder='AH1.…';own(area);hold(area,()=>{f.invite=area.value});
 box.append(el(p,'h2',t('Einladung annehmen','Accept invitation')),scanPart(p,t,r),field(p,t('Text der Einladung','Text of the invitation'),area));
 const more=el(p,'details',null,'care-more');more.open=!!f.manual;more.addEventListener('toggle',()=>{f.manual=more.open});more.append(el(p,'summary',t('Adresse und Code von Hand eingeben','Enter address and code by hand')),field(p,t('Adresse','Address'),input(p,f,'url','url',{placeholder:'https://',autocomplete:'off'})),field(p,t('Code','Code'),input(p,f,'code','text',{autocomplete:'off',spellcheck:false})));
 box.append(more,field(p,t('So heißt euer Haushalt für die anderen','Name of your household for the others'),input(p,f,'name','text',{maxLength:60,placeholder:t('z. B. Familie Berg','e.g. Berg family')})),toggle(p,f,'private',t('Wir sind im selben Netz oder per VPN verbunden','We are in the same network or connected by VPN')));if(r.error)box.append(alert(p,r.error));
 box.append(foot(p,cancel(p,t,r),button(p,p.busy?t('Wird verbunden …','Connecting …'):t('Verbinden','Connect'),async()=>{const x=await send(p,{action:'join',name:f.name,private:f.private,...(f.invite.trim()?{invite:f.invite}:{url:f.url,code:f.code})});if(x){r.form=null;r.link=x.joined;p.render()}},'active')));return box;
}
function pending(p,t,r,link,view){
 const box=el(p,'section',null,'care-editor link-check');box.append(el(p,'h2',t('Seid ihr das wirklich?','Is it really them?')),el(p,'p',t('Ruf im anderen Haushalt an und vergleicht diese Zahl. Sie muss auf beiden Seiten gleich sein.','Phone the other household and compare this number. It must be the same on both sides.')));
 if(!view.admin){box.append(note(p,t('Bestätigen kann das nur jemand mit Administratorrechten.','Only someone with administrator rights can confirm this.')));return box}
 box.append(own(el(p,'strong',link.number,'link-code')),own(el(p,'p',link.peer_name)));
 if(link.me_ok)box.append(note(p,t('Bestätigt. Es fehlt noch die Bestätigung vom anderen Haushalt.','Confirmed. The other household still has to confirm.')),foot(p,button(p,t('Abbrechen','Cancel'),()=>send(p,{action:'confirm',link:link.id,yes:false}),'danger')));
 else box.append(foot(p,button(p,t('Zahl ist anders','Number differs'),()=>send(p,{action:'confirm',link:link.id,yes:false},t('Die Verbindung wurde verworfen.','The connection was discarded.')),'danger'),button(p,t('Zahl stimmt','Number matches'),()=>send(p,{action:'confirm',link:link.id,yes:true}),'active')));
 if(r.error)box.append(alert(p,r.error));return box;
}

const another=(p,t,r,view)=>[[t('Weiteren Haushalt einladen','Invite another household'),'add',()=>edit(p,r,{kind:'invite',name:view.self.name,url:view.self.url,private:view.self.kind==='internal'})],[t('Weitere Einladung annehmen','Accept another invitation'),'edit',()=>edit(p,r,{kind:'join',name:view.self.name,invite:'',url:'',code:'',private:false})]];
// ---- one home --------------------------------------------------------------------------------------------
const PROBLEM={offline:['Der andere Haushalt ist gerade nicht erreichbar.','The other household cannot be reached right now.'],unknown:['Der andere Haushalt kennt diese Verbindung nicht mehr.','The other household no longer knows this connection.'],refused:['Die Gegenseite konnte sich nicht ausweisen.','The other side could not prove who it is.'],address:['Die Adresse zeigt in ein privates Netz. Bitte Adresse prüfen.','The address leads to a private network. Please check the address.']};
function homeHead(p,t,r,link,view){
 const head=el(p,'section',null,'care-section link-home'),copy=el(p,'div',null,'care-copy'),line=el(p,'div',null,'todo-head'),state=el(p,'small',link.online?t('Verbunden','Connected'):link.last?t('Keine Verbindung, zuletzt ','No connection, last seen ')+since(p,t,link.last):t('Noch nicht verbunden','Not connected yet'),'link-state'+(link.online?' is-online':''));
 copy.append(own(el(p,'h2',link.name)),state);if(link.online&&link.last)state.append(synced(p,t,link));const entries=[];
 if(view.admin&&view.unlocked)entries.push([t('Umbenennen','Rename'),'edit',()=>edit(p,r,{kind:'rename',name:link.own_name||link.peer_name})],link.dials&&[t('Adresse ändern','Change address'),'device',()=>edit(p,r,{kind:'address',url:link.url,private:link.private})],link.dials&&!link.online&&[t('Jetzt neu verbinden','Reconnect now'),'refresh',()=>send(p,{action:'retry'},t('Verbindung wird aufgebaut …','Connecting …'))],
  [t('Verbindung trennen','Disconnect'),'delete',async()=>{if(await p.confirmDialog(t('Verbindung trennen? Alles, was dieser Haushalt geteilt hat, wird hier gelöscht. Eure Freigaben enden sofort.','Disconnect? Everything this household shared is deleted here. Your shares end right away.')+'\n'+link.name))send(p,{action:'disconnect',link:link.id,confirmation:'DISCONNECT_HOUSEHOLD'},t('Verbindung getrennt.','Disconnected.'))},'danger']);
 if(view.admin&&view.unlocked&&!view.invite)entries.splice(-1,0,...another(p,t,r,view));
 line.append(copy);if(entries.length)line.append(menu(p,t('Weitere Aktionen: ','More actions: ')+link.name,entries));
 head.append(line);if(link.joined&&messagesOn(p))head.append(foot(p,button(p,t('Nachricht schreiben','Write a message'),()=>showRoom(p,'l-'+link.id))));if(!link.online&&link.error&&PROBLEM[link.error])head.append(note(p,t(...PROBLEM[link.error])));
 if(link.skew)head.append(note(p,t('Die Uhren beider Home Assistants gehen auseinander. Bitte die Uhrzeit prüfen, sonst kommen Hinweise zu früh oder zu spät.','The clocks of the two Home Assistants differ. Please check the time, otherwise reminders come too early or too late.')));
 if(!link.joined){const me=view.people.find(x=>x.id===view.person);head.append(el(p,'p',t('Möchtest du mitmachen? Die anderen sehen dann deinen Namen und können dir etwas freigeben.','Would you like to take part? The others then see your name and can share something with you.')),me?foot(p,button(p,t('Mitmachen','Take part'),()=>send(p,{action:'member',link:link.id,person:view.person,on:true}),'active')):note(p,t('Dein Konto ist noch keiner Person im Haushalt zugeordnet. Das geht unter Einstellungen, Mitglieder.','Your account is not linked to a person in the household yet. You can do that under Settings, Members.')))}
 return head;
}
// Whoever stops taking part sees first what ends with it.
async function leave(p,t,link,x){
 const e=link.members.find(m=>m.person===x.id)?.ends||{shares:[],plans:[],lists:[]},lines=[x.name+' · '+link.name];
 if(e.shares.length)lines.push(t('Diese Freigaben enden sofort:','These shares end right away:'),...e.shares.map(s=>t(...KIND[s.kind])+(s.name?' · '+s.name:'')));
 if(e.lists.length||e.plans.length)lines.push(t('Das wird auf beiden Seiten gelöscht:','This is deleted on both sides:'),...e.lists,...e.plans);
 lines.push(t('Gespräche mit diesem Haushalt werden hier entfernt. Wer später wieder mitmacht, fängt neu an.','Conversations with this household are removed here. Whoever takes part again later starts afresh.'));
 if(await p.askDialog(lines.join('\n'),{title:t('Nicht mehr mitmachen?','Stop taking part?'),label:t('Mitmachen beenden','Stop taking part'),danger:true})===true)send(p,{action:'member',link:link.id,person:x.id,on:false,confirmation:'LEAVE_HOUSEHOLD'},t('Beendet.','Ended.'));else p.render();
}
function people(p,t,link,view){
 const s=section(p,t('Wer macht mit?','Who takes part?')),rows=view.people.filter(x=>x.mine||link.members.some(m=>m.person===x.id));
 for(const x of rows){const on=link.members.some(m=>m.person===x.id),l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input');i.type='checkbox';i.setAttribute('role','switch');i.checked=on;i.disabled=!x.mine||p.busy;i.dataset.linkMember=x.id;i.addEventListener('change',e=>{e.stopPropagation();if(i.checked)send(p,{action:'member',link:link.id,person:x.id,on:true});else leave(p,t,link,x)});l.append(i,own(el(p,'span',x.name)));s.append(l)}
 s.append(hint(p,t('Erwachsene entscheiden für sich selbst. Der andere Haushalt sieht nur die Namen von denen, die mitmachen.','Adults decide for themselves. The other household only sees the names of those who take part.')));
 s.append(el(p,'h4',t('Drüben machen mit','Taking part over there')),link.peers.length?own(el(p,'p',link.peers.map(x=>x.name).join(', '))):el(p,'p',t('Noch niemand.','Nobody yet.'),'caption'));return s;
}

// What a dose looks like: words first, colour second.
export function doseText(t,x){return x.state==='taken'?t('Genommen','Taken')+(x.clock?' '+x.clock:''):x.state==='skipped'?t('Ausgelassen','Skipped'):x.state==='next'?t('Steht noch an','Still to come'):x.state==='unknown'?t('Unbekannt','Unknown'):x.state==='last'?t('Zuletzt offen','Last seen open'):t('Noch offen','Still open')}
export function dosesOfDay(share,today,online){return share.doses.filter(d=>online?d.day===share.day:d.day>=share.day&&d.day<=(today>share.day?today:share.day)).sort((a,b)=>a.due.localeCompare(b.due))}
function doseRow(p,t,share,d){
 const med=share.meds.find(m=>m.id===d.m)||{name:'',dose:''},x=el(p,'div',null,'care-row link-dose'),copy=el(p,'div',null,'care-copy'),name=med.name?own(el(p,'strong',med.name)):el(p,'strong',t('Medikament','Medicine'));x.dataset.state=d.state;
 copy.append(name);if(med.dose)copy.append(own(el(p,'small',med.dose)));x.append(el(p,'time',d.time,'care-time'),copy,el(p,'span',doseText(t,d),'link-dose-state'));return x;
}
function careCard(p,t,r,link,x,compact=false){
 const s=section(p,'','link-care'),title=el(p,'div',null,'todo-head'),copy=el(p,'div',null,'care-copy');copy.append(own(el(p,'h3',x.name)),el(p,'small',t('Medikamente','Medicines')));if(compact&&link.last){const at=el(p,'small');at.append(synced(p,t,link));copy.append(at)}title.append(copy);s.append(title);
 if(x.state==='paused'){s.append(el(p,'p',t('Gerade nicht geteilt.','Not shared right now.'),'caption'));return s}
 const doses=dosesOfDay(x,p.data.today,!link.since),open=doses.filter(d=>d.state==='open');
 if(link.since)s.append(note(p,t('Keine Verbindung seit ','No connection since ')+since(p,t,link.since)+'. '+t('Was seitdem war, ist hier unbekannt. Frag im Zweifel nach.','What happened since then is not known here. If in doubt, ask.')));
 if(x.plan_changed&&!compact)s.append(note(p,t('Der Plan wurde geändert. Bitte einmal ansehen.','The plan was changed. Please take a look.')));
 for(const d of doses)s.append(doseRow(p,t,x,d));
 for(const m of x.meds.filter(m=>m.needed))s.append(row(p,own(el(p,'strong',m.name||t('Medikament','Medicine'))),[el(p,'small',t('Bei Bedarf','When needed')+(m.last?' · '+t('zuletzt ','last ')+since(p,t,m.last):''))]));
 if(!doses.length&&!x.meds.some(m=>m.needed))s.append(el(p,'p',x.meds.length?t('Heute steht nichts an.','Nothing is due today.'):t('Noch keine Medikamente eingetragen.','No medicines entered yet.'),'caption'));
 for(const m of x.meds.filter(m=>m.low))s.append(el(p,'p',(m.name||t('Medikament','Medicine'))+': '+(m.left===null||m.left===undefined?t('Vorrat ist niedrig','Stock is low'):t('reicht noch '+m.left+(m.left===1?' Tag':' Tage'),'lasts '+m.left+(m.left===1?' more day':' more days'))),'care-late'));
 if(open.length&&x.nudge&&!link.since){const done=x.nudged&&Date.now()-Date.parse(x.nudged)<3600000;s.append(foot(p,Object.assign(button(p,done?t('Erinnerung gesendet','Reminder sent'):t('Freundlich erinnern','Send a friendly reminder'),()=>send(p,{action:'nudge',link:link.id,id:x.id},t('Erinnerung gesendet.','Reminder sent.'))),{disabled:done||p.busy})))}
 if(compact)return s;
 const more=el(p,'details',null,'care-more');more.open=r.open[x.id]===true;more.addEventListener('toggle',()=>{r.open[x.id]=more.open});more.append(el(p,'summary',t('Wann bekomme ich Bescheid?','When am I told?')));
 const change=(key,value)=>send(p,{action:'tell',link:link.id,id:x.id,tell:{...x.tell,[key]:value}}),pick=el(p,'select');for(const [v,n] of [[0,t('Nie','Never')],[30,t('Nach 30 Minuten','After 30 minutes')],[60,t('Nach einer Stunde','After one hour')],[120,t('Nach zwei Stunden','After two hours')]]){const o=el(p,'option',n);o.value=v;pick.append(o)}pick.value=String(x.tell.open);pick.addEventListener('change',e=>{e.stopPropagation();change('open',Number(pick.value))});
 more.append(field(p,t('Eine Einnahme ist noch offen','A dose is still open'),pick));
 for(const [key,de,en] of [['skipped','Etwas wurde ausgelassen','Something was skipped'],['taken','Etwas wurde genommen','Something was taken'],['low','Der Vorrat geht zu Ende','Stock is running low'],['lost','Die Verbindung fehlt, wenn etwas ansteht','There is no connection when something is due']]){const l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input');i.type='checkbox';i.setAttribute('role','switch');i.checked=x.tell[key];i.addEventListener('change',e=>{e.stopPropagation();change(key,i.checked)});l.append(i,el(p,'span',t(de,en)));more.append(l)}
 more.append(hint(p,t('Auf dem Handy steht nie, um welches Medikament es geht.','The phone never says which medicine it is about.')));s.append(more);return s;
}
export function sharedEvents(x,today,days=14){return (x.events||[]).filter(e=>e.end.slice(0,10)>=today&&e.start.slice(0,10)<plus(today,days))}
function calendarCard(p,t,r,link,x){
 const s=section(p,t('Termine von ','Appointments of ')+link.name);if(x.state==='paused'){s.append(el(p,'p',t('Gerade nicht geteilt.','Not shared right now.'),'caption'));return s}
 if(!x.known){s.append(el(p,'p',t('Die Termine sind gerade nicht lesbar.','The appointments cannot be read right now.'),'caption'));return s}
 const rows=sharedEvents(x,p.data.today,28),all=r.open['c'+x.id]===true;if(!rows.length)s.append(el(p,'p',t('Nichts geplant','Nothing planned'),'caption'));
 for(const e of rows.slice(0,all?80:6)){const whole=e.start.length===10,at=whole?{day:e.start<p.data.today?p.data.today:e.start}:local(p,e.start);s.append(row(p,e.title?own(el(p,'strong',e.title)):el(p,'strong',t('Belegt','Busy')),[el(p,'small',dayName(p,t,at.day)+' · '+(whole?t('Ganztägig','All day'):at.clock+' '+t('bis','to')+' '+local(p,e.end).clock)),e.place&&own(el(p,'small',e.place))]))}
 if(rows.length>6)s.append(button(p,all?t('Weniger anzeigen','Show less'):t('Alle anzeigen','Show all'),()=>{r.open['c'+x.id]=!all;p.render()}));return s;
}

// ---- what I share --------------------------------------------------------------------------------------------
const KIND={care:['Medikamente','Medicines'],help:['Hilferuf','Call for help'],calendar:['Termine','Appointments']};
const newShare=view=>({kind:'share',id:'',share:'care',person:view.person,to:[],all:true,ids:[],names:true,doses:true,stock:false,nudge:true,calendars:[],busy:false,places:false,days:14});
function shares(p,t,r,link,view){
 const s=section(p,t('Das teilst du','What you share'));
 if(!link.shares.length)s.append(el(p,'p',t('Noch nichts. Der andere Haushalt sieht nur, wer mitmacht.','Nothing yet. The other household only sees who takes part.'),'caption'));
 for(const x of link.shares){
  const title=el(p,'strong',t(...KIND[x.kind]));if(x.name){title.append(': ',own(el(p,'span',x.name)))}
  const go=until=>send(p,{action:'share_pause',link:link.id,id:x.id,until}),line=row(p,title,[names(link,x.to)?own(el(p,'small',names(link,x.to))):el(p,'small',t('Drüben macht dafür niemand mehr mit','Nobody over there takes part for this any more'),'care-late'),x.paused?el(p,'small',x.paused==='open'?t('Pausiert','Paused'):t('Pausiert bis ','Paused until ')+since(p,t,x.paused),'care-late'):null],
   menu(p,t('Weitere Aktionen: ','More actions: ')+t(...KIND[x.kind])+' '+x.name,[x.kind!=='help'||link.peers.length>1?[t('Bearbeiten','Edit'),'edit',()=>edit(p,r,{...newShare(view),...x.options,kind:'share',id:x.id,share:x.kind,person:x.person,to:x.to.filter(y=>link.peers.some(z=>z.id===y))})]:null,...(x.paused?[[t('Wieder teilen','Share again'),'play',()=>go('')]]:[[t('Eine Stunde pausieren','Pause for one hour'),'clock',()=>go('hour')],[t('Bis morgen pausieren','Pause until tomorrow'),'clock',()=>go('tomorrow')],[t('Pausieren, bis ich es ändere','Pause until I change it'),'hide',()=>go('open')]]),[t('Nicht mehr teilen','Stop sharing'),'delete',async()=>{if(await p.confirmDialog(t('Diese Freigabe beenden? Drüben wird alles davon gelöscht.','End this share? Everything from it is deleted over there.')))send(p,{action:'share_end',link:link.id,id:x.id},t('Freigabe beendet.','Share ended.'))},'danger']]));
  s.append(line);if(x.review)s.append(row(p,el(p,'small',t('Diese Freigabe läuft schon länger. Passt sie noch?','This share has been running for a while. Is it still right?')),[],button(p,t('Ja, passt','Yes, keep it'),()=>send(p,{action:'share_ok',link:link.id,id:x.id}))));
 }
 if(link.about.length)s.append(note(p,t('Jemand aus deinem Haushalt teilt auch etwas über dich: ','Someone in your household also shares something about you: ')+link.about.map(k=>t(...KIND[k])).join(', ')));
 s.append(foot(p,Object.assign(button(p,t('+ Etwas teilen','+ Share something'),()=>edit(p,r,{...newShare(view),to:link.peers.length===1?[link.peers[0].id]:[]}),'active'),{disabled:!link.peers.length})));if(!link.peers.length)s.append(hint(p,t('Das geht, sobald drüben jemand mitmacht.','This works as soon as someone takes part over there.')));
 if(link.log.length){const more=el(p,'details',null,'care-more'),what={started:t('gestartet','started'),changed:t('geändert','changed'),paused:t('pausiert','paused'),resumed:t('fortgesetzt','resumed'),ended:t('beendet','ended')};more.append(el(p,'summary',t('Verlauf deiner Freigaben','History of your shares')));for(const x of link.log)more.append(row(p,el(p,'strong',t(...KIND[x.kind])+(x.name?' · '+x.name:'')),[el(p,'small',since(p,t,x.at)+' · '+(what[x.what]||x.what)+' · '+x.by)]));s.append(more)}
 return s;
}
function calendarsOf(p){return Object.entries(p.hass?.states||{}).filter(([id])=>id.startsWith('calendar.')).map(([id,x])=>[id,x.attributes?.friendly_name||id]).sort((a,b)=>a[1].localeCompare(b[1]))}
function shareForm(p,t,r,link,view){
 const f=r.form,box=el(p,'section',null,'care-editor link-form'),flip=(list,id)=>list.includes(id)?list.filter(x=>x!==id):[...list,id],mine=view.people.filter(x=>x.mine);
 box.append(el(p,'h2',f.id?t('Freigabe bearbeiten','Edit share'):t('Etwas teilen','Share something')));
 if(!f.id)part(p,box,t('Was?','What?'),chips(p,t('Was?','What?'),Object.keys(KIND).map(k=>[k,t(...KIND[k])]),id=>f.share===id,id=>{f.share=id;r.error=''}));
 if(f.share!=='calendar'&&!f.id)part(p,box,t('Von wem?','Whose?'),chips(p,t('Von wem?','Whose?'),mine.map(x=>[x.id,x.name]),id=>f.person===id,id=>{f.person=id;f.ids=[]},true));
 part(p,box,t('Wer darf es sehen?','Who may see it?'),chips(p,t('Wer darf es sehen?','Who may see it?'),link.peers.map(x=>[x.id,x.name]),id=>f.to.includes(id),id=>{f.to=flip(f.to,id)},true));
 if(f.share==='care'){
  const rows=view.medicines.filter(m=>m.person===f.person);
  part(p,box,t('Welche Medikamente?','Which medicines?'),chips(p,t('Welche Medikamente?','Which medicines?'),[['all',t('Alle, auch neue','All, new ones too')],['some',t('Nur ausgewählte','Only selected ones')]],id=>(id==='all')===f.all,id=>{f.all=id==='all'}),...(f.all?[]:[rows.length?chips(p,t('Medikamente','Medicines'),rows.map(m=>[m.id,m.name]),id=>f.ids.includes(id),id=>{f.ids=flip(f.ids,id)},true):el(p,'p',t('Für diese Person ist noch kein Medikament eingetragen.','No medicine has been entered for this person yet.'),'caption')]));
  part(p,box,t('Was sieht der andere Haushalt?','What does the other household see?'),el(p,'p',t('Immer: Uhrzeit und ob es genommen, ausgelassen oder offen ist.','Always: time and whether it was taken, skipped or is open.'),'care-hint'),toggle(p,f,'names',t('Name des Medikaments','Name of the medicine')),toggle(p,f,'doses',t('Dosis','Dose')),toggle(p,f,'stock',t('Wie lange der Vorrat reicht','How long the stock lasts')),toggle(p,f,'nudge',t('Darf freundlich erinnern','May send a friendly reminder')));
 }else if(f.share==='help')box.append(el(p,'p',t('Drückt die Person ihren Hilfeknopf, klingeln die gewählten Handys drüben. Der Knopf auf der Anzeige im Zimmer zählt genauso wie ein echter Knopf in Home Assistant.','When the person presses their help button, the chosen phones over there ring. The button on the room display counts just like a real button in Home Assistant.')),view.callers.includes(f.person)?'':note(p,t('Für diese Person gibt es noch keinen Hilfeknopf. Du richtest ihn unter Einstellungen, Wanddisplay, Anzeige im Zimmer ein.','There is no help button for this person yet. You set it up under Settings, Wall display, Display in a room.')),note(p,t('Kein Ersatz für den Notruf oder ein Hausnotrufgerät.','Not a replacement for emergency services or a personal alarm.')));
 else{
  const all=calendarsOf(p);part(p,box,t('Welche Kalender?','Which calendars?'),all.length?chips(p,t('Welche Kalender?','Which calendars?'),all,id=>f.calendars.includes(id),id=>{f.calendars=flip(f.calendars,id)},true):el(p,'p',t('In Home Assistant gibt es noch keinen Kalender.','There is no calendar in Home Assistant yet.'),'caption'));
  part(p,box,t('Was sieht der andere Haushalt?','What does the other household see?'),toggle(p,f,'busy',t('Nur „Belegt“ zeigen, ohne Titel','Show only "Busy", without titles'),true),...(f.busy?[]:[toggle(p,f,'places',t('Auch den Ort','The place as well'))]),chips(p,t('Zeitraum','Period'),[['7',t('7 Tage','7 days')],['14',t('14 Tage','14 days')],['28',t('28 Tage','28 days')]],id=>f.days===Number(id),id=>{f.days=Number(id)}),hint(p,t('Ausgeblendete Termine bleiben immer hier. Private Termine erscheinen nur als „Belegt“.','Hidden events always stay here. Private events only appear as "Busy".')));
 }
 if(!f.id&&!link.shares.length)box.append(el(p,'p',t('Ausgeblendetes und Privates bleibt bei euch. Wer im anderen Haushalt Home Assistant betreut, könnte dort technisch in die gespeicherten Daten schauen.','Hidden and private things stay with you. People who run Home Assistant in the other household could in theory look into the stored data there.'),'care-hint'));
 if(r.error)box.append(alert(p,r.error));
 const options=f.share==='care'?{all:f.all,ids:f.all?[]:f.ids,names:f.names,doses:f.doses,stock:f.stock,nudge:f.nudge}:f.share==='calendar'?{calendars:f.calendars,busy:f.busy,places:f.places&&!f.busy,days:f.days}:{};
 box.append(foot(p,cancel(p,t,r),button(p,f.id?t('Speichern','Save'):t('Teilen','Share'),async()=>{const x=await send(p,{action:'share_save',link:link.id,...(f.id?{id:f.id}:{}),share:{...(f.id?{}:{kind:f.share,...(f.share==='calendar'?{}:{person:f.person})}),to:f.to,options}},f.id?t('Gespeichert.','Saved.'):t('Wird geteilt.','Now shared.'));if(x){r.form=null;p.render()}},'active')));return box;
}

// ---- where the child is ----------------------------------------------------------------------------------------
// h is always "with us" here; the other side sees the same plan the other way round.
export const PATTERNS=[['week','Eine Woche hier, eine Woche dort','One week here, one week there','hhhhhhhggggggg'],['weekend','Hier, jedes zweite Wochenende dort','Here, every other weekend there','hhhhgghhhhhhhh'],['visit','Dort, jedes zweite Wochenende hier','There, every other weekend here','gggghhgggggggg'],['split','Montag und Dienstag hier, Mittwoch und Donnerstag dort, Wochenende im Wechsel','Monday and Tuesday here, Wednesday and Thursday there, alternating weekends','hhgghhhhhggggg']];
const who=(t,link,us)=>us?t('bei uns','with us'):t('bei ','with ')+link.name;
function grid(p,t,link,days,flip){
 const g=el(p,'div',null,'stay-grid');g.setAttribute('role',flip?'group':'list');for(let i=0;i<7&&days.length;i++)g.append(Object.assign(el(p,'span',weekday(p,plus(monday(days[0].date),i)),'stay-week'),{ariaHidden:'true'}));
 for(const [i,d] of days.entries()){const text=displayDate(d.date)+': '+who(t,link,d.us)+(d.swapped?', '+t('getauscht','swapped'):''),n=flip?button(p,'',()=>flip(i),'stay-day'):el(p,'span',null,'stay-day');n.dataset.us=String(d.us);if(d.date===p.data.today)n.classList.add('is-today');if(d.date<p.data.today)n.classList.add('is-past');n.append(el(p,'b',String(Number(d.date.slice(8)))),el(p,'small',d.us?t('wir','us'):t('dort','there')));if(!flip)n.setAttribute('role','listitem');else n.setAttribute('aria-pressed',String(d.us));label(n,text);g.append(n)}
 return g;
}
const preview=(start,pattern,from,n=28)=>Array.from({length:n},(_,i)=>{const date=plus(from,i),k=Math.round((Date.parse(date)-Date.parse(start))/864e5);return {date,us:pattern[((k%pattern.length)+pattern.length)%pattern.length]==='h'}});
const handover=(p,t,link,x)=>dayName(p,t,x.date)+(x.time?', '+x.time:'')+': '+(x.us?t('kommt zu uns','comes to us'):t('geht zu ','goes to ')+link.name)+(x.place?' · '+x.place:'');
// What is not certain yet in a plan or a list that both homes keep.
function unsure(p,t,link,x,action){
 if(x.stuck)return [note(p,t('Der andere Haushalt konnte den letzten Stand nicht übernehmen.','The other household could not take over the latest state.')),foot(p,button(p,t('Neu abgleichen','Sync afresh'),()=>send(p,{action,link:link.id,id:x.id},t('Wird neu abgeglichen.','Syncing afresh.')),'active'))];
 return x.waiting&&link.since?[hint(p,t('Deine letzte Änderung ist noch nicht drüben angekommen.','Your latest change has not arrived over there yet.'))]:[];
}
const OFFER={no:['Euer Vorschlag wurde abgelehnt.','Your proposal was declined.'],said:['Ihr habt zugestimmt. Es gilt, sobald die Zusage drüben angekommen ist.','You agreed. It counts as soon as your answer has arrived over there.'],clash:['Eure Antworten haben sich überschnitten. Es gilt der bisherige Plan.','Your answers crossed. The previous plan still counts.']};
function stayCard(p,t,r,link,x){
 const s=section(p,'','stay-card'),head=el(p,'div',null,'todo-head'),copy=el(p,'div',null,'care-copy');copy.append(own(el(p,'h3',x.child)));if(x.today!==null)copy.append(el(p,'small',t('Heute Nacht ','Tonight ')+who(t,link,x.today)));head.append(copy,menu(p,t('Weitere Aktionen: ','More actions: ')+x.child,[!x.offer?[t('Plan ändern','Change plan'),'edit',()=>edit(p,r,{kind:'stay',id:x.id,...x.plan})]:null,x.plan&&[t('Tausch vorschlagen','Suggest a swap'),'move',()=>edit(p,r,{kind:'swap',id:x.id,from:p.data.today,to:p.data.today,us:true,note:''})],[t('Plan beenden','End plan'),'delete',async()=>{if(await p.confirmDialog(t('Diesen Plan auf beiden Seiten beenden?','End this plan on both sides?')+'\n'+x.child))send(p,{action:'stay_delete',link:link.id,id:x.id,confirmation:'DELETE_PLAN'})},'danger']]));s.append(head,...unsure(p,t,link,x,'stay_sync'));
 if(x.offer){
  const box=el(p,'div',null,'link-offer'),o=x.offer,again=button(p,t('Neu vorschlagen','Suggest again'),()=>edit(p,r,{kind:'stay',id:x.id,child:o.child,start:o.start,pattern:o.pattern,time:o.time,place:o.place}),'active');
  box.append(el(p,'strong',OFFER[o.state]?t(...OFFER[o.state]):o.mine?t('Euer Vorschlag wartet auf eine Antwort.','Your proposal is waiting for an answer.'):t('Neuer Vorschlag von ','New proposal from ')+link.name));
  if(o.state!=='no')box.append(grid(p,t,link,preview(o.start,o.pattern,monday(o.start>p.data.today?o.start:p.data.today))),el(p,'small',t('Übergabe','Handover')+': '+([o.time,o.place].filter(Boolean).join(', ')||t('nicht festgelegt','not set'))));
  if(o.state==='clash')box.append(foot(p,button(p,t('Verstanden','Got it'),()=>send(p,{action:'stay_seen',link:link.id,id:x.id})),again));
  else if(o.mine)box.append(foot(p,button(p,o.state==='no'?t('Verstanden','Got it'):t('Vorschlag zurückziehen','Withdraw proposal'),()=>send(p,{action:'stay_withdraw',link:link.id,id:x.id}))));
  else if(o.state==='asked')box.append(foot(p,button(p,t('Ablehnen','Decline'),()=>send(p,{action:'stay_answer',link:link.id,id:x.id,v:o.v,yes:false})),button(p,t('Einverstanden','Agree'),()=>send(p,{action:'stay_answer',link:link.id,id:x.id,v:o.v,yes:true}),'active')));
  s.append(box);
 }
 for(const w of x.swaps){
  const line=row(p,el(p,'strong',displayDate(w.from)+(w.to!==w.from?' '+t('bis','to')+' '+displayDate(w.to):'')+': '+who(t,link,w.us)),[w.note&&own(el(p,'small',w.note)),el(p,'small',OFFER[w.state]&&w.state!=='no'?t(...OFFER[w.state]):w.state==='no'?t('Abgelehnt','Declined'):w.mine?t('Wartet auf eine Antwort','Waiting for an answer'):t('Tausch vorgeschlagen','Swap suggested'),w.state==='clash'?'care-late':'')]);
  const answer=a=>send(p,{action:'stay_swap_answer',link:link.id,id:x.id,swap:w.id,answer:a}),seen=()=>send(p,{action:'stay_seen',link:link.id,id:x.id,swap:w.id});
  if(w.state==='clash')line.append(foot(p,button(p,t('Verstanden','Got it'),seen),button(p,t('Neu vorschlagen','Suggest again'),()=>edit(p,r,{kind:'swap',id:x.id,again:w.id,from:w.from<p.data.today?p.data.today:w.from,to:w.to,us:w.us,note:w.note}),'active')));
  else if(w.state==='no')line.append(button(p,t('Verstanden','Got it'),seen));
  else if(w.state==='asked')line.append(w.mine?button(p,t('Zurückziehen','Withdraw'),()=>answer('gone')):foot(p,button(p,t('Ablehnen','Decline'),()=>answer('no')),button(p,t('Einverstanden','Agree'),()=>answer('yes'),'active')));
  s.append(line)}
 if(x.days.length){s.append(grid(p,t,link,x.days));const next=x.handovers.filter(h=>h.date>=p.data.today).slice(0,3);if(next.length){s.append(el(p,'h4',t('Nächste Übergaben','Next handovers')));for(const h of next)s.append(el(p,'p',handover(p,t,link,h),'stay-next'))}}
 if(x.plan){
  s.append(el(p,'h4',t('Packliste','Packing list')));for(const i of x.items){const b=button(p,'',()=>send(p,{action:'stay_item_done',link:link.id,id:x.id,item:i.id,on:!i.done}),'todo-check');b.setAttribute('role','checkbox');b.setAttribute('aria-checked',String(i.done));b.innerHTML='<span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg></span>';label(b,i.text);const line=row(p,own(el(p,'strong',i.text)),[],label(button(p,'×',()=>send(p,{action:'stay_item_delete',link:link.id,id:x.id,item:i.id}),'chat-x'),t('Entfernen: ','Remove: ')+i.text));line.classList.add('todo-row');line.classList.toggle('is-done',i.done);line.prepend(b);s.append(line)}
  const form=el(p,'form',null,'todo-quick'),i=el(p,'input'),go=el(p,'button',t('Hinzufügen','Add'));i.maxLength=100;i.placeholder=t('z. B. Kuscheltier','e.g. cuddly toy');i.dataset.stayItem=x.id;label(i,t('Neuer Eintrag für die Packliste','New entry for the packing list'));hold(i,()=>{});go.type='submit';form.append(i,go);form.addEventListener('submit',async e=>{e.preventDefault();e.stopPropagation();const text=i.value.trim();if(text&&await send(p,{action:'stay_item',link:link.id,id:x.id,text}))p.shadowRoot.querySelector('[data-stay-item="'+x.id+'"]')?.focus({preventScroll:true})});s.append(form,hint(p,t('Beide Haushalte sehen die Liste. Nach jeder Übergabe beginnt sie von vorn.','Both households see the list. It starts anew after every handover.')));
 }
 return s;
}
function stayForm(p,t,r,link){
 const f=r.form,box=el(p,'section',null,'care-editor link-form');box.append(el(p,'h2',f.id?t('Betreuungsplan ändern','Change care plan'):t('Betreuungsplan vorschlagen','Suggest a care plan')));
 const fields=el(p,'div',null,'care-fields'),day=input(p,f,'start','date',{required:true});day.addEventListener('change',()=>{f.start=f.start?monday(f.start):monday(p.data.today);p.render()});fields.append(field(p,t('Name des Kindes','Name of the child'),input(p,f,'child','text',{maxLength:60})),field(p,t('Erste Woche beginnt am Montag','First week starts on Monday'),day),field(p,t('Uhrzeit der Übergabe (optional)','Time of the handover (optional)'),input(p,f,'time','time')),field(p,t('Ort der Übergabe (optional)','Place of the handover (optional)'),input(p,f,'place','text',{maxLength:120,placeholder:t('z. B. Schule','e.g. school')})));box.append(fields);
 part(p,box,t('Rhythmus','Rhythm'),chips(p,t('Rhythmus','Rhythm'),PATTERNS.map(x=>[x[0],t(x[1],x[2])]),id=>f.pattern===PATTERNS.find(x=>x[0]===id)[3],id=>{f.pattern=PATTERNS.find(x=>x[0]===id)[3]}),el(p,'p',t('Tippe einzelne Tage an, wenn es bei euch anders ist. Der Rhythmus wiederholt sich danach.','Tap single days if it is different for you. The rhythm then repeats.'),'care-hint'),
  chips(p,t('Wiederholt sich nach','Repeats after'),[['7',t('1 Woche','1 week')],['14',t('2 Wochen','2 weeks')],['28',t('4 Wochen','4 weeks')]],id=>f.pattern.length===Number(id),id=>{const n=Number(id);f.pattern=f.pattern.repeat(4).slice(0,n)}),
  grid(p,t,link,preview(f.start,f.pattern,f.start,f.pattern.length),i=>{f.pattern=f.pattern.slice(0,i)+(f.pattern[i]==='h'?'g':'h')+f.pattern.slice(i+1);p.render();p.shadowRoot.querySelectorAll('.link-form .stay-day')[i]?.focus({preventScroll:true})}),hint(p,t('Ein Tag steht dafür, wo das Kind übernachtet.','A day stands for where the child spends the night.')));
 if(!f.id)part(p,box,t('Mit wem abstimmen?','Agree with whom?'),chips(p,t('Mit wem abstimmen?','Agree with whom?'),link.peers.map(x=>[x.id,x.name]),id=>f.to.includes(id),id=>{f.to=f.to.includes(id)?f.to.filter(x=>x!==id):[...f.to,id]},true));
 if(r.error)box.append(alert(p,r.error));box.append(hint(p,t('Der Plan gilt erst, wenn der andere Haushalt zustimmt.','The plan only counts once the other household agrees.')),foot(p,cancel(p,t,r),button(p,t('Vorschlag senden','Send proposal'),async()=>{const x=await send(p,{action:'stay_save',link:link.id,...(f.id?{id:f.id}:{to:f.to}),plan:{child:f.child,start:f.start,pattern:f.pattern,time:f.time,place:f.place}},t('Vorschlag gesendet.','Proposal sent.'));if(x){r.form=null;p.render()}},'active')));return box;
}
function swapForm(p,t,r,link){
 const f=r.form,box=el(p,'section',null,'care-editor link-form'),fields=el(p,'div',null,'care-fields'),from=input(p,f,'from','date',{required:true,min:p.data.today}),to=input(p,f,'to','date',{required:true,min:p.data.today});from.addEventListener('change',()=>{if(f.to<f.from){f.to=f.from;to.value=f.to}});fields.append(field(p,t('Von','From'),from),field(p,t('Bis','To'),to));
 box.append(el(p,'h2',t('Tausch vorschlagen','Suggest a swap')),fields);part(p,box,t('Wo ist das Kind in dieser Zeit?','Where is the child during this time?'),chips(p,t('Wo ist das Kind in dieser Zeit?','Where is the child during this time?'),[['us',who(t,link,true)],['them',who(t,link,false)]],id=>(id==='us')===f.us,id=>{f.us=id==='us'}));
 box.append(field(p,t('Nachricht (optional)','Message (optional)'),input(p,f,'note','text',{maxLength:200})));if(r.error)box.append(alert(p,r.error));
 box.append(foot(p,cancel(p,t,r),button(p,t('Vorschlag senden','Send proposal'),async()=>{const x=await send(p,{action:'stay_swap',link:link.id,id:f.id,...(f.again?{again:f.again}:{}),swap:{from:f.from,to:f.to,us:f.us,note:f.note}},t('Vorschlag gesendet.','Proposal sent.'));if(x){r.form=null;p.render()}},'active')));return box;
}

// ---- lists of both homes ----------------------------------------------------------------------------------------
const TICK='<span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg></span>';
const mine=(t,link,w)=>w==='us'?t('Wir','Us'):link.name;
function listCard(p,t,r,link,x){
 const s=section(p,'','link-list'),head=el(p,'div',null,'todo-head'),copy=el(p,'div',null,'care-copy'),open=x.items.filter(i=>!i.done),done=x.items.filter(i=>i.done),all=r.open['l'+x.id]===true;
 copy.append(own(el(p,'h3',x.name)),el(p,'small',(x.kind==='shopping'?t('Gemeinsame Einkaufsliste','Shared shopping list'):t('Gemeinsame Aufgaben','Shared tasks'))+' · '+t('offen: ','open: ')+open.length));
 head.append(copy,menu(p,t('Weitere Aktionen: ','More actions: ')+x.name,[x.kind==='shopping'&&open.length&&p.data.preferences?.shopping_enabled!==false&&p.accessAllowed?.('shopping_add_many')&&[t('Offenes auf unsere Einkaufsliste','Open items to our shopping list'),'add',()=>toShopping(p,t,open)],done.length&&[t('Erledigtes entfernen','Remove done items'),'delete',()=>send(p,{action:'list_clear',link:link.id,id:x.id})],[t('Name und Personen','Name and people'),'edit',()=>edit(p,r,{kind:'list',id:x.id,name:x.name,list:x.kind,people:[...x.people],to:x.to})],
  [t('Liste beenden','End list'),'delete',async()=>{if(await p.confirmDialog(t('Diese Liste auf beiden Seiten löschen?','Delete this list on both sides?')+'\n'+x.name))send(p,{action:'list_delete',link:link.id,id:x.id,confirmation:'DELETE_LIST'})},'danger']]));s.append(head,...unsure(p,t,link,x,'list_sync'));
 for(const i of [...open,...(all?done:done.slice(0,3))]){
  const b=button(p,'',()=>send(p,{action:'list_done',link:link.id,id:x.id,item:i.id,on:!i.done}),'todo-check');b.setAttribute('role','checkbox');b.setAttribute('aria-checked',String(i.done));b.innerHTML=TICK;label(b,i.text);
  const about=[i.due&&dayName(p,t,i.due),i.who&&mine(t,link,i.who)].filter(Boolean).join(' · '),small=about?el(p,'small',about,i.due&&i.due<p.data.today&&!i.done?'care-late':''):null;if(small&&i.who==='them')own(small);
  const line=row(p,own(el(p,'strong',i.text)),[small],menu(p,t('Weitere Aktionen: ','More actions: ')+i.text,[[t('Bearbeiten','Edit'),'edit',()=>edit(p,r,{kind:'item',id:x.id,list:x.kind,item:i.id,text:i.text,who:i.who,due:i.due})],[t('Entfernen','Remove'),'delete',()=>send(p,{action:'list_remove',link:link.id,id:x.id,item:i.id}),'danger']]));line.classList.add('todo-row');line.classList.toggle('is-done',i.done);line.prepend(b);s.append(line);
 }
 if(done.length>3)s.append(button(p,all?t('Weniger anzeigen','Show less'):t('Alles Erledigte anzeigen','Show everything done'),()=>{r.open['l'+x.id]=!all;p.render()}));if(!x.items.length)s.append(el(p,'p',t('Noch nichts auf der Liste.','Nothing on the list yet.'),'caption'));
 const form=el(p,'form',null,'todo-quick'),i=el(p,'input'),go=el(p,'button',t('Hinzufügen','Add'));i.maxLength=120;i.placeholder=x.kind==='shopping'?t('z. B. Kartoffeln','e.g. potatoes'):t('z. B. Unterkunft buchen','e.g. book the place to stay');i.dataset.listItem=x.id;own(i);label(i,t('Neuer Eintrag für ','New entry for ')+x.name);hold(i,()=>{});go.type='submit';form.append(i,go);
 form.addEventListener('submit',async e=>{e.preventDefault();e.stopPropagation();const text=i.value.trim();if(text&&await send(p,{action:'list_item',link:link.id,id:x.id,item:{text}}))p.shadowRoot.querySelector('[data-list-item="'+x.id+'"]')?.focus({preventScroll:true})});s.append(form);return s;
}
async function toShopping(p,t,rows){
 if(p.busy)return;p.busy=true;const r=record(p);r.error='';
 try{p.data=await p.request('change',{action:'shopping_add_many',items:rows.map(x=>({name:x.text.slice(0,120),quantity:'1'}))});p.notice=t('Steht jetzt auch auf eurer Einkaufsliste.','Now on your shopping list too.')}catch(e){r.error=serverMessage(p,e)}finally{p.busy=false;p.render()}
}
function listForm(p,t,r,link){
 const f=r.form,box=el(p,'section',null,'care-editor link-form'),flip=(list,id)=>list.includes(id)?list.filter(x=>x!==id):[...list,id],us=link.members.map(m=>[m.person,m.name]);
 box.append(el(p,'h2',f.id?t('Name und Personen','Name and people'):t('Gemeinsame Liste anlegen','Create a shared list')),field(p,t('Name der Liste','Name of the list'),input(p,f,'name','text',{maxLength:60,placeholder:t('z. B. Weihnachten','e.g. Christmas')})));
 if(!f.id)part(p,box,t('Wofür?','What for?'),chips(p,t('Wofür?','What for?'),[['shopping',t('Einkaufen','Shopping')],['tasks',t('Aufgaben','Tasks')]],id=>f.list===id,id=>{f.list=id}),);
 if(!f.id)part(p,box,t('Wer sieht sie drüben?','Who sees it over there?'),chips(p,t('Wer sieht sie drüben?','Who sees it over there?'),link.peers.map(x=>[x.id,x.name]),id=>f.to.includes(id),id=>{f.to=flip(f.to,id)},true));
 else if(us.length>1)part(p,box,t('Wer sieht sie bei uns?','Who sees it in our home?'),chips(p,t('Wer sieht sie bei uns?','Who sees it in our home?'),us,id=>f.people.includes(id),id=>{if(id!==r.view.person)f.people=flip(f.people,id)},true));
 box.append(hint(p,t('Eine eigene Liste für beide Haushalte. Eure Einkaufsliste und eure Aufgaben bleiben getrennt.','A list of its own for both households. Your shopping list and your tasks stay separate.')));if(r.error)box.append(alert(p,r.error));
 box.append(foot(p,cancel(p,t,r),button(p,f.id?t('Speichern','Save'):t('Liste anlegen','Create list'),async()=>{
  let x=await send(p,{action:'list_save',link:link.id,name:f.name,...(f.id?{id:f.id}:{kind:f.list,to:f.to})},f.id?t('Gespeichert.','Saved.'):t('Liste angelegt.','List created.'));
  if(x&&f.id&&us.length>1)x=await send(p,{action:'list_people',link:link.id,id:f.id,people:f.people});if(x){r.form=null;p.render()}
 },'active')));return box;
}
function itemForm(p,t,r,link){
 const f=r.form,box=el(p,'section',null,'care-editor link-form');box.append(el(p,'h2',t('Eintrag bearbeiten','Edit entry')),field(p,t('Eintrag','Entry'),input(p,f,'text','text',{maxLength:120})));
 if(f.list==='tasks')box.append(field(p,t('Bis wann? (optional)','By when? (optional)'),input(p,f,'due','date')));const g=chips(p,t('Wer kümmert sich?','Who takes care of it?'),[['any',t('Egal','Anyone')],['us',t('Wir','Us')],['them',link.name]],id=>(f.who||'any')===id,id=>{f.who=id==='any'?'':id});own(g.lastChild);part(p,box,t('Wer kümmert sich?','Who takes care of it?'),g);
 if(r.error)box.append(alert(p,r.error));box.append(foot(p,cancel(p,t,r),button(p,t('Speichern','Save'),async()=>{const x=await send(p,{action:'list_item',link:link.id,id:f.id,item_id:f.item,item:{text:f.text,who:f.who,...(f.list==='tasks'?{due:f.due}:{})}});if(x){r.form=null;p.render()}},'active')));return box;
}
function smallForm(p,t,r,link){
 const f=r.form,box=el(p,'section',null,'care-editor link-form'),name=f.kind==='rename';box.append(el(p,'h2',name?t('Umbenennen','Rename'):t('Adresse ändern','Change address')),name?field(p,t('So heißt dieser Haushalt bei euch','Name of this household for you'),input(p,f,'name','text',{maxLength:60})):field(p,t('Adresse','Address'),input(p,f,'url','url',{autocomplete:'off'})));
 if(!name)box.append(toggle(p,f,'private',t('Wir sind im selben Netz oder per VPN verbunden','We are in the same network or connected by VPN')));if(r.error)box.append(alert(p,r.error));
 box.append(foot(p,cancel(p,t,r),button(p,t('Speichern','Save'),async()=>{const x=await send(p,{action:f.kind,link:link.id,...(name?{name:f.name}:{url:f.url,private:f.private})},t('Gespeichert.','Saved.'));if(x){r.form=null;p.render()}},'active')));return box;
}

// ---- the page --------------------------------------------------------------------------------------------------
function render(p,t,main){
 const r=record(p);loadConnected(p);const view=el(p,'div',null,'care-view connected-view'),intro=el(p,'div',null,'pageintro'),head=el(p,'div',null,'head'),text=el(p,'div');text.append(el(p,'h2',t('Verbundene Haushalte','Connected households')),el(p,'p',''));intro.append(text,head);view.append(intro,...offlineNote(p,r,t));main.append(view);
 const x=r.view;if(!x){view.append(r.error?alert(p,r.error):el(p,'p',t('Wird geladen …','Loading …'),'caption'));return}
 const link=x.links.find(l=>l.id===r.link),forms={invite:()=>inviteForm(p,t,r,x),join:()=>joinForm(p,t,r),share:()=>shareForm(p,t,r,link,x),stay:()=>stayForm(p,t,r,link),swap:()=>swapForm(p,t,r,link),list:()=>listForm(p,t,r,link),item:()=>itemForm(p,t,r,link),rename:()=>smallForm(p,t,r,link),address:()=>smallForm(p,t,r,link)};
 if(r.form&&(link||['invite','join'].includes(r.form.kind))){view.append(forms[r.form.kind]());return}
 if(r.error)view.append(alert(p,r.error));
 for(const n of x.notes||[])view.append(row(p,el(p,'strong',t('Verbindung beendet: ','Connection ended: ')+n.name),[],button(p,t('Verstanden','Got it'),()=>send(p,{action:'note_done',id:n.id}))));
 if(x.invite)view.append(inviteCard(p,t,r,x.invite));
 if(!x.links.length){if(!x.invite)view.append(start(p,t,r,x));return}
 if(x.admin&&!x.unlocked)head.append(button(p,t('Einstellungen entsperren','Unlock settings'),()=>p.openSettings('edit-general')));
 if(x.links.length>1){const nav=chips(p,t('Haushalte','Households'),x.links.map(l=>[l.id,l.name]),id=>r.link===id,id=>{r.link=id;r.error=''},true);nav.classList.add('todo-lists');view.append(nav)}
 if(!link)return;if(link.state!=='active'){view.append(pending(p,t,r,link,x));return}
 view.append(homeHead(p,t,r,link,x));if(!link.joined){return}
 // Left what comes from both homes, right what you decide about.
 const cards=el(p,'div',null,'link-column'),side=el(p,'div',null,'link-column'),both=el(p,'div',null,'link-cards');
 for(const s of link.inbox.filter(s=>s.kind==='care'))cards.append(careCard(p,t,r,link,s));
 const help=link.inbox.filter(s=>s.kind==='help');if(help.length){const s=section(p,t('Hilferuf','Call for help'));for(const h of help)s.append(row(p,own(el(p,'strong',h.name)),[el(p,'small',h.state==='paused'?t('Gerade nicht geteilt.','Not shared right now.'):h.ready?t('Kann dich um Hilfe rufen.','Can call you for help.'):t('Hat noch keinen Hilfeknopf.','Has no help button yet.'))]));if(!x.phones.includes(x.person))s.append(note(p,t('Für dich ist noch kein Handy gewählt. Du findest die Auswahl unter Einstellungen, Mitglieder, Erinnerungen.','No phone is chosen for you yet. You find it under Settings, Members, Reminders.')));if(x.admin)s.append(hint(p,t('Soll es hier auch klingeln? Unter Einstellungen, Wanddisplay, Anzeige im Zimmer wählst du Türklingel, Licht oder ein Skript.','Should something ring here too? Under Settings, Wall display, Display in a room you choose a doorbell, a light or a script.')));side.append(s)}
 for(const s of link.stays)cards.append(stayCard(p,t,r,link,s));
 for(const s of link.lists||[])cards.append(listCard(p,t,r,link,s));
 for(const s of link.inbox.filter(s=>s.kind==='calendar'))cards.append(calendarCard(p,t,r,link,s));
 side.append(shares(p,t,r,link,x));
 if(link.peers.length){const s=section(p,t('Gemeinsam planen','Plan together'));s.append(el(p,'p',t('Eine Liste für Einkauf oder Aufgaben, zum Beispiel für den Urlaub. Oder ein Plan, wann das Kind wo ist, mit Übergaben und Packliste.','A list for shopping or tasks, for example for a holiday. Or a plan of when the child is where, with handovers and a packing list.')),foot(p,button(p,t('+ Liste','+ List'),()=>edit(p,r,{kind:'list',id:'',name:'',list:'shopping',people:[],to:link.peers.map(y=>y.id)})),button(p,t('+ Betreuungsplan','+ Care plan'),()=>edit(p,r,{kind:'stay',id:'',child:'',start:monday(p.data.today),pattern:PATTERNS[0][3],time:'',place:'',to:link.peers.length===1?[link.peers[0].id]:[]}))));side.append(s)}
 side.append(people(p,t,link,x));if(cards.childElementCount)both.append(cards);both.append(side);view.append(both);
}

// ---- a call for help, on every page ----------------------------------------------------------------------------
function banner(p){
 const t=p.constructor.connectedWords,main=p.shadowRoot?.querySelector('main'),r=records.get(p);if(!main||!t)return;main.querySelector('.far-calls')?.remove();if(!r?.view||!connectedOn(p)||p.wallMode)return;
 const calls=r.view.links.flatMap(link=>link.calls.map(call=>({link,call})));if(!calls.length)return;const box=el(p,'section',null,'far-calls');box.setAttribute('role','alert');
 for(const {link,call} of calls){const line=el(p,'div',null,'far-call'),copy=el(p,'div',null,'care-copy');copy.append(own(el(p,'strong',call.name)),el(p,'span',t('braucht Hilfe','needs help')),el(p,'small',link.name+' · '+since(p,t,call.at)+(call.late?' · '+t('kam verspätet an','arrived late'):'')));if(call.coming)copy.append(el(p,'small',call.coming+(call.kind==='calling'?t(' ruft an.',' is calling.'):t(' kommt.',' is on the way.'))));line.append(copy);
  if(!call.coming)line.append(foot(p,button(p,t('Ich komme','I am coming'),()=>send(p,{action:'answer',call:call.token,kind:'coming'}),'active'),button(p,t('Ich rufe an','I am calling'),()=>send(p,{action:'answer',call:call.token,kind:'calling'}))));box.append(line)}
 const place=main.querySelector(':scope>.pageintro,:scope>.care-view');if(place)place.before(box);else main.prepend(box);
}

export function connectedCard(p,t,size,s,{metric,empty,button:btn}){
 const r=record(p);loadConnected(p);if(!r.view)return [empty(r.error||t('Wird geladen …','Loading …'))];const box=el(p,'div',null,'care-card connected-card'),links=r.view.links.filter(l=>l.state==='active'&&l.joined);
 if(!links.length)return [empty(t('Noch kein Haushalt verbunden','No household connected yet')),btn(t('Öffnen','Open'),()=>{p.tab='connected';p.render()})];
 for(const link of links){
  const cares=link.inbox.filter(x=>x.kind==='care'&&x.state!=='paused').map(x=>({x,doses:dosesOfDay(x,p.data.today,!link.since)})),open=cares.reduce((n,c)=>n+c.doses.filter(d=>d.state==='open').length,0);
  if(size==='s'){box.append(metric(link.since?'?':open,link.since?t('keine Verbindung','no connection'):t('noch offen bei ','still open at ')+link.name));continue}
  box.append(row(p,own(el(p,'strong',link.name)),[el(p,'small',link.since?t('Keine Verbindung seit ','No connection since ')+since(p,t,link.since):t('Verbunden','Connected'),link.since?'care-late':'')]));
  for(const {x,doses} of cares){const bad=doses.find(d=>d.state==='open'),lost=doses.find(d=>d.state==='unknown'||d.state==='last'),next=doses.find(d=>d.state==='next'),taken=doses.filter(d=>d.state==='taken').length;box.append(row(p,own(el(p,'strong',x.name)),[el(p,'small',lost?t('Medikamente: unbekannt','Medicines: unknown'):bad?t('Medikamente: noch offen seit ','Medicines: open since ')+bad.time:doses.length?t('Medikamente genommen: ','Medicines taken: ')+taken+' / '+doses.length+(next?' · '+t('nächstes um ','next at ')+next.time:''):t('Heute steht nichts an.','Nothing is due today.'),bad||lost?'care-late':'')]))}
  for(const x of link.stays.filter(x=>x.plan)){const next=x.handovers.find(h=>h.date>=p.data.today);box.append(row(p,own(el(p,'strong',x.child)),[el(p,'small',t('Heute Nacht ','Tonight ')+who(t,link,x.today)),next?el(p,'small',handover(p,t,link,next)):null]))}
  for(const x of link.lists||[]){const n=x.items.filter(i=>!i.done).length;if(n)box.append(row(p,own(el(p,'strong',x.name)),[el(p,'small',t('Gemeinsame Liste, offen: ','Shared list, open: ')+n)]))}
 }
 return [box];
}

export function installConnectedUI(Panel,locale){
 if(installed.has(Panel))return;installed.add(Panel);const t=(de,en)=>locale==='de'?de:en;Panel.connectedWords=t;Panel.connectedNews=p=>{if(!connectedOn(p))return;const r=record(p);if(r.pending)r.again=true;else loadConnected(p,true)};
 installOwnPage(Panel,locale,{id:'connected',pref:'connected_enabled',label:['Verbundene Haushalte','Connected households'],setting:['Verbundene Haushalte','Connected households'],group:['home','household'],render,
  editing:p=>{const r=records.get(p);return !!r&&typing(r)},
  place:p=>{const r=records.get(p);return (r?.link||'')+(r?.form?.kind||'')},
  leave:(p,allowed)=>{const r=records.get(p);if(!r)return;if(!allowed||r.scope!==scopeOf(p)){clearTimeout(r.timer);r.scan?.stop();records.delete(p);return}r.scan?.stop();r.form=null},
  watch:p=>{if(!connectedOn(p))return;loadConnected(p);banner(p)}});
}

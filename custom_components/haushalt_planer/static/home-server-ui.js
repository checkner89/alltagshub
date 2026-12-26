import {serverMessage} from './server-messages.js?v=0.91.0-beta.13';
import {openSetting} from './settings-guide.js?v=0.91.0-beta.13';
// Tandoor and Grocy on the page Integrations: connect with a look at the result first, then the state of the lasting
// connection. The key is only kept in memory while this is open. It never comes back from the server.
const states=new WeakMap();
const el=(p,tag,text,cls)=>{const n=p.ownerDocument.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const button=(p,text,fn,cls='')=>{const b=el(p,'button',text,cls);b.type='button';b.addEventListener('click',e=>{e.stopPropagation();fn(e)});return b};
const user=p=>p.hass?.user?.id||null;
const reachable=p=>!!(user(p)&&p.hass.user.is_admin&&p.data?.access&&!p.data.access.restricted&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard);
const shown=p=>reachable(p)&&p.isConnected&&p.tab==='settings'&&p.editTab==='ai'&&(!p.data.protected||p.data.settings_unlocked)&&!p.taskFocusId;
function record(p,source){
 const scope=JSON.stringify([user(p),p.accessEpoch]);let all=states.get(p);if(all?.scope!==scope){all={scope,rows:{}};states.set(p,all)}
 return all.rows[source]??={status:null,asked:false,busy:'',error:'',preview:null,url:'',token:'',interval:0,write:false,note:''};
}
const call=(p,source,payload)=>p.request('import',{source,...payload,...(p.token?{unlock:p.token}:{})});
const LOCAL={tandoor:'http://homeassistant.local:8080',grocy:'http://homeassistant.local:9192'};
const HOURS={tandoor:[6,12,24],grocy:[1,6,24]};
const REASONS={
 local_changes:['hier geändert, eure Fassung bleibt','changed here, your version stays'],untracked_difference:['weicht ab, eure Fassung bleibt','differs, your version stays'],local_deleted:['hier gelöscht, kommt nicht zurück','deleted here, does not come back'],
 library_full:['die Rezeptliste ist voll','the recipe list is full'],capacity:['kein Platz mehr, möglich sind 500 Vorräte','no room left, 500 items are possible'],unit:['hat hier eine andere Einheit','has a different unit here'],
 tare:['wird in Grocy mit Behälter gewogen, bitte dort buchen','is weighed with its container in Grocy, please book it there'],refused:['Grocy hat die Buchung abgelehnt','Grocy refused the booking'],
 stock_changed_review_manually:['Menge weicht ab, bitte selbst prüfen','amount differs, please check'],possible_duplicate:['gibt es hier schon','already exists here']
};

/** Is it connected? Asked for once with a callback; without one the last answer counts. */
export function serverStatus(p,source,done){
 const r=record(p,source);
 if(done&&!r.asked&&!r.status&&reachable(p)){r.asked=true;call(p,source,{action:'status'}).then(x=>{r.status=x;done()}).catch(()=>{r.failed=true;done()})}
 return r.status;
}
function watch(p,source){
 const r=record(p,source);clearTimeout(r.timer);if(!r.status?.busy)return;
 r.timer=setTimeout(async()=>{if(states.get(p)?.rows[source]!==r)return;
  try{r.status=await call(p,source,{action:'status'})}catch{return}
  if(r.status.busy){watch(p,source);return}
  // The result is in the data now. An open, changed settings draft is left alone.
  if(shown(p)){if(!p.settingsDirty?.()){await p.reloadDraft?.();p.notice=''}p.render()}else p.load?.(true);
 },2500);
}
export function renderServerConnections(p,t,main){
 for(const anchor of main.querySelectorAll('[data-external-import]')){
  if(!shown(p))continue;
  const source=anchor.dataset.externalImport,r=record(p,source);
  if(!r.status&&!r.asked)serverStatus(p,source,()=>{if(shown(p))p.render()});
  draw(p,t,anchor,source,r);
 }
}
function draw(p,t,anchor,source,r){
 const box=el(p,'section',null,'server-connection');box.dataset.importSource=source;
 const act=async(kind,work)=>{
  if(r.busy||p.busy||!shown(p))return;r.busy=kind;r.error='';r.note='';p.render();
  try{await work()}catch(err){r.error=serverMessage(p,err)}finally{r.busy='';if(shown(p))p.render()}
 };
 const row=(text,control,hint)=>{const l=el(p,'label',null,'server-field');l.append(el(p,'span',text),control);if(hint)l.append(el(p,'small',hint));return l};
 const hours=n=>n===1?t('Jede Stunde','Every hour'):n===24?t('Einmal am Tag','Once a day'):n===12?t('Alle 12 Stunden','Every 12 hours'):t('Alle 6 Stunden','Every 6 hours');
 const interval=(value,change)=>{const s=el(p,'select');s.dataset.serverInterval=source;for(const n of HOURS[source]){const o=el(p,'option',hours(n));o.value=String(n);o.selected=n===value;s.append(o)}s.disabled=!!r.busy;s.addEventListener('change',e=>{e.stopPropagation();change(Number(s.value))});return row(t('Abgleichen','Sync'),s)};
 const writeSwitch=(value,change)=>{const l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input'),words=el(p,'span');i.type='checkbox';i.setAttribute('role','switch');i.checked=value;i.disabled=!!r.busy;i.dataset.serverWrite='';words.append(el(p,'strong',t('Änderungen an Grocy zurückmelden','Send changes back to Grocy')),el(p,'small',t('Was ihr hier verbraucht, wegwerft oder nachkauft, bucht Alltagshub auch in Grocy.','What you use up, throw away or buy again here is booked in Grocy as well.')));i.addEventListener('change',e=>{e.stopPropagation();change(i.checked)});l.append(i,words);return l};
 const problem=text=>{const n=el(p,'p',text,'server-error');n.setAttribute('role','alert');box.append(n)};
 const conflicts=list=>{if(!list?.length)return;const d=el(p,'details',null,'server-conflicts');d.append(el(p,'summary',t('Nicht übernommen','Not taken over')+' ('+list.length+')'));const ul=el(p,'ul');for(const x of list.slice(0,50)){const li=el(p,'li'),title=el(p,'span',String(x.title||''));title.dataset.noI18n='';li.append(title,el(p,'small',REASONS[x.reason]?t(...REASONS[x.reason]):String(x.reason||'')));ul.append(li)}d.append(ul);box.append(d)};
 const facts=rows=>{const dl=el(p,'dl',null,'server-facts');for(const [k,v,raw] of rows){const dd=el(p,'dd',String(v));if(raw)dd.dataset.noI18n='';dl.append(el(p,'dt',k),dd)}box.append(dl)};
 const actions=(...nodes)=>{const a=el(p,'div',null,'server-actions');a.append(...nodes);for(const b of nodes)b.disabled=b.disabled||!!r.busy||!!p.busy;box.append(a)};
 anchor.append(box);
 if(!r.status&&r.failed){box.append(el(p,'p',t('Der Stand lässt sich gerade nicht laden.','The state cannot be loaded right now.')));actions(button(p,t('Erneut versuchen','Try again'),()=>{r.failed=r.asked=false;p.render()}));return}
 if(!r.status){box.append(el(p,'p',r.asked?t('Wird geladen …','Loading …'):''));return}
 if(r.status.enabled)return connected();
 return r.preview?preview():connect();

 function connect(){
  box.append(el(p,'p',source==='tandoor'?t('Alltagshub holt eure Rezepte aus Tandoor, auf Wunsch jeden Tag aufs Neue. In Tandoor ändert sich nichts.','Alltagshub brings your recipes over from Tandoor, every day if you like. Nothing changes in Tandoor.'):t('Alltagshub holt euren Bestand aus Grocy und hält ihn aktuell. Auf Wunsch gehen Änderungen auch zurück.','Alltagshub brings your stock over from Grocy and keeps it up to date. If you like, changes go back as well.')));
  const steps=el(p,'ol',null,'step-help');
  for(const text of source==='tandoor'?[
   t('Öffne Tandoor und dort Einstellungen → API.','Open Tandoor and go to Settings → API.'),
   t('Lege einen neuen Schlüssel an. Der Umfang „read“ reicht, Alltagshub liest nur.','Create a new token. The scope “read” is enough, Alltagshub only reads.'),
   t('Kopiere ihn und füge ihn hier mit der Adresse ein, unter der du Tandoor öffnest.','Copy it and paste it here together with the address you open Tandoor with.')
  ]:[
   t('Öffne Grocy, tippe auf den Schraubenschlüssel und dann auf „API-Schlüssel verwalten“.','Open Grocy, tap the wrench and then “Manage API keys”.'),
   t('Lege einen neuen Schlüssel an und kopiere ihn.','Create a new key and copy it.'),
   t('Füge ihn hier mit der Adresse ein, unter der du Grocy öffnest. Bei der Grocy-App in Home Assistant brauchst du dafür einen Port in deren Netzwerk-Einstellungen, zum Beispiel 9192.','Paste it here together with the address you open Grocy with. The Grocy app in Home Assistant needs a port in its network settings for this, for example 9192.')
  ])steps.append(el(p,'li',text));
  const url=el(p,'input'),token=el(p,'input');url.type='url';url.placeholder=LOCAL[source];url.autocomplete='off';url.maxLength=300;url.value=r.url;url.dataset.serverUrl='';url.setAttribute('autocapitalize','none');token.type='password';token.autocomplete='off';token.maxLength=2000;token.value=r.token;token.dataset.serverToken='';
  const check=button(p,r.busy==='preview'?t('Wird geprüft …','Checking …'):t('Verbindung prüfen','Check connection'),()=>act('preview',async()=>{r.preview=await call(p,source,{action:'preview',url:r.url.trim(),token:r.token.trim(),confirmed:true})}),'active');
  const ready=()=>{check.disabled=!!r.busy||!!p.busy||!r.url.trim()||r.token.trim().length<8};
  for(const [n,key] of [[url,'url'],[token,'token']]){n.disabled=!!r.busy;n.addEventListener('input',e=>{e.stopPropagation();r[key]=n.value;ready()});n.addEventListener('change',e=>e.stopPropagation())}
  box.append(steps,row(t('Adresse','Address'),url,t('Im Heimnetz geht http://, von außen nur https://.','Inside the home network http:// works, from outside only https://.')),row(t('API-Schlüssel','API key'),token));
  if(r.error)problem(r.error);if(r.note)box.append(el(p,'p',r.note));
  actions(check);ready();
 }
 function preview(){
  const x=r.preview,report=x.connect||x.report||{};r.interval||=source==='grocy'?1:24;
  box.append(el(p,'p',t('Die Verbindung klappt.','The connection works.'),'server-good'));
  facts([[t('Gefunden','Found'),x.found],[t('Kommt neu dazu','Will be added'),report.added||0],[t('Schon hier','Already here'),(report.linked||0)+(report.unchanged||0)+(report.updated||0)],...(x.failed?[[t('Nicht lesbar','Not readable'),x.failed]]:[])]);
  if(report.linked)box.append(el(p,'p',t('Gleiche Artikel, die ihr schon habt, werden verknüpft. Ihre Menge kommt dann aus Grocy.','Items you already have are linked. Their amount then comes from Grocy.')));
  conflicts(report.conflicts);
  if(source==='grocy')box.append(writeSwitch(r.write,v=>{r.write=v}));
  box.append(interval(r.interval,v=>{r.interval=v}),el(p,'small',t('Beim Verbinden speichert Alltagshub Adresse und Schlüssel in Home Assistant. Sie sind nie Teil einer Sicherung.','When you connect, Alltagshub stores the address and key in Home Assistant. They are never part of a backup.')));
  if(r.error)problem(r.error);
  const once=button(p,t('Nur einmal übernehmen','Take over once only'),()=>act('apply',async()=>{
   try{await call(p,source,{action:'apply',ticket:x.ticket,confirmed:true})}catch{r.preview=null;throw new Error(t('Die Vorschau ist abgelaufen oder es hat sich etwas geändert. Bitte noch einmal prüfen.','The preview has expired or something has changed. Please check again.'))}
   r.preview=null;r.token='';r.note=t('Übernommen.','Taken over.');if(!p.settingsDirty?.())await p.reloadDraft?.()}));once.dataset.serverOnce='';
  actions(button(p,r.busy==='connect'?t('Wird verbunden …','Connecting …'):t('Dauerhaft verbinden','Connect permanently'),()=>act('connect',async()=>{r.status=await call(p,source,{action:'connect',url:r.url.trim(),token:r.token.trim(),interval:r.interval,...(source==='grocy'?{write:r.write}:{}),confirmed:true});r.preview=null;r.token='';r.url='';watch(p,source)}),'active'),once,button(p,t('Abbrechen','Cancel'),()=>{r.preview=null;r.error='';p.render()}));
 }
 function connected(){
  const s=r.status,report=s.report||{},when=s.last_run?new Date(s.last_run):null,number=n=>Number.isInteger(n)?n:0;watch(p,source);
  const time=when&&!Number.isNaN(when.getTime())?new Intl.DateTimeFormat(t('de-DE','en-GB'),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',timeZone:p.hass?.config?.time_zone||undefined}).format(when):t('Noch nicht','Not yet');
  const changes=[[number(report.added),t('neu','new')],[number(report.updated),t('geändert','changed')],[number(report.removed),t('aufgebraucht','used up')],[number(report.sent),t('zurückgemeldet','sent back')]].filter(x=>x[0]).map(x=>x[0]+' '+x[1]).join(' · ');
  facts([[t('Adresse','Address'),s.address,true],[t('Zuletzt abgeglichen','Last synced'),s.busy?t('Läuft gerade …','Running now …'):time],...(s.last_run?[[t('Ergebnis','Result'),changes||t('Alles gleich','Nothing new')]]:[])]);
  if(s.busy&&!s.last_run)box.append(el(p,'p',t('Der erste Abgleich kann ein paar Minuten dauern. Du kannst die Seite verlassen.','The first sync can take a few minutes. You can leave this page.')));
  if(s.error)problem(serverMessage(p,s.error));if(r.error)problem(r.error);
  conflicts(report.conflicts);
  const configure=change=>act('configure',async()=>{r.status=await call(p,source,{action:'configure',interval:s.interval,...(source==='grocy'?{write:s.write}:{}),...change})});
  if(source==='grocy')box.append(writeSwitch(s.write===true,v=>configure({write:v})));
  box.append(interval(s.interval,v=>configure({interval:v})));
  const go=button(p,t(source==='tandoor'?'Zu den Rezepten':'Zum Vorrat',source==='tandoor'?'Go to the recipes':'Go to the pantry'),()=>{if(!p.busy)openSetting(p,source==='tandoor'?'recipes':'pantry')});
  const run=button(p,s.busy?t('Wird abgeglichen …','Syncing …'):t('Jetzt abgleichen','Sync now'),()=>act('run',async()=>{r.status=await call(p,source,{action:'run'});watch(p,source)}),'active');run.disabled=!!s.busy;
  const off=button(p,source==='tandoor'?t('Tandoor trennen','Disconnect Tandoor'):t('Grocy trennen','Disconnect Grocy'),async()=>{if(!await p.confirmDialog(source==='tandoor'?t('Tandoor trennen? Adresse und Schlüssel werden gelöscht, eure Rezepte bleiben hier.','Disconnect Tandoor? Address and key are deleted, your recipes stay here.'):t('Grocy trennen? Adresse und Schlüssel werden gelöscht, euer Vorrat bleibt hier.','Disconnect Grocy? Address and key are deleted, your pantry stays here.')))return;await act('disconnect',async()=>{r.status=await call(p,source,{action:'disconnect'})})},'danger');off.disabled=!!s.busy;
  actions(run,go,off);
 }
}

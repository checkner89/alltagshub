// Local UI for shared inventory and notification centre, using the existing authorized change endpoint.
const state=new WeakMap();
const categories={appliance:['Haushaltsgerät','Appliance'],electronics:['Elektronik','Electronics'],furniture:['Möbel','Furniture'],tools:['Werkzeug','Tools'],vehicle:['Fahrzeug','Vehicle'],other:['Sonstiges','Other']};
const templates={filter:['Filter wechseln','Replace filter'],descale:['Entkalken','Descale'],annual:['Jahreswartung','Annual maintenance'],battery:['Batterie prüfen','Check battery']};
const blankInventory=()=>({name:'',category:'other',room_id:'',brand:'',model:'',serial:'',purchase_date:'',warranty_until:'',note:'',documents:[]});
const blankReminder=today=>({title:'',date:today,time:'',note:'',done:false});
const copy=v=>JSON.parse(JSON.stringify(v));
function id(p){return p.hass?.user?.id||null}
function record(p){const user=id(p),old=state.get(p);if(old&&old.user===user)return old;let popups=false;if(user)try{popups=localStorage.getItem('alltagshub:reminder-popups:v1:'+user)==='true'}catch{}const r={user,draft:null,error:'',filter:'',popups,shown:new Set(),popup:null,notificationCache:null};state.set(p,r);return r}
function permitted(p){return !!(p.tab!=='locked'&&id(p)&&p.data?.access&&!p.data.access.restricted&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard)}
function el(p,tag,txt){const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function button(p,txt,fn,cls=''){const b=el(p,'button',txt);b.type='button';b.className=cls;b.disabled=p.busy;b.addEventListener('click',e=>{e.stopPropagation();fn(e)});return b}
function localStamp(now,zone){try{const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));return {date:parts.year+'-'+parts.month+'-'+parts.day,time:parts.hour+':'+parts.minute}}catch{return {date:now.toISOString().slice(0,10),time:now.toISOString().slice(11,16)}}}
function addDays(date,n){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
export function notificationItems(data,now=new Date(),zone='UTC'){
 const stamp=localStamp(now,zone),until=addDays(stamp.date,30),rows=[],seen=new Set();
 const add=(kind,key,title,date,time='',manual=null)=>{if(!date||!title||date>until||seen.has(kind+':'+key))return;seen.add(kind+':'+key);rows.push({kind,key,title,date,time,manual,due:date<stamp.date||date===stamp.date&&(!time||time<=stamp.time)})};
 for(const x of [...(data.rows||[]),...(data.overdue||[]),...(data.next_rows||[])])if(!x.done&&!x.skipped)add('task',x.id,x.name,x.date);
 for(const x of data.maintenance||[])if(!x.completed&&!x.archived)add('maintenance',x.id,x.name,x.due);
 for(const x of data.pantry||[])if(x.expiry&&Number(x.quantity)>0)add('pantry',x.id,x.name,x.expiry);
 for(const x of data.inventory||[])if(x.warranty_until)add('warranty',x.id,x.name,x.warranty_until);
 for(const x of data.household_reminders||[])if(!x.done)add('reminder',x.id,x.title,x.date,x.time||'',x);
 return rows.sort((a,b)=>(a.date+(a.time||'00:00')).localeCompare(b.date+(b.time||'00:00'))||a.title.localeCompare(b.title));
}
export function currentReminder(data,popup,now=new Date(),zone='UTC'){if(!popup)return null;const stamp=localStamp(now,zone),row=(data.household_reminders||[]).find(x=>x.id===popup.key&&x.version===popup.manual?.version&&!x.done);return row&&(row.date<stamp.date||row.date===stamp.date&&(!row.time||row.time<=stamp.time))?row:null}
function notifications(p,r,now=new Date()){const zone=p.hass?.config?.time_zone||'UTC',minute=Math.floor(now.getTime()/60000),cached=r.notificationCache;if(cached&&cached.data===p.data&&cached.minute===minute&&cached.zone===zone)return cached.rows;const rows=notificationItems(p.data,now,zone);r.notificationCache={data:p.data,minute,zone,rows};return rows}
const css='.org-inventory-search{margin:0 0 var(--space-4);padding:var(--space-3)}.org-inventory-search input{display:block;width:100%;max-width:100%;margin:0}.org-inventory-empty{grid-column:1/-1;text-align:center;padding:clamp(20px,5vw,36px)}.org-inventory-empty h2{margin-bottom:8px}.org-inventory-empty p{margin:0 0 16px}.org-inventory-empty button{max-width:100%;white-space:normal;min-height:44px}.org-inventory-empty p:last-child{margin-bottom:0}.organization-view .org-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:12px}.organization-view .org-grid section{margin:0}.org-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:10px;margin:12px 0}.org-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.org-card{min-width:0;overflow-wrap:anywhere}.org-card h3{margin:0 0 6px}.org-card .org-detail{margin:6px 0}.org-reminder-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;border-top:1px solid var(--line);padding:12px 0;overflow-wrap:anywhere}.org-reminder-row>div:first-child{min-width:0;flex:1 1 150px}.org-reminder-row small{display:block}.org-due{color:var(--danger);font-weight:700}.org-documents{display:grid;gap:8px}.org-document{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));align-items:end;gap:8px}.org-popup{position:fixed;inset:auto 16px 16px auto;max-width:min(360px,calc(100vw - 32px));z-index:8;padding:14px;background:var(--surface);color:var(--ink);border:2px solid var(--accent);border-radius:16px;box-shadow:0 12px 32px #0003;display:grid;gap:8px}.org-count{border-radius:99px;background:var(--accent-soft);padding:4px 8px}';
function label(p,txt,field){const l=el(p,'label',txt);l.append(field);return l}
function field(p,obj,key,txt,type='text',limit=120){
 const i=el(p,type==='textarea'?'textarea':'input');if(type!=='textarea')i.type=type;if(type==='text'||type==='textarea')i.maxLength=limit;i.value=obj[key]??'';i.dataset.orgField=key;i.addEventListener('input',()=>{obj[key]=i.value});return label(p,txt,i);
}
function select(p,obj,key,txt,choices){
 const i=el(p,'select');i.dataset.orgField=key;for(const [v,n] of choices){const o=el(p,'option',n);o.value=v;i.append(o)}i.value=obj[key]??'';i.addEventListener('change',()=>{obj[key]=i.value});return label(p,txt,i);
}
function nav(p,action){p.shadowRoot.querySelector('nav [data-action="'+action+'"]')?.click()}
function canWrite(p,action){return p.data?.access?.actions?.includes(action)===true}
async function submit(p,r,payload,t){
 if(p.busy||!permitted(p)||!canWrite(p,payload.action))return;
 const user=id(p),epoch=p.accessEpoch,tab=p.tab;
 p.busy=true;r.error='';p.render();
 try{const response=await p.request('change',{...payload,expected_revision:p.data.revision});if(id(p)!==user||p.accessEpoch!==epoch||!permitted(p)||p.tab!==tab)return;p.data=response;r.draft=null;p.notice=t('Gespeichert.','Saved.')}
 catch(e){if(id(p)===user&&p.accessEpoch===epoch&&permitted(p))r.error=t('Änderung nicht gespeichert. Eingaben oder Datenstand prüfen.','Change not saved. Check input or refresh data.')}
 finally{if(id(p)===user){p.busy=false;if(p.isConnected)p.render()}}
}
function openDraft(p,r,kind,value){r.draft={kind,value:copy(value)};r.error='';p.render()}
function actions(p,r,section,t,save){
 const a=el(p,'div');a.className='org-actions';a.append(button(p,t('Speichern','Save'),save,'active'),button(p,t('Abbrechen','Cancel'),async()=>{if(await p.confirmDialog(t('Entwurf verwerfen?','Discard draft?'))){r.draft=null;r.error='';p.render()}}));section.append(a)
}
function inventoryEditor(p,r,t){
 const d=r.draft.value,s=el(p,'section');s.append(el(p,'h2',d.id?t('Inventar bearbeiten','Edit inventory'):t('Inventar hinzufügen','Add inventory')));
 const f=el(p,'div');f.className='org-fields';f.append(field(p,d,'name',t('Bezeichnung','Name')),select(p,d,'category',t('Kategorie','Category'),Object.entries(categories).map(([k,v])=>[k,t(...v)])),select(p,d,'room_id',t('Raum','Room'),[['',t('Kein Raum','No room')],...(p.data.rooms||[]).map(x=>[x.id,x.name])]),field(p,d,'brand',t('Hersteller','Brand')),field(p,d,'model',t('Modell','Model')),field(p,d,'serial',t('Seriennummer','Serial number')),field(p,d,'purchase_date',t('Kaufdatum','Purchase date'),'date'),field(p,d,'warranty_until',t('Garantie bis','Warranty until'),'date'));s.append(f,field(p,d,'note',t('Notiz','Note'),'textarea',1500));
 const docs=el(p,'div');docs.className='org-documents';docs.append(el(p,'h3',t('Dokumentenverweise','Document references')),el(p,'small',t('Nur Bezeichnung und Ablageort, keine Datei-Uploads. Für berechtigte Haushaltsmitglieder sichtbar.','Names and storage locations only, no file uploads. Visible to authorized household members.')));
 d.documents=d.documents||[];
 for(const [i,row] of d.documents.entries()){const line=el(p,'div');line.className='org-document';line.append(field(p,row,'name',t('Dokument','Document')),field(p,row,'reference',t('Ablageort / Referenz','Location / reference'),'text',500),button(p,t('Entfernen','Remove'),()=>{d.documents.splice(i,1);p.render()}));docs.append(line)}
 if(d.documents.length<10)docs.append(button(p,t('Dokumentenverweis hinzufügen','Add document reference'),()=>{d.documents.push({name:'',reference:''});p.render()}));s.append(docs);
 actions(p,r,s,t,()=>submit(p,r,{...d,action:d.id?'inventory_edit':'inventory_add'},t));return s
}
function maintenanceEditor(p,r,t){
 const d=r.draft.value,s=el(p,'section');s.append(el(p,'h2',t('Wartung aus Vorlage anlegen','Create maintenance from template')),select(p,d,'template',t('Vorlage','Template'),Object.entries(templates).map(([k,v])=>[k,t(...v)])),field(p,d,'title',t('Wartung','Maintenance')),field(p,d,'due',t('Erste Fälligkeit','First due date'),'date'));actions(p,r,s,t,()=>submit(p,r,{...d,action:'inventory_maintenance'},t));return s
}
function renderInventory(p,r,t,view){
 const intro=el(p,'div');intro.className='pageintro';const title=el(p,'div'),eyebrow=el(p,'div','ALLTAGSHUB');eyebrow.className='eyebrow';title.append(eyebrow,el(p,'h2',t('Inventar','Inventory')),el(p,'p',t('Geräte, Möbel, Garantien und Wartungen organisieren.','Organize devices, furniture, warranties and maintenance.')));intro.append(title);
 if(canWrite(p,'inventory_add'))intro.append(button(p,t('Neuer Gegenstand','Add item'),()=>openDraft(p,r,'inventory',blankInventory()),'active'));view.append(intro);if(!r.draft){const links=el(p,'section');links.className='org-related';links.append(el(p,'small',t('Fällige Wartungen und Verlauf findest du in der Hauswartung.','Find due maintenance and history in Home maintenance.')),button(p,t('Hauswartung öffnen','Open maintenance'),()=>nav(p,'maintenance')));view.append(links)}
 if(r.draft?.kind==='inventory'){view.append(inventoryEditor(p,r,t));return}
 if(r.draft?.kind==='maintenance'){view.append(maintenanceEditor(p,r,t));return}
 const searchCard=el(p,'section');searchCard.className='org-inventory-search';const search=el(p,'input');search.type='search';search.placeholder=t('Inventar durchsuchen','Search inventory');search.value=r.filter;search.setAttribute('aria-label',search.placeholder);const grid=el(p,'div');grid.className='org-grid';
 const draw=()=>{grid.replaceChildren();const query=r.filter.toLowerCase();for(const x of (p.data.inventory||[]).filter(x=>[x.name,x.brand,x.model,x.room_name].some(v=>String(v||'').toLowerCase().includes(query)))){const card=el(p,'section');card.className='org-card';card.append(el(p,'h3',x.name),el(p,'small',(categories[x.category]?t(...categories[x.category]):x.category)+' · '+(x.room_name||t('Kein Raum','No room'))));
 for(const [k,v] of [[t('Hersteller / Modell','Brand / model'),[x.brand,x.model].filter(Boolean).join(' · ')],[t('Seriennummer','Serial number'),x.serial],[t('Kaufdatum','Purchase date'),x.purchase_date],[t('Garantie bis','Warranty until'),x.warranty_until],[t('Notiz','Note'),x.note]])if(v){const line=el(p,'p',k+': '+v);line.className='org-detail';card.append(line)}
 if(x.documents?.length){const list=el(p,'ul');for(const doc of x.documents)list.append(el(p,'li',doc.name+(doc.reference?' · '+doc.reference:'')));card.append(list)}
 const a=el(p,'div');a.className='org-actions';
 if(canWrite(p,'inventory_edit'))a.append(button(p,t('Bearbeiten','Edit'),()=>openDraft(p,r,'inventory',x)));
 if(canWrite(p,'inventory_maintenance'))a.append(button(p,t('Wartung anlegen','Create maintenance'),()=>openDraft(p,r,'maintenance',{id:x.id,version:x.version,template:'annual',title:x.name+' · '+t('Wartung','Maintenance'),due:p.data.today})));
 if(canWrite(p,'inventory_delete'))a.append(button(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Inventareintrag wirklich löschen?','Delete inventory item?')))submit(p,r,{action:'inventory_delete',id:x.id,version:x.version,confirmation:'DELETE'},t)},'danger-button'));card.append(a);grid.append(card)}
 if(!grid.children.length){const empty=el(p,'section');empty.className='org-inventory-empty';const filtered=!!r.filter.trim();empty.append(el(p,'h2',filtered?t('Keine passenden Gegenstände','No matching items'):t('Dein Inventar ist noch leer','Your inventory is empty')),el(p,'p',filtered?t('Versuche einen anderen Suchbegriff.','Try another search term.'):t('Lege Geräte und Möbel an, um Garantien und Wartungen im Blick zu behalten.','Add devices and furniture to track warranties and maintenance.')));if(filtered)empty.append(button(p,t('Suche zurücksetzen','Clear search'),()=>{r.filter='';search.value='';draw();search.focus()}));else if(canWrite(p,'inventory_add'))empty.append(button(p,t('Ersten Gegenstand anlegen','Add first item'),()=>openDraft(p,r,'inventory',blankInventory()),'active'));grid.append(empty)}};
 search.addEventListener('input',()=>{r.filter=search.value;draw()});searchCard.append(search);view.append(searchCard,grid);draw();
}
function reminderEditor(p,r,t){const d=r.draft.value,s=el(p,'section');s.append(el(p,'h2',d.id?t('Erinnerung bearbeiten','Edit reminder'):t('Erinnerung anlegen','Add reminder')));const fields=el(p,'div');fields.className='org-fields';fields.append(field(p,d,'title',t('Titel','Title')),field(p,d,'date',t('Datum','Date'),'date'),field(p,d,'time',t('Uhrzeit (optional)','Time (optional)'),'time'));s.append(fields,field(p,d,'note',t('Notiz','Note'),'textarea',1000));actions(p,r,s,t,()=>submit(p,r,{...d,action:d.id?'reminder_edit':'reminder_add'},t));return s}
export function sharedTimerSeconds(deadline,now=Date.now()){const end=Date.parse(deadline);return Number.isFinite(end)&&Number.isFinite(now)?Math.max(0,Math.ceil((end-now)/1000)):0}
function updateSharedTimers(p){if(!permitted(p)||p.ownerDocument.hidden)return;for(const output of p.shadowRoot.querySelectorAll('[data-timer-deadline]')){const secs=sharedTimerSeconds(output.dataset.timerDeadline);output.textContent=[Math.floor(secs/3600),Math.floor(secs%3600/60),secs%60].map(x=>String(x).padStart(2,'0')).join(':')}}
function renderSharedTimers(p,r,t,view){
 if(!canWrite(p,'timer_start'))return;
 const section=el(p,'section');section.className='org-shared-timers';section.append(el(p,'h2',t('Gemeinsame Timer','Shared timers')),el(p,'small',t('Auf allen verbundenen Alltagshub-Geräten sichtbar. Home Assistant erzeugt beim Ablauf ein Ereignis für optionale Automationen; kein automatischer Lautsprecher- oder Push-Alarm.','Visible on connected Alltagshub devices. Home Assistant emits an expiry event for optional automations; no automatic speaker or push alarm.')));
 const name=el(p,'input');name.type='text';name.maxLength=80;name.placeholder=t('z. B. Wäsche','e.g. Laundry');name.setAttribute('aria-label',t('Timername','Timer name'));const minutes=el(p,'input');minutes.type='number';minutes.min='1';minutes.max='1440';minutes.step='1';minutes.value='10';minutes.setAttribute('aria-label',t('Minuten','Minutes'));
 const controls=el(p,'div');controls.className='org-fields';controls.append(name,minutes,button(p,t('Timer starten','Start timer'),()=>{const n=Number(minutes.value);if(!name.value.trim()||!Number.isInteger(n)||n<1||n>1440){r.error=t('Timername und 1–1440 Minuten eingeben.','Enter a timer name and 1–1440 minutes.');p.render();return}submit(p,r,{action:'timer_start',title:name.value.trim(),seconds:n*60},t)},'active'));section.append(controls);
 for(const timer of (p.data.household_timers||[]).filter(x=>['running','elapsed'].includes(x.status))){
  const row=el(p,'div');row.className='org-reminder-row';const info=el(p,'div');info.append(el(p,'strong',String(timer.title||'')));
  if(timer.status==='running'){const output=el(p,'strong');output.dataset.timerDeadline=timer.deadline;output.setAttribute('role','timer');info.append(output);row.append(info,button(p,t('Abbrechen','Cancel'),()=>submit(p,r,{action:'timer_cancel',id:timer.id,version:timer.version},t)))}
  else {info.append(el(p,'small',t('Abgelaufen','Finished')));row.append(info,button(p,t('Bestätigen','Acknowledge'),()=>submit(p,r,{action:'timer_ack',id:timer.id,version:timer.version},t)))}
  section.append(row)
 }
 const history=(p.data.household_timers||[]).filter(x=>['cancelled','acknowledged'].includes(x.status));if(history.length){const detail=el(p,'details');detail.append(el(p,'summary',t('Timerverlauf','Timer history')+' ('+history.length+')'));for(const x of history.slice().reverse())detail.append(el(p,'p',String(x.title)+' · '+(x.status==='cancelled'?t('Abgebrochen','Cancelled'):t('Bestätigt','Acknowledged'))));section.append(detail)}
 view.append(section);updateSharedTimers(p);
}
function renderNotifications(p,r,t,view){
 const items=notifications(p,r),intro=el(p,'div');intro.className='pageintro';const title=el(p,'div'),eyebrow=el(p,'div','ALLTAGSHUB');eyebrow.className='eyebrow';title.append(eyebrow,el(p,'h2',t('Benachrichtigungscenter','Notification centre')),el(p,'p',t('Fällige und kommende Haushaltsaufgaben, Wartungen, Vorräte und Garantien.','Due and upcoming household tasks, maintenance, stock expiry and warranties.')));intro.append(title);
 if(canWrite(p,'reminder_add'))intro.append(button(p,t('Neue Erinnerung','New reminder'),()=>openDraft(p,r,'reminder',blankReminder(p.data.today)),'active'));view.append(intro);
 if(r.draft?.kind==='reminder'){view.append(reminderEditor(p,r,t));return}
 renderSharedTimers(p,r,t,view);
 const settings=el(p,'section'),details=el(p,'details'),toggle=el(p,'input');details.append(el(p,'summary',t('Benachrichtigungseinstellungen','Notification settings')));toggle.type='checkbox';toggle.checked=r.popups;toggle.dataset.reminderPopups='true';toggle.addEventListener('change',()=>{r.popups=toggle.checked;try{localStorage.setItem('alltagshub:reminder-popups:v1:'+r.user,String(r.popups))}catch{}if(!r.popups){r.popup=null;p.render()}});
 const l=el(p,'label');l.append(toggle,el(p,'span',' '+t('Tablet-Hinweise auf diesem Gerät','Tablet hints on this device')));details.append(l,el(p,'small',t('Zeitgenaue Erinnerungen werden nur angezeigt, solange Alltagshub geöffnet ist. Kein Push-Dienst.','Timed reminders are displayed only while Alltagshub is open. No push service.')));settings.append(details);settings.className='org-notification-settings';
 const labels={task:[t('Aufgabe','Task'),'week'],maintenance:[t('Wartung','Maintenance'),'maintenance'],pantry:[t('Vorrat','Pantry'),'pantry'],warranty:[t('Garantie','Warranty'),'inventory'],reminder:[t('Erinnerung','Reminder'),null]};
 for(const [due,heading] of [[true,t('Jetzt fällig','Due now')],[false,t('Kommende 30 Tage','Upcoming 30 days')]]){
 const s=el(p,'section');s.append(el(p,'h2',heading));const list=items.filter(x=>x.due===due);if(!list.length)s.append(el(p,'p',t('Keine Einträge.','No items.')));
 for(const x of list){const line=el(p,'div');line.className='org-reminder-row';const body=el(p,'div');body.append(el(p,'strong',x.title),el(p,'small',labels[x.kind][0]+' · '+x.date+(x.time?' · '+x.time:'')));if(x.manual?.note)body.append(el(p,'small',x.manual.note));if(x.due)body.classList.add('org-due');line.append(body);const a=el(p,'div');a.className='org-actions';
 if(x.manual){const m=x.manual;if(canWrite(p,'reminder_done'))a.append(button(p,t('Erledigt','Done'),()=>submit(p,r,{action:'reminder_done',id:m.id,version:m.version,done:true},t)));if(canWrite(p,'reminder_edit'))a.append(button(p,t('Bearbeiten','Edit'),()=>openDraft(p,r,'reminder',m)));if(canWrite(p,'reminder_delete'))a.append(button(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Erinnerung löschen?','Delete reminder?')))submit(p,r,{action:'reminder_delete',id:m.id,version:m.version,confirmation:'DELETE'},t)}))}
 else if(labels[x.kind][1])a.append(button(p,t('Öffnen','Open'),()=>nav(p,labels[x.kind][1])));line.append(a);s.append(line)}view.append(s)}
 view.append(settings);const complete=(p.data.household_reminders||[]).filter(x=>x.done);if(complete.length){const s=el(p,'section'),details=el(p,'details');details.append(el(p,'summary',t('Erledigte Erinnerungen','Completed reminders')+' ('+complete.length+')'));for(const x of complete){const line=el(p,'div');line.className='org-reminder-row';line.append(el(p,'span',x.title+' · '+x.date));if(canWrite(p,'reminder_done'))line.append(button(p,t('Wieder öffnen','Reopen'),()=>submit(p,r,{action:'reminder_done',id:x.id,version:x.version,done:false},t)));if(canWrite(p,'reminder_delete'))line.append(button(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Erinnerung löschen?','Delete reminder?')))submit(p,r,{action:'reminder_delete',id:x.id,version:x.version,confirmation:'DELETE'},t)}));details.append(line)}s.append(details);view.append(s)}
}
function checkPopup(p,r,t){
 if(!r.popups||!permitted(p)||p.ownerDocument.hidden||p.activeDialog||p.busy||p.hasActiveEditor()||p.tab==='settings'||!p.isConnected)return;
 const stamp=localStamp(new Date(),p.hass?.config?.time_zone),row=notifications(p,r).find(x=>x.manual&&x.time&&x.date===stamp.date&&x.due&&!r.shown.has(x.key+':'+x.manual.version));
 if(r.popup&&!currentReminder(p.data,r.popup,new Date(),p.hass?.config?.time_zone)){r.popup=null;p.render()}
 if(r.shown.size>1000)r.shown.clear();
 if(row&&!r.popup){r.shown.add(row.key+':'+row.manual.version);r.popup=row;p.render()}
}
export function installOrganizationUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,original=Panel.prototype.render,groups=Panel.prototype.navigationGroups,click=Panel.prototype.click,editor=Panel.prototype.hasActiveEditor,target=Panel.prototype.editorNavigationTarget,connected=Panel.prototype.connectedCallback,disconnected=Panel.prototype.disconnectedCallback;
 Panel.prototype.navigationGroups=function(){const g=groups.call(this);if(permitted(this)){const home=g.find(x=>x[0]==='home');if(home){const household=g.find(x=>x[0]==='household')||home;if(this.data.preferences?.maintenance_enabled!==false)household[3].push(['inventory',t('Inventar','Inventory')]);home[3].push(['notifications',t('Benachrichtigungen','Notifications')])}}return g};
 Panel.prototype.editorNavigationTarget=function(a){return ['inventory','notifications'].includes(a)?a:target.call(this,a)};
 Panel.prototype.organizationDraftActive=function(){return !!record(this).draft};
 Panel.prototype.hasActiveEditor=function(){return this.organizationDraftActive()||editor.call(this)};
 Panel.prototype.click=async function(e){const a=e.composedPath?.().find(x=>x?.matches?.('[data-action]'))?.dataset.action;if(!['inventory','notifications'].includes(a))return click.call(this,e);if(!permitted(this)||this.activeDialog||this.busy||a==='inventory'&&this.data.preferences?.maintenance_enabled===false)return;if(this.tab===a)return;
 const r=record(this);if(r.draft||this.hasActiveEditor()&&!['settings','locked'].includes(this.tab)){this.editorNotice();return}if(this.settingsDirty()&&!await this.confirmDialog(t('Ungespeicherte Änderungen verwerfen?','Discard unsaved changes?')))return;if(['family','finance'].includes(this.tab))this.privateClear();if(this.tab==='rewards')this.clearRewards();this.cancelGlobalSearch();this.draft=null;r.error='';r.filter='';this.tab=a;this.render()};
 Panel.prototype.connectedCallback=function(){connected.call(this);this._orgTimer=setInterval(()=>checkPopup(this,record(this),t),15000);this._sharedTimerTick=setInterval(()=>updateSharedTimers(this),1000)};
 Panel.prototype.disconnectedCallback=function(){clearInterval(this._orgTimer);clearInterval(this._sharedTimerTick);const r=record(this);r.draft=null;r.popup=null;disconnected.call(this)};
 Panel.prototype.render=function(){original.call(this);if(this.activeDialog)return;const r=record(this);if(!permitted(this)){r.draft=null;r.popup=null;r.error='';r.notificationCache=null;return}const root=this.shadowRoot,main=root.querySelector('main'),more=root.querySelector('.header-more-menu');if(!main)return;root.append(el(this,'style',css));
 if(more&&this.tab!=='settings'&&this.tab!=='locked'){const count=notifications(this,r).filter(x=>x.due).length,b=button(this,t('Benachrichtigungen','Notifications')+' ('+count+')',()=>nav(this,'notifications'));more.prepend(b)}
 if(['inventory','notifications'].includes(this.tab)){if(this.tab==='inventory'&&this.data.preferences?.maintenance_enabled===false){this.tab='dashboard';this.render();return}for(const node of [...main.children])if(!node.matches('nav,.device-tools,.device-settings,.notice,.error'))node.remove();const view=el(this,'div');view.className='organization-view';if(r.error){const err=el(this,'p',r.error);err.setAttribute('role','alert');view.append(err)}if(this.tab==='inventory')renderInventory(this,r,t,view);else renderNotifications(this,r,t,view);main.append(view);updateSharedTimers(this)}
 if(r.popup&&!currentReminder(this.data,r.popup,new Date(),this.hass?.config?.time_zone))r.popup=null;
 if(r.popup&&!this.ownerDocument.hidden&&this.tab!=='settings'&&!this.hasActiveEditor()){const box=el(this,'aside');box.className='org-popup';box.setAttribute('role','status');box.append(el(this,'strong',t('Erinnerung','Reminder')),el(this,'span',r.popup.title),button(this,t('Schließen','Close'),()=>{r.popup=null;box.remove()}));root.append(box)}
 };
}

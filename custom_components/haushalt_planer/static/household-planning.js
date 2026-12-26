import {HOUSEHOLD_PLANNING_CSS} from './design-rules.js?v=0.91.0-beta.12';
import {encryptPrivateBackup,decryptPrivateBackup} from './private-backup-ui.js?v=0.91.0-beta.12';

function node(parent,tag,value,cls){
 const el=parent.ownerDocument.createElement(tag);
 if(value!=null)el.textContent=String(value);
 if(cls)el.className=cls;
 parent.append(el);return el;
}
function field(parent,title,type='text',value=''){
 const label=node(parent,'label',title),el=node(label,type==='textarea'?'textarea':'input');
 if(type!=='textarea')el.type=type;
 if(type==='checkbox'){el.checked=!!value;label.className='hp-check'}
 else el.value=value;
 if(type==='file')el.accept='image/jpeg,image/png,application/pdf';
 if(type==='password'){el.autocomplete='new-password';el.minLength=12;el.maxLength=128}
 return el;
}
function select(parent,title,choices){
 const input=node(node(parent,'label',title),'select');
 for(const [id,name] of choices)node(input,'option',name).value=id;
 return input;
}
function section(parent,title,open=false){
 const el=node(parent,'details');node(el,'summary',title);el.open=open;return el;
}
function bar(parent){return node(parent,'div',null,'hp-bar')}
function binaryFile(file){
 if(!file||file.size>512*1024||!['application/pdf','image/png','image/jpeg'].includes(file.type))throw Error('file');
 return file.arrayBuffer().then(buffer=>{
  const bytes=new Uint8Array(buffer);let raw='';
  for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return {name:file.name,mime:file.type,data:btoa(raw)};
 });
}
function download(doc,x){
 const ext={'application/pdf':'pdf','image/png':'png','image/jpeg':'jpg'}[x.mime];
 if(!ext||typeof x.data!=='string'||x.data.length>700000)throw Error('file');
 const bytes=Uint8Array.from(atob(x.data),v=>v.charCodeAt(0));
 const link=doc.createElement('a');link.download=String(x.name).replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9._ -]/g,'_')+'.'+ext;
 link.href=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
function openPanel(p,t,family){
 if(p.activeDialog||p.busy||!p.isConnected||p.demoActive||p.accessGate)return;
 const root=p.shadowRoot,dialog=node(root,'dialog',null,'hp-dialog'),scope=p.platformClient.requestScope();
 const heading=bar(dialog),title=node(heading,'h2',family?t('Familienkreise','Family circles'):t('Aufgaben planen','Plan tasks'));
 title.id='hp-title';dialog.setAttribute('aria-labelledby',title.id);
 const status=node(dialog,'p',null,'hp-status');status.setAttribute('role','status');
 const body=node(dialog,'div',null,'hp-body');
 let timer,expiry,permissionCheck,changed=false,busy=false;
 const active=()=>p.activeDialog?.element===dialog&&p.isConnected&&p.platformClient.requestScope()===scope&&!p.accessGate&&!p.demoActive;
 function finish(){
  if(p.activeDialog?.element!==dialog)return;
  clearInterval(timer);clearInterval(permissionCheck);clearTimeout(expiry);dialog.close();dialog.remove();p.activeDialog=null;
  if(!p.isConnected||scope!==p.platformClient.requestScope())return;
  if(p.dialogRenderPending){p.dialogRenderPending=false;p.render()}
  if(changed)void p.load(true);
 }
 p.activeDialog={element:dialog,finish};
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish()});
 for(const type of ['click','input','change','keydown'])dialog.addEventListener(type,e=>e.stopPropagation());
 const close=node(heading,'button',null,'hp-close');close.type='button';close.onclick=finish;close.setAttribute('aria-label',t('Schließen','Close'));close.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
 dialog.showModal();
 async function run(fn){
  if(busy||!active())return;
  busy=true;status.textContent=t('Wird geladen …','Loading …');body.inert=true;
  try{await fn();if(active())status.textContent=''}
  catch(e){
   if(!active())return;
   if(e?.code==='unauthorized'||e?.code==='session_required'){finish();return}
   status.textContent=e?.message==='file'?t('Bitte JPG, PNG oder PDF bis 512 KiB wählen.','Choose JPG, PNG or PDF up to 512 KiB.'):
    t('Nicht bestätigt. Prüfe Eingabe und Berechtigung und öffne die Ansicht bei Bedarf erneut.','Not confirmed. Check the details and access. Reopen this view to refresh.');
  }finally{busy=false;body.inert=false}
 }
 function button(parent,title,fn,primary=false){
  const b=node(parent,'button',title,primary?'hp-primary':'');b.type='button';b.onclick=()=>run(fn);return b;
 }
 function reset(){
  clearInterval(timer);clearInterval(permissionCheck);clearTimeout(expiry);body.replaceChildren();body.scrollTop=0;
 }
 const date=s=>s?new Intl.DateTimeFormat(t('de-DE','en-GB'),{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'}).format(new Date(s+'T12:00Z')):'–';
 const work=(op,fields={})=>{
  if(!active())throw Error('Stale');
  return p.request('dashboard',{action:'work',op,...fields,...(p.token?{token:p.token}:{})});
 };
 async function planning(filter='open'){
  const data=await work('view');if(!active())return;
  reset();
  const tabs=bar(body);tabs.classList.add('hp-tabs');const choices=[['open',t('Offen','Open')],['inbox',t('Eingang','Inbox')],['review',t('Freigaben','Reviews')],['done',t('Erledigt','Done')],['bundles',t('Pakete','Bundles')],['flow',t('Abhängigkeiten','Dependencies')],['sync',t('Listenabgleich','List sync')]];
  for(const [key,name] of choices)button(tabs,name,()=>planning(key),filter===key).setAttribute('aria-pressed',String(filter===key));
  const save=async(op,fields,next=filter)=>{
   await work(op,{...fields,revision:data.revision});changed=true;
   if(active())await planning(next);
  };
  if(filter==='inbox'){
   const form=bar(body),name=field(form,t('Neue Aufgabe','New task')),minutes=field(form,t('Minuten','Minutes'),'number','15'),due=field(form,t('Fällig','Due'),'date',data.today);
   minutes.min=1;minutes.max=480;name.maxLength=100;due.min=data.today;
   button(form,t('Ablegen','Add'),()=>save('inbox',{name:name.value,minutes:Number(minutes.value),date:due.value}),true);
   node(body,'small',t('Unzugeteilte Aufgaben. Neue Einträge sind für die laufende Woche bestimmt.','Unassigned tasks. Add items for this week.'));
  }
  if(filter==='flow'){
   if(!data.edges.length)node(body,'p',t('Keine Abhängigkeiten für diese drei Wochen.','No dependencies for these three weeks.'));
   for(const edge of data.edges){
    const row=node(body,'article');
    node(row,'strong',edge.before+' → '+edge.name);
    node(row,'small',[date(edge.due)+' → '+date(edge.date),edge.preview?t('Vorschau','Preview'):edge.ready?t('Erfüllt','Ready'):t('Wartet','Waiting')].join(' · '));
   }
   return;
  }
  if(filter==='bundles'){
   node(body,'p',t('Markiere Aufgaben unter „Offen“ und speichere sie als Paket. Jede Nutzung erstellt neue Aufgaben im Eingang.','Select open tasks and save a bundle. Each use creates new inbox tasks.'));
   for(const b of data.bundles){
    const group=section(body,b.name+' · '+b.items.length);
    for(const entry of b.items)node(group,'p',entry.name+' · '+entry.minutes+' min');
    const due=field(group,t('Datum dieser Woche','Date this week'),'date',data.today);
    button(group,t('Paket verwenden','Apply bundle'),()=>save('use_bundle',{bundle:b.id,date:due.value},'inbox'),true);
    if(p.hass.user.is_admin&&(!p.data.protected||p.data.settings_unlocked))button(group,t('Paket löschen','Delete bundle'),()=>{if(confirm(t('Vorlage löschen?','Delete template?')))return save('remove_bundle',{bundle:b.id})});
   }
   return;
  }
  if(filter==='sync'){
   const sources=Object.keys(p.hass.states||{}).filter(id=>id.startsWith('todo.')&&!id.startsWith('todo.alltagshub_'));
   for(const link of data.links){
    const paired=data.rows.find(x=>x.id===link.id);
    const line=bar(body);node(line,'small',(paired?.name||t('Frühere Aufgabe','Earlier task'))+' · '+link.entity);
    button(line,t('Verknüpfung lösen','Unlink'),()=>save('unlink',{entity:link.entity,uid:link.uid}));
   }
   if(!sources.length){node(body,'p',t('Keine externe HA-Aufgabenliste verfügbar.','No external HA to-do list available.'));return}
   const list=select(body,t('Externe Aufgabenliste','External to-do list'),sources.map(id=>[id,p.hass.states[id].attributes?.friendly_name||id]));
   const target=node(body,'div');
   node(body,'small',t('Du verknüpfst einzelne Einträge. Nur der Status wird auf Anforderung abgeglichen. Der Import übernimmt den Titel in den gemeinsamen Eingang.','Link individual entries. Only status is synced on demand. Import copies the title into the shared inbox.'));
   list.onchange=()=>target.replaceChildren();
   button(body,t('Liste laden','Load list'),async()=>{
    const entity=list.value,r=await work('remote',{entity});if(!active())return;
    target.replaceChildren();
    if(!r.items.length)node(target,'p',t('Keine Einträge mit eindeutiger ID.','No items with a unique ID.'));
    for(const item of r.items){
     const link=data.links.find(x=>x.entity===entity&&x.uid===item.uid);
     const group=section(target,item.name+' · '+(item.done?t('Erledigt','Done'):t('Offen','Open')));
     const values={entity,uid:item.uid,summary:item.name,seen:item.done};
     if(link){
      const local=data.rows.find(x=>x.id===link.id);
      node(group,'p',local?local.name+' · '+(local.done?t('Erledigt','Done'):t('Offen','Open')):t('Außerhalb der aktuellen Woche','Outside current week'));
      if(r.writable)button(group,t('Abgleichen','Sync'),()=>save('sync',values),true);
      else button(group,t('Status übernehmen','Use external status'),()=>save('pull',values),true);
      button(group,t('Verknüpfung lösen','Unlink'),()=>save('unlink',values));
     }else{
      if(!item.done)button(group,t('In den Eingang importieren','Import into inbox'),()=>save('import',values,'inbox'));
      if(data.rows.length){
       const local=select(group,t('Verknüpfen mit','Pair with'),data.rows.map(x=>[x.id,x.name+' · '+date(x.date)]));
       button(group,t('Status übernehmen','Use external status'),()=>save('pull',{...values,id:local.value}));
       if(r.writable)button(group,t('Status an HA senden','Send status to HA'),()=>save('push',{...values,id:local.value}));
      }
     }
    }
   });
   return;
  }
  const visible=data.rows.filter(x=>filter==='review'?x.review_pending:filter==='done'?x.done:!x.review_pending&&!x.done&&(filter!=='inbox'||!x.person));
  if(!visible.length){node(body,'p',t('Hier steht gerade nichts an.','Nothing here right now.'));return}
  const bulk=node(body,'div',null,'hp-bulk'),pair=()=>node(bulk,'div',null,'hp-pair');
  const picked=new Set(),actions=bar(bulk),ids=()=>({ids:[...picked]});
  const all=field(actions,t('Alle auswählen','Select all'),'checkbox',false);
  const boxes=[];
  all.onchange=()=>{for(const box of boxes){box.checked=all.checked;box.onchange()}};
  if(filter!=='review'){
   button(actions,filter==='done'?t('Wieder öffnen','Reopen'):t('Erledigen','Complete'),()=>save(filter==='done'?'reopen':'complete',ids()),true);
   if(filter==='inbox'&&p.data.access.person_id)button(actions,t('Übernehmen','Claim'),()=>save('claim',ids()));
   if(filter!=='done'&&p.hass.user.is_admin&&(!p.data.protected||p.data.settings_unlocked)&&p.data.people.length){
    const assign=pair(),who=select(assign,t('Zuständig','Assign to'),p.data.people.map(x=>[x.id,x.name]));
    button(assign,t('Zuteilen','Assign'),()=>save('assign',{...ids(),person:who.value}));
   }
   const bundle=pair(),name=field(bundle,t('Paketname','Bundle name'));
   button(bundle,t('Als Paket sichern','Save bundle'),()=>save('bundle',{...ids(),name:name.value},'bundles'));
  }else{
   button(actions,t('Freigeben','Approve'),()=>save('approve',ids()),true);
   button(actions,t('Zurückgeben','Send back'),()=>save('return',ids()));
  }
  node(body,'small',t('Wähle bis zu 40 Aufgaben aus. Ein Paket speichert die Auswahl als Vorlage für später.','Select up to 40 tasks. A bundle saves your selection as a reusable template.'));
  const reasons={manual:t('Manuell zugeteilt','Manually assigned'),fair:t('Auslastung und verfügbare Tage','Workload and available days'),rotation:t('Rotation','Rotation'),fixed:t('Feste Person','Fixed assignee'),substitute:t('Vertretung','Substitute'),unassigned:t('Ohne Zuteilung','Unassigned')};
  for(const x of visible){
   const el=node(body,'article'),check=field(el,x.name,'checkbox',false);
   if(x.proof){const img=p.ownerDocument.createElement('img');img.className='hp-proof';img.src='data:image/jpeg;base64,'+x.proof;img.alt=t('Foto als Nachweis: ','Photo as proof: ')+x.name;img.loading='lazy';el.append(img)}
   check.disabled=filter==='review'&&!x.can_review;
   if(!check.disabled)boxes.push(check);
   check.onchange=()=>check.checked?picked.add(x.id):picked.delete(x.id);
   node(el,'small',[date(x.date),x.slot?.join('–')||x.window?.join('–'),x.minutes+' min',x.person?x.person_name:t('Eingang','Inbox'),x.review_returned&&t('Zurückgegeben','Returned'),x.slot_unavailable&&t('Kein freies Zeitfenster bestätigt','No free time confirmed')].filter(Boolean).join(' · '));
   const extra=section(el,t('Zuteilung und Anhänge','Assignment and files')+' ('+x.files.length+')');
   node(extra,'p',reasons[x.reason]||x.reason);
   const a=x.allocation_info;
   if(a?.home&&!x.manual)node(extra,'p',t('Im Homeoffice, deshalb zuerst hier','Working from home, so it comes here first'));
   if(a&&!x.manual)node(extra,'small',t('Passende Kombinationen aus Person und Tag','Eligible person and day combinations')+' · '+a.choices+' · '+t('Zuvor verplant','Already planned')+' '+a.day_before+' min '+t('am Tag','that day')+', '+a.week_before+(a.budget?'/'+a.budget:'')+' min '+t('in der Woche','this week')+(x.reason==='rotation'?' · '+a.rotations+' '+t('bisherige Einsätze','previous turns'):''));
   for(const file of x.files){
    const line=bar(extra);
    button(line,file.name,async()=>{const result=await work('file',{id:x.id,file_id:file.id});if(active())download(p.ownerDocument,result)});
    if(x.can_edit!==false)button(line,t('Entfernen','Remove'),()=>{if(confirm(t('Anhang entfernen?','Remove attachment?')))return save('detach',{ids:[x.id],file_id:file.id})});
   }
   if(x.can_edit===false)continue;
   const file=field(extra,t('Foto oder PDF, im Haushalt sichtbar, bis 512 KiB','Shared photo or PDF, up to 512 KiB'),'file');
   button(extra,t('Anhängen','Attach'),async()=>save('attach',{ids:[x.id],...await binaryFile(file.files[0])}));
  }
 }
 async function circle(op,values={}){
  if(!active())throw Error('Stale');
  return p.request('private',{module:'family',action:'circle',op,...values});
 }
 async function circles(){
  const data=await circle('list');if(!active())return;
  reset();
  if(!p.data.access.restricted){
   const form=bar(body),name=field(form,t('Neuer Familienkreis','New family circle'));name.maxLength=80;
   button(form,t('Erstellen','Create'),async()=>show(await circle('create',{name:name.value})),true);
  }
  if(!data.circles.length)node(body,'p',t('Noch kein Familienkreis verfügbar.','No family circle available yet.'));
  for(const item of data.circles)button(body,item.name,async()=>show(await circle('open',{circle:item.id})));
  if(data.circles.length===1&&p.data.access.restricted)show(await circle('open',{circle:data.circles[0].id}));
 }
 function show(c,tab='messages'){
  if(!active())return;
  if(c.deleted)return circles();
  reset();
  const owner=c.permission==='owner',member=owner||c.permission==='member';
  const base={circle:c.id,revision:c.revision},apply=async(op,values={})=>show(await circle(op,{...base,...values}),tab);
  const started=Date.now(),server=Date.parse(c.now);
  // Expire a revoked view even when no button is pressed. Keep drafts intact.
  let checking=false;
  permissionCheck=setInterval(async()=>{
   if(!active()||checking||busy)return;
   checking=true;
   try{
    const result=await circle('list');
    if(active()&&!result.circles.some(x=>x.id===c.id&&x.permission===c.permission))finish();
   }catch{if(active())finish()}
   finally{checking=false}
  },30000);
  if(c.until){
   const expire=()=>{const left=Date.parse(c.until)-server-(Date.now()-started);if(left<=0)finish();else expiry=setTimeout(expire,Math.min(left,3600000))};
   expire();if(!active())return;
   node(body,'small',t('Zugriff bis ','Access until ')+new Date(c.until).toLocaleString(t('de-DE','en-GB')));
  }
  const header=bar(body);
  button(header,t('Alle Kreise','All circles'),circles);
  node(header,'h3',c.name);
  button(header,t('Aktualisieren','Refresh'),async()=>show(await circle('open',base),tab));
  if(c.permission==='child'){
   const w=c.wall;
   if(!w.wake){node(body,'p',t('Deine Aufstehzeit ist noch nicht eingestellt.','Your wake-up time has not been set.'));return}
   if(body.requestFullscreen&&p.ownerDocument.fullscreenEnabled){
    button(header,t('Vollbild','Full screen'),async()=>{
     if(p.ownerDocument.fullscreenElement)await p.ownerDocument.exitFullscreen();
     else await body.requestFullscreen();
    });
   }
   const face=node(body,'section',null,'hp-face'),time=node(face,'strong'),message=node(face,'p');
   const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:p.hass.config?.time_zone||'UTC',hour:'2-digit',minute:'2-digit',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit'});
   const tick=()=>{
    if(!active()){clearInterval(timer);return}
    const now=clock.format(new Date(server+Date.now()-started)),value=now.slice(-5);
    if(now.slice(0,10)!==c.today){
     if(!busy)void run(async()=>show(await circle('open',base)));
     return;
    }
    time.textContent=value;
    const awake=value>=w.wake&&value<'18:00';
    face.classList.toggle('day',awake);
    message.textContent=(awake?t('Guten Morgen!','Good morning!'):t('Ruhezeit','Quiet time'))+' · '+t('Aufstehen um ','Wake up at ')+w.wake;
   };
   tick();timer=setInterval(tick,1000);
   for(const part of ['morning','evening']){
    node(body,'h3',part==='morning'?t('Mein Morgen','My morning'):t('Mein Abend','My evening'));
    if(p.data.child_progress&&w[part].length&&c.checked.date===c.today&&w[part].every((_,i)=>c.checked[part]?.includes(i))){
     node(body,'strong',part==='morning'?t('✓ Morgenroutine geschafft!','✓ Morning routine complete!'):t('✓ Abendroutine geschafft!','✓ Evening routine complete!'));
    }
    w[part].forEach((value,index)=>{
     const done=c.checked.date===c.today&&c.checked[part]?.includes(index);
     button(body,(done?'✓ ':'○ ')+value,()=>apply('check',{part,index}),done).setAttribute('aria-pressed',String(!!done));
    });
   }
   for(const task of p.data.tasks||[])node(body,'p',(task.done?'✓ ':task.review_pending?'… ':'○ ')+task.name);
   return;
  }
  const tabs=bar(body);
  for(const [key,name] of [['messages',t('Nachrichten','Messages')],['contacts',t('Kontakte','Contacts')],['dates',t('Countdowns','Countdowns')],...(member?[['files',t('Dokumente','Documents')]]:[]),...(owner?[['members',t('Mitglieder','Members')]]:[])]){
   button(tabs,name,()=>show({...c,now:new Date(server+Date.now()-started).toISOString()},key),tab===key).setAttribute('aria-pressed',String(tab===key));
  }
  const remove=(parent,item)=>{if(owner)button(parent,t('Löschen','Delete'),()=>{if(confirm(t('Eintrag löschen?','Delete entry?')))return apply('remove',{section:tab,item:item.id})})};
  if(tab==='messages'){
   if(member){
    const text=field(body,t('Neue Nachricht an den Kreis','New message to this circle'),'textarea');text.maxLength=2000;
    button(body,t('Senden','Send'),()=>apply('post',{body:text.value}),true);
   }
   for(const m of c.messages){
    const row=node(body,'article');node(row,'strong',m.sender+' · '+new Date(m.at).toLocaleString(t('de-DE','en-GB')));
    node(row,'p',m.body);
    if(m.mine)node(row,'small',m.receipts.length?t('Gelesen von ','Read by ')+m.receipts.map(x=>x.name+' ('+new Date(x.at).toLocaleString(t('de-DE','en-GB'))+')').join(', '):t('Noch keine Lesebestätigung','No read receipts yet'));
    else if(!m.read)button(row,t('Als gelesen bestätigen','Confirm read'),()=>apply('ack',{item:m.id}));
    else node(row,'small',t('Gelesen','Read'));
    remove(row,m);
   }
  }else if(tab==='contacts'){
   if(member){
    const form=section(body,t('Kontakt hinzufügen','Add contact'),!c.contacts.length);
    const name=field(form,t('Name','Name')),relation=field(form,t('Bezug, z. B. Schule','Relationship, e.g. school')),phone=field(form,t('Telefon','Phone'),'tel'),email=field(form,'E-Mail','email');
    button(form,t('Speichern','Save'),()=>apply('contact',{name:name.value,phone:phone.value,email:email.value,relation:relation.value}),true);
   }
   for(const x of c.contacts){
    const row=node(body,'article');node(row,'strong',[x.name,x.relation].filter(Boolean).join(' · '));
    if(x.phone)node(row,'p',x.phone);if(x.email)node(row,'p',x.email);
    remove(row,x);
   }
  }else if(tab==='dates'){
   if(member){
    const form=bar(body),name=field(form,t('Ereignis','Event')),when=field(form,t('Datum','Date'),'date'),birthday=field(form,t('Geburtstag, jährlich','Birthday, yearly'),'checkbox',false);
    button(form,t('Hinzufügen','Add'),()=>apply('date',{name:name.value,date:when.value,birthday:birthday.checked}),true);
   }
   for(const x of c.dates){
    const row=node(body,'article');node(row,'strong',x.name);
    node(row,'p',date(x.next)+' · '+(x.days===0?t('Heute','Today'):x.days===1?t('Morgen','Tomorrow'):x.days<0?t('Vergangen','Past'):t('Noch ','In ')+x.days+t(' Tage',' days')));
    remove(row,x);
   }
  }else if(tab==='files'&&member){
   node(body,'p',t('Nur für Mitglieder. Wähle einen neutralen sichtbaren Titel. Der Inhalt wird hier verschlüsselt. Ohne das Passwort gibt es keine Wiederherstellung.','Members only. Choose a neutral visible label. This browser encrypts the file. The password cannot be recovered.'));
   const form=section(body,t('Dokument schützen','Protect document'));
   const name=field(form,t('Sichtbarer Titel','Visible title')),file=field(form,'PDF, JPG, PNG · 512 KiB','file');
   const pass=field(form,t('Passwort, mindestens 12 Zeichen','Password, at least 12 characters'),'password'),again=field(form,t('Passwort wiederholen','Repeat password'),'password');
   button(form,t('Verschlüsseln und speichern','Encrypt and save'),async()=>{
    if(pass.value!==again.value||pass.value.length<12)throw Error('Password');
    const doc=await encryptPrivateBackup({...await binaryFile(file.files[0]),circle:c.id},pass.value);
    pass.value='';again.value='';
    await apply('upload',{name:name.value,document:doc});
   },true);
   for(const x of c.files){
    const row=section(body,x.name),pw=field(row,t('Passwort','Password'),'password');
    button(row,t('Entschlüsselt herunterladen','Download decrypted file'),async()=>{
     const result=await circle('download',{...base,item:x.id});
     if(!active())return;
     const doc=await decryptPrivateBackup(result.document,pw.value);pw.value='';
     if(doc.circle!==c.id)throw Error('file');
     if(active())download(p.ownerDocument,doc);
    });
    remove(row,x);
   }
  }else if(tab==='members'&&owner){
   node(body,'p',t('Gäste können bis zum Ablauf alle Kontakte, Nachrichten und Termine des Kreises sehen und Nachrichten bestätigen. Für begrenzte Inhalte einen eigenen Kreis anlegen.','Visitors see all contacts, messages and events in this circle until expiry and can acknowledge messages. Create a separate circle to share less.'));
   const add=node(body,'div');
   button(add,t('HA-Konto auswählen','Select HA account'),async()=>{
    const result=await circle('accounts',base);if(!active())return;
    add.replaceChildren();
    if(!result.accounts.length){node(add,'small',t('Kein weiteres Konto verfügbar.','No other accounts available.'));return}
    const who=select(add,t('Konto','Account'),result.accounts.map(a=>[a.id,a.name]));
    const detail=node(add,'div');
    who.onchange=()=>{
     detail.replaceChildren();const role=result.accounts.find(x=>x.id===who.value).role;
     const kind=select(detail,t('Zugriff','Access'),role==='child'?[['child',t('Kinderdisplay','Child display')]]:[['visitor',t('Besuch auf Zeit','Temporary visitor')],...(role==='guest'?[]:[['member',t('Mitglied','Member')]])]);
     const until=field(detail,t('Zugriff bis (Ortszeit dieses Geräts)','Access until (device local time)'),'datetime-local');
     kind.onchange=()=>{until.parentElement.hidden=kind.value!=='visitor'};kind.onchange();
     button(detail,t('Freigeben','Grant access'),()=>apply('grant',{user:who.value,kind:kind.value,until:kind.value==='visitor'?new Date(until.value).toISOString():''}),true);
    };who.onchange();
   });
   for(const [id,g] of Object.entries(c.grants)){
    const row=node(body,'article');node(row,'strong',g.name);
    node(row,'small',g.until?new Date(g.until).toLocaleString(t('de-DE','en-GB')):g.kind==='child'?t('Kinderdisplay','Child display'):t('Mitglied','Member'));
    if(g.kind==='child'){
     const wall=c.walls[id]||{},group=section(row,t('Kinderdisplay einrichten','Set up child display'));
     const wake=field(group,t('Aufstehen','Wake up'),'time',wall.wake||'07:00');
     const morning=field(group,t('Morgenroutine, ein Schritt je Zeile','Morning routine, one step per line'),'textarea',(wall.morning||[]).join('\n'));
     const evening=field(group,t('Abendroutine, ein Schritt je Zeile','Evening routine, one step per line'),'textarea',(wall.evening||[]).join('\n'));
     const lines=el=>el.value.split('\n').map(s=>s.trim()).filter(Boolean);
     button(group,t('Display speichern','Save display'),()=>apply('wall',{user:id,wake:wake.value,morning:lines(morning),evening:lines(evening)}),true);
    }
    button(row,t('Zugriff entziehen','Revoke access'),()=>apply('revoke',{user:id}));
   }
   button(body,t('Kreis löschen','Delete circle'),()=>{if(confirm(t('Kreis mit allen Inhalten endgültig löschen?','Permanently delete this circle and its contents?')))return apply('delete',{confirm:'DELETE'})});
  }
 }
 void run(family?circles:()=>planning());
}
const installed=new WeakSet();
export function installHouseholdPlanning(Panel,lang){
 if(installed.has(Panel))return;installed.add(Panel);
 const render=Panel.prototype.render,t=(de,en)=>lang==='de'?de:en;
 Panel.prototype.render=function(...args){
  const out=render.apply(this,args);
  if(this.activeDialog||!this.data?.access||this.accessGate||this.accessAdmin||this.accessPersonal||this.demoActive||this.platformPanel||this.wizard||this.taskFocusId||this.privateDraft||this.getAttribute('data-device-mode')==='kiosk')return out;
  const root=this.shadowRoot,main=root.querySelector('main'),access=this.data.access;
  if(!main||main.querySelector('.hp-entry'))return out;
  const family=access.restricted?this.data.circles_enabled&&['child','guest'].includes(access.role):this.tab==='family'&&this.data.preferences?.family_enabled;
  if(!family&&(access.restricted||!['my-tasks','catalog','week'].includes(this.tab)))return out;
  node(root,'style',HOUSEHOLD_PLANNING_CSS);
  const entry=node(main,'div',null,'hp-entry');
  const label=family?(access.role==='child'?t('Mein Kinderdisplay','My display'):t('Familienkreise','Family circles')):t('Aufgaben planen','Plan tasks');
  const b=node(entry,'button',label,'hp-primary');b.type='button';b.dataset.householdPlan=family?'family':'tasks';b.dataset.menuIcon='people';
  b.onclick=e=>{e.stopPropagation();openPanel(this,t,family)};
  const anchor=main.querySelector(':scope > .pageintro')||main.querySelector(':scope > .organization-view > .pageintro')||main.querySelector(':scope > .page-header,:scope > .page-title,:scope > .workspace-title,:scope > h1,:scope > header,:scope > nav');
  const calendarTitle=this.tab==='week'&&main.querySelector('.calendar-pageintro h2');
  if(calendarTitle){
   const familyMenu=main.querySelector('.calendar-family-row')||main.querySelector('.calendar-more-row,.calendar-family-menu>div');
   if(familyMenu)familyMenu.append(entry);
   else{calendarTitle.parentElement.classList.add('calendar-title-actions');calendarTitle.after(entry)}
  }else if(!family&&main.querySelector(':scope > .pageintro .head')){
   // Tasks pages: one action row with the page's own buttons, primary action last.
   const head=main.querySelector(':scope > .pageintro .head'),primary=head.querySelector(':scope > .active');
   entry.classList.add('hp-entry-inline');head.classList.add('hp-entry-row');head.insertBefore(entry,primary||null);
  }else if(anchor)anchor.after(entry);else main.prepend(entry);
  if(!family){
   const rows=new Map([...(this.data.rows||[]),...(this.data.overdue||[]),...(this.data.calendar_rows||[])].map(x=>[x.id,x]));
   for(const toggle of main.querySelectorAll('[data-action="toggle"]')){
    const row=rows.get(toggle.dataset.id);if(!row)continue;
    const label=[row.slot?.join('–'),row.review_pending&&t('Wartet auf Freigabe','Awaiting review'),row.review_returned&&t('Bitte nachbessern','Needs another look')].filter(Boolean).join(' · ');
    if(label){const note=node(toggle.parentNode,'small',label,'hp-task-state');toggle.after(note)}
    if(row.review_pending)toggle.disabled=true;
   }
  }
  return out;
 };
}

export {node,field,select,section,bar,binaryFile,download};

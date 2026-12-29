// Dictation through the speech recognition that is set up in Home Assistant (Assist). Without one there is no button.
// The microphone is on only while the small window is open. What was said is shown first and saved only by the person.
import {spokenAppointment,spokenItems,tidy} from './spoken-words.js?v=0.93.0-beta.2';
import {uiLanguage} from './i18n.js?v=0.93.0-beta.2';

const known=new WeakMap(),ASK=600000,LONGEST=60000;
const MIC='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/></svg>';
const PEN='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 3L8 18.500 4 20ZM14.500 6l3 3"/></svg>';
const DONE='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
const el=(p,tag,text,cls)=>{const n=p.ownerDocument.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n};
const button=(p,text,fn,cls)=>{const b=el(p,'button',text,cls);b.type='button';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();fn(e)});return b};

/** A browser gives the microphone only to a secure address. */
export const canListen=w=>!!(w&&w.isSecureContext===true&&w.navigator?.mediaDevices?.getUserMedia&&(w.AudioContext||w.webkitAudioContext));
/** The recognition in the language of the interface first, then the one marked as preferred. */
export function choosePipeline(result,lang){
 const rows=(result?.pipelines||[]).filter(x=>x?.stt_engine),speaks=x=>String(x.stt_language||x.language||'').toLowerCase().split(/[-_]/)[0]===lang,first=rows.find(x=>x.id===result.preferred_pipeline);
 if(first&&speaks(first))return first;return rows.find(speaks)||first||rows[0]||null;
}
/** The pipeline to use, or null. Asks once in a while and calls ready() when something new is known. */
export function dictation(p,ready){
 const user=p.hass?.user?.id,w=p.ownerDocument?.defaultView;if(!user||p.demoActive||!canListen(w)||typeof p.hass.callWS!=='function'||typeof p.hass.connection?.subscribeMessage!=='function')return null;
 let r=known.get(p);if(r?.user!==user)known.set(p,r={user,at:0,pipeline:null,busy:false});
 if(!r.busy&&Date.now()-r.at>ASK){r.busy=true;p.hass.callWS({type:'assist_pipeline/pipeline/list'}).then(x=>choosePipeline(x,uiLanguage(p.hass)),()=>null).then(x=>{const fresh=x?.id!==r.pipeline?.id;r.pipeline=x;r.at=Date.now();r.busy=false;if(fresh&&known.get(p)===r&&p.isConnected)ready?.()})}
 return r.pipeline;
}

// Runs beside the page, so a busy page does not cut words.
const WORKLET='class A extends AudioWorkletProcessor{constructor(){super();this.b=[];this.n=0}process(i){const c=i[0]&&i[0][0];if(!c)return true;const o=new Int16Array(c.length);let m=0;for(let k=0;k<c.length;k++){const v=Math.max(-1,Math.min(1,c[k]));o[k]=v<0?v*32768:v*32767;m=Math.max(m,Math.abs(v))}this.b.push(o);this.n+=o.length;if(this.n>=2048){const all=new Int16Array(this.n);let at=0;for(const x of this.b){all.set(x,at);at+=x.length}this.b=[];this.n=0;this.port.postMessage({pcm:all.buffer,level:m},[all.buffer])}return true}}registerProcessor("alltagshub-ear",A)';

/** Listens until silence, stop() or a minute. Resolves with the text, rejects with an Error whose code says why. */
export function listen(p,pipeline,{level=()=>{},phase=()=>{}}={}){
 const w=p.ownerDocument.defaultView,connection=p.hass.connection,fail=code=>Object.assign(Error(code),{code});
 let context,stream,node,handler=null,waiting=[],unsubscribe,over=false,sent=false,timer,settle;
 const result=new Promise((resolve,reject)=>{settle={resolve,reject}});result.catch(()=>{});
 const quiet=()=>{try{node?.port&&(node.port.onmessage=null);node?.disconnect()}catch{}stream?.getTracks().forEach(x=>x.stop());stream=null;context?.close?.().catch?.(()=>{});context=null};
 const send=bytes=>{const all=new Uint8Array(1+(bytes?.byteLength||0));all[0]=handler;if(bytes)all.set(new Uint8Array(bytes),1);connection.socket.send(all)};
 const finish=(code,text)=>{if(over)return;over=true;w.clearTimeout(timer);quiet();Promise.resolve(unsubscribe).then(off=>off?.()).catch(()=>{});if(code)settle.reject(fail(code));else settle.resolve(text)};
 const stop=()=>{if(over||sent)return;sent=true;quiet();phase('working');if(handler!==null)try{send()}catch{finish('offline')}w.clearTimeout(timer);timer=w.setTimeout(()=>finish('timeout'),30000)};
 const event=e=>{
  if(over)return;
  if(e.type==='run-start'){handler=e.data?.runner_data?.stt_binary_handler_id??null;if(handler===null){finish('failed');return}try{for(const x of waiting)send(x);waiting=[];if(sent)send()}catch{finish('offline')}}
  else if(e.type==='stt-vad-end'){if(!sent){sent=true;quiet();phase('working')}}
  else if(e.type==='stt-end'){const text=tidy(e.data?.stt_output?.text);finish(text?'':'empty',text)}
  else if(e.type==='error')finish(e.data?.code==='stt-no-text-recognized'?'empty':e.data?.code==='timeout'?'timeout':'failed');
  else if(e.type==='run-end')finish('empty');
 };
 (async()=>{
  // Safari starts sound only inside the tap itself, so this comes before anything that waits.
  context=new (w.AudioContext||w.webkitAudioContext)();const awake=context.resume?.();
  try{stream=await w.navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}})}catch(e){finish(e?.name==='NotAllowedError'||e?.name==='SecurityError'?'denied':'nomic');return}
  if(over){stream.getTracks().forEach(x=>x.stop());return}
  await awake;const source=context.createMediaStreamSource(stream),take=(pcm,loud)=>{if(over||sent)return;level(loud);if(handler===null){if(waiting.length<400)waiting.push(pcm)}else try{send(pcm)}catch{finish('offline')}};
  const url=w.URL.createObjectURL(new w.Blob([WORKLET],{type:'text/javascript'}));
  try{await context.audioWorklet.addModule(url)}finally{w.URL.revokeObjectURL(url)}
  if(over)return;
  node=new w.AudioWorkletNode(context,'alltagshub-ear');node.port.onmessage=e=>take(e.data.pcm,e.data.level);source.connect(node);
  if(sent)return;
  phase('listening');timer=w.setTimeout(stop,LONGEST);
  unsubscribe=connection.subscribeMessage(event,{type:'assist_pipeline/run',start_stage:'stt',end_stage:'stt',input:{sample_rate:context.sampleRate},pipeline:pipeline.id,timeout:120});
  unsubscribe.catch(()=>finish('failed'));
 })().catch(()=>finish('nomic'));
 return {result,stop,cancel:()=>finish('cancelled')};
}

const reasons=t=>({
 denied:t('Das Mikrofon ist für diese Seite gesperrt. Erlaube es in den Einstellungen deines Browsers oder der App.','The microphone is blocked for this page. Allow it in the settings of your browser or the app.'),
 nomic:t('Das Mikrofon lässt sich gerade nicht öffnen.','The microphone cannot be opened right now.'),
 empty:t('Ich habe nichts verstanden. Sprich etwas näher am Mikrofon.','Nothing was understood. Speak a little closer to the microphone.'),
 timeout:t('Die Spracherkennung hat zu lange gebraucht.','The speech recognition took too long.'),
 offline:t('Keine Verbindung zu Home Assistant.','No connection to Home Assistant.'),
 failed:t('Die Spracherkennung in Home Assistant hat nicht geantwortet. Prüfe sie dort unter Einstellungen → Sprachassistenten.','The speech recognition in Home Assistant did not answer. Check it there under Settings → Voice assistants.')
});

/** The keys of Alltagshub for the fields of a window. Loaded only here; without them the system keyboard stays. */
export function giveKeys(p,t,box){let off=null,gone=false;import('./wall-keyboard.js?v=0.93.0-beta.2').then(m=>{if(!gone&&box.isConnected)off=m.attachKeys(p,t,box)},()=>{});return ()=>{gone=true;off?.();off=null}}
/** A window to try out how typing feels on a display. What is written there goes nowhere. */
export function tryTyping(p,t,keyboard){
 if(p.activeDialog)return;const doc=p.ownerDocument,dialog=el(p,'dialog',null,'app-dialog dictate'),before=p.shadowRoot.activeElement;let off=null,done=false;
 const finish=()=>{if(done)return;done=true;off?.();p.activeDialog=null;try{dialog.close()}catch{}dialog.remove();if(p.dialogRenderPending){p.dialogRenderPending=false;if(p.isConnected)p.render()}if(before?.isConnected)before.focus({preventScroll:true})};
 p.activeDialog={element:dialog,finish};dialog.setAttribute('aria-labelledby','dictate-title');for(const type of ['click','input','change','keydown'])dialog.addEventListener(type,e=>e.stopPropagation());dialog.addEventListener('cancel',e=>{e.preventDefault();finish()});dialog.addEventListener('close',finish);
 const box=el(p,'div',null,'dictate-body is-result'),title=el(p,'h2',t('Eingabe testen','Try Typing')),say=el(p,'textarea'),row=el(p,'div',null,'dialog-actions');title.id='dictate-title';say.rows=2;say.maxLength=1000;say.setAttribute('aria-label',t('Probetext','Trial text'));say.dataset.wallTrial='';
 row.append(button(p,t('Schließen','Close'),finish));box.append(title,el(p,'p',keyboard==='own'?t('Schreib etwas mit den Tasten unten. Nichts davon wird gespeichert.','Write something with the keys below. None of it is saved.'):t('Tippe in das Feld. Erscheint keine Tastatur, nimm die Alltagshub-Tastatur.','Tap the field. If no keyboard appears, choose the Alltagshub keyboard.')),say,row);
 dialog.append(box);p.shadowRoot.append(dialog);try{dialog.showModal()}catch{finish();return}if(keyboard==='own')off=giveKeys(p,t,dialog);say.focus({preventScroll:true});
}

/** The small window. onText(text,window) may keep it open and show what to do with the text. Resolves with the text or null. */
export function dictate(p,t,{hint='',after,over=false,typed=false,typing=false,keyboard='system',touched=()=>{}}={}){
 const pipeline=dictation(p),below=over?p.activeDialog:null;if(!pipeline&&!typed||p.activeDialog&&!over||p.busy)return Promise.resolve(null);
 return new Promise(resolve=>{
  const doc=p.ownerDocument,dialog=el(p,'dialog',null,'app-dialog dictate'),before=p.shadowRoot.activeElement,user=p.hass.user.id;let ear=null,done=false,off=null;
  const finish=value=>{if(done)return;done=true;ear?.cancel();off?.();p.activeDialog=below;try{dialog.close()}catch{}dialog.remove();if(!below&&p.dialogRenderPending){p.dialogRenderPending=false;if(p.isConnected)p.render()}if(before?.isConnected)before.focus({preventScroll:true});resolve(p.hass?.user?.id===user?value:null)};
  p.activeDialog={element:dialog,finish};dialog.setAttribute('aria-labelledby','dictate-title');
  for(const type of ['click','input','change','keydown'])dialog.addEventListener(type,e=>{touched();e.stopPropagation()});
  dialog.addEventListener('pointerdown',()=>touched());dialog.addEventListener('cancel',e=>{e.preventDefault();finish(null)});dialog.addEventListener('close',()=>finish(null));
  // Writing instead of speaking: the same window, only without the microphone.
  const write=()=>{ear?.cancel();ear=null;delete dialog.dataset.phase;after('',{dialog,finish,again:pipeline?start:null})},pen=()=>{if(!typing||!after)return null;const b=button(p,t('Tippen','Use Keyboard'),write);b.dataset.dictateType='';return b};
  function start(){
   const box=el(p,'div',null,'dictate-body'),title=el(p,'h2',t('Einen Moment …','One moment …')),orb=el(p,'div',null,'dictate-orb'),text=el(p,'p',hint),row=el(p,'div',null,'dialog-actions'),ok=button(p,t('Fertig','Done'),()=>ear?.stop(),'active'),stop=button(p,t('Abbrechen','Cancel'),()=>finish(null));
   title.id='dictate-title';title.setAttribute('role','status');orb.innerHTML=MIC;ok.disabled=true;ok.dataset.dictateDone='';row.append(...[stop,pen(),ok].filter(Boolean));box.append(orb,title);if(hint)box.append(text);box.append(row);dialog.replaceChildren(box);
   ear=listen(p,pipeline,{level:n=>orb.style.setProperty('--loud',Math.min(1,n*2.500).toFixed(2)),phase:x=>{const on=x==='listening';title.textContent=on?t('Sprich jetzt','Speak now'):t('Wird geschrieben …','Writing it down …');dialog.dataset.phase=x;ok.disabled=!on;if(!on)orb.style.removeProperty('--loud')}});
   ear.result.then(value=>{if(done)return;delete dialog.dataset.phase;if(!after){finish(value);return}after(value,{dialog,finish,again:start})},e=>{
    if(done||e.code==='cancelled')return;delete dialog.dataset.phase;title.textContent=t('Das hat nicht geklappt','That did not work');text.textContent=reasons(t)[e.code]||reasons(t).failed;if(!text.isConnected)row.before(text);const again=button(p,t('Noch einmal','Once More'),start,'active');ok.replaceWith(again);again.focus({preventScroll:true})});
  }
  p.shadowRoot.append(dialog);try{dialog.showModal()}catch{finish(null);return}if(keyboard==='own')off=giveKeys(p,t,dialog);if(typed)write();else{start();dialog.querySelector('button')?.focus({preventScroll:true})}
 });
}

const fire=(p,n)=>{const w=p.ownerDocument.defaultView;for(const type of ['input','change'])n.dispatchEvent(new w.Event(type,{bubbles:true,composed:true}))};
function micButton(p,t,name,run){const b=button(p,'',run,'dictate-mic');b.innerHTML=MIC;b.dataset.dictate='';b.setAttribute('aria-label',t('Diktieren','Dictate')+(name?': '+name:''));b.title=t('Diktieren','Dictate');return b}
/** Puts the button into the field. The field keeps its value, its listeners and the focus. */
/** over: the field is in a window that stays open below. */
export function micInField(p,t,input,{hint,use,over=false}={}){
 if(!input||input.closest('.dictate-field')||input.disabled||input.readOnly||!dictation(p))return;
 const root=p.shadowRoot,focused=root.activeElement===input,name=(input.getAttribute('aria-label')||[...(input.closest('label')?.childNodes||[])].filter(x=>x.nodeType===3).map(x=>x.textContent).join('')).trim(),wrap=el(p,'span',null,'dictate-field');
 if(!input.hasAttribute('aria-label')&&name)input.setAttribute('aria-label',name);
 input.before(wrap);wrap.append(input,micButton(p,t,name,async()=>{const text=await dictate(p,t,{hint,over});if(!text||!input.isConnected)return;if(use)use(text);else{input.value=(input.value.trim()?input.value.trim()+' ':'')+text;if(input.maxLength>0)input.value=input.value.slice(0,input.maxLength);fire(p,input)}if(input.isConnected)input.focus({preventScroll:true})}));
 if(focused)input.focus({preventScroll:true});
}

const FIELDS=['[data-shopping-field="name"]','[data-todo-quick]','.single-task-editor [data-field="name"]','.quick-task-editor [data-field="name"]','[data-meal-field="title"]','[data-private-field="title"]'];
export function mountDictation(p,t){
 const root=p.shadowRoot;if(!root||p.wallMode||p.demoActive||p.accessGate||p.tab==='locked')return;
 const fields=FIELDS.flatMap(x=>[...root.querySelectorAll(x)]);if(!fields.length||!dictation(p,()=>mountDictation(p,t)))return;
 for(const n of new Set(fields))micInField(p,t,n);
}
const hourLater=at=>{const h=Number(at.slice(0,2));return h>=23?'23:59':String(h+1).padStart(2,'0')+at.slice(2)};
/** What was said about an appointment goes into the open form: title, day and time. */
export function fillAppointment(text,today,lang,draft,allDayEnd){
 const x=spokenAppointment(text,today,lang),next={summary:x.title||tidy(text)};if(!x.date&&!x.start)return next;
 const day=x.date||String(draft.start||today).slice(0,10);
 if(!x.start)return {...next,allDay:true,start:day,end:allDayEnd(day)};
 return {...next,allDay:false,start:day+'T'+x.start,end:x.end&&x.end>x.start?day+'T'+x.end:day+'T'+hourLater(x.start)};
}

/** Wall display: say it, read it, choose where it goes. Nothing is saved by the voice alone. */
export function wallDictation(p,t,{calendars,calendarName,request,today,touched,keyboard='system'}){
 const allowed=a=>typeof p.accessAllowed==='function'?p.accessAllowed(a)!==false:true,prefs=p.data?.preferences||{},lang=uiLanguage(p.hass);
 const shop=prefs.shopping_enabled!==false&&allowed('shopping_add'),task=!!(p.hass?.user?.is_admin||p.canAddTask?.());
 if(!shop&&!task&&!calendars.length||p.demoActive)return null;const hears=!!dictation(p,()=>p.render());
 const plus=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
 const open=()=>dictate(p,t,{hint:t('Zum Beispiel: Milch und Brot. Oder: Zahnarzt morgen um 15 Uhr.','For example: milk and bread. Or: dentist tomorrow at 3 pm.'),typed:!hears,typing:true,keyboard,touched,after:(first,{dialog,finish,again})=>{
  const written=!first;let text=first,where='',error='',busy=false,writable=null,form=null;
  const draw=()=>{
   touched?.();const box=el(p,'div',null,'dictate-body is-result'),title=el(p,'h2',where?t('Passt das so?','Is this right?'):written?t('Was möchtest du eintragen?','What would you like to add?'):t('Wohin damit?','Where should it go?')),row=el(p,'div',null,'dialog-actions');title.id='dictate-title';box.append(title);
   const say=el(p,'textarea');say.rows=2;say.maxLength=1000;say.value=text;say.setAttribute('aria-label',written?t('Text','Text'):t('Verstandener Text','Recognised text'));if(written)say.placeholder=t('Milch und Brot, oder: Zahnarzt morgen um 15 Uhr','Milk and bread, or: dentist tomorrow at 3 pm');say.addEventListener('input',()=>{text=say.value});
   const run=async(change,done)=>{if(busy)return;busy=true;error='';draw();try{const data=await change();if(data?.people)p.data=data;p.dialogRenderPending=true;const over=el(p,'div',null,'dictate-body'),orb=el(p,'div',null,'dictate-orb is-done'),title=el(p,'h2',done);orb.innerHTML=DONE;title.id='dictate-title';title.setAttribute('role','status');over.append(orb,title);dialog.replaceChildren(over);p.ownerDocument.defaultView.setTimeout(()=>finish(text),1600)}catch(e){busy=false;error=e?.message||t('Das hat nicht geklappt','That did not work');draw()}};
   if(!where){
    box.append(say);const list=el(p,'div',null,'dictate-choices'),pick=(name,key)=>{const b=button(p,name,()=>{if(!tidy(text)){error=t('Schreib zuerst etwas hinein.','Write something first.');draw();return}error='';where=key;draw()});b.dataset.dictateTo=key;list.append(b)};
    if(shop)pick(t('Einkaufsliste','Shopping List'),'shopping');if(calendars.length)pick(t('Termin','Appointment'),'event');if(task)pick(t('Aufgabe','Task'),'task');box.append(list);row.append(button(p,t('Abbrechen','Cancel'),()=>finish(null)));if(again)row.append(button(p,written?t('Lieber sprechen','Speak Instead'):t('Noch einmal','Once More'),again));
   }else{
    let save=null;const back=button(p,t('Zurück','Back'),()=>{where='';error='';form=null;draw()});
    if(where==='shopping'){const items=spokenItems(text,lang),list=el(p,'ul',null,'dictate-items');list.dataset.noI18n='';for(const x of items)list.append(el(p,'li',x));box.append(list);save=button(p,t('Auf die Einkaufsliste','Add to Shopping List'),()=>run(()=>request('change',{action:'shopping_add_many',items:items.map(name=>({name}))}),t('Steht auf der Einkaufsliste.','It is on the shopping list.')),'active')}
    if(where==='task'){const x=spokenAppointment(text,today,lang),name=(x.title||tidy(text)).slice(0,100),due=x.date||today;const what=el(p,'p',name,'dictate-what');what.dataset.noI18n='';box.append(what,el(p,'p',p.dayText?.(due)||new Intl.DateTimeFormat(lang,{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(due+'T12:00:00Z'))));save=button(p,t('Aufgabe anlegen','Create Task'),()=>run(()=>request('change',{action:'task_add',task:{name,description:'',planned:true,mode:'once',due_date:due,minutes:15,days:[],count:1,fixed:''}}),t('Aufgabe angelegt.','Task created.')),'active')}
    if(where==='event'){
     if(!form){const d=fillAppointment(text,today,lang,{start:today},day=>plus(day,1)),timed=d.allDay===false,start=d.start||today;form={summary:d.summary,day:start.slice(0,10),from:timed?d.start.slice(11):'',to:timed?d.end.slice(11):'',calendar:''}}
     const grid=el(p,'div',null,'dictate-fields'),field=(label,key,type)=>{const l=el(p,'label',label),n=el(p,'input');if(type)n.type=type;else n.maxLength=250;n.value=form[key];n.addEventListener('input',()=>{form[key]=n.value});l.append(n);grid.append(l)};
     field(t('Titel','Title'),'summary');field(t('Tag','Day'),'day','date');field(t('Von','From'),'from','time');field(t('Bis','To'),'to','time');
     if(!writable)request('calendar_plan',{action:'read',calendars,start:today,end:plus(today,1)}).then(r=>calendars.filter(id=>r?.capabilities?.[id]?.create),()=>[]).then(ids=>{writable=ids;if(dialog.isConnected&&where==='event')draw()});
     else if(writable.length){if(!writable.includes(form.calendar))form.calendar=writable[0];const l=el(p,'label',t('Kalender','Calendar')),pick=el(p,'select');for(const id of writable){const o=el(p,'option',calendarName(id));o.value=id;pick.append(o)}pick.value=form.calendar;pick.addEventListener('change',()=>{form.calendar=pick.value});l.append(pick);grid.append(l)}
     box.append(grid,el(p,'small',writable&&!writable.length?t('Kein Kalender lässt sich von hier aus beschreiben.','No calendar can be written to from here.'):t('Ohne Uhrzeit wird es ein ganzer Tag.','Without a time it becomes an all-day event.')));
     save=button(p,t('Termin speichern','Save Appointment'),()=>{
      const x=form,summary=x.summary.trim();if(!summary||!x.day||x.from&&x.to&&x.to<=x.from){error=t('Prüfe Titel, Tag und Uhrzeit.','Check title, day and time.');draw();return}
      const event={summary,start:x.from?x.day+'T'+x.from:x.day,end:x.from?x.day+'T'+(x.to||hourLater(x.from)):plus(x.day,1),description:'',location:'',rrule:''};
      run(async()=>{const r=await request('calendar_plan',{action:'create',calendar:x.calendar,event});if(r?.saved!==true)throw Error(t('Der Termin wurde nicht gespeichert.','The appointment was not saved.'))},t('Termin gespeichert.','Event saved.'))},'active');save.disabled=!writable?.length;
    }
    if(busy){save.disabled=true;back.disabled=true}row.append(back,save);
   }
   const note=el(p,'p',error,'dictate-error');note.setAttribute('role','alert');box.append(note,row);dialog.replaceChildren(box);const next=dialog.querySelector(where?'.dialog-actions .active':written?'textarea':'[data-dictate-to]');next?.focus({preventScroll:true});if(next===say&&written)say.setSelectionRange(text.length,text.length);
  };draw();
 }});
 const b=hears?micButton(p,t,'',open):button(p,'',open);if(!hears){b.innerHTML=PEN;b.dataset.wallWrite='';b.setAttribute('aria-label',t('Etwas eintragen','Add Something'));b.title=t('Etwas eintragen','Add Something')}b.className='wall-exit wall-dictate';b.dataset.wallFocus='dictate';return b;
}

export function installDictation(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,render=Panel.prototype.render;
 Panel.prototype.render=function(...args){const result=render.apply(this,args);if(!this.activeDialog)mountDictation(this,t);return result};
}

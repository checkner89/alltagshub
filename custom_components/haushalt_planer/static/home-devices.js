// Home Assistant devices in everyday words: a finished washing machine creates a task, lights and a
// spoken line celebrate what was achieved, and rewards may be announced to own automations.
// Everything writes into the settings draft, so the usual save bar and rights apply.
const el=(p,tag,text,cls)=>{const n=p.ownerDocument.createElement(tag);if(text!==undefined&&text!==null)n.textContent=String(text);if(cls)n.className=cls;return n};
const button=(p,text,fn,cls='')=>{const b=el(p,'button',text,cls);b.type='button';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();fn(e)});return b};
const DEVICE=/^(sensor|binary_sensor|input_boolean|switch|vacuum|input_select|select|event|button)\./;
export const CELEBRATION_DEFAULTS=Object.freeze({enabled:false,lights:[],color:'gold',tts:'',speakers:[],names:false,occasions:['day','reward'],start:'08:00',end:'20:00'});
// Template: icon, German and English name, task, minutes, may happen several times a day, words to find the device.
const KINDS=[
 ['washer','🧺',['Waschmaschine','Washing machine'],['Wäsche aufhängen','Hang up the laundry'],15,true,/wasch|wash|laundry|lave.?linge|wasmachine|pralka|vaskemaskin|lavadora|lavatrice|tv[äa]tt/i],
 ['dryer','🌀',['Trockner','Dryer'],['Wäsche zusammenlegen','Fold the laundry'],15,true,/trockner|dryer|tumble|s[èe]che|droger|suszark|t[øo]rretumbler|secadora|asciugatrice|torktumlare/i],
 ['dishwasher','🍽',['Spülmaschine','Dishwasher'],['Spülmaschine ausräumen','Empty the dishwasher'],10,true,/sp[üu]l|geschirr|dish|vaisselle|vaatwas|zmywark|opvask|lavavajillas|lavastoviglie|diskmaskin/i],
 ['other','🔌',['Anderes Gerät','Another device'],['',''],10,false,null]
];
const nameOf=(p,id)=>String(p.hass?.states?.[id]?.attributes?.friendly_name||id);
const deviceTasks=draft=>(draft?.tasks||[]).filter(x=>x.event_only&&x.create_trigger?.entity);
export function deviceChoices(states,words,query=''){
 const q=query.trim().toLowerCase(),rows=Object.entries(states||{}).filter(([id])=>DEVICE.test(id)).map(([id,s])=>{const name=String(s?.attributes?.friendly_name||id),text=id+' '+name;return {id,name,hit:words?words.test(text):false,power:['W','kW'].includes(s?.attributes?.unit_of_measurement)||s?.attributes?.device_class==='power',status:/status|state|zustand|programm|job|operation|run|l[äa]uft/i.test(text),gone:['unavailable','unknown'].includes(s?.state)}});
 // The likeliest first: matching name, then something that reports a status or power, unavailable ones last.
 return rows.filter(x=>!q||(x.id+' '+x.name).toLowerCase().includes(q)).sort((a,b)=>Number(b.hit)-Number(a.hit)||Number(a.gone)-Number(b.gone)||Number(b.status||b.power)-Number(a.status||a.power)||a.name.localeCompare(b.name)).slice(0,200);
}
export function numericDevice(state){return !!state&&(state.attributes?.unit_of_measurement!==undefined||Number.isFinite(Number.parseFloat(state.state))&&/^-?[\d.]+$/.test(state.state))}
function whenText(p,t,rule){
 if(rule.kind==='below')return t('fertig unter','done below')+' '+rule.below+' '+String(p.hass?.states?.[rule.entity]?.attributes?.unit_of_measurement||'')+' · '+rule.hold+' '+t('Min.','min');
 return t('Zustand','State')+': '+(rule.to||'?');
}
const whoText=(t,task,people)=>task.fixed?people.find(x=>x.id===task.fixed)?.name||'':task.allocation==='home'?t('Wer zu Hause ist','Whoever is home'):task.allocation==='pool'?t('Wer mag','Anyone who likes'):t('Fair verteilt','Shared fairly');

// The guided form. Resolves with the finished task or null.
function askDevice(p,t,task=null){
 if(p.activeDialog||!p.isConnected)return Promise.resolve(null);
 return new Promise(resolve=>{
  const user=p.hass?.user?.id,previous=p.shadowRoot.activeElement,dialog=el(p,'dialog',null,'app-dialog device-task-dialog'),form=el(p,'form');form.noValidate=true;dialog.setAttribute('aria-labelledby','device-task-title');
  const rule=task?.create_trigger||{},value={kind:task?'':'washer',name:task?.name||t(...KINDS[0][3]),minutes:task?.minutes||15,entity:rule.entity||'',to:rule.to||'',from:rule.from||'',below:rule.below??5,hold:rule.hold??3,who:task?task.fixed||(task.allocation==='home'?'@home':'@fair'):'@home',notify:task?task.event_notify===true:true,repeat:task?task.event_repeat===true:true,query:''};
  const title=el(p,'h2',task?t('Verbindung bearbeiten','Edit connection'):t('Gerät legt Aufgabe an','Device creates a task'));title.id='device-task-title';form.append(title);
  let edited=!!task;
  const words=()=>KINDS.find(k=>k[0]===value.kind)?.[6]||null;
  const labelled=(text,input,note='')=>{const l=el(p,'label',text,'settings-field');l.append(input);if(note)l.append(el(p,'small',note));return l};
  const input=(type,key,attrs={})=>{const i=el(p,'input');i.type=type;Object.assign(i,attrs);i.value=String(value[key]);i.dataset.deviceTask=key;i.addEventListener('input',()=>{value[key]=type==='number'?i.valueAsNumber:i.value;if(key==='name')edited=true});return i};
  const select=(key,rows,change)=>{const s=el(p,'select');s.dataset.deviceTask=key;for(const [v,n] of rows){const o=el(p,'option',n);o.value=v;s.append(o)}s.value=value[key];s.addEventListener('change',()=>{value[key]=s.value;change?.()});return s};
  const check=(key,text)=>{const l=el(p,'label',null,'checkline'),i=el(p,'input');i.type='checkbox';i.checked=value[key];i.dataset.deviceTask=key;i.addEventListener('change',()=>{value[key]=i.checked});l.append(i,el(p,'span',text));return l};
  const nameInput=input('text','name',{maxLength:100,required:true}),minutesInput=input('number','minutes',{min:'1',max:'480',step:'1'});
  const kinds=el(p,'div',null,'device-task-kinds');kinds.setAttribute('role','group');kinds.setAttribute('aria-label',t('Welches Gerät?','Which device?'));
  if(!task){
   for(const [id,icon,name,job,minutes,repeat] of KINDS){
    const b=button(p,'',()=>{value.kind=id;if(!edited||!nameInput.value.trim()){value.name=t(...job);nameInput.value=value.name;edited=false}value.minutes=minutes;minutesInput.value=String(minutes);value.repeat=repeat;repeatRow.querySelector('input').checked=repeat;value.entity='';for(const x of kinds.children)x.setAttribute('aria-pressed',String(x===b));devices();when()});
    const mark=el(p,'span',icon);mark.setAttribute('aria-hidden','true');b.append(mark,el(p,'span',t(...name)));b.setAttribute('aria-pressed',String(id===value.kind));b.dataset.deviceKind=id;kinds.append(b);
   }form.append(kinds);
  }
  const deviceBox=el(p,'div',null,'device-task-part'),whenBox=el(p,'div',null,'device-task-part'),repeatRow=check('repeat',t('Auch mehrmals am Tag','Several times a day as well'));
  const devices=()=>{
   const rows=deviceChoices(p.hass?.states,words(),value.query);if(value.entity&&!rows.some(x=>x.id===value.entity))rows.unshift({id:value.entity,name:nameOf(p,value.entity)});
   if(!value.entity&&rows[0]?.hit)value.entity=rows[0].id;
   const s=select('entity',[['',t('Gerät auswählen','Choose device')],...rows.map(x=>[x.id,x.name===x.id?x.id:x.name+' ('+x.id+')'])],()=>{value.to='';when()});s.required=true;
   const old=deviceBox.querySelector('select');if(old)old.replaceWith(s);
   else{const search=el(p,'input');search.type='search';search.placeholder=t('Nach Namen suchen','Search by name');search.setAttribute('aria-label',search.placeholder);search.dataset.deviceTask='query';search.addEventListener('input',()=>{value.query=search.value;devices();when()});
    deviceBox.append(labelled(t('Gerät oder Sensor in Home Assistant','Device or sensor in Home Assistant'),s),search)}
  };
  const when=()=>{
   whenBox.replaceChildren();const state=p.hass?.states?.[value.entity];if(!value.entity)return;
   const now=el(p,'small',t('Gerade','Right now')+': '+(state?state.state+(state.attributes?.unit_of_measurement?' '+state.attributes.unit_of_measurement:''):t('Nicht verfügbar','Unavailable')));
   if(value.entity.startsWith('sensor.')&&(rule.kind==='below'&&rule.entity===value.entity||numericDevice(state))){
    value.mode='below';const unit=String(state?.attributes?.unit_of_measurement||''),row=el(p,'div',null,'device-task-pair');
    row.append(labelled(t('Fertig, wenn der Wert unter','Done when the value is below')+(unit?' ('+unit+')':''),input('number','below',{step:'any',min:'0'})),labelled(t('so viele Minuten bleibt','for this many minutes'),input('number','hold',{min:'1',max:'120',step:'1'})));
    whenBox.append(row,now,el(p,'small',t('Vorher muss der Wert darüber gelegen haben. So zählt nur ein echter Durchlauf.','The value has to be above it first. So only a real run counts.')));
   }else{
    value.mode='state';const options=value.entity.startsWith('binary_sensor.')||/^(switch|input_boolean)\./.test(value.entity)?[['off',t('Aus','Off')+' (off)'],['on',t('Ein','On')+' (on)']]:Array.isArray(state?.attributes?.options)?state.attributes.options.map(x=>[String(x),String(x)]):null;
    if(options){if(!options.some(([v])=>v===value.to))value.to=(options.find(([v])=>/^(off|end|ended|finish|finished|done|fertig|complete|completed|run_completed)$/i.test(v))||options[0])[0];whenBox.append(labelled(t('Fertig, wenn der Zustand wechselt zu','Done when the state changes to'),select('to',options)))}
    else whenBox.append(labelled(t('Fertig, wenn der Zustand wechselt zu','Done when the state changes to'),input('text','to',{maxLength:100,required:true}),t('Genau so geschrieben, wie Home Assistant den Zustand anzeigt.','Exactly as Home Assistant shows the state.')));
    whenBox.append(now);
   }
  };
  const people=p.draft?.people||p.data?.people||[],linked=people.some(x=>x.entity);
  const who=labelled(t('Wer macht es?','Who does it?'),select('who',[['@home',t('Wer gerade zu Hause ist','Whoever is home')],['@fair',t('Fair verteilen','Share fairly')],...people.map(x=>[x.id,x.name])]),linked?t('Ist niemand da, bekommt sie, wer zuerst nach Hause kommt.','If nobody is there, the first person to come home gets it.'):t('Verknüpfe unter Mitglieder eure Personen aus Home Assistant, sonst wird fair verteilt.','Link your people from Home Assistant under Members, otherwise it is shared fairly.'));
  const pair=el(p,'div',null,'device-task-pair');pair.append(labelled(t('Was ist dann zu tun?','What is to do then?'),nameInput),labelled(t('Dauer in Minuten','Duration in minutes'),minutesInput));
  const error=el(p,'p');error.setAttribute('role','alert');error.className='dialog-error';
  const actions=el(p,'div',null,'dialog-actions'),cancel=button(p,t('Abbrechen','Cancel'),()=>finish(null)),ok=el(p,'button',task?t('Übernehmen','Apply'):t('Verbinden','Connect'),'active');ok.type='submit';actions.append(cancel,ok);
  form.append(deviceBox,whenBox,pair,who,check('notify',t('Nachricht aufs Handy, wenn Push für die Person an ist','Message on the phone if push is on for that person')),repeatRow,error,actions);dialog.append(form);
  let settled=false;const finish=result=>{if(settled)return;settled=true;p.activeDialog=null;try{dialog.close()}catch{}dialog.remove();if(p.dialogRenderPending){p.dialogRenderPending=false;if(p.isConnected)p.render()}if(previous?.isConnected)previous.focus({preventScroll:true});resolve(p.hass?.user?.id===user?result:null)};
  p.activeDialog={element:dialog,finish};for(const event of ['click','input','change','keydown'])dialog.addEventListener(event,e=>e.stopPropagation());
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish(null)});dialog.addEventListener('close',()=>finish(null));
  form.addEventListener('submit',e=>{
   e.preventDefault();const minutes=Number(value.minutes),below=Number(value.below),hold=Number(value.hold);
   const fail=(text,key)=>{error.textContent=text;form.querySelector('[data-device-task="'+key+'"]')?.focus()};
   if(!value.entity)return fail(t('Bitte ein Gerät auswählen.','Please choose a device.'),'entity');
   if(value.mode==='below'&&!(below>0))return fail(t('Bitte einen Wert über 0 eingeben.','Please enter a value above 0.'),'below');
   if(value.mode==='below'&&!(Number.isInteger(hold)&&hold>=1&&hold<=120))return fail(t('Bitte 1 bis 120 Minuten eingeben.','Please enter 1 to 120 minutes.'),'hold');
   if(value.mode==='state'&&!String(value.to).trim())return fail(t('Bitte den Zustand eingeben, bei dem das Gerät fertig ist.','Please enter the state in which the device is done.'),'to');
   if(!String(value.name).trim())return fail(t('Bitte eine Aufgabe eingeben.','Please enter a task.'),'name');
   if(!(Number.isInteger(minutes)&&minutes>=1&&minutes<=480))return fail(t('Bitte 1 bis 480 Minuten eingeben.','Please enter 1 to 480 minutes.'),'minutes');
   finish(buildDeviceTask(task,value));
  });
  devices();when();p.shadowRoot.append(dialog);try{dialog.showModal();(kinds.firstElementChild||nameInput).focus()}catch{finish(null)}
 });
}
export function buildDeviceTask(task,value){
 const trigger=value.mode==='below'?{kind:'below',entity:value.entity,below:Number(value.below),hold:Number(value.hold)}:{entity:value.entity,from:task&&task.create_trigger?.entity===value.entity?value.from||'':'',to:String(value.to).trim()};
 const out={...(task||{description:'',priority:'normal',checklist:[],days:[0,1,2,3,4,5,6],count:1}),name:String(value.name).trim(),minutes:Number(value.minutes),planned:true,event_only:true,create_trigger:trigger,event_notify:value.notify===true,event_repeat:value.repeat===true};
 out.fixed=value.who.startsWith('@')?'':value.who;out.allocation=value.who==='@home'?'home':'fair';if(!out.fixed)out.substitutes=[];
 for(const key of ['event_notify','event_repeat'])if(!out[key])delete out[key];
 return out;
}
function uid(p){return Array.from(p.ownerDocument.defaultView.crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
// Without other open changes the connection is saved right away, otherwise it joins them.
async function commit(p,change){const clean=!p.settingsDirty();change();p.settingOpen=[...new Set([...(p.settingOpen||[]),'home'])];if(clean&&!p.conflict)await p.mutate({action:'configure',...p.draft});else p.render()}

function devicesPart(p,t){
 const box=el(p,'div',null,'home-devices-part');box.dataset.homeDevices='tasks';
 box.append(el(p,'h3',t('Geräte legen Aufgaben an','Devices create tasks')),el(p,'p',t('Ist die Waschmaschine fertig, steht „Wäsche aufhängen“ auf der Liste, und zwar bei jemandem, der zu Hause ist.','When the washing machine is done, “Hang up the laundry” is on the list, for someone who is at home.')));
 const rows=deviceTasks(p.draft);
 if(rows.length){
  const list=el(p,'ul',null,'home-devices-list');
  for(const task of rows){
   const li=el(p,'li'),copy=el(p,'div');li.dataset.deviceTaskRow=task.id;
   copy.append(el(p,'strong',task.name),el(p,'small',nameOf(p,task.create_trigger.entity)),el(p,'small',whenText(p,t,task.create_trigger)+' · '+whoText(t,task,p.draft.people)));
   const edit=button(p,t('Bearbeiten','Edit'),async()=>{const next=await askDevice(p,t,task);if(next&&p.draft)await commit(p,()=>{p.draft.tasks=p.draft.tasks.map(x=>x.id===task.id?next:x)})}),remove=button(p,t('Entfernen','Remove'),async()=>{if(await p.confirmDialog(t('Diese Verbindung und ihre Aufgabe entfernen? Schon Erledigtes bleibt im Verlauf.','Remove this connection and its task? What is done stays in the history.'))&&p.draft)await commit(p,()=>{p.draft.tasks=p.draft.tasks.filter(x=>x.id!==task.id)})});
   edit.setAttribute('aria-label',t('Bearbeiten','Edit')+': '+task.name);remove.setAttribute('aria-label',t('Entfernen','Remove')+': '+task.name);const act=el(p,'div',null,'home-devices-actions');act.append(edit,remove);li.append(copy,act);list.append(li);
  }box.append(list);
 }
 const add=button(p,t('Gerät verbinden','Connect a device'),async()=>{const next=await askDevice(p,t);if(next&&p.draft)await commit(p,()=>{p.draft.tasks.push({id:uid(p),...next})})},rows.length?'secondary':'active');add.dataset.deviceTaskAdd='';box.append(add);return box;
}
function celebrationsPart(p,t){
 const prefs=p.draft.preferences,cfg=()=>({...CELEBRATION_DEFAULTS,...(prefs.celebrations||{})}),box=el(p,'div',null,'home-devices-part');box.dataset.homeDevices='celebrations';
 const set=(change,redraw=false)=>{prefs.celebrations={...cfg(),...change};p.updateSettingsSavebar?.();if(redraw){const next=celebrationsPart(p,t),key=p.shadowRoot.activeElement?.dataset?.celebration;box.replaceWith(next);if(key)next.querySelector('[data-celebration="'+key+'"]')?.focus({preventScroll:true})}};
 const stop=(n,event,fn)=>{for(const x of ['input','change'])n.addEventListener(x,e=>{e.stopPropagation();if(x===event)fn(e)})};
 const toggle=(key,text,checked,fn,role=false)=>{const l=el(p,'label',null,'checkline'+(role?' setting-switch':'')),i=el(p,'input');i.type='checkbox';if(role)i.setAttribute('role','switch');i.checked=checked;i.dataset.celebration=key;stop(i,'change',()=>fn(i.checked));l.append(i,el(p,'span',text));return l};
 const field=(text,node,note='')=>{const l=el(p,'label',text,'settings-field');l.append(node);if(note)l.append(el(p,'small',note));return l};
 const v=cfg(),states=p.hass?.states||{},ids=domain=>Object.keys(states).filter(x=>x.startsWith(domain+'.')).sort((a,b)=>nameOf(p,a).localeCompare(nameOf(p,b)));
 const many=(key,domain,title)=>{
  const d=el(p,'details',null,'settings-part');d.dataset.part='celebration-'+key;const chosen=v[key];d.append(el(p,'summary',title+' · '+(chosen.length?chosen.length+' '+t('ausgewählt','selected'):t('Keine','None'))));
  const rows=[...new Set([...chosen,...ids(domain)])];if(!rows.length)d.append(el(p,'small',t('Nichts in Home Assistant gefunden.','Nothing found in Home Assistant.')));
  for(const id of rows)d.append(toggle(key+':'+id,nameOf(p,id),chosen.includes(id),on=>{const next=on?[...cfg()[key],id].slice(0,10):cfg()[key].filter(x=>x!==id);set({[key]:next});d.firstElementChild.textContent=title+' · '+(next.length?next.length+' '+t('ausgewählt','selected'):t('Keine','None'))}));
  return d;
 };
 box.append(el(p,'h3',t('Feiern mit Licht und Ansage','Celebrate with lights and a voice')),el(p,'p',t('Ist alles geschafft, leuchten eure Lampen kurz auf und ein Lautsprecher sagt es an. Danach ist das Licht wieder genau wie vorher.','When everything is done, your lamps light up for a moment and a speaker announces it. Afterwards the lights are exactly as before.')),toggle('enabled',t('Erfolge feiern','Celebrate achievements'),v.enabled,on=>set({enabled:on},true),true));
 if(!v.enabled)return box;
 const names={day:t('Alle Aufgaben des Tages sind erledigt','All tasks of the day are done'),person:t('Jemand ist mit allem fertig','Someone has finished everything'),reward:t('Eine Belohnung wird eingelöst','A reward is redeemed'),progress:t('Neue Stufe oder neuer Erfolg','New level or achievement')};
 const when=el(p,'fieldset',null,'home-devices-set');when.append(el(p,'legend',t('Wann?','When?')));for(const [id,text] of Object.entries(names)){if(id==='reward'&&prefs.rewards_enabled!==true||id==='progress'&&(prefs.challenges_enabled!==true||prefs.progress_ha!==true))continue;when.append(toggle('occasion:'+id,text,v.occasions.includes(id),on=>set({occasions:Object.keys(names).filter(x=>x===id?on:cfg().occasions.includes(x))})))}
 box.append(when,many('lights','light',t('Lampen','Lamps')));
 const pick=(key,rows)=>{const s=el(p,'select');s.dataset.celebration=key;for(const [id,n] of rows){const o=el(p,'option',n);o.value=id;s.append(o)}s.value=v[key];stop(s,'change',()=>set({[key]:s.value}));return s};
 box.append(field(t('Farbe','Colour'),pick('color',[['gold',t('Gold','Gold')],['green',t('Grün','Green')],['blue',t('Blau','Blue')],['pink',t('Rosa','Pink')]]),t('Lampen ohne Farbe werden kurz hell.','Lamps without colour turn bright for a moment.')),
  field(t('Stimme (Text zu Sprache)','Voice (text to speech)'),pick('tts',[['',t('Keine Ansage','No announcement')],...[...new Set([...(v.tts?[v.tts]:[]),...ids('tts')])].map(id=>[id,nameOf(p,id)])]),t('Manche Stimmen laufen über einen Dienst im Internet. Der Satz geht dann dorthin.','Some voices use a service on the internet. The sentence is sent there.')),
  many('speakers','media_player',t('Lautsprecher','Speakers')),toggle('names',t('Namen nennen, zum Beispiel „Mia hat alles geschafft“','Say names, for example “Mia has finished everything”'),v.names,on=>set({names:on})));
 const time=key=>{const i=el(p,'input');i.type='time';i.required=true;i.value=v[key];i.dataset.celebration=key;stop(i,'input',()=>{if(i.value)set({[key]:i.value})});return i},pair=el(p,'div',null,'device-task-pair');
 pair.append(field(t('Frühestens','Not before'),time('start')),field(t('Spätestens','Not after'),time('end')));box.append(pair);
 const status=el(p,'small');status.setAttribute('role','status');
 const test=button(p,t('Jetzt ausprobieren','Try it now'),async()=>{
  if(p.settingsDirty()){status.textContent=t('Bitte zuerst speichern.','Please save first.');return}
  test.disabled=true;try{const r=await p.request('home',{action:'celebrate_test',token:p.token});status.textContent=r?.started?t('Läuft. Schau auf deine Lampen.','Running. Look at your lamps.'):t('Wähle zuerst eine Lampe oder Stimme und Lautsprecher.','Choose a lamp or a voice and a speaker first.')}catch{status.textContent=t('Das hat nicht geklappt. Prüfe die Geräte in Home Assistant.','That did not work. Check the devices in Home Assistant.')}finally{test.disabled=false}
 },'secondary');test.dataset.celebrationTest='';box.append(test,status);return box;
}
function eventsPart(p,t){
 const prefs=p.draft.preferences,box=el(p,'div',null,'home-devices-part');box.dataset.homeDevices='events';
 if(prefs.rewards_enabled!==true)return null;
 const l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input');i.type='checkbox';i.setAttribute('role','switch');i.dataset.pref='reward_events';i.checked=prefs.reward_events===true;l.append(i,el(p,'span',t('Eingelöste Belohnungen mit Namen an Home Assistant melden','Report redeemed rewards with names to Home Assistant')));
 box.append(el(p,'h3',t('Für eigene Automationen','For your own automations')),l,el(p,'small',t('Das Ereignis alltagshub_reward_granted enthält Person, Belohnung und Punkte. Alle Automationen in Home Assistant können es lesen.','The event alltagshub_reward_granted contains person, reward and points. Every automation in Home Assistant can read it.')));return box;
}
export function installHomeDevices(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,render=Panel.prototype.render;
 Panel.prototype.render=function(...args){
  const out=render.apply(this,args),host=this.shadowRoot?.querySelector('[data-home-devices-host]');
  if(host&&this.tab==='settings'&&this.draft&&!this.wizard&&this.hass?.user?.is_admin&&!host.childElementCount)host.append(...[devicesPart(this,t),celebrationsPart(this,t),eventsPart(this,t)].filter(Boolean));
  const running=this.shadowRoot?.querySelector('[data-reward-sessions]');
  if(running&&!running.childElementCount){const box=rewardSessions(this,t,this.rewardData?.sessions);if(box)running.append(box)}
  return out;
 };
}
// The part of a reward that switches a device. Only administrators get to see it.
// `networks` names the guest networks already stored, one per device. Passwords never come back from the server.
export function rewardDeviceFields(p,t,current,networks={}){
 const box=el(p,'div',null,'reward-device-fields'),select=el(p,'select'),minutes=el(p,'input');select.dataset.rewardDevice='';minutes.dataset.rewardMinutes='';
 const ids=Object.keys(p.hass?.states||{}).filter(x=>/^(switch|media_player|light|input_boolean|fan)\./.test(x)).sort((a,b)=>nameOf(p,a).localeCompare(nameOf(p,b)));if(current?.entity&&!ids.includes(current.entity))ids.unshift(current.entity);
 for(const [id,n] of [['',t('Kein Gerät','No device')],...ids.map(id=>[id,nameOf(p,id)])]){const o=el(p,'option',n);o.value=id;select.append(o)}select.value=current?.entity||'';
 minutes.type='number';minutes.min='1';minutes.max='720';minutes.step='1';minutes.value=String(current?.minutes||30);
 const a=el(p,'label',t('Schaltet ein Gerät frei (optional)','Unlocks a device (optional)')),b=el(p,'label',t('Für so viele Minuten','For this many minutes'));a.append(select);b.append(minutes);
 const note=el(p,'small',t('Nach der Freigabe geht das Gerät an und danach von selbst wieder aus. Es bleibt weiter von Hand bedienbar.','After approval the device turns on and turns off again by itself. It can still be used by hand.'));
 const wifi=networkFields(p,t);
 const show=()=>{b.hidden=note.hidden=!select.value;wifi.show(select.value,networks?.[select.value]||'')};
 select.addEventListener('change',show);box.append(a,b,note,wifi.box);show();
 return {box,valid:()=>(!select.value||Number.isInteger(minutes.valueAsNumber)&&minutes.valueAsNumber>=1&&minutes.valueAsNumber<=720)&&wifi.valid(),value:()=>select.value?{entity:select.value,minutes:minutes.valueAsNumber}:{},network:wifi.value};
}
// A switch can be the guest network of the router. Then the person gets its QR code while the reward runs.
function networkFields(p,t){
 const box=el(p,'details',null,'reward-network');box.dataset.rewardNetwork='';box.append(el(p,'summary',t('Ist das euer Gäste-WLAN?','Is this your guest Wi-Fi?')));
 const saved=el(p,'p',null,'reward-network-saved'),remove=el(p,'label',null,'checkline'),off=el(p,'input');off.type='checkbox';off.dataset.networkRemove='';remove.append(off,el(p,'span',t('Zugang entfernen','Remove access details')));
 const input=(name,title,type)=>{const l=el(p,'label',title),i=el(p,'input');i.type=type;i.autocomplete=type==='password'?'new-password':'off';i.maxLength=type==='password'?63:32;i.dataset.network=name;i.setAttribute('autocapitalize','off');i.spellcheck=false;l.append(i);return [l,i]};
 const [nameLabel,ssid]=input('ssid',t('WLAN-Name (SSID)','Network name (SSID)'),'text'),[passLabel,password]=input('password',t('WLAN-Passwort','Wi-Fi password'),'password');
 const authLabel=el(p,'label',t('Verschlüsselung','Security')),auth=el(p,'select');auth.dataset.network='auth';for(const [v,n] of [['WPA','WPA/WPA2'],['nopass',t('Ohne Passwort','No password')]]){const o=el(p,'option',n);o.value=v;auth.append(o)}authLabel.append(auth);
 box.append(saved,remove,nameLabel,passLabel,authLabel,el(p,'small',t('Während die Belohnung läuft, sieht die Person QR-Code und Passwort. Sie kennt es danach. Nimm darum nur ein Gäste-WLAN, das dieser Schalter wirklich ausschaltet.','While the reward runs, the person sees the QR code and password. They know it afterwards, so only use a guest network that this switch really turns off.')));
 const filled=()=>!!(ssid.value||password.value),sync=()=>{for(const l of [nameLabel,passLabel,authLabel])l.hidden=off.checked;passLabel.hidden=off.checked||auth.value==='nopass';for(const i of [ssid,password])i.setCustomValidity('')};
 off.addEventListener('change',sync);auth.addEventListener('change',()=>{if(auth.value==='nopass')password.value='';sync()});for(const i of [ssid,password])i.addEventListener('input',sync);
 return {box,
  show(entity,name){box.hidden=!/^(switch|input_boolean)\./.test(entity);off.checked=false;ssid.value=password.value='';saved.hidden=remove.hidden=!name;saved.textContent=name?t('Hinterlegt','Stored')+': '+name:'';if(name)box.open=true;sync()},
  valid(){
   if(box.hidden||off.checked||!filled())return true;
   const wrong=!ssid.value||new TextEncoder().encode(ssid.value).length>32?[ssid,t('Trage den Namen des WLANs ein.','Enter the name of the network.')]:auth.value==='WPA'&&password.value.length<8?[password,t('Das Passwort hat mindestens 8 Zeichen.','The password has at least 8 characters.')]:null;
   if(!wrong)return true;box.open=true;wrong[0].setCustomValidity(wrong[1]);wrong[0].reportValidity();return false;
  },
  value(){return box.hidden?{}:off.checked?{network:{}}:filled()?{network:{ssid:ssid.value,password:auth.value==='nopass'?'':password.value,auth:auth.value,hidden:false}}:{}}};
}
const clock=(p,iso)=>{try{return new Intl.DateTimeFormat(p.hass?.locale?.language||'en',{hour:'2-digit',minute:'2-digit',timeZone:p.platformClient?.timeZone?.()||'UTC'}).format(new Date(iso))}catch{return ''}};
// What a person asked to see. Kept in memory only, for this account and session, and gone when the time is up.
const shownNetworks=new WeakMap();
function networkOf(p,x){const s=shownNetworks.get(p);if(s&&(s.scope!==p.platformClient?.requestScope?.()||s.until<=Date.now())){shownNetworks.delete(p);return null}return s?.id===x.id?s:null}
function networkAccess(p,t,x){
 const box=el(p,'div',null,'reward-wifi');box.dataset.rewardWifi=x.id;
 const draw=(message='')=>{
  box.replaceChildren();const s=networkOf(p,x);
  if(!s){
   const open=button(p,t('WLAN-Zugang zeigen','Show Wi-Fi access'),async()=>{
    open.disabled=true;const scope=p.platformClient?.requestScope?.();
    try{
     const r=await p.request('reward',{action:'wifi_read',id:x.id});if(scope!==p.platformClient?.requestScope?.())return;
     if(typeof r?.ssid!=='string'||!/^[A-Za-z0-9+/]+={0,2}$/.test(r.qr||'')||r.qr.length>250000)throw Error('Invalid answer');
     shownNetworks.set(p,{id:x.id,scope,until:Date.parse(x.until),ssid:r.ssid,password:String(r.password||''),qr:r.qr});if(box.isConnected){draw();box.querySelector('[data-reward-wifi-hide]')?.focus({preventScroll:true})}else p.render();
    }catch{if(box.isConnected){draw(t('Gerade nicht verfügbar. Vielleicht ist die Zeit schon um.','Not available right now. The time may already be up.'));box.querySelector('button')?.focus({preventScroll:true})}}
   });open.dataset.rewardWifiShow='';box.append(open);if(message){const m=el(p,'small',message);m.setAttribute('role','alert');box.append(m)}return;
  }
  const img=el(p,'img',null,'reward-wifi-code');img.alt=t('QR-Code für das Gäste-WLAN','QR code for the guest Wi-Fi');img.src='data:image/png;base64,'+s.qr;
  const facts=el(p,'dl');for(const [k,v] of [[t('WLAN','Wi-Fi'),s.ssid],[t('Passwort','Password'),s.password]])if(v){const line=el(p,'div');line.append(el(p,'dt',k),el(p,'dd',v));facts.append(line)}
  const actions=el(p,'div',null,'reward-wifi-actions'),clip=p.ownerDocument.defaultView?.navigator?.clipboard;
  if(s.password&&clip?.writeText){const copy=button(p,t('Passwort kopieren','Copy password'),async()=>{try{await clip.writeText(s.password);copy.textContent=t('Kopiert','Copied')}catch{copy.textContent=t('Bitte von Hand kopieren','Please copy by hand')}});copy.dataset.rewardWifiCopy='';actions.append(copy)}
  const hide=button(p,t('Ausblenden','Hide'),()=>{shownNetworks.delete(p);draw();box.querySelector('button')?.focus({preventScroll:true})});hide.dataset.rewardWifiHide='';actions.append(hide);
  box.append(el(p,'p',t('Mit der Kamera eines anderen Geräts scannen oder das Passwort auf diesem Gerät eingeben.','Scan it with the camera of another device or enter the password on this one.')),img,facts,actions);
  const left=s.until-Date.now();p.ownerDocument.defaultView?.setTimeout(()=>{if(!networkOf(p,x)&&box.isConnected)box.closest('.reward-running>div')?.remove()},Math.min(left+50,2**31-1));
 };
 draw();return box;
}
/** Rewards that are running right now, with the time left. `stop` is only given to administrators. */
export function rewardSessions(p,t,sessions,stop=null){
 const running=(sessions||[]).filter(x=>Date.parse(x.until)>Date.now());if(!running.length)return null;
 const box=el(p,'div',null,'reward-running');box.setAttribute('role','status');
 for(const x of running){const row=el(p,'div'),left=Math.max(1,Math.ceil((Date.parse(x.until)-Date.now())/60000)),copy=el(p,'div');copy.append(el(p,'strong',x.title),el(p,'small',t('Noch','Remaining')+': '+left+' '+t('Min.','min')+' · '+t('bis','until')+' '+clock(p,x.until)));row.append(copy);if(stop){const b=button(p,t('Jetzt beenden','Stop now'),()=>stop(x.id));b.dataset.rewardStop=x.id;row.append(b)}else if(x.wifi===true)row.append(networkAccess(p,t,x));box.append(row)}
 return box;
}

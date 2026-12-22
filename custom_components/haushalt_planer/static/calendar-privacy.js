// Who must not see an appointment. The server enforces it; this file only offers the choice.
const el=(p,tag,text,cls)=>{const n=p.ownerDocument.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const others=p=>(p.data?.people||[]).filter(x=>x.id!==p.data?.access?.person_id);
export function hiddenLabel(p,t,hide){
 if(!hide?.length)return '';
 if(hide.includes('everyone'))return t('Nur für dich sichtbar','Only visible to you');
 const names=(p.data?.people||[]).filter(x=>hide.includes(x.id)).map(x=>x.name);
 return names.length?t('Verborgen vor','Hidden from')+' '+names.join(', '):t('Nicht am Wanddisplay','Not on the wall display');
}
// Switches for the audience. Hiding from anyone always includes the shared wall display.
export function audience(p,t,value,change){
 const box=el(p,'div',null,'calendar-hide-list');let hide=new Set(value||[]);
 const rows=[['everyone',t('Vor allen außer mir','From everyone except me')],...others(p).map(x=>[x.id,x.name]),['wall',t('Am Wanddisplay','On the wall display')]],inputs=new Map();
 const sync=()=>{
  const all=hide.has('everyone'),some=[...hide].some(x=>x!=='wall');
  for(const [id,input] of inputs){input.checked=all||hide.has(id)||id==='wall'&&some;input.disabled=id!=='everyone'&&all||id==='wall'&&some}
 };
 for(const [id,name] of rows){
  const line=el(p,'label',null,'checkline setting-switch'),input=el(p,'input');input.type='checkbox';input.setAttribute('role','switch');input.dataset.calendarHide=id;inputs.set(id,input);
  input.addEventListener('change',e=>{e.stopPropagation();if(input.checked)hide.add(id);else hide.delete(id);if(hide.has('everyone'))hide=new Set(['everyone']);else if([...hide].some(x=>x!=='wall'))hide.add('wall');sync();change([...hide])});
  line.append(input,el(p,'span',name));box.append(line);
 }
 sync();return box;
}
const note=(p,t)=>el(p,'small',t('Gilt in Alltagshub. Im Kalender von Home Assistant und in anderen Kalender-Apps bleibt der Termin sichtbar. Konten ohne zugeordnete Person sehen ihn hier auch nicht.','Applies in Alltagshub. The event stays visible in the Home Assistant calendar and in other calendar apps. Accounts without an assigned person cannot see it here either.'));
// Part of the event form. New events send the choice along, existing ones save it on their own.
export function visibilityEditor(p,t,draft,{busy,saved}){
 const box=el(p,'details',null,'settings-part calendar-visibility'),title=el(p,'summary'),status=el(p,'p');status.setAttribute('role','status');
 if(!draft.hide)draft.hide=[...(draft.original?.hide_scope==='calendar'?[]:draft.original?.hide||[])];
 const label=()=>{title.textContent=t('Sichtbarkeit','Visibility')+': '+(hiddenLabel(p,t,draft.hide)||t('alle im Haushalt','everyone in the household'))};label();
 box.open=!!draft.hideOpen;box.addEventListener('toggle',()=>{if(box.isConnected)draft.hideOpen=box.open});
 const body=el(p,'div');body.append(el(p,'p',t('Vor wem soll der Termin verborgen sein?','Who should not see this event?')),audience(p,t,draft.hide,next=>{draft.hide=next;label();if(save)save.disabled=busy}),note(p,t));
 let save=null;
 if(draft.original){
  if(draft.original.rrule||draft.original.recurrence_id)body.append(el(p,'small',t('Bei Serien gilt es für alle Wiederholungen.','For recurring events it applies to every occurrence.')));
  save=el(p,'button',t('Sichtbarkeit speichern','Save visibility'),'secondary');save.type='button';save.dataset.calendarHideSave='';save.disabled=true;
  save.addEventListener('click',async e=>{e.preventDefault();e.stopPropagation();if(p.busy)return;save.disabled=true;
   try{await p.request('calendar_plan',{action:'privacy',op:'set',scope:'event',calendar:draft.calendar,uid:draft.original.uid||'',title:draft.original.summary||'',hide:draft.hide});status.textContent=t('Sichtbarkeit gespeichert.','Visibility saved.');draft.original.hide=[...draft.hide];saved?.()}
   catch{status.textContent=t('Nicht gespeichert. Bitte versuche es noch einmal.','Not saved. Please try again.');save.disabled=false}});
  body.append(save,status);
 }
 box.append(title,body);return box;
}
// Everything this account hides, in one place, plus whole calendars.
const lists=new WeakMap();
export function privacyManager(p,t){
 const box=el(p,'details',null,'settings-part calendar-visibility');box.dataset.calendarPrivacy='';box.append(el(p,'summary',t('Ausgeblendete Termine und Kalender','Hidden events and calendars')));
 const body=el(p,'div'),state=lists.get(p)||{open:false,data:null,user:'',choice:'',hide:[]};lists.set(p,state);
 if(state.user!==p.hass?.user?.id)Object.assign(state,{user:p.hass?.user?.id,data:null,open:false,choice:'',hide:[]});
 const status=el(p,'p');status.setAttribute('role','status');
 const name=id=>p.hass?.states?.[id]?.attributes?.friendly_name||id;
 const send=async(payload,message)=>{
  const user=state.user;try{const r=await p.request('calendar_plan',{action:'privacy',...payload});if(user!==p.hass?.user?.id)return;state.data=r;draw();status.textContent=message||''}
  catch{status.textContent=t('Das hat nicht geklappt. Bitte versuche es noch einmal.','That did not work. Please try again.')}
 };
 const act=(text,handler)=>{const b=el(p,'button',text,'secondary');b.type='button';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();handler()});return b};
 function draw(){
  body.replaceChildren(el(p,'p',t('Einzelne Termine blendest du beim Bearbeiten des Termins unter Sichtbarkeit aus. Hier findest du alles, was du verbirgst. Andere erfahren davon nichts.','Hide a single event under Visibility while editing it. This list shows everything you hide. Others are not told.')));
  const rules=state.data?.rules||[];
  if(state.data&&!rules.length)body.append(el(p,'p',t('Du verbirgst gerade nichts.','You are not hiding anything.')));
  for(const rule of rules){
   const row=el(p,'div',null,'calendar-hidden-row'),copy=el(p,'div');copy.append(el(p,'strong',rule.scope==='calendar'?name(rule.calendar):rule.title||t('Termin','Event')),el(p,'small',(rule.scope==='calendar'?t('Ganzer Kalender','Whole calendar'):name(rule.calendar))+' · '+hiddenLabel(p,t,rule.hide)));
   const show=act(t('Wieder zeigen','Show again'),()=>send({op:'remove',id:rule.id},t('Wieder für alle sichtbar.','Visible to everyone again.')));show.setAttribute('aria-label',t('Wieder zeigen','Show again')+': '+copy.firstChild.textContent);row.append(copy,show);body.append(row);
  }
  const ids=Object.keys(p.hass?.states||{}).filter(x=>x.startsWith('calendar.')).sort();
  if(ids.length){
   const field=el(p,'label',t('Ganzen Kalender ausblenden','Hide a whole calendar'),'settings-field'),pick=el(p,'select');pick.dataset.calendarHideCalendar='';
   for(const id of ['',...ids]){const o=el(p,'option',id?name(id):t('Kalender auswählen','Choose a calendar'));o.value=id;pick.append(o)}pick.value=state.choice;
   pick.addEventListener('change',e=>{e.stopPropagation();state.choice=pick.value;state.hide=[...(rules.find(r=>r.scope==='calendar'&&r.calendar===pick.value)?.hide||[])];draw();body.querySelector('select')?.focus()});field.append(pick);body.append(field);
   if(state.choice){const save=act(t('Kalender ausblenden','Hide calendar'),()=>{const choice=state.choice;state.choice='';send({op:'set',scope:'calendar',calendar:choice,hide:state.hide},t('Sichtbarkeit gespeichert.','Visibility saved.'))});save.dataset.calendarHideApply='';save.disabled=!state.hide.length;body.append(audience(p,t,state.hide,next=>{state.hide=next;save.disabled=!next.length}),save)}
  }
  for(const other of state.data?.others||[]){
   const row=el(p,'div',null,'calendar-hidden-row'),copy=el(p,'div');copy.append(el(p,'strong',other.name||t('Entferntes Konto','Removed account')),el(p,'small',other.count+' '+t('ausgeblendet. Was genau, siehst auch du als Admin nicht.','hidden. Even as an admin you cannot see what.')));
   row.append(copy,act(t('Alle wieder zeigen','Show all again'),async()=>{if(await p.confirmDialog(t('Alles wieder zeigen, was dieses Konto verbirgt? Damit könnten Überraschungen sichtbar werden.','Show everything this account hides again? Surprises may become visible.')))send({op:'clear',owner:other.owner})}));body.append(row);
  }
  body.append(note(p,t),status);
 }
 draw();box.open=state.open;const load=()=>{if(!state.data)send({op:'list'})};
 box.addEventListener('toggle',()=>{if(!box.isConnected)return;state.open=box.open;if(box.open){state.data=null;load()}});if(state.open&&!state.data)queueMicrotask(load);
 box.append(body);return box;
}

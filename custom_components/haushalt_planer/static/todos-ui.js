// Personal to-do lists, for example for work. No household tasks: they earn no points, are not
// planned or counted and never appear on the wall display. The data has its own endpoint.
import {serverMessage} from './server-messages.js?v=0.91.0-beta.15';
import {displayDate,drawSoon} from './design-system.js?v=0.91.0-beta.15';
import {rowMenu} from './menu-ui.js?v=0.91.0-beta.15';
import {installOwnPage,scopeOf,readDue,readDone,readLost,offlineNote} from './own-page.js?v=0.91.0-beta.15';
import {el,button} from './wall-widgets.js?v=0.91.0-beta.15';

const installed=new WeakSet(),records=new WeakMap(),TTL=60000;
const on=p=>p.data?.preferences?.todos_enabled===true&&!p.demoActive&&!p.data?.access?.restricted;
function record(p){let r=records.get(p);const scope=scopeOf(p);if(!r||r.scope!==scope){r={scope,view:null,at:0,pending:null,error:'',list:'today',quick:'',due:'',edit:null,form:null};records.set(p,r)}return r}
const plus=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const weekday=day=>new Date(day+'T12:00:00Z').getUTCDay();
// What people wrote themselves is never translated.
const own=n=>{n.dataset.noI18n='';return n};
const label=(b,text)=>{b.setAttribute('aria-label',text);return b};
const COLOURS=[['sage','Grün','Green'],['blue','Blau','Blue'],['violet','Violett','Violet'],['amber','Gelb','Yellow'],['rose','Rot','Red'],['grey','Grau','Grey']];
const REPEATS=[['','Nie','Never'],['daily','Jeden Tag','Every day'],['workdays','Montag bis Freitag','Monday to Friday'],['weekly','Jede Woche','Every week'],['monthly','Jeden Monat','Every month'],['yearly','Jedes Jahr','Every year']];

function accept(p,r,x){r.view=x;r.at=Date.now();r.error='';if(r.list!=='today'&&!x.lists.some(l=>l.id===r.list))r.list='today'}
function load(p,force=false){
 const r=record(p);if(!on(p)||r.pending||!readDue(p,r,TTL,force))return r.pending;
 r.pending=p.request('todos',{action:'read'}).then(x=>{if(records.get(p)!==r)return;const before=JSON.stringify(r.view),back=readDone(r);accept(p,r,x);if((back||JSON.stringify(r.view)!==before)&&!busyTyping(r)&&!p.activeDialog)drawSoon(p)})
  .catch(e=>{if(records.get(p)!==r||readLost(p,r,e,()=>load(p,true),()=>{if(!busyTyping(r)&&!p.activeDialog)p.render()}))return;r.error=serverMessage(p,e);if(!r.view)p.render()}).finally(()=>{r.pending=null});
 return r.pending;
}
const busyTyping=r=>!!(r.edit||r.form||r.quick.trim());
async function send(p,payload,notice=''){
 const r=record(p);if(p.busy)return null;p.busy=true;r.error='';
 try{const x=await p.request('todos',payload);if(records.get(p)!==r)return null;accept(p,r,x);p.notice=notice;return x}
 catch(e){r.error=serverMessage(p,e);return null}finally{p.busy=false;p.render()}
}

// Everything that matters today, across all lists. Work lists rest at the weekend.
export function todayItems(lists,today){
 const free=[0,6].includes(weekday(today));
 return lists.filter(l=>!(free&&l.workdays)).flatMap(list=>list.items.filter(x=>!x.done&&(x.star||x.due&&x.due<=today)).map(item=>({list,item})))
  .sort((a,b)=>(a.item.due||'9').localeCompare(b.item.due||'9')||(a.item.time||'99').localeCompare(b.item.time||'99')||b.item.star-a.item.star);
}
export const openItems=list=>[...list.items.filter(x=>!x.done&&x.star),...list.items.filter(x=>!x.done&&!x.star)];
function dueText(t,x,today){if(!x.due)return '';const day=x.due===today?t('Heute','Today'):x.due===plus(today,1)?t('Morgen','Tomorrow'):displayDate(x.due);return (x.due<today?t('Überfällig','Overdue')+' · ':'')+day+(x.time?', '+x.time:'')}
const repeatText=(t,x)=>{const r=REPEATS.find(y=>y[0]===x.repeat);return x.repeat&&r?t(r[1],r[2]):''};
function dot(p,colour){const n=el(p,'i',null,'todo-dot');n.dataset.colour=colour;n.setAttribute('aria-hidden','true');return n}
function check(p,t,list,item){
 const b=button(p,'',()=>send(p,{action:'item_done',list:list.id,id:item.id,on:!item.done}),'todo-check');b.setAttribute('role','checkbox');b.setAttribute('aria-checked',String(!!item.done));b.disabled=p.busy;
 b.innerHTML='<span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';return label(b,(item.done?t('Wieder öffnen: ','Reopen: '):t('Erledigt: ','Done: '))+item.text);
}
function star(p,t,list,item){const {id,done,by,...fields}=item,b=button(p,'',()=>send(p,{action:'item_save',list:list.id,id,item:{...fields,star:!item.star}}),'todo-star');b.setAttribute('aria-pressed',String(item.star));b.innerHTML='<svg viewBox="0 0 24 24" fill="'+(item.star?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/></svg>';return label(b,t('Wichtig: ','Important: ')+item.text)}

function editForm(p,t,r,list,item){
 const d=r.edit,form=el(p,'form',null,'care-given todo-edit'),grid=el(p,'div',null,'care-fields'),today=p.data.today;
 const hold=(n,key,again)=>{n.dataset.todo=key;for(const type of ['input','change'])n.addEventListener(type,e=>{e.stopPropagation();d[key]=n.type==='checkbox'?n.checked:n.value;if(key==='due'&&!n.value){d.time='';d.repeat='';d.remind=false}if(key==='time'&&!n.value)d.remind=false;if(again&&type==='change'){p.render();p.shadowRoot.querySelector('.todo-edit [data-todo='+key+']')?.focus({preventScroll:true})}});return n};
 const field=(name,n,cls='')=>{const l=el(p,'label',name,cls);l.append(n);return l},input=(key,type,again,extra={})=>{const i=el(p,'input');i.type=type;Object.assign(i,extra);i.value=d[key];return hold(i,key,again)},select=(key,options)=>{const s=el(p,'select');for(const [id,name] of options){const o=el(p,'option',name);o.value=id;s.append(o)}s.value=d[key];return hold(s,key)};
 const note=el(p,'textarea');note.rows=2;note.maxLength=2000;note.value=d.note;
 grid.append(field(t('Was ist zu tun?','What needs doing?'),input('text','text',false,{maxLength:200,required:true}),'todo-wide'),field(t('Datum','Date'),input('due','date',true)));
 if(d.due)grid.append(field(t('Uhrzeit (optional)','Time (optional)'),input('time','time',true)),field(t('Wiederholen','Repeat'),select('repeat',REPEATS.map(x=>[x[0],t(x[1],x[2])]))));
 if(r.view.lists.length>1)grid.append(field(t('Liste','List'),select('to',r.view.lists.map(l=>[l.id,l.name]))));
 grid.append(field(t('Notiz','Note'),hold(note,'note'),'todo-wide'));form.append(grid);
 if(d.time){const l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input');i.type='checkbox';i.setAttribute('role','switch');i.checked=d.remind;hold(i,'remind',true);l.append(i,el(p,'span',t('Aufs Handy erinnern','Remind on the phone')));form.append(l);if(d.remind&&!r.view.phones.includes(r.view.person))form.append(el(p,'p',t('Für dich ist noch kein Handy gewählt.','No phone is chosen for you yet.')+' '+t('Du findest die Auswahl unter Einstellungen, Mitglieder, Erinnerungen.','You find it under Settings, Members, Reminders.'),'care-note'))}
 if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');form.append(err)}
 const foot=el(p,'div',null,'care-footer'),ok=el(p,'button',t('Speichern','Save'),'active');ok.type='submit';foot.append(ok,button(p,t('Abbrechen','Cancel'),()=>{r.edit=null;r.error='';p.render()}));form.append(foot);
 form.addEventListener('submit',async e=>{e.preventDefault();e.stopPropagation();const {id,to,list:from,...fields}=d;if(await send(p,{action:'item_save',list:from,id,...(to!==from?{to}:{}),item:fields})){r.edit=null;p.render()}});
 return form;
}
function itemRow(p,t,r,list,item,{named=false,move=null,compact=false}={}){
 const row=el(p,'div',null,'care-row todo-row'),copy=el(p,'div',null,'care-copy'),today=p.data.today;row.dataset.todoItem=item.id;row.classList.toggle('is-done',!!item.done);
 copy.append(own(el(p,'strong',item.text)));const due=dueText(t,item,today),bits=[item.done?displayDate(item.done.slice(0,10))+(list.shared_names.length||!list.mine?' · '+item.by:''):due,item.done?'':repeatText(t,item)].filter(Boolean);
 if(named)copy.append(own(el(p,'small',list.name)));if(bits.length)copy.append(el(p,'small',bits.join(' · '),!item.done&&item.due&&item.due<today?'care-late':''));if(item.note&&!compact&&!item.done)copy.append(own(el(p,'small',item.note,'todo-note')));
 row.append(check(p,t,list,item),copy);if(compact)return row;
 const actions=el(p,'div',null,'care-actions'),items=[],entry=(name,icon,run,cls='')=>{const b=button(p,name,run,cls);b.dataset.menuIcon=icon;items.push(b)};
 if(!item.done){
  actions.append(star(p,t,list,item));
  entry(t('Bearbeiten','Edit'),'edit',()=>{const {done,by,...fields}=item;r.edit={...fields,list:list.id,to:list.id};r.error='';p.render();p.shadowRoot.querySelector('.todo-edit [data-todo=text]')?.focus({preventScroll:true})});
  if(item.due!==plus(today,1)){const {id,done,by,...fields}=item;entry(t('Auf morgen verschieben','Move to tomorrow'),'move',()=>send(p,{action:'item_save',list:list.id,id,item:{...fields,due:plus(today,1)}}))}
  if(move){const {ids,at}=move,swap=n=>{const order=[...ids];[order[at],order[at+n]]=[order[at+n],order[at]];return send(p,{action:'item_order',list:list.id,order})};if(at>0)entry(t('Nach oben','Move up'),'restore',()=>swap(-1));if(at<ids.length-1)entry(t('Nach unten','Move down'),'export',()=>swap(1))}
 }
 entry(t('Löschen','Delete'),'delete',async()=>{if(await p.confirmDialog(t('Eintrag löschen?','Delete this entry?')+'\n'+item.text))await send(p,{action:'item_delete',list:list.id,id:item.id},t('Gelöscht.','Deleted.'))},'danger');
 actions.append(rowMenu(p,t('Weitere Aktionen: ','More actions: ')+item.text,items));row.append(actions);
 if(r.edit?.id===item.id)row.append(editForm(p,t,r,list,item));return row;
}

function listForm(p,t,r,view){
 const f=r.form,box=el(p,'section',null,'care-editor todo-list-form'),people=(p.data.people||[]).filter(x=>r.view.people.includes(x.id)),old=r.view.lists.find(l=>l.id===f.id);
 box.append(el(p,'h2',f.id?t('Liste bearbeiten','Edit list'):t('Neue Liste','New list')));
 const l=el(p,'label',t('Name','Name')),i=el(p,'input');i.maxLength=60;i.value=f.name;i.dataset.todoList='name';i.placeholder=t('z. B. Arbeit','e.g. Work');for(const type of ['input','change'])i.addEventListener(type,e=>{e.stopPropagation();f.name=i.value});l.append(i);const grid=el(p,'div',null,'care-fields');grid.append(l);box.append(grid);
 const group=(name,options,has,flip)=>{const g=el(p,'div',null,'care-chips');g.setAttribute('role','group');g.setAttribute('aria-label',name);for(const [id,n] of options){const b=button(p,n,()=>{flip(id);p.render();p.shadowRoot.querySelector('.todo-list-form [data-todo-chip="'+id+'"]')?.focus({preventScroll:true})});b.dataset.todoChip=id;b.setAttribute('aria-pressed',String(has(id)));if(COLOURS.some(c=>c[0]===id))b.prepend(dot(p,id));g.append(b)}return g};
 const part=(name,...n)=>{const s=el(p,'div',null,'care-part');s.append(el(p,'h3',name),...n);box.append(s)};
 part(t('Farbe','Colour'),group(t('Farbe','Colour'),COLOURS.map(x=>[x[0],t(x[1],x[2])]),id=>f.colour===id,id=>{f.colour=id}));
 if(people.length)part(t('Teilen mit','Share with'),group(t('Teilen mit','Share with'),people.map(x=>[x.id,x.name]),id=>f.shared.includes(id),id=>{f.shared=f.shared.includes(id)?f.shared.filter(x=>x!==id):[...f.shared,id]}),el(p,'small',t('Ohne Auswahl siehst nur du die Liste. Wer dabei ist, kann eintragen und abhaken.','Without a choice only you see the list. People you add can enter and tick off items.'),'care-hint'));
 const w=el(p,'label',null,'checkline setting-switch'),wi=el(p,'input');wi.type='checkbox';wi.setAttribute('role','switch');wi.checked=f.workdays;wi.dataset.todoList='workdays';for(const type of ['input','change'])wi.addEventListener(type,e=>{e.stopPropagation();f.workdays=wi.checked});w.append(wi,el(p,'span',t('Am Wochenende ausblenden','Hide at the weekend')));box.append(w,el(p,'small',t('Die Liste taucht samstags und sonntags nicht unter „Heute“ und nicht auf der Startseite auf.','On Saturdays and Sundays the list does not show up under "Today" or on the start page.'),'care-hint'));
 if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');box.append(err)}
 const foot=el(p,'div',null,'care-footer');foot.append(button(p,t('Abbrechen','Cancel'),()=>{r.form=null;r.error='';p.render()}),button(p,t('Speichern','Save'),async()=>{
  if(!f.name.trim()){r.error=t('Bitte einen Namen eintragen.','Please enter a name.');p.render();return}
  const x=await send(p,{action:'list_save',...(f.id?{id:f.id}:{}),list:{name:f.name,colour:f.colour,workdays:f.workdays,shared:f.shared}},t('Gespeichert.','Saved.'));if(x){r.form=null;r.list=x.id;p.render()}},'active'));
 if(old)foot.append(button(p,t('Liste löschen','Delete list'),async()=>{if(await p.confirmDialog(t('Die Liste mit allen Einträgen löschen?','Delete the list with all its entries?')+'\n'+old.name)&&await send(p,{action:'list_delete',list:old.id,confirmation:'DELETE_LIST'},t('Gelöscht.','Deleted.'))){r.form=null;p.render()}},'danger'));
 box.append(foot);view.append(box);
}
const blankList=(name='',workdays=false)=>({id:'',name,colour:workdays?'blue':'sage',workdays,shared:[]});

function quickAdd(p,t,r,list){
 const form=el(p,'form',null,'todo-quick'),i=el(p,'input'),ok=el(p,'button',t('Hinzufügen','Add'),'active'),today=p.data.today;
 i.maxLength=200;i.value=r.quick;i.dataset.todoQuick='';i.placeholder=t('Neuer Eintrag','New entry');i.autocomplete='off';i.enterKeyHint='done';label(i,t('Neuer Eintrag: ','New entry: ')+list.name);for(const type of ['input','change'])i.addEventListener(type,e=>{e.stopPropagation();r.quick=i.value});ok.type='submit';
 const when=el(p,'div',null,'care-chips');when.setAttribute('role','group');when.setAttribute('aria-label',t('Wann?','When?'));
 for(const [day,name] of [['',t('Ohne Datum','No date')],[today,t('Heute','Today')],[plus(today,1),t('Morgen','Tomorrow')],[plus(today,(8-weekday(today))%7||7),t('Montag','Monday')]].filter((x,k,all)=>all.findIndex(y=>y[0]===x[0])===k)){const b=button(p,name,()=>{r.due=day;p.render();p.shadowRoot.querySelector('[data-todo-quick]')?.focus({preventScroll:true})});b.setAttribute('aria-pressed',String(r.due===day));when.append(b)}
 form.append(i,ok,when);form.addEventListener('submit',async e=>{e.preventDefault();e.stopPropagation();const text=r.quick.trim();if(!text)return;if(await send(p,{action:'item_save',list:list.id,item:{text,due:r.due}})){r.quick='';p.render()}p.shadowRoot.querySelector('[data-todo-quick]')?.focus({preventScroll:true})});return form;
}

function render(p,t,main){
 const r=record(p);load(p);
 const view=el(p,'div',null,'care-view todos-view'),intro=el(p,'div',null,'pageintro'),head=el(p,'div',null,'head'),text=el(p,'div');text.append(el(p,'h2',t('To-dos','To-dos')),el(p,'p',''));intro.append(text,head);view.append(intro,...offlineNote(p,r,t));main.append(view);
 if(!r.view){view.append(r.error?Object.assign(el(p,'p',r.error,'error'),{role:'alert'}):el(p,'p',t('Wird geladen …','Loading …'),'caption'));return}
 if(r.form){listForm(p,t,r,view);return}
 const lists=r.view.lists,newList=(name,work)=>{r.form=blankList(name,work);r.error='';p.render();p.shadowRoot.querySelector('[data-todo-list=name]')?.focus({preventScroll:true})};
 if(!lists.length){
  const box=el(p,'section',null,'care-empty'),row=el(p,'div',null,'care-footer');box.append(el(p,'h2',t('Deine erste Liste','Your first list')),el(p,'p',t('Für alles, was nur dich betrifft, zum Beispiel im Beruf. Diese Listen zählen nicht als Haushaltsaufgaben, bringen keine Punkte und sind nur für dich sichtbar, bis du sie teilst.','For everything that only concerns you, for example at work. These lists are no household tasks, earn no points and only you see them until you share them.')));
  const direct=(name,work,colour)=>button(p,name,()=>send(p,{action:'list_save',list:{name,colour,workdays:work}}).then(x=>{if(x){r.list=x.id;p.render();p.shadowRoot.querySelector('[data-todo-quick]')?.focus({preventScroll:true})}}),work?'active':'');
  row.append(direct(t('Arbeit','Work'),true,'blue'),direct(t('Privat','Personal'),false,'sage'),button(p,t('Eigene Liste','Own list'),()=>newList('',false)));box.append(row);if(r.error)box.append(Object.assign(el(p,'p',r.error,'error'),{role:'alert'}));view.append(box);return;
 }
 const add=button(p,t('+ Liste','+ List'),()=>newList('',false),'active');head.append(add);
 const today=todayItems(lists,p.data.today),nav=el(p,'div',null,'care-chips todo-lists');nav.setAttribute('role','group');nav.setAttribute('aria-label',t('Listen','Lists'));
 const tab=(id,name,count,colour)=>{const b=button(p,'',()=>{r.list=id;r.edit=null;r.error='';p.render()});if(colour)b.append(dot(p,colour));b.append(colour?own(el(p,'span',name)):el(p,'span',name));if(count){const n=el(p,'small',String(count));b.append(n)}b.setAttribute('aria-pressed',String(r.list===id));b.dataset.todoTab=id;nav.append(b)};
 tab('today',t('Heute','Today'),today.length);for(const l of lists)tab(l.id,l.name,l.items.filter(x=>!x.done).length,l.colour);view.append(nav);
 const box=el(p,'section',null,'care-section todo-box'),top=el(p,'div',null,'todo-head'),list=lists.find(l=>l.id===r.list);view.append(box);
 if(!list){
  top.append(el(p,'h2',t('Heute','Today')));box.append(top);if(r.error&&!r.edit)box.append(Object.assign(el(p,'p',r.error,'error'),{role:'alert'}));
  if(!today.length)box.append(el(p,'p',t('Für heute ist nichts offen. Hier erscheint, was heute fällig, überfällig oder als wichtig markiert ist.','Nothing is open for today. Entries that are due today, overdue or marked as important appear here.'),'caption'));
  for(const x of today)box.append(itemRow(p,t,r,x.list,x.item,{named:true}));return;
 }
 const title=el(p,'div',null,'care-copy');title.append(own(el(p,'h2',list.name)));const who=!list.mine?t('Geteilt von: ','Shared by: ')+list.owner_name:list.shared_names.length?t('Geteilt mit: ','Shared with: ')+list.shared_names.join(', '):t('Nur für dich','Only for you');title.append(el(p,'small',who));top.append(title);
 if(list.mine){const b=label(button(p,t('Liste bearbeiten','Edit list'),()=>{r.form={id:list.id,name:list.name,colour:list.colour,workdays:list.workdays,shared:list.shared.filter(x=>r.view.people.includes(x))};r.error='';p.render()}),t('Liste bearbeiten: ','Edit list: ')+list.name);top.append(b)}
 else top.append(button(p,t('Liste verlassen','Leave list'),async()=>{if(await p.confirmDialog(t('Diese geteilte Liste nicht mehr anzeigen?','Stop showing this shared list?')+'\n'+list.name)&&await send(p,{action:'list_leave',list:list.id})){r.list='today';p.render()}}));
 box.append(top,quickAdd(p,t,r,list));if(r.error&&!r.edit)box.append(Object.assign(el(p,'p',r.error,'error'),{role:'alert'}));
 const open=openItems(list),done=list.items.filter(x=>x.done).sort((a,b)=>b.done.localeCompare(a.done));
 if(!open.length)box.append(el(p,'p',done.length?t('Alles erledigt.','All done.'):t('Noch keine Einträge.','No entries yet.'),'caption'));
 // Important entries stay on top, so moving only swaps neighbours of the same kind.
 const ids=open.map(x=>x.id);open.forEach((x,k)=>box.append(itemRow(p,t,r,list,x,{move:{ids,at:k}})));
 if(done.length){const more=el(p,'details',null,'care-more todo-done');more.open=r.doneOpen===true;more.addEventListener('toggle',()=>{r.doneOpen=more.open});more.append(el(p,'summary',t('Erledigt','Done')+' ('+done.length+')'),...done.slice(0,50).map(x=>itemRow(p,t,r,list,x)),button(p,t('Erledigte löschen','Delete done entries'),async()=>{if(await p.confirmDialog(t('Alle erledigten Einträge dieser Liste löschen?','Delete all done entries of this list?')))await send(p,{action:'clear_done',list:list.id},t('Gelöscht.','Deleted.'))},'danger'));box.append(more)}
}

// ---- start page ------------------------------------------------------------------------------------------
export function todoLists(p){const r=record(p);load(p);return r.view?.lists||null}
export function todoCard(p,t,size,s,{metric,empty,button:btn}){
 const r=record(p),lists=todoLists(p),limit=size==='m'?4:s.limit||8;if(!lists)return [empty(r.error||t('Wird geladen …','Loading …'))];
 const list=lists.find(l=>l.id===s.list),rows=list?openItems(list).map(item=>({list,item})):todayItems(lists,p.data.today);
 if(size==='s')return [metric(rows.length,list?list.name:t('heute offen','open today'))];
 if(!rows.length)return [empty(list?t('Alles erledigt.','All done.'):t('Für heute ist nichts offen.','Nothing is open for today.'))];
 const box=el(p,'div',null,'care-card');for(const x of rows.slice(0,limit))box.append(itemRow(p,t,r,x.list,x.item,{named:!list,compact:true}));
 return [box,...(rows.length>limit?[btn('+ '+(rows.length-limit)+' '+t('weitere','more'),()=>{if(p.busy||p.activeDialog)return;r.list=list?.id||'today';p.tab='todos';p.render()})]:[])];
}

export function installTodosUI(Panel,lang){
 if(installed.has(Panel))return;installed.add(Panel);
 installOwnPage(Panel,lang,{id:'todos',pref:'todos_enabled',label:['To-dos','To-dos'],setting:['Eigene To-do-Listen','Personal to-do lists'],group:['home','household'],render,
  editing:p=>{const r=records.get(p);return !!r&&busyTyping(r)},
  place:p=>{const r=records.get(p);return r?.form?'form':r?.list||''},
  leave:(p,allowed)=>{const r=records.get(p);if(!r)return;if(!allowed||r.scope!==scopeOf(p)){records.delete(p);return}r.edit=null;r.form=null;r.quick=''}});
}

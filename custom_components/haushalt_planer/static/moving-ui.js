// Moving house from another household app: look at what it left in Home Assistant, choose what
// comes over, then take it over in one step. The other app and its data stay as they are.
import {serverMessage} from './server-messages.js?v=0.91.0-beta.15';
import {scopeOf} from './own-page.js?v=0.91.0-beta.15';
import {el,button} from './wall-widgets.js?v=0.91.0-beta.15';

const records=new WeakMap();
const own=n=>{n.dataset.noI18n='';return n};
const fresh=scope=>({scope,sources:null,pending:null,view:null,people:{},parts:{},skip:new Set(),busy:'',error:'',report:null,open:false});
function record(p){let r=records.get(p);const scope=scopeOf(p);if(!r||r.scope!==scope){r=fresh(scope);records.set(p,r)}return r}
export const canMove=p=>p.hass?.user?.is_admin===true&&!p.demoActive&&!p.data?.access?.restricted;
const ask=(p,payload)=>p.request('import',{source:'move',unlock:p.token||'',...payload});
// Looked up once per visit. An older server or a locked household simply offers nothing.
export function movingSources(p,ready){
 if(!canMove(p))return [];const r=record(p);
 if(r.sources===null&&!r.pending)r.pending=ask(p,{action:'sources'}).then(x=>{r.sources=Array.isArray(x?.sources)?x.sources:[]}).catch(()=>{r.sources=[]}).finally(()=>{r.pending=null;if(records.get(p)===r)ready?.()});
 return r.sources||[];
}
const coming=v=>v.tasks.filter(x=>x.state!=='moved');
function parts(r){
 const v=r.view;
 return {tasks:coming(v).length,rewards:v.rewards.filter(x=>x.new).length,points:v.people.filter(x=>x.points>0&&!x.moved&&r.people[x.id]!=='skip').length,recipes:v.recipes_new};
}
// A task whose people all stay behind stays behind as well.
const people=(r,row)=>!row.who.length||row.who.some(id=>r.people[id]!=='skip');
const picked=r=>r.parts.tasks===false?[]:coming(r.view).filter(x=>!r.skip.has(x.id)&&people(r,x));

export function movingBlock(p,t,{done,heading=true}={}){
 const box=el(p,'div',null,'import-block moving'),r=record(p);box.dataset.moving='';
 const redraw=()=>{if(records.get(p)===r&&box.isConnected)draw()};
 const fail=e=>{r.error=serverMessage(p,e)};
 const look=async id=>{
  if(r.busy)return;r.busy='look';r.error='';r.report=null;redraw();
  try{const v=await ask(p,{action:'preview',id});
   r.view=v;r.people=Object.fromEntries(v.people.map(x=>[x.id,x.choice]));r.parts={};r.skip=new Set(v.tasks.filter(x=>x.state==='known').map(x=>x.id));r.open=false;
  }catch(e){fail(e)}finally{r.busy='';redraw()}
 };
 const bring=async()=>{
  if(r.busy)return;
  if(p.tab==='settings'&&p.settingsDirty?.()){r.error=t('Bitte zuerst die offenen Änderungen in den Einstellungen speichern oder verwerfen.','Please save or discard the open changes in the settings first.');redraw();return}
  const v=r.view,count=parts(r),chosen=['tasks','rewards','points','recipes'].filter(k=>count[k]&&r.parts[k]!==false);
  r.busy='move';r.error='';redraw();
  try{
   const report=await ask(p,{action:'apply',id:v.id,stamp:v.stamp,people:r.people,parts:chosen,skip_tasks:v.tasks.filter(x=>r.skip.has(x.id)).map(x=>x.id),confirmed:true,language:t('de','en')});
   r.view=null;r.report={...report,app:v.app};r.busy='';
   // The settings draft still knows the old household: start it again from what is stored now.
   const data=await p.request('get').catch(()=>null);if(records.get(p)!==r)return;
   if(data){p.data=data;if(p.draft&&p.tab==='settings'&&typeof p.beginDraft==='function')p.draft=p.beginDraft(data)}
   p.error='';done?.(r.report);p.render();
   // The long list is gone, so bring the result back into view.
   setTimeout(()=>p.shadowRoot?.querySelector('.moving-done')?.scrollIntoView({block:'center'}),80);
  }catch(e){r.busy='';fail(e);redraw()}
 };
 function person(row){
  const line=el(p,'label',null,'moving-person'),text=el(p,'span',null,'moving-text');text.append(own(el(p,'strong',row.name)));
  if(row.points>0)text.append(el(p,'small',row.points+' '+t('Punkte','points')));
  const select=el(p,'select');select.dataset.movingPerson=row.id;select.setAttribute('aria-label',t('Wird zu','Becomes')+': '+row.name);
  const option=(value,label,name)=>{const o=el(p,'option',label);o.value=value;if(name)own(o);select.append(o)};
  option('new',t('Neu anlegen','Add as new'));for(const x of p.data?.people||[])option(x.id,x.name,true);option('skip',t('Weglassen','Leave out'));
  select.value=r.people[row.id];select.disabled=!!r.busy;select.addEventListener('change',e=>{e.stopPropagation();r.people[row.id]=select.value;draw();box.querySelector('[data-moving-person="'+CSS.escape(row.id)+'"]')?.focus()});
  line.append(text,select);return line;
 }
 function part(key,title,detail,count){
  const row=el(p,'label',null,'moving-part setting-switch'),text=el(p,'span',null,'moving-text');text.append(el(p,'strong',title),el(p,'small',detail));
  const input=el(p,'input');input.type='checkbox';input.setAttribute('role','switch');input.dataset.movingPart=key;input.disabled=!count||!!r.busy;input.checked=!!count&&r.parts[key]!==false;
  input.addEventListener('change',e=>{e.stopPropagation();r.parts[key]=input.checked;draw();box.querySelector('[data-moving-part="'+key+'"]')?.focus()});row.append(text,input);return row;
 }
 const rhythm=x=>x.mode==='daily'&&x.every===1?(x.days.length===7?t('Jeden Tag','Every day'):t('Jede Woche','Every week')):p.recurrence(x);
 const weekdays=x=>{if(!x.planned||!['daily','weekly'].includes(x.mode)||!x.days||x.days.length===7)return '';const f=new Intl.DateTimeFormat(p.hass?.locale?.language||t('de','en'),{weekday:'short',timeZone:'UTC'});return x.days.map(d=>f.format(Date.UTC(2024,0,1+d))).join(', ')};
 function task(row){
  const line=el(p,'label',null,'moving-task'),input=el(p,'input'),text=el(p,'span',null,'moving-text');input.type='checkbox';input.dataset.movingTask=row.id;
  const possible=people(r,row);input.checked=possible&&!r.skip.has(row.id);input.disabled=!possible||!!r.busy;
  input.addEventListener('change',e=>{e.stopPropagation();if(input.checked)r.skip.delete(row.id);else r.skip.add(row.id);counts()});
  const sub=el(p,'small');sub.append(el(p,'span',row.task.planned?rhythm(row.task):t('Ohne Termin','No date')));const on=weekdays(row.task);if(on)sub.append(' · ',own(el(p,'span',on)));
  if(row.people.length){sub.append(' · ',own(el(p,'span',row.people.join(', '))));if(row.share==='rotation')sub.append(' · ',el(p,'span',t('im Wechsel','taking turns')))}else sub.append(' · ',el(p,'span',t('Wer Zeit hat','Whoever has time')));
  if(row.points)sub.append(' · ',el(p,'span',row.points+' '+t('Punkte','points')));
  if(row.state==='known')sub.append(' · ',el(p,'span',t('Schon vorhanden','Already there')));
  text.append(own(el(p,'strong',row.name)),sub);line.append(input,text);return line;
 }
 function counts(){
  const n=picked(r).length,all=coming(r.view).length,summary=box.querySelector('.moving-tasks>summary span'),go=box.querySelector('[data-moving-apply]'),count=parts(r);
  if(summary)summary.textContent=t('Aufgaben einzeln wählen','Choose tasks one by one')+' · '+n+' / '+all;
  if(go)go.disabled=!!r.busy||!(n||Object.values(r.people).includes('new')||['rewards','points','recipes'].some(k=>count[k]&&r.parts[k]!==false));
 }
 function preview(){
  const v=r.view,count=parts(r),list=(name,rows)=>{const n=el(p,'div',null,name);n.append(...rows);return n};
  box.append(el(p,'p',t('Prüfe, was dazukommt. Eure bisherigen Einträge bleiben unverändert, und die andere App behält ihre Daten.','Check what will be added. Your existing entries stay unchanged, and the other app keeps its data.')));
  box.append(el(p,'h4',t('Wer ist wer?','Who is who?')),list('moving-list',v.people.map(person)));
  box.append(el(p,'h4',t('Was soll mitkommen?','What should come along?')));
  const rows=[part('tasks',t('Aufgaben','Tasks'),count.tasks?t('Mit Rhythmus, Zuständigen und Punkten','With rhythm, people and points'):t('Nichts Neues','Nothing new'),count.tasks)];
  if(v.rewards.length)rows.push(part('rewards',t('Belohnungen','Rewards'),count.rewards?t('Anzahl','Number')+': '+count.rewards:t('Nichts Neues','Nothing new'),count.rewards));
  if(v.people.some(x=>x.points>0))rows.push(part('points',t('Punktestände','Points balances'),count.points?t('Als Gutschrift für jede Person','As a credit for each person'):t('Nichts Neues','Nothing new'),count.points));
  if(v.recipes)rows.push(part('recipes',t('Rezepte','Recipes'),count.recipes?t('Name, Beschreibung und Link, ohne Fotos','Name, description and link, without photos'):t('Nichts Neues','Nothing new'),count.recipes));
  box.append(list('moving-list',rows));
  if(count.tasks&&r.parts.tasks!==false){
   const fold=el(p,'details',null,'moving-tasks'),head=el(p,'summary');head.append(el(p,'span'));fold.open=r.open;fold.addEventListener('toggle',()=>{r.open=fold.open});
   fold.append(head,list('moving-list',coming(v).map(task)));box.append(fold);
  }
  const notes=[];
  if(v.done)notes.push(t('Erledigte einmalige Aufgaben bleiben drüben','Finished one-off tasks stay behind')+': '+v.done);
  if(v.about)notes.push(t('Rhythmus bitte nachsehen, er lässt sich nicht genau übertragen','Please check the rhythm, it cannot be carried over exactly')+': '+v.about);
  if(v.switch_on.some(x=>x!=='recipes_enabled')&&['rewards','points'].some(k=>count[k]&&r.parts[k]!==false))notes.push(t('Missionen und Belohnungen werden eingeschaltet.','Missions and rewards will be switched on.'));
  if(v.switch_on.includes('recipes_enabled')&&count.recipes&&r.parts.recipes!==false)notes.push(t('Rezepte werden eingeschaltet.','Recipes will be switched on.'));
  if(notes.length){const ul=el(p,'ul',null,'moving-notes');for(const x of notes)ul.append(el(p,'li',x));box.append(ul)}
  const foot=el(p,'div',null,'moving-foot'),go=button(p,r.busy==='move'?t('Übernehme …','Importing …'):t('Jetzt übernehmen','Bring over now'),bring,'active');go.dataset.movingApply='';
  const back=button(p,t('Abbrechen','Cancel'),()=>{r.view=null;r.error='';draw()});back.disabled=!!r.busy;foot.append(back,go);
  if(r.error){const e=el(p,'p',r.error,'moving-error');e.setAttribute('role','alert');box.append(e)}
  box.append(foot);counts();
 }
 function draw(){
  box.replaceChildren();if(heading)box.append(el(p,'h3',t('Umzug aus einer anderen App','Moving from another app')));
  if(r.report){
   const x=r.report,line=el(p,'p',null,'moving-done');line.setAttribute('role','status');
   const items=[[x.people,t('Personen','People')],[x.tasks,t('Aufgaben','Tasks')],[x.rewards,t('Belohnungen','Rewards')],[x.points,t('Punktestände','Points balances')],[x.recipes,t('Rezepte','Recipes')]].filter(i=>i[0]);
   line.append(el(p,'strong',items.length?t('Übernommen','Brought over'):t('Es war schon alles da.','Everything was already here.')));items.forEach(([n,name])=>line.append(' · ',el(p,'span',name+': '+n)));box.append(line);
   if(x.tasks)box.append(el(p,'small',t('Schalte die Aufgaben in der anderen App aus, damit niemand doppelt erinnert wird.','Switch the tasks off in the other app so nobody is reminded twice.')));
  }
  if(r.view){preview();return}
  const sources=movingSources(p,redraw);
  if(r.sources===null)box.append(el(p,'small',t('Suche nach anderen Apps …','Looking for other apps …')));
  else if(!sources.length)box.append(el(p,'small',t('Nichts gefunden. Unterstützt werden KidsChores, ChoreOps und Family Hub, solange sie in diesem Home Assistant eingerichtet sind.','Nothing found. KidsChores, ChoreOps and Family Hub are supported while they are set up in this Home Assistant.')));
  else{
   if(!r.report)box.append(el(p,'p',t('Personen, Aufgaben, Punkte und Belohnungen mitnehmen. Du siehst zuerst eine Vorschau.','Take people, tasks, points and rewards with you. You see a preview first.')));
   for(const x of sources){const row=el(p,'div',null,'import-row moving-source');row.append(own(el(p,'strong',x.app)));const b=button(p,r.busy==='look'?t('Lese …','Reading …'):t('Vorschau','Preview'),()=>look(x.id));b.setAttribute('aria-label',t('Vorschau','Preview')+': '+x.app);b.disabled=!!r.busy;row.append(b);box.append(row)}
  }
  if(r.error){const e=el(p,'p',r.error,'moving-error');e.setAttribute('role','alert');box.append(e)}
 }
 draw();return box;
}

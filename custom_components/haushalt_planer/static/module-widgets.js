// Start page widgets for modules that had none. Like all studio widgets they read the snapshot that
// this account may see anyway. Money and family records stay out on purpose: both live behind their
// own access check, and a start page is often open on a tablet everyone walks past.
import {contractHint} from './vehicle-contract-ui.js?v=0.91.0-beta.13';
import {distance,distanceUnit} from './units.js?v=0.91.0-beta.13';
import {displayDate} from './design-system.js?v=0.91.0-beta.13';
import {effectiveReminderDate} from './organization-ui.js?v=0.91.0-beta.13';
import {paintAvatar} from './person-photo.js?v=0.91.0-beta.13';

export const MODULE_WIDGETS=Object.freeze({
 reminders:{group:'organize',icon:'notifications',size:'m',route:'notifications',module:'reminders',settings:['limit']},
 approvals:{group:'organize',icon:'my-tasks',size:'m',route:'week',module:'approvals',settings:['limit']},
 balance:{group:'organize',icon:'stats',size:'m',route:'stats',module:'balance',settings:[]},
 'meal-week':{group:'kitchen',icon:'meals',size:'m',route:'meals',module:'meals',settings:[]},
 'recipe-idea':{group:'kitchen',icon:'recipes',size:'m',route:'recipes',module:'recipes',settings:[]},
 rooms:{group:'home',icon:'home',size:'m',route:'week',module:'rooms',settings:['limit']},
 inventory:{group:'home',icon:'inventory',size:'m',route:'inventory',module:'inventory',settings:['limit']},
 vehicles:{group:'home',icon:'vehicles',size:'m',route:'vehicles',module:'fuel',settings:[]}
});
export const moduleNames=t=>({
 reminders:[t('Erinnerungen & Timer','Reminders & timers'),t('Eigene Erinnerungen, zum Abhaken, und laufende Timer','Your own reminders to tick off, and running timers')],
 approvals:[t('Wartet auf Kontrolle','Waiting for a check'),t('Erledigt gemeldet, aber noch nicht bestätigt','Reported as done, but not confirmed yet')],
 balance:[t('Aufgabenverteilung','Who does what'),t('Geplante Zeit pro Person in den letzten vier Wochen','Planned time per person over the last four weeks')],
 'meal-week':[t('Essen diese Woche','Meals this week'),t('Was ab heute geplant ist','What is planned from today on')],
 'recipe-idea':[t('Rezept-Idee','Recipe idea'),t('Jeden Tag ein Vorschlag aus euren Rezepten','One suggestion a day from your own recipes')],
 rooms:[t('Räume','Rooms'),t('Wo heute noch etwas zu tun ist','Where something is still to be done today')],
 inventory:[t('Geräte & Inventar','Devices & inventory'),t('Wie viele Geräte erfasst sind und welche Garantie bald endet','How many devices are recorded and which warranty ends soon')],
 vehicles:[t('Fahrzeuge','Vehicles'),t('Kilometerstand und nächste Wartung','Mileage and next service')]
});
export function moduleEnabled(p,routes){
 const d=p.data||{},free=!d.access?.restricted;
 return {
  reminders:free&&routes.has('notifications'),approvals:free&&routes.has('week')&&(d.tasks||[]).some(x=>x.reviewer),
  balance:free&&routes.has('stats')&&(d.people||[]).length>1,recipes:free&&routes.has('recipes')&&d.recipe_count>0,
  rooms:free&&routes.has('week')&&(d.rooms||[]).length>0,inventory:free&&routes.has('inventory')&&(d.inventory||[]).length>0
 };
}
const plus=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
// Tasks can belong to several rooms. Each of them shows the task.
export function roomRows(data){
 const rooms=new Map();
 for(const row of [...(data.overdue||[]),...(data.rows||[])]){
  if(row.done||row.skipped||row.date>data.today)continue;
  const ids=row.room_ids?.length?row.room_ids:row.room_id?[row.room_id]:[],names=row.room_names?.length?row.room_names:[row.room_name];
  ids.forEach((id,i)=>{const r=rooms.get(id)||{id,name:names[i]||'',tasks:new Map()};r.tasks.set(row.id,row);rooms.set(id,r)});
 }
 return [...rooms.values()].map(r=>({...r,tasks:[...r.tasks.values()]})).sort((a,b)=>b.tasks.length-a.tasks.length||a.name.localeCompare(b.name));
}
export function weekMeals(data){return (data.calendar_meals||[]).filter(x=>x.date>=data.today&&x.date<=plus(data.today,6)).sort((a,b)=>a.date.localeCompare(b.date)||['breakfast','lunch','snack','dinner'].indexOf(a.slot)-['breakfast','lunch','snack','dinner'].indexOf(b.slot))}
export function inventoryRows(data){
 const end=plus(data.today,90);
 return (data.inventory||[]).filter(x=>x.warranty_until&&x.warranty_until>=data.today&&x.warranty_until<=end).sort((a,b)=>a.warranty_until.localeCompare(b.warranty_until));
}
export function balanceRows(data){
 const rows=(data.statistics?.[4]?.people||[]).filter(x=>x.id&&(data.people||[]).some(y=>y.id===x.id)).map(x=>({...x,minutes:x.planned+(x.organisation||0)})),total=rows.reduce((n,x)=>n+x.minutes,0);
 return {total,rows:rows.map(x=>({...x,share:total?Math.round(x.minutes/total*100):0}))};
}
// One idea per day, the same for everyone, until someone asks for another one.
const ideas=new WeakMap();
function idea(p,skip=0){
 const key=[p.hass?.user?.id||'',p.data.recipe_count,p.data.today].join('|');let s=ideas.get(p);
 if(!s||s.key!==key){s={key,skip:0,items:null,pending:false};ideas.set(p,s)}
 s.skip+=skip;const day=Math.floor(Date.parse(p.data.today+'T12:00:00Z')/864e5);
 if(!s.items&&!s.pending){
  s.pending=true;const pages=Math.max(1,Math.ceil(p.data.recipe_count/24));
  p.request('recipe_read',{action:'list',query:'',favorites:false,page:day%pages,thumbnails:false}).then(r=>{s.items=r?.items||[]}).catch(()=>{s.items=[]}).finally(()=>{s.pending=false;if(ideas.get(p)===s&&!p.activeDialog&&!p.hasActiveEditor?.(true))p.render()});
 }
 return s.items?.length?s.items[(day+s.skip)%s.items.length]:s.items?null:undefined;
}

/** k: the helpers of the studio (el, btn, metric, list, textRow, empty, bar, more, edit) */
export function moduleRenderers(p,t,k){
 const {el,btn,metric,list,textRow,empty,bar,more,edit}=k,data=p.data;
 const day=stamp=>stamp===data.today?t('Heute','Today'):stamp===plus(data.today,1)?t('Morgen','Tomorrow'):displayDate(stamp);
 const cap=(size,s,m,l)=>size==='m'?m:s.limit||l;
 const hours=n=>n<60?n+' '+t('Min.','min'):(Math.round(n/6)/10).toLocaleString(t('de-DE','en-GB'))+' '+t('Std.','h');
 return {
  reminders(size,s,body){
   const open=(data.household_reminders||[]).filter(x=>!x.done).map(x=>({x,date:effectiveReminderDate(x)})).sort((a,b)=>a.date.localeCompare(b.date)||String(a.x.time||'').localeCompare(b.x.time||'')),due=open.filter(r=>r.date<=data.today),timers=(data.household_timers||[]).filter(x=>['running','elapsed'].includes(x.status));
   if(size==='s'){body.append(metric(due.length+timers.length,t('heute fällig','due today')));return}
   if(!open.length&&!timers.length){body.append(empty(t('Keine offenen Erinnerungen.','No open reminders.')));return}
   const ul=list(),limit=cap(size,s,3,6);
   for(const x of timers){const li=textRow(x.title||t('Timer','Timer'),x.status==='elapsed'?t('Abgelaufen','Finished'):t('Läuft bis ','Runs until ')+new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:p.hass?.config?.time_zone||undefined}).format(new Date(x.deadline)));ul.append(li)}
   for(const {x,date} of open.slice(0,limit)){
    const li=textRow(x.title,[date<data.today?t('Überfällig','Overdue')+' · '+displayDate(date):day(date),x.time].filter(Boolean).join(' · '));
    if(date<=data.today&&p.accessAllowed?.('reminder_done')!==false){const b=btn(p,t('Erledigt','Done'),()=>p.mutate({action:'reminder_done',id:x.id,version:x.version,done:true}),'studio-row-action');b.setAttribute('aria-label',t('Erledigt: ','Done: ')+x.title);b.disabled=!!edit||p.busy;li.append(b)}
    ul.append(li);
   }
   body.append(ul);if(open.length>limit)body.append(more(open.length-limit,'notifications'));
  },
  approvals(size,s,body){
   const seen=new Set(),rows=[...(data.overdue||[]),...(data.rows||[])].filter(x=>x.review_pending&&!seen.has(x.id)&&seen.add(x.id)),limit=cap(size,s,3,6);
   if(size==='s'){body.append(metric(rows.length,t('zu bestätigen','to confirm')));return}
   if(!rows.length){body.append(empty(t('Nichts wartet auf eine Kontrolle.','Nothing is waiting for a check.')));return}
   const ul=list();for(const x of rows.slice(0,limit))ul.append(textRow(x.name,[x.person_name,day(x.date)].filter(Boolean).join(' · ')));body.append(ul);if(rows.length>limit)body.append(more(rows.length-limit,'week'));
  },
  balance(size,s,body){
   const {total,rows}=balanceRows(data);
   if(!total){body.append(empty(t('Noch keine geplanten Aufgaben mit Zeitangabe.','No planned tasks with a duration yet.')));return}
   if(size==='s'){body.append(metric(hours(total),t('geplant in 4 Wochen','planned in 4 weeks')));return}
   const ul=list();ul.classList.add('studio-people');
   for(const x of rows.slice(0,size==='m'?4:12)){const li=textRow(x.name,hours(x.minutes)+' · '+x.share+' %'),avatar=el(p,'span',String(x.name||'?').trim().charAt(0).toLocaleUpperCase()),b=bar(x.minutes,total);li.classList.add('studio-person','studio-share');avatar.className='studio-avatar';paintAvatar(p,avatar,(data.people||[]).find(y=>y.id===x.id)||x);b.setAttribute('aria-label',x.name+': '+x.share+' %');li.prepend(avatar);li.querySelector('.studio-row-copy').append(b);ul.append(li)}
   body.append(ul);
  },
  'meal-week'(size,s,body){
   const rows=weekMeals(data),slots={breakfast:t('Frühstück','Breakfast'),lunch:t('Mittagessen','Lunch'),dinner:t('Abendessen','Dinner'),snack:t('Snack','Snack')};
   if(size==='s'){body.append(metric(rows.length,t('Mahlzeiten geplant','meals planned')));return}
   if(!rows.length){body.append(empty(t('Ab heute ist noch nichts geplant.','Nothing is planned from today on.')));return}
   const ul=list(),limit=size==='m'?4:14;for(const x of rows.slice(0,limit))ul.append(textRow(x.title,day(x.date)+(slots[x.slot]?' · '+slots[x.slot]:'')));body.append(ul);if(rows.length>limit)body.append(more(rows.length-limit,'meals'));
  },
  'recipe-idea'(size,s,body){
   if(edit){body.append(empty(t('Jeden Tag ein Vorschlag aus euren Rezepten','One suggestion a day from your own recipes')));return}
   const r=idea(p);if(r===undefined){body.append(empty(t('Wird geladen …','Loading …')));return}
   if(!r){body.append(empty(t('Gerade gibt es keinen Vorschlag.','No suggestion right now.')));return}
   const box=metric(r.title,t('Wie wäre es damit?','How about this?'));box.classList.add('studio-metric-text');body.append(box);
   const actions=el(p,'div');actions.className='studio-row-actions';const open=btn(p,t('Rezept öffnen','Open recipe'),()=>{if(p.busy||p.activeDialog)return;p.tab='recipes';p.recipeOpen(r.id)},'studio-action');open.setAttribute('aria-label',t('Rezept öffnen: ','Open recipe: ')+r.title);actions.append(open);
   if(size!=='s'&&p.data.recipe_count>1)actions.append(btn(p,t('Andere Idee','Another idea'),()=>{idea(p,1);p.render()},'studio-action'));body.append(actions);
  },
  rooms(size,s,body){
   const rows=roomRows(data),limit=cap(size,s,4,8);
   if(size==='s'){body.append(metric(rows.length,t('Räume mit Aufgaben','rooms with tasks')));return}
   if(!rows.length){body.append(empty(t('In allen Räumen ist heute alles erledigt.','Every room is done for today.')));return}
   const ul=list();for(const r of rows.slice(0,limit))ul.append(textRow(r.name,r.tasks.slice(0,3).map(x=>x.name).join(', ')+(r.tasks.length>3?' + '+(r.tasks.length-3):'')));body.append(ul);if(rows.length>limit)body.append(more(rows.length-limit,'week'));
  },
  inventory(size,s,body){
   const rows=inventoryRows(data),limit=cap(size,s,3,6),all=(data.inventory||[]).length;
   if(size==='s'||!rows.length)body.append(metric(all,t('erfasst','recorded')));
   if(size==='s')return;
   if(!rows.length){body.append(empty(t('In den nächsten 90 Tagen endet keine Garantie.','No warranty ends in the next 90 days.')));return}
   const ul=list();for(const x of rows.slice(0,limit))ul.append(textRow(x.name,t('Garantie bis ','Warranty until ')+displayDate(x.warranty_until)));body.append(ul);if(rows.length>limit)body.append(more(rows.length-limit,'inventory'));
  },
  vehicles(size,s,body){
   const cars=data.vehicles||[],due=cars.flatMap(c=>(c.services||[]).filter(x=>x.state!=='ok'));
   if(size==='s'){body.append(metric(due.length,t('Wartungen fällig','services due')));return}
   const km=n=>distance(n).toLocaleString(t('de-DE','en-GB'))+' '+distanceUnit(),ul=list();
   for(const c of cars.slice(0,size==='m'?2:6)){
    const contract=contractHint(t,c,data.today);
    const next=(c.services||[]).find(x=>x.state!=='ok')||(c.services||[]).find(x=>x.next_date||x.next_odometer!=null);
    const when=next&&(next.state==='overdue'?t('überfällig','overdue'):next.next_date?displayDate(next.next_date):t('bei ','at ')+km(next.next_odometer));
    ul.append(textRow(c.name,[c.odometer!=null?km(c.odometer):'',contract,next?next.title+': '+when:contract?'':t('Keine Wartung geplant','No service planned')].filter(Boolean).join(' · ')));
   }
   body.append(ul);
  }
 };
}

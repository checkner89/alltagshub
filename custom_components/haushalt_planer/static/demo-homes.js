// The three households of the demo: with a child and a dog, a shared flat and somebody living alone.
// Everything here is made up and stays in the memory of the open page. No request, no storage, no device.
import {illustration,wallSeason} from './wall-season.js?v=0.93.0-beta.7';
import {formatMoney} from './money.js?v=0.93.0-beta.7';

export const DEMO_HOMES=['family','flat','single'];
const PEOPLE={family:['Alex','Sam','Mia'],flat:'Alex Sam Robin'.split(' '),single:['Alex']};
// No dog, garden or school bag where nobody has one. The dates and minutes stay the same everywhere.
const LEAVE_OUT={family:/^$/,flat:/^(3-|4-|7-3$|once$)/,single:/^(3-|4-|7-1$|7-3$|once$)/};
const PAGES={
 family:['dashboard','my-tasks','tasks','calendar','search','shopping','meals','recipes','pantry','maintenance','projects','finance','family','people','pets','challenges','rewards','stats','trips','wall','settings'],
 flat:['dashboard','my-tasks','tasks','calendar','search','shopping','meals','recipes','pantry','people','kitty','polls','stats','wall','settings'],
 single:['dashboard','my-tasks','tasks','calendar','search','shopping','meals','recipes','pantry','finance','stats','wall','settings']
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const add=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);

export const demoHome=p=>DEMO_HOMES.includes(p.demoState?.home)?p.demoState.home:'family';
export const demoNames=p=>PEOPLE[demoHome(p)];
export const demoOwner=(p,i)=>i<demoNames(p).length?i:0;
export const demoTaskFits=(p,id)=>!LEAVE_OUT[demoHome(p)].test(id);
export const demoHas=(p,page)=>PAGES[demoHome(p)].includes(page);
export const demoDoneAtStart=home=>['0:0-0','0:3-1'].filter(k=>!LEAVE_OUT[home].test(k.slice(2)));
export function demoExtraPages(tr){return [['pets',tr('Haustiere','Pets')],['trips',tr('Reisen & Packlisten','Trips & Packing Lists')],['kitty',tr('Gemeinsame Kasse','Shared Kitty')],['polls',tr('Abstimmungen','Polls')],['wall',tr('Wanddisplay','Wall Display')]]}
/** What only belongs to this household. Dates count from the day of the demo, so nothing in it is ever in the past. */
export function demoHomeSeed(home,today,tr){
 const flat=home==='flat',only=home!=='family';
 return {home,...(only?{progressMode:'off'}:{}),
  ...(home==='family'?{
   trip:{start:add(today,24),end:add(today,31),due:add(today,9),cents:42000,paid:false,pack:[['pass',tr('Ausweise','ID Cards'),true],['leash',tr('Leine und Napf','Leash and Bowl'),false],['rain',tr('Regenjacken','Rain Jackets'),false],['charger',tr('Ladekabel','Charging Cables'),false]].map(([id,name,done])=>({id,name,done}))},
   pet:{fed:[true,false],walks:1}}:{}),
  ...(flat?{
   kitty:[{name:tr('Wocheneinkauf','Weekly Groceries'),by:0,cents:3600},{name:tr('Putzmittel','Cleaning Supplies'),by:1,cents:1800}],
   poll:{mine:null,options:[{id:'sat',name:tr('Samstag, 11 Uhr','Saturday, 11 AM'),votes:[1]},{id:'sun',name:tr('Sonntag, 15 Uhr','Sunday, 3 PM'),votes:[2]}]}}:{})};
}
/** Who gets what back: everybody pays the same share, a rest of single cents goes to the first people. */
export function demoBalances(p){
 const names=demoNames(p),sum=names.map(()=>0);
 for(const x of p.demoState.kitty||[]){
  sum[x.by]+=x.cents;if(x.to!==undefined){sum[x.to]-=x.cents;continue}
  const each=Math.floor(x.cents/names.length),rest=x.cents-each*names.length;names.forEach((_,i)=>{sum[i]-=each+Number(i<rest)});
 }
 return sum;
}
export function demoDebts(p){
 const sum=demoBalances(p),out=[];
 for(let from=0;from<sum.length;from++)for(let to=0;to<sum.length&&sum[from]<0;to++)if(sum[to]>0){const cents=Math.min(-sum[from],sum[to]);sum[from]+=cents;sum[to]-=cents;out.push({from,to,cents})}
 return out;
}
const progress=(done,all,label)=>`<progress max="${all||1}" value="${done}" aria-label="${esc(label)}"></progress>`;
/** One sample task everywhere in the demo: the box to tick, the name, who and how long, and the way back. */
export function demoTaskRow(p,x,tr,extra=''){
 const done=p.demoDone.includes(x.key);
 return `<div class="demo-row demo-task${done?' done':''}"><label class="taskcheck"><input type="checkbox" data-demo-toggle="${esc(x.key)}" ${done?'checked':''}><span><strong>${esc(x.task.name)}</strong><small>${esc([...(demoNames(p).length>1?[demoNames(p)[x.person]]:[]),x.minutes+' min'].join(' · '))}</small></span></label>${done?`<button type="button" class="demo-undo" data-action="demo-undo" data-id="${esc(x.key)}">${tr('Rückgängig','Undo')}</button>`:''}</div>${extra}`;
}
export function demoTodayProgress(p,rows,tr){
 const done=rows.filter(x=>p.demoDone.includes(x.key)).length;
 return rows.length?`<div class="demo-progress"><small><span>${done} / ${rows.length}</span> <span>${tr('erledigt','done')}</span></small>${progress(done,rows.length,tr('Heute erledigt','Done Today'))}</div>`:'';
}
export function demoChooser(p,tr){
 const names={family:tr('Kind und Hund','Child and Dog'),flat:tr('WG','Shared Flat'),single:tr('Allein','Living Alone')};
 return `<div class="demo-homes" role="group" aria-label="${tr('Beispielhaushalt','Sample Household')}">${DEMO_HOMES.map(id=>`<button type="button" data-action="demo-home" data-id="${id}" aria-pressed="${demoHome(p)===id}">${names[id]}</button>`).join('')}</div>`;
}
const today=p=>p.data.today||p.demoWeekStart();
export function demoTodayRows(p){const day=Math.max(0,Math.min(6,Math.round((Date.parse(today(p)+'T12:00:00Z')-Date.parse(p.demoWeekStart()+'T12:00:00Z'))/864e5)));return p.demoItems(0).filter(x=>x.day===day)}

/** The pages only the demo of this household has. `null` leaves the page to the panel. */
export function demoHomeView(p,tr,date){
 const s=p.demoState,names=demoNames(p),money=v=>formatMoney(v/100,tr('de-DE','en-GB')),btn=(a,k,title,cls='')=>`<button type="button" ${cls?`class="${cls}" `:''}data-action="${a}" data-id="${esc(k)}">${title}</button>`;
 const row=(title,detail,action='')=>`<div class="demo-row"><div><strong>${title}</strong><small>${detail}</small></div>${action?`<div class="demo-actions">${action}</div>`:''}</div>`,section=(title,body)=>`<section><h2>${title}</h2>${body}</section>`;
 if(p.demoPage==='pets'&&s.pet){
  const times=[tr('Morgens','Morning'),tr('Abends','Evening')];
  return section('Bruno',`<p class="muted">${tr('Hund','Dog')}</p>${times.map((x,i)=>row(tr('Fütterung','Feeding'),`<span>${x}</span> · <span>${s.pet.fed[i]?tr('Gefüttert','Fed'):tr('Noch nicht gefüttert','Not Fed Yet')}</span>`,s.pet.fed[i]?btn('demo-pet-fed',String(i),tr('Rückgängig','Undo')):btn('demo-pet-fed',String(i),tr('Fütterung bestätigen','Confirm Feeding'),'active'))).join('')}${row(tr('Spaziergänge heute','Walks Today'),String(s.pet.walks),btn('demo-pet-walk','',tr('Runde eintragen','Log a Walk')))}`);
 }
 if(p.demoPage==='trips'&&s.trip){
  const x=s.trip,done=x.pack.filter(r=>r.done).length;
  return section(tr('Eine Woche am Meer','A Week by the Sea'),`<p>${esc(date(x.start))} – ${esc(date(x.end))}</p><p class="muted"><span>${tr('Mit dabei','Coming Along')}</span>: <span>${esc([...names,'Bruno'].join(', '))}</span></p>${row(tr('Restzahlung Ferienhaus','Final Payment for the Holiday Home'),`<span>${esc(money(x.cents))}</span> · ${x.paid?`<span>${tr('Bezahlt','Paid')}</span>`:`<span>${tr('Zahlung fällig am','Payment due on')}</span> <span>${esc(date(x.due))}</span>`}`,x.paid?btn('demo-trip-paid','',tr('Rückgängig','Undo')):btn('demo-trip-paid','',tr('Als bezahlt markieren','Mark as Paid'),'active'))}`)
   +section(tr('Packliste','Packing List'),`<div class="demo-progress"><small><span>${done} / ${x.pack.length}</span> <span>${tr('eingepackt','packed')}</span></small>${progress(done,x.pack.length,tr('Packliste','Packing List'))}</div>${x.pack.map(r=>`<div class="demo-row"><label class="checkline"><input type="checkbox" data-demo-pack="${r.id}" ${r.done?'checked':''}><span>${esc(r.name)}</span></label></div>`).join('')}`);
 }
 if(p.demoPage==='kitty'&&s.kitty){
  const debts=demoDebts(p);
  return section(tr('Wer schuldet wem?','Who Owes Whom?'),debts.map(x=>row(`${esc(names[x.from])} → ${esc(names[x.to])}`,esc(money(x.cents)),btn('demo-kitty-settle',x.from+'-'+x.to,tr('Als bezahlt markieren','Mark as Paid'),'active'))).join('')||`<p>${tr('Alles ausgeglichen.','All settled.')}</p>`)
   +section(tr('Ausgaben','Expenses'),`${btn('demo-kitty-add','',tr('Beispielausgabe hinzufügen','Add Sample Expense'))}${[...s.kitty].reverse().map(x=>row(esc(x.name),`<span>${esc(names[x.by]+(x.to===undefined?'':' → '+names[x.to]))}</span> · <span>${esc(money(x.cents))}</span>`)).join('')}`);
 }
 if(p.demoPage==='polls'&&s.poll){
  const total=s.poll.options.reduce((n,x)=>n+x.votes.length,0)+Number(s.poll.mine!==null);
  return section(tr('Wann putzen wir zusammen?','When Do We Clean Together?'),`<p class="muted"><span>${total} / ${names.length}</span> <span>${tr('Stimmen','votes')}</span></p>${s.poll.options.map(x=>{const mine=s.poll.mine===x.id,votes=[...(mine?[0]:[]),...x.votes];return `<div class="demo-row demo-vote"><button type="button" data-action="demo-vote" data-id="${x.id}" aria-pressed="${mine}"><strong>${esc(x.name)}</strong><small>${esc(votes.map(i=>names[i]).join(', '))||'–'}</small></button><b>${votes.length}</b></div>`}).join('')}`);
 }
 if(p.demoPage==='wall'){
  const rows=demoTodayRows(p),now=new Date(),clock=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0'),season=wallSeason(today(p),{enabled:true,holidays:false}),meal=s.meals.find(m=>add(p.demoWeekStart(),m.day)===today(p)),dish=meal&&p.demoRecipes().find(r=>r.id===meal.recipe)?.title;
  return `<section><h2>${tr('So sieht es an der Wand aus','This Is How It Looks on the Wall')}</h2><p class="muted">${tr('Nur eine Vorschau. Hier wird kein Gerät verbunden.','Only a preview. No device is connected here.')}</p><div class="demo-wall" data-demo-wall><header><b class="demo-wall-clock">${clock}</b><span>${esc(date(today(p)))}</span>${season?`<i aria-hidden="true">${illustration(season.key,false,'demoSky')}</i>`:''}</header><div class="demo-wall-cards"><div><h3>${tr('Aufgaben heute','Tasks Today')}</h3>${demoTodayProgress(p,rows,tr)}${rows.map(x=>demoTaskRow(p,x,tr)).join('')||`<p>${tr('Alles geschafft.','All done.')}</p>`}</div><div><h3>${tr('Heute gibt es','On the Menu Today')}</h3><p>${dish?esc(dish):tr('Noch nichts geplant.','Nothing planned yet.')}</p><h3>${tr('Einkaufsliste','Shopping List')}</h3><p><span>${s.shopping.filter(x=>!x.done).length}</span> <span>${tr('offen','open')}</span></p></div></div></div></section>`;
 }
 return null;
}
/** Taps on these pages. Returns true when the tap was one of ours. */
export function demoHomeClick(p,a,k,tr){
 const s=p.demoState;
 if(a==='demo-undo'){p.demoDone=p.demoDone.filter(x=>x!==k);return true}
 if(a==='demo-home'){
  if(!DEMO_HOMES.includes(k)||k===demoHome(p))return true;
  // Another household and back again: what was tried out there is still there.
  const kept=p.demoKept??={};kept[demoHome(p)]={state:s,done:p.demoDone,week:p.demoWeek};
  const old=kept[k];p.demoState=old?.state||p.demoSeed(k);p.demoDone=old?.done||demoDoneAtStart(k);p.demoWeek=old?.week||0;p.demoPage='dashboard';p.absenceRangeState=null;return true;
 }
 if(a==='demo-person'){if([...demoNames(p).keys()].map(String).includes(k)){s.taskPerson=demoNames(p).length>1?k:'all';p.demoPage='my-tasks';p.demoWeek=0}return true}
 if(a==='demo-pet-fed'&&s.pet){const i=Number(k);if(i===0||i===1)s.pet.fed[i]=!s.pet.fed[i];return true}
 if(a==='demo-pet-walk'&&s.pet){s.pet.walks=Math.min(20,s.pet.walks+1);return true}
 if(a==='demo-trip-paid'&&s.trip){s.trip.paid=!s.trip.paid;return true}
 if(a==='demo-kitty-add'&&s.kitty){if(s.kitty.length<30)s.kitty.push({name:tr('Klopapier','Toilet Paper'),by:2,cents:450});return true}
 if(a==='demo-kitty-settle'&&s.kitty){const debt=demoDebts(p).find(x=>x.from+'-'+x.to===k);if(debt)s.kitty.push({name:tr('Ausgleich','Settlement'),by:debt.from,to:debt.to,cents:debt.cents});return true}
 if(a==='demo-vote'&&s.poll){if(s.poll.options.some(x=>x.id===k))s.poll.mine=s.poll.mine===k?null:k;return true}
 return false;
}
export function demoPack(p,id,on){const x=p.demoState?.trip?.pack.find(r=>r.id===id);if(x)x.done=!!on;return !!x}

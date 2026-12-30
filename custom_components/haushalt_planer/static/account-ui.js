// Finances → Household account: the cost plan, the pots that carry on from year to year, and the check against the bank.
// It belongs to one finance book and is only drawn on the finance page, never on a wall display or in a child view.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.7';
import {fold,foot,hint,more,row,section} from './page-kit.js?v=0.93.0-beta.7';
import {emptyBox,flatPage,menu,removeButton} from './flat-parts.js?v=0.93.0-beta.7';
import {BUFFER,addMonths,amount,cents,costName,displayDate,displayDay,displayMonth,label,line,load,money,monthName,named,own,person,potName,potOptions,save,sum,typed,uid,yearSteps} from './account-parts.js?v=0.93.0-beta.7';
import {batchPayForm,openBatchPay,closeForm,confirmForm,costDraft,costForm,endForm,incomeForm,leaveForm,linkForm,moveForm,openLink,openPay,openSetup,openSpend,openStatement,openingForm,payForm,personForm,potForm,setupForm,spendForm,statementForm} from './account-forms.js?v=0.93.0-beta.7';

const now=c=>c.r.data.today.slice(0,7);
const ask=async(c,text,run)=>{if(await c.p.confirmDialog(text))run()};
/** Undoing something in a closed month needs a reason, so it is asked for right away. */
async function undo(c,month,text,run){
 const {p,t,r}=c;if(!r.data.closed_until||month>r.data.closed_until)return ask(c,text,()=>run(''));
 const why=await p.askDialog(text,{title:t('Monat ist abgeschlossen','Month Is Closed'),input:true,inputLabel:t('Grund der Änderung','Reason for the change'),label:t('Berichtigen','Correct')});if(why&&String(why).trim())run(String(why).trim().slice(0,200));
}

// ---- current month ---------------------------------------------------------------------------------------------------------
function monthView(c,view){
 const {p,t,r}=c,d=r.data,m=d.month_overview,k=d.check;
 if(!m)return plan(c,view);
 const balance=section(p,displayMonth(m.month));
 balance.dataset.accMonth='';
 const nav=el(p,'div',null,'acc-years');
 for(const step of [-1,1]){
  const target=addMonths(m.month,step),b=button(p,step<0?'‹':'›',()=>{if(r.loading)return;r.period=target;r.year=Number(target.slice(0,4));load(c)});
  b.dataset.accStep=step;label(b,step<0?t('Voriger Monat','Previous month'):t('Nächster Monat','Next month'));
  b.disabled=target<d.start.date.slice(0,7)||Number(target.slice(0,4))>Number(d.start.date.slice(0,4))+30;
  if(step>0)nav.append(own(el(p,'strong',displayMonth(m.month))));nav.append(b);
 }
 balance.replaceChildren(nav);
 const say=(name,n,detail)=>row(p,[el(p,'strong',name),detail?el(p,'small',detail):null],[amount(p,n)]);
 const monthly=r.balanceMode==='month',switcher=el(p,'div',null,'segmented');switcher.setAttribute('role','group');label(switcher,t('Saldo','Balance'));
 for(const [key,name] of [['account',t('Kontostand','Account balance')],['month',t('Monatsbilanz','Monthly Balance')]]){const b=button(p,name,()=>{r.balanceMode=key;p.render()});b.setAttribute('aria-pressed',String(monthly===(key==='month')));b.classList.toggle('active',monthly===(key==='month'));switcher.append(b)}
 balance.append(switcher,monthly?say(t('Gebuchte Monatsbilanz','Booked monthly balance'),m.booked_net,t('Einnahmen minus Ausgaben im gewählten Monat.','Income minus expenses in the selected month.')):say(t('Errechneter Kontostand','Calculated account balance'),k.bank,t('Erfasster Saldo vom','Recorded balance from')+' '+displayDate(k.date)+' · '+money(p,k.stated)),
  say(t('Rücklagen und Töpfe','Savings and pots'),k.pots),
  say(t('Puffer','Buffer'),k.buffer),
  say(t('Differenz zum Konto','Account difference'),k.gap),
  say(t('Eingezahlt','Paid in'),m.paid,t('Vorgesehen','Planned')+' '+money(p,m.due)),
  say(t('Rechnungen bezahlt','Bills paid'),m.expenses),
  say(t('Noch geplante Ausgaben','Remaining planned expenses'),m.remaining_out),
  say(t('Noch einzuzahlen','Outstanding contributions'),m.open));
 if(k.gap||k.broken.length)balance.append(hint(p,t('Der Kontostand und die Zuordnungen sind noch abzugleichen.','The account balance and assignments still need to be checked.')));
 view.append(balance);
 if(d.reserve_groups?.length){
  const groups=section(p,t('Rücklagen nach Kategorie','Savings by Category'));groups.dataset.accReserveGroups='';
  for(const g of d.reserve_groups){
   const f=fold(p,'',false,...g.pots.map(x=>row(p,[own(el(p,'span',x.name))],[amount(p,x.balance),button(p,t('Öffnen','Open'),()=>{r.part='pots';r.pot=x.id;r.which='allocated';r.last=false;p.render();load(c)})])));
   f.firstChild.append((g.category?own(el(p,'span',g.category)):el(p,'span',t('Ohne Kategorie','No Category'))),amount(p,g.balance));groups.append(f);
  }view.append(groups);
 }
 const people=section(p,t('Einzahlungen','Contributions'));
 for(const x of m.people)people.append(row(p,[own(el(p,'strong',person(c,x.id))),line(p,'small',[t('Vorgesehen','Planned')+': '+money(p,x.due),t('Eingegangen','Received')+': '+money(p,x.paid)])],[amount(p,x.open)]));
 if(!m.people.length)people.append(hint(p,t('Für diesen Monat sind noch keine Beiträge geplant.','No contributions have been planned for this month.')));
 else if(!m.open)people.append(hint(p,t('Alle geplanten Beiträge sind eingegangen.','All planned contributions have been received.')));
 balance.after(people);
 const due=section(p,t('Fällige Kosten','Bills Due'));
 for(const x of m.upcoming){
  const status=x.remaining===0?t('Zugeordnet','Assigned'):x.assigned?t('Noch offen','Still open')+': '+money(p,x.remaining):'';
  due.append(row(p,[own(el(p,'strong',costName(c,x.id))),line(p,'small',[{own:displayDate(x.date)},status])],[amount(p,-x.amount)]));
 }
 if(!m.upcoming.length)due.append(hint(p,t('Keine Kosten mit festem Datum in diesem Monat.','No bills with a fixed date this month.')));
 if(m.upcoming.length)due.append(hint(p,t('Termine aus dem Kostenplan. Nur ausdrücklich zugeordnete Buchungen zählen hier.','Dates from the cost plan. Only explicitly assigned bookings count here.')));
 view.append(due);
 view.append(foot(p,button(p,t('Kostenplan öffnen','Open Cost Plan'),()=>{r.part='plan';p.render()}),button(p,t('Buchungen abgleichen','Check Bookings'),()=>{r.part='check';p.render()})));
}
// ---- cost plan -------------------------------------------------------------------------------------------------------------
function shareText(c,v){
 const {p,t}=c,ids=Object.keys(v.shares);if(ids.length===1)return [{own:person(c,ids[0])}];
 if(v.mode==='equal')return [t('Gleich geteilt','Shared equally')+': '+ids.length];return ids.map(id=>v.mode==='percent'?{own:person(c,id)+': '+typed(v.shares[id])+' %'}:named(p,person(c,id),v.shares[id]));
}
function dueText(c,v){
 const {t}=c;if(v.use==='flex')return t('Laufende Ausgaben','Running expenses');if(v.use==='reserve')return t('Nur zurücklegen','Just put aside');const m=[...new Set(v.due.map(d=>d.month))];
 return m.length===12?t('Jeden Monat','Every month'):{own:v.due.slice(0,4).map(d=>(d.day?displayDay(d.month,d.day):monthName(d.month,'short'))+(d.year?' '+d.year:'')).join(', ')+(v.due.length>4?' …':'')};
}
const current=(c,x)=>{const m=c.r.year+'-'+c.r.data.month_overview.month.slice(5);return [...x.versions].reverse().find(v=>v.from<=m)||x.versions[0]};
function plan(c,view){
 const {p,t,r}=c,d=r.data,y=d.plan,key=y.year+'-'+d.month_overview.month.slice(5),month=Number(key.slice(5))-1,thisYear=key===d.month_overview.month;
 const people=[...d.people].sort((a,b)=>(b.mine?1:0)-(a.mine?1:0)).map(x=>[x,y.people.find(z=>z.id===x.id)]).filter(([x,z])=>z&&(!x.until||z.total||z.paid_total));
 const box=section(p,t('Das zahlt ihr ein','What You Pay In'));box.dataset.accPeople='';box.append(yearSteps(c));
 for(const [x,z] of people){
  const due=z.months[month],paid=z.paid[month],left=(thisYear?d.month_overview.people.find(y=>y.id===x.id)?.open:null)??Math.max(0,due-paid),name=own(el(p,'strong',x.name));
  const parts=due?[left<=0?{own:t('Schon da','Already there'),cls:'acc-ok'}:paid>0?t('Noch offen','Still open')+': '+money(p,left):t('Noch nicht da','Not there yet')]:x.until?[t('Zahlt nicht mehr ein seit','No longer pays in since')+': '+displayMonth(x.until)]:[];
  const pay=left>0?button(p,t('Eingezahlt','Paid In'),()=>openPay(c,x.id,key)):null;if(pay){pay.dataset.accPay=x.id;label(pay,t('Einzahlung eintragen','Record a Contribution')+': '+x.name)}
  const copy=line(p,'small',[...parts.map(q=>q.own?q.own:q),t('Im Jahr','Whole year')+' '+y.year+': '+money(p,z.total)]);if(left<=0&&due)copy.firstChild.className='acc-ok';
  box.append(row(p,[name,own(el(p,'span',displayMonth(key)+': '+money(p,due),'acc-due')),copy],[pay]));
 }
 if(d.income&&key===now(c)&&d.me){const mine=y.people.find(z=>z.id===d.me)?.months[month]||0;const left=row(p,[el(p,'strong',t('Dir bleiben diesen Monat','You have left this month')),el(p,'small',t('Nur du siehst das.','Only you can see this.'))],[amount(p,d.income.month-mine)]);left.dataset.accLeft='';box.append(left)}
 view.append(box);
 const list=section(p,t('Kosten','Costs'));list.dataset.accCosts='';
 const live=y.costs.filter(x=>!x.closed||x.closed>key),ended=y.costs.filter(x=>x.closed&&x.closed<=key),groups=new Map();for(const x of live.sort((a,b)=>a.name.localeCompare(b.name)))groups.set(x.category,[...(groups.get(x.category)||[]),x]);
 const one=x=>{
  const v=current(c,x),fresh=x.versions.at(-1),later=fresh.from>key&&fresh!==v;
  const items=[menu(p,t('Ändern ab einem Monat','Change From a Month On'),'edit',()=>c.show('cost',costDraft(d.people,x,{from:key<d.start.plan_from?d.start.plan_from:key}))),x.closed?menu(p,t('Wieder aufnehmen','Resume'),'restore',()=>save(c,'cost_close',{id:x.id,from:''})):menu(p,t('Beenden','End a Cost'),'clock',()=>c.show('end',{id:x.id,name:x.name,from:key,reason:''})),
   removeButton(p,t('Löschen','Delete'),()=>undo(c,x.versions[0].from,t('Diese Kosten löschen? Sie verschwinden auch aus früheren Monaten des Plans.','Delete this cost? It also disappears from earlier months of the plan.'),why=>save(c,'cost_delete',{id:x.id,confirmation:'DELETE',reason:why||t('Gelöscht','Deleted')},t('Gelöscht.','Deleted.'))))];
  const copy=el(p,'span',null,'care-copy');copy.append(own(el(p,'strong',x.name)),line(p,'small',[...shareText(c,v),dueText(c,v)]),...[later?line(p,'small',[t('Ab','From')+' '+displayMonth(fresh.from)+': '+money(p,fresh.amount)]):null,x.closed?line(p,'small',[t('Endet','Ends')+': '+displayMonth(x.closed)]):null].filter(Boolean));
  const price=el(p,'span',null,'acc-price');price.append(own(el(p,'strong',money(p,v.amount))),el(p,'small',v.kind==='year'?t('im Jahr','a year'):t('im Monat','a month')));
  const odd=v.mode==='equal'?Object.entries(x.people).map(([id,m])=>[id,m[month]]):[],low=Math.min(...odd.map(q=>q[1])),extra=odd.filter(q=>q[1]>low);
  const f=fold(p,'',false,extra.length&&extra.length<odd.length?hint(p,t('Ein ungerader Cent wechselt reihum, übers Jahr gleicht er sich aus.','An odd cent takes turns and evens out over the year.')):null,
   ...x.months.map((n,m)=>n||x.out[m]?row(p,[own(el(p,'span',monthName(m+1))),line(p,'small',Object.entries(x.people).filter(([,q])=>q[m]).map(([id,q])=>named(p,person(c,id),q[m])))],[line(p,'span',[t('Rein','Coming in')+': '+money(p,n),x.out[m]&&v.use!=='flex'?t('Raus','Going out')+': '+money(p,x.out[m]):''],'acc-inout')]):null),
   x.note?own(hint(p,x.note)):null,x.versions.length>1?lead(p,'p',t('Beträge ab','Amounts from'),x.versions.map(q=>({own:displayMonth(q.from)+': '+money(p,q.amount)})),'care-hint'):null);f.firstChild.append(copy,price);
  const g=el(p,'div',null,'acc-cost');g.dataset.accCostRow=x.id;g.append(f,more(p,t,x.name,items));return g;
 };
 for(const [name,rows] of groups){if(groups.size>1||name)list.append(name?own(el(p,'h3',name)):el(p,'h3',t('Ohne Kategorie','No Category')));list.append(...rows.map(one))}
 if(!live.length)list.append(hint(p,t('Noch keine Kosten im Plan.','No costs in the plan yet.')));
 if(ended.length)list.append(fold(p,t('Beendete Kosten','Ended Costs')+' · '+ended.length,false,...ended.map(one)));
 const total=row(p,[el(p,'strong',t('Zusammen im Jahr','Together in the Year')+' '+y.year)],[line(p,'span',[t('Rein','Coming in')+': '+money(p,sum(y.totals.in)),t('Raus','Going out')+': '+money(p,sum(y.totals.out))],'acc-inout')]);if(live.length)list.append(total);view.append(list);
}

// ---- pots --------------------------------------------------------------------------------------------------------------------
const WHICH=[['allocated',['Beitragsmonat','By period']],['actual',['Buchungstag','By date']],['target',['Soll','Planned']],['forecast',['Prognose','Forecast']]];
const dueName=(c,x)=>x.due.date&&x.due.date<c.r.data.today?c.t('Noch nicht bezahlt','Not paid yet'):c.t('Nächste Zahlung','Next payment');
function state(c,x){
 const {p,t}=c;if(x.balance<0)return el(p,'small',t('Im Minus','Below zero'),'acc-bad');if(x.short)return line(p,'small',[t('Reicht nicht ab','Not enough from')+': '+displayMonth(x.short)],'acc-bad');
 if(!x.due?.covered)return null;return el(p,'small',x.balance>=x.due.amount?t('Reicht','Enough'):x.due.month<=now(c)?t('Reicht, sobald alle eingezahlt haben','Enough once everyone has paid in'):t('Reicht bis dahin','Enough by then'),'acc-ok');
}
function pots(c,view){
 const {p,t,r}=c,d=r.data;if(r.pot)return onePot(c,view);
 const list=section(p,t('Wofür das Geld gedacht ist','What the Money Is Meant For'));list.dataset.accPots='';
 const open=x=>()=>{r.pot=x;r.last=false;r.which='allocated';p.render();load(c)};
 const one=x=>{const b=button(p,'',open(x.id),'acc-pot');b.dataset.accOpen=x.id;const copy=el(p,'span',null,'care-copy');copy.append(own(el(p,'strong',x.name)),...[x.due?line(p,'small',[dueName(c,x)+': '+money(p,x.due.amount),{own:x.due.date?displayDate(x.due.date):displayMonth(x.due.month)}]):null,state(c,x)].filter(Boolean));b.append(copy,amount(p,x.balance));return b};
 const search=el(p,'input');search.type='search';search.placeholder=t('Unterkonto oder Kategorie suchen','Find a pot or category');label(search,search.placeholder);list.append(search);
 const live=d.pots.filter(x=>!x.archived||x.balance),old=d.pots.filter(x=>x.archived&&!x.balance);
 if(d.reserve_groups?.length){for(const g of d.reserve_groups){list.append(row(p,[(g.category?own(el(p,'strong',g.category)):el(p,'strong',t('Ohne Kategorie','No Category')))],[amount(p,g.balance)]));for(const x of g.pots){const pot=live.find(y=>y.id===x.id);if(pot)list.append(one(pot))}}}else list.append(...live.sort((a,b)=>a.name.localeCompare(b.name)).map(one));
 if(d.check.buffer||d.buffer.rows.length||d.buffer.opening){const b=button(p,'',open(BUFFER),'acc-pot');b.dataset.accOpen=BUFFER;const copy=el(p,'span',null,'care-copy');copy.append(el(p,'strong',t('Puffer','Buffer')),el(p,'small',t('Ohne festen Zweck','Without a fixed purpose')));b.append(copy,amount(p,d.check.buffer));list.append(b)}
 const empty=hint(p,t('Kein passendes Unterkonto.','No matching pot.'));empty.hidden=true;list.append(empty);
 search.addEventListener('input',()=>{
  const q=search.value.trim().toLocaleLowerCase();let heading=null,found=false;
  for(const n of list.children){
   if(n.classList.contains('care-row')){heading=n;n.hidden=!!q;continue}
   if(!n.dataset.accOpen)continue;
   const pot=d.pots.find(x=>x.id===n.dataset.accOpen);
   n.hidden=!!q&&!(pot?pot.name+' '+pot.category:n.textContent).toLocaleLowerCase().includes(q);
   if(!n.hidden){found=true;if(heading)heading.hidden=false}
  }
  empty.hidden=!q||found;
 });
 list.append(row(p,[line(p,'strong',[t('Alle Töpfe','All pots')+': '+d.check.count])],[amount(p,d.check.pots+d.check.buffer)]));view.append(list);
 if(old.length)view.append(fold(p,t('Archiv','Archive')+' · '+old.length,false,...old.map(one)));
 view.append(foot(p,button(p,t('Ausgabe eintragen','Record an Expense'),()=>openSpend(c)),button(p,t('Umbuchen','Move Money'),()=>c.show('move',{from:potOptions(c)[0][0],to:potOptions(c).at(-1)[0],amount:'',date:d.today,note:'',reason:''}))));
}
/** Where a number comes from: the booking, the transfer or the plan behind it. */
function cause(c,x){
 const {p,t}=c;let text;if(x.late)text=[t('Noch nicht bezahlt','Not paid yet')];else if(x.entry)text=[{own:displayDate(x.date)},x.kind==='contribution'?t('Beitrag','Contribution'):x.kind==='refund'?t('Erstattung','Refund'):x.kind==='chargeback'?t('Zurückgebucht','Returned'):'',x.person?{own:person(c,x.person)}:'',x.month&&x.month!==x.date.slice(0,7)?displayMonth(x.month):'',x.note&&!x.person?{own:x.note}:''];
 else if(x.move)text=[{own:displayDate(x.date)},{own:(x.amount<0?'→ ':'← ')+potName(c,x.other)},t('Umgebucht','Moved'),x.note?{own:x.note}:''];else if(x.buffer)text=[{own:displayDate(x.date)},t('Als Puffer bestätigt','Confirmed as buffer')];
 else if(x.amount<0)text=[{own:costName(c,x.cost)},x.date?{own:displayDate(x.date)}:t('geplant','planned')];else text=[x.person?{own:person(c,x.person)}:'',x.cost?{own:costName(c,x.cost)}:t('Beitrag erwartet','Contribution expected')];
 return row(p,[line(p,'span',text)],[amount(p,x.amount)]);
}
function onePot(c,view){
 const {p,t,r}=c,d=r.data,x=d.pots.find(q=>q.id===r.pot),buffer=r.pot===BUFFER,name=buffer?t('Puffer','Buffer'):x?.name||'?',balance=buffer?d.check.buffer:x?.balance||0;
 const head=section(p,''),back=button(p,'‹ '+t('Alle Töpfe','All Pots'),()=>{r.pot='';p.render()},'acc-back');back.dataset.accBack='';
 const edit=(what,v)=>c.show('opening',{id:r.pot,opening:typed(v)||'0',reason:''});
 const items=buffer?[menu(p,t('Anfangsbestand berichtigen','Correct the Opening Balance'),'edit',()=>edit('buffer',d.buffer.opening))]:[menu(p,t('Bearbeiten','Edit'),'edit',()=>c.show('pot',{id:x.id,name:x.name,category:x.category||'',edit:true})),menu(p,t('Anfangsbestand berichtigen','Correct the Opening Balance'),'clock',()=>edit('pot',x.opening)),x.archived?menu(p,t('Aus dem Archiv holen','Take Out of the Archive'),'restore',()=>save(c,'archive',{id:x.id,on:false})):menu(p,t('Ins Archiv','Archive'),'box',()=>save(c,'archive',{id:x.id,on:true})),x.used||x.opening?null:removeButton(p,t('Löschen','Delete'),()=>ask(c,t('Diesen Topf löschen?','Delete this pot?'),()=>{const id=x.id;r.pot='';save(c,'pot_delete',{id},t('Gelöscht.','Deleted.'))}))];
 const title=el(p,'h2',name);if(!buffer)own(title);const h=el(p,'div',null,'acc-head');h.append(title,more(p,t,name,items));head.append(back,h,el(p,'small',t('Aktueller Bestand','Current balance')),amount(p,balance,'flat-sum'));if(x){const s=state(c,x);if(s)head.append(s);if(x.due)head.append(line(p,'p',[dueName(c,x)+': '+money(p,x.due.amount),{own:x.due.date?displayDate(x.due.date):displayMonth(x.due.month)},{own:costName(c,x.due.cost)}],'care-hint'))}
 head.append(foot(p,button(p,t('Ausgabe eintragen','Record an Expense'),()=>openSpend(c,r.pot),'active'),button(p,t('Umbuchen','Move Money'),()=>c.show('move',{from:r.pot,to:potOptions(c).find(q=>q[0]!==r.pot)?.[0]||'',amount:'',date:d.today,note:'',reason:''}))));view.append(head);
 const box=section(p,''),pick=el(p,'div',null,'segmented acc-which');box.dataset.accCourse='';pick.setAttribute('role','group');label(pick,t('Welche Zahlen?','Which figures?'));
 for(const [key,n] of WHICH){const b=button(p,t(...n),()=>{r.which=key;p.render()});b.dataset.accWhich=key;b.setAttribute('aria-pressed',String(r.which===key));b.classList.toggle('active',r.which===key);pick.append(b)}
 const last=button(p,t('Letzte 12 Monate','Last 12 Months'),()=>{r.last=!r.last;load(c)});last.dataset.accLast='';last.setAttribute('aria-pressed',String(!!r.last));last.classList.toggle('active',!!r.last);
 const bar=yearSteps(c,last);if(r.last)for(const n of bar.querySelectorAll('[data-acc-year],strong'))n.hidden=true;box.append(bar,pick,hint(p,r.which==='allocated'?t('Vorauszahlungen zählen für den gewählten Beitragsmonat.','Advance payments count towards the selected month.'):r.which==='actual'?t('Was wirklich gebucht ist.','What is really booked.'):r.which==='target'?t('Wie es nach eurem Plan wäre.','What it would be according to your plan.'):t('Was gebucht ist und was noch erwartet wird.','What is booked plus what is still expected.')));
 if(d.pot?.id!==r.pot){box.append(Object.assign(hint(p,t('Lädt …','Loading …')),{role:'status'}));view.append(box);return}
 const course=d.pot,w=r.which,year=course.year,table=el(p,'div',null,'acc-table'),carry=(text,n)=>{const g=el(p,'div',null,'acc-carry');g.append(el(p,'span',text),n===null||n===undefined?el(p,'span','…'):amount(p,n));return g};
 const names=el(p,'div',null,'acc-names');names.setAttribute('aria-hidden','true');for(const n of [t('Monat','Month'),t('Eingang','Coming in'),t('Ausgang','Going out'),t('Änderung','Difference'),t('Rest','Remaining')])names.append(el(p,'span',n));table.append(names);
 const before=course.before[w];table.append(carry(course.since?t('Anfangsbestand','Opening balance'):t('Übertrag aus dem Vorjahr','Carried over from last year'),before));
 for(const m of course.months){
  const projected=w==='allocated'&&!m.allocated,v=projected?m.forecast:m[w],n=el(p,'details',null,'acc-month'),s=el(p,'summary');n.dataset.accMonth=m.month;if(m.month===d.month_overview.month)n.classList.add('acc-selected');s.append(own(el(p,'span',year?monthName(Number(m.month.slice(5))):displayMonth(m.month),'acc-m')));
  if(projected){n.classList.add('acc-projected');s.firstChild.append(el(p,'small',t('Prognose','Forecast')))}
  if(!v){const g=el(p,'div',null,'acc-month is-later');g.append(...s.childNodes,el(p,'span',t('Kommt noch','Still to come'),'acc-none'));table.append(g);continue}
  s.append(amount(p,v.in,'acc-c'),amount(p,v.out?-v.out:0,'acc-c'),amount(p,v.net,'acc-c'),amount(p,v.balance,'acc-rest'));const flow=el(p,'span',null,'acc-flow');flow.append(el(p,'span',t('Eingang ','In ')+money(p,v.in)),el(p,'span',t('Ausgang ','Out ')+money(p,v.out)));s.append(flow);n.append(s,line(p,'p',[t('Änderung','Difference')+': '+money(p,v.net)],'acc-small'),...(v.rows.length?v.rows.map(q=>cause(c,q)):[hint(p,t('In diesem Monat gab es keine Bewegung.','There was no movement in this month.'))]));table.append(n);
 }
 if(typeof course.after[w]==='number')table.append(carry(year?t('Übertrag ins nächste Jahr','Carried over to next year'):t('Aktueller Rest','Current rest'),course.after[w]));
 if(!course.months.length)table.append(hint(p,t('Hier gab es das Haushaltskonto noch nicht.','The household account did not exist yet.')));box.append(table);view.append(box);
}

// ---- check against the bank ------------------------------------------------------------------------------------------------------
/** One word in front, then the pieces. */
function lead(p,tag,word,pieces,cls){const n=line(p,tag,pieces,cls);n.prepend(el(p,'span',word),': ');return n}
function ideaText(c,i){const {t}=c;return i.kind==='contribution'?[{own:person(c,i.person)},{own:displayMonth(i.month)}]:[{own:potName(c,i.pot)},i.cost?{own:costName(c,i.cost)}:'']}
const accept=(c,x)=>save(c,'link',{entry:x.id,...(x.idea.kind==='contribution'?{person:x.idea.person,month:x.idea.month,auto:true}:{parts:[{pot:x.idea.pot,amount:x.amount,kind:'payment',cost:x.idea.cost||'',month:x.idea.month}]})},c.t('Zugeordnet.','Assigned.'));
function check(c,view){
 const {p,t,r}=c,d=r.data,k=d.check,box=section(p,'');box.dataset.accCheck='';const mark=el(p,'p',k.safe?t('Alles passt. Jeder Cent hat einen Zweck.','Everything matches. Every cent has a purpose.'):k.gap?t('Noch nicht geklärt. Verlass dich noch nicht darauf, dass der Rest frei ist.','Not sorted out yet. Do not count on the rest being free.'):k.broken.length?t('Der Betrag stimmt, aber eine Zuordnung ist noch zu prüfen.','The amount matches, but an assignment still needs a look.'):t('Der Betrag stimmt, aber ein Topf ist im Minus.','The amount matches, but a pot is below zero.'),'acc-status '+(k.safe?'is-ok':'is-open'));mark.setAttribute('role','status');box.append(mark);
 const say=(text,n,cls='')=>row(p,[typeof text==='string'?el(p,'span',text):text],[amount(p,n,cls)]);
 box.append(row(p,[line(p,'span',[t('Kontostand heute','Account balance today')]),line(p,'small',[t('Eingetragen am','Entered on')+': '+displayDate(k.date),money(p,k.stated),k.since?t('Seitdem gebucht','Booked since')+': '+money(p,k.since):''])],[amount(p,k.bank)]),say(line(p,'span',[t('Summe der Töpfe','Sum of all pots')+': '+k.count]),k.pots));
 if(k.minus){const f=fold(p,t('Im Plus und im Minus','Above and Below Zero'),false,say(t('Töpfe im Plus','Pots above zero'),k.plus),...d.pots.filter(x=>x.balance<0).map(x=>say(own(el(p,'span',x.name)),x.balance)));f.classList.add('acc-months');box.append(f)}
 if(k.buffer)box.append(say(t('Puffer','Buffer'),k.buffer));box.append(row(p,[el(p,'strong',t('Differenz','Difference')),k.gap&&k.unassigned&&k.unclear?line(p,'small',[t('Noch nicht zugeordnet','Not assigned yet')+': '+money(p,k.unassigned),t('Ungeklärt','Unexplained')+': '+money(p,k.unclear)]):null],[amount(p,k.gap,'flat-sum')]));
 const enter=button(p,t('Kontostand eintragen','Enter the Account Balance'),()=>openStatement(c),k.gap?'':'active');enter.dataset.accStatement='';box.append(foot(p,enter));view.append(box);
 if(k.unclear){
  const open=section(p,t('Ungeklärt','Unexplained')+': ');open.dataset.accUnclear='';open.firstChild.append(own(el(p,'span',money(p,k.unclear))));open.append(hint(p,k.unclear>0?t('Auf dem Konto ist mehr, als Buchungen und Töpfe erklären.','There is more on the account than bookings and pots explain.'):t('Auf dem Konto ist weniger, als Buchungen und Töpfe erklären.','There is less on the account than bookings and pots explain.')));
  const keep=button(p,t('Als Puffer bestätigen','Confirm as Buffer'),()=>ask(c,t('Diesen Betrag ohne festen Zweck als Puffer festhalten?','Keep this amount as a buffer without a fixed purpose?'),()=>save(c,'buffer',{id:uid(),amount:k.unclear}))),miss=button(p,t('Fehlende Buchung eintragen','Record a Missing Booking'),()=>k.unclear<0?(openSpend(c),r.form.amount=typed(-k.unclear),p.render()):openPay(c,d.me||d.people[0].id));keep.dataset.accBuffer='';open.append(foot(p,miss,keep));view.append(open);
 }
 if(k.broken.length){const s=section(p,t('Bitte prüfen','Please Check'),hint(p,t('Diese Buchungen wurden geändert, seit sie zugeordnet sind.','These bookings were changed after they had been assigned.')));for(const x of k.broken){const b=button(p,t('Neu zuordnen','Assign Again'),()=>{openLink(c,{...x,rest:x.direction==='income'?x.amount:-x.amount});r.form.replace=true});s.append(row(p,[own(el(p,'strong',x.note||x.category)),el(p,'small',displayDate(x.date))],[amount(p,x.direction==='income'?x.amount:-x.amount),b]))}view.append(s)}
 if(k.free.length){
  const s=section(p,t('Noch nicht zugeordnet','Not Assigned Yet'));s.dataset.accFree='';
  for(const x of k.free.slice(0,r.all?100:12)){const part=x.rest!==(x.direction==='income'?x.amount:-x.amount),go=x.idea&&!part?button(p,t('Passt','That Is Right'),()=>accept(c,x),'active'):null,pick=button(p,t('Zuordnen','Assign'),()=>part?openLink(c,x,d.linked.find(q=>q.entry.id===x.id)?.parts||null):openLink(c,x));if(go)go.dataset.accIdea=x.id;pick.dataset.accLink=x.id;
   const line_=row(p,[own(el(p,'strong',x.note||x.category)),line(p,'small',[{own:displayDate(x.date)},part?t('Noch ohne Topf','Still without a pot')+': '+money(p,x.rest):'']),x.idea&&!part?lead(p,'small',t('Vorschlag','Suggestion'),ideaText(c,x.idea),'acc-idea'):null],[amount(p,part?x.rest:x.direction==='income'?x.amount:-x.amount),go,pick,more(p,t,x.note||x.category,[menu(p,t('Betrifft dieses Konto nicht','Not From This Account'),'hide',()=>save(c,'link',{entry:x.id,outside:true},t('Zählt nicht mehr mit.','No longer counted.')))])]);line_.classList.add('acc-booking');s.append(line_)}
  if(k.free_count>12&&!r.all)s.append(foot(p,button(p,t('Alle anzeigen','Show All')+' · '+k.free_count,()=>{r.all=true;p.render()})));view.append(s);
 }
 const own_=el(p,'div',null,'acc-own'),answer=el(p,'p','','care-hint'),input=el(p,'input');input.inputMode='decimal';input.autocomplete='off';input.dataset.accOwn='';answer.setAttribute('role','status');r.skip??=new Set();
 const tell=()=>{const n=cents(input.value,true),mine=sum(d.pots.filter(x=>!r.skip.has(x.id)).map(x=>x.balance)),miss=d.pots.filter(x=>r.skip.has(x.id));r.ownSum=input.value;answer.replaceChildren(...line(p,'span',[t('Angehakte Töpfe','Ticked pots')+': '+money(p,mine),n===undefined||n===null?'':n===mine?t('Stimmt mit deiner Summe überein.','Matches your sum.'):t('Abweichung zu deiner Summe','Difference to your sum')+': '+money(p,mine-n),miss.length?t('Fehlen in deiner Summe','Missing in your sum')+': '+miss.length:'',miss.length?t('Zusammen','Together')+': '+money(p,sum(miss.map(x=>x.balance))):'']).childNodes)};
 input.value=r.ownSum||'';input.addEventListener('input',e=>{e.stopPropagation();tell()});const f=el(p,'label',t('Deine Summe','Your sum'));f.append(input);own_.append(f,answer,...d.pots.map(x=>{const l=el(p,'label',null,'checkline'),i=el(p,'input');i.type='checkbox';i.checked=!r.skip.has(x.id);i.addEventListener('change',e=>{e.stopPropagation();if(i.checked)r.skip.delete(x.id);else r.skip.add(x.id);tell()});l.append(i,own(el(p,'span',x.name)),amount(p,x.balance));return l}));tell();
 const compare=fold(p,t('Mit einer eigenen Summe vergleichen','Compare With a Sum of Your Own'),!!r.ownSum,hint(p,t('Hake an, was in deiner Tabelle steht. Dann siehst du, welche Töpfe dort fehlen.','Tick what is in your spreadsheet. Then you see which pots are missing there.')),own_);compare.dataset.accSum='';
 const tools=section(p,t('Nachsehen','Details'));tools.append(compare);
 if(d.linked.length)tools.append(fold(p,t('Zugeordnete Buchungen','Assigned Bookings')+' · '+d.linked_count,false,...d.linked.map(x=>{const e=x.entry,b=menu(p,t('Zuordnung ändern','Change Assignment'),'edit',()=>openLink(c,{...e,rest:e.direction==='income'?e.amount:-e.amount},x.parts)),u=removeButton(p,t('Zuordnung lösen','Undo Assignment'),()=>undo(c,e.date.slice(0,7),t('Zuordnung lösen? Die Buchung bleibt im Finanzbuch.','Undo the assignment? The booking stays in the finance book.'),why=>save(c,'unlink',{entry:e.id,reason:why},t('Gelöst.','Undone.'))));
  return row(p,[own(el(p,'strong',e.note||e.category)),line(p,'small',[{own:displayDate(e.date)},x.outside?t('Zählt nicht mit','Not counted'):{own:[...new Set(x.parts.map(q=>potName(c,q.pot)))].slice(0,3).join(', ')+(new Set(x.parts.map(q=>q.pot)).size>3?' …':'')},x.held?t('Im Anfangsstand enthalten','Part of the opening balance'):''])],[amount(p,e.direction==='income'?e.amount:-e.amount),more(p,t,e.note||e.category,[x.outside?null:b,u])])})));
 if(d.moves.length)tools.append(fold(p,t('Umbuchungen','Transfers')+' · '+d.moves.length,false,...d.moves.map(x=>row(p,[own(el(p,'strong',potName(c,x.from)+' → '+potName(c,x.to))),line(p,'small',[{own:displayDate(x.date)},x.note?{own:x.note}:''])],[amount(p,x.amount),more(p,t,potName(c,x.from),[removeButton(p,t('Zurücknehmen','Take Back'),()=>undo(c,x.date.slice(0,7),t('Diese Umbuchung zurücknehmen?','Take this transfer back?'),why=>save(c,'unmove',{id:x.id,reason:why},t('Zurückgenommen.','Taken back.'))))])]))));
 const states=[...k.statements,{...d.start,first:true}];tools.append(fold(p,t('Eingetragene Kontostände','Entered Balances')+' · '+states.length,false,...states.map(x=>row(p,[own(el(p,'strong',displayDate(x.date))),x.first?el(p,'small',t('Stichtag','First day')):x.expected===x.balance?el(p,'small',t('Passte zu den Buchungen','Matched the bookings'),'acc-ok'):line(p,'small',[t('Abweichung zu den Buchungen','Difference to the bookings')+': '+money(p,x.balance-x.expected)],'acc-bad')],[amount(p,x.balance)]))));
 if(d.buffer.rows.length)tools.append(fold(p,t('Bestätigter Puffer','Confirmed Buffer'),false,...d.buffer.rows.map(x=>row(p,[own(el(p,'strong',displayDate(x.date)))],[amount(p,x.amount),more(p,t,t('Puffer','Buffer'),[removeButton(p,t('Zurücknehmen','Take Back'),async()=>{const why=await p.askDialog(t('Diesen Puffer zurücknehmen? Der Betrag gilt dann wieder als ungeklärt.','Take this buffer back? The amount then counts as unexplained again.'),{title:t('Puffer','Buffer'),input:true,inputLabel:t('Grund der Änderung','Reason for the change'),label:t('Zurücknehmen','Take Back')});if(why&&String(why).trim())save(c,'buffer_delete',{id:x.id,reason:String(why).trim().slice(0,200)})})])]))));
 if(d.log.length)tools.append(fold(p,t('Verlauf der Änderungen','History of Changes'),false,...d.log.map(x=>story(c,x))));view.append(tools);
}
const WHAT={setup:['Haushaltskonto eingerichtet','Household account set up'],person:['Person umbenannt','Person renamed'],leave:['Zahlt nicht mehr ein','No longer pays in'],pot:['Topf umbenannt','Pot renamed'],pot_category:['Topfkategorie geändert','Pot category changed'],cost:['Kosten geändert','Cost changed'],cost_name:['Kosten umbenannt','Cost renamed'],cost_close:['Kosten beendet','Cost ended'],cost_open:['Kosten wieder aufgenommen','Cost resumed'],cost_delete:['Kosten gelöscht','Cost deleted'],opening:['Anfangsbestand berichtigt','Opening balance corrected'],archive:['Topf ins Archiv gelegt','Pot archived'],unarchive:['Topf aus dem Archiv geholt','Pot taken out of the archive'],link:['Zuordnung geändert','Assignment changed'],unlink:['Zuordnung gelöst','Assignment undone'],unmove:['Umbuchung zurückgenommen','Transfer taken back'],statement:['Kontostand eingetragen','Balance entered'],statement_delete:['Kontostand gelöscht','Balance deleted'],buffer:['Puffer bestätigt','Buffer confirmed'],buffer_delete:['Puffer zurückgenommen','Buffer taken back'],close:['Monate abgeschlossen','Months closed'],reopen:['Monate wieder geöffnet','Months reopened']};
function story(c,x){
 const {p,t}=c,value=v=>v===null||v===undefined||v===''?'':typeof v==='number'?money(p,v):typeof v==='string'?/^\d{4}-\d{2}$/.test(v)?displayMonth(v):v:Array.isArray(v)?money(p,sum(v.map(q=>q.amount||0))):'amount' in v?money(p,v.amount):'balance' in v?money(p,v.balance):v.from?displayMonth(v.from):'',a=value(x.old),b=value(x.new);
 return row(p,[el(p,'strong',t(...(WHAT[x.what]||['Geändert','Changed']))),line(p,'small',[{own:displayDate(x.at.slice(0,10))},x.by?{own:x.by}:'',x.name?{own:/^\d{4}-\d{2}-\d{2}$/.test(x.name)?displayDate(x.name):/^\d{4}-\d{2}$/.test(x.name)?displayMonth(x.name):x.name}:'']),a||b?line(p,'small',[a?t('Vorher','Before')+': '+a:'',b?t('Nachher','After')+': '+b:'']):null,x.reason?line(p,'small',[{own:'„'+x.reason+'“'}]):null]);
}
function peopleScreen(c){
 const {p,t,r}=c,box=el(p,'section',null,'care-editor');box.append(el(p,'h2',t('Wer einzahlt','Who Pays In')));
 for(const x of r.data.people)box.append(row(p,[own(el(p,'strong',x.name)),line(p,'small',[x.mine?t('Das bist du','This is you'):'',x.until?t('Zahlt nicht mehr ein seit','No longer pays in since')+': '+displayMonth(x.until):''])],[more(p,t,x.name,[menu(p,t('Bearbeiten','Edit'),'edit',()=>c.show('person',{id:x.id,name:x.name,mine:x.mine})),x.until||r.data.people.filter(y=>!y.until).length<2?null:menu(p,t('Zahlt nicht mehr ein','No Longer Pays In'),'clock',()=>c.show('leave',{id:x.id,from:now(c)<r.data.start.plan_from?r.data.start.plan_from:now(c),takes_over:r.data.people.find(y=>y.id!==x.id&&!y.until)?.id||'',reason:''}))])]));
 box.append(foot(p,button(p,t('Zurück','Back'),()=>{c.done();p.render()}),button(p,t('Person hinzufügen','Add a Person'),()=>c.show('person',{id:uid(),name:'',mine:false}),'active')));return box;
}

const inner=flatPage({id:'account',title:['Haushaltskonto','Household Account'],parts:[['month',['Übersicht','Overview']],['plan',['Kostenplan','Cost Plan']],['pots',['Rücklagen','Savings Pots']],['check',['Abgleich','Bank Check']]],
 fresh:()=>({book:'',data:null,revision:0,year:0,pot:'',which:'actual',last:false,contracts:[],templates:[]}),
 head:c=>{
  const {p,t,r}=c,d=r.data;
  if(!d){const n=el(p,'section',null,'care-empty');n.append(el(p,'h2',t('Haushaltskonto','Household Account')),Object.assign(el(p,'p',r.failed||t('Lädt …','Loading …')),{role:'status'}));if(r.failed)n.append(button(p,t('Erneut versuchen','Try Again'),()=>load(c)));return {empty:n}}
  if(!d.ready){const start=button(p,t('Einrichten','Set Up'),()=>openSetup(c),'active');start.dataset.accSetup='';const n=emptyBox(p,t('Was liegt wofür auf dem Konto?','What Is the Money on the Account For?'),t('Legt einmal fest, was von eurem gemeinsamen Konto bezahlt wird und wer wie viel dazugibt. Alltagshub zeigt euch dann, wofür das Geld gedacht ist und ob es für die nächste Rechnung reicht.','Decide once what is paid from your shared account and who gives how much. Alltagshub then shows what the money is meant for and whether it covers the next bill.'),start);n.append(hint(p,t('Ihr braucht nur den Kontostand und eure festen Kosten. Überwiesen wird dabei nichts.','All you need is the account balance and your fixed costs. Nothing is transferred by this.')));return {empty:n}}
  const key=now(c)<d.start.plan_from?d.start.plan_from:now(c),add={month:d.month_overview?.open?(r.owner?[t('Jetzt einzahlen','Pay In Now'),()=>openBatchPay(c)]:[t('Einzahlung eintragen','Record a Contribution'),()=>openPay(c,d.me||d.people.find(x=>!x.until)?.id,d.month_overview.month)]):null,plan:[t('+ Kosten','+ Cost'),()=>c.show('cost',costDraft(d.people.filter(x=>!x.until),null,{from:key}))],pots:[t('+ Topf','+ Pot'),()=>c.show('pot',{id:uid(),name:'',category:'',edit:false})],check:[t('+ Einzahlung','+ Contribution'),()=>openPay(c,d.me||d.people.find(x=>!x.until)?.id,d.month_overview.month)]}[r.part];
  return {add:r.pot&&r.part==='pots'?null:add,more:[button(p,t('Wer einzahlt','Who Pays In'),()=>c.show('people')),button(p,t('Was dir bleibt','What You Have Left'),()=>c.show('income',{monthly:typed(d.income?.monthly),extra:typed(d.income?.extra?.[now(c)])})),button(p,t('Monate abschließen','Close Months'),()=>c.show('close',{month:d.closed_until,reason:''})),r.owner?button(p,t('Haushaltskonto löschen','Delete Household Account'),async()=>{if(await p.confirmDialog(t('Haushaltskonto mit Kostenplan, Töpfen und Verlauf löschen? Die Buchungen im Finanzbuch bleiben. Vorher kannst du das Finanzbuch sichern.','Delete the household account with its cost plan, pots and history? The bookings in the finance book stay. You can back up the finance book first.')))save(c,'remove',{confirmation:'DELETE'},t('Gelöscht.','Deleted.'),()=>{r.pot='';r.part='plan'})},'danger'):null]};
 },
 views:{month:monthView,plan,pots,check},
 forms:{batchPay:batchPayForm,setup:setupForm,cost:costForm,confirm:confirmForm,leave:leaveForm,end:endForm,pay:payForm,spend:spendForm,link:linkForm,pot:potForm,opening:openingForm,move:moveForm,statement:statementForm,close:closeForm,people:peopleScreen,person:personForm,income:incomeForm}});
/** The page keeps its own record. It is read when it opens and whenever the finance book has moved on without it. */
export const page={...inner,
 render(p,t,main){
  const got=this.record(p);if(got.book!==p.accountBook||p.accountRequest){const req=p.accountRequest||{};delete p.accountRequest;Object.assign(got,{seq:(got.seq||0)+1,loading:false,book:p.accountBook,data:null,pot:'',period:req.month||'',year:Number(req.month?.slice(0,4))||0,part:req.part||'month',balanceMode:'account',screen:'',form:null,dirty:false,failed:'',skip:null,ownSum:'',all:false})}
  inner.render(p,t,main);const c={p,t,r:got};if(!got.data&&!got.loading&&!got.failed)load(c);else if(got.data&&!got.loading&&!got.screen&&p.privateRecord?.id===got.book&&p.privateRecord.revision>got.revision)load(c);
 },
 place:p=>{const r=page.record(p);return inner.place(p)+'|'+(r.pot||'')+'|'+(r.form?.step??'')+(r.form?.cost?'c':'')}
};

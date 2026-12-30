// The forms of the household account: a cost with its people, dates and pots, payments in and out, transfers between
// pots, the balance of the bank, and the first setup in four steps.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.7';
import {fields,fold,foot,hint,more,problem,row,section} from './page-kit.js?v=0.93.0-beta.7';
import {menu,moneyLabel,removeButton} from './flat-parts.js?v=0.93.0-beta.7';
import {ownChoices} from './flat-cards.js?v=0.93.0-beta.7';
import {BUFFER,addMonths,amount,cents,displayDate,displayMonth,label,line,load,money,monthName,monthOptions,named,own,person,potName,potOptions,save,sayProblem,spread,sum,tryOut,typed,uid} from './account-parts.js?v=0.93.0-beta.7';

const MONEY={inputMode:'decimal',autocomplete:'off',placeholder:'0,00'},MONTHS=[1,2,3,4,5,6,7,8,9,10,11,12];
const now=c=>c.r.data.today.slice(0,7);
const choose=(k,key,options,again=false,at,tag)=>ownChoices(k.select(key,options,again,at,tag));
/** Asked for only when something in the past or in a closed month changes. */
function reasonField(c,k,past){
 const {t,r}=c;return past||['reason','closed'].includes(r.problem)?k.field(t('Grund der Änderung','Reason for the change'),k.input('reason','text',{maxLength:200,placeholder:t('Zum Beispiel: Rate vergessen','For example: forgot an instalment')}),t('Er steht später im Verlauf neben dem alten und dem neuen Wert.','It is kept in the history next to the old and the new value.')):null;
}

// ---- one cost ------------------------------------------------------------------------------------------------------------
export function costDraft(people,x=null,over={}){
 const v=x?.versions?.at(-1);
 if(!v)return {id:uid(),edit:false,name:'',category:'',kind:'month',amount:'',use:'due',due:MONTHS.map(m=>({month:m,day:'',amount:'',year:'',pot:''})),day:'',single:false,mode:people.length>1?'equal':'one',who:people.map(y=>y.id),shares:{},pots:[{pot:'new',amount:''}],reason:'',...over};
 const same=new Set(v.due.map(d=>d.day)).size===1,plain=v.use==='due'&&plainDue(v);
 return {id:x.id,edit:true,name:x.name,category:x.category,kind:v.kind,amount:typed(v.amount),use:v.use,due:v.due.map(d=>({month:d.month,day:same?'':d.day||'',amount:plain?'':typed(d.amount),year:d.year||'',pot:d.pot})),day:same?v.due[0]?.day||'':'',single:v.due.some(d=>d.year),mode:v.mode,who:Object.keys(v.shares),
  shares:Object.fromEntries(Object.entries(v.shares).map(([k,n])=>[k,['fixed','percent'].includes(v.mode)?typed(n):''])),pots:Object.entries(v.pots).map(([pot,n],i,all)=>({pot,amount:all.length>1?typed(n):''})),reason:'',...over};
}
const evenly=(total,n)=>Array.from({length:n},(_,i)=>Math.floor(total/n)+(i<total%n?1:0));
const yearly=(kind,n)=>kind==='year'?n:n*12;
function plainDue(v){const parts=evenly(yearly(v.kind,v.amount),v.due.length);return v.due.every((d,i)=>d.amount===parts[i]&&!d.year&&!d.pot)}
/** The form as the server wants it. Throws {code} when something is missing. */
export function costValue(d,pots){
 const bad=code=>{throw {code:'account_'+code}},total=cents(d.amount);if(!d.name.trim())throw {text:['Bitte eintragen, wofür das Geld ist.','Please say what the money is for.']};
 if(total===undefined||total===null)bad('amount');if(!total)bad('zero');if(!d.who.length)bad('people');
 const shares=Object.fromEntries(d.who.map(id=>[id,1]));if(['fixed','percent'].includes(d.mode))for(const id of d.who){const n=cents(d.shares[id]);if(n===undefined||n===null)bad('shares');shares[id]=n}
 if(d.mode==='fixed'&&sum(Object.values(shares))!==total||d.mode==='percent'&&sum(Object.values(shares))!==10000)bad('shares');
 const fresh=[],split={};
 for(const x of d.pots){let id=x.pot;if(id==='new'){const known=pots.find(y=>y.name.toLowerCase()===d.name.trim().toLowerCase());id=known?.id||uid();if(!known)fresh.push({id,name:d.name.trim()})}if(!id)bad('pot');const n=d.pots.length>1?cents(x.amount):1;if(!n)bad('pots');split[id]=(split[id]||0)+n}
 const parts=evenly(yearly(d.kind,total),d.due.length),due=d.use!=='due'?[]:d.due.map((x,i)=>{const n=cents(x.amount);if(n===null||n===0)bad('due_amount');return {month:Number(x.month),day:Number(x.day||d.day||0),year:d.single?Number(x.year)||0:0,amount:n??parts[i],pot:split[x.pot]?x.pot:''}});
 if(d.use==='due'&&!due.length)bad('due');
 return {id:d.id,name:d.name.trim(),category:d.category.trim(),kind:d.kind,amount:total,mode:d.mode,shares,use:d.use,due,pots:split,new_pots:fresh,...(d.from?{from:d.from}:{}),...(d.reason?.trim()?{reason:d.reason.trim()}:{})};
}
/** Fields of a cost. Used on its own and inside the first setup. */
function costFields(c,k,d,people,pots,potChoices){
 const {p,t}=c,out=[],total=()=>cents(d.amount)||0,say=el(p,'p','','care-hint acc-say');say.setAttribute('role','status');
 const money_=k.input('amount','text',MONEY);
 out.push(k.part('',k.grid(k.field(t('Wofür?','What for?'),k.input('name','text',{maxLength:80,autocomplete:'off',placeholder:t('Zum Beispiel Kfz-Versicherung','For example car insurance')})),k.field(moneyLabel(t,t('Betrag','Amount')),money_)),
  k.chips(t('Der Betrag gilt für','The amount is for'),[['month',t('Einen Monat','One month')],['year',t('Ein ganzes Jahr','A whole year')]],v=>d.kind===v,v=>{d.kind=v}),say));
 // dates
 const dates=[k.chips(t('Wann geht das Geld ab?','When does the money leave?'),[['due',t('In festen Monaten','In fixed months')],['flex',t('Laufend, zum Beispiel Essen','All the time, for example food')],['reserve',t('Nur zurücklegen','Just put aside')]],v=>d.use===v,v=>{d.use=v})];
 if(d.use==='due'){
  const has=m=>d.due.some(x=>Number(x.month)===m),blank=m=>({month:m,day:'',amount:'',year:'',pot:''});
  dates.push(k.chips(t('In welchen Monaten?','In which months?'),MONTHS.map(m=>[m,monthName(m,'short')]),has,m=>{d.due=has(m)?d.due.filter(x=>Number(x.month)!==m):[...d.due,blank(m)].sort((a,b)=>a.month-b.month)}));
  const all=button(p,d.due.length===12?t('Keinen Monat auswählen','Clear All Months'):t('Jeden Monat auswählen','Select Every Month'),()=>{d.due=d.due.length===12?[]:MONTHS.map(m=>d.due.find(x=>Number(x.month)===m)||blank(m));k.touch();p.render()});all.dataset.accAll='';dates.push(foot(p,all));
  dates.push(k.grid(k.field(t('Am wievielten? (freiwillig)','On which day? (optional)'),k.input('day','number',{min:1,max:31,step:1,inputMode:'numeric'}))));
  if(d.due.length){
   const parts=evenly(yearly(d.kind,total()),d.due.length),own_=d.due.some(x=>x.amount||x.day)||d.single;
   dates.push(fold(p,t('Beträge und Tage einzeln eintragen','Enter Amounts and Days One by One'),own_,hint(p,t('Leer heißt: gleichmäßig verteilt.','Empty means: spread evenly.')),
    ...d.due.map((x,i)=>{const g=el(p,'fieldset',null,'acc-date'),l=own(el(p,'legend',monthName(Number(x.month))));g.append(l,k.grid(k.field(moneyLabel(t,t('Betrag','Amount')),k.input('amount','text',{...MONEY,placeholder:typed(parts[i])||'0,00'},x,'-due'+i)),k.field(t('Tag','Day'),k.input('day','number',{min:1,max:31,step:1,inputMode:'numeric',placeholder:String(d.day||'')},x,'-due'+i)),d.single?k.field(t('Jahr','Year'),k.input('year','number',{min:2000,max:2200,step:1,inputMode:'numeric'},x,'-due'+i)):null));return g}),
    k.toggle('single',t('Nur in einem bestimmten Jahr','Only in one particular year'),'',true)));
  }
 }else dates.push(hint(p,d.use==='flex'?t('Wie eine Monatskasse: Es kommt jeden Monat Geld dazu und wird nach und nach ausgegeben.','Like a monthly purse: money comes in every month and is spent bit by bit.'):t('Der Topf wächst jeden Monat, ohne dass eine Rechnung feststeht.','The pot grows every month without a fixed bill.')));
 out.push(k.part(t('Wann geht das Geld ab?','When does the money leave?'),...dates));
 // people
 const one=d.mode==='one',who=[k.chips(t('Wie wird geteilt?','How is it split?'),[['equal',t('Gleich teilen','Equal shares')],['one',t('Eine Person','One person')],['fixed',t('Feste Beträge','Fixed amounts')],['percent',t('In Prozent','In percent')]],v=>d.mode===v,v=>{d.mode=v;if(v==='one')d.who=d.who.slice(0,1);else if(d.who.length<2)d.who=people.map(x=>x.id)}),
  ownChoices(k.chips(t('Wer zahlt ein?','Who pays in?'),people.map(x=>[x.id,x.name]),v=>d.who.includes(v),v=>{d.who=one?[v]:d.who.includes(v)?d.who.filter(x=>x!==v):[...d.who,v]}))];
 if(['fixed','percent'].includes(d.mode)){
  const info=el(p,'p','','care-hint');info.setAttribute('role','status');
  const tell=()=>{const given=sum(d.who.map(id=>cents(d.shares[id])||0)),goal=d.mode==='percent'?10000:total(),left=goal-given;info.textContent=left===0?t('Geht genau auf.','Adds up exactly.'):(left>0?t('Noch zu verteilen: ','Still to be assigned: '):t('Zu viel verteilt: ','Too much assigned: '))+(d.mode==='percent'?typed(Math.abs(left))+' %':money(p,Math.abs(left)))};
  who.push(k.grid(d.who.map(id=>{const f=k.field(people.find(x=>x.id===id)?.name||'?',k.input(id,'text',{...MONEY,placeholder:d.mode==='percent'?'50':'0,00'},d.shares,'-share'));own(f);f.querySelector('input').addEventListener('input',tell);return f})),info);money_.addEventListener('input',tell);tell();
 }
 out.push(k.part(t('Wer zahlt ein?','Who pays in?'),...who));
 // pots
 const potRows=d.pots.map((x,i)=>k.grid(k.field(d.pots.length>1?t('Topf','Pot')+' '+(i+1):t('Topf','Pot'),(()=>{const s=k.select('pot',[['new',t('Neuer Topf mit diesem Namen','New pot with this name')],...potChoices],false,x,'-pot'+i);for(const o of s.options)if(o.value!=='new')own(o);return s})()),d.pots.length>1?k.field(moneyLabel(t,t('Davon','Of which')),k.input('amount','text',MONEY,x,'-pot'+i)):null));
 const add=button(p,t('Auf mehrere Töpfe verteilen','Spread Over Several Pots'),()=>{d.pots.push({pot:'',amount:''});k.touch();p.render()}),less=d.pots.length>1?button(p,t('Letzten Topf entfernen','Remove Last Pot'),()=>{d.pots.pop();k.touch();p.render()}):null;add.dataset.accPotAdd='';
 out.push(k.part(t('In welchen Topf?','Which pot?'),hint(p,t('Ein Topf zeigt, wofür das Geld auf dem Konto gedacht ist. Mehrere Kosten dürfen denselben Topf nutzen.','A pot shows what the money on the account is meant for. Several costs may use the same pot.')),...potRows,foot(p,add,less)));
 out.push(fold(p,t('Kategorie','Category'),!!d.category,k.field(t('Kategorie (freiwillig)','Category (optional)'),k.input('category','text',{maxLength:80,placeholder:t('Zum Beispiel Auto','For example car')}))));
 const speak=()=>{const n=total();if(!n){say.textContent='';return}say.replaceChildren(...line(p,'span',d.kind==='year'?[t('Im Monat','A month')+': '+money(p,spread(n,12)),t('im Januar','in January')+': '+money(p,spread(n,1))].slice(0,spread(n,12)===spread(n,1)?1:2):[t('Im Jahr','A year')+': '+money(p,n*12)]).childNodes)};money_.addEventListener('input',speak);speak();
 return out;
}
const failed=(c,e)=>c.fail(e?.text?c.t(...e.text):sayProblem(c.t,e));
export function costForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),people=r.data.people.filter(x=>!x.until||d.who.includes(x.id)),first=r.data.start.plan_from,past=d.edit&&d.from<now(c);
 const since=k.part(d.edit?t('Ab wann gilt das?','From when on?'):t('Ab wann wird eingezahlt?','From when on do you pay in?'),k.grid(k.field(t('Gültig ab','Valid from'),choose(k,'from',monthOptions(first,Math.max(36,(Number(now(c).slice(0,4))-Number(first.slice(0,4))+3)*12)),true))),d.edit?hint(p,t('Die Monate davor bleiben, wie sie waren.','The months before stay as they were.')):null,reasonField(c,k,past));
 return c.editor(d.edit?t('Kosten ändern','Change a Cost'):t('Kosten hinzufügen','Add a Cost'),[...costFields(c,k,d,people,r.data.pots,potOptions(c,false)),since],async()=>{
  let value;try{value=costValue(d,r.data.pots)}catch(e){return failed(c,e)}
  const seen=await tryOut(c,{action:'cost',...value});if(seen)c.show('confirm',{action:'cost',value,seen,back:['cost',d],title:value.name});r.dirty=true;
 },{saveName:t('Vorschau ansehen','See Preview')});
}
/** What changes per person and month. Nothing is saved before this is confirmed. */
export function confirmForm(c){
 const {p,t,r}=c,d=r.form,seen=d.seen,box=el(p,'section',null,'care-editor'),who=x=>r.data.people.find(y=>y.id===x)?.name||'?';
 box.append(el(p,'h2',t('Das ändert sich','What Will Change')),own(el(p,'p',d.title,'acc-sub')));
 const list=el(p,'div',null,'acc-compare');
 for(const x of seen.people){const m=seen.months[0],a=m.before[x.id]||0,b=m.after[x.id]||0,copy=own(el(p,'strong',who(x.id)));list.append(row(p,[copy,line(p,'small',[t('Bisher','Until now')+': '+money(p,a),t('In zwölf Monaten','In twelve months')+': '+money(p,x.after)])],[line(p,'span',[t('Künftig','From now on')+': '+money(p,b)],'acc-new')]))}
 if(!seen.people.length)list.append(hint(p,t('An den Beiträgen ändert sich nichts.','Nothing changes for the contributions.')));
 box.append(list,fold(p,t('Monat für Monat','Month by Month'),false,...seen.months.map(m=>row(p,[own(el(p,'strong',displayMonth(m.month))),line(p,'small',seen.people.map(x=>named(p,who(x.id),m.after[x.id]||0)))],[amount(p,sum(Object.values(m.after)))]))));
 for(const x of seen.hints){const n=el(p,'p',null,'care-note acc-warn');if(x.kind==='short')n.append(el(p,'span',t('Reicht nicht','Not enough')),': ',own(el(p,'span',x.name+', '+displayMonth(x.month))));else n.append(line(p,'span',[t('In den ersten zwölf Monaten kommt etwas anderes zusammen, als abgeht','In the first twelve months, what comes in differs from what goes out'),t('Eingezahlt','Paid in')+': '+money(p,x.in),t('Abgebucht','Leaves')+': '+money(p,x.out)]));box.append(n)}
 const back=button(p,t('Zurück zur Eingabe','Back to the Form'),()=>{const [screen,form]=d.back;c.show(screen,form);r.dirty=true}),go=button(p,t('Übernehmen','Apply'),()=>save(c,d.action,d.value),'active');go.dataset.accApply='';
 box.append(...problem(p,r.error),foot(p,back,go));return box;
}
export function leaveForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),others=r.data.people.filter(x=>x.id!==d.id&&!x.until),first=r.data.start.plan_from;
 return c.editor(t('Zahlt nicht mehr ein','No Longer Pays In'),[own(el(p,'p',person(c,d.id),'acc-sub')),hint(p,t('Was bisher eingezahlt wurde, bleibt sichtbar. Ab dem gewählten Monat teilen sich die anderen die Kosten.','Everything paid in so far stays visible. From the chosen month on the others share the costs.')),
  k.grid(k.field(t('Ab','From'),choose(k,'from',monthOptions(first,60),true)),k.field(t('Übernimmt, was diese Person allein zahlt','Takes over what this person pays alone'),choose(k,'takes_over',others.map(x=>[x.id,x.name])))),reasonField(c,k,d.from<now(c))].filter(Boolean),async()=>{const value={id:d.id,from:d.from,takes_over:d.takes_over,reason:d.reason};const seen=await tryOut(c,{action:'leave',...value});if(seen){c.show('confirm',{action:'leave',value,seen,back:['leave',d],title:person(c,d.id)});r.dirty=true}},{saveName:t('Vorschau ansehen','See Preview')});
}
export function endForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit();
 return c.editor(t('Kosten beenden','End a Cost'),[own(el(p,'p',d.name,'acc-sub')),hint(p,t('Ab diesem Monat wird nichts mehr eingeplant. Zahlungen, Töpfe und frühere Monate bleiben.','From this month on nothing is planned any more. Payments, pots and earlier months stay.')),k.grid(k.field(t('Ab','From'),choose(k,'from',monthOptions(r.data.start.plan_from,60),true))),reasonField(c,k,d.from<now(c))].filter(Boolean),()=>save(c,'cost_close',{id:d.id,from:d.from,reason:d.reason},t('Beendet.','Ended.')),{saveName:t('Beenden','End')});
}

// ---- payments ------------------------------------------------------------------------------------------------------------
const matches=(c,direction,n)=>n?c.r.data.check.free.filter(x=>x.direction===direction&&x.rest===(direction==='income'?n:-n)):[];
/** The bank may already know this payment. Then it is taken instead of being entered twice. */
function known(c,direction,field,take){
 const {p,t,r}=c,box=el(p,'div',null,'care-note acc-known'),show=()=>{const list=matches(c,direction,cents(r.form?.amount)).slice(0,3);box.hidden=!list.length;box.replaceChildren();if(!list.length)return;box.append(el(p,'strong',t('Diese Buchung gibt es schon im Finanzbuch','This booking is already in your finance book')));
 for(const x of list){const b=button(p,t('Diese nehmen','Use This One'),()=>take(x));b.dataset.accTake=x.id;box.append(row(p,[own(el(p,'span',x.note||x.category)),el(p,'small',displayDate(x.date))],[b]))}};field.addEventListener('input',show);show();return box;
}
export async function openPay(c,id,month=now(c)){
 const got=await load(c,{open:{person:id,month}}).catch(()=>null),n=sum(Object.values(got?.open||{}));
 c.show('pay',{person:id,month,amount:typed(n)||'',open:got?.open||{},date:c.r.data.today,note:'',reason:''});
}
export function payForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),first=r.data.start.plan_from,people=r.data.people,paid=k.input('amount','text',MONEY);
 const again=async()=>{const got=await load(c,{open:{person:d.person,month:d.month}}).catch(()=>null);if(r.form!==d)return;d.open=got?.open||{};d.amount=typed(sum(Object.values(d.open)))||'';p.render()};
 const who=choose(k,'person',people.map(x=>[x.id,x.name]),true),month=choose(k,'month',monthOptions(first,Math.max(24,(Math.max(Number(d.month.slice(0,4)),Number(now(c).slice(0,4)))-Number(first.slice(0,4))+2)*12)),true);for(const s of [who,month])s.addEventListener('change',again);
 const parts=Object.entries(d.open);
 return c.editor(t('Einzahlung eintragen','Record a Contribution'),[hint(p,t('Hier trägst du ein, dass Geld angekommen ist. Überwiesen wird dabei nichts.','Record here that money has arrived. Nothing is transferred by this.')),
  k.grid(k.field(t('Von','From'),who),k.field(t('Für den Monat','For the month'),month),k.field(moneyLabel(t,t('Betrag','Amount')),paid),k.field(t('Auf dem Konto seit','On the account since'),k.input('date','date',{max:r.data.today}))),
  parts.length?fold(p,t('So verteilt es sich','How It Is Spread'),false,...parts.map(([id,x])=>row(p,[own(el(p,'span',potName(c,id)))],[amount(p,x)]))):hint(p,t('Für diesen Monat ist nichts mehr offen.','Nothing is open any more for this month.')),
  known(c,'income',paid,x=>save(c,'link',{entry:x.id,person:d.person,month:d.month,auto:true},t('Zugeordnet.','Assigned.'))),k.field(t('Notiz','Note'),k.input('note','text',{maxLength:200})),reasonField(c,k,false)],()=>{
   const n=cents(d.amount);if(!n)return failed(c,{code:'amount'});if(!parts.length)return failed(c,{code:'nothing_due'});
   save(c,'book',{id:d.key??=uid(),direction:'income',amount:n,date:d.date,category:t('Haushaltsbeitrag','Household contribution'),note:d.note.trim(),person:d.person,month:d.month,auto:true,reason:d.reason},t('Eingetragen.','Recorded.'));
  },{saveName:t('Eintragen','Record')});
}
/** One review for all contributions. Nothing is booked before the owner confirms the actual receipts. */
export function openBatchPay(c){
 const m=c.r.data.month_overview;
 if(!m||!m.open)return;
 c.show('batchPay',{month:m.month,reason:'',rows:m.people.filter(x=>x.open>0).map(x=>({person:x.id,limit:x.open,amount:typed(x.open),date:c.r.data.today,key:uid(),selected:false,entry:''}))});
}
export function batchPayForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),out=[own(el(p,'strong',displayMonth(d.month))),hint(p,t('Wähle nur Einzahlungen aus, die schon auf dem Konto angekommen sind. Es wird kein Geld überwiesen.','Select only contributions that have already reached the account. No money is transferred.'))];
 if(d.rows.length>1)out.push(button(p,t('Alle auswählen','Select All'),()=>{for(const x of d.rows)x.selected=true;p.render()}));
 for(const [i,x] of d.rows.entries()){
  const opts=r.data.check.free.filter(y=>y.direction==='income'&&y.date<=r.data.today&&y.rest===y.amount&&y.amount<=x.limit&&!r.data.linked.some(z=>z.entry.id===y.id));
  const select=choose(k,'entry',[['',t('Neue Buchung','New Booking')],...opts.map(y=>[y.id,displayDate(y.date)+' · '+money(p,y.amount)+' · '+(y.note||y.category)])],false,x,'-batch'+i);
  select.addEventListener('change',()=>{const y=opts.find(y=>y.id===x.entry);if(y){x.amount=typed(y.amount);x.date=y.date}p.render()});
  const amountInput=k.input('amount','text',MONEY,x,'-batch'+i),dayInput=k.input('date','date',{max:r.data.today},x,'-batch'+i);
  amountInput.disabled=dayInput.disabled=!!x.entry;
  const selection=k.toggle('selected',person(c,x.person),'',false,x);
  out.push(k.part('',...selection,line(p,'small',[t('Offen','Outstanding')+': '+money(p,x.limit)]),k.grid(k.field(t('Betrag','Amount'),amountInput),k.field(t('Auf dem Konto seit','On the account since'),dayInput)),opts.length?k.field(t('Vorhandene Buchung verwenden','Use an existing booking'),select):null));
 }
 out.push(reasonField(c,k,false));
 return c.editor(t('Einzahlungen prüfen','Review Contributions'),out,async()=>{
  if(p.busy)return;const chosen=d.rows.filter(x=>x.selected);
  if(!chosen.length)return c.fail(t('Bitte wähle mindestens eine eingegangene Einzahlung.','Select at least one contribution received.'));
  if(chosen.some(x=>!cents(x.amount)||cents(x.amount)>x.limit||!x.date))return failed(c,{code:'amount'});
  const selectedIds=chosen.filter(x=>x.entry).map(x=>x.entry);
  if(new Set(selectedIds).size!==selectedIds.length)return c.fail(t('Eine vorhandene Buchung darf nur einmal verwendet werden.','An existing booking can only be used once.'));
  if(!await p.confirmDialog(t('Sind diese Einzahlungen tatsächlich angekommen?','Have these contributions actually arrived?')+' '+money(p,sum(chosen.map(x=>cents(x.amount))))))return;
  await save(c,'book_contributions',{confirmation:'RECEIVED',month:d.month,category:t('Haushaltsbeitrag','Household contribution'),reason:d.reason,rows:chosen.map(x=>({id:x.key,person:x.person,amount:cents(x.amount),date:x.date,...(x.entry?{entry:x.entry}:{})}))},t('Einzahlungen eingetragen.','Contributions recorded.'));
 },{saveName:t('Als eingegangen buchen','Record as Received')});
}
export function openSpend(c,pot='',x=null){const due=x||c.r.data.pots.find(y=>y.id===pot)?.due;const near=due&&due.month<=now(c);c.show('spend',{pot:pot||potOptions(c,false)[0]?.[0]||'',amount:near?typed(due.amount):'',date:c.r.data.today,note:'',cost:near?due.cost:'',month:near?due.month:'',reason:''})}
export function spendForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),paid=k.input('amount','text',MONEY);
 return c.editor(t('Ausgabe eintragen','Record an Expense'),[k.grid(k.field(t('Aus dem Topf','From the pot'),choose(k,'pot',potOptions(c),true)),k.field(moneyLabel(t,t('Betrag','Amount')),paid),k.field(t('Abgebucht am','Left the account on'),k.input('date','date',{max:r.data.today})),k.field(t('Notiz','Note'),k.input('note','text',{maxLength:200,placeholder:t('Zum Beispiel Rechnung Februar','For example bill for February')}))),
  known(c,'expense',paid,x=>save(c,'link',{entry:x.id,parts:[{pot:d.pot,amount:-x.rest,kind:'payment',cost:d.cost,month:d.month||x.date.slice(0,7)}]},t('Zugeordnet.','Assigned.'))),reasonField(c,k,false)],()=>{const n=cents(d.amount);if(!n)return failed(c,{code:'amount'});save(c,'book',{id:d.key??=uid(),direction:'expense',amount:n,date:d.date,category:potName(c,d.pot).slice(0,80),note:d.note.trim(),parts:[{pot:d.pot,amount:n,kind:'payment',cost:d.cost,month:d.month||d.date.slice(0,7)}],reason:d.reason},t('Eingetragen.','Recorded.'))},{saveName:t('Eintragen','Record')});
}
export function openLink(c,x,old=null){
 const n=Math.abs(x.rest??x.amount),kinds=[...new Set((old||[]).map(y=>y.kind))],idea=x.idea;
 c.show('link',{entry:x,replace:!!old,kind:kinds.length===1?kinds[0]:idea?.kind||(x.direction==='income'?'contribution':'payment'),person:old?.[0]?.person||idea?.person||c.r.data.people[0]?.id||'',month:old?.[0]?.month||idea?.month||x.date.slice(0,7),cost:idea?.cost||old?.[0]?.cost||'',parts:old?.length?old.map(y=>({pot:y.pot,amount:typed(y.amount)})):[{pot:idea?.pot||'',amount:typed(n)}],planned:'',reason:''});
}
export function linkForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),x=d.entry,income=x.direction==='income',byPerson=['contribution','chargeback'].includes(d.kind),whole=x.amount;
 const kinds=income?[['contribution',t('Beitrag','Contribution')],['refund',t('Erstattung','Refund')],['other',t('Etwas anderes','Something else')]]:[['payment',t('Rechnung oder Einkauf','Bill or purchase')],['chargeback',t('Zurückgebuchter Beitrag','Returned contribution')]];
 const out=[row(p,[own(el(p,'strong',x.note||x.category)),el(p,'small',displayDate(x.date))],[amount(p,income?x.amount:-x.amount)]),k.part(t('Was ist das?','What is this?'),k.chips(t('Was ist das?','What is this?'),kinds,v=>d.kind===v,v=>{d.kind=v}))];
 if(byPerson)out.push(k.grid(k.field(t('Von','From'),choose(k,'person',r.data.people.map(y=>[y.id,y.name]))),k.field(t('Für den Monat','For the month'),choose(k,'month',monthOptions(r.data.start.plan_from<x.date.slice(0,7)?r.data.start.plan_from:x.date.slice(0,7),60)))),hint(p,income?t('Das Geld geht nach eurem Plan in die Töpfe.','The money goes into the pots according to your plan.'):t('Das Geld geht aus denselben Töpfen wieder heraus.','The money leaves the same pots again.')));
 else{
  const info=el(p,'p','','care-hint'),tell=()=>{const left=whole-sum(d.parts.map(y=>cents(y.amount)||0));info.textContent=left===0?t('Geht genau auf.','Adds up exactly.'):(left>0?t('Noch ohne Topf: ','Still without a pot: '):t('Zu viel verteilt: ','Too much assigned: '))+money(p,Math.abs(left))};info.setAttribute('role','status');
  out.push(k.part(t('In welchen Topf?','Which pot?'),...d.parts.map((y,i)=>{const f=k.input('amount','text',MONEY,y,'-part'+i);f.addEventListener('input',tell);const s=choose(k,'pot',[['',t('Bitte wählen','Please choose')],...potOptions(c)],false,y,'-part'+i);return k.grid(k.field(t('Topf','Pot'),s),k.field(moneyLabel(t,t('Betrag','Amount')),f))}),info,foot(p,button(p,t('Weiterer Topf','Another Pot'),()=>{const left=whole-sum(d.parts.map(y=>cents(y.amount)||0));d.parts.push({pot:'',amount:left>0?typed(left):''});k.touch();p.render()}),d.parts.length>1?button(p,t('Letzten Topf entfernen','Remove Last Pot'),()=>{d.parts.pop();k.touch();p.render()}):null)));tell();
 }
 const planned=r.data.planned.filter(y=>y.direction===x.direction);
 if(planned.length&&!d.replace)out.push(fold(p,t('Gehört zu einer geplanten Buchung','Belongs to a Planned Booking'),!!d.planned,k.field(t('Geplante Buchung','Planned booking'),choose(k,'planned',[['',t('Keine','None')],...planned.map(y=>[y.id,displayDate(y.date)+' · '+(y.note||y.category)+' · '+money(p,y.amount)])]),t('Sie verschwindet dann aus der Planung, damit nichts doppelt zählt.','It then leaves your planning, so that nothing counts twice.'))));
 out.push(reasonField(c,k,false));
 return c.editor(t('Buchung zuordnen','Assign a Booking'),out,()=>{
  const base={entry:x.id,...(d.replace?{replace:true}:{}),...(d.planned?{planned:d.planned}:{}),reason:d.reason};if(byPerson)return save(c,'link',{...base,auto:true,person:d.person,month:d.month},t('Zugeordnet.','Assigned.'));
  const parts=d.parts.map(y=>({pot:y.pot,amount:cents(y.amount),kind:d.kind,cost:d.kind==='payment'?d.cost:'',month:d.month}));if(parts.some(y=>!y.pot))return failed(c,{code:'pot'});if(parts.some(y=>!y.amount))return failed(c,{code:'amount'});save(c,'link',{...base,parts},t('Zugeordnet.','Assigned.'));
 },{saveName:t('Zuordnen','Assign')});
}

// ---- pots, transfers, balance ----------------------------------------------------------------------------------------------
export function potForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit();
 return c.editor(d.edit?t('Topf bearbeiten','Edit Pot'):t('Topf hinzufügen','Add a Pot'),[d.edit?null:hint(p,t('Ein neuer Topf ist leer. Geld kommt durch Einzahlungen hinein oder du buchst es aus einem anderen Topf um.','A new pot is empty. Money gets in through contributions, or you move it from another pot.')),k.field(t('Name','Name'),k.input('name','text',{maxLength:80,placeholder:t('Zum Beispiel Urlaub','For example vacation')})),k.field(t('Kategorie','Category'),k.input('category','text',{maxLength:80,placeholder:t('Zum Beispiel Auto','For example car')}),t('Töpfe mit derselben Kategorie werden zusammengezählt.','Pots with the same category are added together.'))],()=>d.name.trim()?save(c,'pot',{id:d.id,name:d.name.trim(),category:d.category?.trim()||''}):c.fail(t('Bitte einen Namen eintragen.','Please enter a name.')));
}
export function openingForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit();
 return c.editor(t('Anfangsbestand berichtigen','Correct the Opening Balance'),[own(el(p,'p',potName(c,d.id),'acc-sub')),hint(p,t('So viel war am Stichtag schon in diesem Topf. Minus ist erlaubt.','This much was in the pot on the first day. Minus is allowed.')),k.grid(k.field(moneyLabel(t,t('Anfangsbestand','Opening balance')),k.input('opening','text',MONEY))),reasonField(c,k,true)],()=>{const n=cents(d.opening,true);return n===undefined||n===null?failed(c,{code:'opening'}):save(c,'opening',{id:d.id,opening:n,reason:d.reason})});
}
export function moveForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit();
 return c.editor(t('Zwischen Töpfen umbuchen','Move Between Pots'),[hint(p,t('Das Geld bleibt auf dem Konto. Es bekommt nur einen anderen Zweck.','The money stays on the account. Only its purpose changes.')),k.grid(k.field(t('Aus','From'),choose(k,'from',potOptions(c))),k.field(t('In','To'),choose(k,'to',potOptions(c))),k.field(moneyLabel(t,t('Betrag','Amount')),k.input('amount','text',MONEY)),k.field(t('Datum','Date'),k.input('date','date',{min:r.data.start.date,max:r.data.today})),k.field(t('Notiz','Note'),k.input('note','text',{maxLength:200}))),reasonField(c,k,false)],()=>{const n=cents(d.amount);if(!n)return failed(c,{code:'amount'});if(d.from===d.to)return c.fail(t('Bitte zwei verschiedene Töpfe wählen.','Please choose two different pots.'));save(c,'move',{id:d.key??=uid(),from:d.from,to:d.to,amount:n,date:d.date,note:d.note.trim(),reason:d.reason},t('Umgebucht.','Moved.'))},{saveName:t('Umbuchen','Move')});
}
async function dayRows(c,d){const day=d.date,got=await load(c,{day}).catch(()=>null);if(c.r.form&&d.date===day){d.rows=got?.on_day||[];d.included=d.rows.map(x=>x.id);c.p.render()}}
function sameDay(c,k,d){
 const {p,t}=c;if(!d.rows?.length)return null;
 return k.part(t('An diesem Tag gebucht','Booked on that day'),hint(p,t('Welche davon stecken schon im Kontostand? So zählt nichts doppelt.','Which of these are already part of the balance? That way nothing counts twice.')),...d.rows.map(x=>{const l=el(p,'label',null,'checkline'),i=el(p,'input');i.type='checkbox';i.checked=d.included.includes(x.id);i.addEventListener('change',e=>{e.stopPropagation();d.included=i.checked?[...d.included,x.id]:d.included.filter(y=>y!==x.id);k.touch()});l.append(i,own(el(p,'span',(x.note||x.category)+' · '+money(p,x.direction==='income'?x.amount:-x.amount))));return l}));
}
export function openStatement(c){const d={date:c.r.data.today,balance:'',included:[],rows:null,reason:''};c.show('statement',d);dayRows(c,d)}
export function statementForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),day=k.input('date','date',{min:r.data.start.date,max:r.data.today});day.addEventListener('change',()=>dayRows(c,d));
 const old=r.data.check.statements.some(x=>x.date===d.date);
 return c.editor(t('Kontostand eintragen','Enter the Account Balance'),[hint(p,t('So, wie ihn deine Bank anzeigt. Er zählt nicht als Einnahme.','Exactly as your bank shows it. It does not count as income.')),k.grid(k.field(t('Kontostand am','Balance on'),day),k.field(moneyLabel(t,t('Kontostand','Account balance')),k.input('balance','text',MONEY))),sameDay(c,k,d),reasonField(c,k,old)],()=>{const n=cents(d.balance,true);if(n===undefined||n===null)return failed(c,{code:'balance'});save(c,'statement',{date:d.date,balance:n,included:d.included,reason:d.reason})});
}
export function closeForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),first=r.data.start.date.slice(0,7),list=monthOptions(first,240).filter(([m])=>m<now(c)).reverse();
 return c.editor(t('Monate abschließen','Close Months'),[hint(p,t('In abgeschlossenen Monaten ändert sich nichts mehr aus Versehen. Mit einem Grund kannst du sie trotzdem berichtigen.','In closed months nothing changes by accident any more. With a reason you can still correct them.')),k.grid(k.field(t('Abgeschlossen bis Ende','Closed until the end of'),choose(k,'month',[['',t('Kein Monat','No month')],...list],true))),reasonField(c,k,d.month<r.data.closed_until)],()=>save(c,'close',{month:d.month,reason:d.reason}));
}
export function personForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),x=r.data.people.find(y=>y.id===d.id);
 return c.editor(x?t('Person bearbeiten','Edit Person'):t('Person hinzufügen','Add a Person'),[k.field(t('Name','Name'),k.input('name','text',{maxLength:60})),!x?.taken||x.mine?k.toggle('mine',t('Das bin ich','This is me'),t('Dann siehst du deinen Beitrag zuerst.','Then your contribution comes first.')):null].flat(),()=>d.name.trim()?save(c,'person',{id:d.id,name:d.name.trim(),...(d.mine!==!!x?.mine?{mine:d.mine}:{})}):c.fail(t('Bitte einen Namen eintragen.','Please enter a name.')));
}
export function incomeForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),has=!!r.data.income;
 const remove=has?removeButton(p,t('Angabe löschen','Delete Entry'),()=>save(c,'income',{monthly:null},t('Gelöscht.','Deleted.'))):null;
 return c.editor(t('Was dir bleibt','What You Have Left'),[hint(p,t('Nur für dich. Niemand sonst sieht dein Einkommen, auch nicht in diesem Finanzbuch.','Only for you. Nobody else sees your income, not even in this finance book.')),k.grid(k.field(moneyLabel(t,t('Dein Einkommen im Monat','Your monthly income')),k.input('monthly','text',MONEY)),k.field(moneyLabel(t,t('Sonderzahlung diesen Monat (freiwillig)','Extra payment this month (optional)')),k.input('extra','text',MONEY)))],()=>{const n=cents(d.monthly),x=cents(d.extra);if(n===undefined||n===null||x===null)return failed(c,{code:'amount'});const extra={...(r.data.income?.extra||{})};if(x)extra[now(c)]=x;else delete extra[now(c)];save(c,'income',{monthly:n,extra})},{remove});
}

// ---- first setup -----------------------------------------------------------------------------------------------------------
export function openSetup(c){
 const {p,r}=c,today=r.data.today,self=p.data?.self_person,people=(p.data?.people||[]).map(x=>({id:uid(),name:x.name,mine:x.id===self,on:x.id===self||(p.data.people.length<=2)}));if(!people.length)people.push({id:uid(),name:p.hass?.user?.name||'',mine:true,on:true});
 const d={step:0,date:today,balance:'',included:[],rows:null,plan_from:Number(today.slice(8))>7?addMonths(today.slice(0,7),1):today.slice(0,7),people,costs:[],pots:[],buffer:'',paste:'',difference:false,cost:null};c.show('setup',d);dayRows(c,d);
}
const parsePots=text=>text.split('\n').map(x=>x.trim()).filter(Boolean).map(s=>{const m=/^(.*?)[\t;]+\s*([^\t;]*)\s*$/.exec(s)||/^(.*?)\s{2,}([-−–]?[\d.,]+\s*\S?)$/.exec(s)||/^(.*\D)\s([-−–]?\d[\d.,]*\s*\S?)$/.exec(s);return {name:(m?m[1]:s).trim().slice(0,80),opening:m?m[2].trim():''}});
const STEP=[['Konto und Personen','Account and People'],['Kosten','Costs'],['Töpfe','Pots'],['Prüfen','Check']];
function fromContract(c,d,x){
 const people=d.people.filter(y=>y.on),every=x.interval||x.frequency,n={monthly:12,quarterly:4,halfyearly:2,yearly:1}[every]||12,start=Number(String(x.next_date||'2027-01-01').slice(5,7)),day=Number(String(x.next_date||'').slice(8,10))||'';
 const months=n===12?MONTHS:Array.from({length:n},(_,i)=>(start-1+i*12/n)%12+1).sort((a,b)=>a-b);
 return costDraft(people,null,{name:x.title,category:x.contract_category||x.category||'',kind:n===12?'month':'year',amount:typed(n===12?x.amount:x.amount*n),due:months.map(m=>({month:m,day:'',amount:'',year:'',pot:''})),day});
}
export function setupForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),people=d.people.filter(x=>x.on&&x.name.trim());
 // One cost inside the setup keeps its own form, so nothing entered before gets lost.
 if(d.cost){
  const kd=fields(p,r,d.cost,c.view),box=el(p,'section',null,'care-editor'),edit=d.costs.some(x=>x.draft===d.cost.source);
  const back=()=>{d.cost=null;r.error='';p.render()},keep=()=>{let value;try{value=costValue(d.cost,d.pots)}catch(e){return failed(c,e)}if(d.costs.some(x=>x.value.id!==value.id&&x.value.name.toLowerCase()===value.name.toLowerCase()))return failed(c,{code:'name'});for(const x of value.new_pots)d.pots.push({id:x.id,name:x.name,opening:''});const entry={value:{...value,new_pots:[]},draft:{...d.cost,pots:Object.entries(value.pots).map(([pot,n])=>({pot,amount:Object.keys(value.pots).length>1?typed(n):''}))}},at=d.costs.findIndex(x=>x.value.id===value.id);if(at<0)d.costs.push(entry);else d.costs[at]=entry;d.cost=null;r.dirty=true;r.error='';p.render()};
  const ok=button(p,t('Übernehmen','Apply'),keep,'active');ok.dataset.accKeep='';box.append(el(p,'h2',edit?t('Kosten ändern','Change a Cost'):t('Kosten hinzufügen','Add a Cost')),...costFields({...c,r},kd,d.cost,people,d.pots,d.pots.map(x=>[x.id,x.name])).filter(Boolean),...problem(p,r.error),foot(p,button(p,t('Zurück','Back'),back),ok));return box;
 }
 const out=[],balance=cents(d.balance,true),open=d.pots.map(x=>cents(x.opening,true)),potSum=sum(open.map(x=>x||0)),buffer=cents(d.buffer,true)||0,left=(balance||0)-potSum-buffer;
 const steps=el(p,'ol',null,'acc-steps');label(steps,t('Schritte','Steps'));STEP.forEach((x,i)=>{const n=el(p,'li',t(...x));if(i===d.step)n.setAttribute('aria-current','step');if(i<d.step)n.className='is-done';steps.append(n)});out.push(steps);
 let next=()=>{d.step++;r.error='';r.dirty=true;p.render();p.shadowRoot.querySelector('.care-editor h2')?.scrollIntoView?.({block:'nearest'})},check=null;
 if(d.step===0){
  const day=k.input('date','date',{max:r.data.today});day.addEventListener('change',()=>{if(d.plan_from<d.date.slice(0,7))d.plan_from=d.date.slice(0,7);dayRows(c,d)});
  out.push(k.part(t('Euer gemeinsames Konto','Your Shared Account'),hint(p,t('Schau in deine Banking-App und trag ein, was an einem Tag auf dem Konto war. Ein früherer Tag geht auch, wenn die Buchungen danach schon im Finanzbuch sind.','Look into your banking app and enter what was on the account on one day. An earlier day works too if the bookings since then are already in your finance book.')),k.grid(k.field(t('Kontostand am','Balance on'),day),k.field(moneyLabel(t,t('Kontostand','Account balance')),k.input('balance','text',MONEY)))),sameDay(c,k,d));
  out.push(k.part(t('Wer zahlt ein?','Who pays in?'),ownChoices(k.chips(t('Wer zahlt ein?','Who pays in?'),d.people.map(x=>[x.id,x.name||'?']),v=>d.people.find(x=>x.id===v).on,v=>{const x=d.people.find(x=>x.id===v);x.on=!x.on})),k.grid(k.field(t('Noch jemand (freiwillig)','Somebody else (optional)'),k.input('extra','text',{maxLength:60}))),foot(p,button(p,t('Person hinzufügen','Add a Person'),()=>{if(!d.extra?.trim())return;d.people.push({id:uid(),name:d.extra.trim(),mine:false,on:true});d.extra='';k.touch();p.render()}))));
  out.push(k.part(t('Ab wann wird eingezahlt?','From when on do you pay in?'),k.grid(k.field(t('Ab','From'),choose(k,'plan_from',monthOptions(d.date.slice(0,7),18)))),hint(p,t('Ist der Beitrag für diesen Monat schon auf dem Konto, nimm den nächsten Monat.','If the contribution for this month is already on the account, choose the next month.'))));
  check=()=>typeof cents(d.balance,true)!=='number'?{code:'balance'}:!people.length?{code:'people'}:null;
 }
 if(d.step===1){
  out.push(hint(p,t('Trag ein, was von diesem Konto bezahlt wird und wer wie viel dazugibt. Du kannst später jederzeit ergänzen.','Enter what is paid from this account and who gives how much. You can add more at any time.')));
  const list=section(p,'');for(const x of d.costs){const v=x.value;const edit=()=>{d.cost={...structuredClone(x.draft),id:v.id};d.cost.source=x.draft;r.error='';p.render()};list.append(row(p,[own(el(p,'strong',v.name)),line(p,'small',[v.kind==='year'?t('Im Jahr','A year'):t('Im Monat','A month'),{own:Object.keys(v.shares).map(id=>d.people.find(y=>y.id===id)?.name).join(', ')}])],[amount(p,v.amount),more(p,t,v.name,[menu(p,t('Bearbeiten','Edit'),'edit',edit),removeButton(p,t('Entfernen','Remove'),()=>{d.costs=d.costs.filter(y=>y!==x);const used=new Set(d.costs.flatMap(y=>Object.keys(y.value.pots)));d.pots=d.pots.filter(y=>used.has(y.id)||y.opening||!v.pots[y.id]);p.render()})])]))}
  const add=button(p,t('Kosten hinzufügen','Add a Cost'),()=>{d.cost=costDraft(people);r.error='';p.render()});add.dataset.accCost='';if(d.costs.length)out.push(list);out.push(foot(p,add));
  const known_=[...r.contracts,...r.templates].filter(x=>!d.costs.some(y=>y.value.name.toLowerCase()===x.title.toLowerCase()));
  if(known_.length)out.push(k.part(t('Aus deinen Verträgen und regelmäßigen Buchungen','From Your Contracts and Recurring Bookings'),hint(p,t('Antippen, prüfen, übernehmen.','Tap, check, apply.')),ownChoices((()=>{const g=el(p,'div',null,'care-chips');for(const x of known_.slice(0,30)){const b=button(p,x.title,()=>{d.cost=fromContract(c,d,x);r.error='';p.render()});b.dataset.accKnown='';g.append(b)}return g})())));
 }
 if(d.step===2){
  out.push(hint(p,t('Wie viel von dem Geld auf dem Konto ist wofür gedacht? Ein Topf darf auch im Minus sein.','How much of the money on the account is meant for what? A pot may also be below zero.')));
  const status=el(p,'p',null,'acc-left'),tell=()=>{const rest=(balance||0)-sum(d.pots.map(x=>cents(x.opening,true)||0))-(cents(d.buffer,true)||0);status.replaceChildren(...line(p,'span',[t('Kontostand','Account balance')+': '+money(p,balance||0),t('Noch ohne Topf','Still without a pot')+': '+money(p,rest)]).childNodes);status.classList.toggle('is-done',rest===0)};status.setAttribute('role','status');
  const list=el(p,'div',null,'acc-pots-edit');d.pots.forEach((x,i)=>{const n=k.input('name','text',{maxLength:80},x,'-p'+i),o=k.input('opening','text',MONEY,x,'-p'+i);label(n,t('Name des Topfs','Name of the pot'));label(o,t('Anfangsbestand','Opening balance'));o.addEventListener('input',()=>{o.removeAttribute('aria-invalid');tell()});const used=d.costs.some(y=>y.value.pots[x.id]),x_=button(p,'×',()=>{d.pots.splice(i,1);k.touch();p.render()});label(x_,t('Topf entfernen','Remove Pot'));x_.disabled=used;if(r.problem==='opening'&&cents(x.opening,true)===undefined)o.setAttribute('aria-invalid','true');const g=el(p,'div',null,'acc-pot-edit');g.append(n,o,x_);list.append(g)});
  const add=button(p,t('Topf hinzufügen','Add a Pot'),()=>{d.pots.push({id:uid(),name:'',opening:''});k.touch();p.render();p.shadowRoot.querySelector('[data-kit="name-p'+(d.pots.length-1)+'"]')?.focus()});add.dataset.accPot='';
  out.push(status,list,foot(p,add),fold(p,t('Mehrere auf einmal einfügen','Paste Several at Once'),false,hint(p,t('Eine Zeile je Topf: Name, dann der Betrag. Du kannst auch zwei Spalten aus einer Tabelle kopieren.','One line per pot: the name, then the amount. You can also copy two columns from a spreadsheet.')),k.field(t('Töpfe und Beträge','Pots and amounts'),k.area('paste',{rows:5,maxLength:20000,placeholder:t('Urlaub; 450,00','Vacation; 450.00')})),foot(p,button(p,t('Einfügen','Paste'),()=>{for(const x of parsePots(d.paste)){const old=d.pots.find(y=>y.name.toLowerCase()===x.name.toLowerCase());if(old)old.opening=x.opening||old.opening;else d.pots.push({id:uid(),...x})}d.paste='';k.touch();p.render()}))),fold(p,t('Puffer','Buffer'),!!d.buffer,k.field(moneyLabel(t,t('Davon ohne festen Zweck','Of which without a fixed purpose')),(()=>{const i=k.input('buffer','text',MONEY);i.addEventListener('input',tell);return i})())));tell();
  check=()=>!d.pots.length?{code:'pots',text:['Bitte mindestens einen Topf anlegen.','Please add at least one pot.']}:d.pots.some(x=>!x.name.trim())?{text:['Bitte jedem Topf einen Namen geben.','Please give every pot a name.']}:d.pots.some(x=>cents(x.opening,true)===undefined)?(r.problem='opening',{code:'opening'}):d.pots.some(x=>cents(x.opening,true)===null)||cents(d.buffer,true)===null?{code:'amount'}:null;
 }
 if(d.step===3){
  const pays=people.map(x=>{const total=sum(d.costs.map(y=>{const v=y.value,n=v.kind==='year'?v.amount/12:v.amount,s=v.shares[x.id]||0;return n*s/sum(Object.values(v.shares))}));return [x,total]});
  out.push(section(p,t('Konto','Account'),row(p,[line(p,'span',[t('Kontostand am','Balance on')+' '+displayDate(d.date)])],[amount(p,balance)]),row(p,[line(p,'span',[t('Summe der Töpfe','Sum of all pots')+': '+d.pots.length])],[amount(p,potSum)]),buffer?row(p,[el(p,'span',t('Puffer','Buffer'))],[amount(p,buffer)]):null,row(p,[el(p,'strong',t('Differenz','Difference'))],[amount(p,left)])));
  out.push(section(p,t('Einzahlung im Monat, ungefähr','Paid In per Month, Roughly'),...pays.map(([x,n])=>row(p,[own(el(p,'span',x.name))],[amount(p,Math.round(n))]))));
  if(left){out.push(el(p,'p',left>0?t('Ein Teil des Geldes hat noch keinen Topf. Er steht danach unter „Abgleich“, bis du ihn zuordnest.','Part of the money has no pot yet. It is listed under “Bank Check” until you assign it.'):t('In den Töpfen ist mehr als auf dem Konto. Bitte prüfe die Beträge, bevor du weitermachst.','There is more in the pots than on the account. Please check the amounts before you go on.'),'care-note acc-warn'),...k.toggle('difference',t('Ich weiß Bescheid und kläre das später','I know and will sort it out later')))}
  next=()=>{if(left&&!d.difference)return failed(c,{code:'control'});save(c,'setup',{start:{date:d.date,balance,included:d.included,plan_from:d.plan_from},people:people.map(x=>({id:x.id,name:x.name.trim(),...(x.mine?{mine:true}:{})})),pots:d.pots.map(x=>({id:x.id,name:x.name.trim(),opening:cents(x.opening,true)})),costs:d.costs.map(x=>({...x.value,shares:x.value.shares,from:d.plan_from})),buffer,...(left?{difference:true}:{})},t('Euer Haushaltskonto ist eingerichtet.','Your household account is set up.'))};
 }
 const box=c.editor(t('Haushaltskonto einrichten','Set Up the Household Account'),out,()=>{const bad=check?.();if(bad)return failed(c,bad);next()},{saveName:d.step===3?t('Fertig','Done'):t('Weiter','Next')});
 if(d.step){const back=button(p,t('Zurück','Back'),()=>{d.step--;r.error='';p.render()});box.querySelector(':scope>.care-footer')?.firstChild?.after(back)}
 return box;
}

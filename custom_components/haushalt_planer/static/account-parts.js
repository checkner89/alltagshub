// Shared pieces of the household account: reading and saving, amounts with a sign, months, and lines of text that the
// translator can follow. All sums come from the server. Nothing of it leaves the finance page.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.7';
import {displayDate,displayDay,displayMonth,monthName} from './design-system.js?v=0.93.0-beta.7';
import {label,money,own} from './flat-cards.js?v=0.93.0-beta.7';
import {readMoney} from './flat-parts.js?v=0.93.0-beta.7';

export const BUFFER='buffer';
export const uid=()=>Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
/** Undefined when nothing was entered, null when it is not an amount. An empty field never counts as zero. */
export function cents(text,signed=false){
 const s=String(text??'').trim();if(!s)return undefined;const minus=/^[-−–]/.test(s);if(minus&&!signed)return null;const n=readMoney(minus?s.slice(1):s);return n===null||n===0&&!/0/.test(s)?null:minus?-n:n;
}
export const typed=n=>n===null||n===undefined?'':(n<0?'-':'')+Math.floor(Math.abs(n)/100)+(n%100?','+String(Math.abs(n)%100).padStart(2,'0'):'');
export const addMonths=(month,n)=>{const i=Number(month.slice(0,4))*12+Number(month.slice(5))-1+n;return String(Math.floor(i/12)).padStart(4,'0')+'-'+String(i%12+1).padStart(2,'0')};
export const monthOptions=(from,count)=>Array.from({length:count},(_,i)=>addMonths(from,i)).map(m=>[m,displayMonth(m)]);
/** The part of a yearly amount for one month, the same rule as on the server. */
export const spread=(total,k)=>Math.ceil(total*k/12)-Math.ceil(total*(k-1)/12);
export const sum=list=>list.reduce((a,b)=>a+b,0);
/** One line of short pieces. Strings are our words, {own} is a name or a number and stays as it is. */
export function line(p,tag,pieces,cls=''){
 const n=el(p,tag,null,cls),list=pieces.filter(x=>x!==null&&x!==undefined&&x!==''&&x!==false);
 list.forEach((x,i)=>{if(i)n.append(' · ');const s=el(p,'span',x.own??x);if(x.own!==undefined)own(s);if(x.cls)s.className=x.cls;n.append(s)});return n;
}
/** "Kim: 120 €" with the name untouched. */
export const named=(p,name,cent)=>({own:name+': '+money(p,cent)});
export const amount=(p,cent,cls='')=>{const n=own(el(p,'strong',money(p,cent),'acc-amount '+cls));if(cent<0)n.classList.add('is-minus');return n};
export const potName=(c,id)=>id===BUFFER?c.t('Puffer','Buffer'):c.r.data.pots.find(x=>x.id===id)?.name||'?';
export const person=(c,id)=>c.r.data.people.find(x=>x.id===id)?.name||'?';
export const costName=(c,id)=>c.r.data.plan.costs.find(x=>x.id===id)?.name||'';
/** Pots to choose from, with their own names left alone. */
export const potOptions=(c,buffer=true)=>[...c.r.data.pots.filter(x=>!x.archived).map(x=>[x.id,x.name]),...(buffer?[[BUFFER,c.t('Puffer','Buffer')]]:[])];

const SAY={
 match_exists:['Eine passende Einzahlung ist bereits im Finanzbuch. Wähle die vorhandene Buchung oder prüfe sie im Abgleich.','A matching contribution is already in the finance book. Select the existing booking or check it in Bank Check.'],
 reload:['Inzwischen hat jemand etwas geändert. Der neue Stand ist geladen. Bitte prüfe deine Eingabe und speichere noch einmal.','Somebody changed something in the meantime. The new state is loaded. Please check your entry and save again.'],
 amount:['Bitte einen Betrag eintragen, zum Beispiel 24,50.','Please enter an amount, for example 24.50.'],
 opening:['Bitte einen Anfangsbestand eintragen, auch wenn er 0 ist.','Please enter an opening balance, even if it is 0.'],
 balance:['Bitte den Kontostand eintragen, auch wenn er 0 ist.','Please enter the account balance, even if it is 0.'],
 zero:['0 heißt: Dafür zahlt niemand etwas ein. Bitte einen Betrag eintragen.','0 means that nobody pays anything in for it. Please enter an amount.'],
 due_amount:['Bitte für jeden Termin einen Betrag eintragen.','Please enter an amount for every date.'],
 due:['Bitte wählen, in welchen Monaten Geld abgeht.','Please choose the months in which money leaves the account.'],
 people:['Bitte wählen, wer einzahlt.','Please choose who pays in.'],
 shares:['Die Anteile ergeben zusammen nicht den ganzen Betrag.','The shares do not add up to the whole amount.'],
 pots:['Die Töpfe ergeben zusammen nicht den ganzen Betrag.','The pots do not add up to the whole amount.'],
 pot:['Bitte einen Topf wählen.','Please choose a pot.'],
 name:['Diesen Namen gibt es schon.','This name already exists.'],
 taken:['Dieser Name gehört schon zu einem anderen Konto.','This name already belongs to another account.'],
 left:['Diese Person zahlt in dem Monat nicht mehr ein.','This person no longer pays in during that month.'],
 takes_over:['Bitte wählen, wer die Kosten übernimmt, die diese Person allein trägt.','Please choose who takes over the costs that this person carries alone.'],
 reason:['Das ändert etwas Vergangenes. Bitte einen kurzen Grund eintragen.','This changes something in the past. Please enter a short reason.'],
 closed:['Dieser Monat ist abgeschlossen. Mit einem kurzen Grund kannst du ihn trotzdem berichtigen.','This month is closed. With a short reason you can still correct it.'],
 linked:['Diese Buchung ist schon zugeordnet. Löse zuerst die Zuordnung im Haushaltskonto.','This booking is already assigned. Undo the assignment in the household account first.'],
 already_paid:['Dieser Beitrag ist schon da. Vielleicht hat ihn jemand auf einem anderen Gerät eingetragen.','This contribution is already there. Somebody may have entered it on another device.'],
 nothing_due:['In diesem Monat ist von dieser Person nichts vorgesehen.','Nothing is planned from this person in that month.'],
 not_paid:['So viel hat diese Person für den Monat nicht eingezahlt.','This person has not paid in that much for the month.'],
 too_much:['Das ist mehr als die Buchung.','That is more than the booking.'],
 future:['Das Datum liegt in der Zukunft.','The date is in the future.'],
 before_start:['Das liegt vor dem Stichtag des Haushaltskontos.','That is before the first day of the household account.'],
 plan_from:['Der Plan kann nicht vor dem Stichtag beginnen.','The plan cannot start before the first day.'],
 planned:['Diese Buchung ist nur geplant. Zuordnen kannst du sie, sobald sie gebucht ist.','This booking is only planned. You can assign it once it is booked.'],
 planned_gone:['Die geplante Buchung gibt es nicht mehr.','The planned booking no longer exists.'],
 booking_gone:['Den Eintrag gibt es nicht mehr.','The entry no longer exists.'],
 pot_in_use:['In diesen Topf wird noch eingezahlt. Beende zuerst die Kosten dazu.','Money still goes into this pot. End its costs first.'],
 pot_has_history:['Dieser Topf hat schon einen Verlauf. Du kannst ihn ins Archiv legen.','This pot already has a history. You can archive it.'],
 cost_has_history:['Dazu gibt es schon Zahlungen. Du kannst die Kosten beenden.','There are payments for it already. You can end the cost.'],
 changed:['Der Betrag hat sich inzwischen geändert. Bitte sieh noch einmal nach.','The amount has changed in the meantime. Please have another look.'],
 month_running:['Abschließen kannst du nur vergangene Monate.','You can only close past months.'],
 control:['Töpfe und Kontostand stimmen noch nicht überein.','Pots and account balance do not match yet.'],
 entries_full:['Das Finanzbuch ist voll. Bitte lege ein neues an.','The finance book is full. Please create a new one.'],
 limit:['Mehr Einträge sind hier nicht möglich.','No more entries are possible here.'],
 exists:['Das Haushaltskonto gibt es schon.','The household account already exists.'],
 missing:['Das Haushaltskonto gibt es nicht mehr.','The household account no longer exists.'],
};
export function sayProblem(t,e){
 const x=SAY[String(e?.code||'').replace(/^account_/,'')];if(x)return t(...x);
 return e?.code==='offline'||e?.code===3?t('Keine Verbindung zu Home Assistant. Es wurde nichts gespeichert.','No connection to Home Assistant. Nothing was saved.'):t('Das hat nicht geklappt. Bitte prüfe deine Eingaben.','That did not work. Please check your input.');
}

/** Read the account with the year and the pot that are open. A slower answer to an older question is dropped. */
export async function load(c,more={}){
 const {p,r,t}=c,seq=r.seq=(r.seq||0)+1;r.loading=true;
 try{
  const got=await p.request('private',{module:'finance',action:'detail',id:r.book,account:{...(r.period?{month:r.period}:{}),...(r.year?{year:r.year}:{}),...(r.pot?{pot:r.pot,span:r.last?'last':'year'}:{}),...more}});
  if(seq!==r.seq)return null;r.loading=false;r.failed='';if(more.preview||more.day||more.open)return got.account;
  r.data=got.account;r.revision=got.revision;r.owner=got.can_manage===true;r.name=got.name;r.contracts=(got.contracts||[]).filter(x=>x.contract_status!=='ended'&&!(x.contract_status==='confirmed'&&x.end_date&&x.end_date<=got.account.today));r.templates=(got.templates||[]).filter(x=>x.direction==='expense'&&x.frequency!=='once');if(got.account.plan)r.year=got.account.plan.year;p.render();return got.account;
 }catch(e){if(seq!==r.seq)return null;r.loading=false;if(more.preview||more.day||more.open)throw e;r.failed=sayProblem(t,e);p.render();return null}
}
/** One change. The form stays open with its problem, everything else is read again. */
export async function save(c,action,payload,notice,after){
 const {p,r,t}=c;if(p.busy)return false;p.busy=true;let ok=false;
 try{await p.request('private',{module:'finance',area:'account',action,book_id:r.book,revision:r.revision,...payload});ok=true}
 catch(e){r.error=sayProblem(t,e);r.problem=String(e?.code||'').replace('account_','');if(!r.form)p.error=r.error}
 finally{p.busy=false}
 if(ok){if(r.form)c.done();p.error='';p.notice=notice||t('Gespeichert.','Saved.');r.stale=true;after?.();await load(c)}
 else{p.render();if(r.problem==='reload')await load(c)}
 return ok;
}
/** What a change would do, or the problem in the open form. */
export async function tryOut(c,payload){try{return (await load(c,{preview:payload}))?.preview||null}catch(e){c.r.problem=String(e?.code||'').replace('account_','');c.fail(sayProblem(c.t,e));return null}}

/** A step to the year before and after. */
export function yearSteps(c,extra=null){
 const {p,t,r}=c,box=el(p,'div',null,'acc-years'),first=Number(r.data.start.date.slice(0,4)),go=n=>()=>{r.year=n;r.last=false;load(c)};box.setAttribute('role','group');label(box,t('Jahr','Year'));
 const back=label(button(p,'‹',go(r.year-1)),t('Ein Jahr zurück','One Year Back')),next=label(button(p,'›',go(r.year+1)),t('Ein Jahr weiter','One Year On')),year=own(el(p,'strong',String(r.year)));year.setAttribute('aria-live','polite');back.disabled=r.year<=first;next.disabled=r.year>=first+30;back.dataset.accYear='-1';next.dataset.accYear='1';
 box.append(back,year,next);if(extra)box.append(extra);return box;
}
export {displayDate,displayDay,displayMonth,monthName,label,money,own};

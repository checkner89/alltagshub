// A payment of a trip that is due today or late stands with the tasks of the day, so nobody has to open the trip to find out.
// The server says who gets it: adults who come along, or all of them when only children travel. Children and displays never do.
import {displayDate} from './design-system.js?v=0.92.1-beta.5';
import {formatMoney} from './money.js?v=0.92.1-beta.5';
import {uiLanguage} from './i18n.js?v=0.92.1-beta.5';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const KINDS={deposit:['Anzahlung','Down Payment'],rest:['Restzahlung','Remaining Payment'],security:['Kaution','Security Deposit'],site:['Vor Ort','On Site'],other:['Zahlung','Payment']};
/** What this person has to pay today, the oldest first. Somebody else's day only shows their tasks. */
export function tripDues(p,person=p.data?.self_person){
 const data=p.data;if(data?.preferences?.trips_enabled!==true||person&&person!==data.self_person||p.getAttribute?.('data-device-mode')==='kiosk')return [];
 return (data.trips?.rows||[]).flatMap(x=>(x.pays||[]).filter(y=>x.yours&&!y.paid&&y.due&&y.due<=data.today).map(y=>({id:y.id,trip:x.id,title:x.title,own:y.name||'',kind:KINDS[y.kind]||KINDS.other,cents:y.cents,date:y.due,debit:y.method==='debit',pay:true}))).sort((a,b)=>a.date.localeCompare(b.date));
}
const when=(data,t,r)=>r.debit?r.date<data.today?t('Müsste abgebucht sein, seit ','Should have been taken from the account, since ')+displayDate(r.date):t('Wird heute abgebucht','Taken from the account today'):r.date<data.today?t('Überfällig seit ','Overdue since ')+displayDate(r.date):t('Heute fällig','Due today');
/** One line for the lists: what, how much, which trip, and one button that asks who paid. */
export function dueMarkup(p,t,r,cls='task'){
 const done=r.debit?t('Abbuchung bestätigen','Confirm Debit'):t('Als bezahlt markieren','Mark as Paid'),name=r.own||t(...r.kind);
 return `<div class="${cls} trip-due-row" data-trip-due="${esc(r.id)}"><button type="button" class="trip-due-copy" data-action="trip-due-open" data-id="${esc(r.id)}"><strong><span ${r.own?'data-no-i18n':''}>${esc(name)}</span> <span data-no-i18n>${esc(formatMoney(r.cents/100,uiLanguage(p.hass)))}</span></strong><small><span data-no-i18n>${esc(r.title)}</span> · <span>${esc(when(p.data,t,r))}</span></small></button><button type="button" class="trip-due-pay trip-outline" data-action="trip-due-pay" data-trip-open="due-${esc(r.id)}" data-id="${esc(r.id)}" ${p.busy?'disabled':''}>${esc(done)}</button></div>`;
}
export const DUE_ACTIONS=new Set(['trip-due-open','trip-due-pay']);
export async function dueClick(p,action,id,t){
 const x=(p.data.trips?.rows||[]).find(y=>(y.pays||[]).some(z=>z.id===id)),y=x?.pays.find(z=>z.id===id);if(!y||p.busy||p.activeDialog)return;
 if(action==='trip-due-open'){p.tripSpot={trip:x.id,pay:id};p.flatStart='pay';p.tab='trips';p.render();return}
 try{
  // The page of the trips is fetched later anyway and brings the window along, so the first start stays small.
  const {pay}=await import('./trips-ui.js?v=0.92.1-beta.5');if(p.isConnected)await pay({p,t},x,y)}catch{p.error=t('Das Fenster konnte nicht geladen werden. Bitte versuche es noch einmal.','The window could not be loaded. Please try again.');p.render()}
}

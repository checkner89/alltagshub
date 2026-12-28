// What still has to be paid for the trip, and until when. Children and displays never get any of this.
import {el,button} from './wall-widgets.js?v=0.92.1-beta.3';
import {displayDate} from './design-system.js?v=0.92.1-beta.3';
import {hint,more,row,section} from './page-kit.js?v=0.92.1-beta.3';
import {flatOn,flatSend,label,money,own} from './flat-cards.js?v=0.92.1-beta.3';
import {me,menu,moneyLabel,readMoney,removeButton,speech,typedMoney} from './flat-parts.js?v=0.92.1-beta.3';
import {bar} from './trips-card.js?v=0.92.1-beta.3';
import {everybody,purseWindow,whoName} from './trip-purse.js?v=0.92.1-beta.3';
import {RENT,askWindow} from './trip-window.js?v=0.92.1-beta.3';
import {METHODS,filesLine,invoiceField,methodName,plainIban,readInvoice,transferWindow,wellFormedIban} from './trip-invoice.js?v=0.92.1-beta.3';

export const PAYS=[['deposit','Anzahlung','Down Payment'],['rest','Restzahlung','Remaining Payment'],['security','Kaution','Security Deposit'],['site','Vor Ort','On Site'],['other','Anderes','Something Else']];
const kindName=(t,x)=>{const y=PAYS.find(z=>z[0]===x.kind);return t(y[1],y[2])};
const DAY=864e5,left=(p,x)=>Math.round((Date.parse(x.due+'T12:00:00Z')-Date.parse(p.data.today+'T12:00:00Z'))/DAY);
export const openPays=x=>(x.pays||[]).filter(y=>!y.paid);
export function dueText(p,t,x){const n=left(p,x);if(x.method==='debit')return n<0?t('Müsste abgebucht sein, seit ','Should have been taken from the account, since ')+displayDate(x.due):n===0?t('Wird heute abgebucht','Taken from the account today'):n===1?t('Wird morgen abgebucht','Taken from the account tomorrow'):t('Wird abgebucht am ','Taken from the account on ')+displayDate(x.due);return n<0?t('Überfällig seit ','Overdue since ')+displayDate(x.due):n===0?t('Heute fällig','Due today'):n===1?t('Morgen fällig','Due tomorrow'):t('Fällig am ','Due on ')+displayDate(x.due)+(n<=30?' · '+t('in','in')+' '+n+' '+t('Tagen','days'):'')}
/** The next one that is due soon, for the start page. */
export const soonDue=(p,x,days=7)=>openPays(x).find(y=>y.due&&left(p,y)<=days)||null;
/** What it is for: a stopover, the main stay or a rental. */
function places(t,x){return [...(x.stations||[]).map(y=>[y.id,y.stop?y.stay||y.place||y.address:x.stay||x.place||x.title,true]),...(x.rentals||[]).map(y=>{const k=RENT.find(z=>z[0]===y.kind);return [y.id,y.name||y.host||t(k[1],k[2]),!!(y.name||y.host)]})]}

export function payWindow(p,t,x,y=null){
 const list=places(t,x),draft={kind:y?.kind||((x.pays||[]).some(z=>z.kind==='deposit')?'rest':'deposit'),name:y?.name||'',amount:y?typedMoney(p,y.cents):'',due:y?.due||'',place:y?.place||(y?'':list.find(z=>z[0]==='main')?.[0]||''),remind:y?.remind??true,method:y?.method||'',to:y?.to||'',iban:y?.iban?wellFormedIban(y.iban):'',ref:y?.ref||'',file:null,also:[],had:(y?.files||[]).length};
 const send=(w,stay)=>{const d=w.draft,cents=readMoney(d.amount);if(!cents)return w.fail(t('Bitte einen Betrag eintragen, zum Beispiel 24,50.','Please enter an amount, for example 24.50.'));if(d.kind==='other'&&!d.name.trim())return w.fail(t('Bitte einen Namen eintragen.','Please enter a name.'));
  const said=d.name.trim()||kindName(t,d),bank=d.method==='transfer'?{to:d.to.trim(),iban:plainIban(d.iban),ref:d.ref.trim()}:{},also=y?[]:d.also.filter(z=>z.on),same={place:d.place,remind:d.remind,method:d.method,...bank};
  // What else stood on the invoice follows one after the other. The window closes after the last one.
  const next=()=>{const z=also.shift();if(!z)return stay?rest():w.finish();return w.send({action:'trip_pay_save',id:x.id,kind:z.kind,name:'',cents:z.cents,due:z.due,...same},{stay:next})};
  const rest=()=>{w.r.note=t('Eingetragen:','Entered:');w.r.said=said;Object.assign(d,{kind:d.kind==='deposit'?'rest':d.kind,name:'',amount:'',due:'',file:null,also:[],had:0})};
  return w.send({action:'trip_pay_save',id:x.id,...(y?{pay:y.id}:{}),kind:d.kind,name:d.name.trim(),cents,due:d.due,...same,...(d.file?{upload:d.file}:{})},stay||also.length?{stay:()=>{d.file=null;d.saved=true;return next()}}:{})};
 /** Only empty fields are filled in. What somebody typed stays. */
 const take=(w,found)=>{const d=w.draft,first=found.rows[0];d.also=[];
  if(first){if(!y)d.kind=first.kind;const free=!d.amount;if(free)d.amount=typedMoney(p,first.cents);if(!d.due)d.due=first.due;if(!y)d.also=found.rows.slice(1).map(z=>({...z,on:z.kind!=='security'||!!z.due}))}else if(!d.due)d.due=found.due;
  if((found.iban||found.ref)&&(!d.method||d.method==='transfer')){if(found.iban){d.method='transfer';d.iban||=wellFormedIban(found.iban)}if(d.method==='transfer')d.ref||=found.ref}
  if(d.method==='transfer'&&!d.to)d.to=x.contact?.name||x.host||''};
 return askWindow(p,t,{title:y?t('Zahlung bearbeiten','Edit Payment'):t('Was ist noch zu zahlen?','What Is Still to Be Paid?'),draft,saveName:y?t('Speichern','Save'):t('Hinzufügen','Add'),save:w=>send(w,false),more:y?null:w=>{const b=button(p,t('Hinzufügen und weiter','Add and Continue'),()=>send(w,true));b.dataset.tripNext='';return b},
  build:(k,d,w)=>[...invoiceField(p,t,w,{full:d.had>=3,read:async(file,progress)=>{const found=await readInvoice(p,file,progress);take(w,found);return found}}),k.chips(t('Wofür?','What for?'),PAYS.map(z=>[z[0],t(z[1],z[2])]),v=>d.kind===v,v=>{d.kind=v;if(v==='site'&&!d.due)d.due=x.start}),d.kind==='other'||d.name?k.field(t('Wofür genau?','What exactly?'),k.input('name','text',{maxLength:60,placeholder:t('Zum Beispiel: Fähre','For example: ferry')})):null,
   k.grid(k.field(moneyLabel(t,t('Betrag','Amount')),k.input('amount','text',{inputMode:'decimal',autocomplete:'off'})),k.field(t('Fällig am (freiwillig)','Due on (optional)'),k.input('due','date'))),
   list.length>1||d.place&&!list.some(z=>z[0]===d.place)?k.field(t('Gehört zu','Belongs to'),(()=>{const s=k.select('place',[['',t('Ganze Reise','Whole trip')],...list.map(z=>[z[0],z[1]])]);for(const o of s.options){const z=list.find(q=>q[0]===o.value);if(z?.[2])own(o)}return s})()):null,
   ...d.also.map(z=>{
    // Every word is a text of its own, so that the other languages know it.
    const [row]=k.toggle('on',t('Auch eintragen:','Also enter:'),'',false,z);row.lastElementChild.append(' ',el(p,'span',kindName(t,z)),', ',money(p,z.cents),...(z.due?[', ',displayDate(z.due)]:[]));return row}),
   (()=>{const n=el(p,'div',null,'trip-ask');n.append(el(p,'span',t('Wie wird bezahlt?','How is it paid?'),'trip-ask-name'),k.chips(t('Wie wird bezahlt?','How is it paid?'),METHODS.map(z=>[z[0],t(z[1],z[2])]),v=>d.method===v,v=>{d.method=d.method===v?'':v}));if(d.method==='debit')n.append(el(p,'small',t('Du musst nichts überweisen. Alltagshub sagt dir vorher Bescheid, damit genug auf dem Konto ist.','You do not have to transfer anything. Alltagshub tells you before, so that there is enough in the account.')));return n})(),
   ...(d.method==='transfer'?[k.grid(k.field(t('An wen? (freiwillig)','To whom? (optional)'),k.input('to','text',{maxLength:80,autocomplete:'off'})),k.field(t('IBAN (freiwillig)','IBAN (optional)'),k.input('iban','text',{maxLength:42,autocomplete:'off',autocapitalize:'characters',spellcheck:false}))),k.field(t('Verwendungszweck (freiwillig)','Payment reference (optional)'),k.input('ref','text',{maxLength:80,autocomplete:'off'}))]:[]),
   ...k.toggle('remind',t('Vorher erinnern','Remind before'),t('3 Tage und am Abend davor, als Mitteilung an die Erwachsenen, die mitfahren.','3 days and the evening before, as a message to the adults who come along.'))]});
}
/** Paid. With the shared kitty the question is who paid, so that everybody bears their share. */
async function pay(c,x,y){
 const {p,t}=c,mine=me(p),purse=!!x.purse?.on;if(!purse&&(!flatOn(p,'kitty')||!mine)||y.kind==='security')return flatSend(p,t,{action:'trip_pay_done',id:x.id,pay:y.id,done:true},{r:c.r,notice:t('Als bezahlt eingetragen.','Entered as paid.')});
 const say=await speech(p,t),name=(x.title+': '+(y.name||kindName(say,y))).slice(0,80),known=purse?everybody(p,x).map(id=>[id,whoName(p,x,id)]):(p.data.people||[]).map(z=>[z.id,z.name]);
 askWindow(p,t,{title:t('Bezahlt','Paid'),draft:{payer:known.some(z=>z[0]===mine)?mine:known[0]?.[0]||'',kitty:true},saveName:t('Als bezahlt eintragen','Enter as Paid'),save:w=>w.send({action:'trip_pay_done',id:x.id,pay:y.id,done:true,...(w.draft.kitty?{kitty:true,payer:w.draft.payer,title:name}:{})}),
  build:(k,d)=>[own(el(p,'p',name+', '+money(p,y.cents),'trip-ask-name')),...k.toggle('kitty',purse?t('In die Reisekasse übernehmen','Put it into the trip kitty'):t('In die gemeinsame Kasse übernehmen','Put it into the shared kitty'),t('Der Betrag wird auf alle verteilt, die mitfahren.','The amount is split between everybody who comes along.'),true),d.kitty?k.field(t('Wer hat bezahlt?','Who paid?'),(()=>{const s=k.select('payer',known);for(const o of s.options)own(o);return s})()):null]});
}
export function payBox(c,x,over){
 const {p,t,r}=c,all=x.pays||[],open=openPays(x);if(over&&!all.length)return null;const s=section(p,''),head=el(p,'div',null,'trip-card-head');s.classList.add('trip-pay');s.dataset.tripPays='';head.append(el(p,'h2',t('Zahlungen','Payments')));
 const add=button(p,t('+ Zahlung','+ Payment'),()=>payWindow(p,t,x),'trip-quiet');add.dataset.tripOpen='pay';head.append(add);s.append(head);
 const kitty=()=>{if(x.purse?.on||over)return;const n=el(p,'div',null,'trip-purse-offer'),b=button(p,t('Reisekasse einschalten','Turn On the Trip Kitty'),()=>purseWindow(p,t,x),'trip-quiet');b.dataset.tripOpen='purse';n.append(el(p,'small',t('Ausgaben unterwegs durch alle teilen, auch mit Freunden ohne Konto.','Split the costs on the way between everybody, also with friends without an account.')),b);s.append(n)};
 if(!all.length){s.append(hint(p,t('Anzahlung, Restzahlung oder Kaution: Alltagshub erinnert euch, bevor sie fällig sind.','Down payment, remaining payment or security deposit: Alltagshub reminds you before they are due.')));kitty();return s}
 const sum=list=>list.reduce((n,y)=>n+y.cents,0),total=sum(all),rest=sum(open),big=el(p,'div',null,'trip-pay-sum');big.append(el(p,'span',rest?t('Noch zu zahlen','Still to Be Paid'):t('Alles bezahlt','Everything Is Paid')),own(el(p,'strong',money(p,rest||total))));if(rest&&rest<total)big.append(el(p,'small',t('von ','of ')+money(p,total)));s.append(big);
 const b=bar(p,t,total-rest,total);label(b,t('Bezahlt: ','Paid: ')+money(p,total-rest)+' '+t('von ','of ')+money(p,total));s.append(b);
 const names=places(t,x),line=y=>{
  const at=names.length>1?names.find(z=>z[0]===y.place):null,title=y.name?own(el(p,'strong',y.name)):el(p,'strong',kindName(t,y)),info=el(p,'small');if(y.paid){info.append(t('Bezahlt am ','Paid on ')+displayDate(y.paid));if(y.paid_by)info.append(' · ',own(el(p,'span',y.paid_by)))}else info.append(y.due?dueText(p,t,y):t('Ohne Termin','No date'));if(!y.paid&&y.due&&left(p,y)<0&&y.method!=='debit')info.classList.add('care-late');
  if(y.method)info.append(' · '+methodName(t,y.method));
  const bank=!y.paid&&y.method==='transfer'&&(y.iban||y.to||y.ref)?button(p,t('Überweisen','Bank Transfer'),()=>transferWindow(p,t,x,y),'trip-quiet'):null;if(bank){bank.dataset.tripOpen='bank-'+y.id;label(bank,t('Überweisen','Bank Transfer')+': '+(y.name||kindName(t,y)))}
  const items=[menu(p,t('Bearbeiten','Edit'),'edit',()=>payWindow(p,t,x,y)),(y.files||[]).length<3?menu(p,t('Rechnung hinzufügen','Add Invoice'),'plus',()=>payWindow(p,t,x,y)):null,y.paid?menu(p,t('Doch nicht bezahlt','Not Paid After All'),'refresh',()=>c.send({action:'trip_pay_done',id:x.id,pay:y.id,done:false},y.kitty?t('Wieder offen. Der Eintrag in der Kasse bleibt, bis ihr ihn dort löscht.','Open again. The entry in the kitty stays until you delete it there.'):t('Wieder offen.','Open again.'))):null,removeButton(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Diese Zahlung löschen?','Delete this payment?')+'\n'+(y.name||kindName(t,y))+', '+money(p,y.cents)))c.send({action:'trip_pay_delete',id:x.id,pay:y.id},t('Gelöscht.','Deleted.'))})];
  const done=y.paid?null:button(p,t('Bezahlt','Paid'),()=>pay(c,x,y));if(done){done.dataset.tripPaid=y.id;label(done,t('Bezahlt','Paid')+': '+(y.name||kindName(t,y)))}
  const n=row(p,[title,info,at?(at[2]?own(el(p,'small',at[1])):el(p,'small',at[1])):null],[own(el(p,'span',money(p,y.cents),'flat-money')),done,more(p,t,y.name||kindName(t,y),items)]);const files=filesLine(c,x,y);if(files||bank){const under=el(p,'div',null,'trip-pay-more');under.append(...[files,bank].filter(Boolean));n.append(under)}n.classList.toggle('is-paid',!!y.paid);n.dataset.tripPay=y.id;return n;
 };
 s.append(...open.map(line),...all.filter(y=>y.paid).map(line));kitty();return s;
}

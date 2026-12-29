// What still has to be paid for the trip, and until when. Children and displays never get any of this.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.1';
import {displayDate} from './design-system.js?v=0.93.0-beta.1';
import {hint,more,section} from './page-kit.js?v=0.93.0-beta.1';
import {flatOn,label,money,own} from './flat-cards.js?v=0.93.0-beta.1';
import {me,menu,moneyLabel,readMoney,removeButton,speech,typedMoney} from './flat-parts.js?v=0.93.0-beta.1';
import {menuIcon} from './menu-ui.js?v=0.93.0-beta.1';
import {everybody,purseWindow,whoName} from './trip-purse.js?v=0.93.0-beta.1';
import {RENT,askWindow} from './trip-window.js?v=0.93.0-beta.1';
import {METHODS,invoiceField,methodName,openFile,plainIban,readInvoice,transferWindow,wellFormedIban} from './trip-invoice.js?v=0.93.0-beta.1';

export const PAYS=[['deposit','Anzahlung','Down Payment'],['rest','Restzahlung','Remaining Payment'],['security','Kaution','Security Deposit'],['site','Vor Ort','On Site'],['other','Anderes','Something Else']];
export const kindName=(t,x)=>{const y=PAYS.find(z=>z[0]===x.kind);return t(y[1],y[2])};
const DAY=864e5,left=(p,x)=>Math.round((Date.parse(x.due+'T12:00:00Z')-Date.parse(p.data.today+'T12:00:00Z'))/DAY);
export const openPays=x=>(x.pays||[]).filter(y=>!y.paid);
export function dueText(p,t,x){const n=left(p,x);if(x.method==='debit')return n<0?t('Müsste abgebucht sein, seit ','Should have been taken from the account, since ')+displayDate(x.due):n===0?t('Wird heute abgebucht','Taken from the account today'):n===1?t('Wird morgen abgebucht','Taken from the account tomorrow'):t('Wird abgebucht am ','Taken from the account on ')+displayDate(x.due);return n<0?t('Überfällig seit ','Overdue since ')+displayDate(x.due):n===0?t('Heute fällig','Due today'):n===1?t('Morgen fällig','Due tomorrow'):t('Fällig am ','Due on ')+displayDate(x.due)+(n<=30?' · '+t('in','in')+' '+n+' '+t('Tagen','days'):'')}
/** The next one that is due soon, for the start page. */
export const nextDue=(p,x,days=7)=>openPays(x).filter(y=>y.due&&left(p,y)<=days).sort((a,b)=>a.due.localeCompare(b.due))[0]||null;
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
const bankOf=y=>!y.paid&&y.method==='transfer'&&(y.iban||y.to||y.ref);
/** What is still out of a deposit that was paid. */
export const held=y=>y.kind==='security'&&y.paid?y.cents-(y.back_cents||0)-(y.kept_cents||0):0;
/** What the trip costs. A deposit comes back, only what the host kept was spent. */
const cost=y=>y.kind==='security'?y.kept_cents||0:y.cents;
const who=(p,x)=>x.purse?.on?everybody(p,x).map(id=>[id,whoName(p,x,id)]):(p.data.people||[]).map(z=>[z.id,z.name]);
const payers=(k,known,key='payer')=>{const s=k.select(key,known);for(const o of s.options)own(o);return s};
const kitty=(p,x)=>x.purse?.on?'trip':flatOn(p,'kitty')&&me(p)?'home':'';
const share=(t,k,at)=>k.toggle('kitty',at==='trip'?t('In die Reisekasse übernehmen','Put it into the trip kitty'):t('In die gemeinsame Kasse übernehmen','Put it into the shared kitty'),t('Der Betrag wird auf alle verteilt, die mitfahren.','The amount is split between everybody who comes along.'));
const sumLine=(p,t,x,y,amount)=>{const n=el(p,'p',null,'trip-ask-name');n.append(y.name?own(el(p,'span',y.name)):el(p,'span',kindName(t,y)),', ',own(el(p,'span',money(p,amount))));return n};
/** Paid, or taken from the account: by whom and when. Nothing is paid by this window. */
export async function pay(c,x,y){
 const {p,t}=c,mine=me(p),debit=y.method==='debit',known=who(p,x),at=y.kind==='security'?'':kitty(p,x),today=p.data.today,say=await speech(p,t),title=(x.title+': '+(y.name||kindName(say,y))).slice(0,80),done=debit?t('Abbuchung bestätigen','Confirm Debit'):t('Als bezahlt markieren','Mark as Paid');
 askWindow(p,t,{title:debit?t('Wurde es abgebucht?','Was It Taken from the Account?'):t('Schon bezahlt?','Already Paid?'),draft:{payer:known.some(z=>z[0]===mine)?mine:known[0]?.[0]||'',when:debit&&y.due&&y.due<today?y.due:today,kitty:!!at},saveName:done,
  save:w=>{const d=w.draft;if(!d.when||d.when>today)return w.fail(t('Bitte einen Tag bis heute eintragen.','Please enter a day up to today.'));return w.send({action:'trip_pay_done',id:x.id,pay:y.id,done:true,when:d.when,...(d.payer?{payer:d.payer}:{}),...(at&&d.kitty?{kitty:true,title}:{})})},
  build:(k,d)=>[sumLine(p,t,x,y,y.cents),k.grid(known.length?k.field(debit?t('Von wessen Konto?','From whose account?'):t('Bezahlt von','Paid by'),payers(k,known)):null,k.field(debit?t('Abgebucht am','Taken on'):t('Bezahlt am','Paid on'),k.input('when','date',{max:today}))),...(at?share(t,k,at):[])]});
}
/** The deposit comes back: all of it, a part, or the host keeps something. */
export async function backWindow(p,t,x,y){
 const left=held(y),known=who(p,x),mine=me(p),at=kitty(p,x),today=p.data.today,say=await speech(p,t),title=(x.title+': '+say('Kaution einbehalten','Deposit kept')).slice(0,80);
 askWindow(p,t,{title:t('Kaution zurück','Deposit Back'),draft:{amount:typedMoney(p,left),when:today,keep:false,why:'',kitty:!!at,payer:known.some(z=>z[0]===mine)?mine:known[0]?.[0]||''},saveName:t('Rückzahlung bestätigen','Confirm Refund'),
  save:w=>{const d=w.draft,cents=d.amount.trim()?readMoney(d.amount):0;if(cents===null||!cents&&!d.keep)return w.fail(t('Bitte einen Betrag eintragen, zum Beispiel 24,50.','Please enter an amount, for example 24.50.'));if(cents>left)return w.fail(t('Das ist mehr als die Kaution.','That is more than the deposit.'));if(d.keep&&cents===left)return w.fail(t('Trag nur ein, was zurückkam. Der Rest gilt dann als einbehalten.','Enter only what came back. The rest then counts as kept.'));if(!d.when||d.when>today)return w.fail(t('Bitte einen Tag bis heute eintragen.','Please enter a day up to today.'));
   const kept=d.keep&&cents<left;return w.send({action:'trip_pay_back',id:x.id,pay:y.id,cents,when:d.when,...(kept?{keep:true,why:d.why.trim(),...(at&&d.kitty?{kitty:true,payer:d.payer,title}:{})}:{})})},
  build:(k,d)=>[sumLine(p,t,x,y,left),k.grid(k.field(moneyLabel(t,t('Zurückbekommen','Refunded')),k.input('amount','text',{inputMode:'decimal',autocomplete:'off'})),k.field(t('Zurück am','Back on'),k.input('when','date',{max:today}))),
   ...k.toggle('keep',t('Der Rest wird einbehalten','The rest is kept'),t('Ohne Haken bleibt der Rest offen, falls noch etwas kommt. Nur was einbehalten wird, zählt als Ausgabe.','Without a tick the rest stays open in case more comes back. Only what is kept counts as an expense.'),true),
   ...(d.keep?[k.field(t('Wofür? (freiwillig)','What for? (optional)'),k.input('why','text',{maxLength:80,placeholder:t('Zum Beispiel: Endreinigung','For example: final cleaning')})),...(at?share(t,k,at):[]),at&&known.length?k.field(t('Wer hatte die Kaution bezahlt?','Who had paid the deposit?'),payers(k,known)):null]:[])]});
}
export function payBox(c,x,over){
 const {p,t,r}=c,all=x.pays||[],open=openPays(x);if(over&&!all.length)return null;const s=section(p,''),head=el(p,'div',null,'trip-card-head');s.classList.add('trip-pay');s.dataset.tripPays='';head.append(el(p,'h2',t('Zahlungen','Payments')));
 const add=button(p,t('+ Zahlung','+ Payment'),()=>payWindow(p,t,x),'trip-outline');add.dataset.tripOpen='pay';head.append(add);s.append(head);
 const offer=()=>{if(x.purse?.on||over)return;const n=el(p,'div',null,'trip-purse-offer'),b=button(p,t('Reisekasse einschalten','Turn On the Trip Kitty'),()=>purseWindow(p,t,x),'trip-quiet');b.dataset.tripOpen='purse';n.append(el(p,'small',t('Ausgaben unterwegs durch alle teilen, auch mit Freunden ohne Konto.','Split the costs on the way between everybody, also with friends without an account.')),b);s.append(n)};
 if(!all.length){s.append(hint(p,t('Anzahlung, Restzahlung oder Kaution: Alltagshub erinnert euch, bevor sie fällig sind.','Down payment, remaining payment or security deposit: Alltagshub reminds you before they are due.')));offer();return s}
 const sum=(list,f=cost)=>list.reduce((n,y)=>n+f(y),0),total=sum(open)+sum(all.filter(y=>y.paid));
 if(total){const line=el(p,'div',null,'trip-pay-sums');for(const [key,name,v] of [['open',t('Noch offen','Still Open'),sum(open)],['paid',t('Bezahlt','Paid'),total-sum(open)],['all',t('Gesamt','Total'),total]]){const n=el(p,'div',null,'is-'+key);n.append(el(p,'span',name),own(el(p,'strong',money(p,v))));line.append(n)}s.append(line)}
 const deposits=all.filter(y=>y.kind==='security'),out=sum(deposits,held),soon=sum(deposits.filter(y=>!y.paid),y=>y.cents);
 if(out||soon){const n=el(p,'p',null,'trip-held');if(soon)n.append(el(p,'span',t('Dazu Kaution: ','Plus deposit: ')),own(el(p,'span',money(p,soon))));if(out)n.append(soon?' · ':'',el(p,'span',t('Hinterlegte Kaution: ','Deposit paid: ')),own(el(p,'span',money(p,out))));s.append(n)}
 const names=places(t,x),line=(y,first)=>{
  const at=names.length>1?names.find(z=>z[0]===y.place):null,name=y.name||kindName(t,y),n=el(p,'article',null,'trip-pay-row'),top=el(p,'div',null,'trip-pay-top'),info=el(p,'small',null,'trip-pay-info'),files=y.files||[],say=(...parts)=>{if(info.childNodes.length)info.append(' · ');info.append(...parts)},left_=held(y);
  if(y.paid){const ok=el(p,'span',null,'trip-pay-check');ok.innerHTML=menuIcon('check');ok.setAttribute('role','img');label(ok,t('Bezahlt','Paid'));top.append(ok);say(t('Bezahlt am ','Paid on ')+displayDate(y.paid),...(y.paid_by?[' ',t('von','by'),' ',own(el(p,'span',y.paid_by))]:[]))}
  else{const due=el(p,'span',y.due?dueText(p,t,y):t('Ohne Termin','No date'));if(y.due&&left(p,y)<0&&y.method!=='debit')due.className='care-late';say(due)}
  if(y.method&&!y.paid)say(methodName(t,y.method));if(at)say(at[2]?own(el(p,'span',at[1])):el(p,'span',at[1]));
  const back=el(p,'small',null,'trip-pay-info');if(y.back_cents)back.append(t('Zurück: ','Back: '),own(el(p,'span',money(p,y.back_cents))),' ('+displayDate(y.back_on)+')');if(y.kept_cents){if(back.childNodes.length)back.append(' · ');back.append(t('Einbehalten: ','Kept: '),own(el(p,'span',money(p,y.kept_cents))));if(y.kept_why)back.append(' (',own(el(p,'span',y.kept_why)),')')}if(left_&&(y.back_cents||over)){if(back.childNodes.length)back.append(' · ');back.append(t('Fehlt noch: ','Still missing: '),own(el(p,'span',money(p,left_))))}
  const items=[menu(p,t('Bearbeiten','Edit'),'edit',()=>payWindow(p,t,x,y)),...(y.paid?files.map(f=>openFile(c,x,y,f,files.length>1?f.name:t('Rechnung ansehen','View Invoice'))):[]),files.length<3?menu(p,t('Rechnung hinzufügen','Add Invoice'),'receipt',()=>payWindow(p,t,x,y)):null,
   left_>0&&!over?menu(p,t('Rückzahlung eintragen','Enter Refund'),'check',()=>backWindow(p,t,x,y)):null,y.back_on?menu(p,t('Rückzahlung zurücknehmen','Undo Refund'),'refresh',()=>c.send({action:'trip_pay_back',id:x.id,pay:y.id,done:false},t('Wieder offen.','Open again.'))):null,
   y.paid?menu(p,t('Wieder als offen markieren','Mark as Open Again'),'refresh',()=>c.send({action:'trip_pay_done',id:x.id,pay:y.id,done:false},y.kitty?t('Wieder offen. Der Eintrag in der Kasse bleibt, bis ihr ihn dort löscht.','Open again. The entry in the kitty stays until you delete it there.'):t('Wieder offen.','Open again.'))):null,
   removeButton(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Diese Zahlung löschen?','Delete this payment?')+'\n'+name+', '+money(p,y.cents)))c.send({action:'trip_pay_delete',id:x.id,pay:y.id},t('Gelöscht.','Deleted.'))})];
  const title=y.name?own(el(p,'strong',name)):el(p,'strong',name);top.append(title,own(el(p,'span',money(p,y.cents),'flat-money')),more(p,t,name,items));n.append(top,info);if(back.childNodes.length)n.append(back);
  const acts=el(p,'div',null,'trip-pay-acts');
  if(!y.paid){
   const bank=bankOf(y)?button(p,'',()=>transferWindow(p,t,x,y),first?'active':'trip-outline'):null;if(bank){bank.innerHTML=menuIcon('transfer');bank.append(el(p,'span',t('Überweisen','Bank Transfer')));bank.dataset.tripOpen='bank-'+y.id;label(bank,t('Überweisen','Bank Transfer')+': '+name);acts.append(bank)}
   const text=y.method==='debit'?t('Abbuchung bestätigen','Confirm Debit'):t('Als bezahlt markieren','Mark as Paid'),done=button(p,text,()=>pay(c,x,y),first&&!bank&&y.method!=='debit'?'active':'trip-outline');done.dataset.tripPaid=y.id;done.dataset.tripOpen='paid-'+y.id;label(done,text+': '+name);acts.append(done);
   const quiet=el(p,'div',null,'trip-pay-files');if(files.length)quiet.append(...files.map(f=>openFile(c,x,y,f,files.length>1?f.name:t('Rechnung ansehen','View Invoice'),'trip-quiet')));else{const b=button(p,'',()=>payWindow(p,t,x,y),'trip-quiet');b.innerHTML=menuIcon('receipt');b.append(el(p,'span',t('Rechnung hinzufügen','Add Invoice')));b.dataset.tripOpen='file-'+y.id;label(b,t('Rechnung hinzufügen','Add Invoice')+': '+name);quiet.append(b)}acts.append(quiet);
  }else if(left_>0&&over){const b=button(p,t('Rückzahlung bestätigen','Confirm Refund'),()=>backWindow(p,t,x,y),'trip-outline');b.dataset.tripBack=y.id;b.dataset.tripOpen='back-'+y.id;acts.append(b)}
  if(acts.childElementCount)n.append(acts);n.classList.toggle('is-paid',!!y.paid);n.dataset.tripPay=y.id;return n;
 };
 s.append(...open.map((y,i)=>line(y,!i)),...all.filter(y=>y.paid).map(y=>line(y,false)));offer();return s;
}

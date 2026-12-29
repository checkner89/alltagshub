// The shared kitty: "I paid 24 € for everyone" in a few taps, who owes whom, all entries by month and what comes
// back every month. All sums come from the server. It only sends them to adults of the household.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.1';
import {displayDate,displayMonth} from './design-system.js?v=0.93.0-beta.1';
import {fields,fold,foot,hint,more,problem,row,section} from './page-kit.js?v=0.93.0-beta.1';
import {balanceText,flatSend,label,money,own,personName,plus} from './flat-cards.js?v=0.93.0-beta.1';
import {admin,ask,copyButton,face,flatPage,me,menu,moneyLabel,personOptions,readMoney,removeButton,typedMoney} from './flat-parts.js?v=0.93.0-beta.1';

export const KITTY_KINDS=[['food','Lebensmittel','Groceries'],['household','Haushalt','Household'],['rent','Miete','Rent'],['energy','Strom und Heizung','Energy'],['internet','Internet und Telefon','Internet and phone'],['fun','Freizeit','Leisure'],['travel','Unterwegs','Travel'],['other','Sonstiges','Other']];
const EVERY=[['week','Jede Woche','Every week'],['month','Jeden Monat','Every month'],['quarter','Alle drei Monate','Every three months'],['half','Alle sechs Monate','Every six months'],['year','Jedes Jahr','Every year']];
const word=(t,list,id)=>{const x=list.find(x=>x[0]===id);return x?t(x[1],x[2]):''},options=(t,list)=>list.map(x=>[x[0],t(x[1],x[2])]);
const everyone=p=>Object.fromEntries((p.data.people||[]).map(x=>[x.id,1]));
const FIXED=['rent','energy','internet'],names=(p,ids)=>ids.map(id=>personName(p,id)).filter(Boolean).join(', ');

// ---- one form for a purchase and for fixed costs --------------------------------------------------------------------
/** mode: equal, parts (2 to 1) or amounts for single people. */
function draft(p,x=null,over={}){
 const equal=!x||!Object.keys(x.extra).length&&Object.values(x.people).every(v=>v===1),only=x&&!Object.keys(x.people).length;
 return {id:x?.id||'',title:x?.title||'',amount:x?typedMoney(p,Math.abs(x.cents)):'',back:(x?.cents||0)<0,payer:x?.payer||me(p)||p.data.people[0]?.id||'',category:x?.category||'food',note:x?.note||'',date:x?.date||p.data.today,
  who:x?Object.keys(only?x.extra:x.people):Object.keys(everyone(p)),mode:equal?'equal':only?'amounts':Object.keys(x.extra).length?'extra':'parts',parts:{...everyone(p),...(x?.people||{})},extra:Object.fromEntries(Object.entries(x?.extra||{}).map(([k,v])=>[k,typedMoney(p,v)])),
  every:x?.every||'month',next:x?.next||p.data.today,until:x?.until||'',paused:x?.paused||false,...over};
}
function split(d){
 const total=readMoney(d.amount);if(!total)return {error:'amount'};const pick=o=>Object.fromEntries(d.who.map(k=>[k,o(k)])),extra={};
 if(d.mode==='amounts'||d.mode==='extra')for(const [k,v] of Object.entries(d.extra)){if(d.mode==='amounts'&&!d.who.includes(k))continue;const c=readMoney(v);if(c===null)return {error:'amount'};if(c)extra[k]=c}
 return {value:{title:d.title.trim(),cents:d.back?-total:total,payer:d.payer,category:d.category,note:d.note,people:d.mode==='amounts'?{}:pick(k=>d.mode==='parts'?Number(d.parts[k])||1:1),extra}};
}
function rest(p,t,d){
 const total=readMoney(d.amount)||0,own=Object.entries(d.extra).filter(([k])=>d.mode==='extra'||d.who.includes(k)).reduce((n,[,v])=>n+(readMoney(v)||0),0),left=total-own;
 return d.mode==='extra'?left<0?t('Das ist mehr als der Gesamtbetrag.','That is more than the total.'):t('Gemeinsam geteilt: ','Shared by everyone: ')+money(p,left):left===0?t('Geht genau auf.','Adds up exactly.'):left>0?t('Noch zu verteilen: ','Still to be assigned: ')+money(p,left):t('Zu viel verteilt: ','Too much assigned: ')+money(p,-left);
}
function splitPart(c,k){
 const {p,t,r}=c,d=r.form;r.say=null;const out=[k.part(t('Für wen?','For whom?'),k.chips(t('Für wen?','For whom?'),personOptions(p),v=>d.who.includes(v),v=>{d.who=d.who.includes(v)?d.who.filter(x=>x!==v):[...d.who,v]},v=>face(p,v)))];
 const how=k.part(t('Wie wird geteilt?','How is it split?'),k.chips(t('Wie wird geteilt?','How is it split?'),[['equal',t('Zu gleichen Teilen','Equally')],['extra',t('Einzelnes extra','Some items extra')],['parts',t('Nach Anteilen','By parts')],['amounts',t('Beträge eintragen','Enter amounts')]],v=>d.mode===v,v=>{d.mode=v}));
 if(d.mode!=='equal'){
  const info=el(p,'p','','care-hint flat-rest'),say=()=>{info.textContent=d.mode==='parts'?t('Wer 2 Anteile hat, zahlt doppelt so viel wie jemand mit 1 Anteil.','Someone with 2 parts pays twice as much as someone with 1 part.'):rest(p,t,d)};info.setAttribute('role','status');r.say=say;
  const list=d.mode==='extra'?p.data.people.map(x=>x.id):d.who,at=d.mode==='parts'?d.parts:d.extra;
  how.append(k.grid(list.map(id=>{const f=k.field(personName(p,id)+(d.mode==='extra'?' · '+t('nur für sich','just for them'):''),d.mode==='parts'?k.input(id,'number',{min:1,max:100,step:1,inputMode:'numeric'},at,'-part'):k.input(id,'text',{inputMode:'decimal',placeholder:'0',autocomplete:'off'},at,'-own'));f.querySelector('input').addEventListener('input',say);return f})),info);say();
 }
 out.push(how);return out;
}
function entryForm(c,fixed){
 const {p,t,r}=c,d=r.form,k=c.kit();
 const amount=k.field(moneyLabel(t,t('Betrag','Amount')),k.input('amount','text',{inputMode:'decimal',autocomplete:'off',placeholder:'0,00'}));amount.querySelector('input').addEventListener('input',()=>r.say?.());
 const base=k.part('',k.grid(amount,k.field(t('Wofür?','What for?'),k.input('title','text',{maxLength:100,placeholder:fixed?t('Zum Beispiel Miete','For example rent'):t('Zum Beispiel Wocheneinkauf','For example weekly shop')})),k.field(t('Wer hat bezahlt?','Who paid?'),k.select('payer',personOptions(p))),k.field(t('Kategorie','Category'),k.select('category',options(t,KITTY_KINDS)))));
 const time=fixed?k.part(t('Wann?','When?'),k.grid(k.field(t('Wie oft?','How often?'),k.select('every',options(t,EVERY))),k.field(t('Nächstes Mal','Next time'),k.input('next','date')),k.field(t('Endet am (freiwillig)','Ends on (optional)'),k.input('until','date'))),k.toggle('paused',t('Gerade pausieren','Pause for now'))):null;
 const extra=fold(p,t('Datum, Notiz, Geld zurück','Date, Note, Money Back'),!!(d.note||d.back||d.date!==p.data.today&&!fixed),k.grid(fixed?[]:k.field(t('Datum','Date'),k.input('date','date',{max:p.data.today})),k.field(t('Notiz','Note'),k.area('note',{maxLength:500,rows:2}))),k.toggle('back',t('Geld zurück, zum Beispiel Pfand oder eine Rückzahlung','Money back, for example a deposit or a refund')));
 const save=()=>{
  const x=split(d);if(x.error)return c.fail(t('Bitte einen Betrag eintragen, zum Beispiel 24,50.','Please enter an amount, for example 24.50.'));
  if(!x.value.title)x.value.title=word(t,KITTY_KINDS,d.category);if(!d.who.length&&d.mode!=='extra')return c.fail(t('Bitte wählen, für wen es war.','Please choose who it was for.'));
  c.send(fixed?{action:'kitty_repeat_save',...x.value,every:d.every,next:d.next,until:d.until,paused:d.paused,...(d.id?{id:d.id}:{})}:{action:d.id?'kitty_edit':'kitty_add',...x.value,date:d.date,...(d.id?{id:d.id}:{})},t('Gespeichert.','Saved.'),()=>{r.months={}});
 };
 return c.editor(fixed?d.id?t('Feste Kosten bearbeiten','Edit Fixed Cost'):t('Feste Kosten anlegen','Add a Fixed Cost'):d.id?t('Ausgabe bearbeiten','Edit Expense'):t('Ausgabe eintragen','Add an Expense'),[base,time,splitPart(c,k),extra],save);
}
function settleForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),list=[...personOptions(p),...Object.entries(p.data.kitty.former||{})];
 return c.editor(t('Zahlung eintragen','Record a Payment'),[hint(p,t('Hier trägst du ein, dass Geld geflossen ist. Überwiesen wird dabei nichts.','Record here that money has changed hands. Nothing is transferred by this.')),
  k.grid(k.field(t('Von','From'),k.select('from',list)),k.field(t('An','To'),k.select('to',list)),k.field(moneyLabel(t,t('Betrag','Amount')),k.input('amount','text',{inputMode:'decimal',autocomplete:'off'})),k.field(t('Datum','Date'),k.input('date','date',{max:p.data.today})))],
  ()=>{const cents=readMoney(d.amount);if(!cents)return c.fail(t('Bitte einen Betrag eintragen, zum Beispiel 24,50.','Please enter an amount, for example 24.50.'));if(d.from===d.to)return c.fail(t('Bitte zwei verschiedene Personen wählen.','Please choose two different people.'));c.send({action:'kitty_settle',from:d.from,to:d.to,cents,date:d.date},t('Eingetragen.','Recorded.'))},{saveName:t('Eintragen','Record')});
}
function setForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),rows=[];
 if(me(p))rows.push(k.part(t('So bekommst du dein Geld','How People Pay You'),k.field(t('IBAN, PayPal-Link oder was du möchtest','IBAN, PayPal link or whatever you like'),k.area('pay',{maxLength:120,rows:2})),hint(p,t('Steht bei allen, die dir etwas schulden, mit einem Knopf zum Kopieren.','Shown to everyone who owes you something, with a button to copy it.'))));
 rows.push(k.part(t('Erinnerung','Reminder'),k.field(t('An offene Beträge erinnern','Remind about open amounts'),k.select('day',[[0,t('Nicht erinnern','Do not remind')],...[1,5,10,15,20,25,28].map(n=>[n,t('Am '+n+'. jedes Monats','On day '+n+' of every month')])])),hint(p,t('Um 18 Uhr bekommt eine Nachricht, wer noch etwas schuldet.','At 6 pm everyone who still owes something gets a message.'))));
 return c.editor(t('Zahlungsdaten und Erinnerung','Payment Details and Reminder'),rows,async()=>{const pay=d.pay,day=Number(d.day);if(me(p)&&pay!==(p.data.kitty.pay[me(p)]||'')&&!await flatSend(p,t,{action:'kitty_pay',text:pay},{r}))return;if(r.form&&day!==(p.data.kitty.remind||0)&&!await flatSend(p,t,{action:'kitty_remind',day},{r}))return;c.done();p.notice=t('Gespeichert.','Saved.');p.render()});
}

// ---- overview ----------------------------------------------------------------------------------------------------------
function quick(c,view){
 const {p,t,r}=c,d=r.quick??={amount:'',title:''},k=fields(p,{},d,c.view),box=el(p,'form',null,'flat-quick'),mine=me(p);
 const amount=k.input('amount','text',{inputMode:'decimal',autocomplete:'off',placeholder:'0,00'}),title=k.input('title','text',{maxLength:100,placeholder:t('Einkauf','Groceries'),autocomplete:'off'});
 const go=async()=>{const cents=readMoney(d.amount);if(!cents){r.quickError=t('Bitte einen Betrag eintragen, zum Beispiel 24,50.','Please enter an amount, for example 24.50.');p.render();p.shadowRoot.querySelector('.flat-quick input')?.focus();return}r.quickError='';if(await flatSend(p,t,{action:'kitty_add',title:d.title.trim()||t('Einkauf','Groceries'),cents,payer:mine,people:everyone(p)},{notice:money(p,cents)+' '+t('für alle eingetragen.','recorded for everyone.')})){r.quick=null;r.months={};p.render()}};
 box.addEventListener('submit',e=>{e.preventDefault();go()});box.append(el(p,'h2',t('Ich habe für alle bezahlt','I paid for everyone')),k.grid(k.field(moneyLabel(t,t('Betrag','Amount')),amount),k.field(t('Wofür?','What for?'),title)));
 const submit=button(p,t('Eintragen','Add'),go,'active');submit.dataset.kittyQuick='';box.append(...problem(p,r.quickError),foot(p,submit,button(p,t('Anders aufteilen','Split Differently'),()=>{const cents=d.amount;c.show('entry',draft(p,null,{amount:cents,title:d.title}));r.quick=null})));const s=section(p,'');s.append(box);view.append(s);
}
function overview(c,view){
 const {p,t}=c,k=p.data.kitty,mine=me(p),sum=k.balances[mine]||0,box=el(p,'section',null,'care-section flat-balance'),state=el(p,'p',mine?balanceText(p,t,sum):k.transfers.length?t('Noch nicht ausgeglichen','Not settled yet'):t('Alles ausgeglichen','All settled'),'flat-sum');
 state.classList.toggle('is-plus',sum>0);state.classList.toggle('is-minus',sum<0);box.append(state);
 // What concerns this person comes first.
 const near=x=>x.from===mine||x.to===mine?0:1;for(const x of [...k.transfers].sort((a,b)=>near(a)-near(b))){
  const own1=x.from===mine,own2=x.to===mine,who=el(p,'span',null,'flat-pair');who.append(face(p,x.from),own(el(p,'strong',own1?t('Du','You'):personName(p,x.from))),el(p,'span','→','flat-arrow'),face(p,x.to),own(el(p,'strong',own2?t('dich','you'):personName(p,x.to))));label(who,(own1?t('Du','You'):personName(p,x.from))+' '+t('an','to')+' '+(own2?t('dich','you'):personName(p,x.to))+': '+money(p,x.cents));who.setAttribute('role','img');
  const done=own1||own2||admin(p)?button(p,own2?t('Eingang bestätigen','Confirm Receipt'):t('Als bezahlt markieren','Mark as Paid'),()=>c.show('settle',{from:x.from,to:x.to,amount:typedMoney(p,x.cents),date:p.data.today}),own1?'active':''):null;if(done)done.dataset.kittyPaid=x.from+'|'+x.to;
  const line=row(p,[who],[own(el(p,'span',money(p,x.cents),'flat-money')),done]);line.classList.add('flat-owe');const pay=own1&&k.pay[x.to];
  if(pay){const extra=el(p,'div',null,'flat-pay');extra.append(own(el(p,'span',pay)),copyButton(p,t,pay));line.append(extra)}box.append(line);
 }
 if(k.transfers.length>1)box.append(hint(p,t('So wenige Zahlungen wie möglich: Danach ist alles ausgeglichen.','As few payments as possible: after these, everything is settled.')));view.append(box);
 if(mine)quick(c,view);
 const last=k.entries.slice(0,5),list=section(p,t('Zuletzt','Latest'),...last.map(x=>entryRow(c,x)));if(!last.length)list.append(el(p,'p',t('Noch keine Ausgabe eingetragen.','No expense entered yet.'),'caption'));
 if(k.count>last.length)list.append(foot(p,button(p,t('Alle Einträge','All Entries'),()=>{c.r.part='entries';p.render()})));view.append(list);
}
function entryRow(c,x){
 const {p,t,r}=c,mine=me(p),part=x.shares?.[mine]||0,who=Object.keys(x.shares||{}),all=who.length===(p.data.people||[]).length&&who.every(id=>p.data.people.some(y=>y.id===id));
 const lines=[own(el(p,'strong',x.title)),el(p,'small',(x.cents<0?t('Geld zurück an ','Money back to '):t('Bezahlt von ','Paid by '))+personName(p,x.payer)+' · '+displayDate(x.date)),el(p,'small',(all?t('Für alle','For everyone'):t('Für ','For ')+names(p,who))+(mine&&part?' · '+t('dein Anteil ','your share ')+money(p,part):''))];
 if(x.note)lines.push(own(el(p,'small',x.note)));if(x.gone)lines.push(el(p,'small',t('Gelöscht','Deleted')+(x.gone.actor?' · '+x.gone.actor:''),'care-late'));else if(x.changed)lines.push(el(p,'small',t('Geändert von ','Changed by ')+x.changed.actor));
 const items=[];if(x.mine&&x.gone)items.push(menu(p,t('Wiederherstellen','Restore'),'restore',()=>{r.months={};c.send({action:'kitty_restore',id:x.id},t('Wieder da.','Restored.'))}));
 else if(x.mine){items.push(menu(p,t('Bearbeiten','Edit'),'edit',()=>c.show('entry',draft(p,x))));items.push(removeButton(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Diese Ausgabe löschen? Sie bleibt 30 Tage sichtbar und kann zurückgeholt werden.','Delete this expense? It stays visible for 30 days and can be restored.')+'\n'+x.title)){r.months={};c.send({action:'kitty_delete',id:x.id},t('Gelöscht.','Deleted.'))}}))}
 if(!x.gone)items.push(menu(p,t('Noch einmal eintragen','Enter Again'),'copy',()=>c.show('entry',{...draft(p,x),id:'',date:p.data.today})));
 const n=row(p,lines,[own(el(p,'span',money(p,x.cents),'flat-money')),more(p,t,x.title,items)]);n.classList.toggle('is-gone',!!x.gone);n.dataset.kittyEntry=x.id;return n;
}

// ---- entries by month --------------------------------------------------------------------------------------------------
const lastDay=month=>plus(plus(month+'-28',5).slice(0,7)+'-01',-1);
async function load(c,month){
 const {p,t,r}=c;if(r.loading===month)return;r.loading=month;const x=await ask(p,t,{action:'kitty_period',from:month+'-01',to:lastDay(month)});r.loading='';if(x){r.months[month]={...x,stamp:p.data.revision}}if(p.tab==='kitty')p.render();
}
function entries(c,view){
 const {p,t,r}=c,k=p.data.kitty,list=Object.keys(k.months),month=r.month&&r.month<=p.data.today.slice(0,7)?r.month:p.data.today.slice(0,7);r.months??={};
 const nav=el(p,'div',null,'flat-month'),step=n=>{const d=new Date(month+'-15T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);r.month=d.toISOString().slice(0,7);p.render()},prev=label(button(p,'‹',()=>step(-1)),t('Vorheriger Monat','Previous Month')),next=label(button(p,'›',()=>step(1)),t('Nächster Monat','Next Month'));next.disabled=month>=p.data.today.slice(0,7);nav.append(prev,el(p,'h2',displayMonth(month)),next);view.append(nav);
 const sum=k.months[month],data=r.months[month];
 if(sum){
  const box=el(p,'section',null,'care-section flat-numbers'),tiles=el(p,'div',null,'flat-tiles');for(const [name,v] of [[t('Alle zusammen','Everyone Together'),sum.cents],...(me(p)?[[t('Dein Anteil','Your share'),sum.mine]]:[])]){const x=el(p,'div');x.append(el(p,'small',name),own(el(p,'strong',money(p,v))));tiles.append(x)}box.append(tiles);
  const kinds=Object.entries(sum.categories).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),top=kinds[0]?.[1]||1;if(kinds.length>1){const bars=el(p,'dl',null,'flat-bars');for(const [id,v] of kinds){const x=el(p,'div'),bar=el(p,'i');bar.style.width=Math.max(2,Math.round(v/top*100))+'%';bar.setAttribute('aria-hidden','true');x.append(el(p,'dt',word(t,KITTY_KINDS,id)),own(el(p,'dd',money(p,v))),bar);bars.append(x)}box.append(bars)}view.append(box);
 }
 // The newest entries are here already. Older months are fetched when somebody opens them.
 const known=k.entries.filter(x=>x.date.startsWith(month)),paid=k.settlements.filter(x=>x.date.startsWith(month)),whole=k.count<=k.entries.length||k.entries.at(-1)?.date.slice(0,7)<month;
 if(!whole&&data?.stamp!==p.data.revision)load(c,month);
 const rows=whole||!data?known:data.entries,pays=whole||!data?paid:data.settlements,box=section(p,t('Ausgaben','Expenses'),...rows.map(x=>entryRow(c,x)));
 if(!rows.length)box.append(el(p,'p',r.loading?t('Lädt …','Loading …'):t('In diesem Monat ist nichts eingetragen.','Nothing entered in this month.'),'caption'));view.append(box);
 if(pays.length)view.append(section(p,t('Zahlungen untereinander','Payments Between You'),...pays.map(x=>{const items=x.mine&&!x.gone?[removeButton(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Diese Zahlung löschen? Der Betrag ist dann wieder offen.','Delete this payment? The amount is open again then.')))c.send({action:'kitty_settle_delete',id:x.id},t('Gelöscht.','Deleted.'),()=>{r.months={}})})]:[];const n=row(p,[own(el(p,'strong',personName(p,x.from)+' → '+personName(p,x.to))),el(p,'small',displayDate(x.date)+(x.gone?' · '+t('Gelöscht','Deleted'):''))],[own(el(p,'span',money(p,x.cents),'flat-money')),items.length?more(p,t,personName(p,x.from),items):null]);n.classList.toggle('is-gone',!!x.gone);return n})));
 view.append(foot(p,button(p,t('Als Tabelle speichern','Save as a Table'),()=>saveTable(c,list))));
}
/** Everything as a file for a spreadsheet. Made on the device, nothing leaves it. */
async function saveTable(c,list){
 const {p,t}=c,from=(list.at(-1)||p.data.today.slice(0,7)).slice(0,4)+'-01-01',x=await ask(p,t,{action:'kitty_period',from:c.p.data.kitty.count>c.p.data.kitty.entries.length?'2000-01-01':from,to:p.data.today});if(!x)return;
 // A cell that starts like a formula gets an apostrophe, so that no spreadsheet runs it.
 const cell=v=>{const s=String(v??'');return '"'+(/^[=+\-@\t\r]/.test(s)&&!/^-?\d+([.,]\d+)?$/.test(s)?"'":'')+s.replace(/"/g,'""')+'"'},amount=v=>(v/100).toFixed(2).replace('.',p.getAttribute('lang')==='en'?'.':','),who=[...new Set([...(p.data.people||[]).map(x=>x.id),...x.entries.flatMap(y=>Object.keys(y.shares))])],name=id=>x.names[id]||'';
 const rows=[[t('Datum','Date'),t('Wofür?','What for?'),t('Kategorie','Category'),t('Bezahlt von','Paid by'),t('Betrag','Amount'),...who.map(name),t('Notiz','Note')],...x.entries.filter(y=>!y.gone).map(y=>[y.date,y.title,word(t,KITTY_KINDS,y.category),name(y.payer),amount(y.cents),...who.map(id=>amount(y.shares[id]||0)),y.note]),...x.settlements.filter(y=>!y.gone).map(y=>[y.date,name(y.from)+' → '+name(y.to),t('Zahlung','Payment'),name(y.from),amount(y.cents),...who.map(()=>''),''])];
 const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(y=>y.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'})),a=el(p,'a');a.href=url;a.download='alltagshub-'+t('kasse','kitty')+'-'+p.data.today+'.csv';p.shadowRoot.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function fixed(c,view){
 const {p,t}=c,list=p.data.kitty.repeats,box=section(p,'',hint(p,t('Miete, Strom, Internet: einmal anlegen, danach trägt sich jeder Betrag am passenden Tag von allein ein.','Rent, power, internet: add it once, then every amount is entered by itself on the right day.')));
 for(const x of list){const items=x.mine?[menu(p,t('Bearbeiten','Edit'),'edit',()=>c.show('fixed',draft(p,x))),removeButton(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Diese festen Kosten löschen? Schon eingetragene Beträge bleiben.','Delete this fixed cost? Amounts already entered stay.')+'\n'+x.title))c.send({action:'kitty_repeat_delete',id:x.id},t('Gelöscht.','Deleted.'))})]:[];
  box.append(row(p,[own(el(p,'strong',x.title)),el(p,'small',word(t,EVERY,x.every)+' · '+t('Bezahlt von ','Paid by ')+personName(p,x.payer)),el(p,'small',x.paused?t('Pausiert','Paused'):t('Nächstes Mal ','Next time ')+displayDate(x.next),x.paused?'care-late':'')],[own(el(p,'span',money(p,x.cents),'flat-money')),items.length?more(p,t,x.title,items):null]))}
 box.append(foot(p,button(p,t('+ Feste Kosten','+ Fixed Cost'),()=>c.show('fixed',draft(p,null,{category:FIXED[0],title:''})),list.length?'':'active')));view.append(box);
}

export const page=flatPage({id:'kitty',title:['Kasse','Kitty'],parts:[['overview',['Überblick','Overview']],['entries',['Einträge','Entries']],['fixed',['Feste Kosten','Fixed Costs']]],
 fresh:()=>({months:{},quick:null}),
 head:c=>{const {p,t}=c,k=p.data.kitty;return {add:[t('+ Ausgabe','+ Expense'),()=>c.show('entry',draft(p))],more:[menu(p,t('Zahlung eintragen','Record a Payment'),'copy',()=>{const x=k.transfers.find(x=>x.from===me(p)||x.to===me(p))||k.transfers[0],ids=p.data.people.map(y=>y.id);c.show('settle',{from:x?.from||me(p)||ids[0],to:x?.to||ids.find(y=>y!==(me(p)||ids[0]))||ids[0],amount:x?typedMoney(p,x.cents):'',date:p.data.today})}),menu(p,t('Zahlungsdaten und Erinnerung','Payment Details and Reminder'),'bell',()=>c.show('settings',{pay:k.pay[me(p)]||'',day:k.remind||0}))]}},
 views:{overview,entries,fixed},forms:{entry:c=>entryForm(c,false),fixed:c=>entryForm(c,true),settle:settleForm,settings:setForm,start_add:c=>['entry',draft(c.p)]}});

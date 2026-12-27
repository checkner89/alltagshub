// The contract of a car on the vehicles page: leased, financed or paid. The numbers come from
// vehicle-contract.js, the small page helpers from vehicles-ui.js.
import {CHECKS,contractView,endAfter,monthsBetween} from './vehicle-contract.js?v=0.92.0-beta.9';
import {distance,distanceUnit,storedDistance} from './units.js?v=0.92.0-beta.9';
import {displayDate} from './design-system.js?v=0.92.0-beta.9';
import {priced} from './money.js?v=0.92.0-beta.9';

const MILE=1.609344;
const TASKS={appointment:['Termin für die Rückgabe vereinbaren','Arrange the return appointment'],damage:['Schäden ansehen und Fotos machen','Check for damage and take photos'],papers:['Serviceheft, Rechnungen und Fahrzeugschein bereitlegen','Have the service record, invoices and registration ready'],keys:['Alle Schlüssel und Ladekabel zusammensuchen','Collect all keys and charging cables'],wheels:['Zweiten Radsatz und Zubehör einpacken','Pack the second set of wheels and accessories'],next:['Klären, welches Auto danach kommt','Decide which car comes next']};
const far=(h,km)=>h.num(distance(km))+' '+distanceUnit();
// A forecast is no measurement: round it, so it does not look more exact than it is.
const rough=km=>{const n=distance(km),step=Math.abs(n)>=1000?100:10;return Math.round(n/step)*step};
const about=(h,km)=>h.num(rough(km))+' '+distanceUnit();
const aboutMoney=(h,cents)=>h.money(cents>=10000?Math.round(cents/1000)*1000:Math.round(cents/100)*100);
const perKm=cents=>cents==null?'':distanceUnit()==='mi'?cents*MILE:cents;
const count=(t,n,one,many)=>n+' '+(n===1?one:many);
const months=(t,n)=>count(t,n,t('Monat','month'),t('Monate','months'));
export const left=(t,view)=>view.left<=60?count(t,view.left,t('Tag','day'),t('Tage','days')):months(t,Math.round(view.left/30.4375));
export const heading=(t,c)=>c.kind==='lease'?t('Leasing','Leasing'):t('Finanzierung','Financing');
export {contractView};

/** One short line for widgets: only when there is something to know. */
export function contractHint(t,v,today,live){
 const view=contractView(v,today,live);if(!view||view.state!=='running')return '';
 if(view.verdict==='over')return t('Voraussichtlich zu viel: ','Probably too much: ')+rough(view.over).toLocaleString(t('de-DE','en-GB'))+' '+distanceUnit();
 return view.remind&&!view.noted?(view.kind==='lease'?t('Rückgabe am ','Return on '):t('Vertrag endet am ','Contract ends on '))+displayDate(v.contract.end):'';
}

/** The way in as long as nothing is recorded, or a quiet line for a car that is paid. */
export function contractRow(p,t,h,r,v){
 const row=h.el('div',null,'vehicle-line'),copy=h.el('div',null,'vehicle-line-copy'),paid=v.contract?.kind==='owned',open=v.contract?.open===true;
 if(open){row.dataset.open='';copy.append(h.el('strong',heading(t,v.contract)),h.el('small',v.contract.kind==='lease'?t('Es fehlen noch Ende und Kilometer. Dann rechnet Alltagshub mit.','The end and the distance are still missing. Then Alltagshub keeps count.'):t('Es fehlen noch Laufzeit und Rate. Dann siehst du, wie lange es noch läuft.','Term and rate are still missing. Then you see how long it runs.')))}
 else copy.append(h.el('strong',t('Finanziert oder geleast?','Financed or leased?')),h.el('small',paid?t('Das Auto ist bezahlt.','The car is paid for.'):t('Behalte Laufzeit, Kilometer und Rückgabe im Blick.','Keep term, distance and return in view.')));
 const actions=h.el('div',null,'vehicle-actions'),go=h.button(paid?t('Ändern','Change'):t('Eintragen','Enter'),()=>openContract(p,r,v));go.dataset.contractOpen='';go.setAttribute('aria-label',t('Finanzierung oder Leasing eintragen: ','Enter financing or leasing: ')+v.name);
 actions.append(go);row.append(copy,actions);return row;
}
export function openContract(p,r,v){
 const c=v.contract||{},cents=x=>x==null?'':(x/100).toFixed(2).replace('.',p.getAttribute('lang')==='en'?'.':','),part=x=>x==null?'':String(Number((perKm(x)/100).toFixed(4))).replace('.',p.getAttribute('lang')==='en'?'.':',');
 r.draft={kind:'contract',vehicle:v.id,version:v.version,stored:c,type:c.kind||'lease',start:c.start||'',end:c.end||'',months:c.start?monthsBetween(c.start,c.end):'',partner:c.partner||'',number:c.number||'',note:c.note||'',
  start_odometer:c.start_odometer==null?'':distance(c.start_odometer),km:c.km==null?'':distance(c.km),km_per:c.km_per||'year',tolerance:c.tolerance?distance(c.tolerance):'',extra:part(c.extra_cents),credit:part(c.credit_cents),
  rate:cents(c.rate_cents),down:cents(c.down_cents),final:cents(c.final_cents),remind_days:String(c.remind_days??90),share_costs:c.share_costs===true};
 p.render();
}

export function contractEditor(p,t,h,r,view,v){
 const d=r.draft,box=h.el('section',null,'vehicle-editor'),lease=d.type==='lease',mi=distanceUnit()==='mi';box.dataset.contractEditor='';
 box.append(h.el('h2',t('Finanzierung und Leasing','Financing and Leasing')));
 const kinds=h.el('div',null,'segmented');kinds.setAttribute('role','group');kinds.setAttribute('aria-label',t('Wie gehört euch das Auto?','How do you hold the car?'));
 for(const [key,label] of [['owned',t('Bezahlt','Paid')],['finance',t('Finanziert','Financed')],['lease',t('Geleast','Leased')]]){const b=h.button(label,()=>{d.type=key;p.render();p.shadowRoot.querySelector('[data-contract-kind="'+key+'"]')?.focus({preventScroll:true})});b.dataset.contractKind=key;b.setAttribute('aria-pressed',String(d.type===key));kinds.append(b)}
 box.append(kinds);
 const group=(title,...fields)=>{const g=h.el('div',null,'vehicle-group');g.setAttribute('role','group');g.setAttribute('aria-label',title);g.append(h.el('h3',title));const grid=h.el('div',null,'vehicle-fields');grid.append(...fields);g.append(grid);box.append(g);return g};
 const text=(key,label,attrs={})=>{const i=h.input('text',d[key],{maxlength:'80',...attrs});i.dataset.contractField=key;h.bindDraft(d,{[key]:i});return h.field(label,i)};
 const whole=(key,label,max=5000000)=>{const i=h.input('number',d[key],{min:'0',max:String(max),inputmode:'numeric'});i.dataset.contractField=key;h.bindDraft(d,{[key]:i});return h.field(label,i)};
 const amount=(key,label)=>text(key,priced(label),{inputmode:'decimal',maxlength:'14'});
 if(d.type!=='owned'){
  const start=h.input('date',d.start,{required:''}),term=h.input('number',d.months,{min:'1',max:'180',inputmode:'numeric'}),end=h.input('date',d.end,{required:''});
  start.dataset.contractField='start';term.dataset.contractField='months';end.dataset.contractField='end';h.bindDraft(d,{start,months:term,end});
  // Months or the last day: whichever is typed, the other one follows.
  const fill=()=>{const next=endAfter(start.value,Number(term.value));if(next)end.value=d.end=next};
  start.addEventListener('change',()=>{if(term.value)fill()});term.addEventListener('input',fill);
  end.addEventListener('change',()=>{const n=monthsBetween(start.value,end.value);if(n)term.value=d.months=String(n)});
  group(t('Vertrag','Contract'),h.field(lease?t('Leasingbeginn','Lease start'):t('Beginn','Start'),start),h.field(t('Laufzeit in Monaten','Term in months'),term),h.field(lease?t('Letzter Tag','Last day'):t('Ende','End'),end),text('partner',lease?t('Leasinggeber oder Autohaus (optional)','Leasing company or dealer (optional)'):t('Bank oder Autohaus (optional)','Bank or dealer (optional)')),text('number',t('Vertragsnummer (optional)','Contract number (optional)'),{maxlength:'60'}));
  const per=h.select([['year',t('pro Jahr','per year')],['total',t('für die ganze Laufzeit','for the whole term')]],d.km_per);per.dataset.contractField='km_per';h.bindDraft(d,{km_per:per});
  const km=group(t('Kilometer','Distance'),whole('km',lease?(mi?t('Vereinbarte Meilen','Agreed miles'):t('Vereinbarte Kilometer','Agreed kilometres')):(mi?t('Vereinbarte Meilen (optional)','Agreed miles (optional)'):t('Vereinbarte Kilometer (optional)','Agreed kilometres (optional)'))),h.field(t('Gilt','Applies'),per),whole('start_odometer',t('Kilometerstand bei Übergabe','Odometer at handover')),whole('tolerance',mi?t('Freigrenze in Meilen (optional)','Free allowance in miles (optional)'):t('Freigrenze in Kilometern (optional)','Free allowance in kilometres (optional)'),100000),amount('extra',mi?t('Preis je Meile zu viel (€, optional)','Price per extra mile (€, optional)'):t('Preis je Kilometer zu viel (€, optional)','Price per extra kilometre (€, optional)')),amount('credit',mi?t('Erstattung je Meile zu wenig (€, optional)','Refund per unused mile (€, optional)'):t('Erstattung je Kilometer zu wenig (€, optional)','Refund per unused kilometre (€, optional)')));
  km.append(h.el('small',mi?t('Alles davon steht in deinem Vertrag. Die Freigrenze sind Meilen, die am Ende nichts kosten.','You find all of this in your contract. The free allowance is distance that costs nothing at the end.'):t('Alles davon steht in deinem Vertrag. Die Freigrenze sind Kilometer, die am Ende nichts kosten, oft 2.500.','You find all of this in your contract. The free allowance is distance that costs nothing at the end, often 2,500 km.')));
  const pay=group(t('Zahlungen','Payments'),amount('rate',t('Monatsrate (€, optional)','Monthly rate (€, optional)')),amount('down',lease?t('Sonderzahlung am Anfang (€, optional)','Initial payment (€, optional)'):t('Anzahlung (€, optional)','Deposit (€, optional)')),...(lease?[]:[amount('final',t('Schlussrate (€, optional)','Final payment (€, optional)'))]));
  const share=h.input('checkbox','');share.checked=d.share_costs;share.setAttribute('role','switch');share.dataset.contractField='share_costs';h.bindDraft(d,{share_costs:share});
  const line=h.el('label',null,'checkline setting-switch');line.append(share,h.el('span',t('Beträge für alle Erwachsenen zeigen','Show amounts to all adults')));
  pay.append(line,h.el('small',t('Sonst sehen nur Admins, was das Auto kostet. Kilometer und Laufzeit sehen alle.','Otherwise only admins see what the car costs. Everyone sees distance and term.')));
  const remind=h.select([['0',t('Nicht erinnern','No reminder')],...[30,60,90,180].map(n=>[String(n),n+' '+t('Tage vorher','days before')]),...([0,30,60,90,180].includes(Number(d.remind_days))?[]:[[d.remind_days,d.remind_days+' '+t('Tage vorher','days before')]])],d.remind_days);remind.dataset.contractField='remind_days';h.bindDraft(d,{remind_days:remind});
  group(t('Ende im Blick','Before It Ends'),h.field(lease?t('An die Rückgabe erinnern','Remind of the return'):t('An das Vertragsende erinnern','Remind of the end'),remind),text('note',t('Notiz (optional)','Note (optional)'),{maxlength:'300'}));
 }else box.append(h.el('p',t('Dann gibt es hier nichts weiter zu tun.','Then there is nothing else to do here.'),'caption'));
 const bad=message=>{r.error=message;p.render();p.shadowRoot.querySelector('.vehicles-view>.error')?.focus?.({preventScroll:true})};
 const save=h.button(t('Speichern','Save'),()=>{
  const s=d.stored||{},money=(key,was)=>{if(String(d[key]??'').trim()==='')return null;const n=h.euroToCents(d[key]);if(n===null)throw Error(t('Bitte prüfe die Beträge.','Please check the amounts.'));return n};
  const rate=(key,was)=>{const n=h.decimal(h.plain(d[key]));if(String(d[key]??'').trim()==='')return null;if(n===null||n<0)throw Error(t('Bitte prüfe die Beträge.','Please check the amounts.'));return Number((n*100/(mi?MILE:1)).toFixed(3))};
  const back=(key,was)=>d[key]===''||d[key]==null?null:storedDistance(d[key],was);
  let contract={kind:d.type};
  if(d.type!=='owned'){
   if(!d.start||!d.end){bad(t('Bitte Beginn und Laufzeit eintragen.','Please enter start and term.'));return}
   try{contract={...contract,start:d.start,end:d.end,partner:d.partner,number:d.number,note:d.note,start_odometer:back('start_odometer',s.start_odometer),km:back('km',s.km),km_per:d.km_per,tolerance:back('tolerance',s.tolerance),extra_cents:rate('extra'),credit_cents:rate('credit'),rate_cents:money('rate'),down_cents:money('down'),final_cents:lease?null:money('final'),remind_days:Number(d.remind_days),share_costs:d.share_costs===true}}catch(e){bad(e.message);return}
  }
  h.send({action:'vehicle_contract',vehicle:d.vehicle,version:d.version,contract},d.type==='owned'?t('Gespeichert.','Saved.'):t('Vertrag gespeichert.','Contract saved.'));
 },'active');
 const actions=h.el('div',null,'vehicle-actions');actions.append(h.button(t('Abbrechen','Cancel'),()=>{r.draft=null;p.render()}),save);
 if(d.stored?.start)actions.append(h.button(t('Vertrag entfernen','Remove Contract'),async()=>{if(await p.confirmDialog(t('Vertrag entfernen? Tankbuch, Wartung und Kilometerstände bleiben.','Remove the contract? Fuel log, maintenance and odometer readings stay.')+'\n'+v.name))h.send({action:'vehicle_contract',vehicle:d.vehicle,version:d.version,contract:{kind:'owned'}},t('Vertrag entfernt.','Contract removed.'))},'danger'));
 box.append(actions);view.append(box);
}

/** Odometer by hand, for cars without a sensor and between two fuel ups. */
export function readingEditor(p,t,h,r,view,v){
 const d=r.draft,box=h.el('section',null,'vehicle-editor');box.dataset.readingEditor='';box.append(h.el('h2',t('Kilometerstand eintragen','Enter Odometer')));
 const day=h.input('date',d.date,{max:p.data.today}),odo=h.input('number',d.odometer??'',{min:'0',max:'5000000',inputmode:'numeric'});h.bindDraft(d,{date:day,odometer:odo});
 const grid=h.el('div',null,'vehicle-fields');grid.append(h.field(t('Datum','Date'),day),h.field(t('Kilometerstand','Odometer'),odo));box.append(grid);
 const actions=h.el('div',null,'vehicle-actions');actions.append(h.button(t('Abbrechen','Cancel'),()=>{r.draft=null;p.render()}),h.button(t('Speichern','Save'),()=>{if(!day.value||odo.value===''){r.error=t('Bitte Datum und Kilometerstand eintragen.','Please enter date and odometer.');p.render();return}h.send({action:'vehicle_odometer',vehicle:v.id,date:day.value,odometer:storedDistance(odo.value)},t('Kilometerstand gespeichert.','Odometer saved.'))},'active'));box.append(actions);
 const rows=[...(v.readings||[])].reverse().slice(0,12);
 if(rows.length){const list=h.el('div',null,'vehicle-readings');list.append(h.el('h3',t('Zuletzt eingetragen','Entered last')));
  for(const x of rows){const row=h.el('div',null,'vehicle-row'),copy=h.el('div');copy.append(h.el('strong',far(h,x.odometer)),h.el('small',displayDate(x.date)));row.append(copy);
   if(h.admin){const b=h.button(t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Kilometerstand löschen?','Delete this reading?')+'\n'+displayDate(x.date)+' · '+far(h,x.odometer)))h.send({action:'vehicle_odometer_delete',vehicle:v.id,id:x.id},t('Kilometerstand gelöscht.','Reading deleted.'))});b.setAttribute('aria-label',t('Kilometerstand löschen: ','Delete reading: ')+displayDate(x.date));row.append(b)}
   list.append(row)}
  box.append(list)}
 view.append(box);odo.focus({preventScroll:true});
}

export function contractSection(p,t,h,r,v,live){
 const c=v.contract,view=contractView(v,p.data.today,live),lease=c.kind==='lease',box=h.el('section',null,'vehicle-contract');box.dataset.vehicleContract=v.id;
 const head=h.el('div',null,'head'),name=h.el('div');name.append(h.el('h2',heading(t,c)));if(c.partner)name.append(Object.assign(h.el('small',c.partner),{translate:false}));head.append(name);
 if(h.admin){const edit=h.button(t('Bearbeiten','Edit'),()=>openContract(p,r,v));edit.setAttribute('aria-label',t('Vertrag bearbeiten: ','Edit contract: ')+v.name);edit.dataset.contractOpen='';head.append(edit)}
 box.append(head);
 const tick=(key,done)=>h.send({action:'vehicle_contract_check',vehicle:v.id,key,done},'');
 if(view.remind&&!view.noted){const note=h.el('div',null,'contract-note'),copy=h.el('div');note.setAttribute('role','status');copy.append(h.el('strong',lease?t('Die Rückgabe rückt näher','The return is getting closer'):t('Der Vertrag endet bald','The contract ends soon')),h.el('small',displayDate(c.end)));note.append(copy);if(h.can('vehicle_contract_check'))note.append(h.button(t('Verstanden','Got It'),()=>tick('noted',true)));box.append(note)}
 if(view.verdict){
  const text=h.el('div',null,'contract-verdict');text.dataset.verdict=view.verdict;
  const ended=view.state==='ended',amount=(ended?far:about)(h,Math.abs(view.over));
  text.append(h.el('strong',view.over>0?(ended?t('Zu viel gefahren: ','Driven too far: '):t('Am Ende etwa zu viel: ','Too much at the end, about: '))+amount:view.over<0?(ended?t('Übrig geblieben: ','Left over: '):t('Am Ende etwa übrig: ','Left at the end, about: '))+amount:t('Genau im Plan','Exactly on plan')),
   h.el('small',view.verdict==='close'?t('Das liegt noch in der Freigrenze.','That is still within the free allowance.'):view.verdict==='over'?(c.tolerance?t('Davon über der Freigrenze: ','Of that above the free allowance: ')+(ended?far:about)(h,view.charged):t('Mehr als im Vertrag vereinbart.','More than agreed in the contract.')):t('Ihr bleibt im vereinbarten Rahmen.','You stay within the agreed distance.')));
  box.append(text);
 }
 const bars=h.el('div',null,'contract-bars'),bar=(label,value,max,info)=>{const row=h.el('div'),line=h.el('div'),b=h.el('progress');line.append(h.el('strong',label),h.el('small',info));b.max=max;b.value=Math.min(max,value);b.setAttribute('aria-label',label+': '+Math.round(value/max*100)+' %');row.append(line,b);bars.append(row);return row};
 bar(t('Laufzeit','Term'),view.gone,view.total,view.state==='before'?t('Beginnt am ','Starts on ')+displayDate(c.start):view.state==='ended'?t('Beendet am ','Ended on ')+displayDate(c.end):t('Noch ','Remaining: ')+left(t,view));
 if(view.limit!=null&&view.driven!=null)bar(t('Kilometer','Distance'),view.driven,view.limit,h.num(distance(view.driven))+' / '+far(h,view.limit)).dataset.over=String(view.driven>view.allowed);
 box.append(bars);
 const facts=h.el('div',null,'vehicle-metrics'),fact=(label,value)=>{const m=h.el('div');m.append(h.el('small',label),h.el('strong',value));facts.append(m)};
 if(view.limit!=null){
  if(view.driven!=null&&view.state==='running')fact(t('Bis heute vorgesehen','Planned until today'),far(h,view.allowed));
  if(view.end!=null&&view.state==='running')fact(t('Hochrechnung am Ende','Forecast at the end'),about(h,view.end));
  if(view.month_left!=null&&view.state==='running')fact(t('Noch übrig pro Monat','Left per month'),about(h,view.month_left));
 }
 if(view.extra_cents)fact(t('Nachzahlung, geschätzt','Extra cost, estimated'),aboutMoney(h,view.extra_cents));
 if(view.credit_cents)fact(t('Erstattung, geschätzt','Refund, estimated'),aboutMoney(h,view.credit_cents));
 if(c.rate_cents!=null)fact(t('Monatsrate','Monthly rate'),h.money(c.rate_cents));
 if(view.open_cents)fact(t('Noch zu zahlen','Still to pay'),h.money(view.open_cents));
 if(!lease&&c.final_cents&&view.state!=='ended')fact(t('Davon Schlussrate','Final payment included'),h.money(c.final_cents));
 if(facts.childElementCount)box.append(facts);
 const notes=[];
 if(view.recent_end!=null)notes.push(t('Letzte drei Monate, pro Monat: ','Last three months, per month: ')+about(h,view.recent_month)+' · '+t('so weitergefahren am Ende: ','at that pace in the end: ')+about(h,view.recent_end));
 if(view.limit!=null&&view.driven!=null&&view.state==='running'&&view.end==null)notes.push(t('Die Hochrechnung beginnt nach dem ersten Monat.','The forecast starts after the first month.'));
 if(view.limit!=null&&view.driven==null&&view.state==='running')notes.push(t('Für die Hochrechnung fehlt noch ein Kilometerstand.','The forecast still needs an odometer reading.'));
 if(view.driven!=null&&view.on)notes.push(t('Letzter Kilometerstand: ','Latest odometer reading: ')+displayDate(view.on));
 if(notes.length){const list=h.el('div',null,'contract-facts');for(const text of notes)list.append(h.el('small',text));box.append(list)}
 if(view.limit!=null&&view.state==='running'&&(view.driven==null||view.stale)&&h.can('vehicle_odometer')){const acts=h.el('div',null,'vehicle-actions');acts.append(h.button(t('Kilometerstand eintragen','Enter Odometer'),()=>h.reading()));box.append(acts)}
 if(lease&&view.state!=='before'){
  const done=c.checks||[],list=h.el('details',null,'contract-return'),sum=h.el('summary',t('Rückgabe vorbereiten','Prepare the Return'));
  sum.append(h.el('small',CHECKS.filter(x=>done.includes(x)).length+' '+t('von','of')+' '+CHECKS.length));list.open=r.returnOpen??view.remind;list.addEventListener('toggle',()=>{r.returnOpen=list.open});list.append(sum);
  for(const key of CHECKS){const line=h.el('label',null,'checkline'),i=h.input('checkbox','');i.checked=done.includes(key);i.dataset.contractCheck=key;i.disabled=!h.can('vehicle_contract_check');i.addEventListener('change',()=>{r.returnOpen=true;tick(key,i.checked)});line.append(i,h.el('span',t(...TASKS[key])));list.append(line)}
  box.append(list);
 }
 if(c.note)box.append(Object.assign(h.el('p',c.note,'caption'),{translate:false}));
 return box;
}

export const CONTRACT_CSS=String.raw`
.vehicle-contract{display:grid;gap:16px;min-width:0}
.vehicle-contract>*{margin:0!important;min-width:0}
.vehicle-contract>.head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.vehicle-contract>.head>div{display:grid;gap:2px;min-width:0}.vehicle-contract>.head h2{margin:0}.vehicle-contract small{color:var(--muted)}
.contract-verdict,.contract-note>div{display:grid;gap:2px}
.contract-verdict strong{font-size:20px;line-height:1.3;text-wrap:balance}
.contract-verdict[data-verdict=over] strong{color:var(--danger)}
.contract-note{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;padding:12px 16px;border-radius:16px;background:var(--tonal,var(--soft))}
.contract-bars{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:16px 24px}
.contract-bars>div{display:grid;gap:8px;min-width:0}
.contract-bars>div>div{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 12px}
.contract-bars progress{width:100%;margin:0}
.contract-return>summary{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;min-height:44px}
.contract-return .checkline{display:flex;align-items:center;gap:12px;min-height:44px;padding-block:6px;box-sizing:border-box}
.contract-facts{display:grid;gap:4px;text-wrap:pretty}
.vehicle-group{display:grid;gap:12px;margin-top:24px}.vehicle-group>*{margin:0}.vehicle-group>.vehicle-fields{align-items:end}.vehicle-group h3,.vehicle-readings h3{margin:0;font-size:17px}
.vehicle-readings{margin-top:24px}.vehicle-readings h3{margin-bottom:12px}
`;

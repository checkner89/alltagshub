// Private finance enhancements; all writes use the existing scoped finance API.
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function installFinanceUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,originalView=Panel.prototype.privateFinanceView,form=Panel.prototype.privateForm,act=Panel.prototype.privateAct,save=Panel.prototype.privateSave,rows=Panel.prototype.privateRows;
 const freq=[['once',t('Einmalig','Once')],['monthly',t('Monatlich','Monthly')],['quarterly',t('Vierteljährlich','Quarterly')],['yearly',t('Jährlich','Yearly')]];
 const freqName=v=>freq.find(x=>x[0]===v)?.[1]||v;
 Panel.prototype.privateFinanceView=function(r){
  const button=(a,l,id='',cls='')=>this.privateButton(a,l,id,cls),money=n=>esc(this.privateMoney(n||0)),year=r.annual;
  let extra='<section><div class="head"><h2>'+t('Regelmäßige Einnahmen & Ausgaben','Recurring income & expenses')+'</h2>'+button('private-fin-new',t('Regelmäßigen Eintrag anlegen','Add recurring entry'),'','active')+'</div><p>'+t('Plane zum Beispiel Miete, Strom oder Gehalt. Automatik ist freiwillig; es werden nur geplante Einträge erstellt, keine Überweisungen ausgelöst.','Plan rent, utilities or salary, for example. Automation is optional and only creates planned entries, not payments.')+'</p>';
  for(const x of r.templates||[]){extra+='<article class="private-row"><div class="private-row-main"><strong>'+esc(x.title)+'</strong><small>'+esc(x.category+' · '+freqName(x.frequency)+' · '+x.next_date+(x.automatic?' · '+t('Automatisch','Automatic'):''))+'</small></div><div class="private-row-actions"><strong>'+money(x.amount)+'</strong>'+button('private-fin-apply',t('Für heute vormerken','Plan for today'),x.id)+((!x.automatic||r.can_manage)?button('private-fin-edit',t('Bearbeiten','Edit'),x.id)+button('private-fin-delete',t('Löschen','Delete'),x.id,'danger-button'):'')+'</div></article>'}
  if(!r.templates?.length)extra+='<p>'+t('Noch keine regelmäßigen Einträge.','No recurring entries yet.')+'</p>';
  if(r.templates?.some(x=>x.frequency!=='once'))extra+=button('private-fin-generate',t('Fällige Wiederholungen einplanen','Schedule due recurrences'));
  extra+='</section>';
  if(year){const tile=(n,l)=>'<div class="private-metric"><small>'+esc(l)+'</small><strong>'+money(n)+'</strong></div>';extra+='<section><h2>'+t('Jahresübersicht','Annual overview')+' · '+esc(year.year)+'</h2><div class="private-metrics">'+tile(year.booked_income,t('Einnahmen gebucht','Booked income'))+tile(year.booked_expense,t('Ausgaben gebucht','Booked expenses'))+tile(year.planned_income,t('Einnahmen geplant','Planned income'))+tile(year.planned_expense,t('Ausgaben geplant','Planned expenses'))+'</div>'+this.privateChart(year.months||[],x=>x.month,x=>x.booked_expense,x=>this.privateMoney(x),t('Monatliche gebuchte Ausgaben','Monthly booked expenses'))+this.privateChart(year.months||[],x=>x.month,x=>x.booked_income,x=>this.privateMoney(x),t('Monatliche gebuchte Einnahmen','Monthly booked income'))+'</section>'}
  return originalView.call(this,r)+extra;
 };
 Panel.prototype.privateRows=function(items,kind){
  if(kind!=='contracts')return rows.call(this,items,kind);
  return items.map(x=>'<article class="private-row"><div class="private-row-main"><strong>'+esc(x.title)+'</strong><small>'+esc([x.provider,x.next_date,freqName(x.interval)].filter(Boolean).join(' · '))+'</small>'+(x.reference?'<small>'+esc(t('Vertragsreferenz: ','Contract reference: ')+x.reference)+'</small>':'')+(x.cancellation_date?'<small>'+esc(t('Kündigungsfrist: ','Cancellation deadline: ')+x.cancellation_date)+'</small>':'')+(x.note?'<p>'+esc(x.note)+'</p>':'')+'</div><div class="private-row-actions"><strong>'+esc(this.privateMoney(x.amount))+'</strong>'+this.privateButton('private-fin-contract-next',t('Fälligkeit weitersetzen','Advance due date'),x.id)+this.privateButton('private-edit-contracts',t('Bearbeiten','Edit'),x.id)+this.privateButton('private-delete-contracts',t('Löschen','Delete'),x.id,'danger-button')+'</div></article>').join('')||'<p class="empty">'+t('Noch keine Verträge.','No contracts yet.')+'</p>';
 };
 Panel.prototype.privateForm=function(){
  const d=this.privateDraft,r=this.privateRecord;
  if(this.tab!=='finance'||!d)return form.call(this);
  const f=(k,l,type='text',extra='')=>this.privateField(k,l,type,extra),s=(k,l,o)=>this.privateSelect(k,l,o);
  if(d.area==='plan'&&d.collection==='contracts'){const extra=f('provider',t('Anbieter','Provider'),'text','maxlength="120"')+f('reference',t('Vertragsreferenz','Contract reference'),'text','maxlength="160"')+f('cancellation_date',t('Kündigungsfrist (optional)','Cancellation deadline (optional)'),'date');return form.call(this).replace('<div class="private-actions">',extra+'<div class="private-actions">')}
  if(d.area!=='template')return form.call(this);
  const fields=f('title',t('Vorlagenname','Template name'),'text','maxlength="100"')+s('direction',t('Art','Type'),[['expense',t('Ausgabe','Expense')],['income',t('Einnahme','Income')]])+f('amount',t('Betrag in EUR','Amount in EUR'),'text','inputmode="decimal" maxlength="14"')+f('category',t('Kategorie','Category'),'text','maxlength="80"')+s('frequency',t('Wiederholung','Recurrence'),freq)+f('next_date',t('Nächste Fälligkeit','Next due date'),'date')+(r?.can_manage?s('automatic',t('Automatisch geplante Buchungen anlegen','Automatically create planned bookings'),[['no',t('Nein','No')],['yes',t('Ja (nur bei Wiederholung)','Yes (recurring only)')]]):'')+'<label>'+t('Notiz','Note')+'<textarea data-private-field="note" maxlength="1000" rows="3">'+esc(d.note||'')+'</textarea></label>';
  return '<section class="private-form"><div class="head"><h2>'+t('Buchungsvorlage','Booking template')+'</h2>'+this.privateButton('private-cancel',t('Abbrechen','Cancel'))+'</div><div class="fields">'+fields+'</div><div class="private-actions">'+this.privateButton('private-save',t('Speichern','Save'),'','active')+'</div></section>';
 };
 Panel.prototype.privateAct=async function(a,k){
  if(this.tab!=='finance'||!this.privateEnabled()||this.demoActive)return act.call(this,a,k);
  const r=this.privateRecord;
  if(a==='private-edit-contracts'&&!this.privateDraft&&r){const row=r.contracts?.find(x=>x.id===k);if(!row)return;this.privateOpenDraft('plan',{edit:true,id:row.id,collection:'contracts',title:row.title,amount:(row.amount/100).toFixed(2),interval:row.interval,next_date:row.next_date,originalDate:row.next_date,anchor_day:row.anchor_day,provider:row.provider||'',reference:row.reference||'',cancellation_date:row.cancellation_date||'',note:row.note||''});return}
  if(!a.startsWith('private-fin-'))return act.call(this,a,k);
  if(!r||this.busy)return;
  if(this.privateDraft){this.privateError=t('Bitte zuerst den Entwurf speichern oder verwerfen.','Save or discard the draft first.');this.render();return}
  const row=r.templates?.find(x=>x.id===k),base={book_id:r.id,revision:r.revision};
  if(a==='private-fin-new'){this.privateOpenDraft('template',{title:'',direction:'expense',amount:'',category:'',frequency:'once',next_date:this.data.today,automatic:'no',note:''});return}
  if(a==='private-fin-edit'&&row){this.privateOpenDraft('template',{...row,edit:true,amount:(row.amount/100).toFixed(2),originalDate:row.next_date,automatic:row.automatic?'yes':'no'});return}
  if(a==='private-fin-delete'&&row){if(await this.confirmDialog(t('Vorlage löschen?','Delete template?')))await this.privateWrite({...base,area:'template',action:'delete',id:row.id,confirmation:'DELETE'});return}
  if(a==='private-fin-apply'&&row){if(await this.confirmDialog(t('Vorlage als geplante Buchung für heute hinzufügen?','Add template as a planned booking for today?')))await this.privateWrite({...base,area:'template',action:'apply',id:row.id,date:this.data.today});return}
  if(a==='private-fin-generate'){if(await this.confirmDialog(t('Alle bis heute fälligen Wiederholungen als geplante Buchungen anlegen?','Create all recurrences due through today as planned bookings?')))await this.privateWrite({...base,area:'template',action:'generate'});return}
  if(a==='private-fin-contract-next'){if(await this.confirmDialog(t('Vertragsfälligkeit um ein Intervall weitersetzen? Es wird keine Buchung erstellt.','Advance the contract due date by one interval? No booking is created.')))await this.privateWrite({...base,area:'plan',action:'advance',id:k,collection:'contracts'});return}
 };
 Panel.prototype.privateSave=async function(){
  const d=this.privateDraft,r=this.privateRecord;
  if(this.tab!=='finance'||!d||!r||!(d.area==='template'||d.area==='plan'&&d.collection==='contracts'))return save.call(this);
  try{const base={area:d.area,action:d.edit?'edit':'add',id:d.id,revision:d.revision,book_id:r.id,title:d.title,amount:this.privateCents(d.amount),note:d.note||''};if(d.area==='template'){const auto=d.automatic==='yes';if(auto&&d.frequency==='once')throw Error(t('Automatik erfordert eine Wiederholung.','Automatic booking requires recurrence.'));await this.privateWrite({...base,category:d.category,direction:d.direction,frequency:d.frequency,next_date:d.next_date,anchor_day:d.originalDate===d.next_date&&d.anchor_day?d.anchor_day:Number(d.next_date.slice(-2)),automatic:auto})}
  else await this.privateWrite({...base,collection:'contracts',interval:d.interval,next_date:d.next_date,provider:d.provider||'',reference:d.reference||'',cancellation_date:d.cancellation_date||'',anchor_day:d.originalDate===d.next_date&&d.anchor_day?d.anchor_day:Number(d.next_date.slice(-2))})}
  catch(e){this.privateError=e.message||String(e);this.render()}
 };
}

// Private finance enhancements; all writes use the existing scoped finance API.
import {priced} from './money.js?v=0.93.0-beta.7';
import {displayMonth,displayDate} from './design-system.js?v=0.93.0-beta.7';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function installFinanceUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,originalView=Panel.prototype.privateFinanceView,form=Panel.prototype.privateForm,act=Panel.prototype.privateAct,save=Panel.prototype.privateSave,rows=Panel.prototype.privateRows,render=Panel.prototype.render;
 // AH-001: focus moves into a new form and back to the button that opened it.
 Panel.prototype.render=function(...args){render.apply(this,args);if(this.activeDialog||!['finance','family'].includes(this.tab))return;const root=this.shadowRoot;
  if(this.privateFocusFirst&&this.privateDraft){const field=root.querySelector('.private-form [data-private-field]');if(field){this.privateFocusFirst=false;root.querySelector('.private-form')?.scrollIntoView?.({block:'start'});field.focus({preventScroll:true})}}
  else if(this.privateFocusReturn&&!this.privateDraft){const [a,k]=this.privateFocusReturn;const target=[...root.querySelectorAll('[data-action]')].find(x=>x.dataset.action===a&&(x.dataset.id||'')===(k||''))||[...root.querySelectorAll('[data-action]')].find(x=>x.dataset.action===a);if(target){this.privateFocusReturn=null;target.focus({preventScroll:true});target.scrollIntoView?.({block:'center'})}}
 };
 const freq=[['once',t('Einmalig','Once')],['monthly',t('Monatlich','Monthly')],['quarterly',t('Vierteljährlich','Quarterly')],['halfyearly',t('Halbjährlich','Every six months')],['yearly',t('Jährlich','Yearly')]];
 const freqName=v=>freq.find(x=>x[0]===v)?.[1]||v;
 const originalLoad=Panel.prototype.load;if(typeof originalLoad==='function')Panel.prototype.load=async function(...args){const win=this.ownerDocument?.defaultView,result=new URLSearchParams(win?.location?.search||'').get('bank');if(result&&!this.bankReturnHandled){this.bankReturnHandled=true;try{const url=new URL(win.location.href);url.searchParams.delete('bank');win.history.replaceState(win.history.state,'',url.pathname+url.search+url.hash)}catch{}this.tab='finance';this.notice=result==='linked'?t('Bankkonto verbunden. Mit „Jetzt abrufen“ holst du die Buchungen.','Bank account linked. Use “Fetch Now” to get the bookings.'):result==='cancelled'?t('Bankverbindung abgebrochen.','Bank link cancelled.'):t('Bankverbindung nicht möglich. Bitte erneut versuchen.','Bank link failed. Please try again.')}return originalLoad.apply(this,args)};
 // 0.62.0: bank statements (CSV, CAMT) and the optional Enable Banking link.
 const bankState=(p,book=p.privateRecord?.id||'')=>{
  const scope=String(p.hass?.user?.id||'')+'|'+book;
  if(!p.bankUi||p.bankUi.scope!==scope)p.bankUi={scope,book,status:null,loading:false,preview:null,doc:'',name:'',banks:null,error:''};
  return p.bankUi;
 };
 // Bank data and uploaded statements must not survive a profile or book switch.
 const clearPrivate=Panel.prototype.privateClear;
 if(typeof clearPrivate==='function')Panel.prototype.privateClear=function(...args){this.bankUi=null;this.financeContractBook='';return clearPrivate.apply(this,args)};
 const loadBank=async(p,book)=>{
  if(p.privateRecord?.id!==book||p.tab!=='finance')return;const s=bankState(p,book);if(s.loading)return;s.loading=true;
  try{s.status=await p.request('bank',{action:'status',book_id:book});s.error=''}catch(e){s.status={configured:false,admin:false,links:[],unavailable:true}}
  finally{s.loading=false;if(p.bankUi===s&&p.tab==='finance'&&p.privateRecord?.id===book&&s.scope===String(p.hass?.user?.id||'')+'|'+book)p.render()}
 };
 function bankSection(p,r){
  if(!r?.id)return '';const s=bankState(p,r.id);
  if(!s.status&&!s.loading)queueMicrotask(()=>loadBank(p,r.id));
  const st=s.status||{},money=n=>esc(p.privateMoney(n||0)),button=(a,l,id='',cls='')=>p.privateButton(a,l,id,cls);
  let html='<section class="bank-import" data-page-section="finance-bank"><div class="head"><h2>'+t('Kontoauszug & Bank','Statements & Bank')+'</h2>'+(r.can_manage?button('private-bank-file',t('Kontoauszug importieren','Import Statement')):'')+'</div>';
  if(s.error)html+='<p class="error" role="alert">'+esc(s.error)+'</p>';
  if(s.preview){const v=s.preview;html+='<div class="bank-preview"><strong>'+esc(s.name)+'</strong><p>'+(v.new||v.matched?esc(v.new+' '+t('neue Buchungen','new bookings')+(v.matched?' · '+v.matched+' '+t('schon von Hand eingetragen, werden zusammengeführt','already entered by hand, will be merged'):'')+(v.duplicates?' · '+v.duplicates+' '+t('schon vorhanden','already there'):'')+(v.first?' · '+v.first+' – '+v.last:'')):t('Alle Buchungen sind schon vorhanden.','All bookings are already there.'))+'</p>'+(v.new?'<p>'+t('Einnahmen','Income')+' '+money(v.income)+' · '+t('Ausgaben','Expenses')+' '+money(v.expense)+'</p>':'')+(v.rows||[]).slice(0,8).map(x=>'<div class="private-row"><div class="private-row-main"><strong>'+esc(x.note||t('Ohne Text','No text'))+'</strong><small>'+esc(x.date)+'</small></div><strong>'+(x.direction==='expense'?'−':'+')+money(x.amount)+'</strong></div>').join('')+'<div class="private-actions">'+(v.new||v.matched?button('private-bank-import',t('Buchungen übernehmen','Import Bookings')+' ('+(v.new+(v.matched||0))+')','','active'):'')+button('private-bank-discard',t('Verwerfen','Discard'))+'</div></div>'}
  if(st.configured){
   for(const x of st.links||[])html+='<div class="private-row"><div class="private-row-main"><strong>'+esc(x.bank+' · '+x.name)+'</strong><small>'+esc([x.iban,t('Freigabe bis','Access until')+' '+String(x.valid_until||'').slice(0,10),x.last_sync?t('Zuletzt abgerufen','Last fetched')+' '+String(x.last_sync).slice(0,10):''].filter(Boolean).join(' · '))+'</small></div>'+(r.can_manage?'<div class="private-row-actions">'+button('private-bank-unlink',t('Trennen','Unlink'),x.uid,'danger-button')+'</div>':'')+'</div>';
   if(r.can_manage){html+='<div class="private-actions">'+((st.links||[]).length?button('private-bank-sync',t('Jetzt abrufen','Fetch Now'),'','active'):'')+(s.banks?'<label>'+t('Bank','Bank')+'<select data-bank-field="bank">'+s.banks.map(n=>'<option>'+esc(n)+'</option>').join('')+'</select></label>'+button('private-bank-connect',t('Verbinden','Connect')):button('private-bank-banks',t('Bank verbinden','Connect Bank')))+'</div>'}
  }else if(st.admin){
   html+='<details class="bank-setup"><summary>'+t('Automatischer Abruf über Enable Banking (optional)','Automatic Fetch Through Enable Banking (Optional)')+'</summary><ol><li>'+t('Auf enablebanking.com kostenlos registrieren und eine Anwendung anlegen.','Register for free at enablebanking.com and create an application.')+'</li><li>'+t('Diese Weiterleitungsadresse eintragen:','Enter this redirect address:')+' <code>'+esc(st.redirect_url||t('Externe HTTPS-Adresse in HA fehlt','External HTTPS address missing in HA'))+'</code></li><li>'+t('Eigene Konten im Enable-Banking-Portal verknüpfen, dann App-ID und privaten Schlüssel hier eintragen.','Link your own accounts in the Enable Banking portal, then enter the app ID and private key here.')+'</li></ol><label>'+t('App-ID','App ID')+'<input data-bank-field="app_id" autocomplete="off" maxlength="80"></label><label>'+t('Privater Schlüssel (PEM)','Private key (PEM)')+'<textarea data-bank-field="private_key" rows="4" autocomplete="off" spellcheck="false"></textarea></label><div class="private-actions">'+button('private-bank-setup',t('Speichern','Save'))+'</div></details>'
  }
  html+=rulesBlock(p,r);
  return html+'</section>';
 }
 // Category rules for imported bookings (0.67.0).
 function rulesBlock(p,r){
  const rules=r.rules||[],dir={any:t('Alle','All'),expense:t('Ausgaben','Expenses'),income:t('Einnahmen','Income')},button=(a,l,id='',cls='')=>p.privateButton(a,l,id,cls);
  const cats=[...new Set((r.categories||[]).map(x=>x.name).concat(rules.map(x=>x.category)).filter(x=>x&&x!=='Bank'))];
  let html='<details class="bank-rules"'+(bankState(p).rulesOpen?' open':'')+'><summary>'+t('Kategorieregeln','Category Rules')+(rules.length?' · '+rules.length:'')+'</summary>';
  for(const x of rules)html+='<div class="private-row"><div class="private-row-main"><strong>„'+esc(x.match)+'“ → '+esc(x.category)+'</strong><small>'+esc(dir[x.direction]||dir.any)+'</small></div><div class="private-row-actions">'+button('private-rule-delete',t('Löschen','Delete'),x.id,'danger-button')+'</div></div>';
  html+='<div class="bank-rule-form"><label>'+t('Text enthält','Text contains')+'<input data-rule-field="match" maxlength="60" autocomplete="off"></label><label>'+t('Kategorie','Category')+'<input data-rule-field="category" maxlength="80" list="bank-rule-categories" autocomplete="off"></label><datalist id="bank-rule-categories">'+cats.map(c=>'<option value="'+esc(c)+'">').join('')+'</datalist><label>'+t('Gilt für','Applies to')+'<select data-rule-field="direction"><option value="any">'+dir.any+'</option><option value="expense">'+dir.expense+'</option><option value="income">'+dir.income+'</option></select></label></div>';
  html+='<div class="private-actions">'+button('private-rule-add',t('Regel hinzufügen','Add Rule'),'','active')+(rules.length?button('private-rule-apply',t('Auf bisherige Bankbuchungen anwenden','Apply to Earlier Bank Bookings')):'')+'</div></details>';
  return html;
 }
 async function ruleAct(p,a,k,r){
  if(!r||p.busy)return;const s=bankState(p);s.rulesOpen=true;
  if(a==='private-rule-add'){const root=p.shadowRoot,match=(root.querySelector('[data-rule-field="match"]')?.value||'').trim(),category=(root.querySelector('[data-rule-field="category"]')?.value||'').trim(),direction=root.querySelector('[data-rule-field="direction"]')?.value||'any';if(match.length<2||!category){s.error=t('Text (mindestens 2 Zeichen) und Kategorie angeben.','Enter a text (at least 2 characters) and a category.');p.render();return}s.error='';const id=(p.ownerDocument?.defaultView?.crypto||crypto).randomUUID().replace(/-/g,'');await p.privateWrite({area:'rule',action:'add',book_id:r.id,revision:r.revision,id,match,category,direction},false);return}
  if(a==='private-rule-delete'){await p.privateWrite({area:'rule',action:'delete',book_id:r.id,revision:r.revision,id:k},false);return}
  if(a==='private-rule-apply'){await p.privateWrite({area:'rule',action:'apply',book_id:r.id,revision:r.revision},false);return}
 }
 async function bankAct(p,a,k,r){
  const s=bankState(p);if(!r||p.busy)return;s.error='';
  const fail=e=>{s.error=String(e?.message||e||'').includes('not reachable')?t('Bankdienst nicht erreichbar. Später erneut versuchen.','Bank service not reachable. Try again later.'):String(e?.message||'').startsWith('No transaction')||String(e?.message||'').startsWith('No transactions')?t('In der Datei wurden keine Buchungen erkannt. Unterstützt: CSV-Export und CAMT (XML).','No bookings found in the file. Supported: CSV export and CAMT (XML).'):t('Das hat nicht geklappt. Prüfe die Eingaben.','That did not work. Check the inputs.');p.render()};
  if(a==='private-bank-file'){const input=(p.ownerDocument||document).createElement('input');input.type='file';input.accept='.csv,.txt,.xml,.sta,text/csv,application/xml,text/xml';input.addEventListener('change',async()=>{const file=input.files?.[0];if(!file||bankState(p)!==s)return;if(file.size>2*1024*1024){s.error=t('Datei zu groß (max. 2 MB).','File too large (max. 2 MB).');p.render();return}const bytes=await file.arrayBuffer();let doc;try{doc=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{doc=new TextDecoder('windows-1252').decode(bytes)}if(bankState(p)!==s||p.tab!=='finance')return;try{p.busy=true;s.preview=await p.request('private',{module:'finance',action:'bank_preview',book_id:r.id,document:doc});s.doc=doc;s.name=file.name}catch(e){s.preview=null;fail(e)}finally{p.busy=false;p.render()}});input.click();return}
  if(a==='private-bank-discard'){s.preview=null;s.doc='';p.render();return}
  if(a==='private-bank-import'&&s.doc){const doc=s.doc;s.preview=null;s.doc='';await p.privateWrite({area:'import',action:'commit',book_id:r.id,revision:r.revision,document:doc,confirmation:'IMPORT_BANK'});return}
  try{
   p.busy=true;p.render();
   if(a==='private-bank-setup'){const root=p.shadowRoot,app=root.querySelector('[data-bank-field="app_id"]')?.value||'',key=root.querySelector('[data-bank-field="private_key"]')?.value||'';await p.request('bank',{action:'configure',app_id:app,private_key:key});s.status=null;p.notice=t('Bankverbindung eingerichtet.','Bank link set up.')}
   if(a==='private-bank-banks'){s.banks=(await p.request('bank',{action:'banks',country:'DE'})).banks||[]}
   if(a==='private-bank-connect'){const bank=p.shadowRoot.querySelector('[data-bank-field="bank"]')?.value||'';if(!bank)return;const res=await p.request('bank',{action:'connect',book_id:r.id,bank,country:'DE'});if(/^https:\/\//.test(res?.url||''))(p.ownerDocument?.defaultView||window).location.assign(res.url);return}
   if(a==='private-bank-sync'){const res=await p.request('bank',{action:'sync',book_id:r.id});p.notice=res.added?res.added+' '+t('neue Buchungen übernommen.','new bookings imported.'):t('Keine neuen Buchungen.','No new bookings.');s.status=null;p.busy=false;await p.privateFetch()}
   if(a==='private-bank-unlink'&&await p.confirmDialog(t('Bankkonto von diesem Finanzbuch trennen?','Unlink bank account from this finance book?'))){await p.request('bank',{action:'unlink',book_id:r.id,uid:k});s.status=null}
  }catch(e){fail(e)}finally{p.busy=false;p.render()}
 }
 const contractStatus={active:t('Aktiv','Active'),notice_sent:t('Kündigung gemeldet','Notice Sent'),confirmed:t('Ende bestätigt','End Confirmed'),ended:t('Beendet','Ended')};
 const contractActive=(x,today)=>x.contract_status!=='ended'&&!(x.contract_status==='confirmed'&&x.end_date&&x.end_date<today);
 const financeReports=Panel.prototype.privateFinanceReports;
 if(typeof financeReports==='function')Panel.prototype.privateFinanceReports=function(r){return this.financeContractBook===String(this.hass?.user?.id||'')+'|'+r.id?'':financeReports.call(this,r)};
 const contractPayment=x=>x.contract_status==='ended'||x.contract_status==='confirmed'&&x.end_date&&x.next_date>x.end_date?'':x.next_date;
 const contractCanAdvance=x=>{
  if(x.contract_status!=='confirmed'||!x.end_date)return true;
  if(!contractPayment(x))return false;
  const [y,m,d]=x.next_date.split('-').map(Number),step={monthly:1,quarterly:3,halfyearly:6,yearly:12}[x.interval];
  if(!step||!y||!m||!d)return false;
  const last=new Date(Date.UTC(y,m-1+step+1,0)).getUTCDate();
  const next=new Date(Date.UTC(y,m-1+step,Math.min(x.anchor_day||d,last))).toISOString().slice(0,10);
  return next<=x.end_date;
 };
 function contractSection(p,r){
  const today=p.data.today,items=r.contracts||[],active=items.filter(x=>contractActive(x,today)),ended=items.filter(x=>!contractActive(x,today));
  const yearly=active.reduce((a,x)=>a+x.amount*({monthly:12,quarterly:4,halfyearly:2,yearly:1}[x.interval]||0),0);
  const upcoming=active.flatMap(x=>[...((x.contract_status||'active')==='active'?[['cancel',x.cancellation_date],['trial',x.trial_until]]:[]),['payment',contractPayment(x)],...(x.contract_status==='confirmed'?[['end',x.end_date]]:[])].filter(([,d])=>d).map(([kind,date])=>({x,kind,date}))).sort((a,b)=>a.date.localeCompare(b.date));
  const names={cancel:t('Spätestens kündigen am','Cancel by'),trial:t('Testphase endet','Trial ends'),payment:t('Nächste Zahlung','Next payment'),end:t('Vertragsende','Contract end')};
  const btn=(a,l,id='',cls='')=>p.privateButton(a,l,id,cls),money=n=>esc(p.privateMoney(n));
  let html='<section data-page-section="finance-contracts"><div class="head"><h2>'+t('Verträge & Abos','Contracts & Subscriptions')+'</h2>'+btn('private-new-contracts',t('Vertrag hinzufügen','Add Contract'),'','active')+'</div>';
  if(active.length)html+='<p><strong>'+money(Math.round(yearly/12))+'</strong> '+t('pro Monat im Durchschnitt','per month on average')+' · '+money(yearly)+' '+t('pro Jahr (hochgerechnet)','per year (annualized)')+'</p>';
  if(upcoming.length)html+='<h3>'+t('Nächste Fristen','Upcoming Dates')+'</h3>'+upcoming.slice(0,5).map(({x,kind,date})=>'<div class="private-row"><div class="private-row-main"><strong>'+esc(x.title)+'</strong><small>'+esc(names[kind])+'</small></div><span class="'+(date<today?'acc-bad':'')+'">'+esc(displayDate(date))+'</span>'+btn('private-edit-contracts',t('Bearbeiten','Edit'),x.id)+'</div>').join('');
  if(items.length)html+='<label>'+t('Vertrag oder Anbieter suchen','Find a contract or provider')+'<input type="search" data-contract-search autocomplete="off"></label>';
  html+='<h3>'+t('Laufende Verträge','Active Contracts')+'</h3>'+p.privateRows(active,'contracts');
  if(ended.length)html+='<details><summary>'+t('Beendete Verträge','Ended Contracts')+' · '+ended.length+'</summary>'+p.privateRows(ended,'contracts')+'</details>';
  return html+'</section>';
 }
 Panel.prototype.privateFinanceView=function(r){
  const contractBook=String(this.hass?.user?.id||'')+'|'+r.id;
  const contracts=this.financeContractBook===contractBook;
  const tab=(action,label,on)=>this.privateButton(action,label,'',on?'active':'').replace('<button ','<button aria-pressed="'+String(on)+'" ');
  const contractNav='<div class="segmented" role="group" aria-label="'+esc(t('Ansicht','View'))+'">'+tab('private-fin-overview',t('Übersicht','Overview'),!contracts)+tab('private-fin-contracts',t('Verträge & Abos','Contracts & Subscriptions'),contracts)+'</div>';
  if(contracts)return contractNav+contractSection(this,r);
  const button=(a,l,id='',cls='')=>this.privateButton(a,l,id,cls),money=n=>esc(this.privateMoney(n||0)),year=r.annual;
  let extra='<section data-page-section="finance-recurring"><div class="head"><h2>'+t('Regelmäßige Einnahmen & Ausgaben','Recurring Income & Expenses')+'</h2>'+this.privateButton('private-fin-new',t('Hinzufügen','Add'),'','',t('Regelmäßige Buchung hinzufügen','Add Recurring Booking'))+'</div>';
  for(const x of r.templates||[]){extra+='<article class="private-row"><div class="private-row-main"><strong>'+esc(x.title)+'</strong><small>'+esc(x.category+' · '+freqName(x.frequency)+' · '+x.next_date+(x.automatic?' · '+t('Automatisch','Automatic'):''))+'</small></div><div class="private-row-actions"><strong>'+money(x.amount)+'</strong>'+button('private-fin-apply',t('Für heute vormerken','Plan for Today'),x.id)+((!x.automatic||r.can_manage)?button('private-fin-edit',t('Bearbeiten','Edit'),x.id)+button('private-fin-delete',t('Löschen','Delete'),x.id,'danger-button'):'')+'</div></article>'}
  if(!r.templates?.length)extra+='<p class="empty">'+t('Noch keine regelmäßigen Einträge.','No recurring entries yet.')+'</p>';
  if(r.templates?.some(x=>x.frequency!=='once'))extra+=button('private-fin-generate',t('Fällige Wiederholungen einplanen','Schedule Due Recurrences'));
  extra+='</section>';
  // AH-008: an empty year keeps its totals but adds no empty charts.
  const yearValues=year&&[year.booked_income,year.booked_expense,year.planned_income,year.planned_expense].some(Boolean);
  if(year){const tile=(n,l)=>'<div class="private-metric"><small>'+esc(l)+'</small><strong>'+money(n)+'</strong></div>';extra+='<section data-page-section="finance-annual"><h2>'+t('Jahresübersicht','Annual Overview')+' · '+esc(year.year)+'</h2><div class="private-metrics">'+tile(year.booked_income,t('Einnahmen gebucht','Booked Income'))+tile(year.booked_expense,t('Ausgaben gebucht','Booked Expenses'))+tile(year.planned_income,t('Einnahmen geplant','Planned Income'))+tile(year.planned_expense,t('Ausgaben geplant','Planned Expenses'))+'</div>'+(yearValues?this.privateChart(year.months||[],x=>displayMonth(x.month),x=>x.booked_expense,x=>this.privateMoney(x),t('Monatliche gebuchte Ausgaben','Monthly Booked Expenses'),true)+this.privateChart(year.months||[],x=>displayMonth(x.month),x=>x.booked_income,x=>this.privateMoney(x),t('Monatliche gebuchte Einnahmen','Monthly Booked Income'),true):'')+'</section>'}
  if(r.can_manage&&r.private_milestones?.length&&this.data.preferences?.challenges_enabled===true&&this.data.preferences?.progress_mode!=='minimal'){
   const names={savings:t('Sparziel erreicht','Savings goal reached'),budget:t('Budget geplant','Budget planned'),budget_review:t('Drei Monatsbudgets überprüft','Reviewed three monthly budgets')};
   extra+='<section data-page-section="finance-milestones"><h2>'+t('Private Meilensteine','Private Milestones')+'</h2><p>'+t('Nur für dich in diesem Haushaltsbuch. Keine Hubits, Ranglisten oder Benachrichtigungen.','Only for you in this household book. No Hubits, comparisons or notifications.')+'</p>'+r.private_milestones.map(m=>'<div class="private-row"><strong>'+esc(names[m.id])+'</strong><small>'+esc(m.current>=m.target?t('Erreicht','Earned'):m.current+' / '+m.target)+'</small></div>').join('')+(r.budgets?.length&&!r.budget_reviewed&&r.month<=this.data.today.slice(0,7)?button('private-fin-budget-review',t('Monatsbudget überprüft','Budget Reviewed')):r.budget_reviewed?'<p>'+t('Dieses Monatsbudget wurde überprüft.','This monthly budget was reviewed.')+'</p>':'')+'</section>';
  }
  let base=originalView.call(this,r);
  const hist=r.history||[],now=hist.find(x=>x.month===r.month),prev=hist[hist.findIndex(x=>x.month===r.month)-1];
  if(now&&prev&&(prev.expense||prev.income)){const d=now.expense-prev.expense,line=t('Ausgaben gegenüber ','Expenses compared with ')+displayMonth(prev.month)+': '+(d>0?'+':d<0?'−':'±')+this.privateMoney(Math.abs(d));base=base.replace('<small></small></section>','<small class="finance-compare" data-finance-compare>'+esc(line)+'</small></section>')}
  base=base.replace('<section data-page-section="finance-ledger">','<section class="finance-account" data-page-section="finance-account"><div class="head"><h2>'+t('Haushaltskonto','Household Account')+'</h2>'+button('finance-account',r.has_account?t('Öffnen','Open'):t('Einrichten','Set Up'),r.id)+'</div><p class="muted">'+(r.has_account?t('Kostenplan, Rücklagen und der Abgleich mit eurem Konto.','Cost plan, savings pots and the check against your bank account.'):t('Für ein gemeinsames Konto: wer wie viel einzahlt, wofür das Geld gedacht ist und ob es für die nächste Rechnung reicht.','For a shared account: who pays in how much, what the money is meant for, and whether it covers the next bill.'))+'</p></section><section data-page-section="finance-ledger">');
  const pro=r.finance_pro;
  const balances=pro?.balances||{},people=Object.keys(balances);
  const person=id=>{const users=this.privateMembers||[];return (Array.isArray(users)?users.find(x=>x.id===id)?.name:null)||this.data?.users?.find?.(x=>x.id===id)?.name||id};
  const options=people.map(id=>'<option value="'+esc(id)+'">'+esc(person(id))+'</option>').join('');
  if(r.can_manage&&r.archive_participants?.length){
   extra+='<section data-page-section="finance-archive"><h2>'+t('Kostenteilung wiederherstellen','Restore Expense Sharing')+'</h2><p>'+t('Ordne die archivierten Personen bereits freigegebenen Mitgliedern zu. Es werden keine Freigaben erstellt.','Map archived participants to existing authorized members. No access is granted.')+'</p><div class="fields">'+r.archive_participants.map((id,i)=>'<label>'+t('Person','Participant')+' '+(i+1)+'<select data-archive-person="'+esc(id)+'"><option value="">'+t('Bitte wählen','Choose')+'</option>'+options+'</select></label>').join('')+'</div><div class="private-actions">'+button('private-fin-archive',t('Kostenteilung wiederherstellen','Restore Expense Sharing'))+'</div></section>';
  }
  if(people.length>1){
   extra+='<section data-page-section="finance-splits"><h2>'+t('Kostenteilung','Expense Sharing')+'</h2><p class="muted">'+t('Positive Beträge stehen dir zu. Negative Beträge sind noch auszugleichen.','Positive amounts are owed to you. Negative amounts are still to be settled.')+'</p>';
   for(const id of people)extra+='<article class="private-row"><div class="private-row-main"><strong>'+esc(person(id))+'</strong></div><strong>'+money(balances[id])+'</strong></article>';
   const eligible=(r.rows||[]).filter(x=>x.direction==='expense'&&x.status==='booked');
   for(const x of eligible){const split=pro.splits?.[x.id];extra+='<article class="private-row"><div class="private-row-main"><strong>'+esc(x.note||x.category)+'</strong><small>'+esc(displayDate(x.date))+' · '+money(x.amount)+'</small>'+(split?'<small>'+esc(t('Bezahlt von: ','Paid by: ')+person(split.payer))+'</small>':'')+'</div>'+(r.can_manage?'<div class="private-row-actions">'+button('private-fin-split',split?t('Aufteilung bearbeiten','Edit Split'):t('Aufteilen','Split'),x.id)+(split?button('private-fin-unsplit',t('Aufteilung löschen','Remove Split'),x.id,'danger-button'):'')+'</div>':'')+'</article>'}
   if(r.can_manage&&eligible.length){extra+='<details><summary>'+t('Aufteilung festlegen','Set Expense Shares')+'</summary><p>'+t('Wähle oben eine gebuchte Ausgabe.','Choose a booked expense above.')+'</p></details>'}
   extra+='<h3>'+t('Ausgleichszahlungen','Settlements')+'</h3>';
   for(const x of pro.settlements||[])extra+='<article class="private-row"><div class="private-row-main"><strong>'+esc(person(x.sender))+' → '+esc(person(x.recipient))+'</strong><small>'+esc(displayDate(x.date))+'</small></div><strong>'+money(x.amount)+'</strong>'+(r.can_manage?button('private-fin-settlement-delete',t('Löschen','Delete'),x.id,'danger-button'):'')+'</article>';
   if(r.can_manage)extra+='<div class="fields"><label>'+t('Von','From')+'<select data-pro-field="sender">'+options+'</select></label><label>'+t('An','To')+'<select data-pro-field="recipient">'+options+'</select></label><label>'+priced(t('Betrag in EUR','Amount in EUR'))+'<input data-pro-field="amount" inputmode="decimal"></label><label>'+t('Datum','Date')+'<input type="date" data-pro-field="date" value="'+esc(this.data.today)+'"></label></div><div class="private-actions">'+button('private-fin-settlement',t('Ausgleich erfassen','Record Settlement'),'','active')+'</div>';
   extra+='</section>';
  }
  if(pro&&(r.can_manage||pro.opening_balance!=null||pro.recurring?.length||pro.cashflow?.some(x=>x.income||x.expense))){
   extra+='<section data-page-section="finance-pro"><h2>'+t('Finanzplanung','Financial Planning')+'</h2>';
   if(pro.recurring?.length){extra+='<h3>'+t('Mögliche Fixkosten','Possible Recurring Expenses')+'</h3><p class="muted">'+t('Gleiche Ausgaben in drei aufeinanderfolgenden Monaten. Prüfe, ob sie regelmäßig anfallen.','Matching expenses in three consecutive months. Check whether they recur.')+'</p>';
    for(const [i,x] of pro.recurring.entries())extra+='<article class="private-row"><div class="private-row-main"><strong>'+esc(x.note)+'</strong><small>'+esc(x.category)+'</small></div><strong>'+money(x.amount)+'</strong>'+button('private-fin-candidate',t('Als Vorlage übernehmen','Use as Template'),String(i))+'</article>';
   }
   if(r.can_manage)extra+='<div class="fields"><label>'+priced(t('Anfangssaldo in EUR','Opening balance in EUR'))+'<input data-pro-field="opening" inputmode="decimal" value="'+esc(pro.opening_balance==null?'':(pro.opening_balance/100).toFixed(2))+'"></label></div><div class="private-actions">'+button('private-fin-opening',t('Saldo speichern','Save Balance'))+(pro.opening_balance!=null?button('private-fin-opening-clear',t('Saldo entfernen','Remove Balance')):'')+'</div>';
   if(pro.opening_balance!=null||pro.cashflow?.some(x=>x.income||x.expense)){extra+='<h3>'+t('Geplante Geldflüsse','Planned Cash Flow')+'</h3><p class="muted">'+t('Nur geplante Buchungen. Mit Anfangssaldo siehst du den erwarteten Monatsendstand. Kein Live-Kontostand.','Planned bookings only. An opening balance shows the projected month-end balance, not a live bank balance.')+'</p>';
    for(const x of pro.cashflow)extra+='<article class="private-row"><div class="private-row-main"><strong>'+esc(displayMonth(x.month))+'</strong><small>'+t('Einnahmen','Income')+' '+money(x.income)+' · '+t('Ausgaben','Expenses')+' '+money(x.expense)+'</small></div><strong>'+money(pro.opening_balance==null?x.income-x.expense:x.balance)+'</strong></article>';
   }
   extra+='</section>';
  }
  if(pro?.expense_analysis?.length){extra+='<section data-page-section="finance-category-trends"><h2>'+t('Ausgaben im Monatsvergleich','Monthly Expense Comparison')+'</h2><p class="muted">'+t('Gebuchte Ausgaben nach Kategorie im Vergleich zum Vormonat.','Booked expenses by category compared with the previous month.')+'</p>';
   for(const x of pro.expense_analysis)extra+='<article class="private-row"><div class="private-row-main"><strong>'+esc(x.category)+'</strong><small>'+t('Vormonat','Previous Month')+' '+money(x.previous)+' · '+t('Ausgewählter Monat','Selected month')+' '+money(x.current)+'</small></div><strong>'+money(x.change)+'</strong></article>';
   extra+='</section>'}
  // The full contract list has its own view; the overview retains a quick route and existing add action.
  base=base.replace(/<section data-page-section="finance-contracts">[\s\S]*?<\/section>/,'<section data-page-section="finance-contracts"><div class="head"><h2>'+t('Verträge & Abos','Contracts & Subscriptions')+'</h2>'+button('private-fin-contracts',t('Öffnen','Open'))+'</div>'+button('private-new-contracts',t('Vertrag hinzufügen','Add Contract'))+'</section>');
  return contractNav+base+bankSection(this,r)+extra;
 };
 Panel.prototype.privateRows=function(items,kind){
  if(kind!=='contracts')return rows.call(this,items,kind);
  return items.map(x=>{
   const active=contractActive(x,this.data.today);
   const detail=[x.reference?esc(t('Vertragsreferenz: ','Contract reference: ')+x.reference):'',x.start_date?esc(t('Beginn: ','Starts: ')+displayDate(x.start_date)):'',x.end_date?esc(t('Ende: ','Ends: ')+displayDate(x.end_date)):'',x.note?esc(x.note):''].filter(Boolean).map(z=>'<p>'+z+'</p>').join('');
   return '<article class="private-row" data-contract-row><div class="private-row-main"><strong>'+esc(x.title)+'</strong><small>'+esc([x.provider,x.contract_category,x.contract_type==='subscription'?t('Abo','Subscription'):t('Vertrag','Contract'),freqName(x.interval),contractStatus[active?(x.contract_status||'active'):'ended']].filter(Boolean).join(' · '))+'</small>'+(active&&contractPayment(x)?'<small>'+esc(t('Nächste Zahlung','Next payment')+': '+displayDate(contractPayment(x)))+'</small>':'')+(x.cancellation_date&&active?'<small>'+esc(t('Spätestens kündigen am ','Cancel by ')+displayDate(x.cancellation_date))+'</small>':'')+(detail?'<details><summary>'+t('Details','Details')+'</summary>'+detail+'</details>':'')+'</div><div class="private-row-actions"><strong>'+esc(this.privateMoney(x.amount))+'</strong>'+this.privateButton('private-edit-contracts',t('Bearbeiten','Edit'),x.id)+'<details><summary>'+t('Weitere Aktionen','More Actions')+'</summary>'+(active&&contractCanAdvance(x)?this.privateButton('private-fin-contract-next',t('Fälligkeit weitersetzen','Advance Due Date'),x.id):'')+this.privateButton('private-delete-contracts',t('Löschen','Delete'),x.id,'danger-button')+'</details></div></article>'
  }).join('')||'<p class="empty">'+t('Noch keine Verträge.','No contracts yet.')+'</p>';
 };
 Panel.prototype.privateForm=function(){
  const d=this.privateDraft,r=this.privateRecord;
  if(this.tab!=='finance'||!d)return form.call(this);
  const f=(k,l,type='text',extra='')=>this.privateField(k,l,type,extra),s=(k,l,o)=>this.privateSelect(k,l,o);
  if(d.area==='plan'&&d.collection==='contracts'){
   const common='<div class="fields">'+f('provider',t('Anbieter','Provider'),'text','maxlength="120"')+s('contract_type',t('Art','Type'),[['contract',t('Vertrag','Contract')],['subscription',t('Abo','Subscription')]])+s('contract_status',t('Status','Status'),Object.entries(contractStatus))+f('cancellation_date',t('Spätestens kündigen am (optional)','Cancel by (optional)'),'date')+'</div>';
   const extra='<details'+(d.contract_status&&d.contract_status!=='active'?' open':'')+'><summary>'+t('Vertragsdetails','Contract Details')+'</summary><div class="fields">'+f('contract_category',t('Kategorie','Category'),'text','maxlength="80"')+f('reference',t('Vertragsreferenz','Contract reference'),'text','maxlength="160"')+f('start_date',t('Vertragsbeginn','Contract start'),'date')+f('end_date',t('Vertragsende','Contract end'),'date')+f('trial_until',t('Ende der Testphase','End of trial'),'date')+f('notice_date',t('Kündigung gemeldet am','Notice sent on'),'date')+'</div></details>';
   return form.call(this).replace('<div class="private-actions">',common+extra+'<div class="private-actions">')
  }
  if(d.area==='split'){
   const people=Object.keys(r.finance_pro?.balances||{}),who=id=>this.data?.users?.find?.(x=>x.id===id)?.name||id;
   const opts=people.map(id=>[id,who(id)]);
   const fields=s('payer',t('Bezahlt von','Paid by'),opts)+s('mode',t('Aufteilung','Split method'),[['equal',t('Gleichmäßig','Equal')],['fixed',priced(t('Feste Beträge in EUR','Fixed amounts in EUR'))],['percentage',t('Prozent','Percentage')]])+'<p class="muted">'+t('Gleichmäßig: 1 für Teilnehmende, leer für andere. Sonst Beträge oder Prozent mit bis zu zwei Nachkommastellen.','Equal: 1 for participants, blank for others. Otherwise enter amounts or percentages with up to two decimals.')+'</p>'+people.map((id,i)=>'<label>'+esc(who(id))+'<input data-split-person="'+esc(id)+'" inputmode="decimal" value="'+esc(d.shares?.[id]==null?'':d.originalMode==='equal'?d.shares[id]:(d.shares[id]/100).toFixed(2))+'"></label>').join('');
   return '<section class="private-form"><div class="head"><h2>'+t('Ausgabe aufteilen','Split Expense')+'</h2>'+this.privateButton('private-cancel',t('Abbrechen','Cancel'))+'</div><div class="fields">'+fields+'</div><div class="private-actions">'+this.privateButton('private-save',t('Speichern','Save'),'','active')+'</div></section>';
  }
  if(d.area!=='template')return form.call(this);
  const fields=f('title',t('Vorlagenname','Template name'),'text','maxlength="100"')+s('direction',t('Art','Type'),[['expense',t('Ausgabe','Expense')],['income',t('Einnahme','Income')]])+f('amount',priced(t('Betrag in EUR','Amount in EUR')),'text','inputmode="decimal" maxlength="14"')+f('category',t('Kategorie','Category'),'text','maxlength="80"')+s('frequency',t('Wiederholung','Recurrence'),freq)+f('next_date',t('Nächste Fälligkeit','Next due date'),'date')+(r?.can_manage?s('automatic',t('Automatisch geplante Buchungen anlegen','Automatically create planned bookings'),[['no',t('Nein','No')],['yes',t('Ja (nur bei Wiederholung)','Yes (recurring only)')]]):'')+'<label>'+t('Notiz','Note')+'<textarea data-private-field="note" maxlength="1000" rows="3">'+esc(d.note||'')+'</textarea></label>';
  return '<section class="private-form"><div class="head"><h2>'+(d.edit?t('Regelmäßige Buchung bearbeiten','Edit Recurring Booking'):t('Regelmäßige Buchung hinzufügen','Add Recurring Booking'))+'</h2>'+this.privateButton('private-cancel',t('Abbrechen','Cancel'))+'</div><div class="fields">'+fields+'</div><div class="private-actions">'+this.privateButton('private-save',t('Speichern','Save'),'','active')+'</div></section>';
 };
 Panel.prototype.privateAct=async function(a,k){
  if(this.tab!=='finance'||!this.privateEnabled()||this.demoActive)return act.call(this,a,k);
  const r=this.privateRecord;if(a!=='private-cancel'&&a!=='private-save')this.privateLastAction=[a,k||''];
  if(a==='private-fin-contracts'||a==='private-fin-overview'){if(!r||this.privateDraft||this.busy)return;this.financeContractBook=a==='private-fin-contracts'?String(this.hass?.user?.id||'')+'|'+r.id:'';this.render();return}
  if(a==='private-new-contracts'&&!this.privateDraft&&r){this.financeContractBook=String(this.hass?.user?.id||'')+'|'+r.id;this.privateOpenDraft('plan',{heading:t('Vertrag hinzufügen','Add Contract'),collection:'contracts',title:'',amount:'',interval:'monthly',next_date:this.data.today,provider:'',reference:'',cancellation_date:'',contract_type:'contract',contract_category:'',contract_status:'active',start_date:'',end_date:'',trial_until:'',notice_date:'',note:''});return}
  if(a.startsWith('private-bank-')){await bankAct(this,a,k,r);return}
  if(a.startsWith('private-rule-')){await ruleAct(this,a,k,r);return}
  if(a==='private-edit-contracts'&&!this.privateDraft&&r){const row=r.contracts?.find(x=>x.id===k);if(!row)return;this.privateOpenDraft('plan',{edit:true,heading:t('Vertrag bearbeiten','Edit Contract'),id:row.id,collection:'contracts',title:row.title,amount:(row.amount/100).toFixed(2),interval:row.interval,next_date:row.next_date,originalDate:row.next_date,anchor_day:row.anchor_day,provider:row.provider||'',reference:row.reference||'',cancellation_date:row.cancellation_date||'',contract_type:row.contract_type||'contract',contract_status:row.contract_status||'active',contract_category:row.contract_category||'',start_date:row.start_date||'',end_date:row.end_date||'',notice_date:row.notice_date||'',trial_until:row.trial_until||'',note:row.note||''});return}
  if(!a.startsWith('private-fin-'))return act.call(this,a,k);
  if(!r||this.busy)return;
  if(this.privateDraft){this.privateError=t('Bitte zuerst den Entwurf speichern oder verwerfen.','Save or discard the draft first.');this.render();return}
  const row=r.templates?.find(x=>x.id===k),base={book_id:r.id,revision:r.revision};
  const pro=r.finance_pro||{},people=Object.keys(pro.balances||{});
  if(a==='private-fin-budget-review'&&r.can_manage&&r.private_milestones){
   if(await this.confirmDialog(t('Hast du dein Monatsbudget überprüft?','Have you reviewed your monthly budget?')))await this.privateWrite({...base,area:'budget_review',action:'review',month:r.month,confirmation:'BUDGET_REVIEWED'},false);
   return;
  }
  if(a==='private-fin-archive'&&r.can_manage){try{const mapping=Object.fromEntries([...this.shadowRoot.querySelectorAll('[data-archive-person]')].map(el=>[el.dataset.archivePerson,el.value]));if(Object.values(mapping).some(v=>!v)||new Set(Object.values(mapping)).size!==Object.keys(mapping).length)throw Error(t('Ordne jede Person eindeutig zu.','Assign each participant uniquely.'));if(await this.confirmDialog(t('Archivierte Kostenteilung für dieses Buch wiederherstellen?','Restore archived expense sharing for this book?')))await this.privateWrite({...base,area:'ledger_archive',action:'restore',confirmation:'RESTORE',mapping},false)}catch(e){this.privateError=e.message;this.render()}return}
  if((a==='private-fin-opening'||a==='private-fin-opening-clear')&&r.can_manage){try{let payload={...base,area:'opening_balance',month:r.month,action:a.endsWith('clear')?'delete':'set'};if(payload.action==='set'){const v=(this.shadowRoot.querySelector('[data-pro-field="opening"]')?.value||'').trim();if(!/^-?\d+(?:[.,]\d{1,2})?$/.test(v))throw Error(t('Gib einen Betrag wie 12,50 ein.','Enter an amount like 12.50.'));const [whole,fraction='']=v.replace(/^-/,'').replace(',','.').split('.');payload.amount=(v.startsWith('-')?-1:1)*(Number(whole)*100+Number(fraction.padEnd(2,'0')))}await this.privateWrite(payload,false)}catch(e){this.privateError=e.message;this.render()}return}
  if(a==='private-fin-candidate'){const x=pro.recurring?.[Number(k)];if(x)this.privateOpenDraft('template',{title:x.note,direction:'expense',amount:(x.amount/100).toFixed(2),category:x.category,frequency:'monthly',next_date:this.data.today,automatic:'no',note:x.note});return}
  if(a==='private-fin-split'&&r.can_manage){const x=r.rows?.find(x=>x.id===k);if(!x)return;const old=pro.splits?.[k];this.privateOpenDraft('split',{id:k,edit:!!old,payer:old?.payer||r.owner,mode:old?.mode||'equal',originalMode:old?.mode||'equal',shares:old?.shares||Object.fromEntries(people.map(id=>[id,1])),amount:x.amount});return}
  if(a==='private-fin-unsplit'&&r.can_manage){if(await this.confirmDialog(t('Aufteilung löschen?','Remove expense split?')))await this.privateWrite({...base,area:'split',action:'delete',id:k,confirmation:'DELETE'});return}
  if(a==='private-fin-settlement-delete'&&r.can_manage){if(await this.confirmDialog(t('Ausgleich löschen?','Delete settlement?')))await this.privateWrite({...base,area:'settlement',action:'delete',id:k,confirmation:'DELETE'});return}
  if(a==='private-fin-settlement'&&r.can_manage){try{const v=key=>this.shadowRoot.querySelector('[data-pro-field="'+key+'"]')?.value;const sender=v('sender'),recipient=v('recipient'),amount=this.privateCents(v('amount')),date=v('date');if(sender===recipient||!date)throw Error(t('Wähle zwei verschiedene Personen und ein Datum.','Choose two different people and a date.'));if(await this.confirmDialog(t('Bereits erfolgte Zahlung erfassen?','Record a payment that already took place?')))await this.privateWrite({...base,area:'settlement',action:'set',id:(this.ownerDocument?.defaultView?.crypto||crypto).randomUUID().replace(/-/g,''),sender,recipient,amount,date},false)}catch(e){this.privateError=e.message;this.render()}return}
  if(a==='private-fin-new'){this.privateOpenDraft('template',{title:'',direction:'expense',amount:'',category:'',frequency:'once',next_date:this.data.today,automatic:'no',note:''});return}
  if(a==='private-fin-edit'&&row){this.privateOpenDraft('template',{...row,edit:true,amount:(row.amount/100).toFixed(2),originalDate:row.next_date,automatic:row.automatic?'yes':'no'});return}
  if(a==='private-fin-delete'&&row){if(await this.confirmDialog(t('Vorlage löschen?','Delete template?')))await this.privateWrite({...base,area:'template',action:'delete',id:row.id,confirmation:'DELETE'});return}
  if(a==='private-fin-apply'&&row){if(await this.confirmDialog(t('Vorlage als geplante Buchung für heute hinzufügen?','Add template as a planned booking for today?')))await this.privateWrite({...base,area:'template',action:'apply',id:row.id,date:this.data.today});return}
  if(a==='private-fin-generate'){if(await this.confirmDialog(t('Alle bis heute fälligen Wiederholungen als geplante Buchungen anlegen?','Create all recurrences due through today as planned bookings?')))await this.privateWrite({...base,area:'template',action:'generate'});return}
  if(a==='private-fin-contract-next'){if(await this.confirmDialog(t('Vertragsfälligkeit um ein Intervall weitersetzen? Es wird keine Buchung erstellt.','Advance the contract due date by one interval? No booking is created.')))await this.privateWrite({...base,area:'plan',action:'advance',id:k,collection:'contracts'});return}
 };
 Panel.prototype.privateSave=async function(){
  const d=this.privateDraft,r=this.privateRecord;
  if(this.tab==='finance'&&d?.area==='split'&&r){try{const shares={};for(const el of this.shadowRoot.querySelectorAll('[data-split-person]')){const v=el.value.trim();if(v==='')continue;if(!/^\d+(?:[.,]\d{1,2})?$/.test(v))throw Error(t('Gib eine Zahl mit höchstens zwei Nachkommastellen ein.','Enter a number with up to two decimal places.'));const [whole,fraction='']=v.replace(',','.').split('.'),n=Number(whole)*100+Number(fraction.padEnd(2,'0'));if(!Number.isSafeInteger(n))throw Error(t('Betrag zu groß.','Amount too large.'));if(d.mode!=='equal'||n>0)shares[el.dataset.splitPerson]=d.mode==='equal'?1:n}await this.privateWrite({area:'split',action:'set',book_id:r.id,revision:d.revision,id:d.id,payer:d.payer,mode:d.mode,shares})}catch(e){this.privateError=e.message;this.render()}return}
  if(this.tab!=='finance'||!d||!r||!(d.area==='template'||d.area==='plan'&&d.collection==='contracts'))return save.call(this);
  if(this.privateCheckFields?.(d))return;
  if(d.collection==='contracts'&&(['confirmed','ended'].includes(d.contract_status)&&!d.end_date||d.contract_status==='notice_sent'&&!d.notice_date)){
   this.privateError=['confirmed','ended'].includes(d.contract_status)?t('Bitte das bestätigte Vertragsende eintragen.','Enter the confirmed contract end date.'):t('Bitte das Kündigungsdatum eintragen.','Enter the notice date.');this.render();return;
  }
  try{const base={area:d.area,action:d.edit?'edit':'add',id:d.id,revision:d.revision,book_id:r.id,title:d.title,amount:this.privateCents(d.amount),note:d.note||''};if(d.area==='template'){const auto=d.automatic==='yes';if(auto&&d.frequency==='once')throw Error(t('Automatik erfordert eine Wiederholung.','Automatic booking requires recurrence.'));await this.privateWrite({...base,category:d.category,direction:d.direction,frequency:d.frequency,next_date:d.next_date,anchor_day:d.originalDate===d.next_date&&d.anchor_day?d.anchor_day:Number(d.next_date.slice(-2)),automatic:auto})}
  else await this.privateWrite({...base,collection:'contracts',interval:d.interval,next_date:d.next_date,provider:d.provider||'',reference:d.reference||'',cancellation_date:d.cancellation_date||'',contract_type:d.contract_type||'contract',contract_status:d.contract_status||'active',contract_category:d.contract_category||'',start_date:d.start_date||'',end_date:d.end_date||'',trial_until:d.trial_until||'',notice_date:d.notice_date||'',anchor_day:d.originalDate===d.next_date&&d.anchor_day?d.anchor_day:Number(d.next_date.slice(-2))})}
  catch(e){this.privateError=e.message||String(e);this.render()}
 };
}

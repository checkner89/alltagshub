// What was bought where, how often and for how much. Reads the confirmed purchases and receipts of the household.
import {formatMoney} from './money.js?v=0.91.0-beta.15';
import {displayDate} from './design-system.js?v=0.91.0-beta.15';
import {unitName} from './household-tools.js?v=0.91.0-beta.15';
import {fuelChart,fuelTable} from './fuel-chart.js?v=0.91.0-beta.15';

const states=new WeakMap();
const PAGE=10;
const el=(p,tag,text,cls)=>{const n=p.ownerDocument.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const button=(p,text,run)=>{const b=el(p,'button',text);b.type='button';b.addEventListener('click',e=>{e.stopPropagation();run()});return b};

export function sortedItems(items,by){return [...items].sort((a,b)=>b[by]-a[by]||b.cents-a.cents||a.name.localeCompare(b.name))}
export function unitPrice(item,money,t){
 if(!item.unit||!item.per_unit)return '';
 const unit={g:'kg',ml:'l',piece:t('Stück','piece'),pack:t('Packung','pack')}[item.unit];
 return 'Ø '+money(item.per_unit)+' / '+unit;
}

/** First and latest price in the shop of the latest purchase. Null when there is nothing to compare. */
export function priceChange(item){
 const shop=(item.prices||[]).find(x=>x.points.length>1);if(!shop)return null;
 const from=shop.points[0].cents,to=shop.points.at(-1).cents;return {store:shop.store,from,to,percent:Math.round((to-from)/from*100)};
}
export function priceChanges(items,limit=5){
 return items.map(item=>({item,...priceChange(item)})).filter(x=>x.percent).sort((a,b)=>Math.abs(b.percent)-Math.abs(a.percent)||a.item.name.localeCompare(b.item.name)).slice(0,limit);
}

export function renderShoppingStats(p,t){
 const main=p.shadowRoot?.querySelector('main');
 if(p.tab!=='shopping'||!main||!p.data?.shopping_budget||p.data.access?.restricted||p.demoActive||p.shoppingSource&&p.shoppingSource!=='local'||main.querySelector('.shopping-stats'))return;
 const who=p.hass?.user?.id+'|'+p.accessEpoch;let s=states.get(p);if(!s||s.who!==who)states.set(p,s={who,open:false,months:3,sort:'cents',all:false,data:null,key:'',error:false,opened:new Set()});
 const locale=t('de-DE','en-GB'),money=c=>formatMoney((c||0)/100,locale),times=(n,one,many)=>n+' '+(n===1?one:many);
 const box=el(p,'details',null,'shopping-budget shopping-stats'),body=el(p,'div',null,'shopping-stats-body');box.open=s.open;
 box.append(el(p,'summary',t('Einkaufsstatistik','Shopping statistics')),body);main.append(box);
 const choice=(label,entries,current,run)=>{const row=el(p,'div',null,'segmented');row.setAttribute('role','group');row.setAttribute('aria-label',label);for(const [value,text] of entries){const b=button(p,text,()=>run(value));b.setAttribute('aria-pressed',String(value===current));row.append(b)}return row};
 const line=(title,note,value)=>{const row=el(p,'div',null,'shopping-stats-row'),text=el(p,'div');text.append(el(p,'strong',title),el(p,'small',note));row.append(text,el(p,'b',value));return row};
 const draw=()=>{
  body.replaceChildren(choice(t('Zeitraum','Period'),[[1,t('Dieser Monat','This month')],[3,t('3 Monate','3 months')],[12,t('12 Monate','12 months')]],s.months,v=>{s.months=v;s.all=false;void load()}));
  const d=s.data;
  if(s.error){const note=el(p,'p',t('Die Statistik konnte nicht geladen werden.','The statistics could not be loaded.'),'caption');note.setAttribute('role','status');body.append(note,button(p,t('Erneut versuchen','Try again'),()=>void load()));return}
  if(!d){const note=el(p,'p',t('Wird geladen …','Loading …'),'caption');note.setAttribute('role','status');body.append(note);return}
  if(!d.purchases.length){body.append(el(p,'p',t('Noch keine Einkäufe in diesem Zeitraum. Übernimm einen Bon unter Bon, Scanner und Preise oder trage einen Betrag beim Einkaufsbudget ein.','No purchases in this period yet. Import a receipt under Receipts, scanner and prices or log an amount in the shopping budget.'),'caption'));return}
  const facts=el(p,'dl',null,'shopping-stats-facts');for(const [k,v] of [[t('Ausgaben','Spending'),money(d.spent_cents)],[t('Einkäufe','Purchases'),String(d.count)],[t('Ø je Einkauf','Avg. per purchase'),money(d.average_cents)]]){const f=el(p,'div');f.append(el(p,'dt',k),el(p,'dd',v));facts.append(f)}body.append(facts);
  if(d.refund_cents)body.append(el(p,'small',t('Rückerstattungen abgezogen: ','Refunds deducted: ')+money(d.refund_cents)));
  if(d.months>1){const options={rows:d.monthly.map(x=>({at:x.month,value:x.cents/100})),label:t('Ausgaben pro Monat','Spending per month'),height:170};body.append(el(p,'h3',options.label),fuelChart(p,t,null,'cost',options),fuelTable(p,t,null,'cost',options))}
  body.append(el(p,'h3',t('Märkte','Stores')));for(const x of d.stores)body.append(line(x.name||t('Ohne Markt','No store'),times(x.count,t('Einkauf','purchase'),t('Einkäufe','purchases'))+' · Ø '+money(x.average_cents),money(x.cents)));
  const per=x=>' / '+({g:'kg',ml:'l',piece:t('Stück','piece'),pack:t('Packung','pack')}[x.price_unit]||''),signed=n=>(n>0?'+':'')+new Intl.NumberFormat(locale).format(n)+' %',changes=priceChanges(d.items);
  if(changes.length){body.append(el(p,'h3',t('Größte Preisänderungen in 12 Monaten','Biggest price changes in 12 months')));for(const x of changes)body.append(line(x.item.name,[x.store,money(x.from)+' → '+money(x.to)+per(x.item)].filter(Boolean).join(' · '),signed(x.percent)))}
  // An article that was bought on different days opens its price over time.
  const article=x=>{
   const row=line(x.name,[x.count+'×',unitPrice(x,money,t),x.stores.join(', ')].filter(Boolean).join(' · '),money(x.cents)),shop=(x.prices||[]).find(y=>y.points.length>1);
   if(!shop&&(x.prices||[]).length<2)return row;
   const key='price|'+x.name,box=el(p,'details',null,'shopping-stats-purchase shopping-stats-price'),head=el(p,'summary');head.append(row);box.append(head);box.open=s.opened.has(key);
   const fill=()=>{
    if(box.dataset.filled)return;box.dataset.filled='1';
    if(shop){const label=[t('Preisverlauf','Price over time'),shop.store].filter(Boolean).join(' · '),options={rows:shop.points.map(y=>({at:y.date,value:y.cents/100})),label,height:170,format:{value:v=>money(v*100)+per(x),tick:v=>money(v*100),date:(at,short)=>short?new Intl.DateTimeFormat(p.hass?.locale?.language||locale,{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(at+'T12:00:00Z')):displayDate(at)}};
     const part=el(p,'div',null,'shopping-stats-course');part.append(el(p,'strong',label),fuelChart(p,t,null,'price',options),fuelTable(p,t,null,'price',options));box.append(part)}
    for(const y of x.prices){const last=y.points.at(-1);box.append(line(y.store||t('Ohne Markt','No store'),t('Zuletzt gezahlt: ','Last paid: ')+displayDate(last.date),money(last.cents)+per(x)))}
   };
   box.addEventListener('toggle',()=>{if(box.open){s.opened.add(key);fill()}else s.opened.delete(key)});if(box.open)fill();return box;
  };
  body.append(el(p,'h3',t('Artikel','Items')));
  if(!d.items.length)body.append(el(p,'p',t('Artikel erscheinen, sobald du einen Bon übernimmst.','Items appear once you import a receipt.'),'caption'));
  else{
   body.append(choice(t('Artikel sortieren','Sort items'),[['cents',t('Nach Ausgaben','By spending')],['count',t('Nach Häufigkeit','By frequency')]],s.sort,v=>{s.sort=v;draw()}));
   if(d.receipts<d.count)body.append(el(p,'small',t('Aus Einkäufen mit Bon: ','From purchases with a receipt: ')+d.receipts+' / '+d.count));
   const items=sortedItems(d.items,s.sort).slice(0,50);
   for(const x of s.all?items:items.slice(0,PAGE))body.append(article(x));
   if(items.length>PAGE&&!s.all)body.append(button(p,t('Mehr anzeigen','Show more'),()=>{s.all=true;draw()}));
  }
  body.append(el(p,'h3',t('Einkäufe','Purchases')));
  for(const x of d.purchases){
   const title=displayDate(x.date)+' · '+(x.store||t('Ohne Markt','No store'));
   if(!x.lines.length){body.append(line(title,x.cents<0?t('Rückerstattung','Refund'):t('Ohne Bon','No receipt'),money(x.cents)));continue}
   const row=el(p,'details',null,'shopping-stats-purchase'),head=el(p,'summary');row.open=s.opened.has(x.id);row.addEventListener('toggle',()=>row.open?s.opened.add(x.id):s.opened.delete(x.id));
   head.append(line(title,times(x.lines.length,t('Artikel','item'),t('Artikel','items')),money(x.cents)));row.append(head);
   for(const l of x.lines)row.append(line(l.name,new Intl.NumberFormat(locale,{maximumFractionDigits:3}).format(l.quantity)+' '+unitName(l.unit,t),money(l.cents)));
   if(x.adjustment)row.append(line(t('Differenz und Rabatte','Difference and discounts'),'',money(x.adjustment)));
   body.append(row);
  }
 };
 const load=async()=>{
  const key=s.months+'|'+p.data.revision;s.key=key;s.error=false;s.data=null;draw();
  try{const data=await p.request('dashboard',{action:'household_tools',area:'shopping',op:'stats',months:s.months,revision:p.data.revision});if(s.key!==key||states.get(p)!==s)return;s.data=data}
  catch{if(s.key!==key||states.get(p)!==s)return;s.error=true}
  // A new render may have replaced this section while the answer was on its way.
  if(body.isConnected)draw();else p.render?.();
 };
 box.addEventListener('toggle',()=>{s.open=box.open;if(box.open&&s.key!==s.months+'|'+p.data.revision)void load()});
 draw();
}

export const SHOPPING_STATS_CSS=String.raw`
:host main .shopping-stats-body{display:grid;gap:12px;min-width:0}
:host main .shopping-stats-body>*:not(#x#y){margin-block:0;min-width:0}
:host main .shopping-stats-body>h3:not(#x#y){margin-top:12px;font-size:16px}
:host main .shopping-stats-facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
:host main .shopping-stats-facts>div{padding:10px 12px;border-radius:12px;background:var(--tonal);min-width:0}
:host main .shopping-stats-facts dt{font-size:12px;color:var(--muted)}
:host main .shopping-stats-facts dd{margin:4px 0 0;font-size:18px;font-weight:700;font-variant-numeric:tabular-nums}
:host main .shopping-stats-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex:1;min-width:0;padding:8px 0;border-top:1px solid var(--line)}
:host main .shopping-stats-row>div{display:grid;gap:2px;min-width:0}
:host main .shopping-stats-row strong{font-size:15px;font-weight:600;overflow-wrap:anywhere}
:host main .shopping-stats-row small{font-size:13px;color:var(--muted);overflow-wrap:anywhere}
:host main .shopping-stats-row b{flex:none;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}
:host main .shopping-stats-body>.shopping-stats-row:not(#x#y),:host main .shopping-stats-body>.shopping-stats-purchase:not(#x#y){margin-top:-12px}
:host main .shopping-stats-body>:is(h3,.segmented,small)+.shopping-stats-row:not(#x#y#z),:host main .shopping-stats-body>:is(h3,.segmented,small)+.shopping-stats-purchase:not(#x#y#z){margin-top:-4px;border-top:0}
:host main .shopping-stats-purchase>summary:not(#x#y){display:flex;align-items:center;gap:8px;min-height:44px;padding:0;border-top:1px solid var(--line);cursor:pointer}
:host main .shopping-stats-purchase>summary .shopping-stats-row{border-top:0}
:host main .shopping-stats-purchase>.shopping-stats-row{padding-inline-start:20px}
:host main .shopping-stats-course{display:grid;gap:8px;padding:8px 0 12px 20px}
:host main .shopping-stats-course>*:not(#x#y){margin-block:0;min-width:0}
:host main .shopping-stats-course>strong{font-size:14px;font-weight:600}
@media(max-width:420px){:host main .shopping-stats-body>.segmented:not(#x#y)>button:not(#x#y){padding-inline:6px;font-size:13px}:host main .shopping-stats-facts dd{font-size:16px}:host main .shopping-stats-facts>div{padding:10px 8px}}
`;

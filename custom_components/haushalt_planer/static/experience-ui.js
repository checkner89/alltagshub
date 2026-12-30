import {cookPlan} from './cook-plan.js?v=0.93.0-beta.7';
import {serverMessage} from './server-messages.js?v=0.93.0-beta.7';
import {basketLine} from './basket.js?v=0.93.0-beta.7';
import {heavyMarkup,tomorrowRows} from './task-help.js?v=0.93.0-beta.7';
import {swapMarkup} from './task-swap.js?v=0.93.0-beta.7';
import {dueMarkup,tripDues} from './trip-due.js?v=0.93.0-beta.7';
import {formatMoney,priced,withoutSign} from './money.js?v=0.93.0-beta.7';
import {paintAvatar,personStack} from './person-photo.js?v=0.93.0-beta.7';
import {petFace} from './family-day.js?v=0.93.0-beta.7';
import {applyKidsTheme,KIDS_THEME_CSS} from './kids-themes.js?v=0.93.0-beta.7';
import {marketChoices} from './kitchen-studio.js?v=0.93.0-beta.7';
import {storeBadgeHTML,chooseStore} from './store-badges.js?v=0.93.0-beta.7';
import {badgeNode,badgeRarity,badgeTitle} from './badges.js?v=0.93.0-beta.7';
import {progressLayout} from './progress-ui.js?v=0.93.0-beta.7';
import {SETTINGS_CSS} from './design-rules.js?v=0.93.0-beta.7';
import {installTaskWorkspace,showSettingsGroup,sharedTaskPage} from './task-workspace.js?v=0.93.0-beta.7';
import {homeName,householdType} from './household-words.js?v=0.93.0-beta.7';
import {navIconSvg,formatVisibleDates,displayDate,displayMonth,formatDuration,progressAvatarPath} from './design-system.js?v=0.93.0-beta.7';
import {readRegionalOptions,calendarLocalDate} from './calendar-ui.js?v=0.93.0-beta.7';
import {PREMIUM_VISUAL_CSS} from './premium-design.js?v=0.93.0-beta.7';
import {BADGE_CSS,KIDS_CSS,suggestModeSwitch,STUDIO_CSS,AUDIT070_CSS,TASK_WORKSPACE_CSS,RELEASE077_CSS,KITCHEN081_CSS,AUDIT083_CSS,POLISH088_CSS,HOME089_CSS,REWARD089_CSS,CARE_CSS,FLAT_CSS,MESSAGES_CSS,PETS_CSS} from './design-rules.js?v=0.93.0-beta.7';
import {FUEL_CHART_CSS} from './fuel-chart.js?v=0.93.0-beta.7';
import {longList} from './shopping-tick.js?v=0.93.0-beta.7';
import {renderShoppingStats,SHOPPING_STATS_CSS} from './shopping-stats.js?v=0.93.0-beta.7';
import {rewardDeviceFields,rewardSessions} from './home-devices.js?v=0.93.0-beta.7';
import {seasonalGreeting} from './seasonal-greetings.js?v=0.93.0-beta.7';
import {tomorrowCard,isEvening} from './tomorrow-ui.js?v=0.93.0-beta.7';
import {phoneViewport} from './mobile-ui.js?v=0.93.0-beta.7';
import {renderStudio,studioDevice as studioDeviceOf,STUDIO_PRESETS,studioPreset,studioTransferItems,studioTransferExport,studioTransferImport} from './dashboard-studio.js?v=0.93.0-beta.7';
// Shared experience helpers. No independent household writes or private-data persistence.
const states=new WeakMap(),pictureReads=new WeakMap();
export function coalescedRead(owner,key,read){
 let pending=pictureReads.get(owner);if(!pending){pending=new Map();pictureReads.set(owner,pending)}
 if(pending.has(key))return pending.get(key);
 const promise=Promise.resolve().then(read).finally(()=>{if(pending.get(key)===promise)pending.delete(key)});
 pending.set(key,promise);return promise;
}
function sidebarToggleIcon(p,compact){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(ns,'path');path.setAttribute('d','M4 5h16v14H4zM9 5v14'+(compact?'M13 10l2 2-2 2':'M16 10l-2 2 2 2'));svg.append(path);return svg}
function record(p){const scope=JSON.stringify([p.hass?.user?.id,p.accessEpoch]);let r=states.get(p);if(!r||r.scope!==scope){if(r){clearInterval(r.timer);clearInterval(r.extraInterval)}r={scope,deadline:0,recipe:'',minutes:5,timer:null,finished:false,offline:false,extras:[],extraInterval:null};states.set(p,r)}return r}
function el(p,tag,txt){const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function btn(p,txt,fn,cls=''){const b=el(p,'button',txt);b.type='button';b.className=cls;b.addEventListener('click',e=>{e.stopPropagation();fn(e)});return b}
function permitted(p){return !!(p.isConnected&&p.hass?.user?.id&&p.data?.access&&!p.data.access.restricted&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard)}
function go(p,key){const target=p.shadowRoot.querySelector('nav [data-action="'+key+'"]');if(target&&!p.busy&&!p.activeDialog)target.click()}
export function todaySummary(data,personId=data.self_person){const person=(data.people||[]).find(x=>x.id===personId);const tasks=new Map();for(const r of [...(data.rows||[]),...(data.overdue||[])])if(r.id&&!r.skipped&&r.date<=data.today&&(!person||r.person===person.id))tasks.set(r.id,r);const all=[...tasks.values()],today=all.filter(x=>x.date===data.today),due=all.filter(x=>!x.done).sort((a,b)=>a.date.localeCompare(b.date)||String(a.name).localeCompare(String(b.name)));return {person:person?.name||'',open:today.filter(x=>!x.done).length,done:today.filter(x=>x.done).length,overdue:due.filter(x=>x.date<data.today).length,next:due.slice(0,3)}}

// Local presentation choices; never expand permissions or persist household content.
const todayCardKeys=['evening','shopping','meals','family','hints'];
// The evening preview is only shown to people who ask for it.
export function cleanTodayCards(value){return Object.fromEntries(todayCardKeys.map(k=>[k,k==='evening'?value?.[k]===true:value?.[k]!==false]))}
function todayCards(p){
 const r=record(p);if(!r.todayCards){let value;try{value=JSON.parse(localStorage.getItem('alltagshub:today-cards:v1:'+p.hass.user.id))}catch{}r.todayCards=cleanTodayCards(value)}return r.todayCards;
}
function todayCardsSettings(p,t,section,available){
 if(p.getAttribute('data-device-mode')==='kiosk')return;
 const r=record(p),choices=[['evening',t('Morgen im Blick (ab 17 Uhr)','Tomorrow at a Glance (From 5 pm)')],['shopping',t('Einkauf','Shopping')],['meals',t('Speiseplan','Meal Plan')],['family',t('Familienübersicht','Family Overview')],['hints',t('Hinweise','Reminders')]].filter(([k])=>['hints','evening'].includes(k)||(k==='family'?(available.has('family')||available.has('people-view')):available.has(k)));
 const details=el(p,'details');details.className='today-card-settings';details.open=r.todayCardsOpen===true;
 details.append(el(p,'summary',t('Startseite anpassen','Customize Today')),el(p,'p',''));
 const options=el(p,'div');options.className='today-card-options';
 const apply=(value,key)=>{if(!permitted(p)||p.tab!=='dashboard'||p.busy||p.activeDialog||p.hasActiveEditor?.()||record(p)!==r)return;r.todayCards=cleanTodayCards(value);r.todayCardsOpen=true;try{localStorage.setItem('alltagshub:today-cards:v1:'+p.hass.user.id,JSON.stringify(r.todayCards))}catch{}p.render();p.shadowRoot.querySelector(key?'[data-today-card-toggle="'+key+'"]':'[data-today-card-reset]')?.focus({preventScroll:true})};
 for(const [key,label] of choices){const row=el(p,'label'),input=el(p,'input');input.type='checkbox';input.dataset.todayCardToggle=key;input.checked=todayCards(p)[key];input.disabled=p.busy;input.addEventListener('change',()=>apply({...todayCards(p),[key]:input.checked},key));row.append(input,el(p,'span',label));options.append(row)}
 const reset=btn(p,t('Standard wiederherstellen','Restore Defaults'),()=>apply(null));reset.dataset.todayCardReset='true';reset.disabled=p.busy;details.append(options,reset);details.addEventListener('toggle',()=>{if(details.isConnected)r.todayCardsOpen=details.open});section.after(details);
}

// Deterministic, read-only household suggestions. Never query private profiles or AI.
export function householdSuggestions(data,available,externalMeals=0){
 if(!data||data.access?.restricted)return [];
 const prefs=data.preferences||{},can=k=>available.has(k),items=[],summary=todaySummary(data);
 const add=(key,target,count)=>{if(count>0&&can(target))items.push({key,target,count})};
 add('overdue',summary.person?'my-tasks':'week',summary.overdue);
 if(prefs.maintenance_enabled!==false)add('maintenance','maintenance',(data.maintenance||[]).filter(x=>x.status==='overdue').length);
 if(prefs.pantry_enabled!==false){
  const pantry=data.pantry||[],today=String(data.today||'');
  add('low','pantry',pantry.filter(x=>typeof x.quantity==='number'&&Number.isFinite(x.quantity)&&x.quantity<(x.warning??x.minimum)).length);
  if(/^\d{4}-\d{2}-\d{2}$/.test(today)){
   const end=new Date(today+'T12:00:00Z');if(Number.isFinite(end.getTime())){end.setUTCDate(end.getUTCDate()+7);const cutoff=end.toISOString().slice(0,10);add('expiry','pantry',pantry.filter(x=>typeof x.expiry==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.expiry)&&x.expiry<=cutoff).length)}
  }
 }
 if(prefs.meals_enabled!==false&&data.today_meals&&Array.isArray(data.today_meals.items)&&data.today_meals.items.length===0&&!(externalMeals>0)&&can('meals'))items.push({key:'meal',target:'meals',count:0});
 if(prefs.shopping_enabled!==false)add('shopping','shopping',(data.shopping||[]).filter(x=>!x.done).length);
 const outlook=householdWeekOutlook(data);
 if(outlook&&!outlook.personal)add('unassigned','week',outlook.days.reduce((n,x)=>n+x.unassigned,0));
 return items.slice(0,7);
}
export function prioritizedSuggestions(data,available,externalMeals=0){
 // The dashboard already shows the shopping list and overdue-task count.
 // The next action list should not repeat these, and never overwhelm the user.
 return householdSuggestions(data,available,externalMeals).filter(x=>x.key!=='shopping'&&x.key!=='overdue').sort((a,b)=>Number(b.key==='unassigned')-Number(a.key==='unassigned')).slice(0,3);
}
function intelligentToday(p,t,section,available,externalMeals=0){
 const suggestions=prioritizedSuggestions(p.data,new Set(available.keys()),externalMeals);if(!suggestions.length)return;
 const box=el(p,'div');box.className='intelligent-today';box.append(el(p,'h3',t('Gut zu wissen','Good to Know')));
 const titles={overdue:t('Überfällige Aufgaben','Overdue Tasks'),maintenance:t('Überfällige Wartung','Overdue Maintenance'),low:t('Niedrige Vorräte','Low Stock'),expiry:t('Datumsangaben prüfen','Check date labels'),meal:t('Heute ist noch keine Mahlzeit geplant','No meal planned today'),shopping:t('Offene Einkaufsartikel','Open Shopping Items'),unassigned:t('Aufgaben ohne Zuweisung','Unassigned Tasks')};
 for(const item of suggestions){
  const row=el(p,'div');row.className='intelligent-row';row.dataset.suggestion=item.key;const title=el(p,'strong',titles[item.key]+(item.count?' · '+item.count:''));row.append(title);
  const captions={overdue:t('Aufgaben prüfen','Review Tasks'),maintenance:t('Wartung prüfen','Review Maintenance'),low:t('Vorräte prüfen','Check Stock'),expiry:t('Daten prüfen','Check Dates'),meal:t('Essen planen','Plan a Meal'),shopping:t('Liste öffnen','Open List'),unassigned:t('Wochenplan prüfen','Review Weekly Plan')};const action=btn(p,captions[item.key],()=>{
   if(!permitted(p)||p.tab!=='dashboard'||p.busy||p.activeDialog||p.hasActiveEditor?.()||!p.navigationGroups().flatMap(g=>g[3]).some(([key])=>key===item.target))return;
   if(item.key==='low'||item.key==='expiry'){p.pantryFilter=item.key;p.pantryQuery=''}
   if(item.key==='meal'){p.mealWeek=p.data.week;p.ingredientReport=null}
   go(p,item.target)
  });action.dataset.intelligentAction=item.key;action.setAttribute('aria-label',titles[item.key]+' – '+captions[item.key]);action.disabled=p.busy;row.append(action);box.append(row)
 }
 section.append(box);
}

// 0.40: read-only planning from the current permission-filtered snapshot.
// No device commands, automatic assignments, purchases or changes to existing lists.
function isoDay(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const n=Date.parse(value+'T12:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n:null;
}
export function householdWeekOutlook(data){
 if(!data?.access||data.access.restricted)return null;
 const today=isoDay(data.today),week=isoDay(data.week);if(today===null||week===null||today<week||today>=week+7*86400000)return null;
 const person=typeof data.self_person==='string'?data.self_person:'';
 if(person&&!(data.people||[]).some(x=>x.id===person))return null;
 // Only allow household-wide aggregation if the access projection explicitly permits it.
 if(!person&&data.access.role!=='admin'&&data.access.others!==true)return null;
 const unique=new Map();
 for(const x of Array.isArray(data.rows)?data.rows:[]){
  const day=isoDay(x?.date);
  if(!x?.id||day===null||day<today||day>=week+7*86400000||person&&x.person!==person)continue;
  unique.set(x.id,x);
 }
 const days=[];
 for(let day=today;day<week+7*86400000;day+=86400000){
  const date=new Date(day).toISOString().slice(0,10),rows=[...unique.values()].filter(x=>x.date===date&&!x.done&&!x.skipped);
  const known=rows.filter(x=>typeof x.minutes==='number'&&Number.isFinite(x.minutes)&&x.minutes>=0);
  days.push({date,open:rows.length,minutes:known.reduce((sum,x)=>sum+x.minutes,0),unassigned:rows.filter(x=>!x.person).length,unknown:rows.length-known.length});
 }
 return {personal:!!person,days};
}
function stockName(value){return typeof value==='string'?value.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase():''}
export function stockReview(data){
 if(!data?.access||data.access.restricted||data.preferences?.pantry_enabled===false||data.preferences?.shopping_enabled===false||!Array.isArray(data.pantry)||!Array.isArray(data.shopping))return [];
 const open=new Set(data.shopping.filter(x=>x&&!x.done).map(x=>stockName(x.name)).filter(Boolean));
 const result=[];
 for(const item of data.pantry){
  if(!item||!item.id||!stockName(item.name))continue;
  // Same amount as in the list: everything still usable of this item, expired packs do not count.
  const stock=item.stock_quantity??item.quantity;
  if(![stock,item.quantity,item.minimum].every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0)||stock>=item.minimum)continue;
  const target=typeof item.target==='number'&&Number.isFinite(item.target)&&item.target>=item.minimum?item.target:item.minimum;
  result.push({id:item.id,name:item.name,unit:String(item.unit||''),stock,minimum:item.minimum,target,shortfall:Math.round((target-stock)*1000)/1000,onList:open.has(stockName(item.name))});
 }
 return result.sort((a,b)=>Number(a.onList)-Number(b.onList)||a.name.localeCompare(b.name));
}
function weeklyOutlookUI(p,t,tasks){
 const model=householdWeekOutlook(p.data);if(!model?.days.some(x=>x.open))return;
 const details=el(p,'details');details.className='smart-week-outlook';details.dataset.experienceDisclosure='smart-week-outlook';details.open=record(p).disclosures?.['smart-week-outlook']??false;
 details.append(el(p,'summary',t('Restliche Woche im Blick','Rest of the Week at a Glance')),el(p,'small',model.personal?t('Deine offenen Aufgaben ab heute','Your open tasks from today'):t('Freigegebene offene Aufgaben ab heute','Accessible open tasks from today')));
 const rows=el(p,'div');rows.className='smart-week-rows';
 for(const item of model.days){
  const row=el(p,'div');row.className='smart-review-row';
  const date=displayDate(item.date),copy=el(p,'div');copy.append(el(p,'strong',date),el(p,'small',String(item.open)+' '+t('offen','open')+(item.unassigned?' · '+item.unassigned+' '+t('ohne Zuweisung','unassigned'):'')));
  row.append(copy,el(p,'small',item.unknown?t('Bekannt: ','Known: ')+formatDuration(item.minutes):formatDuration(item.minutes)));rows.append(row);
 }
 const busiest=[...model.days].filter(x=>x.open&&!x.unknown).sort((a,b)=>b.minutes-a.minutes||a.date.localeCompare(b.date))[0];
 if(busiest?.minutes>0)details.append(el(p,'small',t('Meiste bekannte offene Planungszeit: ','Most known open planned time: ')+displayDate(busiest.date)+' · '+formatDuration(busiest.minutes)));
 details.append(rows);tasks.append(details);
}
function stockReviewUI(p,t,main){
 if(p.tab!=='pantry'||p.hasActiveEditor?.()||!p.navigationGroups().flatMap(g=>g[3]).some(([key])=>key==='shopping'))return;
 const rows=stockReview(p.data),target=main.querySelector('.pantry-inventory');if(!rows.length||!target)return;
 // One item says it in its own row. The overview is for several at once.
 if(rows.length===1){const row=[...target.querySelectorAll('.pantry-row')].find(x=>x.querySelector('[data-action="pantry-restock"]')?.dataset.id===rows[0].id);if(row){if(rows[0].onList)row.querySelector('.catalog-main')?.append(el(p,'small',t('Steht schon auf einer offenen Einkaufsliste.','Already on an open shopping list.')));return}}
 const details=el(p,'details');details.className='smart-stock-review';details.dataset.experienceDisclosure='smart-stock-review';details.open=record(p).disclosures?.['smart-stock-review']??false;
 details.append(el(p,'summary',t('Nachkaufbedarf prüfen','Review Restocking Needs')+' · '+rows.length),el(p,'small',''));
 const number=new Intl.NumberFormat(t('de-DE','en-GB'),{maximumFractionDigits:3});
 for(const item of rows.slice(0,12)){
  const row=el(p,'div');row.className='smart-review-row';const copy=el(p,'div');copy.append(el(p,'strong',item.name),el(p,'small',item.onList?t('Name bereits auf einer offenen Liste · Menge prüfen','Name already on an open list · check quantity'):t('Kein gleichnamiger offener Artikel','No matching open item')));
  const unit=p.pantryUnits?.().find(([key])=>key===item.unit)?.[1]||item.unit;
  row.append(copy,el(p,'strong',number.format(item.shortfall)+' '+unit));details.append(row);
 }
 if(rows.length>12)details.append(el(p,'small',t('Weitere Artikel in der Vorratsübersicht.','More items in the pantry overview.')));
 const action=btn(p,t('Einkaufsliste prüfen','Review Shopping List'),()=>{if(permitted(p)&&p.tab==='pantry'&&!p.busy&&!p.activeDialog&&!p.hasActiveEditor?.()&&p.navigationGroups().flatMap(g=>g[3]).some(([key])=>key==='shopping'))go(p,'shopping')});
 details.append(action);target.append(details);
}

// Original, independently curated grocery vocabulary (DE/EN); no third-party database copied.
// Categories use existing persisted shopping IDs. Search stays local and does not transmit queries.
const GROCERY_CATALOG=Object.freeze([["produce","Apfel","Apple",""],["produce","Birne","Pear",""],["produce","Banane","Banana",""],["produce","Orange","Orange",""],["produce","Mandarine","Mandarin",""],["produce","Clementine","Clementine",""],["produce","Zitrone","Lemon",""],["produce","Limette","Lime",""],["produce","Grapefruit","Grapefruit",""],["produce","Pomelo","Pomelo",""],["produce","Ananas","Pineapple",""],["produce","Mango","Mango",""],["produce","Papaya","Papaya",""],["produce","Kiwi","Kiwi",""],["produce","Avocado","Avocado",""],["produce","Weintrauben","Grapes",""],["produce","Erdbeeren","Strawberries",""],["produce","Himbeeren","Raspberries",""],["produce","Blaubeeren","Blueberries","Heidelbeeren"],["produce","Brombeeren","Blackberries",""],["produce","Johannisbeeren","Currants",""],["produce","Stachelbeeren","Gooseberries",""],["produce","Kirschen","Cherries",""],["produce","Sauerkirschen","Sour cherries",""],["produce","Pfirsich","Peach",""],["produce","Nektarine","Nectarine",""],["produce","Aprikose","Apricot",""],["produce","Pflaumen","Plums",""],["produce","Zwetschgen","Damson plums",""],["produce","Mirabellen","Mirabelle plums",""],["produce","Wassermelone","Watermelon",""],["produce","Honigmelone","Honeydew melon",""],["produce","Cantaloupe-Melone","Cantaloupe",""],["produce","Granatapfel","Pomegranate",""],["produce","Feigen","Figs",""],["produce","Datteln","Dates",""],["produce","Passionsfrucht","Passion fruit","Maracuja"],["produce","Kaki","Persimmon",""],["produce","Litschi","Lychee",""],["produce","Guave","Guava",""],["produce","Kokosnuss","Coconut",""],["produce","Quitte","Quince",""],["produce","Kumquat","Kumquat",""],["produce","Drachenfrucht","Dragon fruit",""],["produce","Rhabarber","Rhubarb",""],["produce","Kartoffeln","Potatoes","Erdäpfel"],["produce","Süßkartoffeln","Sweet potatoes",""],["produce","Zwiebeln","Onions",""],["produce","Rote Zwiebeln","Red onions",""],["produce","Schalotten","Shallots",""],["produce","Knoblauch","Garlic",""],["produce","Frühlingszwiebeln","Spring onions","Lauchzwiebeln"],["produce","Lauch","Leek","Porree"],["produce","Karotten","Carrots","Möhren;Mohrrüben"],["produce","Pastinaken","Parsnips",""],["produce","Petersilienwurzel","Parsley root",""],["produce","Sellerie","Celeriac","Knollensellerie"],["produce","Staudensellerie","Celery",""],["produce","Rote Bete","Beetroot","Rote Beete"],["produce","Rettich","Radish",""],["produce","Radieschen","Small radishes",""],["produce","Kohlrabi","Kohlrabi",""],["produce","Steckrübe","Swede",""],["produce","Tomaten","Tomatoes",""],["produce","Cherrytomaten","Cherry tomatoes",""],["produce","Rispentomaten","Vine tomatoes",""],["produce","Gurke","Cucumber","Salatgurke"],["produce","Paprika","Bell peppers",""],["produce","Rote Paprika","Red bell pepper",""],["produce","Gelbe Paprika","Yellow bell pepper",""],["produce","Grüne Paprika","Green bell pepper",""],["produce","Zucchini","Courgette","Zucchini"],["produce","Aubergine","Aubergine","Eggplant"],["produce","Kürbis","Pumpkin",""],["produce","Hokkaido-Kürbis","Hokkaido pumpkin",""],["produce","Butternut-Kürbis","Butternut squash",""],["produce","Brokkoli","Broccoli",""],["produce","Blumenkohl","Cauliflower",""],["produce","Romanesco","Romanesco",""],["produce","Rosenkohl","Brussels sprouts",""],["produce","Weißkohl","White cabbage",""],["produce","Rotkohl","Red cabbage",""],["produce","Spitzkohl","Pointed cabbage",""],["produce","Wirsing","Savoy cabbage",""],["produce","Grünkohl","Kale",""],["produce","Chinakohl","Chinese cabbage",""],["produce","Pak Choi","Bok choy",""],["produce","Fenchel","Fennel",""],["produce","Grüner Spargel","Green asparagus",""],["produce","Weißer Spargel","White asparagus",""],["produce","Artischocke","Artichoke",""],["produce","Maiskolben","Corn on the cob",""],["produce","Zuckerschoten","Snow peas",""],["produce","Grüne Bohnen","Green beans",""],["produce","Erbsen","Peas",""],["produce","Mangold","Swiss chard",""],["produce","Spinat","Spinach",""],["produce","Feldsalat","Lamb's lettuce",""],["produce","Eisbergsalat","Iceberg lettuce",""],["produce","Kopfsalat","Butterhead lettuce",""],["produce","Römersalat","Romaine lettuce",""],["produce","Rucola","Rocket","Arugula"],["produce","Endivien","Endive",""],["produce","Chicorée","Chicory",""],["produce","Radicchio","Radicchio",""],["produce","Lollo Rosso","Lollo rosso",""],["produce","Salatmischung","Mixed salad leaves",""],["produce","Kresse","Cress",""],["produce","Sprossen","Sprouts",""],["produce","Champignons","Button mushrooms",""],["produce","Braune Champignons","Chestnut mushrooms",""],["produce","Austernpilze","Oyster mushrooms",""],["produce","Shiitake","Shiitake mushrooms",""],["produce","Pfifferlinge","Chanterelles",""],["produce","Steinpilze","Porcini",""],["produce","Kräuterseitlinge","King oyster mushrooms",""],["produce","Ingwer","Ginger",""],["produce","Kurkuma frisch","Fresh turmeric",""],["produce","Chilischoten","Chilli peppers",""],["produce","Peperoni","Hot peppers",""],["produce","Petersilie","Parsley",""],["produce","Schnittlauch","Chives",""],["produce","Basilikum","Basil",""],["produce","Dill","Dill",""],["produce","Koriander","Coriander","Cilantro"],["produce","Minze","Mint",""],["produce","Rosmarin","Rosemary",""],["produce","Thymian","Thyme",""],["produce","Salbei","Sage",""],["produce","Oregano frisch","Fresh oregano",""],["produce","Estragon","Tarragon",""],["produce","Kerbel","Chervil",""],["produce","Bärlauch","Wild garlic",""],["produce","Zitronengras","Lemongrass",""],["produce","Meerrettich","Horseradish",""],["produce","Okra","Okra",""],["produce","Maniok","Cassava",""],["produce","Yamswurzel","Yam",""],["produce","Edamame frisch","Fresh edamame",""],["bakery","Brot","Bread",""],["bakery","Brötchen","Bread rolls","Semmeln;Schrippen"],["bakery","Vollkornbrot","Wholemeal bread",""],["bakery","Roggenbrot","Rye bread",""],["bakery","Mischbrot","Mixed grain bread",""],["bakery","Sauerteigbrot","Sourdough bread",""],["bakery","Dinkelbrot","Spelt bread",""],["bakery","Mehrkornbrot","Multigrain bread",""],["bakery","Pumpernickel","Pumpernickel",""],["bakery","Toastbrot","Sliced toast bread",""],["bakery","Vollkorntoast","Wholemeal toast",""],["bakery","Baguette","Baguette",""],["bakery","Ciabatta","Ciabatta",""],["bakery","Focaccia","Focaccia",""],["bakery","Fladenbrot","Flatbread",""],["bakery","Pita","Pita bread",""],["bakery","Naan","Naan bread",""],["bakery","Wraps","Tortilla wraps",""],["bakery","Bagels","Bagels",""],["bakery","Laugenbrezel","Pretzel",""],["bakery","Laugenstange","Pretzel stick",""],["bakery","Laugenbrötchen","Pretzel roll",""],["bakery","Croissant","Croissant",""],["bakery","Schokocroissant","Chocolate croissant",""],["bakery","Milchbrötchen","Milk rolls",""],["bakery","Brioche","Brioche",""],["bakery","Burgerbrötchen","Burger buns",""],["bakery","Hotdogbrötchen","Hot dog buns",""],["bakery","Knäckebrot","Crispbread",""],["bakery","Zwieback","Rusks",""],["bakery","Reiswaffeln","Rice cakes",""],["bakery","Maiswaffeln","Corn cakes",""],["bakery","Pizzateig","Pizza dough",""],["bakery","Blätterteig","Puff pastry",""],["bakery","Filo-Teig","Filo pastry",""],["bakery","Mürbeteig","Shortcrust pastry",""],["bakery","Kuchen","Cake",""],["bakery","Muffins","Muffins",""],["bakery","Donuts","Doughnuts",""],["bakery","Berliner","Jam doughnuts","Krapfen;Pfannkuchen"],["bakery","Waffeln","Waffles",""],["bakery","Rosinenbrötchen","Raisin rolls",""],["bakery","Stollen","Stollen",""],["bakery","Lebkuchen","Gingerbread",""],["bakery","Biskuitboden","Sponge cake base",""],["bakery","Torteletts","Tartlet shells",""],["bakery","Baiser","Meringue",""],["dairy","Milch","Milk",""],["dairy","Vollmilch","Whole milk",""],["dairy","Fettarme Milch","Semi-skimmed milk",""],["dairy","Magermilch","Skimmed milk",""],["dairy","H-Milch","UHT milk",""],["dairy","Laktosefreie Milch","Lactose-free milk",""],["dairy","Buttermilch","Buttermilk",""],["dairy","Kefir","Kefir",""],["dairy","Sahne","Cream","Schlagsahne;Schlagobers"],["dairy","Kochsahne","Cooking cream",""],["dairy","Saure Sahne","Sour cream","Sauerrahm"],["dairy","Schmand","Thick sour cream",""],["dairy","Crème fraîche","Crème fraîche","Creme fraiche"],["dairy","Crème légère","Light crème fraîche",""],["dairy","Kondensmilch","Evaporated milk",""],["dairy","Gezuckerte Kondensmilch","Sweetened condensed milk",""],["dairy","Joghurt","Yoghurt","Jogurt;Yogurt"],["dairy","Naturjoghurt","Plain yoghurt",""],["dairy","Griechischer Joghurt","Greek yoghurt",""],["dairy","Fruchtjoghurt","Fruit yoghurt",""],["dairy","Skyr","Skyr",""],["dairy","Quark","Quark",""],["dairy","Magerquark","Low-fat quark",""],["dairy","Speisequark","Full-fat quark",""],["dairy","Frischkäse","Cream cheese",""],["dairy","Körniger Frischkäse","Cottage cheese","Hüttenkäse"],["dairy","Mascarpone","Mascarpone",""],["dairy","Ricotta","Ricotta",""],["dairy","Butter","Butter",""],["dairy","Salzbutter","Salted butter",""],["dairy","Kräuterbutter","Herb butter",""],["dairy","Margarine","Margarine",""],["dairy","Butterschmalz","Clarified butter","Ghee"],["dairy","Eier","Eggs",""],["dairy","Wachteleier","Quail eggs",""],["dairy","Käse","Cheese",""],["dairy","Gouda","Gouda",""],["dairy","Emmentaler","Emmental",""],["dairy","Edamer","Edam",""],["dairy","Cheddar","Cheddar",""],["dairy","Mozzarella","Mozzarella",""],["dairy","Burrata","Burrata",""],["dairy","Feta","Feta",""],["dairy","Hirtenkäse","White brined cheese",""],["dairy","Parmesan","Parmesan","Parmigiano"],["dairy","Grana Padano","Grana Padano",""],["dairy","Pecorino","Pecorino",""],["dairy","Bergkäse","Alpine cheese",""],["dairy","Gruyère","Gruyère",""],["dairy","Camembert","Camembert",""],["dairy","Brie","Brie",""],["dairy","Gorgonzola","Gorgonzola",""],["dairy","Roquefort","Roquefort",""],["dairy","Blauschimmelkäse","Blue cheese",""],["dairy","Ziegenkäse","Goat cheese",""],["dairy","Halloumi","Halloumi",""],["dairy","Raclettekäse","Raclette cheese",""],["dairy","Schmelzkäse","Processed cheese",""],["dairy","Reibekäse","Grated cheese",""],["dairy","Scheibenkäse","Sliced cheese",""],["dairy","Harzer Käse","Harzer cheese",""],["dairy","Haferdrink","Oat milk","Hafermilch"],["dairy","Sojadrink","Soy milk","Sojamilch"],["dairy","Mandeldrink","Almond milk","Mandelmilch"],["dairy","Reisdrink","Rice milk","Reismilch"],["dairy","Kokosdrink","Coconut drink",""],["dairy","Sojajoghurt","Soy yoghurt",""],["dairy","Haferjoghurt","Oat yoghurt",""],["dairy","Vegane Sahne","Plant-based cream",""],["dairy","Veganer Käse","Vegan cheese",""],["dairy","Tofu","Tofu",""],["dairy","Räuchertofu","Smoked tofu",""],["dairy","Seidentofu","Silken tofu",""],["dairy","Tempeh","Tempeh",""],["dairy","Seitan","Seitan",""],["dairy","Milchreis gekühlt","Chilled rice pudding",""],["dairy","Pudding gekühlt","Chilled pudding",""],["meat","Hähnchenbrust","Chicken breast","Hühnerbrust"],["meat","Hähnchenschenkel","Chicken legs",""],["meat","Hähnchenflügel","Chicken wings",""],["meat","Ganzes Hähnchen","Whole chicken",""],["meat","Hähnchengeschnetzeltes","Chicken strips",""],["meat","Putenbrust","Turkey breast",""],["meat","Putenschnitzel","Turkey escalopes",""],["meat","Putenhack","Ground turkey",""],["meat","Ente","Duck",""],["meat","Entenbrust","Duck breast",""],["meat","Gans","Goose",""],["meat","Rindfleisch","Beef",""],["meat","Rinderhack","Ground beef","Hackfleisch"],["meat","Gemischtes Hackfleisch","Mixed minced meat",""],["meat","Rinderfilet","Beef fillet",""],["meat","Rumpsteak","Rump steak",""],["meat","Hüftsteak","Sirloin steak",""],["meat","Entrecôte","Ribeye steak",""],["meat","Rindergulasch","Beef stew meat",""],["meat","Rinderrouladen","Beef roulades",""],["meat","Suppenfleisch","Boiling beef",""],["meat","Rinderbrust","Beef brisket",""],["meat","Schweinefleisch","Pork",""],["meat","Schweinefilet","Pork tenderloin",""],["meat","Schweinekotelett","Pork chops",""],["meat","Schweineschnitzel","Pork escalopes",""],["meat","Schweinenacken","Pork neck",""],["meat","Schweinebauch","Pork belly",""],["meat","Schweinehack","Ground pork",""],["meat","Schweinegulasch","Pork stew meat",""],["meat","Spareribs","Spareribs",""],["meat","Kalbfleisch","Veal",""],["meat","Kalbsschnitzel","Veal escalope",""],["meat","Lammfleisch","Lamb",""],["meat","Lammkotelett","Lamb chops",""],["meat","Lammkeule","Leg of lamb",""],["meat","Wildfleisch","Venison",""],["meat","Speck","Bacon",""],["meat","Schinken","Ham",""],["meat","Kochschinken","Cooked ham",""],["meat","Rohschinken","Cured ham",""],["meat","Parmaschinken","Parma ham",""],["meat","Salami","Salami",""],["meat","Chorizo","Chorizo",""],["meat","Mortadella","Mortadella",""],["meat","Lyoner","Bologna sausage",""],["meat","Fleischwurst","German bologna",""],["meat","Leberwurst","Liver sausage",""],["meat","Teewurst","Teewurst",""],["meat","Bratwurst","Bratwurst",""],["meat","Wiener Würstchen","Frankfurters",""],["meat","Bockwurst","Bockwurst",""],["meat","Weißwurst","White sausage",""],["meat","Mett","Seasoned minced pork",""],["meat","Leber","Liver",""],["meat","Lachs","Salmon",""],["meat","Räucherlachs","Smoked salmon",""],["meat","Forelle","Trout",""],["meat","Kabeljau","Cod","Dorsch"],["meat","Seelachs","Pollock",""],["meat","Thunfisch frisch","Fresh tuna",""],["meat","Makrele","Mackerel",""],["meat","Hering","Herring",""],["meat","Matjes","Matjes herring",""],["meat","Sardinen frisch","Fresh sardines",""],["meat","Dorade","Sea bream",""],["meat","Wolfsbarsch","Sea bass",""],["meat","Scholle","Plaice",""],["meat","Zander","Pike-perch",""],["meat","Heilbutt","Halibut",""],["meat","Garnelen","Prawns","Shrimps"],["meat","Miesmuscheln","Mussels",""],["meat","Jakobsmuscheln","Scallops",""],["meat","Tintenfisch","Squid",""],["meat","Oktopus","Octopus",""],["meat","Krabben","Crab",""],["meat","Hummer","Lobster",""],["meat","Fischfilet","Fish fillets",""],["meat","Veganes Hack","Plant-based mince",""],["meat","Vegane Bratwurst","Plant-based sausage",""],["meat","Vegane Schnitzel","Plant-based schnitzels",""],["pantry","Reis","Rice",""],["pantry","Basmatireis","Basmati rice",""],["pantry","Jasminreis","Jasmine rice",""],["pantry","Naturreis","Brown rice",""],["pantry","Risottoreis","Risotto rice",""],["pantry","Milchreis","Rice pudding rice",""],["pantry","Sushireis","Sushi rice",""],["pantry","Wildreis","Wild rice",""],["pantry","Couscous","Couscous",""],["pantry","Bulgur","Bulgur",""],["pantry","Quinoa","Quinoa",""],["pantry","Hirse","Millet",""],["pantry","Buchweizen","Buckwheat",""],["pantry","Gerste","Barley",""],["pantry","Graupen","Pearl barley",""],["pantry","Polenta","Polenta",""],["pantry","Grieß","Semolina",""],["pantry","Haferflocken","Rolled oats",""],["pantry","Dinkelflocken","Spelt flakes",""],["pantry","Müsli","Muesli",""],["pantry","Granola","Granola",""],["pantry","Cornflakes","Cornflakes",""],["pantry","Nudeln","Pasta",""],["pantry","Spaghetti","Spaghetti",""],["pantry","Penne","Penne",""],["pantry","Fusilli","Fusilli",""],["pantry","Farfalle","Farfalle",""],["pantry","Tagliatelle","Tagliatelle",""],["pantry","Linguine","Linguine",""],["pantry","Lasagneplatten","Lasagne sheets",""],["pantry","Makkaroni","Macaroni",""],["pantry","Cannelloni","Cannelloni",""],["pantry","Tortellini","Tortellini",""],["pantry","Gnocchi","Gnocchi",""],["pantry","Spätzle","Spaetzle",""],["pantry","Reisnudeln","Rice noodles",""],["pantry","Glasnudeln","Glass noodles",""],["pantry","Udon","Udon noodles",""],["pantry","Soba","Soba noodles",""],["pantry","Ramen","Ramen noodles",""],["pantry","Mie-Nudeln","Egg noodles",""],["pantry","Weizenmehl","Wheat flour","Mehl"],["pantry","Weizenmehl Type 405","Plain flour",""],["pantry","Weizenmehl Type 550","Bread flour",""],["pantry","Vollkornmehl","Wholemeal flour",""],["pantry","Dinkelmehl","Spelt flour",""],["pantry","Roggenmehl","Rye flour",""],["pantry","Maismehl","Corn flour",""],["pantry","Reismehl","Rice flour",""],["pantry","Kichererbsenmehl","Chickpea flour",""],["pantry","Mandelmehl","Almond flour",""],["pantry","Kokosmehl","Coconut flour",""],["pantry","Speisestärke","Cornstarch","Maisstärke"],["pantry","Kartoffelstärke","Potato starch",""],["pantry","Backpulver","Baking powder",""],["pantry","Natron","Baking soda",""],["pantry","Trockenhefe","Dried yeast",""],["pantry","Frische Hefe","Fresh yeast",""],["pantry","Vanillezucker","Vanilla sugar",""],["pantry","Vanilleextrakt","Vanilla extract",""],["pantry","Vanilleschote","Vanilla pod",""],["pantry","Zucker","Sugar",""],["pantry","Brauner Zucker","Brown sugar",""],["pantry","Puderzucker","Icing sugar",""],["pantry","Rohrzucker","Cane sugar",""],["pantry","Gelierzucker","Jam sugar",""],["pantry","Honig","Honey",""],["pantry","Ahornsirup","Maple syrup",""],["pantry","Agavendicksaft","Agave syrup",""],["pantry","Dattelsirup","Date syrup",""],["pantry","Melasse","Molasses",""],["pantry","Erythrit","Erythritol",""],["pantry","Xylit","Xylitol",""],["pantry","Kakao","Cocoa powder",""],["pantry","Backkakao","Unsweetened cocoa powder",""],["pantry","Kuvertüre","Couverture chocolate",""],["pantry","Schokotropfen","Chocolate chips",""],["pantry","Schokolade","Chocolate",""],["pantry","Vollmilchschokolade","Milk chocolate",""],["pantry","Zartbitterschokolade","Dark chocolate",""],["pantry","Weiße Schokolade","White chocolate",""],["pantry","Marzipan","Marzipan",""],["pantry","Gelatine","Gelatin",""],["pantry","Agar-Agar","Agar agar",""],["pantry","Pektin","Pectin",""],["pantry","Puddingpulver","Custard powder",""],["pantry","Semmelbrösel","Breadcrumbs","Paniermehl"],["pantry","Panko","Panko breadcrumbs",""],["pantry","Mandeln","Almonds",""],["pantry","Haselnüsse","Hazelnuts",""],["pantry","Walnüsse","Walnuts",""],["pantry","Cashewkerne","Cashews",""],["pantry","Pistazien","Pistachios",""],["pantry","Erdnüsse","Peanuts",""],["pantry","Pekannüsse","Pecans",""],["pantry","Macadamianüsse","Macadamias",""],["pantry","Paranüsse","Brazil nuts",""],["pantry","Pinienkerne","Pine nuts",""],["pantry","Sonnenblumenkerne","Sunflower seeds",""],["pantry","Kürbiskerne","Pumpkin seeds",""],["pantry","Sesam","Sesame seeds",""],["pantry","Leinsamen","Flaxseeds",""],["pantry","Chiasamen","Chia seeds",""],["pantry","Mohn","Poppy seeds",""],["pantry","Hanfsamen","Hemp seeds",""],["pantry","Rosinen","Raisins",""],["pantry","Getrocknete Aprikosen","Dried apricots",""],["pantry","Getrocknete Feigen","Dried figs",""],["pantry","Cranberries getrocknet","Dried cranberries",""],["pantry","Trockenpflaumen","Prunes",""],["pantry","Kokosraspeln","Desiccated coconut",""],["pantry","Rote Linsen","Red lentils",""],["pantry","Grüne Linsen","Green lentils",""],["pantry","Belugalinsen","Black lentils",""],["pantry","Berglinsen","Brown lentils",""],["pantry","Kichererbsen","Chickpeas",""],["pantry","Kidneybohnen","Kidney beans",""],["pantry","Schwarze Bohnen","Black beans",""],["pantry","Weiße Bohnen","White beans",""],["pantry","Pintobohnen","Pinto beans",""],["pantry","Mungbohnen","Mung beans",""],["pantry","Sojabohnen","Soybeans",""],["pantry","Getrocknete Erbsen","Dried peas",""],["pantry","Dosenmais","Canned corn",""],["pantry","Dosenerbsen","Canned peas",""],["pantry","Dosentomaten","Canned tomatoes",""],["pantry","Gehackte Tomaten","Chopped tomatoes",""],["pantry","Passierte Tomaten","Passata",""],["pantry","Tomatenmark","Tomato paste",""],["pantry","Getrocknete Tomaten","Sun-dried tomatoes",""],["pantry","Kokosmilch","Coconut milk",""],["pantry","Kokoscreme","Coconut cream",""],["pantry","Thunfisch in Dosen","Canned tuna",""],["pantry","Sardinen in Dosen","Canned sardines",""],["pantry","Makrele in Dosen","Canned mackerel",""],["pantry","Oliven","Olives",""],["pantry","Kapern","Capers",""],["pantry","Gewürzgurken","Pickles",""],["pantry","Cornichons","Cornichons",""],["pantry","Silberzwiebeln","Pickled onions",""],["pantry","Sauerkraut","Sauerkraut",""],["pantry","Rotkohl im Glas","Jarred red cabbage",""],["pantry","Artischockenherzen","Artichoke hearts",""],["pantry","Bambussprossen","Bamboo shoots",""],["pantry","Wasserkastanien","Water chestnuts",""],["pantry","Kimchi","Kimchi",""],["pantry","Ajvar","Ajvar",""],["pantry","Pesto","Pesto",""],["pantry","Pesto Rosso","Red pesto",""],["pantry","Tomatensauce","Tomato sauce",""],["pantry","Salsa","Salsa",""],["pantry","Tahin","Tahini",""],["pantry","Erdnussbutter","Peanut butter",""],["pantry","Mandelmus","Almond butter",""],["pantry","Cashewmus","Cashew butter",""],["pantry","Haselnusscreme","Hazelnut spread",""],["pantry","Marmelade","Jam",""],["pantry","Erdbeermarmelade","Strawberry jam",""],["pantry","Aprikosenmarmelade","Apricot jam",""],["pantry","Apfelmus","Apple sauce",""],["pantry","Pflaumenmus","Plum butter",""],["pantry","Olivenöl","Olive oil",""],["pantry","Rapsöl","Rapeseed oil","Canola oil"],["pantry","Sonnenblumenöl","Sunflower oil",""],["pantry","Sesamöl","Sesame oil",""],["pantry","Kokosöl","Coconut oil",""],["pantry","Leinöl","Flaxseed oil",""],["pantry","Walnussöl","Walnut oil",""],["pantry","Kürbiskernöl","Pumpkin seed oil",""],["pantry","Erdnussöl","Peanut oil",""],["pantry","Balsamico","Balsamic vinegar",""],["pantry","Apfelessig","Apple cider vinegar",""],["pantry","Weißweinessig","White wine vinegar",""],["pantry","Rotweinessig","Red wine vinegar",""],["pantry","Reisessig","Rice vinegar",""],["pantry","Essig","Vinegar",""],["pantry","Senf","Mustard",""],["pantry","Dijon-Senf","Dijon mustard",""],["pantry","Süßer Senf","Sweet mustard",""],["pantry","Ketchup","Ketchup",""],["pantry","Mayonnaise","Mayonnaise",""],["pantry","Remoulade","Remoulade",""],["pantry","Sojasauce","Soy sauce",""],["pantry","Tamari","Tamari",""],["pantry","Fischsauce","Fish sauce",""],["pantry","Austernsauce","Oyster sauce",""],["pantry","Worcestersauce","Worcestershire sauce",""],["pantry","Teriyakisauce","Teriyaki sauce",""],["pantry","Sriracha","Sriracha",""],["pantry","Chilisauce","Chilli sauce",""],["pantry","BBQ-Sauce","Barbecue sauce",""],["pantry","Currypaste rot","Red curry paste",""],["pantry","Currypaste grün","Green curry paste",""],["pantry","Misopaste","Miso paste",""],["pantry","Harissa","Harissa",""],["pantry","Gemüsebrühe","Vegetable stock",""],["pantry","Hühnerbrühe","Chicken stock",""],["pantry","Rinderbrühe","Beef stock",""],["pantry","Fischfond","Fish stock",""],["pantry","Gemüsefond","Vegetable stock concentrate",""],["pantry","Brühwürfel","Stock cubes",""],["pantry","Salz","Salt",""],["pantry","Meersalz","Sea salt",""],["pantry","Pfeffer","Pepper",""],["pantry","Schwarzer Pfeffer","Black pepper",""],["pantry","Weißer Pfeffer","White pepper",""],["pantry","Paprikapulver","Paprika powder",""],["pantry","Geräuchertes Paprikapulver","Smoked paprika",""],["pantry","Cayennepfeffer","Cayenne pepper",""],["pantry","Chiliflocken","Chilli flakes",""],["pantry","Curry","Curry powder",""],["pantry","Kurkuma","Turmeric",""],["pantry","Kreuzkümmel","Cumin",""],["pantry","Kümmel","Caraway",""],["pantry","Zimt","Cinnamon",""],["pantry","Muskatnuss","Nutmeg",""],["pantry","Nelken","Cloves",""],["pantry","Kardamom","Cardamom",""],["pantry","Piment","Allspice",""],["pantry","Sternanis","Star anise",""],["pantry","Anis","Anise",""],["pantry","Fenchelsamen","Fennel seeds",""],["pantry","Koriandersamen","Coriander seeds",""],["pantry","Senfkörner","Mustard seeds",""],["pantry","Lorbeerblätter","Bay leaves",""],["pantry","Wacholderbeeren","Juniper berries",""],["pantry","Safran","Saffron",""],["pantry","Oregano","Oregano",""],["pantry","Basilikum getrocknet","Dried basil",""],["pantry","Thymian getrocknet","Dried thyme",""],["pantry","Rosmarin getrocknet","Dried rosemary",""],["pantry","Majoran","Marjoram",""],["pantry","Bohnenkraut","Savory",""],["pantry","Knoblauchpulver","Garlic powder",""],["pantry","Zwiebelpulver","Onion powder",""],["pantry","Ingwerpulver","Ground ginger",""],["pantry","Garam Masala","Garam masala",""],["pantry","Ras el Hanout","Ras el hanout",""],["pantry","Za'atar","Zaatar",""],["pantry","Sumach","Sumac",""],["pantry","Fünf-Gewürze-Pulver","Five spice powder",""],["pantry","Kräuter der Provence","Herbes de Provence",""],["pantry","Italienische Kräuter","Italian seasoning",""],["pantry","Zitronensäure","Citric acid",""],["pantry","Backaroma","Baking flavouring",""],["pantry","Lebensmittelfarbe","Food colouring",""],["pantry","Nori","Nori sheets",""],["pantry","Reispapier","Rice paper",""],["pantry","Tamarindenpaste","Tamarind paste",""],["pantry","Gochujang","Gochujang",""],["pantry","Sambal Oelek","Sambal oelek",""],["pantry","Tortillachips","Tortilla chips",""],["pantry","Kartoffelchips","Potato crisps",""],["pantry","Salzstangen","Pretzel sticks",""],["pantry","Popcorn","Popcorn",""],["pantry","Cracker","Crackers",""],["pantry","Kekse","Biscuits","Cookies"],["pantry","Butterkekse","Butter biscuits",""],["pantry","Haferkekse","Oat biscuits",""],["pantry","Gummibärchen","Gummy bears",""],["pantry","Bonbons","Sweets",""],["pantry","Kaugummi","Chewing gum",""],["pantry","Fruchtriegel","Fruit bars",""],["pantry","Müsliriegel","Cereal bars",""],["pantry","Proteinriegel","Protein bars",""],["pantry","Porridge","Porridge",""],["pantry","Zwiebelröstung","Fried onions",""],["pantry","Röstzwiebeln","Crispy fried onions",""],["pantry","Apfelchips","Apple crisps",""],["pantry","Studentenfutter","Trail mix",""],["pantry","Kakaonibs","Cacao nibs",""],["pantry","Milchpulver","Milk powder",""],["pantry","Getrocknete Pilze","Dried mushrooms",""],["pantry","Instantnudeln","Instant noodles",""],["pantry","Kartoffelpüreepulver","Instant mashed potatoes",""],["pantry","Fertigsuppe","Instant soup",""],["pantry","Dosensuppe","Canned soup",""],["frozen","TK-Erbsen","Frozen peas",""],["frozen","TK-Brokkoli","Frozen broccoli",""],["frozen","TK-Blumenkohl","Frozen cauliflower",""],["frozen","TK-Spinat","Frozen spinach",""],["frozen","TK-Rahmspinat","Frozen creamed spinach",""],["frozen","TK-Mais","Frozen corn",""],["frozen","TK-Bohnen","Frozen beans",""],["frozen","TK-Gemüsemischung","Frozen mixed vegetables",""],["frozen","TK-Kaisergemüse","Frozen mixed florets",""],["frozen","TK-Wokgemüse","Frozen stir-fry vegetables",""],["frozen","TK-Edamame","Frozen edamame",""],["frozen","TK-Kräuter","Frozen herbs",""],["frozen","TK-Erdbeeren","Frozen strawberries",""],["frozen","TK-Himbeeren","Frozen raspberries",""],["frozen","TK-Blaubeeren","Frozen blueberries",""],["frozen","TK-Beerenmischung","Frozen mixed berries",""],["frozen","TK-Mango","Frozen mango",""],["frozen","TK-Kirschen","Frozen cherries",""],["frozen","TK-Fischfilet","Frozen fish fillets",""],["frozen","TK-Lachs","Frozen salmon",""],["frozen","TK-Garnelen","Frozen prawns",""],["frozen","Fischstäbchen","Fish fingers",""],["frozen","TK-Hähnchen","Frozen chicken",""],["frozen","Chicken Nuggets","Chicken nuggets",""],["frozen","TK-Pizza","Frozen pizza",""],["frozen","TK-Lasagne","Frozen lasagne",""],["frozen","TK-Pommes","Frozen fries",""],["frozen","TK-Kroketten","Frozen croquettes",""],["frozen","TK-Rösti","Frozen hash browns",""],["frozen","TK-Kartoffelspalten","Frozen potato wedges",""],["frozen","TK-Brötchen","Frozen bread rolls",""],["frozen","TK-Croissants","Frozen croissants",""],["frozen","TK-Blätterteig","Frozen puff pastry",""],["frozen","TK-Samosas","Frozen samosas",""],["frozen","TK-Frühlingsrollen","Frozen spring rolls",""],["frozen","TK-Dumplings","Frozen dumplings",""],["frozen","Eiscreme","Ice cream","Speiseeis"],["frozen","Vanilleeis","Vanilla ice cream",""],["frozen","Schokoladeneis","Chocolate ice cream",""],["frozen","Sorbet","Sorbet",""],["frozen","Eiswürfel","Ice cubes",""],["drinks","Wasser","Water",""],["drinks","Mineralwasser","Mineral water",""],["drinks","Stilles Wasser","Still water",""],["drinks","Sprudelwasser","Sparkling water",""],["drinks","Apfelsaft","Apple juice",""],["drinks","Orangensaft","Orange juice",""],["drinks","Traubensaft","Grape juice",""],["drinks","Multivitaminsaft","Multivitamin juice",""],["drinks","Tomatensaft","Tomato juice",""],["drinks","Karottensaft","Carrot juice",""],["drinks","Ananassaft","Pineapple juice",""],["drinks","Cranberrysaft","Cranberry juice",""],["drinks","Zitronensaft","Lemon juice",""],["drinks","Limettensaft","Lime juice",""],["drinks","Apfelschorle","Apple spritzer",""],["drinks","Limonade","Lemonade",""],["drinks","Cola","Cola",""],["drinks","Tonic Water","Tonic water",""],["drinks","Ginger Ale","Ginger ale",""],["drinks","Eistee","Iced tea",""],["drinks","Energy Drink","Energy drink",""],["drinks","Sportgetränk","Sports drink",""],["drinks","Kaffee","Coffee",""],["drinks","Kaffeebohnen","Coffee beans",""],["drinks","Kaffeepulver","Ground coffee",""],["drinks","Espresso","Espresso",""],["drinks","Kaffeekapseln","Coffee capsules",""],["drinks","Kaffeepads","Coffee pods",""],["drinks","Instantkaffee","Instant coffee",""],["drinks","Entkoffeinierter Kaffee","Decaffeinated coffee",""],["drinks","Schwarztee","Black tea",""],["drinks","Grüntee","Green tea",""],["drinks","Kamillentee","Chamomile tea",""],["drinks","Pfefferminztee","Peppermint tea",""],["drinks","Früchtetee","Fruit tea",""],["drinks","Kräutertee","Herbal tea",""],["drinks","Rooibostee","Rooibos tea",""],["drinks","Matcha","Matcha",""],["drinks","Chai","Chai",""],["drinks","Kakaogetränk","Drinking chocolate",""],["drinks","Trinkkakao","Hot chocolate powder",""],["drinks","Kombucha","Kombucha",""],["drinks","Sirup","Drink syrup",""],["drinks","Holunderblütensirup","Elderflower cordial",""],["drinks","Smoothie","Smoothie",""],["drinks","Kokoswasser","Coconut water",""],["drinks","Alkoholfreies Bier","Alcohol-free beer",""],["drinks","Alkoholfreier Sekt","Alcohol-free sparkling wine",""],["drinks","Bier","Beer",""],["drinks","Weißwein","White wine",""],["drinks","Rotwein","Red wine",""],["drinks","Sekt","Sparkling wine",""],["drinks","Cider","Cider",""],["household","Toilettenpapier","Toilet paper",""],["household","Küchenrolle","Paper towels",""],["household","Taschentücher","Tissues",""],["household","Servietten","Napkins",""],["household","Müllbeutel","Bin bags",""],["household","Gefrierbeutel","Freezer bags",""],["household","Frischhaltefolie","Cling film",""],["household","Alufolie","Aluminium foil",""],["household","Backpapier","Baking paper",""],["household","Kaffeefilter","Coffee filters",""],["household","Teefilter","Tea filters",""],["household","Spülmittel","Washing-up liquid",""],["household","Spülmaschinentabs","Dishwasher tablets",""],["household","Klarspüler","Rinse aid",""],["household","Spülmaschinensalz","Dishwasher salt",""],["household","Spülschwamm","Dish sponge",""],["household","Spülbürste","Dish brush",""],["household","Geschirrtuch","Tea towel",""],["household","Mikrofasertuch","Microfibre cloth",""],["household","Allzweckreiniger","All-purpose cleaner",""],["household","Glasreiniger","Glass cleaner",""],["household","Badreiniger","Bathroom cleaner",""],["household","WC-Reiniger","Toilet cleaner",""],["household","Kalkreiniger","Limescale remover",""],["household","Bodenreiniger","Floor cleaner",""],["household","Waschmittel","Laundry detergent",""],["household","Colorwaschmittel","Colour detergent",""],["household","Feinwaschmittel","Delicates detergent",""],["household","Weichspüler","Fabric softener",""],["household","Fleckentferner","Stain remover",""],["household","Wäscheklammern","Clothes pegs",""],["household","Gummihandschuhe","Rubber gloves",""],["household","Handseife","Hand soap",""],["household","Duschgel","Shower gel",""],["household","Shampoo","Shampoo",""],["household","Spülung","Hair conditioner",""],["household","Zahnpasta","Toothpaste",""],["household","Zahnbürste","Toothbrush",""],["household","Zahnseide","Dental floss",""],["household","Mundspülung","Mouthwash",""],["household","Deodorant","Deodorant",""],["household","Rasierschaum","Shaving foam",""],["household","Rasierklingen","Razor blades",""],["household","Wattepads","Cotton pads",""],["household","Wattestäbchen","Cotton swabs",""],["household","Handcreme","Hand cream",""],["household","Körperlotion","Body lotion",""],["household","Sonnencreme","Sunscreen",""],["household","Lippenpflege","Lip balm",""],["household","Tampons","Tampons",""],["household","Binden","Sanitary pads",""],["household","Slipeinlagen","Panty liners",""],["household","Windeln","Nappies","Diapers"],["household","Feuchttücher","Wet wipes",""],["household","Babyöl","Baby oil",""],["household","Babybrei","Baby food puree",""],["household","Kerzen","Candles",""],["household","Streichhölzer","Matches",""],["household","Batterien","Batteries",""],["household","Glühbirnen","Light bulbs",""],["household","Staubsaugerbeutel","Vacuum bags",""],["household","Pflaster","Plasters","Bandages"],["household","Schuhcreme","Shoe polish",""],["household","Kleiderroller","Lint roller",""],["household","Entkalker","Descaler",""],["household","Putzlappen","Cleaning cloths",""],["household","Topfreiniger","Scouring pads",""],["household","Schwämme","Sponges",""],["household","Einkaufstasche","Shopping bag",""],["pets","Hundefutter","Dog food",""],["pets","Hundetrockenfutter","Dry dog food",""],["pets","Hundenassfutter","Wet dog food",""],["pets","Hundeleckerlis","Dog treats",""],["pets","Hundekotbeutel","Dog waste bags",""],["pets","Kauknochen","Dog chews",""],["pets","Katzenfutter","Cat food",""],["pets","Katzentrockenfutter","Dry cat food",""],["pets","Katzennassfutter","Wet cat food",""],["pets","Katzenleckerlis","Cat treats",""],["pets","Katzenstreu","Cat litter",""],["pets","Vogelfutter","Bird food",""],["pets","Kaninchenfutter","Rabbit food",""],["pets","Heu","Hay",""],["pets","Kleintierstreu","Small animal bedding",""],["pets","Fischfutter","Fish food",""],["pets","Hamsterfutter","Hamster food",""],["pets","Meerschweinchenfutter","Guinea pig food",""],["pets","Hundeshampoo","Dog shampoo",""],["pets","Zahnpflegesticks","Dental dog chews",""],["other","Blumen","Flowers",""],["other","Geschenkpapier","Wrapping paper",""],["other","Klebeband","Adhesive tape",""],["other","Schreibpapier","Writing paper",""],["other","Briefumschläge","Envelopes",""],["other","Stifte","Pens",""],["other","Notizblock","Notepad",""],["other","Grußkarte","Greeting card",""],["other","Gartenerde","Potting soil",""],["other","Pflanzendünger","Plant fertiliser",""],["other","Blumenzwiebeln","Flower bulbs",""],["other","Gemüsesamen","Vegetable seeds",""],["other","Grillkohle","Charcoal",""],["other","Grillanzünder","Firelighters",""],["other","Picknickgeschirr","Picnic tableware",""]].map(Object.freeze));
// The extended catalogue is large and only helps while typing an item, so it comes after the start.
let moreGroceries=[],groceriesComing=null,groceriesFailed=0;
export function loadGroceries(){return groceriesComing??=import('./grocery-catalog-off.js?v=0.93.0-beta.7'+(groceriesFailed?'&again='+groceriesFailed:'')).then(m=>{moreGroceries=m.OFF_GROCERY_CATALOG;groceryPrepared=null}).catch(e=>{groceriesComing=null;groceriesFailed++;throw e})}
export const groceryCatalogSize=()=>GROCERY_CATALOG.length+moreGroceries.length;
function groceryKey(value){return String(value??'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim()}
const groceryKeys=value=>{const text=String(value??'');return [...new Set([groceryKey(text),groceryKey(text.replace(/ä/gi,'a').replace(/ö/gi,'o').replace(/ü/gi,'u'))])].filter(Boolean)};
const groceryCategories=new Set(GROCERY_CATALOG.map(x=>x[0]));
// Thousands of names: prepared at the first search or tick, not while Alltagshub opens.
let groceryPrepared=null;
function groceryTables(){
 if(groceryPrepared)return groceryPrepared;
 const index=[...GROCERY_CATALOG,...moreGroceries].map(([category,de,en,aliases],i)=>({category,de,en,external:i>=GROCERY_CATALOG.length,keys:[de,en,...aliases.split(';')].flatMap(groceryKeys)})),byName=new Map(),byAlias=new Map();
 for(const row of index){for(const key of [groceryKey(row.de),groceryKey(row.en)]){const k=row.category+'|'+key;if(!byName.has(k))byName.set(k,row)}for(const key of row.keys){const k=row.category+'|'+key;if(!byAlias.has(k))byAlias.set(k,row)}}
 return groceryPrepared={index,byName,byAlias};
}
export function grocerySearch(query,language='de',saved=[],limit=8,history=[]){
 const q=groceryKey(String(query??'').slice(0,120));if(q.length<2)return [];
 const words=q.split(' '),rank=keys=>{if(keys.includes(q))return 0;if(keys.some(k=>k.startsWith(q)))return 1;if(keys.some(k=>words.every(w=>k.split(' ').some(part=>part.startsWith(w)))))return 2;if(keys.some(k=>words.every(w=>k.includes(w))))return 3;return 99};
 const result=[];
 for(const row of groceryTables().index){const score=rank(row.keys);if(score<99)result.push({name:language==='en'?row.en:row.de,category:row.category,score,saved:false,favorite:false,external:row.external})}
 for(const row of Array.isArray(saved)?saved:[]){if(typeof row?.name!=='string'||!row.name.trim()||row.name.length>120||!groceryCategories.has(row.category))continue;const score=rank(groceryKeys(row.name));if(score<99)result.push({name:row.name,category:row.category,score,saved:true,favorite:row.favorite===true,quantity:typeof row.quantity==='string'?row.quantity.slice(0,60):''})}
 for(const row of Array.isArray(history)?history:[]){if(row?.done!==true||typeof row.name!=='string'||!row.name.trim()||row.name.length>120||!groceryCategories.has(row.category))continue;const score=rank(groceryKeys(row.name));if(score<99)result.push({name:row.name,category:row.category,score,saved:false,favorite:false,history:true,quantity:typeof row.quantity==='string'?row.quantity.slice(0,60):''})}
 result.sort((a,b)=>a.score-b.score||Number(b.saved)-Number(a.saved)||Number(!!b.history)-Number(!!a.history)||Number(b.favorite)-Number(a.favorite)||Number(!!a.external)-Number(!!b.external)||a.name.localeCompare(b.name,language==='en'?'en':'de'));
 const seen=new Set(),out=[];const cap=Number.isInteger(limit)?Math.max(1,Math.min(20,limit)):8;
 for(const row of result){const key=groceryKey(row.name);if(seen.has(key))continue;seen.add(key);out.push({name:row.name,category:row.category,saved:row.saved,...(row.history?{history:true}:{}),...(row.external?{external:true}:{}),...(row.quantity?.trim()?{quantity:row.quantity}:{})});if(out.length>=cap)break}return out;
}
// Shopping amounts are suggestions only. Keep the existing quantity string API and legacy free text.
export const GROCERY_UNITS=Object.freeze({
 piece:{de:'Stk.',en:'pcs',min:1,max:30,step:1,start:1},
 g:{de:'g',en:'g',min:25,max:2000,step:25,start:250},
 kg:{de:'kg',en:'kg',min:0.1,max:10,step:0.1,start:1},
 ml:{de:'ml',en:'ml',min:25,max:2000,step:25,start:250},
 l:{de:'l',en:'l',min:0.25,max:10,step:0.25,start:1},
 pack:{de:'Packung',en:'pack',min:1,max:20,step:1,start:1},
 bottle:{de:'Flasche',en:'bottle',min:1,max:20,step:1,start:1},
 can:{de:'Dose',en:'can',min:1,max:20,step:1,start:1},
 jar:{de:'Glas',en:'jar',min:1,max:20,step:1,start:1},
 bunch:{de:'Bund',en:'bunch',min:1,max:10,step:1,start:1},
 bag:{de:'Beutel',en:'bag',min:1,max:20,step:1,start:1},
 roll:{de:'Rolle',en:'roll',min:1,max:24,step:1,start:1}
});
export function groceryDefaultAmount(name,category){
 const key=category+'|'+groceryKey(name),row=groceryTables().byName.get(key)||groceryTables().byAlias.get(key);
 if(!row)return null;
 const n=groceryKey(row.de)+' '+groceryKey(row.en);
 const pick=(unit,value=GROCERY_UNITS[unit].start)=>({unit,value});
 if(category==='drinks'){
  if(/kaffee|coffee|tee|\btea\b|matcha|kakao|chocolate powder/.test(n)&&!/eistee|iced tea|iced coffee|kaffeegetraenk|coffee drink/.test(n))return pick('pack');
  return pick('l');
 }
 if(category==='produce'){
  if(/kartoffel|potato|zwiebel|onion|karotte|carrot|parsnip|pastinak/.test(n))return pick('kg');
  if(/beeren|berries|berry|kirschen|cherries|trauben|grapes|pilze|mushroom|spinat|spinach|bohnen|beans|erbsen|peas|sprossen|sprouts/.test(n))return pick('g');
  if(/petersilie|parsley|schnittlauch|chives|basilikum|basil|dill|koriander|coriander|minze|mint|rosmarin|rosemary|thymian|thyme|salbei|sage|oregano|estragon|tarragon|kerbel|chervil|baerlauch|wild garlic|kresse|cress/.test(n))return pick('bunch');
  return pick('piece');
 }
 if(category==='dairy'){
  if(/milch|milk|drink|buttermilk|kefir/.test(n)&&!/milchreis|rice pudding|kondensmilch|condensed|evaporated|milchpulver|milk powder/.test(n))return pick('l');
  if(/sahne|cream|schmand|rahm/.test(n)&&!/cream cheese|frischkaese|ice cream/.test(n))return pick('ml',200);
  if(/\beier\b|\beggs\b|wachteleier/.test(n))return pick('piece',6);
  return pick('g',250);
 }
 if(category==='meat'||category==='frozen')return pick('g',500);
 if(category==='bakery')return pick(/brot|bread|baguette|ciabatta|brötchen|broetchen|rolls|croissant|pretzel|bagels|brezel|kuchen|cake/.test(n)?'piece':'pack');
 if(category==='pantry'){
  if(/\boel\b|öl|oil|essig|vinegar|sirup|syrup|sojasauce|soy sauce|fish sauce/.test(n))return pick('ml',250);
  if(/dose|canned/.test(n))return pick('can');
  if(/im glas|jarred|marmelade|\bjam\b|pesto|kapern|capers|oliven|olives/.test(n))return pick('jar');
  if(/mehl|flour|zucker|\bsugar\b|\breis\b|\brice\b/.test(n))return pick('kg');
  if(/nudeln|pasta|spaghetti|penne|fusilli|farfalle|macaroni|tagliatelle/.test(n))return pick('g',500);
  return pick('pack');
 }
 if(category==='household'&&/toilettenpapier|toilet paper|kuechenrolle|paper towels/.test(n))return pick('pack');
 return pick(['household','pets'].includes(category)?'pack':'piece');
}
export function parseShoppingAmount(raw){
 const value=String(raw??'').trim();const match=/^(\d+(?:[.,]\d+)?)\s*(.*)$/u.exec(value);
 if(!match)return null;const n=Number(match[1].replace(',','.'));if(!Number.isFinite(n)||n<=0)return null;
 const unitKey=groceryKey(match[2]);const aliases={ '':'piece','st':'piece','stk':'piece','stueck':'piece','stuck':'piece','piece':'piece','pieces':'piece','pcs':'piece','g':'g','gramm':'g','grams':'g','kg':'kg','kilogramm':'kg','ml':'ml','milliliter':'ml','l':'l','liter':'l','litre':'l','litres':'l','liters':'l','packung':'pack','packungen':'pack','pack':'pack','packs':'pack','flasche':'bottle','flaschen':'bottle','bottle':'bottle','bottles':'bottle','dose':'can','dosen':'can','can':'can','cans':'can','glas':'jar','glaeser':'jar','jar':'jar','jars':'jar','bund':'bunch','bunch':'bunch','beutel':'bag','bag':'bag','bags':'bag','rolle':'roll','rollen':'roll','roll':'roll','rolls':'roll'};
 return n<=1000000&&Object.hasOwn(aliases,unitKey)?{unit:aliases[unitKey],value:n}:null;
}
export function shoppingAmountText(value,unit,lang='de'){
 const def=GROCERY_UNITS[unit];if(!def||!Number.isFinite(value)||value<=0||value>1000000)return '';
 return new Intl.NumberFormat(lang==='en'?'en-GB':'de-DE',{useGrouping:false,maximumFractionDigits:3}).format(value)+' '+def[lang==='en'?'en':'de'];
}
function shoppingAmountUI(p,t,main){
 if(p.tab!=='shopping'||p.shoppingSource!=='local'||p.kitchenProductDraft||p.busy||!p.accessAllowed?.(p.shoppingDraft?.id?'shopping_edit':'shopping_add'))return;
 const field=main.querySelector('[data-shopping-field="quantity"]'),extras=field?.closest('.shopping-extra'),line=main.querySelector('.shopping-add-line'),name=line?.querySelector('[data-shopping-field="name"]');if(!field||!extras||!line||!name)return;
 const lang=t('de','en'),wrap=el(p,'div');wrap.className='grocery-amount-control';
 const counter=el(p,'small');counter.className='shopping-name-limit';counter.setAttribute('role','status');name.parentElement.append(counter);const countName=(truncated=false)=>{const len=name.value.length;counter.hidden=!truncated&&len<100;counter.textContent=(truncated?t('Eingabe wurde auf 120 Zeichen begrenzt.','Input was limited to 120 characters.')+' ':'')+Math.max(0,120-len)+' '+t('Zeichen frei','characters left')};name.addEventListener('input',()=>countName());name.addEventListener('paste',e=>{const pasted=e.clipboardData?.getData('text')||'';const length=name.value.length-(name.selectionEnd-name.selectionStart)+pasted.length;if(length>120)setTimeout(()=>{if(name.isConnected)countName(true)},0)});countName();
 const head=el(p,'div');head.className='grocery-amount-head';const label=el(p,'span',t('Menge','Quantity')),display=el(p,'strong');display.setAttribute('aria-live','polite');head.append(label,display);
 const select=el(p,'select');select.setAttribute('aria-label',t('Einheit','Unit'));for(const [key,def] of Object.entries(GROCERY_UNITS)){const o=el(p,'option',def[lang]);o.value=key;select.append(o)}
 const custom=el(p,'option',t('Freitext / eigene Einheit','Free text / custom unit'));custom.value='custom';select.append(custom);
 const stepper=el(p,'div');stepper.className='grocery-stepper';
 const minus=el(p,'button','−'),plus=el(p,'button','+'),number=el(p,'input');minus.type=plus.type='button';minus.setAttribute('aria-label',t('Menge verringern','Decrease quantity'));plus.setAttribute('aria-label',t('Menge erhöhen','Increase quantity'));number.type='text';number.inputMode='decimal';number.autocomplete='off';number.maxLength=12;number.setAttribute('aria-label',t('Mengenwert','Quantity value'));stepper.append(minus,number,plus);
 const valid=()=>permitted(p)&&p.tab==='shopping'&&p.shoppingSource==='local'&&!p.busy&&!p.activeDialog&&field.isConnected;
 let amount=null;
 const sync=()=>{amount=parseShoppingAmount(field.value);select.value=amount?.unit||(field.value.trim()?'custom':'piece');const def=GROCERY_UNITS[select.value];display.textContent=field.value||t('Ohne Menge','No quantity');stepper.hidden=!def;number.disabled=minus.disabled=plus.disabled=!def;if(def){const format=v=>new Intl.NumberFormat(lang==='en'?'en-GB':'de-DE',{useGrouping:false,maximumFractionDigits:3}).format(v);number.value=amount?format(amount.value):'';number.placeholder=t('Keine','None');minus.disabled=!amount||amount.value<=def.step;plus.disabled=!!amount&&amount.value>=1000000;number.removeAttribute('aria-invalid');delete number.dataset.edited}};
 const write=(value,unit)=>{if(!valid())return;const text=shoppingAmountText(value,unit,lang);if(!text)return;field.value=text;p.shoppingDraft.quantity=text;field.dispatchEvent(new Event('input',{bubbles:true,composed:true}));sync()};
 const adjust=direction=>{const def=GROCERY_UNITS[select.value];if(!def)return;if(!amount){if(direction>0)write(def.start,select.value);return}const value=amount.value;write(Math.max(Math.min(value,def.step),Math.min(1000000,Math.round((value+direction*def.step)*1000)/1000)),select.value)};
 minus.addEventListener('click',()=>adjust(-1));plus.addEventListener('click',()=>adjust(1));
 const commit=()=>{if(!GROCERY_UNITS[select.value]||number.disabled)return false;const value=Number(number.value.trim().replace(',','.'));if(/^\d+(?:[.,]\d{1,3})?$/.test(number.value.trim())&&value>0&&value<=1000000){write(value,select.value);return true}sync();return false};
 number.addEventListener('input',()=>{number.dataset.edited='true';const value=Number(number.value.trim().replace(',','.'));if(/^\d+(?:[.,]\d{1,3})?$/.test(number.value.trim())&&value>0&&value<=1000000&&valid()){const text=shoppingAmountText(value,select.value,lang);if(text){field.value=text;p.shoppingDraft.quantity=text;amount={value,unit:select.value};display.textContent=text;number.removeAttribute('aria-invalid');minus.disabled=value<=GROCERY_UNITS[select.value].step;plus.disabled=value>=1000000}}else number.setAttribute('aria-invalid','true')});
 number.addEventListener('blur',()=>{if(number.dataset.edited==='true'){delete number.dataset.edited;commit()}});number.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();commit();number.blur()}});
 select.addEventListener('change',()=>{if(select.value==='custom'){stepper.hidden=true;extras.open=true;const more=field.closest('.shopping-more-details');if(more)more.open=true;field.focus();return}const def=GROCERY_UNITS[select.value];if(def){const unit=select.value,old=amount?.unit,scale={g:1,kg:1000,ml:1,l:1000};const mass=['g','kg'],volume=['ml','l'],compatible=mass.includes(unit)&&mass.includes(old)||volume.includes(unit)&&volume.includes(old);const value=compatible?amount.value*scale[old]/scale[unit]:amount?amount.value:def.start;write(value,unit)}});
 field.addEventListener('input',sync);
 wrap.append(head,stepper,select);line.after(wrap);const visibility=()=>{wrap.hidden=!wrap.closest('.shopping-primary-fields')&&!name.value.trim()&&!field.value.trim()};name.addEventListener('input',visibility);field.addEventListener('input',visibility);visibility();sync();
}
function groceryAutocomplete(p,t,main){
 if(p.tab!=='shopping'||p.shoppingSource!=='local'||p.shoppingDraft?.id||p.kitchenProductDraft||p.data.preferences?.shopping_enabled===false||!p.accessAllowed?.('shopping_add'))return;
 const editor=main.querySelector('.shopping-quick'),line=editor?.querySelector('.shopping-add-line'),input=line?.querySelector('[data-shopping-field="name"]'),category=editor?.querySelector('[data-shopping-field="category"]');if(!input||!category||p.busy)return;
 const epoch=p.accessEpoch,user=p.hass.user.id,list=p.kitchenListId(),lang=t('de','en'),categories=new Map(p.shoppingCategories());
 const popup=el(p,'div');popup.className='grocery-autocomplete';popup.id='ah-grocery-suggestions';popup.setAttribute('role','listbox');popup.setAttribute('aria-label',t('Artikelvorschläge','Grocery suggestions'));popup.hidden=true;line.after(popup);
 const attribution=el(p,'small',t('Erweiterter Katalog: ','Extended catalog: '));attribution.className='grocery-catalog-attribution';const source=el(p,'a','Open Food Facts · ODbL');source.href='https://world.openfoodfacts.org/terms-of-use';source.target='_blank';source.rel='noopener noreferrer';source.addEventListener('pointerdown',e=>e.preventDefault());attribution.append(source);attribution.hidden=true;popup.after(attribution);
 input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls',popup.id);input.setAttribute('aria-expanded','false');input.setAttribute('autocomplete','off');
 let rows=[],active=-1,choosing=false,pointerInPopup=false,pointerSequence=0;const valid=()=>permitted(p)&&p.tab==='shopping'&&p.shoppingSource==='local'&&!p.busy&&!p.activeDialog&&!p.shoppingDraft?.id&&!p.kitchenProductDraft&&p.accessAllowed?.('shopping_add')&&p.accessEpoch===epoch&&p.hass.user.id===user&&p.kitchenListId()===list&&input.isConnected;
 function hide(){pointerInPopup=false;popup.hidden=true;attribution.hidden=true;active=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant')}
 function highlight(index){active=index;for(const [i,option] of [...popup.children].entries())option.setAttribute('aria-selected',String(i===active));if(active>=0){input.setAttribute('aria-activedescendant',popup.children[active].id);popup.children[active].scrollIntoView?.({block:'nearest'})}else input.removeAttribute('aria-activedescendant')}
 function choose(row){if(!valid()||!categories.has(row.category)||![...category.options].some(o=>o.value===row.category))return;choosing=true;input.value=row.name;category.value=row.category;Object.assign(p.shoppingDraft,{name:row.name,category:row.category});record(p).groceryAutoCategory={draft:p.shoppingDraft,category:row.category};input.dispatchEvent(new Event('input',{bubbles:true,composed:true}));category.dispatchEvent(new Event('input',{bubbles:true,composed:true}));const quantity=editor.querySelector('[data-shopping-field="quantity"]'),suggestion=groceryDefaultAmount(row.name,row.category),state=record(p);if(quantity&&(!quantity.value.trim()||state.groceryDefaultDraft===p.shoppingDraft&&state.groceryDefaultText===quantity.value)){quantity.value=row.quantity?.trim()|| (suggestion?shoppingAmountText(suggestion.value,suggestion.unit,lang):'');state.groceryDefaultDraft=p.shoppingDraft;state.groceryDefaultText=quantity.value;p.shoppingDraft.quantity=quantity.value;quantity.dispatchEvent(new Event('input',{bubbles:true,composed:true}));}hide();choosing=false;pointerInPopup=false}
 function refresh(event){if(choosing)return;if(!valid()){hide();return}rows=grocerySearch(input.value,lang,p.data.shopping_products,8,(p.data.shopping||[]).filter(x=>(x.list_id||'')===list));popup.replaceChildren();active=-1;for(const [i,row] of rows.entries()){const option=el(p,'button');option.type='button';option.tabIndex=-1;option.id='ah-grocery-option-'+i;option.className='grocery-option';option.setAttribute('role','option');option.setAttribute('aria-selected','false');const suggested=groceryDefaultAmount(row.name,row.category),defaultText=row.quantity|| (suggested?shoppingAmountText(suggested.value,suggested.unit,lang):'');option.append(el(p,'strong',row.name),el(p,'small',categories.get(row.category)+(defaultText?' · '+defaultText:'')+(row.saved?' · '+t('Eigenes Produkt','Saved product'):row.history?' · '+t('Bereits gekauft','Previously bought'):row.external?' · Open Food Facts':'')));option.addEventListener('pointerdown',e=>{pointerSequence++;pointerInPopup=true;if(e.pointerType==='mouse')e.preventDefault()});option.addEventListener('pointercancel',()=>{pointerInPopup=false;if(input.getRootNode().activeElement!==input)hide()});option.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();choose(row)});popup.append(option)}popup.hidden=!rows.length;attribution.hidden=!rows.some(row=>row.external);input.setAttribute('aria-expanded',String(!!rows.length));input.removeAttribute('aria-activedescendant');const typed=input.value.trim().toLocaleLowerCase(),exact=typed&&rows.find(row=>String(row.name).toLocaleLowerCase()===typed);if(event?.type!=='focus'&&exact&&(p.shoppingDraft.category||'other')==='other'&&categories.has(exact.category)&&[...category.options].some(o=>o.value===exact.category)){category.value=exact.category;p.shoppingDraft.category=exact.category;record(p).groceryAutoCategory={draft:p.shoppingDraft,category:exact.category}}}
 // AH-090: clearing the name also clears what the search filled in, so the page can be left at once.
 // A quantity the person changed stays and keeps the draft protected.
 function clearAutomatic(){if(input.value.trim()||!valid())return;const state=record(p),draft=p.shoppingDraft,quantity=editor.querySelector('[data-shopping-field="quantity"]');
  if(state.groceryAutoCategory?.draft===draft&&draft.category===state.groceryAutoCategory.category&&[...category.options].some(o=>o.value==='other')){draft.category='other';category.value='other';delete state.groceryAutoCategory;category.dispatchEvent(new Event('input',{bubbles:true,composed:true}))}
  if(quantity&&quantity.value&&state.groceryDefaultDraft===draft&&state.groceryDefaultText===quantity.value){quantity.value='';draft.quantity='';delete state.groceryDefaultText;quantity.dispatchEvent(new Event('input',{bubbles:true,composed:true}))}}
 input.addEventListener('input',clearAutomatic);input.addEventListener('input',refresh);input.addEventListener('focus',refresh);
 input.addEventListener('focus',()=>{const known=groceryCatalogSize();loadGroceries().then(()=>{if(groceryCatalogSize()!==known&&input.isConnected&&input.getRootNode().activeElement===input&&input.value.trim()&&active<0)refresh()}).catch(()=>{})});
 input.addEventListener('blur',()=>{if(!pointerInPopup)hide()});popup.addEventListener('pointerup',()=>{const sequence=pointerSequence;setTimeout(()=>{if(sequence!==pointerSequence||!pointerInPopup)return;pointerInPopup=false;if(input.getRootNode().activeElement!==input)hide()},350)});input.addEventListener('keydown',e=>{if(e.key==='Escape'&&!popup.hidden){e.preventDefault();e.stopPropagation();hide()}else if(['ArrowDown','ArrowUp'].includes(e.key)){if(popup.hidden)refresh();if(!rows.length||popup.hidden)return;e.preventDefault();e.stopPropagation();highlight(active<0?(e.key==='ArrowDown'?0:rows.length-1):(active+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length)}else if((e.key==='Enter'||e.key==='Tab')&&!popup.hidden&&active>=0){if(e.key==='Enter')e.preventDefault();e.stopPropagation();choose(rows[active])}});
}

// Child dashboard: presentation of the existing restricted snapshot only.
// No new endpoints, task permissions, points, private records, dates of birth or device controls.
export function childDashboardSummary(data){
 const a=data?.access,mode=a?.child_dashboard;
 if(a?.role!=='child'||a.restricted!==true||!['adventure','explorer','teen'].includes(mode))return null;
 const tasks=Array.isArray(data.tasks)?data.tasks.filter(x=>x&&typeof x.id==='string'&&x.date===data.today):[];
 const seen=new Set(),rows=tasks.filter(x=>{if(seen.has(x.id))return false;seen.add(x.id);return true});
 const done=rows.filter(x=>x.done===true).length;
 const week=data.personal_week,total=week?.total,completed=week?.done;
 const weekly=Number.isInteger(total)&&total>=0&&Number.isInteger(completed)&&completed>=0&&completed<=total?{total,done:completed}:null;
 return {mode,total:rows.length,done,open:rows.length-done,weekly,linked:!!a.person_id};
}
function childTaskIcon(title){
 const value=String(title||'').toLowerCase();
 for(const [re,emoji] of [[/zahn|zähn|zaehn|teeth|tooth/,'🪥'],[/händ|haend|hand|wasch dich|wash/,'🧼'],[/frühstück|fruehstueck|breakfast|müsli|cereal/,'🥣'],[/haare|kämm|kaemm|hair|brush/,'🪮'],[/schuh|shoe/,'👟'],[/jacke|mantel|coat|jacket/,'🧥'],[/toilette|klo|toilet/,'🚽'],[/schlafanzug|pyjama|pajama|schlafen|sleep/,'🌙'],[/trink|drink|wasser trinken/,'🥤'],[/blume|gieß|giess|flower|water/,'🌷'],[/hausaufgab|homework|lesen|read|lern|learn/,'📚'],[/wäsche|waesche|laundry|socken|socks/,'🧦'],[/koch|cook|back|bake/,'🍳'],[/anzieh|dress|kleidung/,'👕'],[/hund|dog|pet|katze|cat/,'🐾'],[/bett|bed/,'🛏️'],[/schul|school|rucksack|backpack/,'🎒'],[/tisch|table|spuel|spül|dish/,'🍽️'],[/zimmer|room|aufraeum|aufräum|tidy/,'🧺'],[/pflanz|plant|garten|garden/,'🌱'],[/müll|muell|trash|rubbish/,'♻️']])if(re.test(value))return emoji;
 return '⭐';
}
// No remote voices: speech is initiated only on click and only with a local voice.
function stopChildSpeech(p){const r=states.get(p);if(r?.childSpeech){r.childSpeech.synth.cancel();delete r.childSpeech}}
function childReadAloud(p,t,container,task){
 const w=p.ownerDocument.defaultView,synth=w?.speechSynthesis;
 if(!synth||!w.SpeechSynthesisUtterance)return;
 const lang=p.getAttribute('lang')==='en'?'en':'de',scope=p.platformClient.requestScope();
 const status=el(p,'small','');status.setAttribute('role','status');
 const button=btn(p,t('Vorlesen','Read Aloud'),()=>{
  if(p.platformClient.requestScope()!==scope||!p.isConnected||p.data?.access?.role!=='child'||!container.isConnected)return;
  stopChildSpeech(p);
  const voice=synth.getVoices().find(v=>v.localService===true&&v.lang.toLowerCase().split('-')[0]===lang);
  if(!voice){status.textContent=t('Keine lokale Stimme verfügbar.','No local voice available.');return}
  const current=p.data.tasks?.find(x=>x.id===task.id);if(!current)return;
  const next=(current.checklist||[]).find(x=>!(current.checklist_done||[]).includes(x));
  const utterance=new w.SpeechSynthesisUtterance([current.name,next].filter(Boolean).join('. '));utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=0.85;
  const r=record(p);r.childSpeech={synth,scope,utterance};
  utterance.onend=utterance.onerror=()=>{if(r.childSpeech?.utterance===utterance)delete r.childSpeech;status.textContent='';stop.hidden=true};
  stop.hidden=false;status.textContent=t('Wird vorgelesen.','Reading aloud.');synth.speak(utterance)
 });
 button.dataset.childReadAloud=task.id;
 const stop=btn(p,t('Vorlesen stoppen','Stop Reading'),()=>{stopChildSpeech(p);status.textContent='';stop.hidden=true;button.focus()});stop.hidden=true;container.append(button,stop,status);
}
function childHelpUI(p,t,container,admin=false){
 const scope=p.platformClient.requestScope(),adminView=p.accessAdmin;
 const box=el(p,'section');box.className='child-reward-panel';box.dataset.childHelp=admin?'admin':'child';
 const body=el(p,'div');body.className='child-reward-body';box.append(el(p,'h3',admin?t('Hilfe-Anfragen der Kinder','Children’s Help Requests'):t('Brauchst du Hilfe?','Need help?')),body);
 const hint=t('Keine Notruffunktion. Bitte sprich bei dringender Hilfe direkt eine erwachsene Person an.','Not an emergency service. For urgent help, speak directly to an adult.');
 const valid=()=>p.isConnected&&box.isConnected&&scope===p.platformClient.requestScope()&&(admin?p.accessAdmin===adminView&&p.hass.user.is_admin&&p.data.settings_unlocked:!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&p.data?.access?.role==='child'&&p.data.access.child_help===true&&p.data.preferences?.child_family_plan_enabled===true);
 let busy=false;
 function draw(data=null){
  body.replaceChildren(el(p,'small',hint));
  if(!data){body.append(btn(p,admin?t('Anfragen laden','Load Requests'):t('Hilfe-Status prüfen','Check Help Status'),()=>send(admin?'child_help_admin_read':'child_help_read')));return}
  if(admin){
   if(!data.length)body.append(el(p,'p',t('Keine offenen Anfragen.','No pending requests.')));
   for(const item of data){const row=el(p,'div');row.className='child-reward-row';row.append(el(p,'strong',adminView.profiles.find(x=>x.id===item.account)?.name||t('Kinderkonto','Child account')),el(p,'small',item.date),btn(p,t('Gesehen / Hilfe anbieten','Seen / Offer Help'),()=>send('child_help_ack',{user_id:item.account,revision:item.revision})));body.append(row)}
  }else{
   body.append(el(p,'p',data.pending?t('Deine Anfrage wartet auf eine erwachsene Person.','Your request is waiting for an adult.'):data.status==='acknowledged'?t('Eine erwachsene Person hat deine Anfrage gesehen.','An adult has seen your request.'):t('Du kannst eine Hilfe-Anfrage senden.','You can send a help request.')));
   body.append(btn(p,data.pending?t('Anfrage zurückziehen','Withdraw Request'):t('Ich brauche Hilfe','I need help'),()=>send(data.pending?'child_help_cancel':'child_help_request',{revision:data.revision}),'active'));
  }
  body.append(btn(p,t('Aktualisieren','Refresh'),()=>send(admin?'child_help_admin_read':'child_help_read')))
 }
 async function send(action,fields={}){
  if(busy||!valid())return;busy=true;for(const b of body.querySelectorAll('button'))b.disabled=true;
  try{const data=await p.request('platform',{action,...fields,...(admin?{token:p.token}:{})});if(valid())draw(data)}
  catch(e){if(valid()){draw();const err=el(p,'p',t('Anfrage nicht verfügbar. Bitte erneut prüfen.','Request unavailable. Please check again.'));err.setAttribute('role','alert');body.append(err)}}
  finally{busy=false}
 }
 draw();container.append(box)
}
function childDashboardUI(p,t,sampleContainer=null){
 if(p.accessGate||p.accessAdmin||p.accessPersonal||p.platformPanel||p.demoActive||!p.isConnected||!p.hass?.user?.id)return;
 const model=childDashboardSummary(p.data),main=sampleContainer||p.shadowRoot?.querySelector('main[data-access-wall-role="child"]');if(!model||!main)return;
 const {mode,done,total,open,weekly,linked}=model;
 const playful=mode!=='teen',young=mode==='adventure';
 main.classList.add('child-dashboard');main.dataset.childDashboard=mode;
 const head=main.querySelector(':scope > .head'),grid=main.querySelector('.access-wall-grid'),oldSummary=main.querySelector('.access-wall-summary');
 if(!head||!grid||!oldSummary)return;
 const hero=el(p,'section');hero.className='child-hero';
 const greeting=el(p,'div');greeting.className='child-greeting';
 if(playful){const art=el(p,'span',young?'🚀':'🧭');art.className='child-hero-art';art.setAttribute('aria-hidden','true');greeting.append(art)}
 const special=p.data.preferences?.seasonal_greetings!==false&&seasonalGreeting(p.data.today,t);
 const copy=el(p,'div');const title=p.data.access.display_name?(special?special+', ':t('Hallo, ','Hi, '))+p.data.access.display_name:special?special+'!':young?t('Hallo, Alltagsheld!','Hello, everyday hero!'):t('Dein Tag','Your Day');
 copy.append(el(p,'h2',title),el(p,'p',!linked?t('Bitte lass dein Konto mit einer Haushaltsperson verbinden.','Ask an adult to link your household profile.'):total===0?t('Heute ist nichts geplant. Genieße deinen Tag!','Nothing planned today. Enjoy your day!'):open===0?t('Alles geschafft für heute!','All done for today!'):young?t('Heute warten kleine Abenteuer auf dich.','Small adventures await today.'):mode==='explorer'?t('Deine Missionen für heute.','Your missions for today.'):t('Deine Aufgaben und Routinen im Überblick.','Your tasks and routines at a glance.')));greeting.append(copy);hero.append(greeting);
 const status=el(p,'div');status.className='child-progress';
 if(total)status.append(el(p,'strong',String(done)+' / '+String(total)),el(p,'small',t('Heute erledigt','Completed Today')));
 if(total){const progress=el(p,'progress');progress.max=total;progress.value=done;progress.setAttribute('aria-label',t('Meine Aufgaben heute','My Tasks Today'));status.append(progress)}
 if(total>0&&done>=total){const party=el(p,'p',young?t('Alles geschafft! 🎉','All done! 🎉'):t('Alles erledigt für heute 🎉','All done for today 🎉'));party.className='child-all-done';status.append(party)}
 if(young&&total>0&&total<=12){const trail=el(p,'div');trail.className='child-star-trail';trail.setAttribute('aria-hidden','true');for(let i=0;i<total;i++)trail.append(el(p,'span',i<done?'★':'☆'));status.append(trail)}
 const earned=linked&&p.data.child_progress;
 if(earned){
  const level=el(p,'progress');level.max=earned.next_level_xp;level.value=earned.level_xp;
  level.setAttribute('aria-label',t('Meine Hubits','My Hubits'));
  status.append(el(p,'strong',t('Alltagslevel ','Everyday Level ')+earned.level),level,
   el(p,'small',(earned.xp??earned.level_xp)+' Hubits · '+earned.level_xp+' / '+earned.next_level_xp));
  if(Number.isInteger(earned.household_level))status.append(el(p,'small',t('Unser Haushalt · Alltagslevel ','Our household · Everyday level ')+earned.household_level));
 }
 if(earned?.milestones?.length){
  // The special ones stay in one row, so that today's tasks do not slide down. Everything else is one tap away.
  const all=earned.milestones.map(id=>({id,unlocked:true})).filter(b=>badgeTitle(b,t)).sort((a,b)=>badgeRarity(b)-badgeRarity(a)||(Number(b.id.slice(6))||0)-(Number(a.id.slice(6))||0));
  const shelf=list=>{const box=el(p,'div');box.className='child-achievements';for(const b of list){const one=el(p,'span');one.className='child-badge';one.append(badgeNode(p.ownerDocument,b),el(p,'small',badgeTitle(b,t)));box.append(one)}return box};
  status.append(shelf(all.slice(0,4)));
  if(all.length>4){const more=el(p,'details');more.className='child-more-badges';more.dataset.experienceDisclosure='child-badges';more.append(el(p,'summary',t('Alle meine Abzeichen','All My Badges')+' · '+all.length),shelf(all.slice(4)));status.append(more)}
 }
 if(earned&&progressAvatarPath(earned.icon)){
  const ns='http://www.w3.org/2000/svg',svg=p.ownerDocument.createElementNS(ns,'svg'),path=p.ownerDocument.createElementNS(ns,'path');
  svg.setAttribute('viewBox','-6 -6 36 36');svg.setAttribute('width','56');svg.setAttribute('height','56');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.7');svg.classList.add('progress-photo');path.setAttribute('d',progressAvatarPath(earned.icon));svg.append(path);status.prepend(svg);
 }
 if(earned?.icons?.length){
  const label=el(p,'label',t('Mein Avatar','My Avatar')),select=el(p,'select');
  const icons={photo:['Mein Foto','My Photo'],house:['Haus','House'],leaf:['Blatt','Leaf'],mountain:['Berg','Mountain'],star:['Stern','Star'],crown:['Krone','Crown'],compass:['Kompass','Compass']};
  for(const id of earned.icons){if(!Object.hasOwn(icons,id))continue;const option=el(p,'option',t(...icons[id]));option.value=id;option.selected=earned.icon===id;select.append(option)}
  select.setAttribute('aria-label',t('Mein Avatar','My Avatar'));label.append(select);status.append(label);
  const epoch=p.accessEpoch;
  status.append(btn(p,t('Avatar speichern','Save Avatar'),async()=>{
   if(p.busy||!status.isConnected||p.accessEpoch!==epoch)return;
   p.busy=true;
   try{await p.request('reward',{action:'child_progress_preferences',icon:select.value,revision:p.data.revision})}
   catch{status.append(el(p,'small',t('Bitte lade die Seite neu.','Please reload the page.')));return}
   finally{p.busy=false}
   if(p.accessEpoch===epoch)await p.load();
  }));
 }
 if(status.childElementCount)hero.append(status);oldSummary.before(hero);oldSummary.hidden=true;
 if(earned?.missions?.length){
  const block=el(p,'section');block.className='child-week-card';block.append(el(p,'h2',t('Meine Missionen','My Missions')));
  const epoch=p.accessEpoch;
  for(const mission of earned.missions){
   const item=el(p,'div');item.className='child-reward-row';
   item.append(el(p,'strong',mission.title),el(p,'small',mission.current+' / '+mission.target+' · '+displayDate(mission.end)));
   if(mission.status==='proposed'){
    for(const op of ['accept','decline'])item.append(btn(p,op==='accept'?t('Mitmachen','Join'):t('Nein danke','No Thanks'),async()=>{
     if(p.busy||!item.isConnected||p.accessEpoch!==epoch)return;
     p.busy=true;
     try{await p.request('reward',{action:'mission_reply',op,id:mission.id,revision:p.data.revision})}
     catch{item.append(el(p,'small',t('Bitte lade die Seite neu.','Please reload the page.')));return}
     finally{p.busy=false}
     if(p.accessEpoch===epoch)await p.load();
    }));
   }else if(mission.status==='waiting')item.append(el(p,'small',t('Wir warten auf die anderen.','Waiting for the others.')));
   else if(mission.status==='completed')item.append(el(p,'small',mission.shared?t('Gemeinsam geschafft.','You did it together.'):t('Geschafft.','You did it.')));
   block.append(item);
  }
  hero.after(block);
 }
 const taskSection=grid.querySelector(':scope > section');if(taskSection){
  taskSection.classList.add('child-tasks');
  const h=taskSection.querySelector('h2');if(h)h.textContent=young?t('Meine Abenteuer','My Adventures'):mode==='explorer'?t('Meine Missionen','My Missions'):t('Meine Aufgaben','My Tasks');
  const rows=[...taskSection.querySelectorAll(':scope > .access-task')];
  const modelRows=p.data.tasks||[];
  for(const [i,row] of rows.entries()){
   const task=modelRows[i];if(!task)continue;
   row.classList.add('child-task-card');row.dataset.completed=String(task.done===true);
   const name=row.querySelector(':scope > span');if(name&&playful){const mark=el(p,'span',task.done?'✓':childTaskIcon(task.name));mark.className='child-task-icon';mark.setAttribute('aria-hidden','true');name.before(mark)}
   const button=row.querySelector('[data-action="access-task-toggle"]');if(button){button.textContent=task.done?t('Erledigt ✓','Done ✓'):young?t('Geschafft!','Done!'):t('Erledigen','Complete');if(task.done)button.setAttribute('aria-label',t('Als offen markieren: ','Mark incomplete: ')+task.name)}
   if(!task.done)childReadAloud(p,t,row,task);
   const step=row.querySelector('[data-action="access-routine-next"]');if(step&&young)step.textContent=t('Schritt geschafft!','Step done!');
   // Picture routines (AH-030): a big picture for the current step and a row of small pictures for all steps.
   const box=row.querySelector('.access-routine-step');if(box&&playful&&Array.isArray(task.checklist)&&task.checklist.length){const checked=task.checklist_done||[],next=task.checklist.find(x=>!checked.includes(x));const current=box.querySelector('strong');if(current&&next){const big=el(p,'span',childTaskIcon(next));big.className='child-step-icon';big.setAttribute('aria-hidden','true');current.before(big)}const strip=el(p,'div');strip.className='child-step-strip';strip.setAttribute('aria-hidden','true');for(const item of task.checklist){const dot=el(p,'span',checked.includes(item)?'✓':childTaskIcon(item));dot.dataset.done=String(checked.includes(item));strip.append(dot)}box.append(strip)}
  }
 }
 if(weekly?.total){const week=el(p,'section');week.className='child-week-card';week.append(el(p,'h2',young?t('Meine Sterne diese Woche','My Stars This Week'):t('Meine Woche','My Week')),el(p,'strong',weekly.done+' / '+weekly.total),el(p,'small',t('Eigene Aufgaben erledigt','My completed tasks')));if(weekly.total){const bar=el(p,'progress');bar.max=weekly.total;bar.value=weekly.done;bar.setAttribute('aria-label',t('Mein Wochenfortschritt','My Weekly Progress'));week.append(bar)}grid.after(week)}
 const shop=grid.querySelector(':scope > section:nth-child(2)');
 if(shop){const details=el(p,'details');details.className='child-shopping';details.open=record(p).disclosures?.['child-shopping']??false;details.dataset.experienceDisclosure='child-shopping';const summary=el(p,'summary',(playful?'🛒  ':'')+t('Beim Einkauf helfen','Help with shopping'));const h=shop.querySelector(':scope > h2');h?.remove();details.append(summary,...shop.children);shop.replaceWith(details)}
 if(linked&&p.data.access.child_help===true&&p.data.preferences?.child_family_plan_enabled===true)childHelpUI(p,t,main);
 if(p.data.preferences?.child_rewards_enabled===true&&linked)childRewardPanel(p,t,main);if(p.data.access.child_wallet===true&&linked)childWalletPanel(p,t,main);if(linked)sharedFamilyPlanUI(p,t,main,true);applyKidsTheme(p,t,main,model);p.shadowRoot.append(el(p,'style',childDashboardCSS),el(p,'style',CARE_CSS+FLAT_CSS+MESSAGES_CSS+PETS_CSS),el(p,'style',KIDS_CSS+BADGE_CSS),el(p,'style',KIDS_THEME_CSS));
}
// Fictional child snapshot, rendered with exactly the production dashboard
// renderer and restricted task markup. Every write is handled locally.
const demoChildAdapters=new WeakMap();
function demoChildPreview(host,t,main){
 const state=host.demoState;if(!state||host.demoPage!=='family')return;
 const box=el(host,'details');box.className='demo-child-preview';box.open=!!state.childPreview;
 box.append(el(host,'summary',t('Kinderdashboard ausprobieren','Try the Child Dashboard')));main.append(box);
 box.addEventListener('toggle',()=>{if(!box.isConnected||host.demoState!==state||state.childPreview===box.open)return;state.childPreview=box.open;if(box.open)host.render()});
 if(!state.childPreview)return;
 const modes=el(host,'select');modes.setAttribute('aria-label',t('Kinderdashboard-Darstellung','Child Dashboard Style'));
 for(const [id,title] of [['adventure',t('Abenteuer','Adventure')],['explorer',t('Entdecker','Explorer')],['teen',t('Jugendliche','Teen')]]){const option=el(host,'option',title);option.value=id;option.selected=(state.childMode||'adventure')===id;modes.append(option)}
 const label=el(host,'label',t('Darstellung','Style'));label.append(modes);box.append(label);
 modes.addEventListener('change',e=>{e.stopPropagation();state.childMode=modes.value;host.render()});
 const own=host.demoItems(0).filter(r=>r.person===2),week=host.demoWeekStart(),day=own[0]?.day||0,date=new Date(week+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+day);
 const today=date.toISOString().slice(0,10),done=own.filter(r=>host.demoDone.includes(r.key)),xp=104+done.reduce((sum,r)=>sum+Math.ceil(r.minutes/5),0);
 const model=host.demoChallengeData(),missions=host.demoMissionState().filter(m=>m.participants.includes('2'));
 const child=state.childSample??={icon:'leaf',revision:0,requests:[],invite:'proposed'};
 const demoMission={id:'sample-child-invite',title:t('Gemeinsam den Tisch decken','Set the table together'),start:week,end:dayAtSample(week,6),current:0,target:1,status:child.invite,shared:true};
 const snapshot={revision:child.revision,today,access:{role:'child',restricted:true,managed:false,person_id:'2',display_name:'Mia',actions:['toggle'],child_dashboard:state.childMode||'adventure'},
  preferences:{shopping_enabled:false,child_rewards_enabled:!['off','minimal'].includes(state.progressMode)},tasks:own.filter(r=>r.day===day).map(r=>({id:r.key,name:r.task.name,date:today,done:host.demoDone.includes(r.key)})),shopping:[],
  personal_week:{done:done.length,total:own.length},child_progress:{xp,level:1+Math.floor(xp/100),level_xp:xp%100,next_level_xp:100,household_level:model.shared.level,milestones:['tasks_1','tasks_5'],icons:['house','leaf'],icon:child.icon,missions:[...missions,...(child.invite==='declined'?[]:[demoMission])]}};
 if(['off','minimal'].includes(state.progressMode))delete snapshot.child_progress;
 else if(state.progressMode==='motivation')delete snapshot.child_progress.household_level;
 const live=()=>host.demoActive&&host.demoState===state&&host.demoPage==='family';
 const reward=()=>({available:40+done.reduce((sum,r)=>sum+Math.ceil(r.minutes/5),0),rewards:[{id:'sample-reward',title:t('Familienfilm aussuchen','Choose a family movie'),cost:25}],requests:child.requests.map(x=>({...x})),revision:child.revision});
 let adapter=demoChildAdapters.get(state);
 if(!adapter){
  adapter={ownerDocument:host.ownerDocument,shadowRoot:host.shadowRoot,hass:{user:{id:'demo-child'}},platformClient:{requestScope:()=> 'demo-child'},getAttribute:k=>host.getAttribute(k),accessEpoch:0,
   get isConnected(){return host.isConnected&&live()},render:()=>{if(live())host.render()},load:async()=>{if(live())host.render()},request:async(type,body)=>{
    if(!live()||type!=='reward')throw Error('Demo closed');
    if(body.action==='child_read')return adapter.reward();
    if(body.action==='child_progress_preferences'&&['house','leaf'].includes(body.icon))child.icon=body.icon;
    else if(body.action==='mission_reply'&&body.id==='sample-child-invite'&&child.invite==='proposed'&&['accept','decline'].includes(body.op))child.invite=body.op==='accept'?'waiting':'declined';
    else if(body.action==='child_request'&&body.id==='sample-reward'&&!child.requests.some(x=>x.status==='pending'))child.requests.push({id:'request-'+child.revision,reward_id:'sample-reward',title:t('Familienfilm aussuchen','Choose a family movie'),cost:25,status:'pending'});
    else if(body.action==='child_cancel'&&child.requests.some(x=>x.id===body.id&&x.status==='pending'))child.requests.find(x=>x.id===body.id).status='cancelled';
    else if(body.action==='mission_reply'&&['accept','decline'].includes(body.op)){const mission=state.missions.find(m=>m.id===body.id&&m.participants.includes('2')&&m.status==='proposed');if(!mission)throw Error('Unavailable mission');mission.status=body.op==='accept'?'active':'declined'}
    else throw Error('Unavailable demo action');
    child.revision++;return adapter.reward();
   }};
  demoChildAdapters.set(state,adapter);
 }
 adapter.data=snapshot;adapter.reward=reward;
 // Reuse the production restricted markup without an account header, real
 // access controls or any inherited host methods that can send requests.
 const view={data:snapshot,accessHeader:()=>'',accessLabel:()=>'',accessRoutineStep:()=>'',accessErrorView:()=>'',offlineShoppingNotice:()=>'',accessButton:host.accessButton.bind(host)};
 const source=el(host,'template');source.innerHTML=host.accessRestrictedView.call(view);
 const section=el(host,'section');section.className='access-wall';section.append(...source.content.querySelector('main').childNodes);box.append(section);
 // The preview owns its form controls; prevent the host demo change handler from rerendering and discarding unsaved selections.
 section.addEventListener('change',e=>e.stopPropagation());
 section.addEventListener('input',e=>e.stopPropagation());
 childDashboardUI(adapter,t,section);
 for(const button of section.querySelectorAll('[data-action="access-task-toggle"]'))button.addEventListener('click',e=>{e.stopPropagation();if(!live())return;const key=button.dataset.id;host.demoDone=host.demoDone.includes(key)?host.demoDone.filter(x=>x!==key):[...host.demoDone,key];host.render()});
 for(const button of section.querySelectorAll('[data-action="access-reload"]'))button.addEventListener('click',e=>{e.stopPropagation();if(live())host.render()});
}
function dayAtSample(day,offset){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10)}

// Explicit load only. Responses are scoped to this panel, session and currently connected account.
// Pocket money is an offline record of real-world cash, not a payment system.
export {childTaskIcon};
// Savings jar for a child's wish: fills with the current balance up to the target.
export function savingsJar(p,t,value,max,done,title){
 const ns='http://www.w3.org/2000/svg',doc=p.ownerDocument,share=max>0?Math.max(0,Math.min(1,value/max)):0;
 const box=doc.createElement('div');box.className='savings-jar';box.setAttribute('role','img');
 box.setAttribute('aria-label',title+': '+Math.round(share*100)+' % '+t('gespart','saved'));
 const svg=doc.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 80 100');svg.setAttribute('width','72');svg.setAttribute('height','90');svg.setAttribute('aria-hidden','true');
 const make=(tag,attrs)=>{const n=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n};
 const clip=make('clipPath',{id:'jar-'+Math.random().toString(36).slice(2)});clip.append(make('path',{d:'M18 22h44v8c6 4 10 10 10 18v36a10 10 0 0 1-10 10H18A10 10 0 0 1 8 84V48c0-8 4-14 10-18z'}));
 const fillTop=94-share*64;
 svg.append(clip,make('rect',{x:'8',y:String(fillTop),width:'64',height:String(94-fillTop),fill:done?'#2ecc71':'#f2b134','clip-path':'url(#'+clip.id+')'}),
  make('path',{d:'M18 22h44v8c6 4 10 10 10 18v36a10 10 0 0 1-10 10H18A10 10 0 0 1 8 84V48c0-8 4-14 10-18z',fill:'none',stroke:'currentColor','stroke-width':'3'}),
  make('rect',{x:'14',y:'10',width:'52',height:'12',rx:'4',fill:'none',stroke:'currentColor','stroke-width':'3'}));
 const label=doc.createElement('strong');label.textContent=done?'🎉':Math.round(share*100)+' %';
 box.append(svg,label);return box;
}
export function walletCents(text){
 const raw=String(text??'').trim();if(!/^\d{1,7}(?:[.,]\d{1,2})?$/.test(raw))return null;
 const [whole,fraction='']=raw.replace(',','.').split('.'),n=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 return Number.isSafeInteger(n)&&n<=100000000?n:null;
}
// Shared family goals and planned activities are explicit household-wide records.
// Shared life records are explicitly published by an unlocked administrator; private dates remain private.
export function familyWeekGroups(rows){
 const groups=new Map();
 for(const x of rows||[]){if(!x||!['birthday','anniversary','activity','trip'].includes(x.kind)||typeof x.title!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x.date))continue;if(!groups.has(x.date))groups.set(x.date,[]);groups.get(x.date).push(x)}
 return [...groups].sort(([a],[b])=>a.localeCompare(b))
}
function familyLifeSections(p,t,body,d,admin,child,send,field,remove,state){
 state.openTrips??=new Set();
 const captions={birthday:t('Geburtstag','Birthday'),anniversary:t('Jahrestag','Anniversary'),activity:t('Aktivität','Activity'),trip:t('Urlaub / Reise','Holiday / trip')};
 const section=(title)=>{const a=el(p,'section');a.className='family-life-section';a.append(el(p,'h3',title));body.append(a);return a};
 const select=(choices,value)=>{const n=el(p,'select');for(const [v,label] of choices){const o=el(p,'option',label);o.value=v;n.append(o)}n.value=value;return n};
 const board=section(t('Familienpinnwand','Family Noticeboard'));board.dataset.familyNoticeboard='true';
 board.append(el(p,'small',child?t('Gemeinsame Hinweise für dich.','Shared notices for you.'):t('Nur ausdrücklich geteilte Hinweise. Keine privaten Profildaten eintragen.','Only explicitly shared notices. Do not enter private profile data.')));
 function noticeEditor(parent,item=null){
  const form=el(p,'div');form.className='family-life-fields';
  const [tl,title]=field(t('Titel','Title'),'text',item?.title||''),[dl,expires]=field(t('Sichtbar bis (optional)','Visible through (optional)'),'date',item?.expires||'');
  expires.min=p.data.today;
  const ml=el(p,'label',t('Hinweis','Notice')),message=el(p,'textarea');message.maxLength=1000;message.rows=3;message.value=item?.message||'';ml.append(message);
  const check=(caption,checked)=>{const label=el(p,'label');label.className='checkline';const input=el(p,'input');input.type='checkbox';input.checked=checked;label.append(input,el(p,'span',caption));return [label,input]};
  const [pl,pinned]=check(t('Oben anheften','Pin to top'),item?.pinned===true),[cl,visible]=check(t('Auch im Kinderdashboard anzeigen','Also show on child dashboard'),item?.child_visible===true);
  form.append(tl,ml,dl,pl,cl,btn(p,item?t('Änderung speichern','Save Changes'):t('Hinweis veröffentlichen','Post Notice'),()=>{if(title.value.trim()&&message.value.trim())send(item?'family_notice_edit':'family_notice_add',{...(item?{id:item.id}:{}),title:title.value.trim(),message:message.value.trim(),expires:expires.value,pinned:pinned.checked,child_visible:visible.checked})},'active'));
  if(item)form.append(btn(p,t('Abbrechen','Cancel'),()=>form.remove()));parent.append(form)
 }
 if(admin){const add=el(p,'details');add.className='family-plan-add';add.append(el(p,'summary',t('Hinweis erstellen','Create Notice')));noticeEditor(add);board.append(add)}
 for(const item of d.notices||[]){const row=el(p,'article');row.className='child-reward-row';row.dataset.familyNoticeId=item.id;row.append(el(p,'strong',(item.pinned?'📌 ':'')+item.title),el(p,'p',item.message));if(item.expires)row.append(el(p,'small',t('Bis ','Through ')+item.expires));if(admin)row.append(el(p,'small',item.child_visible?t('Für Kinder sichtbar','Visible to children'):t('Nur Erwachsene','Adults only')),btn(p,t('Bearbeiten','Edit'),()=>{if(!row.querySelector('.family-life-fields'))noticeEditor(row,item)}),btn(p,t('Entfernen','Remove'),()=>remove(row,'family_notice_remove',item.id)));board.append(row)}
 if(!d.notices?.length)board.append(el(p,'small',t('Keine aktuellen Hinweise.','No current notices.')));
 const week=section(t('Gemeinsame Familienwoche','Shared Family Week'));week.append(el(p,'small',''));
 for(const [date,rows] of familyWeekGroups(d.week)){const group=el(p,'div');group.className='family-life-day';group.append(el(p,'strong',date));for(const row of rows)group.append(el(p,'div',captions[row.kind]+' · '+row.title));week.append(group)}
 if(!d.week?.length)week.append(el(p,'small',t('Keine gemeinsamen Termine in den nächsten sieben Tagen.','No shared events in the next seven days.')));
 const occasions=section(t('Geburtstage & Jahrestage','Birthdays & Anniversaries'));
 occasions.append(el(p,'small',''));
 function occasionEditor(parent,item=null){
  const form=el(p,'div');form.className='family-life-fields';
  const [titleLabel,title]=field(t('Anlass / Titel','Occasion / title'),'text',item?.title||''),[dateLabel,date]=field(t('Datum','Date'),'date',item?.date||p.data.today),kind=select([['birthday',captions.birthday],['anniversary',captions.anniversary]],item?.kind||'birthday');kind.setAttribute('aria-label',t('Anlassart','Occasion type'));
  form.append(titleLabel,dateLabel,kind,btn(p,item?t('Änderung speichern','Save Changes'):t('Anlass hinzufügen','Add Occasion'),()=>{if(title.value.trim()&&date.value)send(item?'family_milestone_edit':'family_milestone_add',{...(item?{id:item.id}:{}),title:title.value.trim(),date:date.value,kind:kind.value})},'active'));
  if(item)form.append(btn(p,t('Abbrechen','Cancel'),()=>form.remove()));parent.append(form)
 }
 if(admin){const add=el(p,'details');add.className='family-plan-add';add.append(el(p,'summary',t('Anlass hinzufügen','Add Occasion')));occasionEditor(add);occasions.append(add)}
 for(const item of [...(d.milestones||[])].sort((a,b)=>a.next.localeCompare(b.next))){
  const row=el(p,'div');row.className='child-reward-row';row.append(el(p,'strong',item.title),el(p,'small',captions[item.kind]+' · '+item.next));
  if(admin)row.append(btn(p,t('Bearbeiten','Edit'),()=>{if(!row.querySelector('.family-life-fields'))occasionEditor(row,item)}),btn(p,t('Entfernen','Remove'),()=>remove(row,'family_milestone_remove',item.id)));occasions.append(row)
 }
 if(!d.milestones?.length)occasions.append(el(p,'small',t('Noch keine Anlässe.','No occasions yet.')));
 const trips=section(t('Urlaub & Packlisten','Holidays & Packing Lists'));
 const packLabels={water:t('Wasser','Water'),snacks:t('Snacks','Snacks'),weather:t('Wettergerechte Kleidung','Weather-appropriate clothing'),firstaid:t('Erste-Hilfe-Set','First aid kit'),clothes:t('Kleidung','Clothes'),toiletries:t('Kulturbeutel','Toiletries'),charger:t('Ladegeräte','Chargers'),documents:t('Reisedokumente','Travel documents'),medication:t('Persönliche Medikamente prüfen','Check personal medication'),windows:t('Fenster und Türen prüfen','Check windows and doors'),appliances:t('Geräte und Licht prüfen','Check appliances and lights'),keys:t('Schlüssel und Reisedokumente prüfen','Check keys and travel documents'),petcare:t('Tierbetreuung und Pflanzenversorgung klären','Arrange pet and plant care'),unpack:t('Koffer auspacken','Unpack luggage'),laundry:t('Wäsche sortieren','Sort laundry'),restock:t('Vorräte prüfen','Check supplies'),resume_reminders:t('Urlaubsmodus bei Bedarf ausschalten','Switch off vacation mode if needed')};
 function tripEditor(parent,item=null){
  const form=el(p,'div');form.className='family-life-fields';
  const [nameLabel,name]=field(t('Reise / Ausflug','Trip / outing'),'text',item?.title||''),[startLabel,start]=field(t('Von','From'),'date',item?.start||p.data.today),[endLabel,end]=field(t('Bis einschließlich','Through'),'date',item?.end||p.data.today);
  if(!item)start.min=p.data.today;
  const template=select([['',t('Leere Packliste','Empty Packing List')],['daytrip',t('Tagesausflug','Day trip')],['weekend',t('Wochenende','Weekend')],['holiday',t('Urlaub','Vacation')],['departure_return',t('Abreise & Rückkehr','Departure & Return')]],'');template.setAttribute('aria-label',t('Packlistenvorlage','Packing list template'));
  form.append(nameLabel,startLabel,endLabel);if(!item)form.append(template);
  form.append(btn(p,item?t('Änderung speichern','Save Changes'):t('Reise planen','Plan Trip'),()=>{if(name.value.trim()&&start.value&&end.value&&start.value<=end.value)send(item?'family_trip_edit':'family_trip_add',{...(item?{id:item.id}:{}),title:name.value.trim(),start:start.value,end:end.value,...(!item?{template:template.value}:{})})},'active'));
  if(item)form.append(btn(p,t('Abbrechen','Cancel'),()=>form.remove()));parent.append(form)
 }
 if(admin){const add=el(p,'details');add.className='family-plan-add';add.append(el(p,'summary',t('Reise planen','Plan Trip')));tripEditor(add);trips.append(add)}
 const tripRows=[...(d.trips||[])].sort((a,b)=>Number(a.end<p.data.today)-Number(b.end<p.data.today)||a.start.localeCompare(b.start));
 for(const trip of tripRows){
  const row=el(p,'article');row.className='family-trip-card';row.append(el(p,'strong',trip.title),el(p,'small',trip.start+' – '+trip.end));
  if(!child){
   const items=trip.packing||[],done=items.filter(x=>x.done).length;const details=el(p,'details');details.open=state.openTrips.has(trip.id);details.addEventListener('toggle',()=>{if(details.isConnected){if(details.open)state.openTrips.add(trip.id);else state.openTrips.delete(trip.id)}});details.append(el(p,'summary',t('Packliste','Packing List')+' · '+done+'/'+items.length));
   if(items.length){const progress=el(p,'progress');progress.max=items.length;progress.value=done;progress.setAttribute('aria-label',t('Gepackt','Packed'));details.append(progress)}
   for(const phase of ['packing','departure','return']){const group=items.filter(x=>(x.phase||'packing')===phase);if(!group.length)continue;if(phase!=='packing')details.append(el(p,'h4',phase==='departure'?t('Vor der Abreise','Before Departure'):t('Nach der Rückkehr','After Returning')));for(const item of group){const line=el(p,'div');line.className='family-pack-row';const label=el(p,'label'),input=el(p,'input');input.type='checkbox';input.checked=item.done;input.disabled=!admin;input.addEventListener('change',()=>{state.openTrips.add(trip.id);input.disabled=true;send('family_trip_pack_toggle',{id:trip.id,item:item.id,done:input.checked})});label.append(input,el(p,'span',item.title||packLabels[item.template]||''));line.append(label);
    if(admin)line.append(btn(p,t('Entfernen','Remove'),async()=>{if(await p.confirmDialog(t('Packlisteneintrag entfernen?','Remove packing item?')))send('family_trip_pack_remove',{id:trip.id,item:item.id,confirmation:'REMOVE_FAMILY_ITEM'})}));details.append(line)}}
   if(admin){const [label,title]=field(t('Eigener Packlisteneintrag','Custom packing item'));const phase=select([['packing',t('Packliste','Packing List')],['departure',t('Abreise','Departure')],['return',t('Rückkehr','Return')]],'packing');phase.setAttribute('aria-label',t('Checklistenbereich','Checklist section'));details.append(label,phase,btn(p,t('Hinzufügen','Add'),()=>{if(title.value.trim()){state.openTrips.add(trip.id);send('family_trip_pack_add',{id:trip.id,title:title.value.trim(),phase:phase.value})}}))}
   row.append(details)
  }
  // The trips page has more room. The old list stays as it is, so nothing is lost.
  if(!child&&p.data.preferences?.trips_enabled===true&&trip.end>=p.data.today&&!(p.data.trips?.rows||[]).some(x=>x.start===trip.start&&x.title===trip.title))row.append(btn(p,t('Zu „Reisen & Packlisten“ übernehmen','Bring to "Trips & Packing Lists"'),async()=>{
   if(p.busy)return;p.busy=true;p.error='';p.notice='';try{const known=new Set((p.data.trips?.rows||[]).map(x=>x.id)),items=trip.packing||[];p.data=await p.request('change',{action:'trip_save',title:trip.title,start:trip.start<p.data.today?p.data.today:trip.start,end:trip.end,people:(p.data.people||[]).map(x=>x.id),suggest:false});const made=p.data.trips.rows.find(x=>!known.has(x.id));
    for(const [from,phase] of [['packing','pack'],['departure','leave'],['return','back']]){const words=[...new Set(items.filter(x=>(x.phase||'packing')===from).map(x=>(x.title||packLabels[x.template]||'').slice(0,120)).filter(Boolean))];if(made&&words.length)p.data=await p.request('change',{action:'trip_item_add',id:made.id,words,phase})}
    p.notice=t('Übernommen. Die Liste hier bleibt, bis du sie entfernst.','Brought over. The list here stays until you remove it.')}catch(e){p.error=serverMessage(p,e)}finally{p.busy=false;p.render()}}));
  if(admin)row.append(btn(p,t('Bearbeiten','Edit'),()=>{if(!row.querySelector('.family-life-fields'))tripEditor(row,trip)}),btn(p,t('Entfernen','Remove'),()=>remove(row,'family_trip_remove',trip.id)));trips.append(row)
 }
 if(!tripRows.length)trips.append(el(p,'small',t('Noch keine Reisen.','No trips yet.')));
}
function sharedFamilyPlanUI(p,t,main,child=false){
 if(child){if(!childDashboardSummary(p.data)||p.data.preferences?.child_family_plan_enabled!==true)return}
 else if(!permitted(p)||!['dashboard','family'].includes(p.tab)||p.data.preferences?.family_enabled!==true||p.dashboardDraft||p.privateDraft||p.privatePending)return;
 const admin=!child&&p.hass.user.is_admin&&p.data.settings_unlocked,scope=p.platformClient.requestScope(),account=p.hass.user.id,tab=p.tab;
 const rec=record(p),key=JSON.stringify([scope,account,child,admin,child?p.data.access.person_id:tab]);
 if(rec.sharedPlan?.key!==key)rec.sharedPlan={key,open:false,data:null,busy:false};
 const state=rec.sharedPlan;
 if(!child&&tab==='dashboard'&&p.navigationGroups().flatMap(g=>g[3]).some(([id])=>id==='family')){
  const shortcut=el(p,'section');shortcut.className='family-plan-shortcut';
  const copy=el(p,'div');copy.append(el(p,'h3',t('Familienplan','Family Plan')),el(p,'small',''));
  const open=btn(p,t('Familienplan öffnen','Open Family Plan'),()=>{rec.openFamilyPlan=true;go(p,'family')});open.dataset.familyPlanOpen='true';shortcut.append(copy,open);main.append(shortcut);return
 }
 const fromHome=!child&&tab==='family'&&rec.openFamilyPlan===true;if(fromHome){delete rec.openFamilyPlan;state.open=true}
 const box=el(p,'details');box.className='child-reward-panel shared-family-plan';box.open=state.open;
 const body=el(p,'div');body.className='child-reward-body';box.append(el(p,'summary',t('Gemeinsame Ziele & Aktivitäten','Shared Goals & Activities')),body);
 if(child)main.append(box);else{const after=main.querySelector('.family-progress,.pageintro');if(after)after.after(box);else main.prepend(box)}
 box.addEventListener('toggle',()=>{if(box.isConnected)state.open=box.open});
 const valid=()=>p.isConnected&&p.hass?.user?.id===account&&p.platformClient.requestScope()===scope&&rec.sharedPlan===state&&!p.activeDialog&&(child?!!childDashboardSummary(p.data)&&p.data.preferences?.child_family_plan_enabled===true&&!p.accessAdmin&&!p.accessGate&&!p.accessPersonal:permitted(p)&&p.tab===tab&&p.data.preferences?.family_enabled===true&&admin===!!(p.hass.user.is_admin&&p.data.settings_unlocked));
 async function send(action,fields={}){
  if(!box.isConnected||!valid()||state.busy)return;state.busy=true;for(const b of body.querySelectorAll('button:not([data-family-plan-close])'))b.disabled=true;
  try{const response=await p.request('platform',{action,...fields,...(admin?{token:p.token}:{}),...(state.data?{revision:state.data.revision}:{})});if(!valid())return;state.data=response;if(box.isConnected)draw();else p.render()}
  catch(e){if(valid()){state.data=null;if(box.isConnected){body.replaceChildren(el(p,'p',t('Plan nicht verfügbar oder geändert. Bitte neu laden.','Plan unavailable or changed. Please reload.')),btn(p,t('Neu laden','Reload'),()=>send('family_plan_read')),planToolbar())}}}
  finally{state.busy=false}
 }
 function field(label,type='text',value=''){const wrap=el(p,'label',label),input=el(p,'input');input.type=type;input.value=value;input.maxLength=120;wrap.append(input);return [wrap,input]}
 function remove(row,action,id){row.querySelector('.child-reward-confirm')?.remove();const prompt=el(p,'div');prompt.className='child-reward-confirm';prompt.append(el(p,'p',t('Eintrag wirklich entfernen?','Remove this item?')),btn(p,t('Bestätigen','Confirm'),()=>send(action,{id,confirmation:'REMOVE_FAMILY_ITEM'})),btn(p,t('Abbrechen','Cancel'),()=>prompt.remove()));row.append(prompt)}
 const kinds={walk:t('Spaziergang','Walk'),bike:t('Fahrradtour','Bike ride'),hike:t('Wanderung','Hike'),home:t('Zu Hause','At home'),outing:t('Ausflug','Outing'),other:t('Sonstiges','Other')};
 function closePlan(){state.open=false;box.open=false;box.querySelector(':scope > summary')?.focus({preventScroll:true});box.scrollIntoView({block:'nearest',behavior:'instant'})}
 function planToolbar(bottom=false){const bar=el(p,'div');bar.className='family-plan-toolbar';if(!bottom&&state.data)bar.append(btn(p,t('Aktualisieren','Refresh'),()=>send('family_plan_read')));const close=btn(p,t('Plan schließen','Close Plan'),closePlan);close.dataset.familyPlanClose='true';bar.append(close);if(!child&&tab==='family')bar.append(btn(p,t('Zur Startseite','Back to Today'),()=>go(p,'dashboard')));return bar}
 function draw(){
  body.replaceChildren();const d=state.data;
  if(!d){body.append(el(p,'small',''),btn(p,t('Familienplan laden','Load Family Plan'),()=>send('family_plan_read')),planToolbar());return}
  body.append(planToolbar());familyLifeSections(p,t,body,d,admin,child,send,field,remove,state);body.append(el(p,'h3',t('Unsere gemeinsamen Ziele','Our Shared Goals')));
  const goalUnits={count:t('Anzahl','Count'),minutes:t('Minuten','Minutes'),points:t('Zielpunkte','Goal points')};
  if(admin){
   const form=el(p,'div');form.className='child-reward-fields';const [label,title]=field(t('Gemeinsames Ziel','Shared goal')), [num,target]=field(t('Zielwert','Target value'),'number','4');target.min='1';target.max='10000';target.step='1';const unitLabel=el(p,'label',t('Einheit','Unit')),unit=el(p,'select');for(const [v,n] of Object.entries(goalUnits)){const o=el(p,'option',n);o.value=v;unit.append(o)}unitLabel.append(unit);const [rewardLabel,reward]=field(t('Gemeinsame Belohnung (optional)','Shared reward (optional)'));
   const ideas=el(p,'select');ideas.setAttribute('aria-label',t('Zielidee','Goal idea'));const examples=[['',t('Eigene Idee','Your idea')],['walk',t('Gemeinsame Spaziergänge','Walks together')],['cook',t('Gemeinsam kochen','Cook together')],['game',t('Spieleabende','Game nights')],['out',t('Familienausflüge','Family outings')]];for(const [v,n] of examples){const o=el(p,'option',n);o.value=v;ideas.append(o)}ideas.addEventListener('change',()=>{if(!title.value.trim()&&ideas.value)title.value=examples.find(x=>x[0]===ideas.value)[1]});
   form.append(ideas,label,num,unitLabel,rewardLabel,el(p,'small',t('Zielpunkte sind manuell erfasster Familienfortschritt, kein persönliches Punkteguthaben.','Goal points are manually recorded family progress, not a personal points balance.')),btn(p,t('Ziel hinzufügen','Add Goal'),()=>{const n=Number(target.value);if(title.value.trim()&&Number.isInteger(n)&&n>=1&&n<=10000)send('family_goal_add',{title:title.value.trim(),target:n,unit:unit.value,reward:reward.value.trim()})}));const add=el(p,'details');add.className='family-plan-add';add.append(el(p,'summary',t('Ziel hinzufügen','Add Goal')),form);body.append(add)
  }
  for(const g of d.goals){const row=el(p,'div');row.className='child-reward-row';row.append(el(p,'strong',g.title),el(p,'small',g.current+' / '+g.target+' '+(goalUnits[g.unit]||goalUnits.count)+(g.current===g.target?' · '+t('Geschafft!','Completed!'):'')));const bar=el(p,'progress');bar.max=g.target;bar.value=g.current;bar.setAttribute('aria-label',g.title);row.append(bar);
   if(g.reward)row.append(el(p,'small',t('Gemeinsame Belohnung: ','Shared reward: ')+g.reward),el(p,'small',g.rewarded_on?t('Belohnung bestätigt am ','Reward confirmed on ')+displayDate(g.rewarded_on):g.current===g.target?t('Bereit zur Bestätigung','Ready for confirmation'):t('Noch nicht erreicht','Not reached yet')));
   if(admin){if(!g.rewarded_on){const plus=btn(p,t('+ 1 Fortschritt','+ 1 Progress'),()=>send('family_goal_progress',{id:g.id,current:g.current+1}));plus.disabled=g.current>=g.target;const minus=btn(p,t('− 1 Korrektur','− 1 Correction'),()=>send('family_goal_progress',{id:g.id,current:g.current-1}));minus.disabled=g.current<=0;const [valueLabel,value]=field(t('Fortschritt gesamt','Total progress'),'number',String(g.current));value.min='0';value.max=String(g.target);value.step='1';row.append(plus,minus,valueLabel,btn(p,t('Fortschritt speichern','Save Progress'),()=>{const n=Number(value.value);if(value.value!==''&&Number.isInteger(n)&&n>=0&&n<=g.target)send('family_goal_progress',{id:g.id,current:n})}));if(g.reward&&g.current===g.target)row.append(btn(p,t('Belohnung bestätigen','Confirm Reward'),()=>{const prompt=el(p,'div');prompt.className='child-reward-confirm';prompt.append(el(p,'p',t('Gemeinsame Belohnung wirklich als erhalten bestätigen?','Confirm that the shared reward has been received?')),btn(p,t('Bestätigen','Confirm'),()=>send('family_goal_reward',{id:g.id,confirmation:'CONFIRM_FAMILY_REWARD'})),btn(p,t('Abbrechen','Cancel'),()=>prompt.remove()));row.querySelector('.child-reward-confirm')?.remove();row.append(prompt)}))}row.append(btn(p,t('Entfernen','Remove'),()=>remove(row,'family_goal_remove',g.id)))}body.append(row)}
  if(!d.goals.length)body.append(el(p,'small',t('Noch keine gemeinsamen Ziele.','No shared goals yet.')));
  body.append(el(p,'h3',t('Geplante Familienaktivitäten','Planned Family Activities')));
  if(admin){const form=el(p,'div');form.className='child-reward-fields';const [label,title]=field(t('Aktivität','Activity')), [dateLabel,date]=field(t('Datum','Date'),'date',p.data.today);date.min=p.data.today;const kind=el(p,'select');kind.setAttribute('aria-label',t('Art','Type'));for(const [v,n] of Object.entries(kinds)){const o=el(p,'option',n);o.value=v;kind.append(o)}
   const [routeLabel,route]=field(t('Komoot-Tourenlink (optional)','Komoot tour link (optional)'),'url');route.maxLength=512;route.placeholder='https://www.komoot.com/tour/…';
   form.append(label,dateLabel,kind,routeLabel,el(p,'small',''),btn(p,t('Aktivität planen','Plan Activity'),()=>{if(title.value.trim()&&date.value)send('family_activity_add',{title:title.value.trim(),date:date.value,kind:kind.value,route:route.value.trim()})}));const add=el(p,'details');add.className='family-plan-add';add.append(el(p,'summary',t('Aktivität planen','Plan Activity')),form);body.append(add)}
  const activities=[...d.activities].sort((a,b)=>Number(a.done)-Number(b.done)||a.date.localeCompare(b.date));
  for(const a of activities){const row=el(p,'div');row.className='child-reward-row';row.append(el(p,'strong',a.title),el(p,'small',a.date+' · '+(kinds[a.kind]||'')+(a.done?' · '+t('Erledigt','Done'):'')));
   if(!child&&typeof a.route==='string'&&/^https:\/\/www\.komoot\.com\/tour\/\d{1,20}$/.test(a.route)){const link=el(p,'a',t('Tour in Komoot öffnen','Open Tour in Komoot'));link.href=a.route;link.target='_blank';link.rel='noopener noreferrer';row.append(link)}
   if(admin){row.append(btn(p,a.done?t('Wieder öffnen','Reopen'):t('Erledigt markieren','Mark Done'),()=>send('family_activity_done',{id:a.id,done:!a.done})),btn(p,t('Entfernen','Remove'),()=>remove(row,'family_activity_remove',a.id)));if(a.date>=p.data.today)row.append(btn(p,t('Bearbeiten','Edit'),()=>{if(row.querySelector('.family-life-fields'))return;const form=el(p,'div');form.className='family-life-fields';const [tl,title]=field(t('Aktivität','Activity'),'text',a.title),[dl,date]=field(t('Datum','Date'),'date',a.date),[rl,route]=field(t('Komoot-Tourenlink (optional)','Komoot tour link (optional)'),'url',a.route||'');route.maxLength=512;date.min=p.data.today;const kind=el(p,'select');for(const [v,n] of Object.entries(kinds)){const o=el(p,'option',n);o.value=v;kind.append(o)}kind.value=a.kind;kind.setAttribute('aria-label',t('Art','Type'));form.append(tl,dl,kind,rl,btn(p,t('Änderung speichern','Save Changes'),()=>{if(title.value.trim()&&date.value)send('family_activity_edit',{id:a.id,title:title.value.trim(),date:date.value,kind:kind.value,route:route.value.trim()})}),btn(p,t('Abbrechen','Cancel'),()=>form.remove()));row.append(form)}))}body.append(row)}
  if(!activities.length)body.append(el(p,'small',t('Noch keine Aktivitäten geplant.','No activities planned yet.')));
  body.append(planToolbar(true));
 }
 draw();p.shadowRoot.append(el(p,'style',childRewardCSS+REWARD089_CSS));if(fromHome&&!state.data)queueMicrotask(()=>{if(box.isConnected&&box.open)send('family_plan_read')});
}

function childWalletPanel(p,t,container,target=null){
 const admin=target!==null,account=p.hass?.user?.id,scope=p.platformClient.requestScope(),rec=record(p);
 if(!account)return;
 const key=admin?'admin:'+target:'child:'+p.data.access.person_id,adminContext=p.accessAdmin;
 rec.walletViews??=new Map();let state=rec.walletViews.get(key);
 if(!state||state.scope!==scope||state.context!==adminContext){state={scope,context:adminContext,open:false,data:null,busy:false};rec.walletViews.set(key,state)}
 const box=el(p,'details');box.className='child-reward-panel child-wallet-panel';box.open=state.open;
 const body=el(p,'div');body.className='child-reward-body';box.append(el(p,'summary',admin?t('Taschengeld & Wünsche verwalten','Manage Pocket Money & Wishes'):t('Mein Taschengeld & Wünsche','My Pocket Money & Wishes')),body);container.append(box);
 box.addEventListener('toggle',()=>{if(box.isConnected)state.open=box.open});
 const valid=()=>p.isConnected&&p.hass?.user?.id===account&&p.platformClient.requestScope()===scope&&!p.accessGate&&!p.accessPersonal&&!p.activeDialog&&rec.walletViews?.get(key)===state&&(admin?p.accessAdmin===adminContext&&p.hass.user.is_admin&&p.data?.settings_unlocked&&p.accessAdmin?.profiles.some(x=>x.id===target&&x.role==='child'&&x.child_wallet===true&&x.child_dashboard!=='classic'):!p.accessAdmin&&!!childDashboardSummary(p.data)&&p.data.access.child_wallet===true&&key==='child:'+p.data.access.person_id);
 const money=cents=>formatMoney(cents/100,t('de-DE','en-GB'));
 const read=admin?'wallet_admin_read':'wallet_read';
 async function send(action,fields={}){
  if(!box.isConnected||!valid()||state.busy)return;state.busy=true;for(const b of body.querySelectorAll('button'))b.disabled=true;
  try{const response=await p.request('reward',{action,...fields,...(admin?{user_id:target,token:p.token}:{}),...(state.data?{revision:state.data.revision}:{})});if(!valid())return;state.data=response;state.open=true;if(box.isConnected)draw();else p.render()}
  catch(e){if(valid()){state.data=null;if(box.isConnected){body.replaceChildren(el(p,'p',t('Nicht verfügbar oder geändert. Bitte neu laden.','Unavailable or changed. Please reload.')),btn(p,t('Neu laden','Reload'),()=>send(read)))}}}
  finally{state.busy=false}
 }
 function field(label,type='text',value=''){const wrap=el(p,'label',label),input=el(p,'input');input.type=type;input.value=value;input.maxLength=120;wrap.append(input);return [wrap,input]}
 function confirm(row,label,fn){row.querySelector('.child-reward-confirm')?.remove();const prompt=el(p,'div');prompt.className='child-reward-confirm';prompt.append(el(p,'p',label),btn(p,t('Bestätigen','Confirm'),fn),btn(p,t('Abbrechen','Cancel'),()=>prompt.remove()));row.append(prompt)}
 function draw(){
  body.replaceChildren();const d=state.data;
  if(!d){body.append(btn(p,t('Taschengeld laden','Load Pocket Money'),()=>send(read)));return}
  body.append(el(p,'strong',money(d.balance_cents)),el(p,'small',''),btn(p,t('Aktualisieren','Refresh'),()=>send(read)));
  if(d.schedule.cents)body.append(el(p,'p',money(d.schedule.cents)+' · '+(d.schedule.period==='weekly'?t('wöchentlich','weekly'):t('monatlich','monthly'))+' · '+(d.due?t('Aktueller Zeitraum noch offen','Current period not recorded'):t('Aktueller Zeitraum erfasst','Current period recorded'))));
  if(admin){
   const fields=el(p,'div');fields.className='child-reward-fields';
   const [label,amount]=field(priced(t('Regelmäßiges Taschengeld (€)','Regular allowance (€)')),'text',String(d.schedule.cents/100));amount.inputMode='decimal';
   const period=el(p,'select');period.setAttribute('aria-label',t('Intervall','Interval'));for(const [v,n] of [['weekly',t('Wöchentlich','Weekly')],['monthly',t('Monatlich','Monthly')]]){const o=el(p,'option',n);o.value=v;period.append(o)}period.value=d.schedule.period;
   fields.append(label,period,btn(p,t('Regel speichern (0 = aus)','Save Schedule (0 = Off)'),()=>{const cents=walletCents(amount.value);if(cents!==null)send('wallet_admin_schedule',{cents,period:period.value})}));
   if(d.due)fields.append(btn(p,t('Aktuelles Taschengeld verbuchen','Record Current Allowance'),()=>confirm(fields,t('Erhaltenes Taschengeld erfassen: ','Record allowance received: ')+money(d.schedule.cents),()=>send('wallet_admin_period',{period_key:d.period_key,confirmation:'RECORD_MONEY'}))));
   const [ml,m]=field(priced(t('Betrag (€)','Amount (€)')));m.inputMode='decimal';const [nl,n]=field(t('Bezeichnung','Description'));
   const recordAmount=action=>{const cents=walletCents(m.value),label=n.value.trim();if(cents>0&&label)confirm(fields,(action==='wallet_admin_credit'?t('Erhalten: ','Received: '):t('Ausgegeben: ','Spent: '))+money(cents),()=>send(action,{cents,label,confirmation:'RECORD_MONEY'}))};
   fields.append(ml,nl,btn(p,t('Gutschrift erfassen','Record Credit'),()=>recordAmount('wallet_admin_credit')),btn(p,t('Ausgabe erfassen','Record Expense'),()=>recordAmount('wallet_admin_debit')));body.append(fields);
  }
  body.append(el(p,'h3',t('Wünsche & Sparziele','Wishes & Savings Goals')),el(p,'small',''));
  const form=el(p,'div');form.className='child-reward-fields';const [tl,title]=field(t('Mein Wunsch','Wish')), [gl,goal]=field(priced(t('Sparziel (€)','Savings target (€)')));goal.inputMode='decimal';
  form.append(tl,gl,btn(p,t('Wunsch hinzufügen','Add Wish'),()=>{const cents=walletCents(goal.value);if(cents>0&&title.value.trim())send(admin?'wallet_admin_wish_add':'wallet_wish_add',{title:title.value.trim(),cents})}));body.append(form);
  for(const wish of d.wishes){const row=el(p,'div');row.className='child-reward-row';row.append(el(p,'strong',wish.title),el(p,'small',money(wish.target_cents)+' · '+(wish.status==='done'?t('Erfüllt','Fulfilled'):money(Math.max(0,wish.target_cents-d.balance_cents))+' '+t('fehlen','remaining'))));const bar=el(p,'progress');bar.max=wish.target_cents;bar.value=Math.min(wish.target_cents,d.balance_cents);bar.setAttribute('aria-label',wish.title);if(admin)row.append(bar);else row.append(savingsJar(p,t,Math.min(wish.target_cents,d.balance_cents),wish.target_cents,wish.status==='done',wish.title));
   if(admin)row.append(btn(p,wish.status==='done'?t('Wieder öffnen','Reopen'):t('Erfüllt markieren','Mark Fulfilled'),()=>send(wish.status==='done'?'wallet_admin_wish_reopen':'wallet_admin_wish_done',{id:wish.id})));
   if(admin||wish.status==='open')row.append(btn(p,t('Entfernen','Remove'),()=>confirm(row,t('Wunsch entfernen?','Remove wish?'),()=>send(admin?'wallet_admin_wish_remove':'wallet_wish_remove',{id:wish.id}))));body.append(row)}
  body.append(el(p,'h3',t('Verlauf','History')));
  for(const entry of d.entries){const row=el(p,'div');row.className='child-reward-row';row.append(el(p,'strong',entry.kind==='allowance'?t('Taschengeld','Allowance'):entry.label),el(p,'small',entry.date+' · '+(entry.cents>0?'+':'')+money(entry.cents)));body.append(row)}
  if(d.entry_count>50)body.append(el(p,'small',t('Letzte 50 Buchungen angezeigt.','Last 50 records shown.')));
 }
 draw();p.shadowRoot.append(el(p,'style',childRewardCSS+REWARD089_CSS));
}

function childRewardPanel(p,t,container,target=null){
 const admin=target!==null,adult=admin&&['legacy','member'].includes(p.accessAdmin?.profiles.find(x=>x.id===target)?.role),scope=p.platformClient.requestScope(),account=p.hass?.user?.id;
 if(!account)return;
 const box=el(p,'details');box.className='child-reward-panel';
 const summary=el(p,'summary',admin?adult?t('Gemeinsame Belohnungen verwalten','Manage Agreed Rewards'):t('Kinder-Belohnungswelt verwalten','Manage Child Reward World'):t('Meine Belohnungen','My Rewards'));
 const body=el(p,'div');body.className='child-reward-body';box.append(summary,body);container.append(box);
 const rec=record(p),key=admin?'admin:'+target:'child:'+p.data.access.person_id+':'+p.data.access.child_dashboard;
 if(admin&&rec.childRewardAdmin!==p.accessAdmin){rec.childRewardAdmin=p.accessAdmin;rec.childRewardViews=new Map()}
 rec.childRewardViews??=new Map();
 let state=rec.childRewardViews.get(key);
 if(!state||state.scope!==scope){state={scope,open:false,data:null,busy:false};rec.childRewardViews.set(key,state)}
 box.open=state.open;box.addEventListener('toggle',()=>{if(box.isConnected)state.open=box.open});
 let data=state.data;
 if(data&&p.data.revision>data.revision){data=null;state.data=null}
 const sameScope=()=>rec.childRewardViews?.get(key)===state&&p.isConnected&&p.hass?.user?.id===account&&p.platformClient.requestScope()===scope&&!p.accessGate&&!p.accessPersonal&&!p.activeDialog&&(admin?!!p.accessAdmin&&p.hass.user.is_admin&&p.data?.settings_unlocked&&p.accessAdmin.profiles.some(x=>x.id===target&&(adult?['legacy','member'].includes(x.role):x.role==='child'&&['adventure','explorer','teen'].includes(x.child_dashboard))):!!childDashboardSummary(p.data)&&p.data.preferences?.child_rewards_enabled===true&&!p.accessAdmin&&key==='child:'+p.data.access.person_id+':'+p.data.access.child_dashboard);
 const valid=()=>box.isConnected&&sameScope();
 const trStatus=x=>({pending:t('Wartet auf Freigabe','Awaiting approval'),approved:t('Freigegeben','Approved'),rejected:t('Nicht freigegeben','Not approved'),cancelled:t('Zurückgezogen','Withdrawn')})[x]||'';
 async function send(action,fields={}){
  if(!valid()||state.busy)return;state.busy=true;for(const b of body.querySelectorAll('button'))b.disabled=true;
  try{const response=await p.request('reward',{action:adult?action.replace('child_','adult_'):action,...fields,...(admin?{user_id:target,token:p.token}:{}),...(data?{revision:data.revision}:{})});if(!sameScope())return;state.data=response;data=response;if(valid())draw();else{state.open=true;p.render()}}
  catch(e){if(sameScope()){state.data=null;data=null}if(valid()){body.replaceChildren(el(p,'p',t('Belohnungen sind nicht verfügbar oder wurden geändert. Bitte neu laden.','Rewards unavailable or changed. Please reload.')),btn(p,t('Neu laden','Reload'),()=>send(admin?'child_admin_read':'child_read')))}}
  finally{state.busy=false}
 }
 function terms(row={}){
  const box=el(p,'div');box.className='child-reward-fields';
  const select=el(p,'select');
  const label=el(p,'label',t('Art','Type'));label.append(select);box.append(label);
  for(const [key,name] of [['personal',t('Persönlich','Personal')],['family',t('Familie','Family')],['activity',t('Gemeinsame Aktivität','Shared activity')],['profile',t('Profil','Profile')],['avatar',t('Avatar','Avatar')],['custom',t('Eigene Idee','Custom')]]){
   const o=el(p,'option',name);o.value=key;select.append(o);
  }
  select.value=row.kind||'personal';
  const cosmetic=el(p,'select'),cosmeticLabel=el(p,'label',t('Kosmetisches Element (optional)','Cosmetic item (optional)'));
  for(const [id,title] of [['',t('Keines','None')],['icon:house',t('Haus','House')],['icon:leaf',t('Blatt','Leaf')],['icon:mountain',t('Berg','Mountain')],['icon:star',t('Stern','Star')],['icon:crown',t('Krone','Crown')],['icon:compass',t('Kompass','Compass')],['frame:aurora',t('Polarlicht','Aurora')]]){
   const o=el(p,'option',title);o.value=id;cosmetic.append(o);
  }
  cosmetic.value=row.cosmetic||'';cosmeticLabel.append(cosmetic);box.append(cosmeticLabel);
  const dates={};
  for(const [key,name] of [['valid_from',t('Verfügbar ab','Available from')],['valid_until',t('Verfügbar bis','Available until')]]){
   const l=el(p,'label',name),input=el(p,'input');input.type='date';input.value=row[key]||'';dates[key]=input;l.append(input);box.append(l);
  }
  const check=el(p,'input');check.type='checkbox';check.checked=row.approval_required!==false;
  if(adult){const l=el(p,'label',t('Freigabe erforderlich','Approval required'));l.className='checkline';l.prepend(check);box.append(l)}
  const device=rewardDeviceFields(p,t,row.device,data?.networks);box.append(device.box);
  return {box,valid:device.valid,values:()=>({device:device.value(),...device.network(),kind:select.value,cosmetic:cosmetic.value,valid_from:dates.valid_from.value,valid_until:dates.valid_until.value,...(adult?{approval_required:check.checked}:{})})};
 }
 function draw(){
  body.replaceChildren();if(!data)return;
  if(!adult)body.append(el(p,'strong',String(data.available)+' '+t('Belohnungspunkte verfügbar','reward points available')));
  body.append(btn(p,t('Aktualisieren','Refresh'),()=>send(admin?'child_admin_read':'child_read')));
  const running=rewardSessions(p,t,data.sessions,admin?id=>send('child_admin_stop',{id}):null);if(running)body.append(running);
  if(admin){
   const fields=el(p,'div');fields.className='child-reward-fields';
   const title=el(p,'input');title.maxLength=120;title.placeholder=t('Belohnung','Reward');title.setAttribute('aria-label',title.placeholder);
   const cost=el(p,'input');cost.type='number';cost.min='1';cost.max='100000';cost.step='1';cost.value='50';cost.setAttribute('aria-label',t('Punkte','Points'));
   const example=el(p,'select');example.setAttribute('aria-label',t('Belohnungsidee','Reward idea'));const empty=el(p,'option',t('Vorlage auswählen (optional)','Choose a template (optional)'));empty.value='';example.append(empty);
   const mode=p.accessAdmin.profiles.find(x=>x.id===target)?.child_dashboard;
   const examples=FAMILY_REWARD_EXAMPLES.filter(x=>x[0]===mode||x[0]==='family');
   for(const [i,x] of examples.entries()){const o=el(p,'option',t(x[1],x[2])+' · '+x[3]);o.value=String(i);example.append(o)}
   example.addEventListener('change',()=>{if(!valid()||example.value===''||title.value.trim())return;const x=examples[Number(example.value)];if(x){title.value=t(x[1],x[2]);cost.value=String(x[3])}});
   const conditions=terms();const audience=el(p,'details');audience.append(el(p,'summary',t('Weitere Personen aus dem Haushalt auswählen','Choose Additional Household Members')));
   const choices=[];for(const recipient of p.accessAdmin.profiles.filter(x=>x.id!==target&&(['legacy','member'].includes(x.role)||x.role==='child'&&['adventure','explorer','teen'].includes(x.child_dashboard)))){const label=el(p,'label',recipient.display_name||recipient.name||t('Person','Member')),check=el(p,'input');check.type='checkbox';check.value=recipient.id;label.className='checkline';label.prepend(check);audience.append(label);choices.push(check)}
   if(choices.length)audience.append(el(p,'small',t('Jede ausgewählte Person erhält dasselbe Angebot und nutzt ihr eigenes Guthaben. Kinder brauchen immer eine Freigabe.','Each selected member receives the same offer and uses their own balance. Children always require approval.')));
   fields.append(example,title,cost,conditions.box,...(choices.length?[audience]:[]),btn(p,t('Belohnung hinzufügen','Add Reward'),()=>{const n=Number(cost.value),selected=choices.filter(x=>x.checked).map(x=>x.value);if(title.value.trim()&&conditions.valid()&&Number.isInteger(n)&&n>=1&&n<=100000)send(selected.length?'catalog_group_add':'child_admin_add',{title:title.value.trim(),cost:n,...conditions.values(),...(selected.length?{target_ids:[target,...selected]}:{})})}));body.append(fields);
  }
  for(const reward of data.rewards||[]){
   const row=el(p,'div');row.className='child-reward-row';row.append(el(p,'strong',reward.title),el(p,'small',reward.cost+' '+t('Punkte','points')+(reward.device_minutes?' · '+t('Gerät','Device')+' '+reward.device_minutes+' '+t('Min.','min'):'')+(reward.catalog_group?' · '+t('Gemeinsames Angebot','Shared offer'):'')+(reward.unavailable?' · '+t('Derzeit nicht verfügbar','Currently unavailable'):'')+(adult&&reward.approval_required?' · '+t('Freigabe erforderlich','Approval required'):'')));
   if(!admin){const pending=(data.requests||[]).some(x=>x.reward_id===reward.id&&x.status==='pending'),request=btn(p,pending?t('Angefragt','Requested'):t('Anfragen','Request'),()=>send('child_request',{id:reward.id}));request.disabled=pending||data.available<reward.cost;row.append(request)}
   else{
    const openEditor=()=>{if(!valid()||state.busy)return;row.querySelector('.child-reward-confirm')?.remove();const edit=el(p,'div');edit.className='child-reward-confirm';const title=el(p,'input');title.value=reward.title;title.maxLength=120;title.setAttribute('aria-label',t('Belohnung','Reward'));const cost=el(p,'input');cost.type='number';cost.min='1';cost.max='100000';cost.step='1';cost.value=String(reward.cost);cost.setAttribute('aria-label',t('Punkte','Points'));const conditions=terms(reward);edit.append(title,cost,conditions.box,btn(p,t('Speichern','Save'),()=>{const n=Number(cost.value);if(title.value.trim()&&conditions.valid()&&Number.isInteger(n)&&n>=1&&n<=100000)send('child_admin_edit',{id:reward.id,title:title.value.trim(),cost:n,...conditions.values()})}),btn(p,t('Abbrechen','Cancel'),()=>edit.remove()));row.append(edit)};
    const openDelete=()=>{if(!valid()||state.busy)return;row.querySelector('.child-reward-confirm')?.remove();const confirm=el(p,'div');confirm.className='child-reward-confirm';confirm.append(el(p,'p',t('Belohnung löschen? Offene Anfragen müssen separat abgelehnt werden.','Delete reward? Pending requests must be rejected separately.')),btn(p,t('Löschen bestätigen','Confirm Deletion'),()=>send('child_admin_delete',{id:reward.id,confirmation:'DELETE_REWARD'})),btn(p,t('Abbrechen','Cancel'),()=>confirm.remove()));row.append(confirm)};
    row.append(btn(p,t('Bearbeiten','Edit'),openEditor),btn(p,t('Archivieren','Archive'),()=>send('child_admin_archive',{id:reward.id})));if(!adult)row.append(btn(p,t('Löschen','Delete'),openDelete));
   }body.append(row);
  }
  if(!data.rewards?.length)body.append(el(p,'p',t('Noch keine Belohnungen eingerichtet.','No rewards set up yet.')));
  if(admin){
   const corrections=el(p,'details');corrections.append(el(p,'summary',t('Punkte korrigieren','Adjust Points')));
   const fields=el(p,'div');fields.className='child-reward-fields';
   const amountLabel=el(p,'label',t('Änderung in Punkten','Point adjustment')),amount=el(p,'input');amount.type='number';amount.min='-100000';amount.max='100000';amount.step='1';amount.required=true;amountLabel.append(amount);
   const reasonLabel=el(p,'label',t('Grund','Reason')),reason=el(p,'input');reason.required=true;reason.maxLength=120;reasonLabel.append(reason);
   const review=btn(p,t('Korrektur prüfen','Review Adjustment'),()=>{
    if(!valid()||!amount.reportValidity()||!reason.reportValidity()||!amount.valueAsNumber||!reason.value.trim())return;
    fields.querySelector('.child-reward-confirm')?.remove();
    const dialog=el(p,'div');dialog.className='child-reward-confirm';
    const value=amount.valueAsNumber,why=reason.value.trim();
    dialog.append(el(p,'p',t('Guthaben ändern: ','Change balance: ')+value+' · '+why),
     btn(p,t('Bestätigen','Confirm'),()=>send('child_admin_adjust',{amount:value,reason:why,confirmation:'ADJUST_POINTS'})),btn(p,t('Abbrechen','Cancel'),()=>dialog.remove()));
    fields.append(dialog);
   });fields.append(amountLabel,reasonLabel,review);corrections.append(fields);body.append(corrections);
  }
  if(admin&&data.archived?.length){const archived=el(p,'details');archived.append(el(p,'summary',t('Archiv','Archive')));for(const reward of data.archived){const row=el(p,'div');row.className='child-reward-row';row.append(el(p,'strong',reward.title),btn(p,t('Wiederherstellen','Restore'),()=>send('child_admin_restore',{id:reward.id})));archived.append(row)}body.append(archived)}
  body.append(el(p,'h3',t('Anfragen','Requests')));
  for(const request of [...(data.requests||[])].sort((a,b)=>Number(b.status==='pending')-Number(a.status==='pending')).slice(0,30)){
   const row=el(p,'div');row.className='child-reward-row';row.append(el(p,'strong',request.title),el(p,'small',request.cost+' '+t('Punkte','points')+' · '+trStatus(request.status)));
   if(request.status==='pending'){
    if(admin){const approve=btn(p,t('Freigeben','Approve'),()=>{if(!valid())return;row.querySelector('.child-reward-confirm')?.remove();const confirm=el(p,'div');confirm.className='child-reward-confirm';confirm.append(el(p,'p',t('Diese Belohnung freigeben und ','Approve this reward and deduct ')+request.cost+' '+t('Punkte abziehen?','points?')),btn(p,t('Bestätigen','Confirm'),()=>send('child_admin_approve',{id:request.id,confirmation:'APPROVE_CHILD_REWARD'})),btn(p,t('Abbrechen','Cancel'),()=>confirm.remove()));row.append(confirm)});approve.disabled=adult?!request.can_approve:data.available<request.cost;row.append(approve,btn(p,t('Ablehnen','Reject'),()=>send('child_admin_reject',{id:request.id})))}
    else row.append(btn(p,t('Zurückziehen','Withdraw'),()=>send('child_cancel',{id:request.id})));
   }body.append(row)
  }
 }
 if(data)draw();else body.append(btn(p,t('Belohnungen laden','Load Rewards'),()=>send(admin?'child_admin_read':'child_read')));
 p.shadowRoot.append(el(p,'style',childRewardCSS+REWARD089_CSS));
}
function childRewardAdminUI(p,t){
 if(!p.accessAdmin||!p.hass?.user?.is_admin||!p.data?.settings_unlocked||p.accessGate||p.accessPersonal||!p.data.preferences?.rewards_enabled||!p.data.preferences?.challenges_enabled)return;
 for(const profile of p.accessAdmin.profiles||[]){
  if(!['legacy','member'].includes(profile.role)&&(profile.role!=='child'||!['adventure','explorer','teen'].includes(profile.child_dashboard)))continue;
  const section=[...p.shadowRoot.querySelectorAll('[data-access-user]')].find(x=>x.dataset.accessUser===profile.id);if(section)childRewardPanel(p,t,section,profile.id);
 }
}
const childRewardCSS=String.raw`
.child-reward-panel{display:block;min-width:0;background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:12px;margin-block:8px;overflow-wrap:anywhere}
.child-reward-panel summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:650}
.child-reward-body,.child-reward-fields,.child-reward-confirm{display:grid;gap:8px;min-width:0}
.child-reward-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-top:1px solid var(--line);padding-block:10px}
.child-reward-row strong,.child-reward-row small{flex:1 1 100%;min-width:0}
.child-reward-panel button{min-height:44px;white-space:normal;overflow-wrap:anywhere}
.child-reward-fields input,.child-reward-fields select,.child-reward-confirm input{min-width:0;max-width:100%}
 .child-reward-confirm{flex:1 1 100%}
.shared-family-plan{border-radius:16px;padding:12px;margin-block:12px}
.shared-family-plan>.child-reward-body{gap:16px}
.family-plan-toolbar{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px;min-width:0}
.family-plan-toolbar button{width:auto;min-height:44px;flex:0 1 auto}
.family-plan-toolbar button[data-family-plan-close]{border-color:var(--control);font-weight:600}
.family-plan-add{border:1px solid var(--line);border-radius:8px;padding:0 12px;margin-block:8px}
.family-plan-add>summary{min-height:44px;font-weight:500;gap:8px}
.family-plan-add[open]{padding-bottom:12px}
.shared-family-plan .family-life-section{margin:0;box-shadow:none;padding:12px}
.shared-family-plan .child-reward-fields{grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));align-items:end;gap:12px}
.savings-jar{display:flex;align-items:center;gap:10px;color:var(--kid-ink,var(--ink))}.savings-jar strong{font-size:20px}`;

const childDashboardCSS=String.raw`
.child-dashboard{max-width:1080px!important;margin-inline:auto;display:grid;gap:14px;padding:clamp(12px,3vw,28px)!important;box-sizing:border-box}
.child-dashboard [hidden]{display:none!important}
.child-dashboard .child-hero{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:20px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:24px;padding:clamp(16px,3vw,28px)}
.child-dashboard .child-greeting{display:flex;align-items:center;gap:14px;min-width:0}
.child-dashboard .child-greeting>div{min-width:0;overflow-wrap:anywhere}
.child-dashboard .child-greeting h2{font-size:clamp(22px,3.8vw,32px);line-height:1.15;margin:0 0 6px}
.child-dashboard .child-greeting p{margin:0;font-size:15px;line-height:1.5}
.child-dashboard .child-hero-art{display:grid;place-items:center;flex:none;font-size:42px;width:78px;height:78px;border-radius:22px;background:var(--soft)}
.child-dashboard .child-progress,.child-dashboard .child-week-card{display:grid;gap:8px;min-width:0}
.child-dashboard .child-progress strong,.child-dashboard .child-week-card>strong{font-size:30px;font-weight:750;color:var(--accent);line-height:1}
.child-dashboard progress{width:100%;height:13px;accent-color:var(--accent);border-radius:999px}
.child-dashboard .child-star-trail{display:flex;flex-wrap:wrap;gap:4px;color:var(--accent);font-size:24px;line-height:1.2}
.child-dashboard .access-wall-grid{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:12px}
.child-dashboard .child-tasks{display:grid;gap:12px;min-width:0}
.child-dashboard .child-task-card{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px;padding:14px;border:1px solid var(--line);border-radius:18px;background:var(--surface);min-width:0}
.child-dashboard .child-task-card>span:not(.child-task-icon){font-size:18px;font-weight:650;overflow-wrap:anywhere;min-width:0}
.child-dashboard .child-task-icon{display:grid;place-items:center;width:48px;height:48px;border-radius:16px;background:var(--soft);font-size:26px}
.child-dashboard[data-child-dashboard="adventure"] .child-task-card,.child-dashboard[data-child-dashboard="explorer"] .child-task-card{grid-template-columns:auto minmax(0,1fr) auto}
.child-dashboard .child-task-card[data-completed="true"]{border-color:var(--accent);background:var(--soft)}
.child-dashboard .child-task-card>button{min-height:44px;white-space:normal;overflow-wrap:anywhere}
.child-dashboard[data-child-dashboard="adventure"] .child-task-card>button,.child-dashboard[data-child-dashboard="adventure"] .access-routine-step button{min-height:54px;font-size:16px;border-radius:16px}
.child-dashboard .access-routine-step{grid-column:1/-1;min-width:0;border-radius:16px;padding:12px;background:var(--soft);overflow-wrap:anywhere}
.child-dashboard .child-shopping{padding:10px 16px;border:1px solid var(--line);border-radius:18px;background:var(--surface);min-width:0}
.child-dashboard .child-shopping summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:650;overflow-wrap:anywhere}
.child-dashboard .child-shopping .access-actions{display:flex;flex-wrap:wrap;gap:8px}
.child-dashboard .child-shopping input{min-width:0;max-width:100%}
.child-dashboard[data-child-dashboard="teen"] .child-hero{border-radius:16px}
@media(max-width:600px){
 .child-dashboard .child-hero{grid-template-columns:1fr;gap:16px}
 .child-dashboard .child-hero-art{width:58px;height:58px;font-size:32px}
 .child-dashboard[data-child-dashboard="adventure"] .child-task-card,.child-dashboard[data-child-dashboard="explorer"] .child-task-card{grid-template-columns:auto minmax(0,1fr)}
 .child-dashboard .child-task-card>button,.child-dashboard .child-task-card>small{grid-column:1/-1}
 .child-dashboard .head{flex-wrap:wrap}
}
`;

// Editable examples for the existing personal virtual-points shop. No new reward writes.
const FAMILY_REWARD_EXAMPLES=Object.freeze([
 ['adventure','Vorlesegeschichte aussuchen','Choose a bedtime story',20],
 ['adventure','Gemeinsam ein Spiel spielen','Play a game together',30],
 ['adventure','Picknick im Wohnzimmer','Living room picnic',40],
 ['adventure','Ausflug zum Spielplatz auswählen','Choose a playground outing',50],
 ['explorer','Familienfilm aussuchen','Choose the family film',40],
 ['explorer','Gemeinsam Pizza backen','Bake pizza together',50],
 ['explorer','Brettspielabend bestimmen','Choose a board game night',40],
 ['explorer','Kreativprojekt aussuchen','Choose a creative project',60],
 ['explorer','Fahrradtour planen','Plan a bike ride',70],
 ['teen','Gemeinsames Lieblingsessen planen','Plan a favourite meal together',50],
 ['teen','Musik für den Familienabend auswählen','Choose music for family night',30],
 ['teen','Gemeinsamen Ausflug aussuchen','Choose a shared outing',80],
 ['teen','Kreativ- oder Hobbyzeit vereinbaren','Arrange hobby or creative time',50],
 ['family','Gemeinsamer Spieleabend','Family game night',40],
 ['family','Familienfrühstück gestalten','Plan a family breakfast',50],
 ['family','Gemeinsamer Spaziergang','Walk together',30],
 ['family','Wunschrezept kochen','Cook a requested recipe',50],
 ['family','Familienausflug planen','Plan a family outing',100],
 ['adult','Kaffee in Ruhe','A quiet coffee',25],
 ['adult','Zeit für ein Hobby','Time for a hobby',60],
 ['adult','Lieblingsfilm auswählen','Choose a favourite film',50],
 ['adult','Freier Nachmittag nach Absprache','Afternoon off by agreement',100]
]);
function familyRewardExamples(p,t,main){
 const d=p.rewardDraft;if(p.tab!=='rewards'||!d||d.id||p.busy||!p.data.self_person||!p.rewardEnabled?.())return;
 const title=main.querySelector('[data-reward-field="title"]'),cost=main.querySelector('[data-reward-field="cost"]');if(!title||!cost)return;
 const box=el(p,'details');box.className='reward-examples-picker';box.append(el(p,'summary',t('Belohnungsideen auswählen','Choose Reward Ideas')),el(p,'small',''));
 const label=el(p,'label',t('Zielgruppe','Age group')),select=el(p,'select');
 const names={adventure:t('Kleine Kinder','Younger children'),explorer:t('Schulkinder','School children'),teen:t('Teens','Teens'),family:t('Familie','Family'),adult:t('Erwachsene','Adults')};
 for(const [key,name] of Object.entries(names)){const o=el(p,'option',name);o.value=key;select.append(o)}select.value='family';label.append(select);box.append(label);
 const choices=el(p,'div');choices.className='reward-example-options';box.append(choices);
 const update=()=>{choices.replaceChildren();for(const [group,de,en,points] of FAMILY_REWARD_EXAMPLES.filter(x=>x[0]===select.value)){
  const name=t(de,en),button=btn(p,name+' · '+points+' '+t('Punkte','points'),()=>{if(!permitted(p)||p.tab!=='rewards'||p.rewardDraft!==d||p.busy||p.activeDialog||!title.isConnected)return;if(title.value.trim()&&title.value!==name)return;title.value=name;cost.value=String(points);for(const field of [title,cost])field.dispatchEvent(new Event('input',{bubbles:true,composed:true}));box.open=false;title.focus()});button.disabled=!!title.value.trim()&&title.value!==name;choices.append(button)
 }};select.addEventListener('change',update);title.addEventListener('input',update);update();title.closest('.fields')?.before(box);
}

export function mealPreviewIds(rows){return [...new Set((rows||[]).filter(x=>x.recipe_available&&typeof x.recipe_id==='string'&&x.recipe_id).map(x=>x.recipe_id))].slice(0,16)}
export function ingredientSummary(report){if(!report||!['missing','manual','matched'].every(k=>Number.isInteger(report[k])&&report[k]>=0))return null;return {missing:report.missing,manual:report.manual,matched:report.matched}}
function mealPicture(p){const box=el(p,'div');box.className='today-meal-picture';box.setAttribute('aria-hidden','true');box.append(el(p,'span','🍽'));return box}
function showMealPicture(p,box,image){const url=p.recipeImage(image);if(!/^data:image\/(jpeg|png);base64,/.test(url))return;const img=el(p,'img');img.alt='';img.decoding='async';img.addEventListener('load',()=>{if(box.isConnected)box.replaceChildren(img)},{once:true});img.src=url}
function previewMeals(p,rows,tab,apply){
 const ids=mealPreviewIds(rows);if(!ids.length||!permitted(p))return;
 const rec=record(p),revision=p.data.revision,epoch=p.accessEpoch,user=p.hass.user.id,key=JSON.stringify([revision,ids]);
 const valid=()=>permitted(p)&&p.tab===tab&&p.accessEpoch===epoch&&p.hass.user.id===user&&p.data.revision===revision&&p.data.preferences?.recipes_enabled!==false;
 if(rec.mealPreviews?.key===key&&Date.now()-rec.mealPreviews.at<120000){queueMicrotask(()=>{if(valid())apply(rec.mealPreviews.items)});return}
 coalescedRead(p,JSON.stringify(['meal-previews',user,epoch,key]),()=>p.request('recipe_read',{action:'meal_cards',ids})).then(result=>{
  if(!valid()||!Array.isArray(result?.items))return;
  const items=new Map(result.items.filter(x=>ids.includes(x.id)).map(x=>[x.id,x]));rec.mealPreviews={key,at:Date.now(),items};apply(items)
 }).catch(()=>{});
}
// Read-only external meal calendar (e.g. Mela) for Today. Mirrors the meal plan view so both show the same dishes (#142).
function externalTodayMeals(p,data){
 const entity=data.meal_calendar,none={ready:true,items:[]};
 if(!entity||p.demoActive||data.preferences?.meals_enabled===false||!p.hass?.states?.[entity]||typeof p.request!=='function')return none;
 const r=record(p),key=JSON.stringify([entity,data.today,data.week,Math.floor(Date.now()/600000)]);
 const base=JSON.stringify([entity,data.today]),previous=r.externalMeals?.base===base?r.externalMeals:null;
 if(r.externalMeals?.key===key)return r.externalMeals;
 if(r.externalMealsPending===key)return previous||{ready:false,items:[]};
 r.externalMealsPending=key;const epoch=p.accessEpoch,user=p.hass.user?.id,tab=p.tab;
 coalescedRead(p,JSON.stringify(['today-external-meals',user,epoch,key]),()=>p.request('calendar_read',{calendars:[entity],week:data.week}))
  .then(response=>(Array.isArray(response?.events)?response.events:[]).filter(e=>e?.calendar===entity).map(e=>({title:String(e.summary||'').trim().slice(0,160),date:p.mealDate?.(e.start)||String(e.start||'').slice(0,10)})).filter(e=>e.title&&e.date===data.today).slice(0,5),()=>[])
  .then(items=>{if(record(p)!==r||r.externalMealsPending!==key)return;r.externalMealsPending='';r.externalMeals={key,base,ready:true,items};if(p.tab===tab&&permitted(p)&&p.data?.today===data.today&&!p.activeDialog&&!p.hasActiveEditor?.())p.render()});
 return previous||{ready:false,items:[]};
}
// Person filter and start area, saved per HA account through the existing dashboard layout endpoint.
function homeLayoutFields(p,t){
 const layout={...(p.dashboardLayout||p.dashboardDefault?.()||{order:[],visible:[],person:'',start:'dashboard'})},more=el(p,'div');more.className='today-card-more';
 const save=async changes=>{if(p.busy||p.demoActive)return;p.busy=true;p.error='';try{p.dashboardLayout=await p.request('dashboard',{action:'save',layout:{...layout,...changes}});p.dashboardLoaded=true;p.notice=t('Startseite gespeichert.','Today saved.')}catch(e){p.error=e.message||String(e)}finally{p.busy=false;p.render()}};
 const field=(label,key,choices,value)=>{const l=el(p,'label'),sel=el(p,'select');l.className='today-layout-field';sel.dataset.homeLayout=key;sel.disabled=p.busy||p.demoActive;for(const [v,text] of choices){const o=el(p,'option',text);o.value=v;o.selected=v===value;sel.append(o)}sel.addEventListener('change',()=>save({[key]:sel.value}));l.append(el(p,'span',label),sel);return l};
 const people=(p.data?.people||[]).filter(x=>x&&x.id);
 more.append(field(t('Aufgaben anzeigen für','Show tasks for'),'person',[['',t('Alle Personen','Everyone')],...people.map(x=>[x.id,String(x.name||'')])],people.some(x=>x.id===layout.person)?layout.person:''),
  field(t('Beim Öffnen zeigen','Open on start'),'start',[['dashboard',t('Heute','Today')],['week',t('Kalender','Calendar')]],layout.start==='week'?'week':'dashboard'),
  el(p,'small',''));
 return more;
}
// 0.49: content before tools. Each page shows what the household needs to see first,
// setup and generators follow. DOM order changes only, so focus order matches the layout.
function contentFirst(p,t,main){
 const r=record(p),kids=sel=>main.querySelector(':scope>'+sel);
 if(p.tab==='dashboard'){
  const quick=main.querySelector('.today-primary>.experience-today-quick'),summary=main.querySelector('.experience-today-grid>.today-summary-column');if(quick&&summary)summary.append(quick);
  const hero=main.querySelector('.dashboard-hero>button[data-action="dashboard-edit"]'),cards=kids('details.today-card-settings');
  if(hero&&!cards)hero.hidden=true;
  if(hero&&cards&&!main.querySelector('.dashboard-editor')){
   hero.removeAttribute('data-action');hero.dataset.todayCustomize='true';hero.setAttribute('aria-controls','today-card-settings');cards.id='today-card-settings';
   hero.setAttribute('aria-expanded',String(cards.open));main.querySelector('.dashboard-hero').after(cards);
   cards.addEventListener('toggle',()=>{record(p).todayCardsOpen=cards.open;hero.setAttribute('aria-expanded',String(cards.open))});
   hero.addEventListener('click',()=>{cards.open=!cards.open;record(p).todayCardsOpen=cards.open;hero.setAttribute('aria-expanded',String(cards.open))});
   const options=cards.querySelector('.today-card-options');
   if(options&&!options.querySelector('.today-card-more'))options.append(homeLayoutFields(p,t));
  }
 }
 if(p.tab==='week'){
  const cal=kids('section.calendar'),grid=kids('.week-grid');
  if(cal&&grid){let anchor=cal;for(const n of [kids('section.info-panel'),kids('section.overdue'),grid,kids('[data-calendar-more]'),kids('.metrics')]){if(n){anchor.after(n);anchor=n}}}
  for(const d of grid?.querySelectorAll(':scope>.day-card')||[]){const content=[...d.children].filter(c=>!c.classList.contains('day-heading')&&!['P','SMALL','H2','H3'].includes(c.tagName));d.classList.toggle('day-card-empty',!content.length)}
  const manage=kids('section.native-calendar-overlay');if(manage)main.append(manage);
  const rooms=main.querySelector('.calendar-filters :is(select[data-r5-room-filter],select[data-room-filter]) option[value=""]');if(rooms)rooms.textContent=t('Räume','Rooms');
 }
 if(p.tab==='my-tasks'||p.tab==='week')longList(p,main);
 {const pages={shopping:['shopping'],dashboard:['shopping','tasks'],'my-tasks':['tasks'],week:['tasks'],catalog:['tasks']}[p.tab]||[],lost=pages.includes('tasks')&&!main.querySelector('.task-lost')?p.platformClient?.currentOutbox?.('tasks')?.rejected||[]:[];
 if(lost.length){const box=el(p,'section');box.className='task-lost';box.append(el(p,'strong',t('Nicht übernommen','Not applied')),el(p,'p',t('Jemand hat diese Aufgaben inzwischen geändert. Schau kurz nach, ob der Stand stimmt.','Somebody has changed these tasks in the meantime. Please check whether they are right.')));const list=el(p,'ul');for(const x of lost){const li=el(p,'li'),name=el(p,'span',x.label||'');name.dataset.noI18n='';li.append(name,p.ownerDocument.createTextNode(' · '),el(p,'span',x.payload.done?t('Erledigt','Done'):t('Wieder geöffnet','Reopened')));list.append(li)}const ok=el(p,'button',t('Verstanden','Got It'));ok.type='button';ok.dataset.outboxDismiss='tasks';box.append(list,ok);main.prepend(box)}
 if(p.tab==='dashboard'&&permitted(p)&&!main.querySelector('.task-swaps,.task-heavy')){const box=el(p,'div');box.innerHTML=swapMarkup(p,t,true)+heavyMarkup(p,t,true);main.prepend(...box.children)}
 const waiting=p.platformClient?.pendingLate?.()&&pages.reduce((n,kind)=>n+p.platformClient.pendingCount(kind),0)||0;if(waiting&&!main.querySelector('.offline-queue')){const note=el(p,'p',(p.platformClient.isOnline()?waiting+' '+(waiting===1?t('Änderung wird gespeichert','change is being saved'):t('Änderungen werden gespeichert','changes are being saved')):t('Offline gespeichert, wird gesendet, sobald die Verbindung zurück ist','Saved offline, sent once the connection is back')+': '+waiting)+(waiting>=50?' · '+t('Platz für weitere:','Room for more:')+' '+Math.max(0,100-waiting):''));note.className='offline-queue';note.setAttribute('role','status');main.prepend(note)}}
 if(p.tab==='meals'){
  // One "Suggest week" card: own recipes always work offline; once AI is set up it opens with AI and one tap switches back.
  const sugg=kids('section.weekly-suggestions'),aiReady=p.data?.preferences?.ai_enabled===true;
  if(sugg){
   const mode=aiReady&&p.mealSuggestMode!=='local'?'ai':'local';main.dataset.mealSuggest=mode;
   const h=sugg.querySelector('.head h2');if(h)h.textContent=t('Woche vorschlagen','Suggest Week');
   for(const n of sugg.querySelectorAll(':scope>p,:scope>small'))if(!n.textContent.trim())n.remove();
   if(!sugg.querySelector('.meal-suggest-mode'))sugg.querySelector('.head')?.after(suggestModeSwitch(p,t,'local',aiReady));
  }
 }
 if(p.tab==='pantry'){
  const w=kids('.pantry-workspace');if(w&&!w.querySelector(':scope>.shopping-editor'))w.classList.add('is-list');
 }
}
function mealDashboard(p,t,grid,data,available,external=[]){
 const meals=el(p,'div');meals.className='experience-agenda experience-today-meals';
 const h=el(p,'div');h.className='head';h.append(el(p,'h3',t('Heute auf dem Speiseplan','On Today’s Menu')),btn(p,t('Essensplan','Meal Plan'),()=>go(p,'meals')));meals.append(h);
 const items=data.today_meals.items,canRecipe=available.has('recipes'),cards=[];
 for(const item of items.slice(0,4)){
  const row=el(p,'article');row.className='today-meal-card'+(items.length===1?' today-meal-featured':'');
  const picture=mealPicture(p),copy=el(p,'div');copy.className='today-meal-copy';copy.append(el(p,'small',p.mealSlots?.().find(x=>x[0]===item.slot)?.[1]||''),el(p,'strong',String(item.title||'')));
  const portions=item.servings?(p.portionLabel?.(item.servings)||String(item.servings))+' '+t('Portionen','servings'):'',diners=personStack(p,item.diners,t('Isst mit','Eating'));
  const meta=el(p,'small',portions);copy.append(meta);if(diners)copy.append(diners);row.append(picture,copy);meals.append(row);cards.push({item,row,picture,meta,portions});
  if(canRecipe&&item.recipe_available&&item.recipe_id){
   const actions=el(p,'div');actions.className='today-meal-actions';
   const open=async cook=>{if(!permitted(p)||p.tab!=='dashboard'||p.busy||p.activeDialog||p.hasActiveEditor?.()||!p.navigationGroups().flatMap(g=>g[3]).some(([key])=>key==='recipes'))return;
    const user=p.hass.user.id,epoch=p.accessEpoch;p.tab='recipes';await p.recipeOpen(item.recipe_id,item.servings,item.base_servings||0);
    if(cook&&permitted(p)&&p.accessEpoch===epoch&&p.hass.user.id===user&&p.tab==='recipes'&&!p.busy&&p.recipeCurrent()?.id===item.recipe_id&&p.recipeCookSteps().length)await p.recipeClick('recipe-cook-start',item.recipe_id)
   };
   actions.append(btn(p,t('Rezept ansehen','View Recipe'),()=>open(false)),btn(p,t('Kochen starten','Start Cooking'),()=>open(true)));copy.append(actions)
  }
 }
 for(const item of external.slice(0,Math.max(0,4-Math.min(items.length,4)))){
  const row=el(p,'article');row.className='today-meal-card today-meal-external'+(items.length+external.length===1?' today-meal-featured':'');
  const copy=el(p,'div');copy.className='today-meal-copy';copy.append(el(p,'small',t('Externer Kalender','External calendar')),el(p,'strong',item.title));row.append(mealPicture(p),copy);meals.append(row)
 }
 const slot=items.map(x=>x.slot).find((x,i,all)=>all.indexOf(x)!==i);if(slot)meals.append(btn(p,t('Alles gleichzeitig fertig','Everything Ready Together'),()=>cookPlan(p,t,items.filter(x=>x.slot===slot))));
 if((data.today_meals.total||items.length)+external.length>4)meals.append(el(p,'small',t('Weitere Mahlzeiten im Essensplan.','More meals in the meal plan.')));
 if(canRecipe)previewMeals(p,items.slice(0,4),'dashboard',previews=>{for(const {item,row,picture,meta,portions} of cards){const v=previews.get(item.recipe_id);if(!v||!row.isConnected)continue;meta.textContent=[v.time,portions].filter(Boolean).join(' · ');if(v.image)showMealPicture(p,picture,v.image)}});
 if(canRecipe&&p.ingredientEnabled?.()){
  const info=el(p,'small');info.className='today-ingredient-summary';info.setAttribute('role','status');
  const check=btn(p,t('Zutaten der Woche prüfen','Check Weekly Ingredients'),()=>{if(!permitted(p)||p.tab!=='dashboard'||p.busy||p.activeDialog||p.hasActiveEditor?.())return;p.mealWeek=p.data.week;p.ingredientReport=null;go(p,'meals')});check.className='today-meal-ingredient';meals.append(info,check);
  const rec=record(p),epoch=p.accessEpoch,user=p.hass.user.id,revision=data.revision,key=JSON.stringify([data.today,revision]);
  const valid=()=>permitted(p)&&p.tab==='dashboard'&&p.accessEpoch===epoch&&p.hass.user.id===user&&p.data.revision===revision&&p.data.today===data.today&&p.ingredientEnabled?.();
  const apply=result=>{if(!valid()||!info.isConnected||!result)return;const labels=[];if(result.missing)labels.push((result.missing===1?t('1 Zutat fehlt','1 ingredient missing'):result.missing+' '+t('Zutaten fehlen','ingredients missing')));else if(result.matched&&!result.manual)labels.push(t('Berechenbare Zutaten vorhanden','Matched ingredients available'));if(result.manual)labels.push(t('Weitere Angaben prüfen','Check other entries'));info.textContent=labels.join(' · ')};
  if(rec.todayIngredients?.key===key)queueMicrotask(()=>apply(rec.todayIngredients.result));else coalescedRead(p,JSON.stringify(['today-ingredients',user,epoch,key]),()=>p.request('meal_read',{action:'today_ingredients',week:data.week})).then(raw=>{if(!valid())return;const result=ingredientSummary(raw);if(result){rec.todayIngredients={key,result};apply(result)}}).catch(()=>{});
 }
 grid.append(meals)
}
function visualWeekMeals(p,main){
 if(p.tab!=='meals'||p.data.preferences?.recipes_enabled===false||p.mealDraft)return;
 const cards=[];for(const entry of main.querySelectorAll('.meal-entry')){
  const id=entry.querySelector('[data-action="meal-open-recipe"]')?.dataset.id,meal=(p.mealRows||[]).find(x=>x.id===id);
  if(!meal?.recipe_id||!meal.recipe_available)continue;const picture=mealPicture(p);picture.classList.add('week-meal-picture');entry.prepend(picture);cards.push({meal,picture})
 }
 previewMeals(p,cards.map(x=>x.meal),'meals',items=>{for(const {meal,picture} of cards){const v=items.get(meal.recipe_id);if(v?.image&&picture.isConnected)showMealPicture(p,picture,v.image)}});
}

function refineOverview(p,t,main){
 const style=el(p,'style');
 style.textContent=`
 main .dashboard-hero .eyebrow{display:none}
 main .experience-today small,main .experience-today p,main .experience-today button{font-size:max(.94rem,14px);line-height:1.45}
 main details.experience-disclosure>summary{min-height:44px;overflow-wrap:anywhere}
 main button:focus-visible,main summary:focus-visible,main a:focus-visible,main input:focus-visible,main select:focus-visible,main textarea:focus-visible{outline:3px solid Highlight;outline-offset:-3px;scroll-margin-block:100px}
 @media(pointer:coarse){main button,main summary{min-height:44px} main input,main select,main textarea{font-size:max(16px,1rem)}}
 @media(prefers-reduced-motion:reduce){main *,main *::before,main *::after{animation-duration:.01ms!important;transition:none!important;scroll-behavior:auto!important}}
 `;
 main.append(style);
 for(const button of main.querySelectorAll('button[data-action="meal-add"][data-id]')){
  const day=button.parentElement.querySelector('h2')?.textContent;
  if(day)button.setAttribute('aria-label',t('Mahlzeit hinzufügen','Add Meal')+' · '+day);
 }
 const progress=main.querySelector('.family-progress');
 const today=main.querySelector('.experience-today');
 if(progress && (today||p.tab==='family')){
  if(today)today.after(progress);
  else main.append(progress);
  const heading=progress.querySelector('h2');
  if(!today){disclosure(p,'progress-'+p.tab,heading.textContent,[progress]);heading.hidden=true;}
 }
 const cards=main.querySelector('.dashboard-grid');
 if(!cards||cards.hidden)return;
 for(const card of cards.querySelectorAll('.dashboard-card')){
  const title=card.querySelector('h3')?.textContent;
  for(const button of card.querySelectorAll('button')){
   if(title&&button.textContent.trim().startsWith(t('Öffnen','Open')))
    button.setAttribute('aria-label',t('Öffnen','Open')+' · '+title);
  }
 }
 if(today&&!p.dashboardDraft)cards.hidden=true
}
function familyProgressUI(p,t,main){
 const focus=p.data?.family_focus;if(!focus||p.dashboardDraft||!['dashboard','family'].includes(p.tab)||p.privateDraft||p.privatePending||!permitted(p))return;
 const personal=focus.personal,goals=Array.isArray(focus.goals)?focus.goals:[];if(!personal&&!goals.length)return;
 const section=el(p,'section');section.className='family-progress';section.append(el(p,'h2',t('Fortschritt & Ziele','Progress & Goals')));
 const grid=el(p,'div');grid.className='family-progress-grid';
 const progress=(title,done,total)=>{const card=el(p,'div');card.className='family-progress-item';card.append(el(p,'h3',title),el(p,'strong',String(done)+' / '+String(total)));if(total>0&&done>=total){const status=el(p,'small',t('Ziel erreicht','Goal Reached'));status.className='family-goal-status';card.append(status)}if(total>0){const bar=el(p,'progress');bar.max=total;bar.value=Math.min(total,done);bar.setAttribute('aria-label',title);card.append(bar)}return card};
 const tile=(title,value,target)=>{const b=el(p,'button');b.type='button';b.className='family-progress-item is-link';b.append(el(p,'span',title),el(p,'strong',value));b.addEventListener('click',()=>go(p,target));return b};
 if(personal){if(p.tab!=='dashboard'){const own=tile(t('Meine Aufgaben diese Woche','My Tasks This Week'),String(personal.done)+' / '+String(personal.total),'my-tasks');if(personal.total>0){const bar=el(p,'progress');bar.max=personal.total;bar.value=Math.min(personal.total,personal.done);bar.setAttribute('aria-hidden','true');own.append(bar)}grid.append(own)}
 if(Number.isInteger(personal.reward_points)&&p.data?.preferences?.rewards_enabled===true)grid.append(tile(t('Meine Belohnungspunkte','My Reward Points'),String(personal.reward_points),'rewards'))}
 const labels={xp:t('Gemeinsame Hubits','Shared Hubits'),tasks:t('Gemeinsame Aufgaben','Shared Tasks'),team:t('Beteiligung','Participation')};
 for(const goal of goals){if(labels[goal.id]&&goal.target>0)grid.append(progress(labels[goal.id],goal.current,goal.target))}
 if(!grid.children.length)return;
 section.append(grid);const intro=main.querySelector('.pageintro');if(intro)intro.after(section);else main.prepend(section);
}
// Designstudio presentation: only use the already permission-filtered model and existing navigation/write handlers.
function workspaceSvg(p,key){return navIconSvg(p.ownerDocument,key)}
function workspaceIcon(p,key){const span=el(p,'span');span.className='workspace-icon';span.append(workspaceSvg(p,key));return span}
function workspaceHead(p,key,title,subtitle,action){const head=el(p,'div'),copy=el(p,'div');head.className='workspace-card-heading';copy.append(el(p,'h3',title));if(subtitle)copy.append(el(p,'small',subtitle));head.append(workspaceIcon(p,key),copy);if(action)head.append(action);return head}
function workspaceArrow(p,label,callback){const b=btn(p,'',callback);b.setAttribute('aria-label',label);b.title=label;b.append(workspaceSvg(p,'arrow'));b.style.inlineSize='44px';b.style.padding='0';return b}
// The list keeps its place, shows the open area and fades out where more follows. There is no scrollbar next to the symbols.
function sidebarScroll(p,r,scroll){
 const more=()=>{scroll.dataset.above=String(scroll.scrollTop>4);scroll.dataset.below=String(scroll.scrollHeight-scroll.clientHeight-scroll.scrollTop>4)};
 scroll.addEventListener('scroll',()=>{if(scroll.isConnected&&scroll.clientHeight)r.sidebarTop=scroll.scrollTop;more()},{passive:true});
 let placed=false;const place=()=>{
  if(!scroll.isConnected||!scroll.clientHeight)return;
  // A new page or a window of another height brings the open area back into view. A plain redraw leaves the list where it is.
  const other=r.sidebarHeight!==undefined&&Math.abs(r.sidebarHeight-scroll.clientHeight)>1;r.sidebarHeight=scroll.clientHeight;
  if(!placed||other){if(!placed)scroll.scrollTop=r.sidebarTop||0;placed=true;const now=scroll.querySelector('[aria-current=page]');if(now&&(other||r.sidebarPage!==now.dataset.workspaceRoute)){r.sidebarPage=now.dataset.workspaceRoute;const a=now.getBoundingClientRect(),b=scroll.getBoundingClientRect();if(a.top<b.top+24)scroll.scrollTop-=b.top+24-a.top;else if(a.bottom>b.bottom-24)scroll.scrollTop+=a.bottom-b.bottom+24}}
  more();
 };
 const Watch=p.ownerDocument.defaultView?.ResizeObserver;if(Watch)new Watch(place).observe(scroll);
 queueMicrotask(place);
}
// With symbols only, the name appears next to the symbol at once, for the mouse and for the keyboard.
function sidebarTips(p,r,aside,main){
 const tip=el(p,'div');tip.className='sidebar-tip';tip.hidden=true;tip.setAttribute('aria-hidden','true');aside.append(tip);
 const hide=()=>{tip.hidden=true},show=e=>{
  const b=e.target.closest?.('button');if(!b||main.dataset.sidebarCompact!=='true'||e.pointerType==='touch'){hide();return}
  tip.textContent=b.getAttribute('aria-label')||'';tip.hidden=!tip.textContent;const box=b.getBoundingClientRect();tip.style.top=box.top-aside.getBoundingClientRect().top+box.height/2+'px';
 };
 aside.addEventListener('pointerover',show);aside.addEventListener('pointerleave',hide);aside.addEventListener('focusin',e=>{if(e.target.matches?.(':focus-visible'))show(e)});aside.addEventListener('focusout',hide);aside.addEventListener('click',hide);aside.addEventListener('scroll',hide,{capture:true,passive:true});
}
function workspaceSidebar(p,t,main,demo=false){
 const nav=main.querySelector('nav.group-nav');if(!nav)return;
 main.classList.add('workspace-main');
 const groups=demo?p.demoNavigationGroups():p.navigationGroups(),items=new Map(groups.flatMap(g=>g[3])),used=new Set();
 const oneTaskPage=sharedTaskPage(p);if(oneTaskPage)used.add('catalog');
 const aliases={dashboard:t('Heute','Today'),'my-tasks':demo?t('Meine Aufgaben','My Tasks'):t('Aufgaben','Tasks'),catalog:t('Alle Aufgaben','All Tasks'),tasks:t('Alle Aufgaben','All Tasks'),week:t('Kalender','Calendar'),calendar:t('Kalender','Calendar'),shopping:t('Einkaufsliste','Shopping List'),meals:t('Essensplan','Meal Plan'),family:t('Familie','Family'),'edit-general':t('Einstellungen','Settings')};
 const current=demo?p.demoPage:p.tab==='locked'&&(p.pendingEdit==='new-task'||p.pendingEdit?.startsWith('task-unlock:'))?'my-tasks':p.tab==='settings'?(p.editTab==='ai'?'edit-ai':'edit-general'):p.tab==='mypage'?'mypage:'+p.customPageId:p.tab==='catalog'&&oneTaskPage?'my-tasks':p.tab;
 const aside=el(p,'div'),inner=el(p,'div');aside.className='workspace-sidebar';inner.className='workspace-sidebar-inner';aside.setAttribute('role','navigation');aside.setAttribute('aria-label',t('Bereiche','Areas'));
 const storageKey='alltagshub:sidebar:v1:'+String(p.hass?.user?.id||'demo'),r=record(p);if(r.sidebarCompact===undefined){try{r.sidebarCompact=localStorage.getItem(storageKey)==='true'}catch{r.sidebarCompact=false}}
 const toggle=btn(p,'',()=>{r.sidebarCompact=!r.sidebarCompact;try{localStorage.setItem(storageKey,String(r.sidebarCompact))}catch{}applyCompact()});toggle.dataset.sidebarToggle='true';toggle.className='sidebar-compact-toggle';
 function applyCompact(){main.dataset.sidebarCompact=String(r.sidebarCompact);const caption=r.sidebarCompact?t('Seitenleiste ausklappen','Expand Sidebar'):t('Seitenleiste einklappen','Collapse Sidebar');toggle.replaceChildren(sidebarToggleIcon(p,r.sidebarCompact),el(p,'span',caption));toggle.setAttribute('aria-label',caption);for(const b of inner.querySelectorAll('button')){if(r.sidebarCompact)b.removeAttribute('title');else b.title=b.getAttribute('aria-label')};toggle.setAttribute('aria-expanded',String(!r.sidebarCompact))}
 const item=(key)=>{if(!items.has(key)||used.has(key))return null;used.add(key);const b=btn(p,'',()=>{if(p.busy||p.activeDialog)return;const target=[...nav.querySelectorAll('button[data-action]')].find(x=>demo?x.dataset.id===key:x.dataset.action===key);target?.click()});b.dataset.workspaceRoute=key;const label=aliases[key]||items.get(key);b.title=label;b.setAttribute('aria-label',label);b.append(workspaceSvg(p,key),el(p,'span',label));if(current===key)b.setAttribute('aria-current','page');b.disabled=p.busy;return b};
 const scroll=el(p,'div'),foot=el(p,'div');scroll.className='workspace-sidebar-scroll';foot.className='workspace-sidebar-foot';inner.append(scroll,foot);
 for(const [id,title,,rows] of groups){
  const buttons=rows.map(([key])=>key).filter(key=>!['edit-general','settings'].includes(key)).map(item).filter(Boolean);if(!buttons.length)continue;
  const h=el(p,'div',title);h.className='workspace-sidebar-label';h.dataset.sidebarGroup=id;scroll.append(h,...buttons);
 }
 const settings=item(demo?'settings':'edit-general');if(settings)foot.append(settings);
 foot.append(toggle);
 if(!demo&&p.hass?.user?.name){const user=el(p,'div'),avatar=el(p,'span',String(p.hass.user.name).trim().slice(0,1).toUpperCase());user.className='workspace-sidebar-user';avatar.className='workspace-avatar';const name=el(p,'span',p.hass.user.name);name.title=p.hass.user.name;avatar.setAttribute('aria-hidden','true');user.append(avatar,name);foot.append(user)}
 sidebarScroll(p,r,scroll);sidebarTips(p,r,aside,main);applyCompact();
 aside.append(inner);main.prepend(aside);main.dataset.workspaceComplete=String([...nav.querySelectorAll('button[data-action]')].every(b=>used.has(demo?b.dataset.id:b.dataset.action)))
}
function workspaceDashboard(p,t,main,summary){
 const section=main.querySelector('.experience-today'),grid=section?.querySelector('.experience-today-grid');if(!grid)return;
 const primary=grid.querySelector('.today-primary'),secondary=grid.querySelector('.today-secondary'),tasks=primary?.querySelector('.experience-today-tasks');if(!primary||!secondary||!tasks)return;
 const data=p.data,cards=studioCards(p),available=new Map(p.navigationGroups().flatMap(g=>g[3])),column=el(p,'div');column.className='today-summary-column';grid.prepend(column);grid.dataset.layout='designstudio';
 const date=String(data.today||'');
 if(data.preferences?.vacation_mode===true&&!p.demoActive){const notice=el(p,'small',t('Urlaubsmodus aktiv · Haushalts-Push pausiert','Vacation mode active · household push paused'));notice.setAttribute('role','status');main.querySelector('.dashboard-hero>div')?.append(notice)}
 grid.prepend(primary);
 const quick=primary.querySelector('.experience-today-quick');if(quick){const actions=quick.querySelector('.experience-quick');for(const b of actions?.children||[]){const key=b.dataset.experienceQuick;const title=b.textContent.replace(/^\+\s*/,'');b.replaceChildren(workspaceIcon(p,key==='task'?'my-tasks':key),el(p,'span',title))}const old=quick.querySelector('.today-quick-title');const h=workspaceHead(p,'plus',t('Schnell erfassen','Quick Add'),'');if(old)old.replaceWith(h);primary.append(quick)}
 // Somebody who lives alone reads the same tasks in the first card already. An arranged start page keeps every card.
 const arranged=Array.isArray(p.dashboardLayout?.studio?.[studioDevice(p)])||record(p).studioDraft?.scope==='dashboard',alone=!arranged&&(data.people||[]).length===1&&!main.querySelector('.family-plan-shortcut');
 if(cards.family&&!alone&&(available.has('family')||available.has('people-view'))){
  const family=el(p,'div');family.className='workspace-family';const target=available.has('family')?'family':'people-view';const title=homeName(p,t);family.append(workspaceHead(p,'family',title,'',workspaceArrow(p,title,()=>go(p,target))));
  const openByPerson=new Map();for(const task of data.rows||[])if(task.date===data.today&&!task.done&&!task.skipped)openByPerson.set(task.person,(openByPerson.get(task.person)||0)+1);const people=(data.people||[]).filter(x=>!data.self_person||x.id===data.self_person||data.access?.others===true).slice(0,4);for(const person of people){const row=el(p,'div'),avatar=el(p,'span',String(person.name||'?').slice(0,1).toUpperCase()),body=el(p,'div');row.className='workspace-family-row';avatar.className='workspace-avatar';paintAvatar(p,avatar,person);body.className='workspace-row-copy';body.append(el(p,'strong',person.name||''));const open=openByPerson.get(person.id)||0;body.append(el(p,'small',String(open)+' '+(open===1?t('offene Aufgabe heute','open task today'):t('offene Aufgaben heute','open tasks today'))));row.append(avatar,body);family.append(row)}
  const familyPlan=main.querySelector('.family-plan-shortcut');if(familyPlan)family.append(familyPlan);if(people.length||familyPlan)column.append(family)
 }
 const familyPlan=main.querySelector(':scope > .family-plan-shortcut');if(familyPlan){if(cards.family)column.append(familyPlan);else familyPlan.remove()}
 const oldHead=section.querySelector(':scope>.experience-today-heading');const tasksTitle=tasks.querySelector('h3');if(tasksTitle)tasksTitle.replaceWith(workspaceHead(p,'my-tasks',t('Aufgaben heute','Today’s Tasks'),'',workspaceArrow(p,t('Aufgaben öffnen','Open Tasks'),()=>go(p,summary.person&&(!p.dashboardLayout?.person||p.dashboardLayout.person===data.self_person)?'my-tasks':'week'))));oldHead?.remove();
 const progress=tasks.querySelector('.premium-today-progress'),stats=tasks.querySelector('.experience-today-counts');if(progress&&stats)stats.after(progress);
 const calendar=secondary.querySelector('.experience-today-calendar');if(calendar){column.prepend(calendar);const head=calendar.querySelector('.head');if(head){const original=head.querySelector('h3');head.replaceWith(workspaceHead(p,'week',original?.textContent||t('Kalender','Calendar'),'',workspaceArrow(p,t('Kalender öffnen','Open Calendar'),()=>go(p,'week'))))}
 }
 const addQuick=(key,caption,target)=>{if(!p.quickOptions?.().some(([k])=>k===key))return;const b=btn(p,caption,()=>{if(permitted(p)&&!p.busy&&!p.activeDialog&&!p.hasActiveEditor?.())p.quickCreate(key)});b.className='workspace-add';b.disabled=p.busy;target.append(b)};
 addQuick('task',t('+ Aufgabe hinzufügen','+ Add Task'),tasks);
 const shop=secondary.querySelector('.experience-today-shopping');if(shop){const head=shop.querySelector('.head'),n=(data.shopping||[]).filter(x=>!x.done).length;if(head)head.replaceWith(workspaceHead(p,'shopping',t('Einkaufsliste','Shopping List'),[p.shoppingSource&&p.shoppingSource!=='local'?t('Alltagshub-Liste','Alltagshub List'):'',n?String(n)+' '+t('Artikel offen','open items'):''].filter(Boolean).join(' · '),workspaceArrow(p,t('Liste öffnen','Open List'),()=>go(p,'shopping'))));addQuick('shopping',t('+ Artikel hinzufügen','+ Add Item'),shop);const footer=shop.querySelector(':scope > small');if(n&&footer)footer.remove()}
 const meals=secondary.querySelector('.experience-today-meals');if(meals){const head=meals.querySelector('.head');if(head)head.replaceWith(workspaceHead(p,'meals',t('Heute auf dem Speiseplan','On Today’s Menu'),'',workspaceArrow(p,t('Essensplan öffnen','Open Meal Plan'),()=>go(p,'meals'))))}
 const hints=secondary.querySelector('.intelligent-today');if(hints){const h=hints.querySelector('h3');h?.replaceWith(workspaceHead(p,'bell',t('Hinweise','Reminders'),''))}
 // Nothing to do and nothing in the calendar: what is open on the shopping list moves up next to the tasks.
 if(!tasks.querySelector('.experience-next [data-toggle]')){
  grid.dataset.quiet='tasks';if(!summary.open&&!summary.done&&!summary.overdue&&!tasks.querySelector('.today-nothing')){const nothing=el(p,'p',t('Keine Aufgaben geplant.','No tasks planned.'));nothing.className='today-nothing';tasks.querySelector('.workspace-card-heading')?.after(nothing)}
  if(!arranged&&shop&&(data.shopping||[]).some(x=>!x.done)&&!p.calendarTodayPreview?.()?.entries?.length)if(phoneViewport(p)||column.children.length>1){grid.dataset.quiet='shopping';primary.append(shop)}
 }
 secondary.hidden=!secondary.children.length;column.hidden=!column.children.length;grid.dataset.hasSecondary=String(!secondary.hidden);grid.dataset.activeColumns=String(1+Number(!column.hidden)+Number(!secondary.hidden));todayCardsSettings(p,t,section,available);
}

// Dashboard Studio lives in dashboard-studio.js; this file only wires it into the render pass.
export {STUDIO_PRESETS,studioPreset,studioTransferItems,studioTransferExport,studioTransferImport};
export function studioDevice(p){return studioDeviceOf(p,phoneViewport)}
// Custom layouts override only the legacy local visibility switches, never module access.
function studioCards(p){
 const legacy=todayCards(p),draft=record(p).studioDraft,items=(draft?.scope==='dashboard'?draft.items:undefined)??p.dashboardLayout?.studio?.[studioDevice(p)];
 return Array.isArray(items)?Object.fromEntries(['tomorrow','shopping','meals','family','hints','quick'].map(id=>[id,items.some(x=>x.id===id)])):legacy;
}
// Reminder rows for studio widgets outside the start page.
function hintsBox(p,t){const box=el(p,'div');box.className='today-attention';const available=new Map(p.navigationGroups().flatMap(g=>g[3])),external=available.has('meals')?externalTodayMeals(p,p.data):{ready:true,items:[]};intelligentToday(p,t,box,available,external.ready?external.items.length:1);return box}
// The evening card steps back for its own widget and never adds itself to an arranged wall tablet.
function eveningCard(p){
 const device=studioDevice(p),own=p.dashboardLayout?.studio?.[device];
 if(!todayCards(p).evening||record(p).studioDraft||!isEvening(p))return false;
 return !Array.isArray(own)||(!['tablet','kiosk'].includes(device)&&!own.some(x=>x.id==='tomorrow'));
}
function setTodayCard(p,key,value){const next=cleanTodayCards({...todayCards(p),[key]:value});record(p).todayCards=next;try{localStorage.setItem('alltagshub:today-cards:v1:'+p.hass.user.id,JSON.stringify(next))}catch{}}
export const studioHelpers={setTodayCard,el,btn,go,record,permitted,todayCards,phoneViewport,updateWallClock,homeLayoutFields,hintsBox,externalTodayMeals};
function dashboardStudio(p,t,main){renderStudio(p,t,main,studioHelpers)}

function dashboard(p,t,main){
 if(p.tab!=='dashboard'||p.dashboardDraft)return;
 const data=p.data,cards=studioCards(p),summary=todaySummary(data,data.access?.others===true?(p.dashboardLayout?.person||''):data.self_person),section=el(p,'section'),dues=tripDues(p,data.access?.others===true?(p.dashboardLayout?.person||''):data.self_person),late=dues.filter(x=>x.date<data.today).length;section.className='experience-today';
 // What has to be paid for a trip counts like a task of the day.
 summary.open+=dues.length-late;summary.overdue+=late;
 const head=el(p,'div');head.className='head';const name=el(p,'div');name.append(el(p,'h2',summary.person?t('Heute für ','Today For ')+summary.person:t('Heute im Haushalt','Today at Home')),el(p,'small',summary.person?t('Deine verknüpften Haushaltsaufgaben','Your linked household tasks'):t('Alle freigegebenen Haushaltsaufgaben','All accessible household tasks')));head.append(name,btn(p,t('Aufgaben öffnen','Open Tasks'),()=>go(p,summary.person&&(!p.dashboardLayout?.person||p.dashboardLayout.person===data.self_person)?'my-tasks':'week')));head.classList.add('experience-today-heading');section.append(head);
 const grid=el(p,'div');grid.className='experience-today-grid';const tasks=el(p,'div');tasks.className='experience-today-tasks';tasks.append(el(p,'h3',t('Aufgaben heute','Today’s Tasks')));grid.append(tasks);section.append(grid);
 const stats=el(p,'div');stats.className='experience-today-counts';
 for(const [key,number,label,shape] of [
 ['open',summary.open,t('Heute offen','Open today'),'M8 6h12M8 12h12M8 18h12M3 6h.01M3 12h.01M3 18h.01'],
 ['done',summary.done,t('Erledigt','Completed'),'m5 12 4 4L19 6'],
 ['overdue',summary.overdue,t('Überfällig','Overdue'),'M12 8v4m0 4h.01M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20']
 ]){const cell=el(p,'div');cell.dataset.metric=key;cell.dataset.positive=String(number>0);
 const svg=p.ownerDocument.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.classList.add('premium-metric-icon');
 const line=p.ownerDocument.createElementNS('http://www.w3.org/2000/svg','path');line.setAttribute('d',shape);svg.append(line);
 cell.append(svg,el(p,'strong',String(number)),el(p,'small',label));stats.append(cell)}tasks.append(stats);
 const total=summary.open+summary.done;
 if(total>0){const progress=el(p,'div');progress.className='premium-today-progress';const caption=el(p,'div');caption.className='premium-progress-label';const label=t('Fortschritt heute','Today’s Progress');caption.append(el(p,'small',label),el(p,'strong',Math.round(summary.done/total*100)+' %'));const bar=el(p,'progress');bar.max=total;bar.value=summary.done;bar.setAttribute('aria-label',label);progress.append(caption,bar);tasks.append(progress);}
 const rows=el(p,'div');rows.className='experience-next';
 // With little left for today, tomorrow's tasks are offered as well. They can be ticked off a day early.
 const person=data.access?.others===true&&p.dashboardLayout?.person?p.dashboardLayout.person:data.self_person,ahead=summary.person&&summary.next.length<3&&!eveningCard(p)?tomorrowRows(data,person).slice(0,Math.min(2,3-summary.next.length)):[];
 for(const task of [...summary.next,...ahead]){const row=el(p,'div'),label=el(p,'label'),check=el(p,'input'),copy=el(p,'div');label.className='workspace-row-check';check.type='checkbox';check.dataset.toggle=task.id;check.setAttribute('aria-label',String(task.name||''));check.disabled=p.busy||!p.accessAllowed?.('toggle',task);label.append(check);copy.className='workspace-row-copy';copy.append(el(p,'strong',String(task.name||'')),el(p,'small',[task.date<data.today?t('Überfällig','Overdue'):task.date>data.today?t('Morgen, geht auch heute','Tomorrow, or already today'):t('Heute','Today'),task.room_name,p.rowPerson(task)].filter(Boolean).join(' · ')));row.append(label,copy);rows.append(row)}for(const x of [...dues].reverse()){const box=el(p,'div');box.innerHTML=dueMarkup(p,t,x,'');rows.prepend(box.firstElementChild)}if(summary.next.length+ahead.length+dues.length)tasks.append(rows);else tasks.dataset.empty='true';
 // The number above and the rows below must not leave the question where the others are.
 if(summary.open+summary.overdue>summary.next.length+dues.length){const all=btn(p,t('Alle anzeigen','Show All')+' ('+(summary.open+summary.overdue)+')',()=>go(p,summary.person&&(!p.dashboardLayout?.person||p.dashboardLayout.person===data.self_person)?'my-tasks':'week'));all.className='look-link today-all';tasks.append(all)}
 weeklyOutlookUI(p,t,tasks);
 const available=new Map(p.navigationGroups().flatMap(g=>g[3]));
 if(available.has('week')){const agenda=el(p,'div');agenda.className='experience-agenda experience-today-calendar';const h=el(p,'div');h.className='head';const preview=p.calendarTodayPreview?.();h.append(el(p,'h3',t('Termine','Appointments')+(preview?.count?' · '+preview.count:'')),btn(p,t('Kalender öffnen','Open Calendar'),()=>go(p,'week')));agenda.append(h);if(preview){const entries=preview.entries||[];for(const item of entries){const row=el(p,'div');row.className='experience-agenda-row';const copy=el(p,'div');copy.className='workspace-row-copy';let time=t('Ganztägig','All day');if(!item.allDay)try{const fmt=new Intl.DateTimeFormat(t('de-DE','en-GB'),{hour:'2-digit',minute:'2-digit',timeZone:p.platformClient.timeZone()});time=fmt.format(new Date(item.start))}catch{time=''}if(item.status==='ongoing'&&!preview.stale)time=t('Jetzt','Now');const when=el(p,'span',time);when.className='event-time';copy.className='event-copy';copy.append(el(p,'strong',item.title||t('Termin','Event')));row.append(when,copy);agenda.append(row)}if(!entries.length)agenda.append(el(p,'small',preview.count?t('Die Termine von heute sind vorbei.','Today’s appointments are over.'):t('Heute keine Termine','No appointments today')));else if(preview.count>entries.length){const more=btn(p,'+ '+(preview.count-entries.length)+' '+t('weitere','more'),()=>go(p,'week'));more.className='today-calendar-more';agenda.append(more)}}if(!preview){const status=p.calendarDashboardStatus?.()||'disabled';const text={disabled:'',offline:t('Offline · Termine nicht verfügbar','Offline · events unavailable'),unavailable:t('Kalender vorübergehend nicht verfügbar','Calendars temporarily unavailable'),loading:t('Termine werden geladen …','Loading events …'),ready:t('Kalendervorschau nicht verfügbar','Calendar preview unavailable')}[status];const note=el(p,'small',text);note.className=status==='disabled'?'experience-calendar-disabled':'calendar-preview-status';note.setAttribute('role','status');agenda.append(note);if(status==='disabled'&&typeof p.openCalendarSetup==='function'){const setup=btn(p,t('Kalender einrichten','Set Up Calendar'),()=>p.openCalendarSetup());setup.className='workspace-add calendar-setup-action';agenda.append(setup)}}if(preview?.stale)agenda.append(el(p,'small',t('Zuletzt geladene Termine','Previously loaded appointments')));p.renderDashboardCalendarSetup?.(agenda);const holidays=main.querySelector('.regional-holidays');if(holidays)agenda.append(holidays);grid.append(agenda)}
 const externalMeals=available.has('meals')&&(cards.meals||cards.hints)?externalTodayMeals(p,data):{ready:true,items:[]};
 if(cards.meals&&available.has('meals')&&((data.today_meals?.items||[]).length||externalMeals.items.length))mealDashboard(p,t,grid,data,available,externalMeals.items);
 if(cards.shopping&&available.has('shopping')){const shop=el(p,'div');shop.className='experience-agenda experience-today-shopping';const list=(data.shopping||[]).filter(x=>!x.done),h=el(p,'div');h.className='head';h.append(el(p,'h3',t('Einkauf','Shopping')),btn(p,t('Liste öffnen','Open List'),()=>go(p,'shopping')));shop.append(h);for(const item of list.slice(0,3)){const row=el(p,'div'),label=el(p,'label'),check=el(p,'input'),copy=el(p,'div');row.className='experience-agenda-row';label.className='workspace-row-check';check.type='checkbox';check.setAttribute('aria-label',String(item.name||''));check.disabled=p.demoActive||!p.accessAllowed?.('shopping_toggle');check.checked=item.done===true;check.dataset.todayShoppingToggle=item.id;check.addEventListener('change',async()=>{const previous=p.shoppingSource;p.shoppingSource='local';try{await p.shoppingWrite('shopping_toggle',{id:item.id,done:check.checked})}finally{if(p.shoppingSource==='local')p.shoppingSource=previous;p.render()}});label.append(check);copy.className='workspace-row-copy';copy.append(el(p,'strong',String(item.name||'')),el(p,'small',String(item.quantity||'')));row.append(label,copy);shop.append(row)}shop.append(el(p,'small',list.length?String(list.length)+' '+t('offene Artikel','open items'):t('Keine offenen Artikel.','No open items.')));if(list.length)shop.append(btn(p,t('Einkauf starten','Start Shopping'),()=>startShopping(p)));grid.append(shop)}
 grid.dataset.cardCount=String(grid.children.length);
 const primary=el(p,'div'),secondary=el(p,'div');primary.className='today-primary';secondary.className='today-secondary';for(const child of [...grid.children])if(child!==tasks)secondary.append(child);primary.append(tasks);grid.append(primary,secondary);
 const actions=el(p,'div');actions.className='experience-quick';const choices=p.quickOptions?.()||[];
 for(const [key,name] of choices){const b=btn(p,'+ '+name,()=>{if(permitted(p)&&!p.hasActiveEditor()&&!p.busy&&!p.activeDialog)p.quickCreate(key)});b.dataset.experienceQuick=key;b.disabled=p.busy;actions.append(b)}if(cards.quick&&actions.children.length){const quick=el(p,'div');quick.className='experience-today-quick';const toggle=el(p,'details');toggle.append(el(p,'summary',t('Schnell erfassen','Quick Add')));const quickTitle=el(p,'h3',t('Schnell erfassen','Quick Add'));quickTitle.className='today-quick-title';quick.append(quickTitle,toggle,actions);primary.append(quick);toggle.open=record(p).quickOpen??false;toggle.addEventListener('toggle',()=>{if(toggle.isConnected)record(p).quickOpen=toggle.open});}
 if(cards.hints){const attention=el(p,'div');attention.className='today-attention';intelligentToday(p,t,attention,available,externalMeals.ready?externalMeals.items.length:1);if(attention.children.length)grid.before(attention)}if(eveningCard(p))grid.before(tomorrowCard(p,t,{calendars:p.calendarSelection?.()||[],hide:()=>{setTodayCard(p,'evening',false);p.notice=t('Ausgeblendet. Einschalten kannst du es wieder unter „Startseite anpassen“.','Hidden. You can switch it on again under “Customize Start Page”.');p.render()}}));secondary.hidden=!secondary.children.length;grid.dataset.hasSecondary=String(!secondary.hidden);const dashboardGrid=main.querySelector('.dashboard-grid');if(dashboardGrid&&!dashboardGrid.querySelector('.dashboard-card'))dashboardGrid.hidden=true;const intro=main.querySelector('.dashboard-hero');if(intro)intro.after(section);else main.prepend(section);return summary
}
export function shoppingBatch(text,listId=''){
 if(typeof text!=='string'||text.length>12000)throw Error('Invalid text');
 const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(!lines.length||lines.length>50)throw Error('Enter 1–50 items');
 const seen=new Set(),rows=[];
 for(const raw of lines){
  const line=raw.replace(/^[•*-]\s+/,'').trim(),parts=line.split(/\s+\|\s+/);
  if(parts.length>2||!parts[0]||parts[0].length>120||(parts[1]||'').length>60)throw Error('Invalid shopping item');
  const name=parts[0],quantity=parts[1]||'',k=JSON.stringify([name.toLocaleLowerCase(),quantity]);
  if(seen.has(k))continue;seen.add(k);rows.push({name,quantity,category:'other',list_id:listId})
 }
 return rows
}
const batchStates=new WeakMap();
function disclosure(p,key,title,nodes,open=false){const items=nodes.filter(Boolean);if(!items.length)return null;const state=record(p);state.disclosures??=Object.create(null);const d=el(p,'details');d.className='experience-disclosure';d.dataset.experienceDisclosure=key;d.open=state.disclosures[key]??open;d.append(el(p,'summary',title));items[0].before(d);for(const item of items)d.append(item);d.addEventListener('toggle',()=>{if(d.isConnected)state.disclosures[key]=d.open});return d}
export function nativeImportRows(items,listId=''){
 const seen=new Set(),rows=[];let skipped=0;
 for(const item of items||[]){
  if(item.done!==false)continue;
  const name=typeof item.name==='string'?item.name.trim():'',key=name.replace(/\s+/g,' ').toLowerCase();
  if(!name||name.length>120||seen.has(key)||rows.length>=200){skipped++;continue}
  seen.add(key);rows.push({name,quantity:'',note:'',category:'other',list_id:listId});
 }
 return {rows,skipped};
}
function nativeImportUI(p,t,main){
 const source=p.shoppingSource,target=main.querySelector('.shopping-source');
 if(p.tab!=='shopping'||source==='local'||!target||!p.shoppingNativeLoaded||!p.accessAllowed?.('shopping_add_many')||!p.shoppingEntities().some(x=>x.entity_id===source))return;
 const scope=p.platformClient.requestScope(),revision=p.data.revision,valid=()=>permitted(p)&&p.tab==='shopping'&&p.shoppingSource===source&&p.platformClient.requestScope()===scope&&p.data.revision===revision&&p.shoppingEntities().some(x=>x.entity_id===source)&&p.accessAllowed('shopping_add_many');
 const box=el(p,'div'),select=el(p,'select');box.className='meal-impact-preview';select.setAttribute('aria-label',t('Interne Zielliste','Local destination'));
 for(const item of [{id:'',name:t('Standardliste','Default List')},...(p.data.shopping_lists||[])]){const opt=el(p,'option',item.name);opt.value=item.id;select.append(opt)}
 const run=btn(p,t('Offene HA-Artikel übernehmen','Copy Open HA Items'),async()=>{
  if(p.busy||p.activeDialog||p.hasActiveEditor()||!valid())return;run.disabled=true;
  const listId=select.value,label=select.selectedOptions[0]?.textContent||'';
  try{
   const fresh=await p.nativeShoppingCall('get_items',{status:['needs_action']},true),items=fresh?.response?.[source]?.items;
   if(!valid()||!Array.isArray(items))return;
   const {rows,skipped}=nativeImportRows(items.map(x=>({name:x.summary,done:x.status!=='needs_action'})),listId);
   if(!rows.length){p.notice=t('Keine übernehmbaren Artikel.','No items to copy.');p.render();return}
   const msg=t('Diese Namen werden mit dem Haushalt geteilt. Die HA-Liste bleibt unverändert. Identische offene Artikel werden nicht dupliziert.','These names will be shared with the household. The HA list remains unchanged. Identical open items are not duplicated.')+'\n'+label+'\n'+t('Übersprungen: ','Skipped: ')+skipped+'\n\n'+rows.map(x=>x.name).join('\n');
   if(!await p.confirmDialog(msg)||!valid()||p.busy||p.hasActiveEditor())return;
   await p.kitchenWrite('shopping_add_many',{items:rows});
  }catch{if(valid()){p.error=t('HA-Liste konnte nicht übernommen werden.','Unable to copy HA list.');p.render()}}
  finally{if(run.isConnected)run.disabled=false}
 });
 box.append(el(p,'small',''),select,run);target.append(box)
}
function marketMoves(p,t,stack,items){
 const scope=p.platformClient.requestScope(),listId=p.kitchenListId(),revision=p.data.revision;
 let drag=null,target=null,dock=null;
 function valid(item){
  return permitted(p)&&!p.busy&&!p.activeDialog&&stack.isConnected&&p.tab==='shopping'&&p.shoppingSource==='local'&&p.platformClient.requestScope()===scope&&p.kitchenListId()===listId&&p.data.revision===revision&&p.shoppingDraft?.id!==item.id
 }
 function move(item,market){
  if(valid(item)&&market.toLowerCase()!==(item.supermarket||'').toLowerCase())void p.kitchenWrite('shopping_edit',{id:item.id,market_only:true,supermarket:market})
 }
 function highlight(section){
  if(section===target)return;
  target?.classList.remove('market-target');
  target=section;
  target?.classList.add('market-target')
 }
 // Stores already on the list and the household's own ones come first.
 function usedMarkets(){
  const names=new Map();
  for(const x of [...items.values(),...(p.data.shopping_stores||[]).map(s=>({supermarket:s.name}))])if(x.supermarket)names.set(x.supermarket.toLowerCase(),x.supermarket);
  return [...names.values()].sort((a,b)=>a.localeCompare(b,'de'))
 }
 // While dragging, every store is one short move away, however long the list is.
 function openDock(item){
  dock=el(p,'div');dock.className='market-dock';dock.setAttribute('aria-hidden','true');
  for(const name of [...usedMarkets(),''].filter(n=>n.toLowerCase()!==(item.supermarket||'').toLowerCase())){
   const drop=el(p,'div');drop.className='market-drop';drop.dataset.market=name;
   drop.innerHTML=storeBadgeHTML(name,p);drop.append(el(p,'span',name||t('Ohne Supermarkt','No supermarket')));dock.append(drop)
  }
  stack.after(dock)
 }
 function start(item,row){drag={item,row};row.classList.add('market-moving');openDock(item)}
 function finish(drop=false){
  const item=drag?.item,market=target?.dataset.market;
  drag?.row.classList.remove('market-moving');drag=null;dock?.remove();dock=null;highlight(null);
  if(drop&&item&&market!==undefined)move(item,market)
 }
 function destination(node){
  const section=node?.closest?.('[data-market]');
  return section&&(stack.contains(section)||dock?.contains(section))&&!section.contains(drag.row)?section:null
 }
 for(const row of stack.querySelectorAll('.shopping-row')){
  const item=items.get(row.querySelector('[data-shopping-toggle]')?.dataset.shoppingToggle);
  if(!item||item.done)continue;
  const grip=el(p,'button');grip.type='button';grip.className='market-grip';
  grip.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
  const title=t('Supermarkt wechseln','Change Supermarket')+' · '+item.name;
  grip.title=title;grip.setAttribute('aria-label',title);grip.setAttribute('aria-haspopup','dialog');
  row.querySelector('.taskcheck').after(grip);
  let suppress=false;
  grip.onclick=async ev=>{
   ev.stopPropagation();
   if(suppress||!valid(item))return;
   const market=await chooseStore(p,{title:item.name,current:item.supermarket,used:usedMarkets(),all:marketChoices(p),none:t('Ohne Supermarkt','No supermarket'),labels:{close:t('Schließen','Close'),used:t('Deine Supermärkte','Your Supermarkets'),more:t('Weitere Supermärkte','More Supermarkets')}});
   if(market!==null)move(item,market);else if(grip.isConnected)grip.focus()
  };
  // Native dragging is for the mouse only. On touch screens it would cancel the grip gesture.
  row.onpointerdown=ev=>{row.draggable=ev.pointerType==='mouse'&&!ev.target.closest('input,select,summary')};
  row.ondragstart=ev=>{
   if(!valid(item)){ev.preventDefault();return}
   ev.stopPropagation();ev.dataTransfer.effectAllowed='move';
   ev.dataTransfer.setData('application/x-alltagshub-market','move');
   // Changing the page during dragstart cancels the drag in Chromium.
   drag={item,row};setTimeout(()=>{if(drag?.row===row)start(item,row)})
  };
  row.ondragend=()=>finish();
  // Only the grip captures touch so normal list scrolling still works.
  grip.onpointerdown=ev=>{
   suppress=false;
   if(ev.pointerType==='mouse'||!ev.isPrimary||!valid(item))return;
   ev.stopPropagation();row.draggable=false;
   grip.setPointerCapture(ev.pointerId);
   const x=ev.clientX,y=ev.clientY;
   grip.onpointermove=e=>{
    if(!grip.hasPointerCapture(e.pointerId)||Math.hypot(e.clientX-x,e.clientY-y)<8&&!drag)return;
    suppress=true;if(!drag)start(item,row);
    highlight(destination(p.shadowRoot.elementFromPoint(e.clientX,e.clientY)))
   };
   grip.onlostpointercapture=()=>{grip.onpointermove=null;finish()};
   grip.onpointerup=()=>{finish(true);setTimeout(()=>{suppress=false},350)};
   grip.onpointercancel=()=>finish()
  }
 }
 const area=stack.parentElement;
 if(!area)return; // An empty list has no groups to drag between.
 area.addEventListener('dragover',ev=>{
  if(!drag)return;
  ev.preventDefault();ev.stopPropagation();highlight(destination(ev.target));ev.dataTransfer.dropEffect=target?'move':'none'
 });
 area.addEventListener('dragleave',ev=>{if(!area.contains(ev.relatedTarget))highlight(null)});
 area.addEventListener('drop',ev=>{if(drag){ev.preventDefault();ev.stopPropagation();highlight(destination(ev.target));finish(true)}})
}
function shoppingLayout(p,t,main){if(p.tab!=='shopping')return;const source=main.querySelector('.shopping-source'),editor=main.querySelector('.shopping-quick'),counts=main.querySelector('.shopping-counts');if(!source||!editor)return;const select=source.querySelector('[data-kitchen-list]')||source.querySelector('[data-shopping-source]');const name=select?.selectedOptions?.[0]?.textContent?.trim()||t('Einkaufsliste','Shopping List');const list=disclosure(p,'shopping-source',t('Liste: ','List: ')+name,[source]);if(list)list.classList.add('experience-shopping-source');if(counts){const management=main.querySelector('.shopping-management');if(management)management.before(counts);else main.append(counts);counts.classList.add('experience-shopping-counts')}editor.classList.add('experience-shopping-editor');const addLine=editor.querySelector('.shopping-add-line'),extras=editor.querySelector('.shopping-extra'),cancel=editor.querySelector('.shopping-cancel'),batch=editor.querySelector('.experience-shopping-batch');if(addLine&&extras&&cancel&&!p.shoppingDraft?.id){const tools=el(p,'div');tools.className='experience-shopping-tools';extras.before(tools);tools.append(extras);if(batch)tools.append(batch);tools.append(cancel);cancel.textContent=t('Leeren','Clear');const name=addLine.querySelector('input');const sync=()=>{cancel.hidden=!name?.value?.trim()&&!p.shoppingDraft?.quantity&&!p.shoppingDraft?.note&&!p.shoppingDraft?.supermarket&&!p.shoppingDraft?.custom_category&&(!p.shoppingDraft?.category||p.shoppingDraft.category==='other')&&(p.shoppingDraft?.list_id??p.kitchenListId())===p.kitchenListId()};sync();name?.addEventListener('input',sync);for(const field of extras.querySelectorAll('input,select'))field.addEventListener('input',()=>{cancel.hidden=false})}}

// Group existing controls rather than cloning inputs or changing write semantics.
// Keep the existing shopping inputs and delegated writes; only regroup their presentation.
function shoppingFormPolish(p,t,main){
 if(p.tab!=='shopping'||p.shoppingSource!=='local')return;
 const editor=main.querySelector('.shopping-quick'),extras=editor?.querySelector('.shopping-extra'),fields=extras?.querySelector('.fields'),name=editor?.querySelector('[data-shopping-field="name"]');
 if(!fields||!name)return;
 const label=key=>fields.querySelector('[data-shopping-field="'+key+'"]')?.closest('label');
 const raw=label('quantity'),category=label('category'),destination=label('list_id'),custom=label('custom_category'),note=label('note');
 if(!raw||!category||!destination||!custom||!note)return;
 const amount=editor.querySelector('.grocery-amount-control');
 const primary=el(p,'div');primary.className='shopping-primary-fields';
 const more=el(p,'details');more.className='shopping-more-details';more.append(el(p,'summary',t('Weitere Angaben','More Details')));
 const secondary=el(p,'div');secondary.className='shopping-secondary-fields';
 if(amount){
  primary.append(amount);amount.hidden=false;
  const text=[...raw.childNodes].find(n=>n.nodeType===3);if(text)text.textContent=t('Menge (Freitext)','Quantity (free text)');
  secondary.append(raw);
 }else primary.append(raw);
 primary.append(category,destination);
 const market=label('supermarket');if(market)primary.append(market);const whose=label('for_person');if(whose)primary.append(whose);
 secondary.append(custom,note);more.append(secondary);
 fields.classList.remove('fields');fields.classList.add('shopping-detail-body');fields.append(primary,more);
 const rawInput=raw.querySelector('input'),customInput=custom.querySelector('input'),noteInput=note.querySelector('input');
 const unit=amount?.querySelector('select');
 more.open=!!(customInput.value.trim()||noteInput.value.trim()||unit?.value==='custom');
 const summary=extras.querySelector(':scope > summary');if(summary){summary.textContent=t('Menge & Kategorie','Quantity & Category');summary.setAttribute('aria-label',t('Menge, Kategorie und Einkaufsziel','Quantity, category and shopping destination'))}
 // Open the useful item fields on entry, without reopening a section the user explicitly collapsed.
 let hadName=!!name.value.trim();if(hadName)extras.open=true;
 name.addEventListener('input',()=>{const hasName=!!name.value.trim();if(hasName&&!hadName)extras.open=true;hadName=hasName});
 const cancel=editor.querySelector('.shopping-cancel');if(cancel){cancel.classList.add('shopping-reset-action');if(p.shoppingDraft?.id)cancel.textContent=t('Abbrechen','Cancel')}
}
function shoppingWorkspace(p,t,main){
 if(p.tab!=='shopping')return;
 const source=main.querySelector('.experience-shopping-source'),editor=main.querySelector('.shopping-quick'),counts=main.querySelector('.experience-shopping-counts');
 if(!source||!editor||!counts)return;
 main.classList.add('kitchen-shopping-page');
 const heading=main.querySelector('.pageintro h2');if(heading)heading.textContent=t('Einkaufsliste','Shopping List');
 const toolbar=el(p,'div');toolbar.className='shopping-workflow-toolbar';source.before(toolbar);toolbar.append(source);const order=main.querySelector('.shopping-store-choice');if(order){const selected=order.querySelector('select')?.selectedOptions?.[0];if(selected?.value){const summary=source.querySelector('summary');summary.textContent+=' · '+selected.textContent.trim();}source.append(order);}
 const hint=el(p,'small','');hint.className='shopping-workflow-hint';toolbar.after(hint);
 const layout=el(p,'div'),primary=el(p,'div'),side=el(p,'aside');layout.className='shopping-workspace';primary.className='shopping-workspace-main';side.className='shopping-workspace-side';side.setAttribute('aria-label',t('Weitere Einkaufsfunktionen','Additional Shopping Tools'));
 editor.before(layout);layout.append(primary,side);
 const list=el(p,'div');list.className='shopping-list-content';list.append(el(p,'h2',t('Deine Liste','Your List')),counts);
 const sections=[...main.children].filter(x=>x.tagName==='SECTION'&&(x.querySelector('.shopping-row,.module-empty')||(!p.shoppingNativeLoaded&&p.shoppingSource!=='local'&&!x.classList.length)));
 const openStack=el(p,'div'),doneStack=el(p,'div');openStack.className='shopping-group-stack';doneStack.className='shopping-group-stack shopping-completed-stack';
 const items=new Map(p.shoppingItems().map(item=>[String(item.id),item]));
 for(const node of sections){
  const rows=[...node.querySelectorAll('.shopping-row')];
  if(!rows.length){list.append(node);continue}
  const completed=rows.every(row=>row.classList.contains('done')),stack=completed?doneStack:openStack;
  if(!stack.parentNode)list.append(stack);
  node.classList.add('shopping-category-group');stack.append(node);
  const title=node.querySelector('h2');if(title){if(!title.id)title.id='ah-shopping-category-'+sections.indexOf(node);node.setAttribute('aria-labelledby',title.id)}
  for(const row of rows){
   const label=row.querySelector('.taskcheck'),item=items.get(label?.querySelector('[data-shopping-toggle]')?.dataset.shoppingToggle),text=label?.querySelector(':scope > span');
   if(item){for(const b of row.querySelectorAll('[data-action=shopping-edit],[data-action=shopping-delete]'))b.setAttribute('aria-label',(b.dataset.action==='shopping-edit'?t('Artikel bearbeiten','Edit Item'):t('Artikel l\u00f6schen','Delete Item'))+' · '+item.name)}if(item&&text){text.classList.add('shopping-item-text');text.querySelector('small:not(.owner-line)')?.remove();if(item.quantity){const amount=el(p,'span',String(item.quantity));amount.className='shopping-item-quantity';text.append(amount)}if(item.note){const note=el(p,'small',String(item.note));note.className='shopping-item-note';text.append(note)}}
   const paths={'shopping-edit':'<path d="m14 5 5 5M4 20l5-1 11-11a2 2 0 0 0-5-5L4 14z"/>','shopping-delete':'<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>'};
   for(const action of Object.keys(paths)){const button=row.querySelector('[data-action="'+action+'"]');if(button){button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[action]+'</svg>';button.title=button.getAttribute('aria-label')||''}}
  }
 }
 if(p.shoppingSource==='local'&&permitted(p))marketMoves(p,t,openStack,items);
 if(p.shoppingSource==='local'&&permitted(p))list.append(basketLine(p,t));
 primary.append(editor,list);
 longList(p,main);
 const extras=editor.querySelector('.shopping-extra>summary');if(extras){extras.textContent=t('Details','Details');extras.setAttribute('aria-label',t('Details: Menge, Kategorie, Notiz','Details: quantity, category, note'))}
 const batch=editor.querySelector('.experience-shopping-batch>summary');if(batch)batch.textContent=t('Liste einfügen','Paste a List');
 const empty=list.querySelector('.module-empty');if(empty&&!list.querySelector('.shopping-row')){
  const actions=el(p,'div');actions.className='shopping-empty-actions';
  const focus=btn(p,t('Artikel erfassen','Add an Item'),()=>{if(!p.busy&&!p.activeDialog)editor.querySelector('[data-shopping-field="name"]')?.focus()});
  actions.append(focus);const multiple=editor.querySelector('.experience-shopping-batch');
  if(multiple)actions.append(btn(p,t('Liste einfügen','Paste a List'),()=>{if(!p.busy&&!p.activeDialog){multiple.open=true;multiple.querySelector('textarea')?.focus()}}));
  empty.append(actions);
 }
 const ai=main.querySelector('.alltagshub-ai');if(ai){const paste=editor.querySelector('.experience-shopping-batch');if(paste)paste.append(ai);else side.append(ai);}
 const management=main.querySelector('.shopping-management');if(management){side.append(management);const lists=management.querySelector('[data-shopping-management=lists]');if(lists)source.append(lists);const stats=main.querySelector(':scope > .kitchen-statistics');if(stats){for(const detail of stats.children)detail.classList.add("shopping-management-details");management.append(...stats.children);stats.remove();}}
 if(p.hass?.user?.is_admin&&p.shoppingSource==='local'){const settings=btn(p,t('Einkaufseinstellungen','Shopping Settings'),()=>{if(p.busy||p.activeDialog||p.hasActiveEditor?.()||p.shoppingDraft?.id||p.shoppingDraft?.name?.trim())return;showSettingsGroup(p,'shopping');p.openSettings('edit-general');p.shadowRoot.querySelector('[data-settings-group="shopping"]')?.scrollIntoView({block:'nearest'})});settings.className='shopping-profile-settings';settings.dataset.storeSettings='true';source.append(settings)}
 if(!side.children.length)side.hidden=true;
}
function pantryWorkspace(p,t,main){
 if(p.tab!=='pantry')return;
 const editor=main.querySelector('.shopping-editor'),fields=editor?.querySelector('.fields'),overview=main.querySelector('.pantry-inventory');
 if(!overview)return;
 main.classList.add('kitchen-pantry-page');
 // The form is only there while somebody adds or changes something. Otherwise the page is the list.
 if(editor&&fields){
  const lookup=key=>fields.querySelector('[data-pantry-field="'+key+'"]')?.closest('label');
  const core=['name','quantity','unit','category','owner'].map(lookup).filter(Boolean);
  const stock=['minimum','warning','target','list_id'].map(lookup).filter(Boolean),extra=['location','storage','frozen_on','expiry','note'].map(lookup).filter(Boolean),auto=lookup('auto_restock');
  fields.classList.add('pantry-core-fields');
  const advanced=disclosure(p,'pantry-advanced',t('Bestandsregeln & weitere Details','Stock Rules & More Details'),[...stock,...extra,auto],!!p.pantryDraft?.id||!!p.pantryDraft?.auto_restock);
  if(advanced){
   advanced.classList.add('pantry-advanced');
   const group=(title,nodes)=>{const box=el(p,'div');box.className='pantry-field-group';box.append(el(p,'h3',title));const grid=el(p,'div');grid.className='fields pantry-advanced-fields';grid.append(...nodes.filter(Boolean));box.append(grid);return box};
   const rules=group(t('Bestandsregeln','Stock Rules'),stock);
   if(auto)rules.append(auto);
   advanced.append(rules,group(t('Lagerung & Notizen','Storage & Notes'),extra));
   fields.after(advanced);
   if(p.pantryDraft?.id&&record(p).disclosures['pantry-advanced']===undefined)advanced.open=true;
  }
  fields.append(...core);
 }
 if(editor&&!(p.data.pantry||[]).length)overview.hidden=true;
 const history=overview.nextElementSibling;
 if(history?.matches('section')&&history.querySelector('h2')){
  const h=history.querySelector('h2'),nodes=[...history.children].filter(n=>n!==h);
  const d=disclosure(p,'pantry-history',h.textContent,nodes);if(d){h.remove();history.classList.add('pantry-history')}
 }
 const layout=el(p,'div');layout.className='pantry-workspace';overview.before(layout);if(editor)layout.append(editor);layout.append(overview);
}
function shopping(p,t,main){
 if(p.tab!=='shopping'||p.shoppingSource!=='local'||p.data.preferences?.shopping_enabled===false||p.hasActiveEditor()||!p.data.access.actions?.includes('shopping_add_many')&&p.data.access.role!=='admin')return;
 const scope=JSON.stringify([p.hass.user.id,p.accessEpoch,p.kitchenListId()]);let state=batchStates.get(p);if(!state||state.scope!==scope){state={scope,text:'',open:false,error:''};batchStates.set(p,state)}
 const editor=main.querySelector('.shopping-quick');if(!editor)return;
 const details=el(p,'details');details.className='experience-shopping-batch';details.open=state.open;details.append(el(p,'summary',t('Mehrere Artikel hinzufügen','Add Multiple Items')),el(p,'small',t('Ein Artikel pro Zeile, z. B. Milch | 2 Liter','One item per line, e.g. Milk | 2 litres')));
 details.addEventListener('toggle',()=>{if(details.isConnected)state.open=details.open});
 const input=el(p,'textarea');input.rows=4;input.maxLength=12000;input.value=state.text;input.dataset.shoppingBatch='true';input.setAttribute('aria-label',t('Einkaufsartikel zeilenweise','Shopping items, one per line'));input.addEventListener('input',()=>{state.text=input.value;run.disabled=!state.text.trim()||p.busy});details.append(input);
 const run=btn(p,t('Artikel prüfen und hinzufügen','Review and Add Items'),async()=>{
  if(p.busy||p.activeDialog||p.hasActiveEditor()||!permitted(p))return;let rows;try{rows=shoppingBatch(state.text,p.kitchenListId())}catch{state.error=t('Bitte 1–50 gültige Artikel eingeben (Name max. 120, Menge max. 60 Zeichen).','Enter 1–50 valid items (name max. 120, quantity max. 60 characters).');p.render();return}
  const text=state.text;if(!await p.confirmDialog(t('Diese Artikel zur ausgewählten internen Einkaufsliste hinzufügen?','Add these items to the selected local list?')+'\n\n'+rows.map(x=>x.name+(x.quantity?' · '+x.quantity:'')).join('\n')))return;
  if(!permitted(p)||p.busy||p.tab!=='shopping'||p.shoppingSource!=='local'||p.hasActiveEditor()||batchStates.get(p)!==state||state.text!==text||scope!==JSON.stringify([p.hass.user.id,p.accessEpoch,p.kitchenListId()]))return;
  p.busy=true;p.error='';state.error='';p.render();try{p.data=await p.request('change',{action:'shopping_add_many',items:rows});state.text='';state.open=false;p.notice=t('Einkaufsliste aktualisiert.','Shopping list updated.')}catch{state.error=t('Artikel konnten nicht gespeichert werden. Bitte erneut versuchen.','Items could not be saved. Please try again.')}finally{p.busy=false;p.render()}
 },'active');run.dataset.shoppingBatchSubmit='true';run.disabled=p.busy||!state.text.trim();details.append(run);if(state.error){const message=el(p,'p',state.error);message.setAttribute('role','alert');details.append(message)}editor.append(details)
}

const CART_ICON='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11h10.2L20 7H6"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="16.5" cy="19.5" r="1.4"/></svg>';
// Opens the shopping list directly in shopping mode, for example from the start page.
function startShopping(p){
 if(!permitted(p)||p.busy||p.activeDialog||p.hasActiveEditor?.())return;
 // Take the list that has something open when the chosen one is empty.
 const open=(p.data.shopping||[]).filter(x=>!x.done).map(x=>x.list_id||''),now=p.kitchenListId();if(open.length&&!open.includes(now))p.kitchenList=open[0];
 p.shoppingSource='local';p.tab='shopping';record(p).shoppingFocus={scope:JSON.stringify([p.hass.user.id,p.accessEpoch,p.kitchenListId()]),on:true};p.render();
 const page=p.ownerDocument.scrollingElement;p.shadowRoot.querySelector('.shopping-mode-bar .experience-shopping-mode')?.focus({preventScroll:true});if(page)page.scrollTop=0;
}
// Presentation-only shopping mode; account and list changes clear it.
function shoppingFocus(p,t,main){
 const r=record(p);
 if(p.tab!=='shopping'||p.shoppingSource!=='local'){delete r.shoppingFocus;p.removeAttribute('data-shopping-mode');return}
 const intro=main.querySelector('.pageintro'),editor=main.querySelector('.shopping-quick');
 if(!intro||!editor){p.removeAttribute('data-shopping-mode');return}
 const scope=JSON.stringify([p.hass.user.id,p.accessEpoch,p.kitchenListId()]);
 if(r.shoppingFocus?.scope!==scope)r.shoppingFocus={scope,on:false};
 const state=r.shoppingFocus;
 if(p.kitchenProductDraft)state.on=false;
 const marker=p.ownerDocument.createComment('shopping editor position');editor.before(marker);const tools=new Map();const decorate=()=>{for(const row of main.querySelectorAll('.shopping-row')){const edit=row.querySelector('[data-action="shopping-edit"]'),remove=row.querySelector('[data-action="shopping-delete"]');if(!edit&&!remove)continue;const actions=el(p,'details');actions.className='focused-row-actions';const trigger=el(p,'summary','…');trigger.setAttribute('aria-label',t('Artikelaktionen','Item Actions'));actions.append(trigger);const body=el(p,'div');body.className='focused-row-menu';(edit||remove).before(actions);const grip=row.querySelector('.market-grip');if(grip){const change=btn(p,t('Supermarkt wechseln','Change Supermarket'),()=>grip.click());change.dataset.lookMarket='';change.dataset.menuIcon='move';body.append(change)}for(const [node,text] of [[edit,t('Bearbeiten','Edit')],[remove,t('Löschen','Delete')]]){if(!node)continue;const label=el(p,'span',text);label.className='ah-menu-label';node.append(label);body.append(node)}actions.append(body);tools.set(row,{actions,edit,remove})}};const restore=()=>{for(const {actions,edit,remove} of tools.values()){if(!actions.isConnected)continue;for(const node of [edit,remove].filter(Boolean)){node.querySelector('.ah-menu-label')?.remove();actions.before(node)}actions.remove()}tools.clear()};
 const toggle=btn(p,t('Einkaufsmodus','Shopping Mode'),()=>{
  if(!permitted(p)||p.busy||p.activeDialog||p.kitchenProductDraft||record(p).shoppingFocus!==state||p.tab!=='shopping'||p.shoppingSource!=='local'||scope!==JSON.stringify([p.hass.user.id,p.accessEpoch,p.kitchenListId()]))return;
  state.on=!state.on;sync();toggle.focus({preventScroll:true});if(state.on)banner.scrollIntoView?.({block:'start'});
 });
 toggle.className='experience-shopping-mode';toggle.dataset.shoppingFocus='true';
 const banner=el(p,'div');banner.className='shopping-mode-bar';banner.setAttribute('role','region');banner.setAttribute('aria-label',t('Einkaufsmodus','Shopping Mode'));
 const items=p.shoppingItems().filter(x=>(x.list_id||'')===p.kitchenListId()),cart=items.filter(x=>x.done).length;
 const label=el(p,'div');label.className='shopping-mode-text';const lists=p.data.shopping_lists||[],listName=lists.length?(lists.find(x=>x.id===p.kitchenListId())?.name||t('Standardliste','Default List')):'';const title=el(p,'strong',listName||t('Einkaufen','Shopping'));if(listName)title.dataset.noI18n='';label.append(title,el(p,'span',cart+' / '+items.length+' '+t('im Einkaufswagen','in cart')));
 const meter=el(p,'progress');meter.max=Math.max(1,items.length);meter.value=cart;meter.setAttribute('aria-label',t('Im Einkaufswagen','In Cart'));
 const icon=el(p,'span');icon.className='shopping-mode-icon';icon.setAttribute('aria-hidden','true');icon.innerHTML=CART_ICON;
 banner.append(icon,label);main.prepend(banner);
 // Only shopping: what is still open, the cart folded away, and one line for something that comes to mind.
 const cartGroup=main.querySelector('.shopping-completed-stack'),fold=btn(p,'',()=>{state.cart=!state.cart;sync()});fold.className='shopping-cart-fold';fold.dataset.shoppingCart='';fold.append(el(p,'span',t('Im Einkaufswagen','In Cart')),el(p,'b',String(cart)));cartGroup?.prepend(fold);
 const more=btn(p,t('Artikel ergänzen','Add an Item'),()=>{state.add=!state.add;sync();if(state.add)editor.querySelector('[data-shopping-field="name"]')?.focus({preventScroll:false})});more.className='shopping-more';more.dataset.shoppingMore='';
 const over=el(p,'div');over.className='shopping-all-in';over.append(el(p,'strong',t('Alles im Wagen','Everything Is in the Cart')),el(p,'p',t('Auf dieser Liste ist nichts mehr offen.','Nothing is left on this list.')));const close=btn(p,t('Einkauf beenden','Finish Shopping'),()=>toggle.click(),'active');over.append(close);
 const list=main.querySelector('.shopping-list-content');list?.prepend(over);
 const sync=()=>{p.toggleAttribute('data-shopping-mode',state.on);main.toggleAttribute('data-cart-open',!!state.cart);fold.setAttribute('aria-expanded',String(!!state.cart));fold.hidden=!state.on||!cart;over.hidden=!state.on||!items.length||cart<items.length;more.hidden=!state.on;const wanted=state.add||!!p.shoppingDraft?.id||!!p.shoppingDraft?.name;more.setAttribute('aria-expanded',String(!!wanted));main.toggleAttribute('data-add-closed',state.on&&!wanted);main.classList.toggle('experience-shopping-focus',state.on);banner.hidden=!state.on;editor.toggleAttribute('data-editing',!!p.shoppingDraft?.id);const focused=p.shadowRoot.activeElement,focus=focused&&editor.contains(focused)?p.captureFocus?.():null;if((state.on||p.getAttribute('data-look')==='new')&&!tools.size)decorate();if(state.on){const budget=main.querySelector(':scope>.shopping-budget');if(budget){if(budget.previousElementSibling!==editor)budget.before(editor)}else if(editor!==main.lastElementChild)main.append(editor);if(more.nextElementSibling!==editor)editor.before(more)}else{if(tools.size&&p.getAttribute('data-look')!=='new')restore();if(marker.nextSibling!==editor)marker.after(editor)}if(focus)p.restoreFocus?.(focus);toggle.setAttribute('aria-pressed',String(state.on));toggle.innerHTML=state.on?'':CART_ICON;toggle.append(el(p,'span',state.on?t('Beenden','Finish'):t('Einkauf starten','Start Shopping')));if(state.on)banner.append(toggle,meter);else (main.querySelector('.shopping-workflow-toolbar')||intro).append(toggle);toggle.setAttribute('aria-label',state.on?t('Einkaufsmodus beenden','Exit Shopping Mode'):t('Einkaufsmodus starten','Start Shopping Mode'))};
 toggle.disabled=p.busy||!!p.kitchenProductDraft;sync();
}

function localizedFileControls(p,t,root){
 for(const input of root.querySelectorAll('input[type=file]')){
  if(input.closest('.localized-file-control')||!input.parentElement?.matches('label.recipe-import'))continue;
  const label=input.parentElement,caption=label.querySelector('span')?.textContent||t('Datei auswählen','Choose File');
  const wrap=el(p,'span');wrap.className='localized-file-control';
  const trigger=el(p,'span',caption);trigger.className='localized-file-trigger';
  const selected=el(p,'span',input.files?.[0]?.name||t('Keine Datei ausgewählt','No file selected'));selected.className='localized-file-name';selected.setAttribute('aria-live','polite');wrap.toggleAttribute('data-chosen',!!input.files?.length);
  const existing=label.querySelector(':scope > span');if(existing)existing.hidden=true;
  input.setAttribute('aria-label',caption);input.before(wrap);wrap.append(input,trigger,selected);
  input.addEventListener('change',()=>{wrap.toggleAttribute('data-chosen',!!input.files?.length);selected.textContent=input.files?.[0]?.name||t('Keine Datei ausgewählt','No file selected')});
 }
}
function recipeImportDialog(p,t,main){
 if(p.tab!=='recipes'||p.recipeEditing||p.importResume||p.importProgress!==null)return;
 const card=main.querySelector('.recipe-import-card'),trigger=card?.querySelector('summary');if(!trigger)return;localizedFileControls(p,t,card);
 const dialog=el(p,'dialog');if(typeof dialog.showModal!=='function')return;
 dialog.className='experience-import-dialog';dialog.setAttribute('aria-label',t('Rezept importieren','Import Recipe'));
 const close=()=>dialog.close();const head=el(p,'div');head.className='head';const heading=el(p,'h2',t('Rezept importieren','Import Recipe'));
 // The heading takes the first focus, so no button starts with a focus ring on touch screens.
 heading.tabIndex=-1;heading.autofocus=true;head.append(heading,btn(p,t('Schließen','Close'),close));dialog.append(head);
 const body=el(p,'div');body.className='experience-import-body';dialog.append(body);
 dialog.addEventListener('close',()=>{if(!card.isConnected)return;while(body.firstChild)card.append(body.firstChild);trigger.setAttribute('aria-expanded','false');dialog.remove();trigger.focus({preventScroll:true})});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const a=dialog.getBoundingClientRect();if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)close()}});
 trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');trigger.addEventListener('click',e=>{if(p.busy||p.activeDialog||dialog.open)return;e.preventDefault();const children=[...card.children].filter(x=>x!==trigger);for(const item of children)body.append(item);card.open=false;p.shadowRoot.append(dialog);try{dialog.showModal();trigger.setAttribute('aria-expanded','true')}catch{while(body.firstChild)card.append(body.firstChild);dialog.remove();card.open=true}});
}
function weekCopyUI(p,t,main){
 const target=main.querySelector('.meal-templates');if(p.tab!=='meals'||!target||p.mealDraft||!p.data.access?.actions?.includes('template_copy_previous'))return;
 const week=p.mealWeek||(p.mealDefaultWeek?.()||p.data.week),rev=p.data.revision,scope=p.platformClient.requestScope(),r=record(p),key=JSON.stringify([week,rev,scope]);
 const valid=()=>permitted(p)&&p.tab==='meals'&&(p.mealWeek||(p.mealDefaultWeek?.()||p.data.week))===week&&p.data.revision===rev&&p.platformClient.requestScope()===scope;
 const box=el(p,'div');box.className='meal-impact-preview';
 const preview=btn(p,t('Vorwoche übernehmen · Vorschau','Copy Previous Week · Preview'),async()=>{
  if(p.busy||!valid())return;preview.disabled=true;
  try{const v=await p.request('meal_read',{action:'preview_copy_previous',week});if(valid()&&v.revision===rev){r.weekCopy={key,v};p.render()}}
  catch{if(valid()){r.weekCopy={key,error:true};p.render()}}finally{if(preview.isConnected)preview.disabled=false}
 });box.append(preview);
 if(r.weekCopy?.key===key){const {v,error}=r.weekCopy;if(error)box.append(el(p,'small',t('Vorschau nicht verfügbar.','Preview unavailable.')));
  if(v){box.append(el(p,'p',String(v.items.length)+' '+t('freie Mahlzeiten · übersprungen: ','free meals · skipped: ')+String(v.skipped)));
   for(const item of v.items)box.append(el(p,'small',item.date+' · '+item.slot+' · '+item.title));
   if(v.items.length)box.append(btn(p,t('Freie Plätze übernehmen','Copy into Free Slots'),async()=>{if(!valid()||p.busy||p.mealDraft)return;r.weekCopy=null;await p.kitchenWrite('template_copy_previous',{week,revision:rev,confirmation:'COPY'})}));
  }
 }
 target.append(box);
}
function mealImpactUI(p,t,main){
 const d=p.mealDraft;if(p.tab!=='meals'||!d||d.generated_recipe||(!d.id&&!d.recipe_id)||!p.ingredientEnabled?.()||p.data.preferences?.shopping_enabled===false||p.data.access?.actions?.includes(d.id?'meal_edit':'meal_add')!==true)return;
 const target=main.querySelector('.meal-editor-actions');if(!target)return;
 const r=record(p),initialKey=JSON.stringify([p.data.revision,d]);if(r.mealImpact?.key!==initialKey)r.mealImpact=null;
 const box=el(p,'div');box.className='meal-impact-preview';const request=btn(p,t('Auswirkungen auf Einkauf prüfen','Review Shopping Impact'),async()=>{
  if(p.busy||p.activeDialog||p.mealDraft!==d)return;const scope=p.platformClient.requestScope(),revision=p.data.revision,week=p.mealWeek||(p.mealDefaultWeek?.()||p.data.week),key=JSON.stringify([p.data.revision,d]);
  request.disabled=true;
  try{const changes={...d,action:d.id?'meal_edit':'meal_add'};const result=await p.request('meal_read',{action:'preview_edit',week,changes});
   if(!permitted(p)||p.tab!=='meals'||p.mealDraft!==d||p.platformClient.requestScope()!==scope||JSON.stringify([p.data.revision,d])!==key||result?.revision!==revision)return;
   r.mealImpact={key,result};p.render()
  }catch{if(permitted(p)&&p.mealDraft===d&&JSON.stringify([p.data.revision,d])===key){r.mealImpact={key,error:true};p.render()}}
  finally{if(request.isConnected)request.disabled=false}
 });box.append(request);
 const state=r.mealImpact;
 if(state?.error)box.append(el(p,'small',t('Vorschau nicht verfügbar. Bitte Eingaben prüfen.','Preview unavailable. Check your inputs.')));
 if(state?.result){const v=state.result;box.append(el(p,'strong',t('Vorschau · noch nichts geändert','Preview · nothing changed')));
  for(const x of v.ingredients||[]){const row=el(p,'p',String(x.name)+' · '+String(x.before)+' → '+String(x.after)+' '+String(x.unit)+(x.review?' · '+t('Manuell prüfen','Review manually'):''));box.append(row)}
  if(!v.ingredients?.length)box.append(el(p,'small',t('Keine berechenbare Mengenänderung.','No calculated quantity change.')));
  for(const item of v.manual_items||[])box.append(el(p,'p',String(item.recipe)+' · '+String(item.line)+' · '+t('Manuell prüfen','Review manually')));for(const title of v.missing_recipes||[])box.append(el(p,'p',title+' · '+t('Rezept fehlt','Recipe missing')));
  if(v.ingredient_count>v.ingredients?.length||v.manual)box.append(el(p,'small',t('Weitere oder uneindeutige Positionen bitte separat prüfen.','Review additional or ambiguous items separately.')));
  box.append(el(p,'small',''));
 }
 target.before(box);
 const editor=target.closest('.meal-editor');
 const invalidate=()=>{r.mealImpact=null;for(const child of [...box.children])if(child!==request)child.remove();if(!box.querySelector('small'))box.append(el(p,'small',t('Eingaben geändert. Vorschau erneut prüfen.','Inputs changed. Review preview again.')))};
 if(editor){editor.addEventListener('input',invalidate);editor.addEventListener('change',invalidate)}
}
function kitchenJourney(p,t,main){
 const available=new Map(p.navigationGroups().flatMap(g=>g[3]));if(p.busy||p.hasActiveEditor?.()||p.recipeCooking)return;
 const from=p.tab;
 const navigate=key=>{if(permitted(p)&&p.tab===from&&!p.busy&&!p.activeDialog&&!p.hasActiveEditor?.()&&!p.recipeCooking&&new Map(p.navigationGroups().flatMap(g=>g[3])).has(key))go(p,key)};
 const link=(key,label)=>{const b=btn(p,label,()=>navigate(key));b.dataset.kitchenNext=key;return b};
 if(p.tab==='meals'){
  const panel=main.querySelector('.ingredient-panel');if(!panel)return;
  const actions=el(p,'div');actions.className='experience-journey';
  if(available.has('recipes'))actions.append(link('recipes',t('Rezepte öffnen','Open Recipes')));
  if(available.has('pantry'))actions.append(link('pantry',t('Vorräte prüfen','Check Pantry')));
  if(available.has('shopping')&&p.ingredientReport){const open=btn(p,t('Gewählte Einkaufsliste öffnen','Open Selected Shopping List'),()=>{if(!permitted(p)||p.busy||p.hasActiveEditor?.()||p.tab!=='meals')return;const id=p.kitchenIngredientList??p.kitchenListId();p.kitchenList=(p.data.shopping_lists||[]).some(x=>x.id===id)?id:'';p.shoppingDraft=p.blankShopping();go(p,'shopping')});open.dataset.experienceJourney='shopping';actions.append(open)}
  if(actions.children.length)panel.append(actions);
 }else if(p.tab==='recipes'&&p.recipeCurrent?.()&&available.has('meals')){
  const actions=el(p,'div');actions.className='experience-journey';const open=btn(p,t('Zum Essensplan','Open Meal Plan'),()=>{if(!permitted(p)||p.busy||p.hasActiveEditor?.()||p.tab!=='recipes'||p.recipeCooking)return;go(p,'meals')});open.dataset.intelligentJourney='meals';actions.append(open);main.append(actions);
 }else if(p.tab==='shopping'){
  const actions=el(p,'div');actions.className='experience-journey';actions.setAttribute('role','group');actions.setAttribute('aria-label',t('Nächste Schritte in der Küche','Next Steps in the Kitchen'));
  if(available.has('pantry'))actions.append(link('pantry',t('Vorräte aktualisieren','Update Pantry')));
  if(available.has('meals'))actions.append(link('meals',t('Essensplan öffnen','Open Meal Plan')));
  if(actions.children.length){const follow=el(p,'section');follow.className='kitchen-followup';follow.append(el(p,'h2',t('Nach dem Einkauf','After Shopping')),actions);main.append(follow)}
 }
}
// Keep recipe discovery above administrative tools; active bulk editing stays next to the list.
function recipeLibraryLayout(p,t,main){
 if(p.tab!=='recipes'||p.recipeEditing||p.recipeCooking||p.recipeCurrent?.())return;
 const list=main.querySelector('[data-recipe-list]');if(!list||list.dataset.libraryLayout)return;
 const parent=list.parentElement;if(!parent)return;
 const stats=parent.querySelector(':scope > .kitchen-statistics'),books=parent.querySelector(':scope > .kitchen-recipe-collections'),bulk=parent.querySelector(':scope > .kitchen-recipe-bulk'),foods=parent.querySelector(':scope > .kitchen-food-catalog');
 const selecting=!!bulk?.querySelector('[data-action="recipe-bulk-save"]');
 const items=[stats,books,selecting?null:bulk,foods].filter(Boolean);if(!items.length)return;
 const tools=el(p,'div');tools.className='recipe-library-management';
 tools.append(el(p,'h3',t('Rezeptverwaltung','Recipe Management')),...items);list.after(tools);
 list.dataset.libraryLayout='true';
}
function kitchenWideLayout(p,t,main){
 const ai=main.querySelector('.alltagshub-ai');const prepareAI=()=>{if(ai)ai.classList.add('kitchen-ai-card')};
 if(p.tab==='recipes'&&!p.recipeCooking&&!p.recipeEditing&&p.recipeCurrent?.()){
  const article=main.querySelector('.recipe-detail:not(.cook-mode)'),toolbar=main.querySelector('.recipe-toolbar');if(!article||!toolbar)return;
  main.classList.add('kitchen-recipe-detail-page');
  const menu=toolbar.querySelector('.recipe-tools');if(menu){const actions=el(p,'div');actions.className='recipe-toolbar-actions';menu.before(actions);actions.append(menu)}
  prepareAI(t('Rezeptideen mit KI','Recipe Ideas with AI'),t('Lass dir eine Alternative vorschlagen oder strukturiere einen eigenen Rezepttext. Du entscheidest, was du übernimmst.','Ask for an alternative or structure your own recipe text. You decide what to adopt.'));
  const follow=main.querySelector('.experience-journey');
  if(ai||follow){const extras=el(p,'div');extras.className='recipe-detail-extras';article.after(extras);if(ai)extras.append(ai);if(follow)extras.append(follow)}
 }
 if(p.tab==='meals'){
  const grid=main.querySelector('.meal-grid'),week=main.querySelector('.calendar'),ingredients=main.querySelector('.ingredient-panel'),templates=main.querySelector('.meal-templates');if(!grid||!week)return;
  main.classList.add('kitchen-meal-page');
  const editor=main.querySelector('.meal-editor');if(editor){week.after(editor)}
  const layout=el(p,'div'),primary=el(p,'div'),side=el(p,'aside');layout.className='meal-workspace';primary.className='meal-workspace-main';side.className='meal-workspace-side';side.setAttribute('aria-label',t('Planungshilfen','Planning Tools'));
  grid.before(layout);layout.append(primary,side);
  const title=el(p,'h2',t('Deine Woche','Your Week'));title.className='meal-workspace-title';primary.append(title,grid);
  for(const slot of grid.querySelectorAll('[data-meal-people]')){
   const ids=key=>(slot.dataset[key]||'').split(',').filter(Boolean);
   for(const [key,text] of [['mealCook',t('Kocht','Cooking')],['mealPeople',t('Isst mit','Eating')]]){
    const stack=personStack(p,ids(key),text);if(!stack)continue;
    const part=el(p,'span'),caption=el(p,'span',text);part.className='meal-people-part';caption.setAttribute('aria-hidden','true');part.append(caption,stack);slot.append(part);
   }
  }
  // A day without any meal is one row with a field for each meal. The full name stays for screen readers.
  for(const day of grid.querySelectorAll('.meal-day-slots')){
   const adds=[...day.children];if(adds.length<2||adds.length>3||!adds.every(x=>x.matches('.meal-slot-add')))continue;
   day.classList.add('meal-day-empty');day.dataset.fields=String(adds.length);
   for(const b of adds){const short={breakfast:t('Frühstück','Breakfast'),lunch:t('Mittag','Lunch'),dinner:t('Abend','Dinner')}[b.dataset.mealDropSlot];if(short)b.textContent='+ '+short}
  }
  if(ingredients)side.append(ingredients);if(templates)side.append(templates);
  prepareAI(t('Essensideen mit KI','Meal Ideas with AI'),t('Hole dir Vorschläge für Mahlzeiten. Prüfe die Ergebnisse, bevor du sie einplanst.','Get meal suggestions. Review the results before planning them.'));
  if(ai)side.append(ai);if(!side.children.length)side.hidden=true;
  // The week itself comes first. The suggestion form follows and stays one tap away.
  const suggest=main.querySelector('.weekly-suggestions'),tools=main.querySelector('.meal-view-tools');
  if(suggest){
   layout.after(suggest);
   const jump=btn(p,t('Woche vorschlagen','Suggest Week'),()=>{suggest.scrollIntoView({block:'start'});suggest.querySelector('select,input,button')?.focus({preventScroll:true})});
   jump.dataset.mealSuggestJump='true';tools?.append(jump);
  }
 }
}
function deviceLayout(p,t,main){
 const section=main.querySelector('.device-settings');if(!section)return;
 const rows=[...section.querySelectorAll(':scope > .device-order')];const title=section.querySelector(':scope > h3:not([class])');const mobile=section.querySelector(':scope > .mobile-options');
 const shortcuts=disclosure(p,'device-shortcuts',t('Schnellnavigation anpassen','Customize Shortcuts'),[title,...rows]);if(shortcuts){shortcuts.dataset.experienceSettings='shortcuts';if(title)title.hidden=true}
 const phone=disclosure(p,'device-phone',t('Smartphone & Wandtablet','Phone & Wall Tablet'),[mobile]);if(phone)phone.dataset.experienceSettings='phone';
 const actions=section.querySelector(':scope > .device-tools');if(actions)section.append(actions);
 section.classList.add('experience-device-settings');
}
function familyLayout(p,t,main){
 if(!['family','finance'].includes(p.tab)||p.privateDraft||p.privatePending||!p.privateRecord)return;
 const selector=main.querySelector('[data-private-select]'),actions=main.querySelector('.private-actions'),profile=selector?.closest('section')||actions?.closest('section');if(!profile)return;
 const nodes=[...profile.children].filter(x=>x===actions||x.matches('details.points-help, label.checkline, small'));
 const family=p.tab==='family',admin=disclosure(p,family?'family-admin':'finance-admin',family?t('Profil & Datenschutz','Profile & Privacy'):t('Finanzbuch verwalten & sichern','Manage and Back Up Ledger'),nodes);if(admin){admin.classList.add(family?'experience-family-admin':'private-management');profile.append(admin)}
}
// Keep financial filters and book administration secondary to the monthly overview.
function financeOverviewLayout(p,t,main){
 if(p.tab!=='finance'||p.privateDraft||p.privatePending||!p.privateRecord||p.demoActive)return;
 const ledger=main.querySelector('[data-page-section="finance-ledger"]'),overview=main.querySelector('[data-page-section="finance-overview"]');
 if(!ledger||!overview)return;
 const filter=ledger.querySelector('.private-filter');
 if(filter&&!filter.closest('[data-experience-disclosure="finance-filters"]')){
  const count=Number(!!p.privateQuery)+Number(!!p.privateDirection)+Number(!!p.privateStatus);
  const title=t('Buchungen filtern','Filter Bookings')+(count?' · '+count:'');
  const box=disclosure(p,'finance-filters',title,[filter],count>0);if(box){box.classList.add('finance-filter-disclosure');if(count)box.open=true}
 }
 const metrics=overview.querySelector('.private-metrics');
 if(metrics&&metrics.children.length===4){metrics.classList.add('finance-month-metrics');metrics.children[2].classList.add('finance-booked-balance');metrics.children[3].classList.add('finance-planned-balance')}
 const duplicate=ledger.querySelector('[data-action="private-new-entry"]'),top=main.querySelector('[data-action="private-new-entry"][data-id="top"]');
 if(duplicate&&top){duplicate.classList.remove('active');duplicate.classList.add('finance-secondary-add')}
}
function switchProfile(p,id){const select=p.shadowRoot.querySelector('[data-private-select]');if(!select||p.privateDraft||p.privatePending||!p.privateItems?.some(x=>x.id===id))return;select.value=id;select.dispatchEvent(new Event('change',{bubbles:true,composed:true}))}
function family(p,t,main){
 if(p.tab!=='family'||p.privateDraft||p.privatePending||!p.privateEnabled?.()||!p.privateItems?.length||p.privateItems.length>8)return;
 const section=el(p,'section');section.className='experience-family';section.append(el(p,'h2',t('Deine Familienbereiche','Your Family Spaces')),el(p,'small',''));
 const grid=el(p,'div');grid.className='experience-profile-list';
 for(const x of p.privateItems){const b=btn(p,'',()=>switchProfile(p,x.id));b.dataset.experienceProfile=x.id;b.setAttribute('aria-pressed',String(p.privateId===x.id));const initials=el(p,'span',String(x.name||'?').trim().split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]||'').join('').toUpperCase());initials.className='experience-avatar';initials.setAttribute('aria-hidden','true');petFace(p,initials,x);const copy=el(p,'span');copy.append(el(p,'strong',x.name),el(p,'small',p.privateProfileName(x.profile_type)));b.append(initials,copy,el(p,'span',p.privateId===x.id?'✓':'›'));grid.append(b)}section.append(grid);
 const select=main.querySelector('[data-private-select]');if(select){const label=select.closest('label');if(label){const current=p.privateItems.find(x=>x.id===p.privateId);label.hidden=true;label.after(grid);const compact=disclosure(p,'family-profiles',current?t('Profil wechseln: ','Switch profile: ')+current.name:t('Profil auswählen','Select Profile'),[grid],!current);if(compact){compact.classList.add('experience-family-profiles');if(current){const badge=el(p,'span',String(current.name||'?').trim().split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]||'').join('').toUpperCase());badge.className='experience-avatar';badge.setAttribute('aria-hidden','true');petFace(p,badge,current);compact.querySelector('summary')?.prepend(badge);}for(const b of grid.querySelectorAll('button'))b.addEventListener('click',()=>{compact.open=false;record(p).disclosures['family-profiles']=false},true)}return}}const intro=main.querySelector('.pageintro');if(intro)intro.after(section)
}
export function familyAgenda(record,today,timeZone){
 const days=new Map();const start=Date.parse(today+'T00:00:00Z');if(!Number.isFinite(start))return [];
 const cutoff=new Date(start+7*86400000).toISOString().slice(0,10);
 for(const e of record?.week_agenda??record?.upcoming??[]){const value=String(e.occurrence||e.start||'');let day=value.slice(0,10);if(timeZone&&value.includes('T')&&Number.isFinite(Date.parse(value))){try{const parts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value));const get=k=>parts.find(x=>x.type===k)?.value;day=get('year')+'-'+get('month')+'-'+get('day')}catch{}}if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<today||day>=cutoff)continue;
  if(!days.has(day))days.set(day,[]);const rows=days.get(day);if(!rows.some(x=>x.id===e.id&&x.occurrence===e.occurrence))rows.push(e)}
 return [...days].sort(([a],[b])=>a.localeCompare(b)).map(([day,rows])=>({day,rows:rows.sort((a,b)=>String(a.occurrence||a.start).localeCompare(String(b.occurrence||b.start)))}));
}
const familyCalendarKinds=new Set(['family_event','appointment','school_event','parent_meeting','exam','caregiver','handover','care_appointment','lesson','regular_activity','holiday_care','absence']);
export function householdAgenda(profiles,today,timeZone){
 const result=[];
 for(const profile of profiles||[]){if(!profile||profile.profile_type==='personal'||!profile.id)continue;for(const {day,rows} of familyAgenda(profile,today,timeZone))for(const e of rows)if(familyCalendarKinds.has(e.kind))result.push({day,id:e.id,profileId:profile.id,profileName:String(profile.name||''),title:String(e.title||''),kind:e.kind,occurrence:e.occurrence||e.start})}
 return result.sort((a,b)=>a.day.localeCompare(b.day)||String(a.occurrence).localeCompare(String(b.occurrence))||a.profileName.localeCompare(b.profileName)).slice(0,40);
}
function sharedFamilyScope(p){
 if(!permitted(p)||p.ownerDocument.hidden||p.tab!=='family'||p.privateDraft||p.privatePending||!p.privateEnabled?.()||['tablet','kiosk'].includes(p.getAttribute('data-device-mode')))return '';
 const ids=(p.privateItems||[]).filter(x=>x.profile_type!=='personal').map(x=>x.id).sort();
 return ids.length?JSON.stringify([p.platformClient.requestScope(),p.token||'',ids]):'';
}
async function loadFamilyOverview(p,t,state){
 const key=sharedFamilyScope(p);if(!key||p.busy||p.activeDialog||state.busy)return;
 state.busy=true;state.error='';state.rows=null;p.render();
 try{
  const valid=()=>sharedFamilyScope(p)===key&&record(p).familyOverview===state;
  const response=await p.request('private',{module:'family',action:'agenda'});if(!valid())return;
  const after=await p.request('private',{module:'family',action:'list'});if(!valid())return;
  const ids=new Set((after||[]).filter(x=>x.profile_type!=='personal').map(x=>x.id));
  if(!Array.isArray(response?.items)||response.items.some(x=>!ids.has(x.profileId)))throw Error('Access changed');
  if(response.availability!==undefined&&(!Array.isArray(response.availability)||response.availability.some(x=>!ids.has(x.profileId))))throw Error('Access changed');
  state.rows=response.items;state.loaded=response.loaded;state.availability=response.availability||[];
 }catch{if(sharedFamilyScope(p)===key&&record(p).familyOverview===state)state.error=t('Übersicht konnte nicht sicher geladen werden. Bitte aktualisieren.','Could not safely load the overview. Refresh and retry.')}
 finally{state.busy=false;if(sharedFamilyScope(p)===key&&record(p).familyOverview===state)p.render()}
}
function familyOverviewUI(p,t,section){
 const key=sharedFamilyScope(p);if(!key)return;
 const r=record(p);let state=r.familyOverview;if(!state||state.scope!==key){state={scope:key,busy:false,error:'',rows:null,loaded:0};r.familyOverview=state}
 const box=el(p,'details');box.className='experience-family-overview';box.open=!!(state.rows||state.busy||state.error);box.append(el(p,'summary',t('Weitere freigegebene Familienprofile','Other Shared Family Profiles')));
 const head=el(p,'div');head.className='head';head.append(el(p,'h3',t('Gemeinsame Termine','Shared Appointments')));const load=btn(p,state.busy?t('Laden …','Loading …'):t('Freigegebene Profile anzeigen','Show Authorized Profiles'),()=>loadFamilyOverview(p,t,state));load.dataset.familyOverviewLoad='true';load.disabled=state.busy||p.busy;head.append(load);box.append(head);
 if(state.error){const err=el(p,'p',state.error);err.setAttribute('role','alert');box.append(err)}
 if(state.rows&&state.availability?.length){const availability=el(p,'section');availability.dataset.familyAvailability='true';availability.append(el(p,'h3',t('Verfügbarkeit · nächste 7 Tage','Availability · Next 7 Days')),el(p,'small',t('Nur hinterlegte Termine und Abwesenheiten in den freigegebenen Profilen. Ohne Eintrag ist die Verfügbarkeit unbekannt. Ferienpausen sind hier nicht abgeglichen.','Only recorded appointments and absences in authorized profiles. No entry means availability is unknown. School holiday pauses are not reconciled here.')));
 for(const profile of state.availability){const card=el(p,'article');card.className='shared-family-column';card.append(el(p,'h4',profile.profileName));for(const d of profile.days||[]){const item=el(p,'div');item.className='experience-family-event';item.append(el(p,'strong',displayDate(d.date)),el(p,'small',d.away?t('Abwesenheit eingetragen','Absence recorded'):d.scheduled?d.scheduled+' '+t('Termin(e) eingetragen','appointment(s) recorded'):t('Keine Termine erfasst','No appointments recorded')));if(d.holiday_uncertain)item.append(el(p,'small',t('Ferienstatus prüfen','Check school holiday status')));card.append(item)}availability.append(card)}box.append(availability)}
 if(state.rows){box.append(el(p,'small',state.loaded+' '+t('Profile geladen · Vorschau, nicht vollständig','profiles loaded · preview, not exhaustive')));schoolBreakNotice(p,t,box,state.rows);const groups=new Map();for(const row of state.rows){if(!groups.has(row.profileId))groups.set(row.profileId,[]);groups.get(row.profileId).push(row)}const columns=el(p,'div');columns.className='shared-family-columns';for(const rows of groups.values()){const column=el(p,'article');column.className='shared-family-column';column.append(el(p,'h3',String(rows[0].profileName||'')));for(const row of rows){const item=el(p,'div');item.className='experience-family-event';item.append(el(p,'strong',row.title||p.privateKindName(row.kind)),el(p,'small',p.privateTime(row.occurrence)));const status=lessonStatus(p,row,row.day),label=schoolBreakLabel(p,t,row,row.day);if(label){item.dataset.schoolBreakStatus=status;item.append(el(p,'small',label))}if(row.kind==='absence'&&row.end)item.append(el(p,'small',t('Abwesend bis ','Away until ')+p.privateTime(row.end)));column.append(item)}columns.append(column)}box.append(columns);if(!state.rows.length)box.append(el(p,'p',t('Keine Termine in der Vorschau.','No appointments in this preview.')));box.append(btn(p,t('Übersicht schließen','Close Overview'),()=>{state.rows=null;state.error='';p.render()}))}
 section.append(box);
}
// Explicit per-lesson break option, using the existing account-local regional consent.
export function schoolBreakStatus(event,day,period){
 if(event?.kind==='lesson'&&event.manually_cancelled===true)return 'cancelled';
 if(event?.kind!=='lesson'||event.school_break_pause!==true)return 'not_applicable';
 if(!period||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<period.start||day>=period.end||!Array.isArray(period.rows))return 'unknown';
 return period.rows.some(row=>row.kind==='break'&&row.start<=day&&day<row.end)?'paused':'scheduled';
}
function schoolBreakScope(p){
 if(!permitted(p)||p.tab!=='family'||p.ownerDocument.hidden||p.privateDraft||p.privatePending||p.activeDialog||!p.privateEnabled?.()||['tablet','kiosk'].includes(p.getAttribute('data-device-mode')))return null;
 const r=p.privateRecord;if(!r||r.id!==p.privateId||!p.privateItems?.some(x=>x.id===r.id))return null;
 const user=p.hass.user.id,opt=readRegionalOptions(p),today=p.data.today;
 if(!opt.school||!/^\d{4}-\d{2}-\d{2}$/.test(today)||!Number.isFinite(Date.parse(today+'T00:00:00Z')))return null;
 const end=new Date(Date.parse(today+'T00:00:00Z')+7*86400000).toISOString().slice(0,10);
 return {key:JSON.stringify([p.platformClient.requestScope(),user,p.accessEpoch,opt.region,today]),region:opt.region,today,end};
}
function schoolBreakState(p){
 const scope=schoolBreakScope(p),r=record(p);
 if(!scope){delete r.schoolBreak;return null}
 if(r.schoolBreak?.key!==scope.key)r.schoolBreak={...scope,phase:'idle',expires:0,period:null};
 return r.schoolBreak;
}
function schoolBreakPeriod(p){
 const s=schoolBreakState(p);return s&&p.platformClient.isOnline()&&s.phase==='ready'&&s.expires>Date.now()?s.period:null;
}
function lessonStatus(p,event,day){
 return schoolBreakStatus(event,day||calendarLocalDate(event?.occurrence||event?.start,p.hass?.config?.time_zone||'UTC'),event?.kind==='lesson'&&event.school_break_pause===true?schoolBreakPeriod(p):null);
}
function schoolBreakLabel(p,t,event,day){
 const status=lessonStatus(p,event,day);
 return status==='cancelled'?t('Entfällt · einzeln abgesagt','Cancelled · individual cancellation'):status==='paused'?t('Entfällt · Schulferien','Cancelled · school holidays'):status==='unknown'?t('Ferienstatus offen','School break status unknown'):'';
}
async function loadSchoolBreak(p,s){
 const valid=()=>p.isConnected&&schoolBreakScope(p)?.key===s.key&&record(p).schoolBreak===s&&p.platformClient.isOnline();
 if(!valid()||p.busy||s.phase==='loading'||s.expires>Date.now())return;
 s.phase='loading';s.period=null;
 try{
  const result=await p.request('calendar_read',{mode:'regional_holidays',period:'next7',kind:'school',region:s.region,week:s.today,consent:true});
  if(!valid())return;
  if(result?.week!==s.today||result?.region!==s.region||result?.kind!=='school'||!Array.isArray(result.events)||result.events.length>300||result.events.some(x=>x?.kind!=='break'||!/^\d{4}-\d{2}-\d{2}$/.test(x.start)||!/^\d{4}-\d{2}-\d{2}$/.test(x.end)||!Number.isFinite(Date.parse(x.start))||!Number.isFinite(Date.parse(x.end))||x.start>=x.end))throw Error('Invalid school break response');
  s.period={start:s.today,end:s.end,rows:result.events};s.phase='ready';s.expires=Date.now()+86400000;
 }catch(error){if(valid()){if(error?.code==='busy'&&(s.tries=(s.tries||0)+1)<=3)setTimeout(()=>{if(valid()&&s.phase==='idle')p.render()},1200*s.tries);else{s.tries=0;s.phase='error';s.expires=Date.now()+60000}}}
 finally{
  if(s.phase==='loading'){s.phase='idle';s.expires=0}
  if(valid()&&!p.activeDialog&&!p.privateDraft)p.render()
 }
}
function schoolBreakNotice(p,t,section,events){
 if(!events.some(e=>e.kind==='lesson'&&e.school_break_pause===true))return;
 const s=schoolBreakState(p),n=el(p,'div');n.className='school-break-notice';n.setAttribute('role','status');
 if(!s){
  n.append(el(p,'small',t('Schulferien unter Einstellungen → Kalender aktivieren.','Enable school breaks in Settings → Calendar.')),btn(p,t('Zum Wochenplan','Go to Week'),()=>go(p,'week')));
 }else if(!p.platformClient.isOnline())n.append(el(p,'small',t('Offline – Ferienstatus offen. Kein Unterricht wird als ausgefallen angenommen.','Offline – school break status unknown. No lesson is assumed cancelled.')));
 else if(s.phase==='error'&&s.expires>Date.now()){
  n.append(el(p,'small',t('Ferienkalender nicht erreichbar. Unterricht bleibt sichtbar und der Ferienstatus offen.','School holiday calendar unavailable. Lessons remain visible and status unknown.')));
  const retry=btn(p,t('Erneut versuchen','Retry'),()=>{if(schoolBreakState(p)!==s)return;s.expires=0;s.phase='idle';p.render()});n.append(retry);
 }else if(s.phase==='ready'&&s.expires>Date.now()){
  const paused=events.filter(e=>lessonStatus(p,e,e.day)==='paused').length;
  n.append(el(p,'small',s.region+' · '+paused+' '+t('Ferienpause(n) in dieser Ansicht · OpenHolidays API (ODbL 1.0). Unterrichtsdaten bleiben unverändert.','school break cancellation(s) in this view · OpenHolidays API (ODbL 1.0). Saved lessons are unchanged.')));
 }else{
  n.append(el(p,'small',t('Ferienkalender wird abgeglichen …','Checking school holiday calendar …')));
  if(!p.busy&&s.phase!=='loading')Promise.resolve().then(()=>loadSchoolBreak(p,s));
 }
 section.append(n)
}

function familyAgendaUI(p,t,main){
 const r=p.privateRecord;if(p.tab!=='family'||p.privateDraft||p.privatePending||!r||r.id!==p.privateId||!p.privateItems?.some(x=>x.id===r.id)||!p.privateEnabled?.())return;
 const section=el(p,'section');section.className='experience-family-agenda';const h=el(p,'div');h.className='head';h.append(el(p,'h2',t('Familienwoche','Family Week')),el(p,'small',String(r.name||'')));section.append(h);
 const days=familyAgenda(r,p.data.today,p.hass?.config?.time_zone);schoolBreakNotice(p,t,section,days.flatMap(({day,rows})=>rows.map(e=>({...e,day}))));for(const {day,rows} of days){const group=el(p,'div');group.className='experience-family-day';group.append(el(p,'h3',displayDate(day)));for(const e of rows){const row=el(p,'div');row.className='experience-family-event';row.append(el(p,'strong',String(e.title||p.privateKindName(e.kind))),el(p,'small',p.privateTime(e.occurrence||e.start)+' · '+p.privateKindName(e.kind)));const status=lessonStatus(p,e,day),label=schoolBreakLabel(p,t,e,day);if(label){row.dataset.schoolBreakStatus=status;row.append(el(p,'small',label))}if(e.subject)row.append(el(p,'small',e.subject));if(e.repeat&&e.repeat!=='none')row.append(el(p,'small',e.repeat==='biweekly'?t('Alle zwei Wochen','Every two weeks'):e.repeat==='weekly'?t('Wöchentlich','Weekly'):t('Täglich','Daily')));if(e.kind==='absence'&&e.end)row.append(el(p,'small',t('Abwesend bis ','Away until ')+p.privateTime(e.end)));if(e.kind==='holiday_care'&&e.end&&e.repeat==='none')row.append(el(p,'small',t('Betreuung bis ','Care until ')+p.privateTime(e.end)));group.append(row)}section.append(group)}
 if(!days.length)section.append(el(p,'small',t('In den nächsten sieben Tagen steht nichts an.','Nothing is coming up in the next seven days.')));if(r.week_total>100)section.append(el(p,'small',t('Erste 100 Termine der Woche. Weitere im Profilverlauf.','First 100 events of the week. More in profile history.')));
 const actions=el(p,'div');actions.className='experience-quick family-quick-actions';for(const [kind,label] of [['note',t('Notiz','Note')],...(r.profile_type==='pet'?[]:[['packing',t('Packliste','Packing List')]]),['handover',t('Übergabe','Handover')]]){const b=btn(p,label,()=>{if(!permitted(p)||p.busy||p.privateDraft||p.privateRecord?.id!==r.id||p.privateId!==r.id)return;const now=p.privateLocalTime(new Date().toISOString());p.privateOpenDraft('event',{kind,start:now,heading:label})});b.dataset.familyQuick=kind;const plus=el(p,'span','+');plus.setAttribute('aria-hidden','true');b.prepend(plus);actions.append(b)}section.append(actions);familyOverviewUI(p,t,section);
 const profile=main.querySelector('[data-private-select]')?.closest('section');if(profile)profile.after(section);section.dataset.familyAgenda='true';
}
export function timerRemaining(deadline,now=Date.now()){return Math.max(0,Math.ceil((deadline-now)/1000))}
function stopTimer(r,all=true){if(all){try{r.speech?.abort()}catch{}r.speech=null;}clearInterval(r.timer);r.timer=null;r.deadline=0;r.finished=false;r.recipe='';if(all){clearInterval(r.extraInterval);r.extraInterval=null;r.extras=[]}}
export function cookingVoiceCommand(text){
 const s=String(text||'').trim().toLowerCase().replace(/[.!?]+$/,'').replace(/\s+/g,' ');
 if(/^(weiter|nächster schritt|next|next step)$/.test(s))return {action:'next'};
 if(/^(zurück|vorheriger schritt|previous|previous step|back)$/.test(s))return {action:'prev'};
 if(/^(timer zurücksetzen|reset timer|stop timer|timer stoppen)$/.test(s))return {action:'reset'};
 if(/^(timer starten|start timer)$/.test(s))return {action:'start'};
 const m=s.match(/^(?:timer(?: für)?|start(?: a)? timer(?: for)?) (\d{1,2}) (?:minuten?|minutes?|min)(?: starten)?$/);
 if(m&&Number(m[1])>=1&&Number(m[1])<=60)return {action:'start',minutes:Number(m[1])};
 return null;
}
export function stepTimerSuggestions(text){
 const s=String(text||'').slice(0,2000),out=new Set();
 // Do not infer a single duration from a range, temperature, or decimal.
 let clean=s.replace(/\b\d+(?:[.,]\d+)?\s*(?:[-–—]|bis|to)\s*\d+(?:[.,]\d+)?\s*(?:min(?:uten|utes?)?\.?|stunden?|hours?|std\.?)\b/gi,' ');
 clean=clean.replace(/\b(\d{1,2})\s*(?:stunden?|hours?|std\.?)\s*(?:und|and)?\s*(\d{1,2})\s*(?:min(?:uten|utes?)?)\b/gi,(_,h,m)=>{const total=Number(h)*60+Number(m);if(Number(m)<60&&total>=1&&total<=240)out.add(total);return ' '});
 const pattern=/(?<![\d.,-])(\d{1,3})\s*(min(?:uten|utes?)?|stunden?|hours?|std)\b/gi;
 for(const m of clean.matchAll(pattern)){const minutes=Number(m[1])*(/^(?:st|hour)/i.test(m[2])?60:1);if(minutes>=1&&minutes<=240)out.add(minutes)}
 return [...out].slice(0,4)
}
function kitchen(p,r,t,main){
 const recipe=p.recipeCurrent?.();p.toggleAttribute('data-cooking',p.tab==='recipes'&&!!p.recipeCooking&&!!recipe);if(p.tab!=='shopping')p.removeAttribute('data-shopping-mode');
 if(p.tab!=='recipes'||!p.recipeCooking||!recipe){if(r.recipe)stopTimer(r);return}
 if(r.recipe&&r.recipe!==recipe.id)stopTimer(r);r.recipe=recipe.id;
 // The step and the ingredients come first. Timer and extras wait closed below and open while something runs.
 const box=el(p,'details');box.className='experience-cook-timer cook-extra';box.append(el(p,'summary',t('Timer','Timer')));
 box.open=!!(r.timerOpen||r.deadline||r.finished||(r.extras||[]).length);box.addEventListener('toggle',()=>{if(box.isConnected)r.timerOpen=box.open});
 const step=p.recipeCookSteps?.(recipe)?.[p.recipeCookStep||0],suggestions=stepTimerSuggestions(step);
 let suggested=null;
 if(suggestions.length){const row=el(p,'div');row.className='cook-suggestions';row.setAttribute('role','group');row.setAttribute('aria-label',t('Timer-Vorschläge aus diesem Kochschritt','Timer suggestions from this step'));for(const minutes of suggestions){const b=btn(p,minutes+' '+t('Min. starten','min start'),()=>{if(!permitted(p)||!p.recipeCooking||p.recipeCurrent()?.id!==recipe.id)return;r.timerOpen=true;if(!r.deadline){r.minutes=minutes;r.finished=false;r.deadline=Date.now()+minutes*60000}else if((r.extras||[]).length<3){r.extras??=[];r.extras.push({name:t('Schritt ','Step ')+((p.recipeCookStep||0)+1),minutes,deadline:Date.now()+minutes*60000,finished:false})}else return;p.render()});b.dataset.stepTimerSuggestion=String(minutes);b.disabled=!!r.deadline&&(r.extras||[]).length>=3;row.append(b)}suggested=row}

 const controls=el(p,'div');controls.className='experience-quick';
 const select=el(p,'select');select.setAttribute('aria-label',t('Minuten','Minutes'));select.dataset.cookTimerMinutes='true';for(const n of [...new Set([1,2,3,5,10,15,20,30,45,60,r.minutes])].sort((a,b)=>a-b)){const opt=el(p,'option',n+' '+t('Min.','min'));opt.value=String(n);select.append(opt)}select.value=String(r.minutes);select.disabled=select.hidden=!!r.deadline;select.addEventListener('change',()=>{r.minutes=Number(select.value);r.finished=false;start.hidden=false;reset.hidden=true;update()});controls.append(select);
 const output=el(p,'strong');output.className='experience-timer-number';output.dataset.cookTimerDisplay='true';output.setAttribute('role','timer');controls.append(output);
 const start=btn(p,t('Starten','Start'),()=>{if(!permitted(p)||!p.recipeCooking||r.deadline)return;r.finished=false;r.deadline=Date.now()+r.minutes*60000;p.render()},'active');start.dataset.cookTimerStart='true';start.disabled=start.hidden=!!r.deadline;controls.append(start);
 const reset=btn(p,t('Zurücksetzen','Reset'),()=>{stopTimer(r,false);r.recipe=recipe.id;p.render()});reset.dataset.cookTimerReset='true';reset.hidden=!r.deadline&&!r.finished;if(r.finished)start.hidden=true;controls.append(reset);box.append(controls);
 const update=()=>{if(!p.isConnected||!permitted(p)||p.tab!=='recipes'||!p.recipeCooking||p.recipeCurrent()?.id!==r.recipe){stopTimer(r);return}const secs=r.deadline?timerRemaining(r.deadline):r.finished?0:r.minutes*60;output.textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');if(r.deadline&&secs===0){r.deadline=0;r.finished=true;clearInterval(r.timer);r.timer=null;p.notice=t('Küchentimer abgelaufen.','Cooking timer finished.');p.render()}};
 clearInterval(r.timer);r.timer=null;update();if(r.deadline)r.timer=setInterval(update,250);
 r.extras??=[];
 const extraOutputs=[];
 for(const timer of r.extras){
  const card=el(p,'div');card.className='kitchen-extra-timer';
  const name=el(p,'input');name.type='text';name.maxLength=80;name.value=timer.name;name.placeholder=t('Timername (optional)','Timer name (optional)');name.setAttribute('aria-label',name.placeholder);name.addEventListener('input',()=>{timer.name=name.value});card.append(name);
  const line=el(p,'div');line.className='experience-quick';
  const minutes=el(p,'select');minutes.setAttribute('aria-label',t('Minuten','Minutes'));for(const n of [...new Set([1,2,3,5,10,15,20,30,45,60,timer.minutes])].sort((a,b)=>a-b)){const opt=el(p,'option',n+' '+t('Min.','min'));opt.value=String(n);minutes.append(opt)}minutes.value=String(timer.minutes);minutes.disabled=!!timer.deadline;minutes.addEventListener('change',()=>{timer.minutes=Number(minutes.value);timer.finished=false;updateExtras()});
  const display=el(p,'strong');display.setAttribute('role','timer');extraOutputs.push([timer,display]);
  const startExtra=btn(p,t('Starten','Start'),()=>{if(!permitted(p)||!p.recipeCooking||timer.deadline)return;timer.deadline=Date.now()+timer.minutes*60000;timer.finished=false;p.render()},'active');startExtra.disabled=!!timer.deadline;
  line.append(minutes,display,startExtra,btn(p,t('Zurücksetzen','Reset'),()=>{timer.deadline=0;timer.finished=false;p.render()}),btn(p,t('Entfernen','Remove'),()=>{r.extras=r.extras.filter(x=>x!==timer);p.render()}));card.append(line);box.append(card);
 }
 if(r.extras.length<3&&(r.deadline||r.extras.length))box.append(btn(p,t('+ Weiterer Timer','+ Another Timer'),()=>{if(!permitted(p)||!p.recipeCooking||r.extras.length>=3)return;r.extras.push({name:'',minutes:5,deadline:0,finished:false});p.render()}));
 const updateExtras=()=>{if(!p.isConnected||!permitted(p)||p.tab!=='recipes'||!p.recipeCooking||p.recipeCurrent()?.id!==r.recipe){stopTimer(r);return}let finished=false;for(const [timer,display] of extraOutputs){const secs=timer.deadline?timerRemaining(timer.deadline):timer.finished?0:timer.minutes*60;display.textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');if(timer.deadline&&secs===0){timer.deadline=0;timer.finished=true;finished=true}}if(finished){p.notice=t('Küchentimer abgelaufen.','Cooking timer finished.');p.render()}};
 clearInterval(r.extraInterval);r.extraInterval=null;updateExtras();if(r.extras.some(x=>x.deadline))r.extraInterval=setInterval(updateExtras,250);
 const win=p.ownerDocument?.defaultView;
 const Recognition=win?.SpeechRecognition||win?.webkitSpeechRecognition;
 const voice=el(p,'div');voice.className='kitchen-voice';
 const help=el(p,'small',t('Optional: Sprachbefehl nach Antippen. Die Spracherkennung deines Browsers kann einen externen Dienst verwenden.','Optional: tap to speak. Your browser speech recognition may use an external service.'));
 const listen=btn(p,r.speech?t('Aufnahme beenden','Stop Listening'):t('Sprachbefehl','Voice Command'),()=>{
  if(r.speech){try{r.speech.abort()}catch{}r.speech=null;p.render();return}
  if(!Recognition||!permitted(p)||!p.recipeCooking)return;
  const scope=r.scope,id=recipe.id,current=()=>permitted(p)&&record(p)===r&&r.scope===scope&&p.tab==='recipes'&&p.recipeCooking&&p.recipeCurrent()?.id===id;
  let recognition;try{
   recognition=new Recognition();recognition.lang=t('de-DE','en-US');recognition.continuous=false;recognition.interimResults=false;recognition.maxAlternatives=1;r.speech=recognition;
   recognition.onresult=event=>{
    if(!current()||r.speech!==recognition)return;
    const cmd=cookingVoiceCommand(event.results?.[0]?.[0]?.transcript);
    r.speech=null;
    if(!cmd){p.notice=t('Befehl nicht erkannt. Sage Weiter, Zurück, Timer starten, Timer 5 Minuten oder Timer stoppen.','Command not recognized. Say Next, Back, Start timer, Timer 5 minutes or Stop timer.');p.render();return}
    if(cmd.action==='next'||cmd.action==='prev'){p.recipeClick('recipe-cook-'+cmd.action,id);return}
    if(cmd.action==='reset'){stopTimer(r,false);r.recipe=id}
    else if(cmd.action==='start'&&!r.deadline){if(cmd.minutes)r.minutes=cmd.minutes;r.finished=false;r.deadline=Date.now()+r.minutes*60000}
    p.render();
   };
   recognition.onerror=()=>{if(current()&&r.speech===recognition){r.speech=null;p.notice=t('Spracherkennung nicht verfügbar. Verwende die Tasten.','Speech recognition unavailable. Use the buttons.');p.render()}};
   recognition.onend=()=>{if(r.speech===recognition){r.speech=null;if(current())p.render()}};
   recognition.start();p.render();
  }catch{r.speech=null;p.notice=t('Mikrofon nicht verfügbar.','Microphone unavailable.');p.render()}
 });
 listen.dataset.kitchenVoice='';listen.disabled=!Recognition;
 voice.append(listen,help,el(p,'small',Recognition?t('Weiter · Zurück · Timer 5 Minuten · Timer stoppen','Next · Back · Timer 5 minutes · Stop timer'):t('Dieser Browser unterstützt keine Spracherkennung.','This browser does not support speech recognition.')));
 const target=main.querySelector('.cook-mode');if(!target)return;
 if(suggested)target.querySelector('.cook-navigation')?.before(suggested);
 // Voice, pantry and kitchen devices belong to cooking, but not in front of it.
 const more=el(p,'details');more.className='cook-extra cook-more';more.append(el(p,'summary',t('Weitere Funktionen','More Functions')));
 more.open=!!(r.cookMoreOpen||r.speech);more.addEventListener('toggle',()=>{if(more.isConnected)r.cookMoreOpen=more.open});
 if(win?.navigator?.wakeLock&&!p.wakeLock){const awake=btn(p,t('Display aktiv halten','Keep Screen Awake'),()=>p.recipeClick('recipe-awake',recipe.id));awake.dataset.cookAwake='';more.append(awake)}
 more.append(voice,...target.querySelectorAll(':scope>:is(.kitchen-consumption,.kitchen-ha)'));
 target.append(box,more);
 // A running timer stays next to the step.
 if(r.deadline||r.finished||r.extras.some(x=>x.deadline||x.finished))target.querySelector('.cook-main')?.after(box);
}
export function wallCounts(data){
 const rows=todaySummary(data);return {tasks:rows.open,shopping:(data.shopping||[]).filter(x=>!x.done).length,meals:data.today_meals?.total??(data.today_meals?.items||[]).length};
}
function wallClock(p,bar,t){const clock=el(p,'time');clock.className='wall-clock';clock.dataset.wallClock=t('de-DE','en-GB');bar.append(clock);updateWallClock(p)}
function updateWallClock(p){const clock=p.shadowRoot?.querySelector('[data-wall-clock]');if(!clock||!permitted(p)||p.ownerDocument.hidden)return;try{clock.textContent=new Intl.DateTimeFormat(clock.dataset.wallClock,{timeZone:p.platformClient.timeZone(),hour:'2-digit',minute:'2-digit'}).format(new Date())}catch{clock.textContent='—'}}
function discreetWall(p,t,main){
 const pref=p.wallPreferences?.();if(!pref?.discreet||p.tab!=='dashboard'||!['tablet','kiosk'].includes(p.getAttribute('data-device-mode'))||p.dashboardDraft)return false;
 // Render only an allowlisted visual summary. This is not an authentication boundary.
 const settings=main.querySelector('.device-settings');main.replaceChildren();if(settings){
  main.append(settings);
  deviceLayout(p,t,main);
  p.shadowRoot.append(el(p,'style',SETTINGS_CSS));
 }
 p.shadowRoot.querySelector('.org-popup')?.remove();
 const section=el(p,'section');section.className='wall-discreet';section.append(el(p,'h2',t('Dein Zuhause','Your Home')),el(p,'small',t('Diskrete Ansicht · keine Namen oder Termindetails','Discreet view · no names or event details')));wallClock(p,section,t);
 const counts=wallCounts(p.data),grid=el(p,'div');grid.className='experience-wall-grid';const available=new Set(p.navigationGroups().flatMap(g=>g[3].map(x=>x[0])));for(const [key,label,value] of [['week',t('Offene Aufgaben','Open Tasks'),counts.tasks],['shopping',t('Offene Einkäufe','Open Shopping Items'),counts.shopping],['meals',t('Geplante Mahlzeiten','Planned Meals'),counts.meals]])if(available.has(key)){const tile=el(p,'div');tile.className='experience-wall-tile';tile.append(el(p,'strong',String(value)),el(p,'small',label));grid.append(tile)}section.append(grid,btn(p,t('Normale Ansicht','Standard View'),()=>p.setWallDiscreet(false)));main.append(section);updateWallClock(p);return true;
}
function tablet(p,t,main){
 if(p.tab!=='dashboard'||!['tablet','kiosk'].includes(p.getAttribute('data-device-mode'))||p.dashboardDraft)return;
 const bar=el(p,'section');bar.className='experience-tablet';const date=new Date(p.data.today+'T12:00:00');bar.append(el(p,'h2',date.toLocaleDateString(t('de-DE','en-GB'),{weekday:'long',day:'numeric',month:'long'})),el(p,'small',''));wallClock(p,bar,t);const weatherId=p.wallPreferences?.().weather,state=weatherId?p.platformClient.entityStates('weather')[weatherId]:null;if(state&&state.state!=='unknown'&&state.state!=='unavailable'&&Number.isFinite(state.attributes?.temperature)){const weather=el(p,'p',String(state.attributes.temperature)+' '+String(state.attributes.temperature_unit||'')+' · '+String(state.state));weather.className='wall-weather';bar.append(weather)}
 const actions=el(p,'div');actions.className='experience-quick';const available=new Map(p.navigationGroups().flatMap(g=>g[3]));for(const key of ['week','my-tasks','shopping','meals','family'])if(available.has(key))actions.append(btn(p,available.get(key),()=>go(p,key)));
 actions.append(btn(p,t('Diskrete Ansicht','Discreet View'),()=>p.setWallDiscreet?.(true)));bar.append(actions);const overview=el(p,'div');overview.className='experience-wall-grid';const summary=todaySummary(p.data);if(available.has('my-tasks')||available.has('week')){const tile=el(p,'div');tile.className='experience-wall-tile';tile.append(el(p,'h3',t('Aufgaben heute','Tasks Today')+' · '+summary.open));for(const task of summary.next){const row=el(p,'div');row.className='experience-agenda-row';row.append(el(p,'strong',String(task.name||'')),el(p,'small',task.date<p.data.today?t('Überfällig','Overdue'):t('Heute','Today')));tile.append(row)}if(!summary.next.length)tile.append(el(p,'small',t('Heute keine offenen Aufgaben.','No open tasks today.')));overview.append(tile)}if(available.has('meals')){const tile=el(p,'div');tile.className='experience-wall-tile';tile.append(el(p,'h3',t('Heute essen wir','Today’s Meals')));const own=p.data.today_meals?.items||[],external=externalTodayMeals(p,p.data),titles=[...own.map(x=>String(x.title||'')),...external.items.map(x=>x.title)].filter(Boolean);for(const title of titles.slice(0,4))tile.append(el(p,'p',title));if(!titles.length&&external.ready)tile.append(el(p,'small',t('Noch nicht geplant.','Not planned yet.')));overview.append(tile)}if(available.has('shopping')){const list=(p.data.shopping||[]).filter(x=>!x.done),section=el(p,'div');section.className='experience-tablet-shopping experience-wall-tile';const h=el(p,'div');h.className='head';h.append(el(p,'h3',t('Offene Einkäufe','Open Shopping Items')+' · '+list.length),btn(p,t('Einkauf öffnen','Open Shopping'),()=>go(p,'shopping')));section.append(h);const items=el(p,'ul');for(const item of list.slice(0,5)){const line=el(p,'li',String(item.name||'')+(item.quantity?' · '+item.quantity:''));items.append(line)}if(items.children.length)section.append(items);else section.append(el(p,'small',t('Keine offenen Artikel.','No open items.')));overview.append(section)}bar.append(overview);main.prepend(bar);updateWallClock(p)
}
const css=String.raw`
:host main .family-plan-shortcut{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:16px;margin:0;border:1px solid var(--line);border-radius:16px;box-shadow:none;background:var(--surface);min-width:0}
:host main .family-plan-shortcut>div{flex:1 1 150px;min-width:0}
:host main .family-plan-shortcut h3{margin:0 0 4px;font-size:15px;font-weight:600}
:host main .family-plan-shortcut button{min-height:44px;white-space:normal;margin:0}

.reward-examples-picker{padding:10px 12px;border:1px solid var(--line);border-radius:16px;margin-block:8px;min-width:0}
.reward-examples-picker summary{min-height:44px;display:flex;align-items:center;font-weight:650;cursor:pointer}
.reward-examples-picker label{margin-block:8px}
.reward-example-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:8px;margin-top:8px}
.reward-example-options button{min-height:44px;white-space:normal;overflow-wrap:anywhere;text-align:start}

.grocery-amount-control{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);align-items:center;gap:6px 10px;min-width:0;border:1px solid var(--line);border-radius:var(--radius-control);padding:10px;grid-column:1/-1;margin-block:8px}
.grocery-amount-control[hidden]{display:none!important}
/* Scoped shopping form hierarchy: one primary row when space permits, secondary disclosure. */
:host main .shopping-quick .shopping-detail-body{display:grid;gap:12px;padding:4px 0 8px;min-width:0}
:host main .shopping-quick .shopping-primary-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));align-items:start;gap:12px;min-width:0}
:host main .shopping-quick .shopping-primary-fields>label,:host main .shopping-quick .shopping-secondary-fields>label{display:grid;align-content:start;gap:6px;min-width:0;margin:0;font-size:13px;font-weight:600;line-height:1.35;overflow-wrap:anywhere}
:host main .shopping-quick .shopping-primary-fields>label>input,:host main .shopping-quick .shopping-primary-fields>label>select,:host main .shopping-quick .shopping-secondary-fields>label>input,:host main .shopping-quick .shopping-secondary-fields>label>select{width:100%;min-width:0;max-width:100%;min-height:44px;margin:0;font-size:16px}
:host main .shopping-quick .shopping-primary-fields>.grocery-amount-control{grid-column:auto;gap:6px 8px;border:0;border-radius:0;padding:0;margin:0;min-width:0}
:host main .shopping-quick .shopping-primary-fields .grocery-amount-head{min-height:17.55px;line-height:1.35;font-weight:600}
:host main .shopping-quick .shopping-more-details{border:0;border-top:1px solid var(--line);border-radius:0;margin:0;padding:0;min-width:0}
:host main .shopping-quick .shopping-more-details>summary{min-height:44px;padding:4px 0}
:host main .shopping-quick .shopping-secondary-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px;padding:4px 0 8px}
:host main .shopping-quick .shopping-secondary-fields>label:last-child{grid-column:1/-1}
:host main .shopping-quick .shopping-reset-action{justify-self:end;min-height:44px;padding:6px 12px;border:1px solid var(--line);border-radius:var(--radius-control);font-size:13px;font-weight:550;background:transparent;color:var(--muted);box-shadow:none}
:host main .shopping-quick .experience-shopping-tools>.shopping-reset-action{margin-inline-start:auto;border:1px solid var(--line);border-radius:var(--radius-control);padding:6px 12px}

.grocery-amount-head{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:8px;min-width:0;font-size:13px;font-weight:650}
.grocery-amount-head strong{overflow-wrap:anywhere;text-align:end;color:var(--accent)}
.grocery-amount-control select{min-width:0;max-width:100%;margin:0;min-height:44px}
:host main .grocery-stepper{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;min-width:0;align-items:center;border:1px solid var(--line);border-radius:var(--radius-control);background:var(--surface);overflow:hidden}
:host main .grocery-stepper[hidden]{display:none!important}
:host main .grocery-stepper button{min-width:44px;width:44px;height:44px;min-height:44px;padding:0;margin:0;border:0;border-radius:0;background:transparent;color:var(--accent);font-size:22px;box-shadow:none}
:host main .grocery-stepper input{min-width:0;width:100%;height:44px;min-height:44px;padding:0 2px;margin:0;border:0;border-inline:1px solid var(--line);border-radius:0;text-align:center;font-size:16px;background:var(--surface);box-shadow:none}
:host main .grocery-stepper input[aria-invalid=true]{outline:2px solid var(--accent);outline-offset:-2px}
:host main .grocery-amount-control>select{width:100%;min-width:0;min-height:44px;font-size:16px;padding-inline:8px}


.grocery-autocomplete{display:block;max-height:260px;overflow:auto;overscroll-behavior:contain;border:1px solid var(--line);border-radius:var(--radius-control);background:var(--surface);margin-block:5px 8px;min-width:0;box-shadow:0 6px 18px rgba(0,0,0,.07);scrollbar-width:thin}
.grocery-autocomplete[hidden],.grocery-catalog-attribution[hidden]{display:none!important}
.grocery-catalog-attribution{font-size:11px;color:var(--muted);overflow-wrap:anywhere;margin:2px 0 6px}
.grocery-catalog-attribution a{color:inherit}
:host main .shopping-quick .grocery-autocomplete>button.grocery-option{appearance:none;display:grid;grid-template-columns:minmax(0,1fr);align-content:center;gap:3px;width:100%;min-width:0;min-height:48px;height:auto;text-align:start;white-space:normal;margin:0;padding:7px 12px;border:0;border-radius:0;background:transparent;color:var(--ink);box-shadow:none;font-weight:400;cursor:pointer;overflow-wrap:anywhere}
:host main .shopping-quick .grocery-autocomplete>button.grocery-option+button.grocery-option{border-top:1px solid var(--line)}
:host main .shopping-quick .grocery-autocomplete>button.grocery-option[aria-selected=true],:host main .shopping-quick .grocery-autocomplete>button.grocery-option:focus-visible{background:var(--accent-soft);color:var(--ink);outline:2px solid var(--accent);outline-offset:-2px}
@media(hover:hover){:host main .shopping-quick .grocery-autocomplete>button.grocery-option:hover{background:var(--accent-soft)}}
.grocery-option strong{font-size:14px;font-weight:600;line-height:1.25}
.grocery-option small{font-size:12px;line-height:1.25;font-weight:400;margin:0;color:var(--muted)}


.smart-week-outlook,.smart-stock-review{display:grid;min-width:0;border:1px solid var(--line);border-radius:var(--radius-control);padding:10px 12px;gap:8px;margin-block:8px}
.smart-week-outlook>summary,.smart-stock-review>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:650;overflow-wrap:anywhere;gap:8px}
.smart-week-outlook>summary::before,.smart-stock-review>summary::before{content:'›';font-size:20px;flex:none}
.smart-week-outlook[open]>summary::before,.smart-stock-review[open]>summary::before{transform:rotate(90deg)}
.smart-week-outlook:not([open])> :not(summary),.smart-stock-review:not([open])> :not(summary){display:none}
.smart-review-row{display:flex;gap:8px;align-items:center;justify-content:space-between;border-top:1px solid var(--line);padding-block:8px;min-width:0}
.smart-review-row>div{flex:1;min-width:0;overflow-wrap:anywhere}
.smart-review-row>:last-child{max-width:45%;overflow-wrap:anywhere;text-align:end}
.smart-stock-review>button{margin-top:8px;min-height:44px;white-space:normal}

.wall-clock{display:block;font-size:clamp(36px,7vw,80px);font-weight:650;font-variant-numeric:tabular-nums;letter-spacing:-.04em}.wall-discreet{padding:clamp(16px,4vw,48px);display:grid;gap:16px;text-align:center}.wall-discreet .experience-wall-tile strong{display:block;font-size:clamp(32px,6vw,60px)}.wall-discreet .experience-wall-tile small{display:block;font-size:clamp(14px,2vw,20px)}.wall-weather{font-size:20px;margin:0}
.shared-family-columns{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px}.shared-family-column{min-width:0;border:1px solid var(--line);border-radius:var(--radius-control);padding:12px}.shared-family-column h3{overflow-wrap:anywhere;margin:0 0 8px}
.meal-impact-preview{display:grid;gap:8px;min-width:0;padding:12px;border:1px solid var(--line);border-radius:var(--radius-control);margin-block:12px}.meal-impact-preview p{margin:0;overflow-wrap:anywhere}.meal-impact-preview button{min-height:44px}

/* 0.14: content-first actions, compact profile switch and shopping controls */
.intelligent-row button{white-space:normal;text-align:center;max-width:48%}
.experience-today-quick details>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:8px;color:var(--accent);font-weight:600}
.experience-family-profiles>summary{display:flex;align-items:center;gap:10px;min-height:44px}
.experience-family-profiles>summary .experience-avatar{width:32px;height:32px;flex:none;font-size:12px}
.focused-row-actions{flex:none;position:relative;min-width:44px}
.focused-row-actions>summary{display:grid;place-items:center;min-height:44px;min-width:44px;cursor:pointer;border:1px solid var(--line);border-radius:var(--radius-control);list-style:none;font-weight:700}
.focused-row-actions>summary::-webkit-details-marker{display:none}
.focused-row-menu{display:flex;gap:4px;padding-top:4px}
.experience-shopping-focus .shopping-row{flex-wrap:wrap}
.experience-shopping-focus .shopping-row .taskcheck{flex:1 1 50%;min-width:0}
@media(max-width:600px){
 .experience-shopping-focus .shopping-quick{position:sticky;bottom:calc(var(--mobile-bar-height,0px) + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)) + 8px);z-index:3;max-height:45dvh;overflow:auto;box-shadow:0 -4px 12px var(--shadow)}
 .experience-shopping-focus .shopping-quick .shopping-field-label{font-size:var(--font-label)}
 .experience-shopping-focus .shopping-quick .shopping-add-line{position:sticky;bottom:0;background:var(--surface);z-index:1}
}

.intelligent-today{border-top:1px solid var(--line);margin-top:var(--space-4);padding-top:var(--space-3)}.intelligent-row{display:flex;align-items:center;justify-content:space-between;gap:var(--space-3);min-height:48px;padding-block:var(--space-1);border-bottom:1px solid var(--line)}.intelligent-row:last-child{border-bottom:0}.intelligent-row strong{min-width:0;overflow-wrap:anywhere;font-weight:600}.intelligent-row button{flex:none;color:var(--accent);border-color:var(--line)}


/* 0.12: visual hierarchy, compact family agenda and focused shopping. */
.experience-today-grid>div{border:0!important;border-radius:0!important;padding:var(--space-3) 0!important}
.experience-today-grid>div+div{border-block-start:1px solid var(--line)!important}
.experience-today-quick{margin-block:var(--space-3) var(--space-4)}
.experience-today-quick .experience-quick{gap:var(--space-2)}
.experience-today-quick .experience-quick button{background:var(--accent-soft);color:var(--ink);border-color:transparent}
.experience-today-counts>div{background:transparent!important;padding:var(--space-2) var(--space-1)}
.experience-today-counts>div+div{border-inline-start:1px solid var(--line);border-radius:0;padding-inline-start:var(--space-2)}
@media(min-width:740px){.experience-today-grid>div+div{border-block-start:0!important;border-inline-start:1px solid var(--line)!important;padding-inline-start:var(--space-3)!important}}
@media(min-width:740px) and (max-width:1099px){.experience-today-grid>div:nth-child(odd){border-inline-start:0!important;padding-inline-start:0!important}}
.experience-shopping-mode{border-color:var(--line);color:var(--accent)}
.experience-shopping-mode[aria-pressed=true]{background:var(--accent);color:var(--onaccent);border-color:var(--accent)}
.experience-shopping-focus .experience-shopping-counts,.experience-shopping-focus .shopping-management,.experience-shopping-focus .experience-journey{display:none!important}
.experience-shopping-focus .shopping-row{min-height:64px}
.experience-shopping-focus .shopping-row .taskcheck{min-height:52px}
.experience-shopping-focus .shopping-row strong{font-size:clamp(16px,4vw,20px)}
.experience-family-profiles>summary{font-weight:600}
.experience-family-profiles .experience-profile-list{gap:var(--space-2)}
.experience-family-agenda .experience-family-event{min-height:44px;align-items:center;gap:var(--space-3)}
.experience-family-agenda .experience-family-day{padding-block:var(--space-1)}
.experience-family-agenda .experience-quick button{border-color:var(--line);color:var(--accent)}
.experience-family-admin{border-top:0!important;margin-top:var(--space-1)!important}
@media(max-width:600px){
 .experience-family-agenda .experience-family-event{flex-wrap:wrap}
 .experience-family-agenda .experience-family-event small{text-align:start}
 .experience-family-agenda .experience-quick button{flex:1 1 92px}
}

.experience-family-overview{border-top:1px solid var(--line);margin-top:var(--space-4);padding-top:var(--space-3)}
.experience-family-overview>.head{align-items:flex-start}
.experience-family-overview .experience-family-event{border-top:1px solid var(--line)}
.experience-family-overview>button{margin-top:var(--space-2)}

.experience-wall-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:var(--space-3);margin-top:var(--space-4)}
.experience-wall-tile{min-width:0;margin:0;padding:var(--space-4);border:1px solid var(--line);border-radius:var(--radius-card);background:var(--soft)}
.experience-wall-tile h3{margin:0 0 var(--space-2);font-size:clamp(17px,2vw,24px)}
.experience-wall-tile p{color:var(--ink);font-size:var(--font-body)}
.experience-wall-tile.experience-tablet-shopping ul{columns:1}
.experience-wall-tile .head{align-items:flex-start}

.experience-family-profiles{padding-block:var(--space-1)}
.experience-family-profiles .experience-profile-list{margin:var(--space-2) 0}
.experience-family-agenda h3{margin:var(--space-2) 0;font-size:var(--font-label);color:var(--muted)}
.experience-family-day{border-top:1px solid var(--line);padding-block:var(--space-2)}
.experience-family-event{display:flex;align-items:start;justify-content:space-between;gap:var(--space-2);padding:var(--space-1) 0}
.experience-family-event strong{min-width:0;overflow-wrap:anywhere}
.experience-family-event small{text-align:end}
.experience-family-agenda .experience-quick{margin-top:var(--space-3)}

.experience-shopping-editor{padding:var(--space-3)}
.experience-shopping-tools{display:flex;flex-wrap:wrap;gap:0 var(--space-2);align-items:start;margin-top:var(--space-1)}
.experience-shopping-tools>.shopping-extra,.experience-shopping-tools>.experience-shopping-batch{margin:0;flex:1 1 auto;min-width:0}
.experience-shopping-tools>details[open]{flex:1 1 100%}
.experience-shopping-tools>details>summary{min-height:44px;font-size:var(--font-label);font-weight:600;line-height:1.35;color:var(--muted)}
.experience-shopping-tools>.shopping-cancel[hidden]{display:none!important}
.experience-shopping-tools>.shopping-cancel{margin:0}
@media(max-width:600px){.experience-shopping-editor .shopping-add-line .shopping-field-label{font-size:var(--font-label)}.experience-shopping-tools>.shopping-extra,.experience-shopping-tools>.experience-shopping-batch{flex-basis:100%}}

.experience-today-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--space-3);align-items:start}
.experience-today-grid>div{min-width:0;border:1px solid var(--line);border-radius:var(--radius-card-mobile);padding:var(--space-3);margin:0}
.experience-today-grid h3{margin:0 0 var(--space-2)}
.experience-today-grid .head h3{margin:0}
.experience-today-grid .head button{font-size:var(--font-label)}
@media(min-width:740px){.experience-today-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:1100px){.experience-today-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}

.experience-import-body label.recipe-import,label.recipe-import:has(>.localized-file-control){max-width:100%;width:100%;overflow:visible}.recipe-import>span[hidden]{display:none!important}.localized-file-control{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-2);min-width:0;width:100%;margin-block:var(--space-2)}
.localized-file-control>input[type=file]{position:absolute!important;inset:0 auto auto 0!important;opacity:0;width:1px!important;height:1px!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;clip-path:inset(50%);pointer-events:none;z-index:auto!important}.localized-file-control .localized-file-trigger{cursor:pointer}
.localized-file-trigger{border:1px solid var(--control);border-radius:var(--radius-control);padding:10px 12px;min-height:44px;display:flex;align-items:center;font-size:var(--font-body);color:var(--ink)}
.localized-file-name{min-width:0;flex:1 1 100px;overflow-wrap:anywhere;color:var(--muted);font-weight:400}
.localized-file-control:focus-within .localized-file-trigger{outline:3px solid var(--accent);outline-offset:2px}
.localized-file-control:has(input:disabled){opacity:.55}

.experience-tablet-shopping{margin-top:16px;border-top:1px solid var(--line);padding-top:10px}.experience-tablet-shopping ul{padding-inline-start:24px;margin:6px 0}.experience-tablet-shopping li{padding:6px 0;overflow-wrap:anywhere}.experience-tablet .experience-quick button{min-height:52px}
@media(min-width:740px){:host([data-device-mode=tablet]) .experience-tablet-shopping ul,:host([data-device-mode=kiosk]) .experience-tablet-shopping ul{columns:2;column-gap:24px}.experience-tablet-shopping li{break-inside:avoid}}

.experience-journey{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.experience-journey button{min-height:44px;flex:1 1 180px}

.experience-device-settings{max-width:760px;margin-inline:auto}.experience-device-settings>.experience-disclosure{margin:var(--space-3) 0;padding:0 var(--space-3);border:1px solid var(--line);border-radius:12px}.experience-device-settings .device-order{min-height:var(--touch-target)}.experience-device-settings .mobile-options{padding-block:var(--space-4)}.experience-device-settings>.device-tools{margin:var(--space-4) 0 0}

.experience-family-admin{border-top:1px solid var(--line);margin-top:12px;padding-top:4px}.experience-family-admin .private-actions{margin-top:8px}.experience-family-admin label.checkline{min-height:44px}.experience-profile-list button[aria-pressed=true]{box-shadow:inset 0 0 0 1px var(--accent)}

.experience-import-dialog{color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:0;width:min(560px,calc(100% - 24px));max-width:calc(100% - 24px);max-height:calc(100dvh - 40px);overflow:auto;box-shadow:0 12px 48px var(--shadow)}.experience-import-dialog::backdrop{background:rgba(12,21,30,.42)}.experience-import-dialog>.head{position:sticky;top:0;padding:16px;background:var(--surface);border-bottom:1px solid var(--line);z-index:1}.experience-import-dialog .head h2{margin:0}.experience-import-body{padding:0 16px 16px}.experience-import-body .recipe-import-option{padding:12px 0}.experience-import-body .recipe-import-option+ .recipe-import-option{border-top:1px solid var(--line)}

.experience-disclosure>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:8px;font-weight:650;color:var(--ink)}.experience-disclosure>summary::before{content:'›';color:var(--accent);font-size:20px}.experience-disclosure[open]>summary::before{transform:rotate(90deg)}.experience-shopping-source{padding:0 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);margin-bottom:10px}.experience-shopping-source>section{border:0;box-shadow:none;padding:0 0 8px;margin:0}.experience-shopping-editor .shopping-add-line{margin-bottom:0}.experience-shopping-counts{margin-top:12px}.experience-shopping-editor .shopping-cancel{min-height:44px}

.ai-image-draft,.ai-image-preview{display:grid;gap:10px;min-width:0}.ai-image-draft img{width:min(100%,400px);aspect-ratio:16/9;object-fit:cover;border-radius:12px}.ai-image-draft button{min-height:44px;white-space:normal}
.today-meal-card{display:grid;grid-template-columns:76px minmax(0,1fr);gap:12px;align-items:start;padding:10px 0;border-top:1px solid var(--line);min-width:0}.today-meal-picture{display:grid;place-items:center;aspect-ratio:1;background:var(--soft);border-radius:12px;overflow:hidden;font-size:30px}.today-meal-picture img{width:100%;height:100%;object-fit:cover}.today-meal-copy{display:grid;gap:5px;min-width:0}.today-meal-copy strong{overflow-wrap:anywhere}.today-meal-featured{grid-template-columns:minmax(0,1fr)}.today-meal-featured .today-meal-picture{aspect-ratio:16/9;max-height:200px}.today-meal-actions{display:flex;flex-wrap:wrap;gap:6px}.today-meal-actions button{min-height:44px;white-space:normal;flex:1 1 120px}.today-meal-copy small{overflow-wrap:anywhere}.today-meal-ingredient{min-height:44px;white-space:normal;margin:6px 0;width:100%}.today-ingredient-summary:empty{display:none}.week-meal-picture{width:48px;flex:0 0 48px;font-size:20px}.meal-entry:has(.week-meal-picture){flex-wrap:wrap;gap:8px}.meal-entry:has(.week-meal-picture)>div:not(.week-meal-picture):not(.meal-actions){flex:1 1 100px;min-width:0}
.experience-agenda{border-top:1px solid var(--line);margin-top:12px;padding-top:8px}.experience-agenda-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 0}.experience-agenda-row strong{min-width:0;overflow-wrap:anywhere}.experience-next{margin-bottom:10px}

.experience-shopping-batch{margin-top:8px}.experience-shopping-batch summary{cursor:pointer;min-height:44px;display:flex;align-items:center;color:var(--accent);font-weight:600}.experience-shopping-batch textarea{width:100%;margin:8px 0}.experience-today h3{margin:12px 0 8px;font-size:15px}.experience-today-counts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.experience-today-counts>div{background:var(--soft);border-radius:12px;padding:10px;min-width:0}.experience-today-counts strong{font-size:clamp(20px,5vw,28px);display:block;line-height:1.2;font-variant-numeric:tabular-nums}.experience-today-counts small{overflow-wrap:break-word}.experience-next>div{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 0;border-bottom:1px solid var(--line);min-width:0}.experience-next strong{min-width:0;overflow-wrap:break-word}.experience-next small{text-align:right;flex-shrink:0}.experience-quick{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.experience-quick button{flex:1 1 130px;min-height:44px}.experience-profile-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:8px;margin-top:12px}.experience-profile-list button{display:grid;grid-template-columns:40px minmax(0,1fr) 16px;align-items:center;gap:10px;text-align:left;min-height:62px;padding:10px;border-color:var(--line)}.experience-profile-list button[aria-pressed=true]{background:var(--accent-soft);border-color:var(--accent)}.experience-profile-list button strong{overflow-wrap:break-word}.experience-avatar{width:40px;height:40px;background:var(--accent-soft);color:var(--accent);border-radius:50%;display:grid;place-items:center}.experience-cook-timer .experience-quick select{max-width:100px}.experience-timer-number{font-variant-numeric:tabular-nums;font-size:27px}.experience-tablet h2{font-size:clamp(22px,3vw,34px)}.experience-offline{border:1px solid var(--line);border-radius:var(--radius-control);padding:10px 12px;background:var(--surface);margin-bottom:12px;line-height:1.5}
@media(min-width:700px){:host([data-device-mode=tablet]) .dashboard-grid,:host([data-device-mode=kiosk]) .dashboard-grid{grid-template-columns:repeat(auto-fit,minmax(270px,1fr))}}


/* 0.19.6: two independent columns. No empty grid tracks or stretched cards. */
.experience-today{container:today-overview / inline-size;min-width:0}
.experience-calendar-disabled,.today-quick-title{display:none}
.experience-today-grid,.experience-today-grid[data-card-count]{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:start}
.experience-today-grid>.today-primary,.experience-today-grid>.today-secondary{display:contents;border:0!important;padding:0!important;background:none}
.today-secondary[hidden]{display:none!important}
.today-primary>.experience-today-tasks,.today-secondary>.experience-agenda{min-width:0;margin:0;padding:12px 0;border:0}
.today-secondary>.experience-agenda{border-top:1px solid var(--line)}
:is(.today-primary,.today-summary-column) .experience-today-quick{margin:0}
:is(.today-primary,.today-summary-column) .experience-today-quick details:not([open])+.experience-quick{display:none}
.today-primary .experience-quick button{min-width:0;white-space:normal;overflow-wrap:anywhere}
.today-secondary .intelligent-today{margin:0}
.today-secondary .intelligent-row strong{min-width:0;overflow-wrap:anywhere}
@container today-overview (min-width:680px){
 .experience-today-heading{align-items:center;gap:12px;margin-block-end:16px;flex-wrap:wrap}
 .experience-today-heading>div{min-width:0;flex:1 1 260px}
 .experience-today-heading h2{margin:0 0 4px;font-size:clamp(22px,2.1vw,28px);line-height:1.2;overflow-wrap:anywhere}
 .experience-today-heading>button{flex:none;min-height:44px}
 .experience-today-grid[data-card-count]{grid-template-columns:minmax(0,1.22fr) minmax(0,1fr);gap:16px;align-items:start}
 .experience-today-grid[data-has-secondary="false"]{grid-template-columns:minmax(0,1fr)}
 .experience-today-grid>.today-primary,.experience-today-grid>.today-secondary{display:grid;gap:12px;align-content:start;min-width:0;margin:0}
 .today-primary>.experience-today-tasks,:is(.today-primary,.today-summary-column)>.experience-today-quick,.today-secondary>.experience-agenda,.today-secondary>.intelligent-today{
  display:grid;gap:10px;min-width:0;margin:0;padding:14px;border:1px solid var(--line);border-radius:var(--radius-card-mobile);background:var(--surface);
 }
 .today-primary>.experience-today-tasks{background:color-mix(in srgb,var(--accent-soft) 22%,var(--surface))}
 .experience-today-grid h3{margin:0!important;font-size:16px;line-height:1.35;overflow-wrap:anywhere}
 .experience-today-grid .head{margin:0;gap:8px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between}
 .experience-today-grid .head h3{flex:1 1 90px;min-width:0}
 .experience-today-grid .head button,.intelligent-today .intelligent-row button{flex:none;min-height:44px;max-width:100%;white-space:normal;color:var(--accent);border-color:var(--line)}
 .experience-today-counts{gap:6px;grid-template-columns:repeat(3,minmax(0,1fr))}
 .experience-today-counts>div,.experience-today-counts>div+div{background:var(--surface)!important;border:1px solid var(--line);border-radius:10px;padding:8px!important;display:grid;align-content:start;gap:3px;min-width:0}
 .experience-today-counts strong{font-size:clamp(20px,2vw,26px);line-height:1.15}
 .experience-today-counts small{overflow-wrap:anywhere;line-height:1.35}
 .experience-next{margin:0;display:grid;gap:0}
 .experience-next>div,.experience-agenda-row{padding:8px 0;gap:8px;border-bottom:1px solid var(--line);align-items:flex-start}
 .experience-next>div:last-child,.experience-agenda-row:last-child{border-bottom:0}
 .experience-next strong,.experience-agenda-row strong{min-width:0;overflow-wrap:anywhere;font-weight:600;line-height:1.4}
 .experience-next small,.experience-agenda-row small{flex:0 1 auto;max-width:42%;overflow-wrap:anywhere;text-align:end;line-height:1.4}
 .experience-today-grid p,.today-secondary>.experience-agenda>small{margin:0;line-height:1.5;color:var(--muted)}
 .experience-calendar-disabled,.today-quick-title{display:block}
 :is(.today-primary,.today-summary-column) .experience-today-quick details>summary{display:none}
 /* One action group; wide layouts expose it without opening a disclosure. */
 :is(.today-primary,.today-summary-column) .experience-today-quick details{display:none}
 :is(.today-primary,.today-summary-column) .experience-today-quick details+.experience-quick,:is(.today-primary,.today-summary-column) .experience-today-quick details:not([open])+.experience-quick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 :is(.today-primary,.today-summary-column) .experience-today-quick details[open]{padding:0}
 .today-primary .experience-quick button{min-height:44px;margin:0;justify-content:flex-start;text-align:start;padding:8px 10px}
 .today-secondary .intelligent-today{display:grid;grid-template-columns:minmax(0,1fr);gap:0}
 .today-secondary .intelligent-today h3{margin-bottom:6px!important}
 .today-secondary .intelligent-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;min-height:0;padding:10px 0;border:0;border-bottom:1px solid var(--line);border-radius:0;background:none}
 .today-secondary .intelligent-row:last-child{border-bottom:0;padding-bottom:0}
 .today-secondary .intelligent-row strong{flex:1 1 130px;line-height:1.4;font-size:14px}
}
/* 0.19: kitchen workflows are grouped by intent and available content width. */
.kitchen-shopping-page,.kitchen-pantry-page{container:kitchen-page / inline-size}
.shopping-workflow-toolbar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:start;margin-bottom:8px}
.shopping-workflow-toolbar>.experience-shopping-source{margin:0;min-width:0}
.shopping-workflow-toolbar .experience-shopping-source>summary{min-width:0;overflow-wrap:anywhere;line-height:1.35}
.shopping-workflow-toolbar>.experience-shopping-mode{min-height:44px;margin:0;white-space:nowrap;background:var(--accent);border-color:var(--accent);color:var(--onaccent)}
.shopping-workflow-hint{display:block;margin:0 0 16px;line-height:1.5}
.shopping-workspace,.pantry-workspace{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;align-items:start;min-width:0}
.shopping-workspace-main,.shopping-workspace-side,.shopping-list-content{display:grid;gap:12px;min-width:0;align-content:start}
.shopping-workspace-side[hidden]{display:none}
.shopping-workspace-main>section,.shopping-workspace-side>section,.shopping-list-content>section,.pantry-workspace>section{margin:0;min-width:0}
.shopping-list-content>h2,.shopping-workspace-side h2{margin:0;font-size:var(--font-heading)}
.shopping-list-content>.experience-shopping-counts{margin:0;gap:8px}
.shopping-list-content .shopping-counts section{padding:10px;min-width:0}
.shopping-list-content .shopping-counts small{overflow-wrap:anywhere}
.shopping-empty-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:12px}
.shopping-empty-actions button{min-height:44px;white-space:normal}
.shopping-workspace .experience-shopping-tools{display:grid;grid-template-columns:minmax(0,1fr);gap:4px}
.shopping-workspace .experience-shopping-tools>details{min-width:0}
.shopping-workspace .experience-shopping-tools>details>summary{overflow-wrap:anywhere;color:var(--accent)}
.shopping-workspace .shopping-extra>summary,.shopping-workspace .experience-shopping-batch>summary,.shopping-workspace .alltagshub-ai summary,.pantry-advanced>summary,.pantry-history summary{list-style:none;display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer}
.shopping-workspace .shopping-extra>summary::before,.shopping-workspace .experience-shopping-batch>summary::before,.shopping-workspace .alltagshub-ai summary::before{content:'›';font-size:20px;color:var(--accent)}
.shopping-workspace details[open]>summary::before{transform:rotate(90deg)}
.shopping-workspace summary::-webkit-details-marker{display:none}
.shopping-workspace .alltagshub-ai{display:grid;gap:10px;align-content:start}
.shopping-ai-description,.shopping-ai-example{margin:0;line-height:1.5}
.shopping-workspace .ai-context-trigger{justify-self:start;max-width:100%;margin:0}
.shopping-workspace .shopping-management h2{margin-bottom:8px}
.kitchen-followup{margin-top:16px;padding:16px}
.kitchen-followup h2,.kitchen-followup p{margin:0 0 8px;line-height:1.45}
.kitchen-followup .experience-journey{margin:8px 0 0}
.kitchen-followup .experience-journey button{flex:0 1 auto}
.experience-shopping-focus .shopping-workspace{grid-template-columns:minmax(0,1fr)!important}
.experience-shopping-focus .shopping-workspace-side,.experience-shopping-focus .shopping-list-content>h2,.experience-shopping-focus .shopping-workflow-hint,.experience-shopping-focus .kitchen-followup,.experience-shopping-focus .shopping-empty-actions{display:none!important}
.pantry-workspace .shopping-editor{padding:16px}
.pantry-workspace .shopping-editor>.head{margin-bottom:14px;flex-wrap:wrap;gap:10px}
.pantry-workspace .pantry-core-fields,.pantry-workspace .pantry-advanced-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start;margin:0}
.pantry-workspace .pantry-core-fields>label:first-child{grid-column:1/-1}
@media(max-width:600px){.pantry-workspace .pantry-advanced-fields>label:has([data-pantry-field=list_id]),.pantry-workspace .pantry-advanced-fields>label:has([data-pantry-field=expiry]),.pantry-workspace .pantry-advanced-fields>label:has([data-pantry-field=location]),.pantry-workspace .pantry-advanced-fields>label:has([data-pantry-field=note]){grid-column:1/-1}.pantry-workspace .pantry-advanced-fields{align-items:end}.pantry-workspace input,.pantry-workspace select{min-width:0;width:100%;box-sizing:border-box}.pantry-workspace [hidden],main.kitchen-pantry-page .metrics[hidden]{display:none!important}}
.pantry-workspace label{min-width:0;overflow-wrap:anywhere;margin:0}
.pantry-workspace input:not([type=checkbox]),.pantry-workspace select{min-width:0;width:100%}
.pantry-advanced{margin:16px 0;border:1px solid var(--line);border-radius:var(--radius-control);padding:0 12px}
.pantry-advanced>summary{overflow-wrap:anywhere}
.pantry-field-group{border-top:1px solid var(--line);padding:12px 0;display:grid;gap:10px}
.pantry-field-group h3,.pantry-field-group small{margin:0;line-height:1.5}
.pantry-field-group>.checkline{min-height:44px;gap:8px}
.pantry-workspace [data-action=pantry-save]{min-height:44px}
.pantry-inventory{display:grid;gap:12px}
.pantry-history{margin-top:16px;padding:12px 16px}
.pantry-history .experience-disclosure{margin:0}
@container kitchen-page (min-width:800px){
 .shopping-workspace{grid-template-columns:minmax(0,1.8fr) minmax(260px,1fr)}
 .shopping-workspace:has(.shopping-workspace-side[hidden]){grid-template-columns:minmax(0,1fr)}
 .pantry-workspace{grid-template-columns:minmax(300px,1fr) minmax(0,1.35fr)}
 .shopping-workflow-toolbar{grid-template-columns:minmax(0,1fr) auto}
}
@container kitchen-page (max-width:450px){
 .pantry-workspace .shopping-editor,.pantry-inventory{padding:12px}
 .shopping-workflow-toolbar>.experience-shopping-mode{padding-inline:10px}
 .shopping-workspace .shopping-add-line{gap:8px}
}
/* Shopping editor: coherent spacing and secondary controls. */
:host main.kitchen-shopping-page .shopping-quick{display:grid;gap:8px;padding:14px;background:var(--surface)}
:host main.kitchen-shopping-page .shopping-quick .shopping-add-line{margin:0;gap:8px}
:host main.kitchen-shopping-page .shopping-quick .shopping-add-line label{margin:0}
:host main.kitchen-shopping-page .shopping-workspace .experience-shopping-tools{display:flex;flex-wrap:wrap;gap:0 10px;align-items:center;margin:0}
:host main.kitchen-shopping-page .experience-shopping-tools>details:not([open]){flex:1 1 auto;min-width:0}
:host main.kitchen-shopping-page .experience-shopping-tools>details[open]{flex:1 1 100%}
:host main.kitchen-shopping-page .experience-shopping-tools>.shopping-cancel{flex:0 0 auto;min-height:44px;padding:0 8px;margin:0;background:transparent;border:0;color:var(--muted);font-size:13px;box-shadow:none}
:host main.kitchen-shopping-page .shopping-list-content>section>.head{margin:0;gap:8px}
:host main.kitchen-shopping-page .shopping-list-content>section>.head h2{font-size:16px;line-height:1.35;margin:0}
:host main.kitchen-shopping-page .shopping-row{gap:6px;padding-block:6px;min-height:52px}
:host main.kitchen-shopping-page .shopping-row>button{width:44px;min-width:44px;height:44px;min-height:44px;padding:0;margin:0;background:transparent;border:1px solid var(--line);box-shadow:none}
:host main.kitchen-shopping-page .shopping-row .taskcheck{min-width:0;gap:10px;margin:0}
:host main.kitchen-shopping-page .shopping-row strong{font-size:15px}
:host main.kitchen-shopping-page .shopping-row small{font-size:12px}
@container kitchen-page (max-width:350px){:host main .grocery-amount-control{grid-template-columns:minmax(0,1fr)}}
/* Compact shopping at phone/container widths. Retain all actions and editor state. */
@container kitchen-page (max-width:600px){
 :host main.kitchen-shopping-page .pageintro{padding:12px 14px;margin-block-end:8px;gap:0}
 :host main.kitchen-shopping-page .pageintro h2{font-size:24px;line-height:1.2;margin:0}
 :host main.kitchen-shopping-page .pageintro :is(.eyebrow,p),.kitchen-shopping-page .shopping-workflow-hint{display:none}
 .kitchen-shopping-page .shopping-workflow-toolbar{margin-block-end:8px;gap:8px;align-items:start}
 .kitchen-shopping-page .shopping-workflow-toolbar>.experience-shopping-mode,.kitchen-shopping-page .shopping-workflow-toolbar .experience-shopping-source>summary{min-height:44px;font-size:14px}
 .kitchen-shopping-page .shopping-workspace,.kitchen-shopping-page .shopping-workspace-main,.kitchen-shopping-page .shopping-list-content{gap:6px}
 :host main.kitchen-shopping-page .shopping-quick{background:var(--surface);padding:10px 12px;border-radius:var(--radius-card-mobile)}
 .kitchen-shopping-page .shopping-add-line .shopping-field-label{font-size:12px;line-height:1.3}
 .kitchen-shopping-page .shopping-add-line input{font-size:16px;min-height:44px}
 .kitchen-shopping-page .shopping-add-line button.active{min-height:44px;font-size:14px;padding-inline:10px}
 .kitchen-shopping-page .shopping-workspace .experience-shopping-tools{grid-template-columns:repeat(2,minmax(0,1fr));gap:0 8px;margin-top:0}
 .kitchen-shopping-page .experience-shopping-tools>details{margin:0;padding:0}
 .kitchen-shopping-page .experience-shopping-tools>details[open]{grid-column:1/-1}
 .kitchen-shopping-page .experience-shopping-tools>details>summary{font-size:13px;min-height:44px;gap:5px;padding:0}
 .kitchen-shopping-page .shopping-list-content>h2{font-size:18px;line-height:1.25}
 .kitchen-shopping-page .shopping-list-content>.shopping-counts{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 .kitchen-shopping-page .shopping-list-content .shopping-counts>section{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:6px 10px;margin:0;min-height:36px;border-radius:10px}
 .kitchen-shopping-page .shopping-list-content .shopping-counts>section:last-child{display:none}
 .kitchen-shopping-page .shopping-list-content .shopping-counts small{font-size:11px;line-height:1.25}
 .kitchen-shopping-page .shopping-list-content .shopping-counts b{font-size:17px;line-height:1.2}
 .kitchen-shopping-page .shopping-list-content>section{padding:8px 12px}
 .kitchen-shopping-page .shopping-list-content>section:has(.module-empty){padding-block:4px}
 .kitchen-shopping-page .shopping-list-content .module-empty{padding:4px 0;gap:6px}
 .kitchen-shopping-page .shopping-list-content .module-empty .empty-mark{width:36px;height:36px}
 .kitchen-shopping-page .shopping-list-content .module-empty strong{font-size:15px}
 .kitchen-shopping-page .shopping-empty-actions{display:none}
}

@container kitchen-page (max-width:340px){
 .pantry-workspace .pantry-core-fields,.pantry-workspace .pantry-advanced-fields{grid-template-columns:minmax(0,1fr)}
}

/* A single grouped list instead of a separate card for every grocery category. */
:host main.kitchen-shopping-page .shopping-list-content>.shopping-counts{gap:0;border:1px solid var(--line);border-radius:var(--radius-control);background:var(--surface);padding:3px;box-shadow:none}
:host main.kitchen-shopping-page .shopping-list-content>.shopping-counts>section{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:44px;padding:8px 12px;margin:0;background:transparent;border:0;border-radius:0;box-shadow:none;min-width:0}
:host main.kitchen-shopping-page .shopping-list-content>.shopping-counts>section+section{border-inline-start:1px solid var(--line)}
:host main.kitchen-shopping-page .shopping-list-content>.shopping-counts>section small{font-size:12px;margin:0;line-height:1.3;color:var(--muted)}
:host main.kitchen-shopping-page .shopping-list-content>.shopping-counts>section b{font-size:17px;line-height:1.3;color:var(--ink);font-weight:650;font-variant-numeric:tabular-nums}
:host main.kitchen-shopping-page .shopping-group-stack{border:1px solid var(--line);border-radius:var(--radius-card-mobile);background:var(--surface);padding:0 12px;min-width:0}
:host main.kitchen-shopping-page .shopping-group-stack>.shopping-category-group{border:0;border-radius:0;padding:0;margin:0;background:transparent;box-shadow:none;min-width:0}
:host main.kitchen-shopping-page .shopping-group-stack>.shopping-category-group+.shopping-category-group{border-top:1px solid var(--line)}
:host main.kitchen-shopping-page .shopping-category-group>.head{margin:0;padding:10px 0 2px;gap:8px;min-width:0}
:host main.kitchen-shopping-page .shopping-category-group>.head h2,:host main.kitchen-shopping-page .shopping-category-group>h2{font-size:13px;font-weight:650;line-height:1.35;color:var(--muted);margin:0;overflow-wrap:anywhere}
:host main.kitchen-shopping-page .shopping-category-group>h2{padding-top:10px}
:host main.kitchen-shopping-page .shopping-category-group>.head .count{background:transparent;border:0;box-shadow:none;padding:0 4px;color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}
:host main.kitchen-shopping-page .shopping-category-group>.shopping-row{border:0;min-height:52px;padding:3px 0;gap:2px}
:host main.kitchen-shopping-page .shopping-category-group>.shopping-row+.shopping-row{border-top:1px solid var(--line)}
:host main.kitchen-shopping-page .shopping-category-group .taskcheck{align-items:center;min-height:44px;gap:10px;flex:1 1 0;min-width:0}
:host main.kitchen-shopping-page .shopping-item-text{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,auto);align-items:center;gap:2px 8px;min-width:0}
:host main.kitchen-shopping-page .shopping-item-text strong{font-size:15px;font-weight:600;line-height:1.35;overflow-wrap:anywhere}
:host main.kitchen-shopping-page .shopping-item-text .shopping-item-quantity{font-size:13px;font-weight:500;line-height:1.35;color:var(--muted);text-align:end;max-width:100%;overflow-wrap:anywhere}
:host main.kitchen-shopping-page .shopping-item-text .shopping-item-note{grid-column:1/-1;color:var(--muted);font-size:12px;line-height:1.3;margin:0}
:host main.kitchen-shopping-page .shopping-category-group .shopping-row button[data-action="shopping-edit"],:host main.kitchen-shopping-page .shopping-category-group .shopping-row button[data-action="shopping-delete"]{display:grid;place-items:center;flex:0 0 44px;width:44px;height:44px;min-width:44px;min-height:44px;background:transparent;border:0;box-shadow:none;color:var(--muted);margin:0;padding:0}
:host main.kitchen-shopping-page .shopping-category-group .shopping-row button svg{width:18px;height:18px;pointer-events:none}
@media(hover:hover){:host main.kitchen-shopping-page .shopping-category-group .shopping-row button:hover{background:var(--soft);color:var(--ink)}}
:host main.kitchen-shopping-page .shopping-completed-stack .shopping-row strong{color:var(--muted)}
:host main.kitchen-shopping-page.experience-shopping-focus .shopping-category-group>.shopping-row{min-height:64px}
:host main.kitchen-shopping-page.experience-shopping-focus .shopping-category-group .taskcheck{min-height:52px}
@container kitchen-page (max-width:600px){
 :host main.kitchen-shopping-page .shopping-list-content>.shopping-counts>section:last-child{display:none}
 :host main.kitchen-shopping-page .shopping-list-content>.shopping-counts>section{min-height:36px;padding:6px 8px}
 :host main.kitchen-shopping-page .shopping-group-stack{padding-inline:10px}
 :host main.kitchen-shopping-page .shopping-category-group .shopping-item-text{grid-template-columns:minmax(0,1fr)}
 :host main.kitchen-shopping-page .shopping-item-text .shopping-item-quantity{text-align:start;font-size:12px}
}
/* 0.19.7: recipe and meal planning use the available workspace, not the viewport. */
.kitchen-recipe-detail-page,.kitchen-meal-page{container:kitchen-wide / inline-size}
.kitchen-recipe-detail-page .recipe-toolbar,.kitchen-recipe-detail-page .recipe-detail-extras{max-width:860px;margin-inline:auto}
.kitchen-recipe-detail-page .recipe-toolbar{display:flex;justify-content:space-between;align-items:center;gap:8px;min-width:0}
.recipe-toolbar-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
.recipe-toolbar-actions .recipe-tools summary{width:44px;height:44px;box-sizing:border-box}
.kitchen-recipe-detail-page .recipe-detail-extras{display:grid;gap:12px}
.kitchen-recipe-detail-page .recipe-detail-extras>.experience-journey{margin:0}
.kitchen-ai-card{display:grid;gap:10px;min-width:0;align-content:start;margin:0}
.kitchen-ai-card h2,.kitchen-ai-card p,.kitchen-ai-card small{margin:0;line-height:1.5;overflow-wrap:anywhere}
.kitchen-ai-card .ai-context-trigger{justify-self:start;max-width:100%;margin:0}
.kitchen-ai-card details>summary{list-style:none;display:flex;align-items:center;gap:8px;min-height:44px}
.kitchen-ai-card details>summary::before{content:'›';font-size:20px;color:var(--accent)}
.kitchen-ai-card details[open]>summary::before{transform:rotate(90deg)}
.kitchen-ai-card details>summary::-webkit-details-marker{display:none}
.meal-workspace{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;align-items:start}
.meal-workspace-main,.meal-workspace-side{display:grid;gap:12px;min-width:0;align-content:start}
.meal-workspace-side[hidden]{display:none}
.meal-workspace-title{margin:0;font-size:var(--font-heading)}
.meal-workspace-side>section{margin:0;min-width:0;padding:14px}
.meal-workspace-side .head{margin:0 0 8px;gap:8px;align-items:center;flex-wrap:wrap}
.meal-workspace-side .head>div{flex:1 1 150px;min-width:0}
.meal-workspace-side .head h2{margin:0 0 5px}
.meal-workspace-side .head p{margin:0;line-height:1.5}
.meal-workspace-side .head button,.meal-workspace-side .experience-journey button{min-height:44px;max-width:100%;white-space:normal}
.meal-workspace-side .experience-journey{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0}
.meal-workspace-side .experience-journey button{flex:1 1 120px}
.meal-workspace-side .private-row{flex-wrap:wrap;min-width:0}
.meal-workspace-side .private-row-actions{flex-wrap:wrap;max-width:100%}
.kitchen-meal-page .meal-grid{grid-template-columns:minmax(0,1fr);gap:10px;min-width:0}
.kitchen-meal-page .meal-day{padding:14px;min-width:0}
.kitchen-meal-page .meal-day .head{gap:8px;align-items:center;margin-bottom:8px}
.kitchen-meal-page .meal-day .head h2{margin:0;min-width:0;overflow-wrap:anywhere}
.kitchen-meal-page .meal-day>p{margin:0;color:var(--muted)}
.kitchen-meal-page .meal-day [data-action=meal-add]{width:44px;height:44px;padding:0;display:grid;place-items:center;flex:none}
.kitchen-meal-page .meal-entry{flex-wrap:wrap}
.kitchen-meal-page .meal-actions{flex-wrap:wrap}
@container kitchen-wide (min-width:700px){
 .kitchen-recipe-detail-page .recipe-toolbar,.kitchen-recipe-detail-page .recipe-detail,.kitchen-recipe-detail-page .recipe-detail-extras{max-width:1160px;width:100%;box-sizing:border-box}
 .kitchen-recipe-detail-page .recipe-detail{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:14px;align-items:start}
 .kitchen-recipe-detail-page .recipe-detail>section{margin:0;min-width:0;grid-column:1/-1}
 .kitchen-recipe-detail-page .recipe-detail>.recipe-ingredients{grid-column:1}
 .kitchen-recipe-detail-page .recipe-detail>.recipe-preparation{grid-column:2}
 .kitchen-recipe-detail-page .recipe-hero:has(.recipe-images){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);align-items:stretch}
 .kitchen-recipe-detail-page .recipe-hero>.recipe-images{display:grid;gap:4px;align-content:start;min-width:0;padding:0}
 .kitchen-recipe-detail-page .recipe-hero .recipe-photo{width:100%;height:auto;max-height:300px;aspect-ratio:4/3;object-fit:cover}
 .kitchen-recipe-detail-page .recipe-hero-body{display:flex;flex-direction:column;justify-content:center;min-width:0;padding:20px;gap:12px}
 .kitchen-recipe-detail-page .recipe-hero h2{font-size:clamp(22px,2.4vw,30px);margin:0;line-height:1.25}
 .kitchen-recipe-detail-page .recipe-hero .recipe-description{margin:0}
 .kitchen-recipe-detail-page .recipe-quick-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
 .kitchen-recipe-detail-page .recipe-quick-actions button{flex:1 1 112px;min-width:0;white-space:normal}
 .kitchen-recipe-detail-page .recipe-detail-extras{margin-top:14px;grid-template-columns:minmax(0,1fr)}
 .kitchen-meal-page .meal-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .kitchen-meal-page .meal-day:last-child:nth-child(odd){grid-column:1/-1}
}
@container kitchen-wide (min-width:940px){
 .meal-workspace{grid-template-columns:minmax(0,1.8fr) minmax(260px,1fr)}
 .meal-workspace:has(.meal-workspace-side[hidden]){grid-template-columns:minmax(0,1fr)}
 .kitchen-meal-page .meal-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@container kitchen-wide (min-width:1400px){
 .kitchen-meal-page .meal-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
 .kitchen-meal-page .meal-day:last-child:nth-child(odd){grid-column:1/-1}
}
@container kitchen-wide (max-width:699px){
 .kitchen-recipe-detail-page .recipe-toolbar,.kitchen-recipe-detail-page .recipe-detail-extras{max-width:860px}
}

/* 0.19.8: meal form with intentional field hierarchy and readable controls. */
.meal-editor{container:meal-editor / inline-size;min-width:0;padding:16px}
.meal-editor>.head{margin:0 0 16px;align-items:center;gap:12px}
.meal-editor>.head h2{margin:0}
.meal-editor .meal-editor-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start;margin:0}
.meal-editor-fields label{min-width:0;margin:0}
.meal-editor-fields input:not([type=range]),.meal-editor-fields select,.meal-editor-fields textarea{width:100%;min-width:0;box-sizing:border-box}
.meal-editor-fields .meal-title-field,.meal-editor-fields .meal-note-field{grid-column:1/-1}
.meal-editor-fields .meal-note-field textarea{resize:vertical;min-height:64px}
.meal-portions-field{display:grid;gap:8px;align-content:center;padding:12px;border:1px solid var(--line);border-radius:var(--radius-control);background:var(--soft)}
.meal-portions-heading{display:flex;justify-content:space-between;align-items:center;gap:8px}
.meal-portions-heading strong{font-size:22px;color:var(--accent)}
.meal-portions-field input[type=range]{width:100%;min-width:0;margin:0;height:32px}
.meal-editor .meal-picker{margin:16px 0;padding:12px;border:1px solid var(--line);border-radius:var(--radius-control)}
.meal-editor .meal-picker summary{min-height:32px;cursor:pointer;font-weight:650}
.meal-editor .meal-picker input{width:100%;box-sizing:border-box;margin:8px 0}
.meal-picker-empty{margin:8px 0;line-height:1.5;color:var(--muted)}
.meal-suggestions{display:grid;gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid var(--line);min-width:0}
.meal-suggestions button{white-space:normal;overflow-wrap:anywhere;min-height:44px;text-align:start}
.meal-suggestions .meal-choice{display:grid;gap:4px;justify-items:start;width:100%;min-width:0}
.meal-suggestions small{display:block;color:var(--muted);line-height:1.45;overflow-wrap:anywhere}
.weekly-suggestions{display:grid;gap:12px;min-width:0;padding:16px;border:1px solid var(--line);border-radius:var(--radius-control);margin-block:12px}
.weekly-suggestions .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:12px}
.weekly-suggestions .fields>*{min-width:0}.weekly-suggestions input,.weekly-suggestions select{width:100%;min-width:0;box-sizing:border-box}
.weekly-food{min-width:0;min-inline-size:0;border:1px solid var(--line);border-radius:var(--radius-control);padding:12px;display:grid;gap:8px}.weekly-food legend{font-weight:600;max-width:100%;overflow-wrap:anywhere}.weekly-shopping{border-top:1px solid var(--line);padding-top:12px;margin-top:12px}.weekly-shopping summary{cursor:pointer;min-height:44px}.advice-row{display:grid;gap:4px;padding-block:12px;border-bottom:1px solid var(--line);overflow-wrap:anywhere}.advice-row:last-child{border-bottom:0}.advice-row button{justify-self:start;max-width:100%}.household-advice h3{margin:16px 0 4px}.household-advice{max-width:100%;box-sizing:border-box}
.family-progress-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px}.family-progress-item{display:grid;align-content:start;gap:8px;min-width:0;background:var(--soft);border-radius:var(--radius-control);padding:12px;overflow-wrap:anywhere}.family-progress-item h3{margin:0;font-size:var(--font-label)}.family-progress-item strong{font-size:22px}.family-progress-item button{min-height:44px;white-space:normal}.family-progress-item progress{width:100%}
.weekly-suggestions p{margin:0;line-height:1.45}.weekly-suggestions small{display:block;line-height:1.45;color:var(--muted);overflow-wrap:anywhere}
.weekly-suggestions button{white-space:normal;overflow-wrap:anywhere;min-height:44px}.weekly-suggestions .meal-choice{display:grid;gap:4px;justify-items:start;text-align:start;width:100%;margin-top:8px;min-width:0}
.meal-editor-actions{display:flex;justify-content:flex-end;margin-top:16px;padding-top:12px;border-top:1px solid var(--line)}
.meal-editor-actions button{min-height:44px;min-width:120px}
@container meal-editor (max-width:430px){.meal-editor .meal-editor-fields{grid-template-columns:minmax(0,1fr);gap:12px}.meal-editor-actions button{width:100%}}

.food-profile,.meal-generated-recipe,.ai-food-profiles,.ai-local-recipes,.meal-diners{border:1px solid var(--line);border-radius:var(--radius-control);padding:12px;margin:12px 0;min-width:0}
.food-profile h3,.meal-generated-recipe h3,.ai-local-recipes h3{margin:0 0 8px}
.food-profile small,.meal-generated-recipe small,.ai-local-recipes small{display:block;line-height:1.5;margin:0 0 8px}
.food-profile-fields{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))!important;gap:12px!important}
.food-profile textarea{width:100%;box-sizing:border-box;resize:vertical;min-height:64px}
.meal-generated-recipe details p{white-space:pre-wrap;overflow-wrap:anywhere}
.meal-generated-recipe summary{min-height:44px;cursor:pointer}
.meal-diners{grid-column:1/-1}
.meal-diners .checkline,.ai-food-profiles .checkline{min-height:44px;margin:0;gap:8px}
.meal-diner-list,.ai-local-results{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.ai-local-recipes input{width:100%;min-width:0}
.ai-local-results button,.ai-local-recipes button,.ai-food-profiles button{min-height:44px;white-space:normal;max-width:100%}
`;
// Analytics are derived from retained records. Only presentation choices are persisted.
const insightPrefs=new WeakMap();
function insightState(p){
 const user=p.hass?.user?.id,epoch=p.accessEpoch,old=insightPrefs.get(p);
 if(old?.user===user&&old.epoch===epoch)return old;
 let config={workload:true,kitchen:true,advice:true,dashboard:false};
 try{const saved=JSON.parse(localStorage.getItem('alltagshub:insights:v1:'+user));for(const k of Object.keys(config))if(typeof saved?.[k]==='boolean')config[k]=saved[k]}catch{}
 const state={user,epoch,config,scope:'household'};insightPrefs.set(p,state);return state;
}
function saveInsights(p,s){try{localStorage.setItem('alltagshub:insights:v1:'+s.user,JSON.stringify(s.config))}catch{}p.render()}
export function insightRecommendations(model,kitchen){
 const latest=model?.months?.at(-1),items=[];
 if(latest?.done>0&&latest.recorded<latest.done)items.push('record_time');
 if(model?.people?.some(x=>!x.id&&x.open>0))items.push('assign');
 if(kitchen?.pantry?.expiry_risk>0)items.push('expiry');
 if(kitchen?.meals?.elapsed_days>0&&kitchen.meals.planned_days<kitchen.meals.elapsed_days)items.push('meal_plan');
 return items.slice(0,4)
}
function insightView(p,t,main){
 const data=p.data?.insights;if(!data||!['stats','dashboard'].includes(p.tab)||p.ownerDocument.hidden)return;
 const s=insightState(p),canHousehold=!!data.household&&(p.data.access.role==='admin'||p.data.access.others===true),canPersonal=!!data.personal;
 if(!canHousehold)s.scope='personal';else if(!canPersonal)s.scope='household';
 const model=s.scope==='household'&&canHousehold?data.household:canPersonal?data.personal:null;
 const latest=model?.months?.at(-1),kitchen=data.kitchen||{},fmt=new Intl.NumberFormat(t('de-DE','en-GB'),{maximumFractionDigits:2}),minutes=n=>formatDuration(n),monthName=v=>displayMonth(v);
 if(p.tab==='dashboard'){
  if(!s.config.dashboard||!latest)return;
  const section=el(p,'section');section.className='insights-dashboard';
  section.append(el(p,'h3',t('Monat im Blick','Month at a Glance')),el(p,'small',latest.month+' · '+(s.scope==='household'?t('Haushalt','Household'):t('Persönlich','Personal'))),el(p,'strong',latest.done+' '+t('Aufgaben erledigt','tasks completed')),el(p,'small',latest.recorded?t('Erfasste Ist-Zeit: ','Recorded actual time: ')+formatDuration(latest.actual):t('Noch keine Ist-Zeit erfasst','No actual time recorded')),btn(p,t('Analysen öffnen','Open Insights'),()=>go(p,'stats')));
  main.append(section);return
 }
 const box=el(p,'section');box.className='household-insights';box.append(el(p,'h2',t('Haushalt im Überblick','Household Insights')),el(p,'small',''));
 const settings=el(p,'details');settings.dataset.experienceDisclosure='insight-settings';settings.open=record(p).disclosures?.['insight-settings']??false;settings.append(el(p,'summary',t('Analyseansicht anpassen','Customize Insights')));
 for(const [k,title] of [['workload',t('Zeit & Aufgabenverteilung','Time & Task Distribution')],['kitchen',t('Küche & Vorräte','Kitchen & Inventory')],['advice',t('Optimierungshinweise','Improvement Suggestions')],['dashboard',t('Monatsübersicht auf Startseite','Monthly Overview on Dashboard')]]){
  const label=el(p,'label'),input=el(p,'input');input.type='checkbox';input.checked=s.config[k];input.dataset.insightConfig=k;
  input.addEventListener('change',()=>{s.config[k]=input.checked;saveInsights(p,s)});label.append(input,el(p,'span',title));settings.append(label)
 }box.append(settings);
 if(canHousehold&&canPersonal){const options=el(p,'div');options.className='insight-options';for(const [scope,label] of [['household',t('Gemeinsam','Household')],['personal',t('Persönlich','Personal')]]){const b=btn(p,label,()=>{s.scope=scope;p.render()},scope===s.scope?'active':'');b.dataset.insightScope=scope;b.setAttribute('aria-pressed',String(scope===s.scope));options.append(b)}box.append(options)}
 const group=(title)=>{const a=el(p,'article');a.className='insight-card';a.append(el(p,'h3',title));box.append(a);return a};
 if(s.config.workload&&latest){
  const a=group(t('Monatsrückblick & Zeitaufwand','Monthly Review & Time'));
  const grid=el(p,'div');grid.className='insight-kpis';
  const values=[[latest.done,t('Erledigt','Completed')],[latest.open,t('Offen (bis heute geplant)','Open (Scheduled Through Today)')],[minutes(latest.planned),t('Planzeit','Planned Time')],[latest.recorded?minutes(latest.actual):'–',t('Erfasste Ist-Zeit','Recorded Actual Time')]];
  for(const [v,label] of values){const cell=el(p,'div');cell.append(el(p,'strong',String(v)),el(p,'small',label));grid.append(cell)}a.append(grid,el(p,'small',latest.recorded+' / '+latest.done+' '+t('erledigte Aufgaben mit Ist-Zeit','completed tasks with actual time')));
  if(latest.recorded){const diff=latest.matched_planned-latest.actual;a.append(el(p,'p',t('Plan-Ist-Differenz bei erfassten Aufgaben: ','Planned vs actual difference for recorded tasks: ')+(diff>0?'+':diff<0?'−':'')+minutes(Math.abs(diff))),el(p,'small',''))}
  const trend=group(t('Monatsverlauf','Monthly Trend')),max=Math.max(1,...model.months.map(x=>x.done+x.open));
  for(const m of model.months){const row=el(p,'div');row.className='insight-row';const bar=el(p,'progress');bar.max=max;bar.value=m.done;bar.setAttribute('aria-label',monthName(m.month)+' '+t('Erledigte Aufgaben','Completed Tasks'));row.append(el(p,'strong',monthName(m.month)),bar,el(p,'small',m.done+' / '+(m.done+m.open)));trend.append(row)}
  const people=group(t('Aufgabenverteilung & Mental Load','Task Distribution & Mental Load'));people.classList.add('insight-people');
  const total=model.people.reduce((n,x)=>n+x.planned,0);
  for(const x of model.people){const row=el(p,'div');row.className='insight-row';const bar=el(p,'progress');bar.max=Math.max(1,total);bar.value=x.planned;bar.setAttribute('aria-label',t('Anteil Planzeit','Share of planned time'));row.append(el(p,'strong',x.name||t('Nicht zugeteilt','Unassigned')),bar,el(p,'small',minutes(x.planned)+' · '+x.done+' '+t('erledigt','completed')+' · '+(x.recorded?minutes(x.actual)+' '+t('erfasst','recorded'):t('keine Ist-Zeit','no actual time'))));people.append(row)}
  people.append(el(p,'small',''))
 }
 if(s.config.kitchen){
  if(Array.isArray(kitchen.shopping)){
   const a=group(t('Einkaufsübersicht','Shopping Overview'));a.append(el(p,'small',''));
   for(const x of kitchen.shopping){const cats=p.shoppingCategories?.()||[],label=cats.find(c=>c[0]===x.category)?.[1]||x.category;const row=el(p,'div');row.className='insight-row';row.append(el(p,'strong',label),el(p,'small',x.open+' '+t('offen','open')+' · '+x.checked+' '+t('abgehakt','checked')));a.append(row)}
  }
  if(kitchen.pantry){
   const a=group(t('Verbrauch & Lebensmittelverschwendung','Consumption & Food Waste'));
   a.append(el(p,'strong',kitchen.pantry.expiry_risk+' '+t('Vorräte mit zu prüfendem Datum','stock items with dates to check')),el(p,'small',''));
   for(const x of kitchen.pantry.monthly_flows||[]){const row=el(p,'div');row.className='insight-row';row.append(el(p,'strong',fmt.format(x.consumed)+' '+x.unit+' '+t('verbraucht','consumed')),el(p,'small',fmt.format(x.discarded)+' '+x.unit+' '+t('entsorgt','discarded')));a.append(row)}
   if(!kitchen.pantry.monthly_flows?.length)a.append(el(p,'p',t('Keine Verbrauchs- oder Entsorgungsbuchungen im laufenden Monat gespeichert.','No consumption or disposal records retained for this month.')));
   for(const x of kitchen.pantry.expiry_items||[])a.append(el(p,'small',x.name+' · '+x.date));
   if(kitchen.pantry.expiry_risk)a.append(btn(p,t('Vorräte prüfen','Review Stock'),()=>go(p,'pantry')));
  }
  if(kitchen.meals){const a=group(t('Essensplanung','Meal Planning'));a.append(el(p,'strong',kitchen.meals.planned_days+' / '+kitchen.meals.elapsed_days+' '+t('Tage in diesem Monat mit Mittag- oder Abendessen im Plan','days this month with planned lunch or dinner')))}
 }
 if(s.config.advice){
  const a=group(t('Konkrete Optimierungshinweise','Practical Improvement Suggestions'));
  const labels={record_time:[t('Ist-Zeit für erledigte Aufgaben erfassen, um Planwerte besser einzuschätzen.','Record actual time for completed tasks to improve estimates.'),'stats'],assign:[t('Offene Aufgaben ohne Zuordnung gemeinsam besprechen.','Discuss open unassigned tasks together.'),'week'],expiry:[t('Datumsangaben und Zustand von Vorräten prüfen.','Review date labels and condition of stock.'),'pantry'],meal_plan:[t('Bei Bedarf freie Tage im Essensplan prüfen.','Review unplanned meal days if useful.'),'meals']};
  const items=insightRecommendations(model,kitchen);if(!items.length)a.append(el(p,'small',t('Keine Hinweise auf Basis der vorhandenen Daten.','No suggestions based on retained data.')));
  for(const key of items){const row=el(p,'div');row.className='insight-row';row.append(el(p,'span',labels[key][0]));if(labels[key][1]!=='stats'&&p.navigationGroups().flatMap(g=>g[3]).some(([k])=>k===labels[key][1]))row.append(btn(p,t('Öffnen','Open'),()=>go(p,labels[key][1])));a.append(row)}
 }
 main.append(box)
}

// Automation recipes (AH-035): a YAML preview to copy into Home Assistant. Alltagshub writes nothing here.
const recipeChoices=new WeakMap();
function yamlText(v){return JSON.stringify(String(v))}
export function automationRecipe(kind,entity,task,t){
 const id=String(entity||''),name=String(task||'')||(kind==='button'?'':t('Aufgabe','Task'));
 if(['progress_notification','progress_scene'].includes(kind)){
  const notify=kind==='progress_notification',target=(notify?/^notify\.[a-z0-9_]+$/:/^scene\.[a-z0-9_]+$/).test(id)?id:'';
  const title=t('Gemeinsamer Haushaltsmeilenstein','Shared Household Milestone');
  const action=notify?`  - action: ${target||'notify.mobile_app_replace_me'}\n    data:\n      title: "Alltagshub"\n      message: ${yamlText(t('Ihr habt gemeinsam ein neues Haushaltslevel erreicht!','You reached a new household level together!'))}\n`:`  - action: scene.turn_on\n    target:\n      entity_id: ${target||'scene.replace_me'}\n`;
  return {trigger:t('Freigegebener gemeinsamer Stufenaufstieg','Shared level-up with consent'),effect:notify?t('Neutrale Erfolgsmeldung an die Companion App','Neutral success message to the Companion App'):t('Ausgewählte Lichtszene wird aktiviert','Selected light scene is activated'),undo:t('Automatisierung in Home Assistant deaktivieren oder löschen','Disable or delete the automation in Home Assistant'),yaml:`alias: ${yamlText('Alltagshub: '+title)}\ntriggers:\n  - trigger: event\n    event_type: alltagshub_household_milestone\nconditions:\n  - condition: time\n    after: "07:00:00"\n    before: "22:00:00"\nactions:\n${action}mode: single\n`};
 }
 if(kind==='nfc')return {trigger:t('NFC-Tag wird gescannt','NFC tag is scanned'),effect:t('Aufgabe von heute wird erledigt','Today\'s task is completed'),undo:t('Aufgabe im Alltagshub wieder öffnen; Automatisierung in HA löschen','Reopen the task in Alltagshub; delete the automation in HA'),yaml:`alias: ${yamlText(t('Alltagshub: ','Alltagshub: ')+name+' per NFC')}\ntriggers:\n  - trigger: tag\n    tag_id: ${yamlText(id||'TAG-ID')}\nactions:\n  - action: haushalt_planer.complete_task\n    data:\n      task: ${yamlText(name)}\nmode: single\n`};
 if(kind==='washer')return {trigger:t('Leistung der Waschmaschine 5 Minuten unter 5 W','Washing machine power below 5 W for 5 minutes'),effect:t('Aufgabe von heute wird erledigt','Today\'s task is completed'),undo:t('Aufgabe im Alltagshub wieder öffnen; Automatisierung in HA löschen','Reopen the task in Alltagshub; delete the automation in HA'),yaml:`alias: ${yamlText(t('Alltagshub: ','Alltagshub: ')+name+t(' nach Waschgang',' after wash'))}\ntriggers:\n  - trigger: numeric_state\n    entity_id: ${id||'sensor.waschmaschine_leistung'}\n    below: 5\n    for:\n      minutes: 5\nactions:\n  - action: haushalt_planer.complete_task\n    data:\n      task: ${yamlText(name)}\nmode: single\n`};
 if(kind==='vacuum')return {trigger:t('Saugroboter kehrt nach dem Saugen zur Station zurück','Robot vacuum returns to its dock after cleaning'),effect:t('Aufgabe von heute wird erledigt','Today\'s task is completed'),undo:t('Aufgabe im Alltagshub wieder öffnen; Automatisierung in HA löschen. Tipp: Die Geräteverknüpfung in der Aufgabe kann das auch ohne Automatisierung.','Reopen the task in Alltagshub; delete the automation in HA. Tip: the device link in the task does this without an automation.'),yaml:`alias: ${yamlText(t('Alltagshub: ','Alltagshub: ')+name+t(' durch Saugroboter',' by robot vacuum'))}\ntriggers:\n  - trigger: state\n    entity_id: ${id||'vacuum.saugroboter'}\n    from: cleaning\n    to: docked\nactions:\n  - action: haushalt_planer.complete_task\n    data:\n      task: ${yamlText(name)}\nmode: single\n`};
 return {trigger:t('Taster wird gedrückt','Button is pressed'),effect:t('Artikel landet auf der Einkaufsliste','Item is added to the shopping list'),undo:t('Artikel von der Liste löschen; Automatisierung in HA löschen','Delete the item from the list; delete the automation in HA'),yaml:`alias: ${yamlText(t('Alltagshub: ','Alltagshub: ')+(name||t('Milch','Milk'))+t(' auf die Liste',' to the list'))}\ntriggers:\n  - trigger: state\n    entity_id: ${id||'event.taster'}\nactions:\n  - action: haushalt_planer.add_shopping_item\n    data:\n      name: ${yamlText(name||t('Milch','Milk'))}\nmode: single\n`};
}
function renderAutomationRecipes(p,t){
 const box=p.shadowRoot?.querySelector('[data-automation-recipes]');if(!box||box.childNodes.length)return;
 const st=recipeChoices.get(p)||{kind:'nfc',entity:'',task:''};recipeChoices.set(p,st);
 const kinds=[['nfc',t('NFC-Tag erledigt eine Aufgabe','NFC tag completes a task'),/^tag\./],['washer',t('Waschmaschine fertig','Washing machine finished'),/^sensor\./],['vacuum',t('Saugroboter fertig','Robot vacuum finished'),/^vacuum\./],['button',t('Taster setzt Artikel auf die Liste','Button adds an item to the list'),/^(event|input_button|button|binary_sensor)\./]];
 const cfg=p.data?.preferences||{};
 if(cfg.challenges_enabled&&cfg.progress_mode==='family'&&cfg.progress_ha)kinds.push(['progress_notification',t('Haushaltsmeilenstein: Companion App','Household milestone: Companion App'),/^notify\./],['progress_scene',t('Haushaltsmeilenstein: Lichtszene','Household milestone: light scene'),/^scene\./]);
 const intro=el(p,'p',t('Wähle eine Vorlage. Alltagshub zeigt dir die fertige Automatisierung, du kopierst sie in Home Assistant (Einstellungen → Automationen → neu → YAML bearbeiten). Hier wird nichts angelegt.','Pick a recipe. Alltagshub shows the finished automation and you copy it into Home Assistant (Settings → Automations → new → Edit in YAML). Nothing is created here.'));
 const mk=(label,options,value,key)=>{const l=el(p,'label',label),sel=el(p,'select');for(const [v,n] of options){const o=el(p,'option',n);o.value=v;sel.append(o)}sel.value=value;sel.addEventListener('change',()=>{st[key]=sel.value;if(key==='kind')st.entity='';box.replaceChildren();renderAutomationRecipes(p,t)});l.append(sel);return l};
 const kind=kinds.find(k=>k[0]===st.kind)||kinds[0];
 const milestone=kind[0].startsWith('progress_');
 const entities=(kind[0]==='progress_notification'?Object.keys(p.hass?.services?.notify||{}).map(id=>'notify.'+id):Object.keys(p.hass?.states||{})).filter(id=>kind[2].test(id)).sort().slice(0,300);
 const tasks=[...new Set((p.data?.tasks||[]).map(x=>x.name).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const fields=el(p,'div');fields.className='fields';
 fields.append(mk(t('Vorlage','Recipe'),kinds.map(k=>[k[0],k[1]]),kind[0],'kind'),mk(milestone?t('Ziel in HA','Target in HA'):t('Auslöser in HA','Trigger in HA'),[['',kind[0]==='nfc'?t('Tag-ID später eintragen','Fill in tag ID later'):t('Bitte wählen','Please select')],...entities.map(id=>[id,p.hass.states[id]?.attributes?.friendly_name||id])],entities.includes(st.entity)?st.entity:'','entity'));
 if(kind[0]!=='button'&&!milestone)fields.append(mk(t('Aufgabe','Task'),[['',t('Bitte wählen','Please select')],...tasks.map(n=>[n,n])],tasks.includes(st.task)?st.task:'','task'));
 const r=automationRecipe(kind[0],milestone&&!entities.includes(st.entity)?'':st.entity,kind[0]==='button'?'':st.task,t);
 const facts=el(p,'dl');facts.className='automation-facts';for(const [k,v] of [[t('Auslöser','Trigger'),r.trigger],[t('Wirkung','Effect'),r.effect],[t('Rückgängig','Undo'),r.undo]]){facts.append(el(p,'dt',k),el(p,'dd',v))}
 const code=el(p,'pre',r.yaml);code.className='automation-yaml';code.setAttribute('aria-label','YAML');
 const copy=el(p,'button',t('YAML kopieren','Copy YAML'));copy.type='button';copy.className='active';copy.addEventListener('click',async e=>{e.stopPropagation();try{await navigator.clipboard.writeText(r.yaml);copy.textContent=t('Kopiert','Copied')}catch(_){copy.textContent=t('Bitte von Hand markieren','Please select it by hand')}});
 box.append(intro,fields);if(milestone&&!entities.includes(st.entity)){copy.disabled=true;box.append(el(p,'small',t('Wähle ein verfügbares Ziel, bevor du die Vorlage kopierst.','Select an available target before copying the recipe.')))}box.append(facts,code,copy);
}

// Shopping budget (AH-036): totals people type in after shopping. No bank data, no price estimates.
const budgetOpen=new WeakMap(),budgetLimitOpen=new WeakMap();
export function parseMoney(value){const s=withoutSign(value);if(!/^-?\d{1,7}([.,]\d{1,2})?$/.test(s))return null;return Math.round(Number(s.replace(',','.'))*100)}
function renderBudget(p,t){
 const b=p.data?.shopping_budget,main=p.shadowRoot?.querySelector('main');
 if(p.tab!=='shopping'||!b||!main||p.data.access?.restricted||p.demoActive||p.shoppingSource&&p.shoppingSource!=='local'||main.querySelector('.shopping-budget'))return;
 const money=c=>formatMoney((c||0)/100,t('de-DE','en-GB'));
 const box=el(p,'details');box.className='shopping-budget';box.open=budgetOpen.get(p)===true;box.addEventListener('toggle',()=>budgetOpen.set(p,box.open));
 const head=el(p,'summary'),total=el(p,'span',money(b.spent_cents)+(b.budget_cents?' '+t('von','of')+' '+money(b.budget_cents):''));total.className='shopping-budget-total';
 head.append(el(p,'span',t('Einkaufsbudget','Shopping Budget')),total);
 const body=el(p,'div');body.className='shopping-budget-body';box.append(head,body);
 if(b.budget_cents){
  const state=el(p,'div'),bar=el(p,'progress'),over=b.remaining_cents<0;state.className='shopping-budget-state';
  bar.max=b.budget_cents;bar.value=Math.max(0,Math.min(b.spent_cents,b.budget_cents));bar.setAttribute('aria-label',t('Budget verbraucht','Budget Used'));
  const rest=el(p,'p',over?t('Budget überschritten um','Over budget by')+' '+money(-b.remaining_cents):t('Noch verfügbar:','Still available:')+' '+money(b.remaining_cents));rest.className=over?'pantry-warning':'caption';
  state.append(bar,rest);body.append(state);
 }
 const send=async(payload,done)=>{if(p.busy)return;p.busy=true;try{p.data=await p.request('change',payload);done?.()}catch(e){p.error=e.message||String(e)}finally{p.busy=false;p.render()}};
 // One field and its button share a line; Enter does the same as the button.
 const entry=(text,value,action,primary,run)=>{
  const row=el(p,'div'),label=el(p,'label',text),input=el(p,'input'),go=el(p,'button',action);row.className='shopping-budget-entry';input.inputMode='decimal';input.value=value;label.append(input);
  go.type='button';if(primary)go.className='active';go.addEventListener('click',e=>{e.stopPropagation();run(input)});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();go.click()}});
  row.append(label,go);return {row,input}};
 const refundLabel=el(p,'label'),refund=el(p,'input');refundLabel.className='checkline';refund.type='checkbox';refundLabel.append(refund,el(p,'span',t('Rückerstattung','Refund')));
 // The same amount can go to the shared kitty, so that nobody has to enter it twice.
 const poolLabel=el(p,'label'),pool=el(p,'input');poolLabel.className='checkline';pool.type='checkbox';pool.dataset.budgetKitty='';pool.checked=householdType(p)==='flat';poolLabel.append(pool,el(p,'span',t('Für alle bezahlt: auch in die Kasse','Paid for everyone: into the kitty too')));poolLabel.hidden=p.data.preferences?.kitty_enabled!==true||!p.data.self_person||(p.data.people||[]).length<2;
 const spend=entry(priced(t('Betrag nach dem Einkauf (€)','Amount after shopping (€)')),'',t('Einkauf eintragen','Log Shopping'),true,input=>{const c=parseMoney(input.value);if(!c||c<=0){p.error=t('Bitte einen Betrag wie 85,50 eingeben.','Enter an amount like 85.50.');p.render();return}const all=p.data.people||[],cents=refund.checked?-c:c;send({action:'shopping_spend_add',cents,...(pool.checked&&!poolLabel.hidden?{kitty:{title:t('Einkauf','Groceries'),payer:p.data.self_person,people:Object.fromEntries(all.map(x=>[x.id,1]))}}:{})})});
 spend.input.placeholder=t('85,50','85.50');spend.input.dataset.budgetAmount='true';
 const log=el(p,'div');log.className='shopping-budget-log';log.append(spend.row,poolLabel,refundLabel);body.append(log);
 if(b.entries?.length){
  const list=el(p,'div');list.className='shopping-budget-list';list.append(el(p,'h3',t('Einkäufe in diesem Monat','Purchases This Month')));
  for(const x of b.entries){const line=el(p,'div');line.className='advice-row';line.append(el(p,'strong',money(x.cents)),el(p,'small',displayDate(x.date)+(x.actor?' · '+x.actor:'')));const del=el(p,'button','×');del.type='button';del.setAttribute('aria-label',t('Buchung löschen: ','Delete booking: ')+money(x.cents));del.dataset.action='budget-delete';del.addEventListener('click',async e=>{e.stopPropagation();if(await p.confirmDialog(t('Diese Buchung löschen?','Delete this booking?')))send({action:'shopping_spend_delete',id:x.id})});line.append(del);list.append(line)}
  body.append(list);
 }
 // The monthly amount is set once, so it stays folded and does not look like part of logging a purchase.
 const limit=el(p,'details');limit.className='shopping-budget-limit';limit.open=budgetLimitOpen.get(p)===true;limit.addEventListener('toggle',()=>budgetLimitOpen.set(p,limit.open));
 const set=entry(priced(t('Monatsbudget (€, 0 = ohne)','Monthly budget (€, 0 = none)')),b.budget_cents?String(b.budget_cents/100).replace('.',t(',','.')):'0',t('Budget speichern','Save Budget'),false,input=>{const c=parseMoney(input.value);if(c===null||c<0){p.error=t('Bitte einen Betrag wie 400 eingeben.','Enter an amount like 400.');p.render();return}send({action:'shopping_budget_set',monthly_cents:c},()=>budgetLimitOpen.set(p,false))});
 limit.append(el(p,'summary',b.budget_cents?t('Monatsbudget ändern','Change Monthly Budget'):t('Monatsbudget festlegen','Set a Monthly Budget')),set.row);
 const note=el(p,'p',t('Nur Beträge, die ihr selbst eintragt. Keine Bankanbindung. Kinder und Gäste sehen das Budget nicht.','Only amounts you type in yourselves. No bank connection. Children and guests do not see the budget.'));note.className='caption';
 body.append(limit,note);
 main.append(box);
}
// Account-scoped in-memory feedback. Never replay a previous account's success.
const progressSessions=new WeakMap();
function progressFeedback(p,t){
 const d=p.data,c=d?.challenges,options=c?.profile?.options;
 if(!d?.self_person||!d.preferences?.challenges_enabled||!options?.feedback||options.participating===false||
    d.access?.restricted||p.accessGate||p.demoActive||!p.hass?.user?.id){progressSessions.delete(p);return}
 const key=JSON.stringify([p.hass.user.id,p.accessEpoch,d.self_person,c.mode,d.week]);
 const values=new Map(),won=new Map(),win=(id,badge,message)=>{values.set(id,message+': '+badgeTitle(badge,t));won.set(id,badge)};
 if(c.personal?.goal_met)values.set('goal',t('Wochenziel erreicht','Weekly Goal Reached'));
 if(c.mode!=='minimal'){
  for(const m of c.missions||[])if(m.status==='completed')values.set('m'+m.id,t('Mission geschafft','Mission Completed'));
  for(const b of c.shared?.badges||[])if(b.date)win('b'+b.id,b,t('Gemeinsames Abzeichen erreicht','Household Badge Earned'));
  if(c.profile.level>1)values.set('l'+c.profile.level,t('Neue Stufe erreicht','Level Up'));
  if(c.shared?.level>1)values.set('h'+c.shared.level,t('Neue Haushaltslevel erreicht','Household Level Up'));
  if(c.features?.badges!==false){
   if(c.profile.catalog)for(const badge of c.profile.catalog){if(badge.unlocked)win('a'+badge.id,badge,t('Abzeichen erreicht','Badge Earned'))}
   else for(const n of [1,5,10,50,100,250,500,1000])if(c.profile.completed>=n)values.set('t'+n,t('Aufgabenabzeichen verdient','Task Badge Earned'));
  }
 }
 let state=progressSessions.get(p);
 if(state?.key!==key){progressSessions.set(p,{key,seen:new Set(values.keys())});return}
 const notices=new Set(),fresh=[];
 for(const [id,message] of values)if(!state.seen.has(id)){state.seen.add(id);notices.add(message);if(won.has(id))fresh.push(won.get(id))}
 if(!notices.size||options.weekly_only&&state.shown||p.ownerDocument?.hidden)return;
 if(options.feedback_quiet){
  const clock=new Intl.DateTimeFormat('en-GB',{timeZone:p.platformClient.timeZone(),hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
  const start=options.feedback_start||'22:00',end=options.feedback_end||'07:00';
  if(start<end?start<=clock&&clock<end:clock>=start||clock<end)return;
 }
 const main=p.shadowRoot?.querySelector('main');
 if(!main)return;
 const msg=p.ownerDocument.createElement('div');msg.setAttribute('role','status');msg.className='progress-feedback';
 main.prepend(msg);state.shown=true;
 // The badge itself comes first in the text: a new one is the reason for the message.
 const words=[...notices].sort((a,b)=>Number(b.includes(': '))-Number(a.includes(': '))).slice(0,2).join(' · ');
 queueMicrotask(()=>{if(!msg.isConnected)return;const text=p.ownerDocument.createElement('span');text.textContent=words;msg.classList.toggle('has-badge',fresh.length>0);msg.append(...fresh.slice(0,2).map(b=>badgeNode(p.ownerDocument,b)),text)});
 setTimeout(()=>msg.remove(),6000);
}

// Every page gets both, the first before and the second after its parts are in place.
const PAGE_CSS=STUDIO_CSS+FUEL_CHART_CSS+SHOPPING_STATS_CSS+AUDIT070_CSS+TASK_WORKSPACE_CSS+RELEASE077_CSS+KITCHEN081_CSS,FINAL_CSS=PREMIUM_VISUAL_CSS+AUDIT083_CSS+BADGE_CSS+POLISH088_CSS+HOME089_CSS;
export function installExperienceUI(Panel,locale){
 Panel.prototype.startShoppingMode=function(){startShopping(this)};
 installTaskWorkspace(Panel,locale);
 const originalEditor=Panel.prototype.hasActiveEditor;
 Panel.prototype.hasActiveEditor=function(ignoreStudio=false){return !ignoreStudio&&!!record(this).studioDraft||originalEditor.call(this)};
 
 const t=(de,en)=>locale==='de'?de:en,original=Panel.prototype.render,connect=Panel.prototype.connectedCallback,disconnect=Panel.prototype.disconnectedCallback;
 const originalPictures=Panel.prototype.loadRecipePictures;if(typeof originalPictures==='function')Panel.prototype.loadRecipePictures=function(id){const key=JSON.stringify([this.hass?.user?.id,this.accessEpoch,this.pictureEpoch,id,this.recipeCurrent()?.images||[]]);return coalescedRead(this,key,()=>originalPictures.call(this,id))};
 Panel.prototype.familyHolidayLabel=function(event){return schoolBreakLabel(this,t,event)};
 // Ingredients sent from a recipe get the catalogue category of their name (0.62.0).
 const originalRecipeRows=Panel.prototype.recipeShoppingRows;if(typeof originalRecipeRows==='function')Panel.prototype.recipeShoppingRows=function(...args){const rows=originalRecipeRows.apply(this,args),known=new Set((this.shoppingCategories?.()||[]).map(x=>x[0]));return rows.map(row=>{if(row.category&&row.category!=='other')return row;const hit=grocerySearch(row.name,locale==='de'?'de':'en',this.data?.shopping_products||[],3).find(x=>known.has(x.category));return hit?{...row,category:hit.category}:row})};
 Panel.prototype.connectedCallback=function(){this._experienceNetwork=()=>{if(this.isConnected&&!this.activeDialog)this.render()};this._experienceVisibility=()=>{if(this.ownerDocument.hidden){stopChildSpeech(this);const r=states.get(this);if(r){delete r.familyOverview;delete r.schoolBreak}if(this.isConnected&&!this.activeDialog&&['family','dashboard'].includes(this.tab))this.render()}};this.ownerDocument.addEventListener('visibilitychange',this._experienceVisibility);this.ownerDocument.defaultView?.addEventListener('online',this._experienceNetwork);this.ownerDocument.defaultView?.addEventListener('offline',this._experienceNetwork);this._wallClockTick=setInterval(()=>updateWallClock(this),15000);connect.call(this);const w=this.ownerDocument.defaultView;if(w?.ResizeObserver){let studioFrame=0;const followSize=()=>{studioFrame=0;if(!this.isConnected)return;const toolbar=this.shadowRoot?.querySelector('.studio-toolbar');if(!toolbar||this.tab!=='dashboard'||this.busy||this.activeDialog||this.hasActiveEditor?.()||record(this).studioDraft||this.shadowRoot.querySelector('.device-settings,.setup-progress,.mobile-more-panel,.access-panel,details.today-card-settings[open]'))return;
 const current=studioDevice(this);if(toolbar.dataset.studioDevice===current)return;
 // Without any custom layout, legacy CSS already handles the viewport. Avoid replacing
 // its DOM and focus during resize; the edit action resolves the current device itself.
 if(!this.shadowRoot.querySelector('.studio-grid')&&!Array.isArray(this.dashboardLayout?.studio?.[current])){toolbar.dataset.studioDevice=current;return}
 this.render()};
 // Drawing inside the observer changes sizes it is still reporting, which browsers raise as an error. The next frame is safe.
 this._studioObserver=new w.ResizeObserver(()=>{if(!studioFrame)studioFrame=w.requestAnimationFrame(followSize)});this._studioObserver.observe(this)}};
 Panel.prototype.disconnectedCallback=function(){stopChildSpeech(this);this.ownerDocument.removeEventListener('visibilitychange',this._experienceVisibility);this.ownerDocument.defaultView?.removeEventListener('online',this._experienceNetwork);this.ownerDocument.defaultView?.removeEventListener('offline',this._experienceNetwork);clearInterval(this._wallClockTick);this._studioObserver?.disconnect();const r=states.get(this);if(r)stopTimer(r);states.delete(this);insightPrefs.delete(this);batchStates.delete(this);pictureReads.delete(this);disconnect.call(this)};
 Panel.prototype.render=function(){if(this.getAttribute('lang')!==(locale==='en'?'en':'de'))this.setAttribute('lang',locale==='en'?'en':'de');const focus=this.shadowRoot?.activeElement?.dataset?.workspaceRoute,oldTab=this.tab;const r=record(this);if(r.childSpeech&&(r.childSpeech.scope!==this.platformClient.requestScope()||this.data?.access?.role!=='child'||this.accessGate||this.accessAdmin||this.accessPersonal))stopChildSpeech(this);if(this.tab!=='family'||r.familyOverview&&sharedFamilyScope(this)!==r.familyOverview.scope)delete r.familyOverview;if(!schoolBreakScope(this))delete r.schoolBreak;r.disclosures??=Object.create(null);if(!this.activeDialog&&(permitted(this)||this.data?.access?.role==='child'&&!this.accessGate&&!this.accessAdmin&&!this.accessPersonal))for(const d of this.shadowRoot.querySelectorAll('details[data-experience-disclosure]'))r.disclosures[d.dataset.experienceDisclosure]=d.open;original.call(this);if(this.activeDialog)return;if(this.accessAdmin){childRewardAdminUI(this,t);if(this.hass?.user?.is_admin&&this.data?.settings_unlocked&&this.data.preferences?.family_enabled===true){const main=this.shadowRoot.querySelector('main');if(main)childHelpUI(this,t,main,true)}for(const profile of this.accessAdmin.profiles||[]){if(profile.role==='child'&&profile.child_wallet===true&&['adventure','explorer','teen'].includes(profile.child_dashboard)){const section=[...this.shadowRoot.querySelectorAll('[data-access-user]')].find(x=>x.dataset.accessUser===profile.id);if(section&&this.hass?.user?.is_admin&&this.data?.settings_unlocked)childWalletPanel(this,t,section,profile.id)}}return}if(!childDashboardSummary(this.data)||this.data?.access?.child_wallet!==true)delete r.walletViews;if(!(childDashboardSummary(this.data)&&this.data?.preferences?.child_family_plan_enabled===true)&&!(permitted(this)&&['dashboard','family'].includes(this.tab)&&this.data?.preferences?.family_enabled===true))delete r.sharedPlan;if(r.childRewardAdmin||!childDashboardSummary(this.data)||this.data?.preferences?.child_rewards_enabled!==true){delete r.childRewardAdmin;delete r.childRewardViews}if(!permitted(this)){if(!this.data&&this.error&&!this.accessGate)this.shadowRoot.append(el(this,'style',css),el(this,'style',PAGE_CSS),el(this,'style',FINAL_CSS));stopTimer(r);batchStates.delete(this);delete r.shoppingFocus;childDashboardUI(this,t);childRewardAdminUI(this,t);if(this.demoActive){const main=this.shadowRoot.querySelector('main');if(main){workspaceSidebar(this,t,main,true);if(this.demoPage==='family')demoChildPreview(this,t,main);this.shadowRoot.append(el(this,'style',PAGE_CSS),el(this,'style',FINAL_CSS))}}return}if(this.tab!=='shopping'||this.shoppingSource!=='local'){batchStates.delete(this);delete r.shoppingFocus;}const main=this.shadowRoot.querySelector('main');if(!main)return;this.shadowRoot.append(el(this,'style',css));if(discreetWall(this,t,main))return;if(this.ownerDocument.defaultView?.navigator.onLine===false){const notice=el(this,'div',t('Offline – angezeigte Daten können veraltet sein. Änderungen werden nicht zur späteren Übertragung gespeichert.','Offline – displayed data may be stale. Changes are not queued for later transmission.'));notice.className='experience-offline';notice.setAttribute('role','status');main.prepend(notice)}const today=dashboard(this,t,main);familyProgressUI(this,t,main);sharedFamilyPlanUI(this,t,main);familyRewardExamples(this,t,main);shopping(this,t,main);nativeImportUI(this,t,main);shoppingLayout(this,t,main);shoppingWorkspace(this,t,main);shoppingAmountUI(this,t,main);groceryAutocomplete(this,t,main);shoppingFormPolish(this,t,main);shoppingFocus(this,t,main);pantryWorkspace(this,t,main);stockReviewUI(this,t,main);recipeImportDialog(this,t,main);recipeLibraryLayout(this,t,main);kitchenJourney(this,t,main);mealImpactUI(this,t,main);weekCopyUI(this,t,main);kitchenWideLayout(this,t,main);visualWeekMeals(this,main);deviceLayout(this,t,main);family(this,t,main);familyLayout(this,t,main);financeOverviewLayout(this,t,main);progressLayout(this,t,main);familyAgendaUI(this,t,main);kitchen(this,r,t,main);tablet(this,t,main);refineOverview(this,t,main);workspaceSidebar(this,t,main);workspaceDashboard(this,t,main,today);insightView(this,t,main);contentFirst(this,t,main);dashboardStudio(this,t,main);this.shadowRoot.append(el(this,'style',PAGE_CSS));formatVisibleDates(main);this.shadowRoot.append(el(this,'style',FINAL_CSS));if(focus&&oldTab===this.tab){const target=[...main.querySelectorAll('[data-workspace-route]')].find(x=>x.dataset.workspaceRoute===focus);if(target?.getClientRects().length&&!target.disabled)target.focus({preventScroll:true})}};
 {const rendered=Panel.prototype.render;Panel.prototype.render=function(){rendered.call(this);if(!this.activeDialog){renderAutomationRecipes(this,t);renderBudget(this,t);renderShoppingStats(this,t);progressFeedback(this,t)}}}
}

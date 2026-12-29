import {homeOn,timeOff} from './homeoffice-days.js?v=0.93.0-beta.2';
import {tomorrowRows} from './task-help.js?v=0.93.0-beta.2';
import {formatMoney} from './money.js?v=0.93.0-beta.2';
import {paintAvatar} from './person-photo.js?v=0.93.0-beta.2';
import {tomorrowCard} from './tomorrow-ui.js?v=0.93.0-beta.2';
import {careCard,careList,careOn,openDoses} from './care-ui.js?v=0.93.0-beta.2';
import {cycleCard} from './cycle-ui.js?v=0.93.0-beta.2';
import {homeName,householdType} from './household-words.js?v=0.93.0-beta.2';
import {flatWidget} from './flat-cards.js?v=0.93.0-beta.2';
import {tripWidget} from './trips-card.js?v=0.93.0-beta.2';
import {dueMarkup,tripDues} from './trip-due.js?v=0.93.0-beta.2';
import {vitalsWidget} from './vitals-card.js?v=0.93.0-beta.2';
import {petCard} from './pets-card.js?v=0.93.0-beta.2';
import {plansOf,planName,timetableCard} from './timetable-card.js?v=0.93.0-beta.2';
import {todoCard,todoLists} from './todos-ui.js?v=0.93.0-beta.2';
import {messageCard} from './messages-ui.js?v=0.93.0-beta.2';
import {connectedCard} from './connected-ui.js?v=0.93.0-beta.2';
import {MODULE_WIDGETS,moduleEnabled,moduleNames,moduleRenderers} from './module-widgets.js?v=0.93.0-beta.2';
import {FUEL_METRICS,fuelChart,fuelFormat,fuelLabels,fuelSeries,fuelSummary} from './fuel-chart.js?v=0.93.0-beta.2';
import {renderDailyBrief} from './ai-ui.js?v=0.93.0-beta.2';
// Dashboard Studio (0.63.0): personal, device specific start page layouts.
// Widgets only read the permission filtered snapshot that the panel already holds and
// reuse the existing write handlers (data-toggle, data-shopping-toggle, navigation).
// Layouts are stored per Home Assistant account and device class in the dashboard store.
import {badgeEarned,badgeNode,badgeTitle,earnedBadges,nextBadges} from './badges.js?v=0.93.0-beta.2';
import {navIconSvg} from './design-system.js?v=0.93.0-beta.2';

export const STUDIO_SIZES=Object.freeze(['s','m','l','xl']);
export const STUDIO_DEVICES=Object.freeze(['desktop','tablet','mobile','kiosk']);
export const STUDIO_MAX_WIDGETS=24;
const KEY=/^[a-z][a-z0-9-]{0,23}$/;

// Widget catalogue. group: library section. multi: can be added more than once.
// settings: which options the widget offers.
const PROGRESS_LABELS=Object.freeze({
 'my-level':['Mein Alltagslevel','My Everyday Level'],
 'my-xp':['Hubits bis zum nächsten Alltagslevel','Hubits to next everyday level'],
 'weekly-goal':['Mein Wochenziel','My Weekly Goal'],
 'my-mission':['Meine Mission','My Mission'],
 'household-level':['Haushaltslevel','Household Level'],
 'my-badges':['Letzte Erfolge','Recent Achievements'],
 'reward-balance':['Belohnungsguthaben','Reward Balance'],
 'shared-mission':['Gemeinsame Mission','Shared Mission'],
 'my-streak':['Erfolgsserie','Streak'],
});
export const STUDIO_WIDGETS=Object.freeze({
 ...Object.fromEntries(Object.keys(PROGRESS_LABELS).map(id=>[id,{group:'motivation',icon:({'my-level':'people-view','my-xp':'stats','weekly-goal':'week','household-level':'dashboard','my-badges':'star','reward-balance':'rewards','shared-mission':'family','my-streak':'my-tasks'})[id]||'challenges',size:'m',route:id==='reward-balance'?'rewards':'challenges',module:id,settings:[]}])),
 'ai-brief':{group:'organize',icon:'note',size:'m',route:null,module:'aiBrief',settings:[]},
 tasks:{group:'organize',icon:'my-tasks',size:'l',route:'my-tasks',multi:true,settings:['person','range','limit']},
 calendar:{group:'organize',icon:'week',size:'l',route:'week',module:'week',settings:['limit']},
 tomorrow:{group:'organize',icon:'week',size:'l',route:null,settings:[]},
 family:{group:'organize',icon:'family',size:'m',route:'family',settings:[]},
 overdue:{group:'organize',icon:'notifications',size:'m',route:'week',settings:['person','limit']},
 projects:{group:'organize',icon:'projects',size:'m',route:'projects',module:'projects',settings:['limit']},
 meals:{group:'kitchen',icon:'meals',size:'m',route:'meals',module:'meals',settings:[]},
 shopping:{group:'kitchen',icon:'shopping',size:'m',route:'shopping',module:'shopping',settings:['limit']},
 pantry:{group:'kitchen',icon:'pantry',size:'m',route:'pantry',module:'pantry',settings:['limit']},
 maintenance:{group:'home',icon:'maintenance',size:'m',route:'maintenance',module:'maintenance',settings:['limit']},
 hints:{group:'home',icon:'notifications',size:'m',route:null,settings:[]},
 fuel:{group:'home',icon:'vehicles',size:'m',route:'vehicles',module:'fuel',multi:true,settings:['vehicle','metric']},
 medicine:{group:'organize',icon:'medicine',size:'m',route:'medicine',module:'medicine',settings:[]},
 cycle:{group:'organize',icon:'cycle',size:'m',route:'cycle',module:'cycle',settings:[]},
 timetable:{group:'organize',icon:'timetable',size:'m',route:'timetable',module:'timetable',multi:true,settings:['plan','range']},
 pets:{group:'organize',icon:'pets',size:'m',route:'pets',module:'pets',multi:true,settings:['pet','limit']},
 kitty:{group:'organize',icon:'kitty',size:'m',route:'kitty',module:'kitty',settings:['limit']},
 booking:{group:'organize',icon:'booking',size:'m',route:'booking',module:'booking',settings:['limit']},
 polls:{group:'organize',icon:'polls',size:'m',route:'polls',module:'polls',settings:['limit']},
 board:{group:'organize',icon:'board',size:'m',route:'board',module:'board',settings:['limit']},
 trips:{group:'organize',icon:'trips',size:'m',route:'trips',module:'trips',settings:['limit']},
 vitals:{group:'organize',icon:'vitals',size:'m',route:'vitals',module:'vitals',settings:[]},
 messages:{group:'organize',icon:'messages',size:'m',route:'messages',module:'messages',settings:[]},
 connected:{group:'organize',icon:'connected',size:'m',route:'connected',module:'connected',settings:[]},
 todos:{group:'organize',icon:'todos',size:'m',route:'todos',module:'todos',multi:true,settings:['list','limit']},
 ...MODULE_WIDGETS,
 weather:{group:'home',icon:'sun',size:'s',route:null,module:'weather',settings:['weather']},
 waste:{group:'home',icon:'waste',size:'s',route:null,module:'waste',settings:['waste']},
 budget:{group:'kitchen',icon:'finance',size:'s',route:'shopping',module:'budget',settings:[]},
 notes:{group:'motivation',icon:'note',size:'m',route:null,multi:true,settings:['text']},
 challenges:{group:'motivation',icon:'challenges',size:'m',route:'challenges',module:'challenges',settings:[]},
 quick:{group:'motivation',icon:'plus',size:'m',route:null,settings:[]},
 // 0.80 (#183): opens a Home Assistant dashboard, for example from a wall tablet in kiosk mode.
 'ha-link':{group:'home',icon:'home',size:'s',route:null,multi:true,settings:['path']},
 // 0.77: a native section of a module page. Never offered in the library.
 section:{group:'page',icon:'templates',size:'xl',route:null,multi:true,internal:true,settings:['hidden']}
});
const LIMITS=[3,5,8,12];
// Same rule as dashboard.py: an internal Home Assistant path such as /lovelace or /dashboard-wall/kitchen.
const HA_PATH=/^\/(?:[a-z0-9_-]{1,100}(?:\/[a-z0-9_-]{1,100}){0,3})?$/;
// Dashboards the signed-in account can open; HA keeps them in hass.panels.
export function haDashboards(hass,t){return Object.values(hass?.panels||{}).filter(x=>x?.component_name==='lovelace'&&typeof x.url_path==='string'&&HA_PATH.test('/'+x.url_path)).map(x=>['/'+x.url_path,x.url_path==='lovelace'?t('Übersicht','Overview'):String(x.title||x.url_path)])}
export function openHomeAssistant(win,path){const target=HA_PATH.test(path||'')?path:'/';win.history.pushState(null,'',target);win.dispatchEvent(new CustomEvent('location-changed',{detail:{replace:false}}))}

// Templates hold layout metadata only and are filtered against the current access.
export const STUDIO_PRESETS=Object.freeze({
 overview:[['tasks','l'],['calendar','s'],['meals','m'],['shopping','m'],['family','m'],['hints','m']],
 focus:[['tasks','xl'],['calendar','l'],['hints','s']],
 family:[['calendar','l'],['family','s'],['tasks','m'],['meals','m'],['shopping','m']],
 kitchen:[['meals','l'],['shopping','s'],['pantry','m'],['tasks','m']],
 compact:[['tasks','s'],['calendar','s'],['shopping','s'],['family','s'],['meals','m'],['hints','m']],
 wall:[['calendar','l'],['family','s'],['tasks','m'],['meals','m'],['shopping','m'],['hints','xl']]
});
export function studioPreset(key,allowed){
 const entries=Object.hasOwn(STUDIO_PRESETS,key)?STUDIO_PRESETS[key]:[];
 return entries.filter(([id])=>allowed.has(id)).map(([id,size])=>({id,size}));
}

function cleanSettings(id,value,{personal=true}={}){
 const spec=STUDIO_WIDGETS[id]?.settings||[],out={};
 if(!value||typeof value!=='object'||Array.isArray(value))return out;
 if(spec.includes('person')&&personal&&typeof value.person==='string'&&value.person.length<=64)out.person=value.person;
 if(spec.includes('pet')&&personal&&typeof value.pet==='string'&&/^[0-9a-f]{1,64}$/.test(value.pet))out.pet=value.pet;
 if(spec.includes('plan')&&personal&&typeof value.plan==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(value.plan))out.plan=value.plan;
 if(spec.includes('vehicle')&&personal&&typeof value.vehicle==='string'&&value.vehicle.length<=64)out.vehicle=value.vehicle;
 if(spec.includes('list')&&personal&&typeof value.list==='string'&&value.list&&value.list.length<=64)out.list=value.list;
 if(spec.includes('metric')&&FUEL_METRICS.includes(value.metric))out.metric=value.metric;
 if(spec.includes('range')&&['today','week'].includes(value.range))out.range=value.range;
 if(spec.includes('limit')&&LIMITS.includes(value.limit))out.limit=value.limit;
 if(spec.includes('weather')&&typeof value.entity==='string'&&/^weather\.[a-z0-9_]{1,200}$/.test(value.entity))out.entity=value.entity;
 if(spec.includes('waste')&&typeof value.entity==='string'&&/^calendar\.[a-z0-9_]{1,200}$/.test(value.entity))out.entity=value.entity;
 if(spec.includes('text')&&personal&&typeof value.text==='string'&&value.text.length<=500)out.text=value.text;
 if(spec.includes('path')&&typeof value.path==='string'&&HA_PATH.test(value.path))out.path=value.path;
 if(spec.includes('hidden')&&value.hidden===true)out.hidden=true;
 return out;
}
// Validates and normalises one device layout. Unknown entries make the document invalid.
export function studioItems(items,allowed=null,{personal=true,max=STUDIO_MAX_WIDGETS}={}){
 if(!Array.isArray(items)||items.length>max)throw Error('invalid-layout');
 const seen=new Set(),result=[];
 for(const item of items){
  if(!item||typeof item!=='object'||Array.isArray(item)||!Object.hasOwn(STUDIO_WIDGETS,item.id)||!STUDIO_SIZES.includes(item.size??'m'))throw Error('invalid-layout');
  const key=item.key===undefined?item.id:item.key;
  if(typeof key!=='string'||!KEY.test(key)||seen.has(key)||(key!==item.id&&!key.startsWith(item.id+'-'))||(!STUDIO_WIDGETS[item.id].multi&&key!==item.id))throw Error('invalid-layout');
  seen.add(key);
  if(allowed&&!allowed.has(item.id))continue;
  const row={id:item.id,size:item.size??'m'};if(key!==item.id)row.key=key;
  const settings=cleanSettings(item.id,item.settings,{personal});if(Object.keys(settings).length)row.settings=settings;
  result.push(row);
 }
 return result;
}
const itemKey=item=>item.key||item.id;

// Transfer documents never contain people or household data, only widgets, sizes and options.
export function studioTransferItems(items,allowed=null){return studioItems(items,allowed,{personal:false})}
export function studioTransferExport(items){
 return JSON.stringify({format:'alltagshub-dashboard-layout',version:2,widgets:studioTransferItems(items)},null,2);
}
export function studioTransferImport(text,allowed=null){
 if(typeof text!=='string'||text.length>16384)throw Error('invalid-layout');
 let value;try{value=JSON.parse(text)}catch{throw Error('invalid-layout')}
 if(!value||value.format!=='alltagshub-dashboard-layout'||![1,2].includes(value.version))throw Error('invalid-layout');
 return studioTransferItems(value.widgets,allowed);
}

// Adapt a layout from another device: phones get no XL, kiosk gets nothing smaller than M.
export function studioAdapt(items,device){
 return items.map(x=>{
  let size=x.size;
  if(device==='mobile'&&size==='xl')size='l';
  if(device==='kiosk'&&size==='s')size='m';
  return {...x,size,...(x.settings?{settings:{...x.settings}}:{})};
 });
}

export function studioDevice(p,phoneViewport){
 const mode=p.getAttribute('data-device-mode');
 if(mode==='kiosk')return 'kiosk';
 if(phoneViewport(p))return 'mobile';
 return mode==='tablet'||(p.renderPass?.width??p.getBoundingClientRect().width)<1000?'tablet':'desktop';
}

// Rows of tasks a widget shows, filtered by person and range.
export function studioTaskRows(data,{person='',range='today',overdueOnly=false}={}){
 const map=new Map();
 for(const r of [...(data.rows||[]),...(data.overdue||[])]){
  if(!r?.id||r.skipped)continue;
  if(person&&r.person!==person)continue;
  map.set(r.id,r);
 }
 const today=String(data.today||'');
 let rows=[...map.values()];
 if(overdueOnly)rows=rows.filter(r=>r.date<today&&!r.done);
 else if(range==='today')rows=rows.filter(r=>r.date<=today);
 return rows.sort((a,b)=>Number(!!a.done)-Number(!!b.done)||String(a.date).localeCompare(String(b.date))||String(a.name||'').localeCompare(String(b.name||'')));
}

export function renderStudio(p,t,main,h){
 const grid=main.querySelector('.experience-today-grid'),hero=main.querySelector('.dashboard-hero');
 if(p.tab!=='dashboard'||!grid||!hero||p.demoActive||!h.permitted(p))return;
 renderStudioScope(p,t,main,h,dashboardScope(p,t,main,h,grid,hero));
}
// The start page scope: classic grid until customized, legacy options folded into the studio.
function dashboardScope(p,t,main,h,grid,hero){
 return {
  key:'dashboard',hero,presets:true,
  active:()=>p.tab==='dashboard',
  stored:()=>p.dashboardLayout?.studio||{},
  persist:(base,device,items)=>({...base,studio:{...(base.studio||{}),[device]:items}}),
  defaults:({allowed,device,legacy})=>{const base=[{id:'tasks',size:device==='mobile'?'l':'l'},{id:'calendar',size:'m'}];for(const id of ['meals','shopping','family','hints'])if(allowed.has(id)&&(legacy[id]!==false))base.push({id,size:'m'});return base.filter(x=>allowed.has(x.id))},
  text:{customize:t('Startseite anpassen','Customize Start Page'),edit:t('Startseite bearbeiten','Edit Start Page'),saved:t('Startseite gespeichert.','Dashboard saved.'),region:t('Widgets der Startseite','Start Page Widgets')},
  placeCustomize(button){
   // One entry point: the older start options live in the studio's More panel (AH-026).
   const startOptions=hero.querySelector('[data-today-customize]');if(startOptions){startOptions.hidden=true;startOptions.setAttribute('aria-hidden','true')}
   const settings=main.querySelector('.today-card-settings');if(settings)settings.hidden=true;
   (hero.querySelector('.today-hero-actions')||hero).append(button);
  },
  placeToolbar(entry){(main.querySelector('.today-card-settings')||hero).after(entry)},
  moreExtras(panel){const fields=h.homeLayoutFields?.(p,t);if(!fields)return;const box=h.el(p,'div');box.className='studio-start-options';box.dataset.studioStartOptions='true';box.append(h.el(p,'h4',t('Startansicht','Start View')),fields);
   const evening=h.el(p,'label'),tick=h.el(p,'input');evening.className='studio-evening';tick.type='checkbox';tick.dataset.studioEvening='true';tick.checked=h.todayCards(p).evening;tick.disabled=p.busy||p.demoActive;tick.addEventListener('change',()=>h.setTodayCard(p,'evening',tick.checked));evening.append(tick,h.el(p,'span',t('Abends Morgen im Blick zeigen','Show tomorrow at a glance in the evening')));fields.append(evening);panel.append(box)},
  beforeMount(){
   const legacySettings=main.querySelector('.today-card-settings');
   for(const input of legacySettings?.querySelectorAll('[data-today-card-toggle]')||[])input.closest('label').hidden=true;
   const legacyReset=legacySettings?.querySelector('[data-today-card-reset]');if(legacyReset)legacyReset.hidden=true;
  },
  mount(studio,{device}){
   const hints=main.querySelector('.today-attention');
   if(hints&&!studio.contains(hints))hints.hidden=true;
   grid.replaceWith(studio);
   main.querySelector('.experience-today')?.setAttribute('data-studio-active','true');
   // Wall tablets keep the clock and weather header, the widgets replace the classic grid.
   if(['tablet','kiosk'].includes(device)){const wall=main.querySelector('.experience-tablet');if(wall){wall.querySelector('.experience-wall-grid')?.remove();wall.classList.add('studio-wall-header');hero.after(wall);h.updateWallClock(p)}}
  }
 };
}
// Generic studio: start page, module pages (with native sections) and own pages.
export function renderStudioScope(p,t,main,h,scope){
 const {el,btn,go,record,permitted,todayCards,phoneViewport}=h;
 const r=record(p),hero=scope.hero;
 // A draft belongs to one page; another page keeps its own normal view until edited.
 const draft=r.studioDraft?.scope===scope.key?r.studioDraft:null;
 const data=p.data,doc=p.ownerDocument,device=draft?.device||studioDevice(p,phoneViewport);
 const sections=scope.sections||null;
 const routes=new Set(p.navigationGroups().flatMap(g=>g[3]).map(([key])=>key));
 const prefs=data.preferences||{};
 const weatherStates=p.platformClient?.entityStates?.('weather')||{},calendarStates=p.platformClient?.entityStates?.('calendar')||{};
 const enabled={aiBrief:scope.key==='dashboard'&&prefs.ai_enabled===true&&!data.access?.restricted,weather:Object.keys(weatherStates).length>0,waste:Object.keys(calendarStates).length>0,budget:!!data.shopping_budget&&routes.has('shopping'),week:routes.has('week'),projects:routes.has('projects')||(data.projects||[]).length>0,meals:routes.has('meals'),shopping:routes.has('shopping'),pantry:routes.has('pantry'),maintenance:routes.has('maintenance'),fuel:routes.has('vehicles')&&(data.vehicles||[]).length>0,medicine:careOn(p)&&routes.has('medicine'),cycle:routes.has('cycle'),pets:routes.has('pets'),timetable:routes.has('timetable'),kitty:routes.has('kitty'),booking:routes.has('booking'),polls:routes.has('polls'),board:routes.has('board'),trips:routes.has('trips'),vitals:routes.has('vitals'),todos:routes.has('todos'),messages:routes.has('messages'),connected:routes.has('connected'),challenges:!!data.challenges&&prefs.challenges_enabled!==false};
 Object.assign(enabled,moduleEnabled(p,routes));
 const names=moduleNames(t);
 const game=data.challenges;
 const personal=enabled.challenges&&game.profile&&game.profile.options?.participating!==false&&!data.access?.restricted&&device!=='kiosk';
 const detailed=personal&&game.mode!=='minimal';
 Object.assign(enabled,{
  'my-level':detailed,'my-xp':detailed,'weekly-goal':personal&&game.personal,'my-mission':detailed&&prefs.progress_missions!==false,
  'household-level':enabled.challenges&&game.shared,'my-badges':detailed&&prefs.progress_badges!==false,
  'reward-balance':detailed&&prefs.rewards_enabled&&Number.isInteger(data.family_focus?.personal?.reward_points),
  'shared-mission':detailed&&prefs.progress_missions!==false,'my-streak':detailed&&game.profile.series
 });
 const allowed=new Set(Object.entries(STUDIO_WIDGETS).filter(([id,w])=>id==='section'?!!sections:!w.module||enabled[w.module]).map(([id])=>id));
 const familyRoute=routes.has('family')?'family':routes.has('people-view')?'people-view':null;
 const label=id=>PROGRESS_LABELS[id]?t(...PROGRESS_LABELS[id]):names[id]?names[id][0]:({'ai-brief':t('KI-Tagesbriefing','AI Daily Briefing'),tasks:t('Aufgaben','Tasks'),calendar:t('Kalender','Calendar'),tomorrow:t('Morgen im Blick','Tomorrow at a Glance'),family:homeName(p,t),overdue:t('Überfällig','Overdue'),projects:t('Projekte','Projects'),meals:t('Essensplan','Meal Plan'),shopping:t('Einkaufsliste','Shopping List'),pantry:t('Vorräte','Pantry'),maintenance:t('Hauswartung','Maintenance'),fuel:t('Tankverlauf','Fuel History'),medicine:t('Medikamente','Medicines'),cycle:t('Zyklus','Cycle'),pets:t('Haustiere','Pets'),timetable:t('Stundenplan','Timetable'),kitty:t('Kasse','Kitty'),booking:t('Reservieren','Booking'),polls:t('Abstimmungen','Polls'),board:t('Pinnwand','Board'),trips:t('Reisen','Trips'),vitals:t('Gesundheitswerte','Health Readings'),todos:t('To-dos','To-Dos'),messages:t('Nachrichten','Messages'),connected:t('Verbundene Haushalte','Connected Households'),hints:t('Hinweise','Reminders'),challenges:t('Wochenziele','Weekly Goals'),quick:t('Schnellaktionen','Quick Actions'),weather:t('Wetter','Weather'),waste:t('Abfuhr','Collection'),budget:t('Einkaufsbudget','Shopping Budget'),notes:t('Notiz','Note'),'ha-link':t('Home Assistant','Home Assistant'),section:t('Seitenbereich','Page Section')})[id];
 const describe=id=>PROGRESS_LABELS[id]?t(...PROGRESS_LABELS[id]):names[id]?names[id][1]:({'ai-brief':t('Optionale Planungsideen auf Basis von Anzahlen','Optional planning ideas based on counts'),tasks:t('Offene und erledigte Aufgaben, zum Abhaken','Open and done tasks, tick them off'),calendar:t('Termine von heute und die Woche','Today’s events and the week'),tomorrow:t('Termine, Essen, Einkauf und Aufgaben für morgen','Appointments, meals, shopping and tasks for tomorrow'),family:t('Wer heute was zu tun hat','Who has what to do today'),overdue:t('Was liegen geblieben ist','What has been left'),projects:t('Fortschritt deiner Projekte','Progress of your projects'),meals:t('Was es heute zu essen gibt','What’s for food today'),shopping:t('Offene Artikel, zum Abhaken','Open items, tick them off'),pantry:t('Was knapp wird oder abläuft','What runs low or expires'),maintenance:t('Fällige Wartungen','Upkeep that is due'),fuel:t('Verbrauch, Preis oder Kosten als Diagramm','Consumption, price or cost as a chart'),medicine:t('Was heute noch genommen wird','What is still to be taken today'),cycle:t('Zyklustag und nächste Periode, für alle sichtbar, die deine Startseite sehen','Cycle day and next period, visible to everyone who sees your start page'),pets:t('Füttern, Gassi und was bald ansteht','Feeding, walks and what is coming up'),timetable:t('Wann Schule ist, was ausfällt und was mitkommt','When school is on, what is cancelled and what to pack'),kitty:t('Wer wem wie viel schuldet','Who owes whom how much'),booking:t('Was gerade frei oder belegt ist','What is free or taken right now'),polls:t('Offene Fragen, zum Abstimmen mit einem Tipp','Open questions, vote with one tap'),board:t('Hausregeln, Kontakte und was alle wissen müssen','House rules, contacts and what everybody needs to know'),trips:t('Die nächste Reise und was noch in den Koffer muss','The next trip and what still has to be packed'),vitals:t('Letzte Werte, Tagesplan und Hinweise','Latest values, plan for today and hints'),todos:t('Eigene Listen, zum Beispiel für die Arbeit','Your own lists, for example for work'),messages:t('Neue Nachrichten, für alle sichtbar, die deine Startseite sehen','New messages, visible to everyone who sees your start page'),connected:t('Was verbundene Haushalte gerade mit dir teilen','What connected households share with you right now'),hints:t('Gesammelte Hinweise von heute','Today’s collected reminders'),challenges:t('Punkte und gemeinsame Ziele','Points and shared goals'),quick:t('Häufige Aktionen mit einem Tipp','Common actions in one tap'),weather:t('Aktuelles Wetter aus Home Assistant','Current weather from Home Assistant'),waste:t('Nächste Abholung aus einem Kalender','Next pickup from a calendar'),budget:t('Ausgaben und Rest im Monat','Spent and left this month'),notes:t('Eigener Text, auch mehrfach','Your own text, also several'),'ha-link':t('Öffnet ein Home-Assistant-Dashboard','Opens a Home Assistant dashboard')})[id];
 const groups=[['organize',t('Organisation','Organisation')],['kitchen',t('Küche & Einkauf','Kitchen & Shopping')],['home',t('Zuhause','Home')],['motivation',t('Motivation & Schnellzugriff','Motivation & Shortcuts')]];
 const deviceNames={desktop:t('Desktop','Desktop'),tablet:t('Tablet','Tablet'),mobile:t('Smartphone','Phone'),kiosk:t('Wandtablet','Wall Tablet')};
 const legacy=todayCards(p);
 const max=sections?32:STUDIO_MAX_WIDGETS;
 // Module pages: every current native section appears once. A section missing from the saved
 // layout (for example a date group that was empty when the page was saved) keeps its natural
 // place after the closest earlier native section instead of jumping to the end.
 const withSections=items=>{if(!sections||!items)return items;const known=new Set(items.filter(x=>x.id==='section').map(x=>x.key));const out=items.filter(x=>x.id!=='section'||sections.has(x.key));const order=[...sections.keys()];for(const [index,key] of order.entries()){if(known.has(key))continue;let at=-1;for(let i=index-1;i>=0&&at<0;i--)at=out.findIndex(x=>x.id==='section'&&x.key===order[i]);const item={id:'section',key,size:'xl'};if(at>=0)out.splice(at+1,0,item);else{const first=out.findIndex(x=>x.id==='section');out.splice(first<0?out.length:first,0,item)}known.add(key)}return out};
 const defaults=()=>withSections(scope.defaults({allowed,device,legacy}));
 const stored=scope.stored()||{};
 const other=STUDIO_DEVICES.find(d=>d!==device&&Array.isArray(stored[d])&&stored[d].length);
 const safe=items=>{try{return studioItems(items,allowed,{max})}catch{return null}};
 // A device without its own layout gets one generated from another device (adaptive start).
 const storedHere=Array.isArray(stored[device])?withSections(safe(stored[device])):null;
 const generated=!storedHere&&other?withSections(studioAdapt(safe(stored[other])||defaults(),device)):null;
 const edit=draft?.device===device?draft:null;
 const layout=edit?edit.items:storedHere||generated;
 const live=()=>permitted(p)&&record(p)===r&&scope.active()&&!p.busy&&!p.activeDialog&&!p.hasActiveEditor?.(true)&&!p.shadowRoot.querySelector('.device-settings');
 const OWN={waste:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',note:'M5 4h10l4 4v12H5zM15 4v4h4M8 12h8M8 16h6',undo:'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',templates:'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6',eyeoff:'M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 4.4-1M9.9 9.9a3 3 0 0 0 4.2 4.2'};
 const icon=key=>{let svg;if(OWN[key]){svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(k,v);const path=doc.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',OWN[key]);svg.append(path)}else svg=navIconSvg(doc,key);svg.classList.add('studio-icon');return svg};
 const focusAfter=key=>{if(!key)return;const node=[...p.shadowRoot.querySelectorAll('[data-studio-focus]')].find(x=>x.dataset.studioFocus===key);if(node&&!node.disabled)node.focus({preventScroll:true})};
 const redraw=key=>{p.render();focusAfter(key)};
 const announce=text=>{r.studioMessage=text;doc.defaultView?.setTimeout(()=>{const region=p.shadowRoot?.querySelector('[data-studio-live]');if(region)region.textContent=text},30)};
 const snapshot=()=>JSON.stringify(edit.items);
 const change=(fn,focus)=>{if(!live()||!edit)return;edit.history.push(snapshot());if(edit.history.length>40)edit.history.shift();fn();redraw(focus)};
 const undo=()=>{if(!edit?.history.length||!live())return;edit.items=JSON.parse(edit.history.pop());redraw('undo');announce(t('Rückgängig gemacht.','Undone.'))};
 const start=()=>{if(!live()){if(permitted(p)&&scope.active()&&!p.busy&&p.hasActiveEditor?.(true))p.editorNotice?.();return}const base=layout||defaults();r.studioDraft={scope:scope.key,device,items:base.map(x=>({...x,...(x.settings?{settings:{...x.settings}}:{})})),history:[],panel:'',settingsOpen:''};redraw('studio-done');announce(t('Bearbeitungsmodus. Änderungen werden erst mit Fertig gespeichert.','Edit mode. Changes are saved only with Done.'))};
 const cancel=()=>{delete r.studioDraft;redraw('studio-edit')};
 const save=async()=>{
  if(!live())return;p.busy=true;let saved=false;
  try{
   const base=p.dashboardLayout||p.dashboardDefault();
   const result=await p.request('dashboard',{action:'save',layout:scope.persist(base,device,edit.items)});
   if(record(p)!==r)return;p.dashboardLayout=result;p.dashboardLoaded=true;delete r.studioDraft;p.notice=scope.text.saved;saved=true;
  }catch(error){if(record(p)===r)p.notice=String(error?.message||t('Speichern fehlgeschlagen.','Saving failed.'))}
  finally{p.busy=false;if(record(p)===r){p.render();if(saved){focusAfter('studio-edit');(scope.heroSelector?p.shadowRoot.querySelector(scope.heroSelector):p.shadowRoot.querySelector('.dashboard-hero'))?.scrollIntoView?.({block:'start'})}}}
 };

 // Normal mode: one quiet entry point next to the start options.
 const entry=el(p,'div');entry.className='studio-toolbar';entry.dataset.studioDevice=device;entry.dataset.studioEditing=String(!!edit);
 const live_region=el(p,'p');live_region.className='studio-live';live_region.dataset.studioLive='true';live_region.setAttribute('aria-live','polite');if(edit&&r.studioMessage)live_region.textContent=r.studioMessage;if(!edit)delete r.studioMessage;
 if(!edit){
  const customize=btn(p,'',start,'studio-customize');customize.dataset.studioFocus='studio-edit';customize.dataset.studioEdit='true';
  customize.append(icon('edit-general'),el(p,'span',scope.text.customize));
  scope.placeCustomize(customize);
  entry.hidden=true;
 }else{
  const bar=el(p,'div');bar.className='studio-editbar';
  const title=el(p,'div');title.className='studio-editbar-title';
  const chip=el(p,'span',deviceNames[device]);chip.className='studio-device-chip';chip.title=t('Dieses Layout gilt nur für diese Geräteart.','This layout applies to this device type only.');if(studioDevice(p,phoneViewport)!==device)chip.textContent=t('Du bearbeitest weiterhin ','Still editing ')+deviceNames[device];
  title.append(el(p,'strong',scope.text.edit),chip);
  const tools=el(p,'div');tools.className='studio-editbar-tools';
  const panelButton=(key,text,iconKey)=>{const b=btn(p,'',()=>{edit.panel=edit.panel===key?'':key;redraw('panel-'+key)},'studio-tool');b.setAttribute('aria-label',text);b.dataset.studioPanel=key;b.dataset.studioFocus='panel-'+key;b.setAttribute('aria-pressed',String(edit.panel===key));b.append(icon(iconKey),el(p,'span',text));return b};
  const undoButton=btn(p,'',undo,'studio-tool');undoButton.dataset.studioUndo='true';undoButton.dataset.studioFocus='undo';undoButton.disabled=!edit.history.length;undoButton.setAttribute('aria-label',t('Rückgängig','Undo'));undoButton.append(icon('undo'),el(p,'span',t('Rückgängig','Undo')));
  tools.append(panelButton('library',t('Widget','Widget'),'plus'),...(scope.presets?[panelButton('presets',t('Vorlagen','Templates'),'templates')]:[]),undoButton,panelButton('more',t('Mehr','More'),'more'));
  const finish=el(p,'div');finish.className='studio-editbar-finish';
  const cancelButton=btn(p,t('Abbrechen','Cancel'),cancel);cancelButton.dataset.studioCancel='true';
  const done=btn(p,t('Fertig','Done'),save,'active');done.dataset.studioDone='true';done.dataset.studioFocus='studio-done';
  finish.append(cancelButton,done);
  bar.append(title,tools,finish);
  const note=el(p,'small',t('Änderungen werden erst mit Fertig übernommen.','Changes are applied only with Done.'));note.className='studio-editbar-note';
  entry.append(bar,note);
  if(edit.panel)entry.append(studioPanel());
 }
 entry.append(live_region);

 function studioPanel(){
  const panel=el(p,'section');panel.className='studio-panel';panel.dataset.studioPanelOpen=edit.panel;
  const close=btn(p,'×',()=>{edit.panel='';redraw('panel-'+key)},'studio-panel-close');const key=edit.panel;close.setAttribute('aria-label',t('Schließen','Close'));
  if(key==='library'){
   const head=el(p,'div');head.className='studio-panel-head';head.append(el(p,'h3',t('Widget hinzufügen','Add Widget')),close);panel.append(head);
   const search=el(p,'input');search.type='search';search.value=edit.query||'';search.placeholder=t('Widgets suchen','Search widgets');search.setAttribute('aria-label',search.placeholder);search.dataset.studioSearch='true';
   const list=el(p,'div');list.className='studio-library-list';panel.append(search,list);
   const fill=()=>{
    list.replaceChildren();const q=search.value.trim().toLocaleLowerCase();let count=0;
    for(const [group,groupName] of groups){
     const ids=Object.keys(STUDIO_WIDGETS).filter(id=>!STUDIO_WIDGETS[id].internal&&STUDIO_WIDGETS[id].group===group&&allowed.has(id)&&(!q||label(id).toLocaleLowerCase().includes(q)||describe(id).toLocaleLowerCase().includes(q)));
     if(!ids.length)continue;
     const section=el(p,'div');section.className='studio-library-group';section.append(el(p,'h4',groupName));
     for(const id of ids){
      count++;const w=STUDIO_WIDGETS[id],present=edit.items.some(x=>x.id===id),card=el(p,'div');card.className='studio-library-item';card.dataset.studioLibraryItem=id;
      const copy=el(p,'div');copy.append(el(p,'strong',label(id)),el(p,'small',describe(id)));
      const add=btn(p,present&&!w.multi?t('Hinzugefügt','Added'):t('Hinzufügen','Add'),()=>change(()=>{let key=id,n=2;while(edit.items.some(x=>itemKey(x)===key))key=id+'-'+n++;const item={id,size:device==='mobile'&&w.size==='xl'?'l':w.size};if(key!==id)item.key=key;edit.items.push(item);edit.query=search.value;announce(label(id)+' '+t('hinzugefügt','added'))},'add-'+id));
      add.dataset.studioAdd=id;add.dataset.studioFocus='add-'+id;add.disabled=present&&!w.multi||edit.items.length>=max;
      const art=el(p,'span');art.className='studio-library-icon';art.append(icon(w.icon));
      card.append(art,copy,add);section.append(card);
     }
     list.append(section);
    }
    if(!count)list.append(el(p,'p',t('Keine passenden Widgets.','No matching widgets.')));
   };
   search.addEventListener('input',()=>{edit.query=search.value;fill()});fill();
  }else if(key==='presets'){
   const head=el(p,'div');head.className='studio-panel-head';head.append(el(p,'h3',t('Vorlagen','Templates')),close);panel.append(head);
   panel.append(el(p,'p',t('Eine Vorlage ersetzt nur den Entwurf. Mit Abbrechen bleibt alles wie vorher.','A template replaces only the draft. Cancel keeps everything as before.')));
   const list=el(p,'div');list.className='studio-preset-list';
   for(const [preset,name,desc] of [
    ['overview',t('Alltag','Everyday'),t('Ausgewogene Übersicht','Balanced Overview')],
    ['focus',t('Mein Tag','My Day'),t('Aufgaben und Termine zuerst','Tasks and events first')],
    ['family',householdType(p)==='family'?t('Familienzentrale','Family Hub'):t('Für alle zu Hause','For everyone at home'),t('Termine und gemeinsame Aufgaben','Events and shared tasks')],
    ['kitchen',t('Küche & Einkauf','Kitchen & Shopping'),t('Essen, Einkauf und Vorräte','Meals, shopping and pantry')],
    ['compact',t('Minimalistisch','Minimal'),t('Nur das Wesentliche','Just the essentials')],
    ['wall',t('Wandtablet','Wall Tablet'),t('Große Karten für den Kiosk-Modus','Large cards for kiosk mode')]
   ]){
    const items=studioPreset(preset,allowed);if(!items.length)continue;
    const choice=btn(p,'',()=>change(()=>{edit.items=studioAdapt(items,device);edit.panel='';announce(name+' '+t('übernommen','applied'))},'studio-done'),'studio-preset');choice.dataset.studioPreset=preset;
    const preview=el(p,'span');preview.className='studio-preset-preview';preview.setAttribute('aria-hidden','true');
    for(const item of items){const tile=el(p,'i');tile.dataset.size=item.size;preview.append(tile)}
    choice.append(preview,el(p,'strong',name),el(p,'small',desc));list.append(choice);
   }
   panel.append(list);
  }else if(key==='more'){
   const head=el(p,'div');head.className='studio-panel-head';head.append(el(p,'h3',t('Mehr','More')),close);panel.append(head);
   scope.moreExtras?.(panel);
   panel.append(el(p,'h4',t('Layout übertragen','Transfer Layout')));
   panel.append(el(p,'p',t('Übertragen werden nur Widgets, Größen und Optionen, keine Personen und keine Haushaltsdaten.','Only widgets, sizes and options are transferred, no people and no household data.')));
   const row=el(p,'div');row.className='studio-transfer-row';
   const source=el(p,'select');source.dataset.studioTransferSource='true';source.setAttribute('aria-label',t('Layout übernehmen von','Copy Layout From'));
   const placeholder=el(p,'option',t('Von Gerät übernehmen …','Copy from device …'));placeholder.value='';source.append(placeholder);
   for(const d of STUDIO_DEVICES){if(d===device||!Array.isArray(stored[d])||!stored[d].length)continue;const o=el(p,'option',deviceNames[d]);o.value=d;source.append(o)}
   source.disabled=source.options.length===1;
   const copy=btn(p,t('Übernehmen','Copy'),()=>{if(!source.value)return;const next=safe(stored[source.value]);if(!next){edit.message=t('Dieses Layout ist ungültig.','This layout is invalid.');redraw();return}change(()=>{edit.items=withSections(studioAdapt(next,device));edit.message=t('Layout in den Entwurf übernommen.','Layout copied to draft.')},'studio-done')});
   copy.dataset.studioTransferCopy='true';copy.disabled=true;source.addEventListener('change',()=>{copy.disabled=!source.value});
   row.append(source,copy);panel.append(row);
   const files=el(p,'div');files.className='studio-transfer-row';
   const exportButton=btn(p,t('Exportieren','Export'),()=>{try{const w=doc.defaultView,blob=new w.Blob([studioTransferExport(edit.items)],{type:'application/json'}),url=w.URL.createObjectURL(blob),link=el(p,'a');link.href=url;link.download='alltagshub-dashboard-layout.json';doc.body.append(link);link.click();link.remove();w.setTimeout(()=>w.URL.revokeObjectURL(url),1000)}catch{edit.message=t('Export fehlgeschlagen.','Export failed.');redraw()}});
   exportButton.dataset.studioTransferExport='true';
   const file=el(p,'input');file.type='file';file.accept='.json,application/json';file.className='studio-transfer-file';file.id='studio-layout-import-file';file.dataset.studioTransferFile='true';file.setAttribute('aria-label',t('Layout-Datei importieren','Import Layout File'));
   const fileLabel=el(p,'label',t('Importieren','Import'));fileLabel.className='studio-file-trigger';fileLabel.htmlFor=file.id;
   file.addEventListener('change',async()=>{const chosen=file.files?.[0];if(!chosen||!live())return;try{if(chosen.size>16384)throw Error('invalid-layout');const raw=await chosen.text();if(!live()||record(p).studioDraft!==edit)return;const next=withSections(studioTransferImport(raw,allowed));change(()=>{edit.items=studioAdapt(next,device);edit.message=t('Layout importiert. Prüfe den Entwurf und tippe auf Fertig.','Layout imported. Check the draft and tap Done.')})}catch{if(record(p).studioDraft!==edit)return;edit.message=t('Diese Datei ist kein gültiges Alltagshub-Layout.','This file is not a valid Alltagshub layout.');redraw()}});
   const reset=btn(p,t('Standard wiederherstellen','Restore Default'),()=>change(()=>{edit.items=defaults();edit.message=t('Standard im Entwurf wiederhergestellt.','Default restored in the draft.')},'studio-done'));reset.dataset.studioReset='true';
   files.append(exportButton,fileLabel,file,reset);panel.append(files);
   if(edit.message){const status=el(p,'p',edit.message);status.setAttribute('role','status');status.dataset.studioTransferStatus='true';panel.append(status)}
  }
  return panel;
 }

 scope.placeToolbar(entry);
 if(!layout){scope.unchanged?.();return} // Classic page until the person customizes it.
 scope.beforeMount?.();

 const hints=main.querySelector('.today-attention')||h.hintsBox?.(p,t);
 // AH-024: a meals widget on the same page offers planning, so the reminder is not repeated.
 const mealsShown=layout.some(x=>x.id==='meals'&&allowed.has('meals'));
 const studio=el(p,'div');studio.className='studio-grid';studio.dataset.studioScope=scope.key;studio.dataset.studioDevice=device;studio.dataset.studioEditing=String(!!edit);studio.setAttribute('role','list');studio.setAttribute('aria-label',scope.text.region);

 // Content of one widget at one size.
 const personName=id=>(data.people||[]).find(x=>x.id===id)?.name||'';
 const resolvePerson=s=>{const v=s?.person;if(v==='all')return '';if(v&&v!=='self')return (data.people||[]).some(x=>x.id===v)?v:'';const own=data.access?.others===true?(p.dashboardLayout?.person||data.self_person||''):data.self_person||'';return own};
 const metric=(value,caption)=>{const box=el(p,'div');box.className='studio-metric';box.append(el(p,'strong',String(value)),el(p,'small',caption));return box};
 const list=()=>{const ul=el(p,'ul');ul.className='studio-list';return ul};
 const taskItem=row=>{const li=el(p,'li');li.className='studio-row studio-task'+(row.done?' done':'');const label=el(p,'label');label.className='workspace-row-check';const check=el(p,'input');check.type='checkbox';check.dataset.toggle=row.id;check.checked=!!row.done;check.disabled=!!edit||p.busy||!p.accessAllowed?.('toggle',row);check.setAttribute('aria-label',String(row.name||''));label.append(check);const copy=el(p,'div');copy.className='studio-row-copy';copy.append(el(p,'strong',String(row.name||'')),el(p,'small',[row.date<data.today?t('Überfällig','Overdue'):row.date===data.today?t('Heute','Today'):row.early?t('Morgen, geht auch heute','Tomorrow, or already today'):row.date,row.room_name,p.rowPerson?.(row)||personName(row.person)].filter(Boolean).join(' · ')));li.append(label,copy);return li};
 const dueRow=x=>{const box=el(p,'div');box.innerHTML=dueMarkup(p,t,x,'studio-row');const li=el(p,'li');li.append(...box.childNodes);return li};
 const more=(n,route)=>{const b=btn(p,'+ '+n+' '+t('weitere','more'),()=>route&&go(p,route),'studio-more');b.disabled=!!edit;return b};
 const textRow=(main_,sub)=>{const li=el(p,'li');li.className='studio-row';const copy=el(p,'div');copy.className='studio-row-copy';copy.append(el(p,'strong',String(main_)));if(sub)copy.append(el(p,'small',String(sub)));li.append(copy);return li};
 const bar=(done,total)=>{const b=el(p,'progress');b.max=Math.max(1,total);b.value=Math.min(done,total);b.className='studio-progress';return b};
 const empty=text=>{const e=el(p,'p',text);e.className='studio-empty-text';return e};
 const renderers={
  ...moduleRenderers(p,t,{el:(o,tag,text)=>el(o,tag,text),btn,metric,list,textRow,empty,bar,more,edit}),
  tomorrow(size,s,body){if(edit){body.append(empty(t('Termine, Essen, Einkauf und Aufgaben für morgen','Appointments, meals, shopping and tasks for tomorrow')));return}body.append(tomorrowCard(p,t,{calendars:p.calendarSelection?.()||[],wall:true}))},
  'ai-brief':(size,s,body)=>{if(edit){body.append(empty(t('Tagesbriefing auf Anfrage','Daily briefing on request')));return}renderDailyBrief(p,t,p.templateLanguage|| (t('de','en')),body);if(!body.children.length)body.append(empty(t('Bitte eine KI-Entität in den Einstellungen auswählen.','Choose an AI entity in settings.')))},
  tasks(size,s,body){
   const dues=edit?[]:tripDues(p,resolvePerson(s));
   const person=resolvePerson(s),rows=studioTaskRows(data,{person,range:s.range||'today'}),open=rows.filter(x=>!x.done),done=rows.filter(x=>x.done&&(s.range==='week'||x.date===data.today)),late=open.filter(x=>x.date<data.today),limit=s.limit||(size==='xl'?8:5);
   if(size==='s'){body.append(metric(open.length+dues.length,s.range==='week'?t('offen diese Woche','open this week'):t('heute & überfällig','today & overdue')));return}
   // With little left for today, tomorrow's tasks are offered as well.
   const ahead=s.range==='week'||open.length>2?[]:tomorrowRows(data,person).slice(0,3-open.length).map(x=>({...x,early:true}));
   if(size==='m'){const behind=late.length+dues.filter(x=>x.date<data.today).length;body.append(metric(open.length+dues.length,t('offen','open')));const meta=el(p,'p',[done.length+' '+t('erledigt','done'),behind?behind+' '+t('überfällig','overdue'):''].filter(Boolean).join(' · '));meta.className='studio-meta';body.append(meta);if(dues[0]){const ul=list();ul.append(dueRow(dues[0]));body.append(ul)}else if(open[0]){const next=el(p,'p');next.className='studio-next';next.append(el(p,'small',t('Als Nächstes','Next')),el(p,'strong',String(open[0].name||'')));body.append(next)}else body.append(empty(s.range==='week'?t('Diese Woche nichts mehr offen.','Nothing else due this week.'):t('Heute und überfällig nichts offen.','Nothing due today or overdue.')));return}
   const ul=list();for(const x of dues)ul.append(dueRow(x));for(const row of [...open,...ahead,...done].slice(0,limit))ul.append(taskItem(row));
   if(ul.children.length)body.append(ul);else body.append(empty(s.range==='week'?t('Diese Woche keine offenen Aufgaben.','No open tasks this week.'):t('Heute und überfällig nichts offen.','Nothing due today or overdue.')));
   if(open.length+done.length>limit)body.append(more(open.length+done.length-limit,'my-tasks'));
  },
  overdue(size,s,body){
   const rows=studioTaskRows(data,{person:resolvePerson(s),overdueOnly:true}),limit=s.limit||5,dues=edit?[]:tripDues(p,resolvePerson(s)).filter(x=>x.date<data.today);
   if(size==='s'){body.append(metric(rows.length+dues.length,t('überfällig','overdue')));return}
   if(!rows.length&&!dues.length){body.append(empty(t('Nichts liegen geblieben.','Nothing left behind.')));return}
   const ul=list();for(const x of dues)ul.append(dueRow(x));for(const row of rows.slice(0,size==='m'?3:limit))ul.append(taskItem(row));body.append(ul);
   if(rows.length>(size==='m'?3:limit))body.append(more(rows.length-(size==='m'?3:limit),'week'));
  },
  calendar(size,s,body){
   const preview=p.calendarTodayPreview?.();
   if(size==='l'||size==='xl'){
    const strip=el(p,'div');strip.className='studio-week';const base=new Date(String(data.week||data.today)+'T12:00:00Z');
    for(let i=0;i<7;i++){const d=new Date(base);d.setUTCDate(base.getUTCDate()+i);const iso=d.toISOString().slice(0,10),cell=el(p,'span');cell.className='studio-day'+(iso===data.today?' today':'');let name='';try{name=new Intl.DateTimeFormat(t('de-DE','en-GB'),{weekday:'short',timeZone:'UTC'}).format(d).replace('.','')}catch{}cell.append(el(p,'small',name),el(p,'strong',String(d.getUTCDate())));if(iso===data.today)cell.setAttribute('aria-current','date');strip.append(cell)}
    body.append(strip);
   }
   if(!preview){const status=p.calendarDashboardStatus?.()||'disabled';if(status==='disabled'){body.append(empty(t('Noch kein Kalender verbunden.','No calendar connected yet.')));if(typeof p.openCalendarSetup==='function'&&!edit&&size!=='s'){const setup=btn(p,t('Kalender einrichten','Set Up Calendar'),()=>p.openCalendarSetup(),'studio-action');body.append(setup)}}else {body.append(empty(status==='offline'?t('Offline · Termine nicht verfügbar','Offline · events unavailable'):status==='loading'?t('Termine werden geladen …','Loading events …'):t('Kalender vorübergehend nicht verfügbar','Calendar temporarily unavailable')));if(!edit&&status!=='loading'&&status!=='offline')body.append(btn(p,t('Erneut versuchen','Retry'),()=>p.retryCalendar?.()))}return}
   const entries=preview.entries||[];
   if(size==='s'){body.append(metric(preview.count,t('Termine heute','events today')));return}
   if(!entries.length){body.append(empty(t('Heute keine Termine.','No events today.')));return}
   const limit=size==='m'?3:s.limit||5,ul=list();
   for(const item of entries.slice(0,limit)){let time=t('Ganztägig','All day');if(!item.allDay)try{time=new Intl.DateTimeFormat(t('de-DE','en-GB'),{hour:'2-digit',minute:'2-digit',timeZone:p.platformClient.timeZone()}).format(new Date(item.start))}catch{time=''}const li=el(p,'li');li.className='studio-row studio-event';const when=el(p,'span',time);when.className='studio-time';const copy=el(p,'div');copy.className='studio-row-copy';copy.append(el(p,'strong',item.title||t('Termin','Event')));li.append(when,copy);ul.append(li)}
   body.append(ul);if(preview.count>limit)body.append(more(preview.count-limit,'week'));
  },
  family(size,s,body){
   const people=(data.people||[]).filter(x=>!x.archived),counts=new Map();
   for(const row of studioTaskRows(data,{range:'today'}))if(!row.done&&row.person)counts.set(row.person,(counts.get(row.person)||0)+1);
   if(size==='s'){body.append(metric([...counts.values()].reduce((a,b)=>a+b,0),householdType(p)==='family'?t('offen in der Familie','open in the family'):t('offen bei allen','open for everyone')));return}
   if(!people.length){body.append(empty(t('Keine Personen verfügbar.','No people available.')));return}
   const ul=list();ul.classList.add('studio-people');
   for(const person of people.slice(0,size==='m'?4:12)){const li=el(p,'li');li.className='studio-row studio-person';const avatar=el(p,'span',String(person.name||'?').trim().charAt(0).toLocaleUpperCase());avatar.className='studio-avatar';paintAvatar(p,avatar,person);const n=counts.get(person.id)||0;const copy=el(p,'div');copy.className='studio-row-copy';copy.append(el(p,'strong',String(person.name||'')),el(p,'small',n?n+' '+t('offen heute','open today'):t('Heute nichts mehr offen','Nothing else due today')));if(prefs.homeoffice_enabled===true){const off=timeOff(person,data.today,prefs.vacations);if(off||homeOn(person,data.today))copy.lastChild.append(el(p,'span',' · '),el(p,'span',off==='away'?t('Verreist','Away'):off==='sick'?t('Krank','Ill'):off?t('Frei','Day off'):t('Homeoffice','Working from Home')))}li.append(avatar,copy);ul.append(li)}
   body.append(ul);
  },
  projects(size,s,body){
   const items=(data.projects||[]).filter(x=>x.total>x.done);
   if(size==='s'){body.append(metric(items.length,t('aktive Projekte','active projects')));return}
   if(!items.length){body.append(empty(t('Keine offenen Projekte.','No open projects.')));return}
   const ul=list();for(const project of items.slice(0,size==='m'?3:s.limit||5)){const li=textRow(project.name,project.done+' / '+project.total+' '+t('erledigt','done'));li.append(bar(project.done,project.total));ul.append(li)}body.append(ul);
  },
  meals(size,s,body){
   const slots={breakfast:t('Frühstück','Breakfast'),lunch:t('Mittagessen','Lunch'),dinner:t('Abendessen','Dinner'),snack:t('Snack','Snack')};
   // Read-only entries of the external meal calendar (e.g. Mela) count as planned meals (#142).
   const external=routes.has('meals')&&h.externalTodayMeals?h.externalTodayMeals(p,data):{ready:true,items:[]};
   const items=[...(data.today_meals?.items||[]),...external.items.map(x=>({title:x.title,slot:'',external:true}))];
   if(!items.length&&!external.ready)return;
   if(!items.length){body.append(empty(t('Heute ist noch kein Essen geplant.','No meals planned today.')));if(!edit&&size!=='s'&&routes.has('meals'))body.append(btn(p,t('Essen planen','Plan a Meal'),()=>{if(!live())return;p.mealWeek=data.week;p.ingredientReport=null;go(p,'meals')},'studio-action'));return}
   if(size==='s'){const main_=items.find(x=>x.slot==='dinner')||items[0];body.append(metric(main_.title,main_.external?t('Externer Kalender','External calendar'):slots[main_.slot]||''));body.querySelector('.studio-metric')?.classList.add('studio-metric-text');return}
   const ul=list();for(const meal of items)ul.append(textRow(meal.title,meal.external?t('Externer Kalender','External calendar'):[slots[meal.slot]||meal.slot,meal.servings?meal.servings+' '+t('Portionen','servings'):''].filter(Boolean).join(' · ')));body.append(ul);
  },
  shopping(size,s,body){
   const open=(data.shopping||[]).filter(x=>!x.done);
   if(size==='s'){body.append(metric(open.length,t('Artikel offen','items open')));return}
   if(!open.length){body.append(empty(t('Keine offenen Artikel.','No open items.')));return}
   const limit=size==='m'?4:s.limit||8,ul=list();
   for(const item of open.slice(0,limit)){const li=el(p,'li');li.className='studio-row';const label=el(p,'label');label.className='workspace-row-check';const check=el(p,'input');check.type='checkbox';check.dataset.shoppingToggle=item.id;check.disabled=!!edit;check.setAttribute('aria-label',String(item.name||''));label.append(check);const copy=el(p,'div');copy.className='studio-row-copy';copy.append(el(p,'strong',String(item.name||'')));if(item.quantity)copy.append(el(p,'small',String(item.quantity)));li.append(label,copy);ul.append(li)}
   body.append(ul);if(open.length>limit)body.append(more(open.length-limit,'shopping'));
   if(routes.has('shopping')){const start=btn(p,t('Einkauf starten','Start Shopping'),()=>p.startShoppingMode?.(),'studio-action');start.disabled=!!edit;body.append(start)}
  },
  pantry(size,s,body){
   const soon=new Date(String(data.today)+'T12:00:00Z');soon.setUTCDate(soon.getUTCDate()+3);const limitDay=soon.toISOString().slice(0,10);
   const rows=(data.pantry||[]).filter(x=>(Number(x.minimum)>0&&Number(x.quantity)<=Number(x.minimum))||(x.expiry&&x.expiry<=limitDay));
   if(size==='s'){body.append(metric(rows.length,t('zu prüfen','to check')));return}
   if(!rows.length){body.append(empty(t('Alles im Vorrat.','All stocked.')));return}
   const ul=list();for(const item of rows.slice(0,size==='m'?3:s.limit||6)){const expired=item.expiry&&item.expiry<data.today,low=Number(item.minimum)>0&&Number(item.quantity)<=Number(item.minimum);ul.append(textRow(item.name,[expired?t('abgelaufen','expired'):item.expiry&&item.expiry<=limitDay?t('bald fällig','due soon'):'',low?t('wird knapp','running low'):''].filter(Boolean).join(' · ')))}body.append(ul);
  },
  maintenance(size,s,body){
   const due=(data.maintenance||[]).filter(x=>['overdue','soon'].includes(x.status));
   if(size==='s'){body.append(metric(due.length,t('fällig','due')));return}
   if(!due.length){body.append(empty(t('Gerade ist nichts fällig.','Nothing is due right now.')));return}
   const ul=list();for(const item of due.slice(0,size==='m'?3:s.limit||5))ul.append(textRow(item.name,[item.status==='overdue'?t('Überfällig','Overdue'):t('Bald fällig','Due soon'),item.due,item.room_name].filter(Boolean).join(' · ')));body.append(ul);
  },
  medicine(size,s,body){
   if(edit){body.append(empty(t('Was heute noch genommen wird','What is still to be taken today')));return}
   if(size!=='s'){body.append(careCard(p,t,{limit:size==='m'?3:8}));return}
   const open=openDoses(careList(p));body.append(metric(open.length,open.length?t('offen, als Nächstes um ','open, next at ')+open[0].dose.time:t('heute offen','open today')));
  },
  cycle(size,s,body){if(edit){body.append(empty(t('Zyklustag und nächste Periode','Cycle day and next period')));return}body.append(...cycleCard(p,t,size,{metric,empty,button:(name,run)=>btn(p,name,run,'studio-action')}))},
  timetable(size,s,body){if(edit){body.append(empty(t('Wann Schule ist und was mitkommt','When school is on and what to pack')));return}body.append(...timetableCard(p,t,size,s,{metric,empty,button:(name,run)=>btn(p,name,run,'studio-action')}))},
  pets(size,s,body){if(edit){body.append(empty(t('Füttern, Gassi und was bald ansteht','Feeding, walks and what is coming up')));return}body.append(...petCard(p,t,size,s,{metric,empty,button:(name,run)=>btn(p,name,run,'studio-action')}))},
  trips(size,s,body){if(edit){body.append(empty(describe('trips')));return}body.append(...tripWidget(p,t,size,s,{metric,empty,button:(name,run)=>btn(p,name,run,'studio-action')}))},
  vitals(size,s,body){if(edit){body.append(empty(describe('vitals')));return}body.append(...vitalsWidget(p,t,size,{metric,empty,button:(name,run)=>btn(p,name,run,'studio-action')}))},
  ...Object.fromEntries(['kitty','booking','polls','board'].map(id=>[id,(size,s,body)=>{if(edit){body.append(empty(describe(id)));return}body.append(...flatWidget(p,t,id,size,s,{metric,empty,button:(name,run)=>btn(p,name,run,'studio-action')}))}])),
  todos(size,s,body){if(edit){body.append(empty(t('Was heute fällig oder wichtig ist','What is due or important today')));return}body.append(...todoCard(p,t,size,s,{metric,empty,button:(name,run)=>btn(p,name,run,'studio-action')}))},
  messages(size,s,body){if(edit){body.append(empty(t('Deine letzten Nachrichten','Your latest messages')));return}body.append(...messageCard(p,t,size,s,{metric,empty,button:(name,run)=>btn(p,name,run,'studio-action')}))},
  connected(size,s,body){if(edit){body.append(empty(t('Medikamente und Termine aus verbundenen Haushalten','Medicines and appointments from connected households')));return}body.append(...connectedCard(p,t,size,s,{metric,empty,button:(name,run)=>btn(p,name,run,'studio-action')}))},
  fuel(size,s,body){
   const cars=data.vehicles||[],car=cars.find(x=>x.id===s.vehicle)||cars[0],kind=s.metric||'consumption',rows=car?fuelSeries(car,kind,data.today):[];
   if(!car){body.append(empty(t('Noch kein Fahrzeug','No vehicle yet')));return}
   const caption=(cars.length>1?car.name+' · ':'')+(kind==='cost'?t('Kosten in 12 Monaten','Cost in 12 Months'):kind==='price'?t('Ø Preis','Avg. price'):t('Ø Verbrauch','Avg. consumption'));
   if(rows.length)body.append(metric(fuelFormat(p,car,kind).value(fuelSummary(car,kind,rows)),caption));
   if(size!=='s')body.append(fuelChart(p,t,car,kind,{height:size==='m'?150:190}));else if(!rows.length)body.append(empty(t('Noch keine Tankungen.','No fuel ups yet.')));
  },
  hints(size,s,body){
   const rows=[...(hints?.querySelectorAll('.intelligent-row')||[])].filter(row=>!(mealsShown&&row.dataset.suggestion==='meal'));
   if(size==='s'){body.append(metric(rows.length,t('Hinweise','reminders')));return}
   if(!rows.length){body.append(empty(t('Aktuell gibt es keine Hinweise.','No reminders right now.')));return}
   const box=el(p,'div');box.className='studio-hints';for(const row of rows.slice(0,size==='m'?3:8))box.append(row);body.append(box);
  },
  weather(size,s,body){
   const id=s.entity||p.wallPreferences?.().weather||Object.keys(weatherStates)[0],state=id?weatherStates[id]:null;
   if(!state||['unknown','unavailable'].includes(state.state)){body.append(empty(t('Kein Wetter verfügbar. Wähle eine Wetter-Entität über das Zahnrad.','No weather available. Pick a weather entity with the gear.')));return}
   const a=state.attributes||{},names={'clear-night':t('Klar','Clear night'),cloudy:t('Bewölkt','Cloudy'),exceptional:t('Unwetter','Severe weather'),fog:t('Nebel','Fog'),hail:t('Hagel','Hail'),lightning:t('Gewitter','Thunderstorm'),'lightning-rainy':t('Gewitter mit Regen','Thunder and rain'),partlycloudy:t('Teils bewölkt','Partly cloudy'),pouring:t('Starkregen','Heavy rain'),rainy:t('Regen','Rain'),snowy:t('Schnee','Snow'),'snowy-rainy':t('Schneeregen','Sleet'),sunny:t('Sonnig','Sunny'),windy:t('Windig','Windy'),'windy-variant':t('Windig und bewölkt','Windy and cloudy')};
   const temp=Number.isFinite(a.temperature)?Math.round(a.temperature)+' '+(a.temperature_unit||'°C'):'–';
   body.append(metric(temp,names[state.state]||state.state));
   if(size==='s')return;
   const facts=[Number.isFinite(a.humidity)?t('Luftfeuchte','Humidity')+' '+Math.round(a.humidity)+' %':'',Number.isFinite(a.wind_speed)?t('Wind','Wind')+' '+Math.round(a.wind_speed)+' '+(a.wind_speed_unit||'km/h'):'',size!=='m'&&Number.isFinite(a.apparent_temperature)?t('Gefühlt','Feels like')+' '+Math.round(a.apparent_temperature)+' '+(a.temperature_unit||'°C'):'',size!=='m'&&Number.isFinite(a.pressure)?Math.round(a.pressure)+' '+(a.pressure_unit||'hPa'):''].filter(Boolean);
   if(facts.length){const meta=el(p,'p',facts.join(' · '));meta.className='studio-meta';body.append(meta)}
  },
  waste(size,s,body){
   const id=s.entity||data.collection?.calendar||'',state=id?calendarStates[id]:null,a=state?.attributes||{};
   if(!id||!state){body.append(empty(t('Wähle über das Zahnrad den Abfallkalender.','Pick the collection calendar with the gear.')));return}
   const start=String(a.start_time||'').slice(0,10);
   if(!a.message||!start){body.append(empty(t('Keine Abholung geplant.','No pickup planned.')));return}
   const diff=Math.round((new Date(start+'T12:00:00')-new Date(String(data.today)+'T12:00:00'))/86400000);
   const when=diff<=0?t('Heute','Today'):diff===1?t('Morgen','Tomorrow'):t('In ','In ')+diff+' '+t('Tagen','days');
   if(size==='s'){body.append(metric(when,String(a.message)));body.querySelector('.studio-metric')?.classList.add('studio-metric-text');return}
   const ul=list();ul.append(textRow(String(a.message),[when,start].filter(Boolean).join(' · ')));body.append(ul);
   if(diff===1){const tip=el(p,'p',t('Heute Abend rausstellen.','Put it out tonight.'));tip.className='studio-next';body.append(tip)}
  },
  budget(size,s,body){
   const b=data.shopping_budget||{},money=c=>{return formatMoney((Number(c)||0)/100,t('de-DE','en-GB'))};
   if(!b.budget_cents){body.append(metric(money(b.spent_cents),t('ausgegeben diesen Monat','spent this month')));if(size!=='s')body.append(empty(t('Kein Monatsbudget gesetzt.','No monthly budget set.')));return}
   const left=b.remaining_cents??(b.budget_cents-b.spent_cents);
   body.append(metric(money(left),left<0?t('über dem Budget','over budget'):t('übrig diesen Monat','left this month')));
   if(size==='s')return;
   const row=textRow(money(b.spent_cents)+' / '+money(b.budget_cents),t('ausgegeben','spent'));row.append(bar(b.spent_cents,b.budget_cents));const ul=list();ul.append(row);body.append(ul);
  },
  notes(size,s,body){
   const text=String(s.text||'').trim();
   if(!text){body.append(empty(t('Noch keine Notiz. Text über das Zahnrad eintragen.','No note yet. Add text with the gear.')));return}
   const note=el(p,'p',size==='s'&&text.length>90?text.slice(0,88)+' …':text);note.className='studio-note';body.append(note);
  },
  challenges(size,s,body){
   const c=data.challenges;const points=c?.personal?.points??c?.household?.points??0;
   if(c?.mode==='minimal'){body.append(metric(c.personal?.points||0,' / '+(c.personal?.target||0)));return}
   if(size==='s'){body.append(metric(points,'Hubits'));return}
   const goals=c?.goals||[];const names={xp:t('Haushalts-Hubits','Household Hubits'),tasks:t('Aufgaben erledigen','Complete Tasks'),team:t('Alle machen mit','Everyone joins in')};
   body.append(metric(points,t('Hubits diese Woche','Hubits This Week')));
   const ul=list();for(const goal of goals.slice(0,size==='m'?2:3)){const li=textRow(names[goal.id]||goal.id,goal.complete?t('Ziel erreicht','Goal Reached'):goal.current+' / '+goal.target);li.append(bar(goal.current,goal.target));ul.append(li)}if(ul.children.length)body.append(ul);
  },
  'ha-link'(size,s,body){
   const name=haDashboards(p.hass,t).find(([path])=>path===s.path)?.[1]||t('Home Assistant','Home Assistant');
   const wrap=el(p,'div');wrap.className='studio-quick';const b=btn(p,'',()=>{if(live())openHomeAssistant(doc.defaultView||window,s.path||'/')},'studio-quick-action studio-ha-link');b.dataset.studioHaLink=s.path||'/';b.disabled=!!edit;b.append(icon('home'),el(p,'span',name));b.setAttribute('aria-label',t('In Home Assistant öffnen','Open in Home Assistant')+': '+name);wrap.append(b);body.append(wrap);
  },
  quick(size,s,body){
   const wrap=el(p,'div');wrap.className='studio-quick';
   const choices=(p.quickOptions?.()||[]).slice(0,size==='s'?2:size==='m'?4:8);
   for(const [key,name] of choices){const b=btn(p,'',()=>{if(live())p.quickCreate(key)},'studio-quick-action');b.dataset.experienceQuick=key;b.append(icon('plus'),el(p,'span',name));b.disabled=!!edit||p.busy;wrap.append(b)}
   if(!wrap.children.length){body.append(empty(t('Keine Schnellaktionen verfügbar.','No quick actions available.')));return}
   body.append(wrap);
  }
 };

 const items=layout.filter(x=>allowed.has(x.id)&&(x.id!=='section'||sections?.has(x.key)));
 for(const id of Object.keys(PROGRESS_LABELS))renderers[id]=(size,settings,body)=>{
  const profile=game.profile;
  const show=(value,caption,current,total)=>{
   body.append(metric(value,caption));
   if(total&&size!=='s'){const progress=bar(current,total);progress.setAttribute('aria-label',label(id));body.append(progress)}
  };
  if(id==='my-level')return show(profile.level,t('Alltagslevel','Everyday Level'),profile.level_xp,profile.next_level_xp);
  if(id==='my-xp')return show(profile.next_level_xp-profile.level_xp,'Hubits',profile.level_xp,profile.next_level_xp);
  if(id==='weekly-goal')return show(game.personal.points+' / '+game.personal.target,game.mode==='minimal'?t('Zielpunkte','goal points'):'Hubits',game.personal.points,game.personal.target);
  if(id==='household-level')return show(game.shared.level,game.shared.xp+' Hubits',game.shared.level_xp,game.shared.next_level_xp);
  if(id==='reward-balance')return show(data.family_focus.personal.reward_points,t('Belohnungspunkte','reward points'));
  if(id==='my-streak')return show(profile.series.current,t('Bestwert','Best')+' · '+profile.series.best);
  if(id==='my-badges'){
   // The latest ones with their picture. Without any, what is closest shows the way.
   const earned=earnedBadges(profile.catalog),list=(earned.length?earned:nextBadges(profile.catalog)).slice(0,size==='l'?6:size==='s'?1:3);
   if(!list.length)return body.append(empty(t('Noch keine Abzeichen','No badges yet')));
   const shelf=el(p,'ul');shelf.className='badge-shelf';
   for(const b of list){const one=el(p,'li'),name=el(p,'strong',badgeTitle(b,t));if(b.id.startsWith('mission_'))name.dataset.noI18n='';one.append(badgeNode(doc,b),name);if(!badgeEarned(b))one.append(el(p,'small',b.current+' / '+b.target));shelf.append(one)}
   return body.append(shelf);
  }
  const mission=(game.missions||[]).find(m=>m.status==='active'&&m.shared===(id==='shared-mission'));
  if(!mission)return body.append(empty(t('Keine aktive Mission','No active mission')));
  body.append(el(p,'strong',mission.title));show(mission.current+' / '+mission.target,t('Aufgaben','Tasks'),mission.current,mission.target);
 };
 const pointerFine=doc.defaultView?.matchMedia?.('(pointer: fine)').matches;
 for(const [index,item] of items.entries()){
  const w=STUDIO_WIDGETS[item.id],key=itemKey(item),settings=item.settings||{};
  if(item.id==='section'){
   const info=sections.get(key);
   if(!edit){if(!settings.hidden){const slot=el(p,'div');slot.dataset.studioSectionSlot=key;studio.append(slot)}continue}
   const wrap=el(p,'article');wrap.className='studio-widget studio-section-card';wrap.dataset.studioSize='xl';wrap.dataset.studioId='section';wrap.dataset.studioKey=key;wrap.dataset.studioIndex=String(index);wrap.dataset.studioHidden=String(!!settings.hidden);wrap.setAttribute('role','listitem');wrap.setAttribute('aria-label',info.label);
   const head=el(p,'div');head.className='studio-widget-head';const badge=el(p,'span');badge.className='studio-widget-icon';badge.append(icon(settings.hidden?'eyeoff':'templates'));head.append(badge,el(p,'h3',info.label));
   const body=el(p,'div');body.className='studio-widget-body';body.append(empty(settings.hidden?t('Ausgeblendet. Mit dem Auge wieder einblenden.','Hidden. Show it again with the eye.'):t('Bereich dieser Seite','Section of this page')));
   wrap.append(head,body);decorate(wrap,item,index,info.label,body);studio.append(wrap);continue;
  }
  const wrap=el(p,'article');wrap.className='studio-widget';wrap.dataset.studioSize=item.size;wrap.dataset.studioId=item.id;wrap.dataset.studioKey=key;wrap.dataset.studioIndex=String(index);wrap.setAttribute('role','listitem');
  const name=label(item.id)+(settings.person&&settings.person!=='self'&&settings.person!=='all'&&personName(settings.person)?' · '+personName(settings.person):'');
  wrap.setAttribute('aria-label',name);
  const head=el(p,'div');head.className='studio-widget-head';
  const badge=el(p,'span');badge.className='studio-widget-icon';badge.append(icon(w.icon));
  head.append(badge,el(p,'h3',name));
  const route=item.id==='family'?familyRoute:w.route;
  if(route&&routes.has(route)&&!edit){const open=btn(p,'',()=>go(p,route),'studio-open');open.setAttribute('aria-label',t('Öffnen','Open')+' · '+name);open.append(icon('arrow'));head.append(open)}
  const body=el(p,'div');body.className='studio-widget-body';
  try{renderers[item.id](item.size,settings,body)}catch{body.replaceChildren(empty(t('Dieses Widget kann gerade nicht angezeigt werden.','This widget cannot be shown right now.')))}
  wrap.append(head,body);
  if(edit)decorate(wrap,item,index,name,body);
  else if(!pointerFine)longPressToEdit(wrap);
  studio.append(wrap);
 }
 if(!studio.children.length&&!sections){const note=el(p,'p',t('Keine Widgets ausgewählt. Über Widget fügst du welche hinzu.','No widgets selected. Add some with Widget.'));note.setAttribute('role','status');note.className='studio-empty';studio.append(note)}

 // Edit decorations: grip, size steps, options, remove and resize edge.
 function decorate(wrap,item,index,name,body){
  const key=itemKey(item),w=STUDIO_WIDGETS[item.id];
  body.inert=true;wrap.classList.add('studio-editing');
  const controls=el(p,'div');controls.className='studio-controls';
  const grip=btn(p,'',()=>{},'studio-grip');grip.dataset.studioGrip='true';grip.dataset.studioFocus='grip-'+key;grip.draggable=true;grip.setAttribute('aria-label',t('Verschieben: ','Move: ')+name+' · '+t('Pfeiltasten verschieben','arrow keys move'));grip.setAttribute('aria-roledescription',t('verschiebbar','draggable'));
  grip.append(el(p,'span','⋮⋮'));
  if(item.id==='section'){
   const hidden=!!item.settings?.hidden,eye=btn(p,'',()=>change(()=>{if(hidden)delete item.settings;else item.settings={hidden:true};announce(name+' · '+(hidden?t('eingeblendet','shown'):t('ausgeblendet','hidden')))},'eye-'+key),'studio-eye');
   eye.dataset.studioSectionToggle=key;eye.dataset.studioFocus='eye-'+key;eye.setAttribute('aria-pressed',String(!hidden));eye.setAttribute('aria-label',(hidden?t('Einblenden','Show'):t('Ausblenden','Hide'))+' · '+name);eye.append(icon(hidden?'eyeoff':'eye'));
   controls.append(grip,eye);wrap.prepend(controls);
   grip.addEventListener('keydown',e=>{const delta={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.key];if(!delta)return;e.preventDefault();move(item,index+delta)});
   grip.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',key);e.dataTransfer.effectAllowed='move';wrap.classList.add('studio-dragging')});
   grip.addEventListener('dragend',()=>wrap.classList.remove('studio-dragging'));
   wrap.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='move';highlight(index)});
   wrap.addEventListener('dragleave',()=>highlight(-1));
   wrap.addEventListener('drop',e=>{e.preventDefault();highlight(-1);const from=edit.items.find(x=>itemKey(x)===e.dataTransfer.getData('text/plain'));if(from)move(from,index)});
   for(const [delta,mark,caption] of [[-1,'↑',t('Nach oben','Move Up')],[1,'↓',t('Nach unten','Move Down')]]){const b=btn(p,mark,()=>move(item,index+delta),'studio-step');b.dataset.studioFocus='step-'+key+delta;b.setAttribute('aria-label',caption+' · '+name);b.disabled=index+delta<0||index+delta>=items.length;controls.append(b)}
   return;
  }
  const sizes=el(p,'div');sizes.className='studio-sizes';sizes.setAttribute('role','group');sizes.setAttribute('aria-label',t('Widget-Größe','Widget size')+' · '+name);
  for(const size of STUDIO_SIZES){if(device==='mobile'&&size==='xl')continue;const b=btn(p,size.toUpperCase(),()=>{if(item.size===size)return;change(()=>{item.size=size;announce(name+' · '+t('Größe','size')+' '+size.toUpperCase())},'size-'+key+'-'+size)},'studio-size');b.dataset.studioSizeOption=size;b.dataset.studioFocus='size-'+key+'-'+size;b.setAttribute('aria-pressed',String(item.size===size));sizes.append(b)}
  const select=el(p,'select');select.className='studio-size-select';select.setAttribute('aria-label',t('Widget-Größe','Widget size')+' · '+name);select.dataset.studioFocus='select-'+key;
  for(const size of STUDIO_SIZES){if(device==='mobile'&&size==='xl')continue;const o=el(p,'option',size.toUpperCase());o.value=size;o.selected=item.size===size;select.append(o)}
  select.addEventListener('change',()=>change(()=>{item.size=select.value},'select-'+key));
  controls.append(grip,sizes,select);
  if(w.settings.length){const gear=btn(p,'',()=>{edit.settingsOpen=edit.settingsOpen===key?'':key;redraw('gear-'+key)},'studio-gear');gear.dataset.studioFocus='gear-'+key;gear.dataset.studioSettings=key;gear.setAttribute('aria-pressed',String(edit.settingsOpen===key));gear.setAttribute('aria-label',t('Optionen','Options')+' · '+name);gear.append(icon('edit-general'));controls.append(gear)}
  const remove=btn(p,'×',()=>change(()=>{edit.items=edit.items.filter(x=>x!==item);announce(name+' '+t('entfernt','removed'))},'studio-done'),'studio-remove');remove.dataset.studioRemove=key;remove.setAttribute('aria-label',t('Entfernen','Remove')+' · '+name);
  controls.append(remove);
  wrap.prepend(controls);
  if(edit.settingsOpen===key)wrap.insertBefore(options(item,name),controls.nextSibling);
  // Keyboard: arrows move the focused widget.
  grip.addEventListener('keydown',e=>{const delta={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.key];if(!delta)return;e.preventDefault();move(item,index+delta)});
  // Mouse: native drag and drop.
  grip.addEventListener('dragstart',e=>{if(pointer){e.preventDefault();return}e.dataTransfer.setData('text/plain',key);e.dataTransfer.effectAllowed='move';wrap.classList.add('studio-dragging')});
  grip.addEventListener('dragend',()=>wrap.classList.remove('studio-dragging'));
  wrap.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='move';highlight(index)});
  wrap.addEventListener('dragleave',()=>highlight(-1));
  wrap.addEventListener('drop',e=>{e.preventDefault();highlight(-1);const from=edit.items.find(x=>itemKey(x)===e.dataTransfer.getData('text/plain'));if(from)move(from,index)});
  // Touch and pen: drag at the grip right away, or long press anywhere on the card.
  let pointer=null,timer=0;
  const begin=e=>{pointer={id:e.pointerId,x:e.clientX,y:e.clientY,active:false,source:e.currentTarget};try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}};
  const activate=()=>{if(!pointer)return;pointer.active=true;wrap.classList.add('studio-dragging');doc.defaultView?.navigator?.vibrate?.(10)};
  grip.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!e.isPrimary||!live())return;begin(e)});
  wrap.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!e.isPrimary||!live()||pointer||e.target.closest('.studio-controls,.studio-options,.studio-resize'))return;begin(e);timer=doc.defaultView.setTimeout(activate,420)});
  const moveHandler=e=>{if(pointer?.id!==e.pointerId)return;const dist=Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y);if(!pointer.active){if(pointer.source===grip&&dist>=8)activate();else if(pointer.source!==grip&&dist>10){doc.defaultView.clearTimeout(timer);pointer=null;return}else return}e.preventDefault();const node=[...studio.children].find(c=>{const b=c.getBoundingClientRect();return e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom});highlight(node?Number(node.dataset.studioIndex):-1)};
  const finish=(e,commit)=>{if(pointer?.id!==e.pointerId)return;doc.defaultView.clearTimeout(timer);const next=target,active=pointer.active,source=pointer.source;pointer=null;highlight(-1);wrap.classList.remove('studio-dragging');try{if(source.hasPointerCapture?.(e.pointerId))source.releasePointerCapture(e.pointerId)}catch{}if(commit&&active&&next>=0&&next!==index)move(item,next)};
  for(const node of [grip,wrap]){node.addEventListener('pointermove',moveHandler);node.addEventListener('pointerup',e=>finish(e,true));node.addEventListener('pointercancel',e=>finish(e,false));node.addEventListener('lostpointercapture',e=>finish(e,false))}
  wrap.addEventListener('touchmove',e=>{if(pointer?.active)e.preventDefault()},{passive:false});
  wrap.addEventListener('contextmenu',e=>{if(pointer)e.preventDefault()});
  // Resize edge for mouse and pen on wider screens: snaps to the four sizes.
  if(device!=='mobile'){
   const edge=el(p,'span');edge.className='studio-resize';edge.setAttribute('aria-hidden','true');edge.title=t('Ziehen ändert die Größe','Drag to resize');
   edge.addEventListener('pointerdown',e=>{if(!live()||!e.isPrimary)return;e.preventDefault();e.stopPropagation();const box=studio.getBoundingClientRect(),left=wrap.getBoundingClientRect().left,cols=device==='tablet'?6:12,spans=device==='tablet'?{s:2,m:3,l:4,xl:6}:{s:3,m:6,l:9,xl:12};let chosen=item.size;try{edge.setPointerCapture(e.pointerId)}catch{}wrap.classList.add('studio-resizing');
    const pick=x=>{const want=Math.max(1,Math.round((x-left)/box.width*cols));let best='s',diff=99;for(const [size,span] of Object.entries(spans)){const d=Math.abs(span-want);if(d<diff){diff=d;best=size}}return best};
    const onMove=ev=>{const next=pick(ev.clientX);if(next!==chosen){chosen=next;wrap.dataset.studioSize=next}};
    const onUp=()=>{edge.removeEventListener('pointermove',onMove);edge.removeEventListener('pointerup',onUp);edge.removeEventListener('pointercancel',onCancel);wrap.classList.remove('studio-resizing');if(chosen!==item.size){const size=chosen;change(()=>{item.size=size;announce(name+' · '+t('Größe','size')+' '+size.toUpperCase())},'grip-'+key)}};
    const onCancel=()=>{edge.removeEventListener('pointermove',onMove);edge.removeEventListener('pointerup',onUp);edge.removeEventListener('pointercancel',onCancel);wrap.classList.remove('studio-resizing');wrap.dataset.studioSize=item.size};
    edge.addEventListener('pointermove',onMove);edge.addEventListener('pointerup',onUp);edge.addEventListener('pointercancel',onCancel)});
   wrap.append(edge);
  }
 }
 function options(item,name){
  const spec=STUDIO_WIDGETS[item.id].settings,box=el(p,'div');box.className='studio-options';box.dataset.studioOptions=itemKey(item);
  const set=(field,value)=>change(()=>{const next={...(item.settings||{})};if(value===''||value===undefined)delete next[field];else next[field]=value;if(Object.keys(next).length)item.settings=next;else delete item.settings},'opt-'+itemKey(item)+'-'+field);
  const field=(labelText,control,fieldKey)=>{const l=el(p,'label');l.className='studio-option';control.dataset.studioFocus='opt-'+itemKey(item)+'-'+fieldKey;l.append(el(p,'span',labelText),control);box.append(l)};
  if(spec.includes('person')){const s=el(p,'select');for(const [v,text] of [['',t('Ich','Me')],['all',t('Alle','Everyone')],...(data.access?.others===true?(data.people||[]).map(x=>[x.id,x.name]):[])]){const o=el(p,'option',text);o.value=v;o.selected=(item.settings?.person||'')===v;s.append(o)}s.addEventListener('change',()=>set('person',s.value));field(t('Person','Person'),s,'person')}
  if(spec.includes('metric')){const s=el(p,'select');for(const [v,text] of Object.entries(fuelLabels(t))){const o=el(p,'option',text);o.value=v;o.selected=(item.settings?.metric||'consumption')===v;s.append(o)}s.addEventListener('change',()=>set('metric',s.value==='consumption'?'':s.value));field(t('Diagramm','Chart'),s,'metric')}
  if(spec.includes('list')){const lists=todoLists(p)||[],s=el(p,'select');for(const [id,name] of [['',t('Heute, aus allen Listen','Today, from All Lists')],...lists.map(x=>[x.id,x.name])]){const o=el(p,'option',name);o.value=id;o.selected=(item.settings?.list||'')===id;s.append(o)}s.addEventListener('change',()=>set('list',s.value));field(t('Liste','List'),s,'list')}
  if(spec.includes('plan')){const plans=plansOf(p);if(plans.length>1){const s=el(p,'select');for(const [id,name] of [['',t('Alle Kinder','All Children')],...plans.map(x=>[x.id,planName(p,t,x)+(x.name?' · '+x.name:'')])]){const o=el(p,'option',name);o.value=id;o.selected=(item.settings?.plan||'')===id;s.append(o)}s.addEventListener('change',()=>set('plan',s.value));field(t('Stundenplan','Timetable'),s,'plan')}}
  if(spec.includes('pet')){const pets=(data.pets||[]).filter(x=>!x.archived);if(pets.length>1){const s=el(p,'select');for(const [id,name] of [['',t('Alle Tiere','All Pets')],...pets.map(x=>[x.id,x.name])]){const o=el(p,'option',name);o.value=id;o.selected=(item.settings?.pet||'')===id;s.append(o)}s.addEventListener('change',()=>set('pet',s.value));field(t('Tier','Pet'),s,'pet')}}
  if(spec.includes('vehicle')&&(data.vehicles||[]).length>1){const s=el(p,'select');for(const x of data.vehicles){const o=el(p,'option',x.name);o.value=x.id;o.selected=(item.settings?.vehicle||data.vehicles[0].id)===x.id;s.append(o)}s.addEventListener('change',()=>set('vehicle',s.value));field(t('Fahrzeug','Vehicle'),s,'vehicle')}
  if(spec.includes('range')){const s=el(p,'select');for(const [v,text] of [['today',t('Heute','Today')],['week',t('Diese Woche','This Week')]]){const o=el(p,'option',text);o.value=v;o.selected=(item.settings?.range||'today')===v;s.append(o)}s.addEventListener('change',()=>set('range',s.value==='today'?'':s.value));field(t('Zeitraum','Period'),s,'range')}
  if(spec.includes('limit')){const s=el(p,'select');const auto=el(p,'option',t('Automatisch','Automatic'));auto.value='';s.append(auto);for(const n of LIMITS){const o=el(p,'option',String(n));o.value=String(n);o.selected=item.settings?.limit===n;s.append(o)}s.addEventListener('change',()=>set('limit',s.value?Number(s.value):''));field(t('Höchstens','At most'),s,'limit')}
  for(const [kind,states,labelText] of [['weather',weatherStates,t('Wetter-Entität','Weather entity')],['waste',calendarStates,t('Abfallkalender','Collection Calendar')]]){if(!spec.includes(kind))continue;const s=el(p,'select');const auto=el(p,'option',t('Automatisch','Automatic'));auto.value='';s.append(auto);for(const [id,st] of Object.entries(states)){const o=el(p,'option',String(st?.attributes?.friendly_name||id));o.value=id;o.selected=item.settings?.entity===id;s.append(o)}s.addEventListener('change',()=>set('entity',s.value));field(labelText,s,'entity')}
  if(spec.includes('path')){const s=el(p,'select'),current=item.settings?.path||'';const def=el(p,'option',t('Standard-Dashboard','Default dashboard'));def.value='';s.append(def);for(const [path,name] of haDashboards(p.hass,t)){const o=el(p,'option',name);o.value=path;o.selected=current===path;s.append(o)}s.addEventListener('change',()=>set('path',s.value));field(t('Dashboard','Dashboard'),s,'path')}
  if(spec.includes('text')){const area=el(p,'textarea');area.maxLength=500;area.rows=4;area.value=item.settings?.text||'';area.addEventListener('change',()=>set('text',area.value.trim()));field(t('Text','Text'),area,'text');box.classList.add('studio-options-wide')}
  if(item.id==='calendar'&&!['l','xl'].includes(item.size))box.append(btn(p,t('Wochenvorschau anzeigen','Show Week Preview'),()=>change(()=>{item.size='l'})));
  const hint=el(p,'small',t('Die Anzahl zeigt sich ab Größe L.','The number applies from size L.'));if(spec.includes('limit'))box.append(hint);
  return box;
 }
 function highlight(next){target=next;for(const child of studio.children)child.classList.toggle('studio-drop-target',Number(child.dataset.studioIndex)===next)}
 let target=-1;
 function move(item,to){if(!edit)return;const from=edit.items.indexOf(item);if(from<0||to<0||to>=edit.items.length||to===from)return;change(()=>{edit.items.splice(from,1);edit.items.splice(to,0,item);announce((item.id==='section'?sections?.get(item.key)?.label:label(item.id))+' · '+t('Position','position')+' '+(to+1)+' '+t('von','of')+' '+edit.items.length)},'grip-'+itemKey(item))}
 // Phones: long press on a widget opens the edit mode.
 function longPressToEdit(wrap){let timer=0,origin=null;wrap.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||!e.isPrimary)return;origin={x:e.clientX,y:e.clientY};timer=doc.defaultView.setTimeout(()=>{origin=null;doc.defaultView?.navigator?.vibrate?.(10);start()},650)});const stop=()=>{doc.defaultView.clearTimeout(timer);origin=null};wrap.addEventListener('pointermove',e=>{if(origin&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>10)stop()});wrap.addEventListener('pointerup',stop);wrap.addEventListener('pointercancel',stop)}

 if(edit){
  // Undo with the keyboard while editing.
  studio.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'){e.preventDefault();undo()}});
  entry.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&!e.target.matches('input')){e.preventDefault();undo()}else if(e.key==='Escape'&&edit.panel){edit.panel='';redraw('panel-library')}});
 }
 scope.mount(studio,{device,edit:!!edit});
 // Pair consecutive small widgets on phones, so a lone small tile still uses the row.
 const tiles=[...studio.querySelectorAll(':scope>.studio-widget')];
 for(let i=0;i<tiles.length;i++){if(tiles[i].dataset.studioSize==='s'&&tiles[i+1]?.dataset.studioSize==='s'){tiles[i].dataset.studioPhonePair='true';tiles[i+1].dataset.studioPhonePair='true';i++}}
}

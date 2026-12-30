import {makeGrid} from './timetable-days.js?v=0.93.0-beta.7';
import {speech} from './flat-parts.js?v=0.93.0-beta.7';
import {CLUSTERS,clusterOf} from './areas.js?v=0.93.0-beta.7';
import {canMove,movingBlock,MOVING_APPS} from './moving-ui.js?v=0.93.0-beta.7';
import {HOMES,HOUSEHOLD_AREAS,homeFits} from './household-words.js?v=0.93.0-beta.7';
import {navIconSvg} from './design-system.js?v=0.93.0-beta.7';
import {holidayRegions} from './holiday-regions.js?v=0.93.0-beta.7';
import {startFirstSteps} from './first-steps.js?v=0.93.0-beta.7';
// Setup assistant: a few questions to tap, one per screen. The answers switch the areas on, a follow-up question
// only appears when it fits, and an overview shows the result. Runs on its own tab ('setup') and never writes
// anything before the last button.

const STARTERS=[
 // key, de, en, description de, description en, every (weeks), count per week, minutes, preselected, only for a house or an apartment
 ['vacuum','Staubsaugen','Vacuuming','Böden, Teppiche und Ecken absaugen.','Vacuum floors, carpets and corners.',1,1,30,true],
 ['bathroom','Bad putzen','Clean bathroom','Waschbecken, Dusche, Toilette und Spiegel reinigen.','Clean sink, shower, toilet and mirror.',1,1,30,true],
 ['kitchen','Küche aufräumen','Tidy the kitchen','Arbeitsflächen frei machen und abwischen.','Clear and wipe the counters.',1,7,10,true],
 ['trash','Müll rausbringen','Take out the trash','Volle Mülleimer leeren und neue Beutel einsetzen.','Empty full bins and fit new bags.',1,2,5,true],
 ['laundry','Wäsche waschen','Do the laundry','Wäsche sortieren, waschen und aufhängen.','Sort, wash and hang laundry.',1,2,20,true],
 ['beds','Betten beziehen','Change bed sheets','Bettwäsche wechseln und waschen.','Change and wash bed linen.',2,1,20,true],
 ['stairs','Treppenhaus putzen','Clean the stairwell','Treppen, Podest und Geländer reinigen.','Clean the stairs, landing and railing.',2,1,20,false,'apartment'],
 ['lawn','Rasen mähen','Mow lawn','Rasen bei geeigneter Witterung und zulässiger Zeit mähen.','Mow when weather and permitted hours allow.',2,1,45,false,'house'],
 ['mop','Böden wischen','Mop floors','Hartböden mit geeignetem Mittel wischen.','Mop hard floors with a suitable cleaner.',2,1,30,false],
 ['dust','Staub wischen','Dust surfaces','Möbel, Regale und Fensterbänke entstauben.','Dust furniture, shelves and sills.',2,1,15,false],
 ['plants','Pflanzen gießen','Water plants','Zimmerpflanzen gießen.','Water the house plants.',1,2,5,false],
 ['groceries','Wocheneinkauf','Weekly shop','Einkauf für die Woche erledigen.','Do the weekly grocery shopping.',1,1,45,false],
 ['fridge','Kühlschrank reinigen','Clean the fridge','Abgelaufenes entsorgen, Fächer auswischen.','Throw out expired food, wipe the shelves.',4,1,20,false],
 ['windows','Fenster putzen','Clean windows','Fenster, Rahmen und Fensterbänke reinigen.','Clean windows, frames and sills.',8,1,60,false],
];
export const MODULES=[
 ['shopping',['shopping_enabled'],'Einkaufsliste','Shopping List','Gemeinsam einkaufen, mit Katalog und Mengen','Shared list with catalog and quantities',true],
 ['kitchen',['meals_enabled','recipes_enabled'],'Essensplan & Rezepte','Meal Plan & Recipes','Woche planen, Zutaten direkt auf die Liste','Plan the week, ingredients straight to the list',true],
 ['pantry',['pantry_enabled'],'Vorräte','Pantry','Bestände und Mindesthaltbarkeit','Stock levels and best-before dates',false],
 ['maintenance',['maintenance_enabled'],'Hauswartung','Home Maintenance','Filter, Rauchmelder, Heizung und Fristen','Filters, smoke alarms, heating and deadlines',false],
 ['family',['family_enabled'],'Familie','Family','Termine, Taschengeld, Ziele und Notizen','Events, pocket money, goals and notes',false],
 ['timetable',['timetable_enabled'],'Schule & Uni','School & Uni','Stundenplan, Hausaufgaben, Klassenarbeiten und Klausuren, Lernplan, Noten, Elternabende und was mitkommt','Timetable, homework, tests and exams, a study plan, grades, parent meetings and what to pack',false],
 ['homeoffice',['homeoffice_enabled'],'Homeoffice & Urlaub','Home Office & Time Off','Wer arbeitet wann zu Hause, wer hat frei und welche Aufgaben passen dann','Who works from home and when, who has time off and which tasks fit then',false],
 ['fun',['challenges_enabled','rewards_enabled'],'Missionen & Belohnungen','Missions & Rewards','Punkte für erledigte Aufgaben','Points for completed tasks',false],
 ['kitty',['kitty_enabled'],'Gemeinsame Kasse','Shared Kitty','Wer hat bezahlt, wer schuldet wem wie viel, auch direkt vom Kassenbon','Who paid, who owes whom how much, straight from the receipt too',false],
 ['booking',['booking_enabled'],'Reservieren','Booking','Waschmaschine, Bad, Parkplatz oder Wohnzimmer für eine Zeit reservieren','Reserve the washing machine, bathroom, parking space or living room for a while',false],
 ['polls',['polls_enabled'],'Abstimmungen','Polls','Gemeinsam entscheiden, am Handy und am Wanddisplay','Decide together, on the phone and on the wall display',false],
 ['board',['board_enabled'],'Pinnwand','Board','Hausregeln, WLAN, Kontakte und Zählerstände','House rules, Wi-Fi, contacts and meter readings',false],
 ['trips',['trips_enabled'],'Reisen & Packlisten','Trips & Packing Lists','Packliste für jede Person, Wetter am Ziel und alles, was vor der Abfahrt zu tun ist','A packing list for everyone, the weather there and everything to do before leaving',false],
 ['vitals',['vitals_enabled'],'Gesundheitswerte','Health Readings','Blutzucker, Blutdruck und Puls mit Tagesplan, Hinweisen und Verlauf, privat für jede Person','Blood sugar, blood pressure and pulse with a plan, hints and history, private for each person',false],
 ['moves',['moves_enabled'],'Einzug & Auszug','Moving In & Out','Aufgaben übergeben, Kasse klären und Kaution notieren','Hand over tasks, settle the kitty and note the deposit',false],
 ['medicine',['medicine_enabled'],'Medikamente','Medicines','Erinnerung, Vorrat und wer was wann gegeben hat','Reminders, stock and who gave what and when',false],
 ['pets',['pets_enabled'],'Haustiere','Pets','Füttern, Gassi, Läufigkeit, Gesundheit, Futtervorrat und Kosten','Feeding, walks, heat, health, food stock and costs',false],
 ['todos',['todos_enabled'],'Eigene To-do-Listen','Personal To-Do Lists','Für Arbeit und Privates, nur für dich sichtbar','For work and private things, only you see them',false],
 ['messages',['messages_enabled'],'Nachrichten','Messages','Kurze Absprachen im Haushalt, ohne fremden Dienst','Quick arrangements in the household, without another service',false],
 ['connected',['connected_enabled'],'Verbundene Haushalte','Connected Households','Medikamente, Termine und Betreuungsplan mit einem anderen Alltagshub teilen','Share medicines, appointments and the care plan with another Alltagshub',false],
 ['cycle',['cycle_enabled'],'Zyklustagebuch','Cycle Diary','Periode, Befinden und Schätzung, privat für jede Person','Period, how you feel and estimates, private for each person',false],
 ['projects',['projects_enabled'],'Projekte','Projects','Größere Vorhaben mit mehreren Aufgaben','Bigger plans with several tasks',false],
 ['finance',['finance_enabled'],'Finanzen','Finance','Haushaltsbuch, Budgets und Verträge','Household ledger, budgets and contracts',false],
 ['vehicles',['vehicles_enabled'],'Fahrzeuge & Tankbuch','Vehicles & Fuel Log','Tankungen, Verbrauch und Autowartung','Fuel ups, consumption and car maintenance',false],
];
const REGIONS=[['BW','Baden-Württemberg'],['BY','Bayern'],['BE','Berlin'],['BB','Brandenburg'],['HB','Bremen'],['HH','Hamburg'],['HE','Hessen'],['MV','Mecklenburg-Vorpommern'],['NI','Niedersachsen'],['NW','Nordrhein-Westfalen'],['RP','Rheinland-Pfalz'],['SL','Saarland'],['SN','Sachsen'],['ST','Sachsen-Anhalt'],['SH','Schleswig-Holstein'],['TH','Thüringen']];
// How the household lives. The choice sets the areas, everything can be changed in the overview.
export const HOUSEHOLDS=[
 ['single','Allein','On My Own','Aufgaben nur für mich','Tasks just for me','M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-2a8 8 0 0 1 16 0v2'],
 ['couple','Zu zweit','As a Couple','Aufgaben teilen und Ausgaben gemeinsam tragen','Share chores and split what you spend','M12 20 4.500 12.500a4.500 4.500 0 0 1 6.400-6.400L12 7.200l1.100-1.100a4.500 4.500 0 0 1 6.400 6.400z'],
 ['family','Familie','Family','Mit Kindern, Kalender und Aufgaben für alle','With children, a calendar and tasks for everyone','M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M16 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 20v-3a5 5 0 0 1 10 0v3M13.500 13.200A5 5 0 0 1 21 17v3'],
 ['flat','WG','Shared Flat','Kasse, Reservieren, Abstimmen und Pinnwand','Kitty, booking, polls and board','M4 21V9l8-6 8 6v12M4 21h16M9 21v-6h6v6M9 11h.1M15 11h.1']
];
const FOR_CHILDREN=['family','timetable','fun'];
// Everyday questions. Every tile stands for one area: key, icon, title, one line, and for whom it is asked (empty = everyone).
const LIFE=[
 ['vehicles','vehicles','Auto','A Car','','',[]],
 ['pets','pets','Haustier','A Pet','','',[]],
 ['timetable','timetable','Schule oder Uni','School or Uni','','',[]],
 ['homeoffice','homeoffice','Homeoffice','Working from Home','','',[]],
 ['maintenance','maintenance','Wartung und Technik','Upkeep and Appliances','Heizung, Filter und Garantien','Heating, filters and warranties',[]],
 ['trips','trips','Reisen','Travelling','Packliste aus Reiseziel und Aktivitäten','A packing list from the destination and what you plan',[]],
 ['connected','connected','Zweites Zuhause','A Second Home','Zum Beispiel beim anderen Elternteil','For example at the other parent’s',['family']]
];
const SHORT={kitchen:['Essensplan','Meal Plan'],homeoffice:['Homeoffice','Working from Home'],fun:['Belohnungen','Rewards'],kitty:['Kasse','Kitty'],trips:['Reisen','Trips'],todos:['Eigene To-dos','Personal To-Dos'],connected:['Zweites Zuhause','A Second Home'],vehicles:['Fahrzeuge','Vehicles']};
const HEALTH=[
 ['medicine','medicine','Medikamente','Medicines','','',[]],
 ['vitals','vitals','Blutdruck und Blutzucker','Blood Pressure and Sugar','Werte notieren, nur für dich','Note your readings, just for you',[]],
 ['cycle','cycle','Zyklus','Cycle','Periode und Befinden, nur für dich','Period and how you feel, just for you',[]]
];
const HELP=[
 ['shopping','shopping','Einkaufen','Shopping','Eine Einkaufsliste für alle','A shared shopping list',[]],
 ['kitchen','meals','Essen planen','Planning Meals','','',[]],
 ['pantry','pantry','Vorräte','Pantry','Was da ist und was bald abläuft','What is there and what expires soon',[]],
 ['kitty','kitty','Ausgaben teilen','Splitting Costs','Wer hat bezahlt, wer schuldet wem','Who paid, who owes whom',['couple','flat','family']],
 ['finance','finance','Finanzen','Finance','Einnahmen und Ausgaben','Income and expenses',[]],
 ['booking','booking','Dinge reservieren','Booking Things','Waschmaschine, Bad oder Parkplatz','Washing machine, bathroom or parking',['flat']],
 ['polls','polls','Abstimmen','Voting','Entscheiden, was für alle passt','Decide what works for everyone',['flat']],
 ['board','board','Pinnwand','Board','WLAN, Hausregeln und Kontakte','Wi-Fi, house rules and contacts',['flat']],
 ['fun','challenges','Motivation','Motivation','Punkte und Belohnungen für Erledigtes','Points and rewards for what is done',[]],
 ['projects','projects','Größere Vorhaben','Bigger Plans','Renovieren, Garten oder ein Fest','Renovating, the garden or a party',[]],
 ['todos','todos','Eigene To-dos','Personal To-Dos','Für Arbeit und Privates, nur für dich','For work and private things, just for you',[]],
 ['messages','messages','Kurz absprechen','Quick Messages','Nachrichten an alle, die hier wohnen','Messages to everyone who lives here',['couple','flat','family']]
];
const FUELS=[['petrol','Benzin','Petrol'],['diesel','Diesel','Diesel'],['electric','Elektro','Electric'],['lpg','Gas','LPG'],['other','Anderer','Other']];
const HELD=[['owned','Bezahlt','Paid'],['finance','Finanziert','Financed'],['lease','Geleast','Leased']];
const SPECIES=[['dog','Hund','Dog'],['cat','Katze','Cat'],['rabbit','Kaninchen','Rabbit'],['rodent','Nagetier','Rodent'],['bird','Vogel','Bird'],['fish','Fische','Fish'],['horse','Pferd','Horse'],['other','Anderes Tier','Other Pet']];
// What a few taps can already fill in. The first line of a list is what is stored, so it is translated like the starter tasks.
const DAYS=[['Mo','Mon'],['Di','Tue'],['Mi','Wed'],['Do','Thu'],['Fr','Fri']];
const CARE=[
 // key, de, en, category, unit, interval, only for a house or an apartment
 ['smoke','Rauchmelder prüfen','Check smoke alarms','safety','years',1],
 ['heating','Heizungswartung','Heating service','heating','years',1,'house'],
 ['gutter','Dachrinne reinigen','Clean the gutters','garden','months',6,'house'],
 ['radiator','Heizkörper entlüften','Bleed the radiators','heating','years',1,'apartment'],
 ['hood','Dunstabzug reinigen','Clean the cooker hood','filter','months',3],
 ['washer','Waschmaschine warten','Service washing machine','appliance','months',3],
 ['descale','Kaffeemaschine entkalken','Descale the coffee machine','appliance','months',2],
 ['vent','Lüftungsfilter wechseln','Replace ventilation filters','filter','months',6],
 ['water','Wasserfilter wechseln','Replace water filter','filter','months',6],
 ['robot','Saugroboter warten','Service robot vacuum','appliance','months',1]
];
const PLACES=[['laundry','Waschmaschine','Washing machine'],['bath','Bad','Bathroom'],['car','Parkplatz','Parking space'],['sofa','Wohnzimmer','Living room'],['kitchen','Küche','Kitchen'],['garden','Garten','Garden','house'],['drying','Trockenraum','Drying room','apartment'],['cellar','Keller','Cellar','apartment'],['guest','Gästezimmer','Guest room']];
const FIRST_DAY=['kitchen','trash'];
const MAX_PEOPLE=12,MAX_CARS=4,MAX_PETS=8,KID_MINUTES=60;

function el(p,tag,text,cls){const n=p.ownerDocument?.createElement?p.ownerDocument.createElement(tag):document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=String(text);if(cls)n.className=cls;return n}
function button(p,text,handler,cls=''){const b=el(p,'button',text,cls);b.type='button';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();handler()});return b}
function uid(){return globalThis.crypto?.randomUUID?globalThis.crypto.randomUUID().replace(/-/g,'').slice(0,16):Math.random().toString(36).slice(2,18)}
const norm=x=>String(x||'').trim().toLocaleLowerCase();


export function setupState(p){
 if(p.setupState)return p.setupState;
 const base=freshState(p);p.setupState=resumed(p,base)||base;return p.setupState;
}
/** What can be known without asking: the people in Home Assistant, the calendars and what the household already has. */
function freshState(p){
 const d=p.data||{},prefs=d.preferences||{},states=p.hass?.states||{};
 const existing=d.people||[];
 const persons=Object.keys(states).filter(id=>id.startsWith('person.')).sort().map(id=>({key:id,name:String(states[id]?.attributes?.friendly_name||id.slice(7)),entity:id,on:!existing.length,me:!!p.hass?.user?.id&&states[id]?.attributes?.user_id===p.hass.user.id}));
 // In a household that is in use nobody joins without being chosen.
 // Two people may carry the same name, so Home Assistant's own person decides who is who. Only somebody added by hand without one counts by name.
 const people=[...existing.map(x=>({key:'p:'+x.id,id:x.id,name:x.name,entity:x.entity||'',on:true,existing:true})),...persons.filter(x=>!existing.some(e=>e.entity?e.entity===x.entity:norm(e.name)===norm(x.name)))];
 for(const x of people.filter(x=>x.on).slice(MAX_PEOPLE))if(!x.existing)x.on=false;
 const modules={};for(const [key,prefKeys,,,,,def] of MODULES)modules[key]=existing.length||d.tasks?.length?prefKeys.every(k=>prefs[k]!==false):def;
 const taken=new Set((d.tasks||[]).map(t=>norm(t.name)));
 const tasks={};for(const s of STARTERS)tasks[s[0]]=!taken.has(norm(s[1]))&&!taken.has(norm(s[2]))&&s[8]&&!(d.tasks||[]).length;
 const calendars=Object.keys(states).filter(id=>/^calendar\.[a-z0-9_]+$/.test(id)&&p.hass?.entities?.[id]?.platform!=='haushalt_planer').sort(),fresh=!existing.length&&!d.tasks?.length;
 const chosen=[...(p.dashboardLayout?.calendars?.ids||[])].filter(x=>calendars.includes(x)).slice(0,5),land=String(p.hass?.config?.country||'');
 // A calendar that carries the name of a person belongs to that person. It is only a suggestion and can be changed.
 const owners={},first=x=>norm(x.name).split(/\s+/)[0];for(const x of people){const own=people.filter(y=>first(y)===first(x)).length===1&&calendars.find(id=>norm(x.name).length>2&&norm(states[id]?.attributes?.friendly_name||id).split(/[^\p{L}\p{N}]+/u).includes(norm(x.name).split(/\s+/)[0]));if(own)owners[x.key]=own}
 return {at:'home',household:prefs.household_type||'',home:prefs.home_type||'',fresh,people,modules,tasks,region:prefs.holiday_region||(fresh&&holidayRegions([]).some(x=>x[0]===land)?land:''),calendars,selected:chosen.length||!fresh||calendars.length>4?chosen:[...calendars],owners,extra:'',cars:[],pets:[],school:{},office:{},care:[],due:{},places:[],...(prefs.guide_done&&existing.length&&!d.tasks?.length?{none:true}:{}),busy:false,error:''};
}
const alone=s=>s.household==='single';
const kids=s=>s.people.filter(x=>x.on&&x.kid);
/** Who can go to school and who can work from home. A small child does neither. */
const pupils=s=>s.people.filter(x=>x.on&&!(x.kid&&!x.helps)),workers=s=>s.people.filter(x=>x.on&&!x.kid);
const asked=(s,k)=>!!s.modules[k]&&(k==='timetable'?pupils(s).length>0:k==='homeoffice'?workers(s).length>0:true);
const known=s=>alone(s)&&(s.people.some(x=>x.me)||s.people.length===1);
const active=s=>s.people.filter(x=>x.on);
/** Everybody who shares a name with somebody else in the household. */
export const sameName=s=>active(s).filter(x=>!norm(x.name)||active(s).some(y=>y!==x&&norm(y.name)===norm(x.name)));
/** Whether the people fit: at least one, exactly one for somebody who lives alone, and no name twice. */
export const peopleFit=s=>{const n=active(s).length;return n>0&&n<=MAX_PEOPLE&&!(alone(s)&&s.fresh&&n!==1)&&!sameName(s).length};
/** The questions that fit. Living alone skips the people as soon as Alltagshub knows who that is.
 * That is decided once with the answer, so typing a name does not make the page disappear. */
export function setupSteps(s){
 const who=s.who??!known(s);
 return ['home',...(who?['people']:[]),'life',...(s.modules.vehicles?['cars']:[]),...(s.modules.pets?['pets']:[]),'help',...(['timetable','homeoffice','maintenance','booking'].some(k=>asked(s,k))?['details']:[]),'calendar','overview'];
}
function goTo(p,s,at){
 s.at=at;s.error='';keepDraft(p,s);p.render();
 const box=p.shadowRoot.querySelector('.setup-assistant'),title=box?.querySelector('.setup-head h2');if(!box)return;
 if(box.getBoundingClientRect().top<56)box.scrollIntoView({block:'start',behavior:'instant'});
 title?.focus({preventScroll:true});
}
const step=(p,s,by)=>{const all=setupSteps(s),i=all.indexOf(s.at);goTo(p,s,all[Math.max(0,Math.min(all.length-1,(i<0?0:i)+by))])};

function header(p,t,s,title,lead=''){
 const head=el(p,'div',null,'setup-head'),all=setupSteps(s),i=s.moving||s.stuck?-1:all.indexOf(s.at);
 const top=el(p,'div',null,'setup-top');
 if(i>0){const back=button(p,'',()=>step(p,s,-1),'setup-back');back.append(navIconSvg(p.ownerDocument,'back-arrow'));back.querySelector('path').setAttribute('d','M15 5l-7 7 7 7');back.setAttribute('aria-label',t('Zurück','Back'));back.disabled=s.busy;top.append(back)}
 if(i>=0){const bar=el(p,'div',null,'setup-bar'),fill=el(p,'span');bar.setAttribute('role','progressbar');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',String(all.length));bar.setAttribute('aria-valuenow',String(i+1));bar.setAttribute('aria-label',t('Fortschritt der Einrichtung','Setup Progress'));fill.style.width=Math.round((i+1)/all.length*100)+'%';bar.append(fill);top.append(bar)}
 else top.append(el(p,'small','Alltagshub','setup-step'));
 const stop=button(p,t('Pausieren','Pause'),()=>leave(p),'setup-later');stop.setAttribute('aria-label',t('Einrichtung pausieren','Pause the Setup'));top.append(stop);
 const h=el(p,'h2',title);h.tabIndex=-1;head.append(top,h);for(const line of [lead].flat().filter(Boolean))head.append(el(p,'p',line,'setup-lead'));
 return head;
}
function footer(p,t,s,{next=()=>step(p,s,1),nextLabel,disabled=false,skip=false,note=null}={}){
 const foot=el(p,'div',null,'setup-foot');
 if(note)foot.append(note);
 const go=button(p,nextLabel||t('Weiter','Next'),next,'active setup-next');go.disabled=disabled||s.busy;foot.append(go);
 if(skip)foot.append(button(p,t('Zur Zusammenfassung','Go to the Summary'),()=>{if(typeof skip!=='function'||skip()!==false)goTo(p,s,peopleFit(s)?'overview':'people')},'setup-skip'));
 return foot;
}
// The answers so far stay on this device, for this account only. A pause, another page or a reload loses nothing.
const draftKey=p=>'alltagshub:setup-draft:v1:'+(p.hass?.user?.id||''),DRAFT=['at','household','home','who','single','chosen','fun','moved','fresh','people','modules','tasks','region','selected','owners','extra','cars','pets','school','office','care','due','places','ids','none'];
function dropDraft(p){try{globalThis.localStorage.removeItem(draftKey(p))}catch{}}
function keepDraft(p,s=p.setupState){
 if(!s||s.rest||s.busy||s.moving||p.demoActive)return;
 if(s.at==='home'&&!s.chosen&&!s.home&&!s.moved){dropDraft(p);return}
 try{globalThis.localStorage.setItem(draftKey(p),JSON.stringify({at:Date.now(),s:Object.fromEntries(DRAFT.filter(k=>s[k]!==undefined).map(k=>[k,s[k]]))}))}catch{/* a private window keeps it as long as the page is open */}
}
function readDraft(p){try{const x=JSON.parse(globalThis.localStorage.getItem(draftKey(p))||'null');return x?.s&&Array.isArray(x.s.people)&&Date.now()-x.at<60*864e5?x.s:null}catch{return null}}
/** The answers from before, laid over what Home Assistant knows today. Whoever or whatever is gone by now is left out. */
function resumed(p,base){
 const old=p.demoActive?null:readDraft(p);if(!old||old.fresh!==base.fresh)return null;
 const s={...base};for(const k of DRAFT)if(old[k]!==undefined&&!['people','modules','tasks','selected','owners'].includes(k))s[k]=old[k];
 const now=new Map(base.people.map(x=>[x.key,x])),people=old.people.filter(x=>x&&typeof x.key==='string'&&(now.has(x.key)||x.key.startsWith('n:')&&!base.people.some(y=>y.existing&&y.id===x.id))).map(x=>({...now.get(x.key),...x,...(now.get(x.key)?.existing?{name:now.get(x.key).name}:{})}));
 s.people=[...people,...base.people.filter(x=>!people.some(y=>y.key===x.key)).map(x=>({...x,on:!!x.existing}))];
 s.modules={...base.modules,...Object.fromEntries(Object.entries(old.modules||{}).filter(([k])=>k in base.modules))};s.tasks={...base.tasks,...Object.fromEntries(Object.entries(old.tasks||{}).filter(([k])=>k in base.tasks))};
 s.selected=(old.selected||[]).filter(x=>base.calendars.includes(x));s.owners=Object.fromEntries(Object.entries(old.owners||{}).filter(([,id])=>!id||base.calendars.includes(id)));
 if(!setupSteps(s).includes(s.at))s.at='home';
 return s;
}
const laterKey=p=>'alltagshub:setup-later:v1:'+(p.hass?.user?.id||'');
function leave(p){keepDraft(p);try{globalThis.localStorage.setItem(laterKey(p),'1')}catch{}p.guideOffered=true;p.tab='dashboard';p.render()}
function deferred(p){try{return globalThis.localStorage.getItem(laterKey(p))==='1'}catch{return false}}
function resumeCard(p,t){
 const main=p.shadowRoot.querySelector('main');if(!main||main.querySelector('.setup-resume'))return;
 const rest=readRest(p),draft=!rest&&readDraft(p),card=el(p,'section',null,'setup-resume'),text=el(p,'div');
 if(rest)text.append(el(p,'strong',t('Einrichtung noch nicht vollständig','Setup Not Finished Yet')),el(p,'small',t('Die Verbindung war weg. Deine Angaben liegen noch auf diesem Gerät.','The connection was lost. Your answers are still on this device.')));
 else if(draft)text.append(el(p,'strong',t('Einrichtung pausiert','Setup Paused')),el(p,'small',t('Deine Antworten sind auf diesem Gerät gespeichert. Es geht dort weiter, wo du aufgehört hast.','Your answers are saved on this device. You continue where you left off.')));
 else text.append(el(p,'strong',t('Eigenen Haushalt einrichten','Set Up Your Own Household')),el(p,'small',t('Mit der Frage „Wie wohnst du?“ geht es los.','It starts with the question "How do you live?".')));
 const acts=el(p,'div',null,'setup-resume-acts');
 if(draft)acts.append(button(p,t('Verwerfen','Discard'),async()=>{if(!await p.confirmDialog(t('Die bisherigen Antworten verwerfen?','Discard the answers so far?')))return;dropDraft(p);p.setupState=null;if(p.data?.preferences?.guide_done)try{globalThis.localStorage.removeItem(laterKey(p))}catch{}p.render()},'setup-discard'));
 acts.append(button(p,rest?t('Jetzt speichern','Save Now'):draft?t('Weiter einrichten','Continue Setup'):t('Einrichten','Set Up'),()=>{p.setupState=null;p.tab='setup';p.render()},'active'));card.append(text,acts);
 const intro=main.querySelector('.pageintro');if(intro)intro.after(card);else main.prepend(card);
 const style=el(p,'style');style.textContent=SETUP_CSS;main.append(style);
}
function toggleRow(p,{title,subtitle,checked,onChange,disabled=false,own=false,one=''}){
 const row=el(p,'label',null,'setup-toggle setting-switch');const text=el(p,'span',null,'setup-toggle-text'),name=el(p,'strong',title);if(own){name.translate=false;name.dataset.noI18n=''}text.append(name);if(subtitle)text.append(el(p,'small',subtitle));
 const input=el(p,'input');input.type=one?'radio':'checkbox';if(one)input.name=one;else input.setAttribute('role','switch');input.checked=checked;input.disabled=disabled;input.addEventListener('change',()=>onChange(input.checked));
 row.append(text,input);return row;
}
/** One answer of several, a full row to tap with a box to tick. It changes in place, so nothing jumps and the focus stays. */
function tile(p,{icon,title,sub,on,change}){
 const b=button(p,'',()=>{const next=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(next));change(next)},'setup-tile'),mark=el(p,'span',null,'setup-tile-icon'),copy=el(p,'span',null,'setup-tile-copy');
 mark.append(navIconSvg(p.ownerDocument,icon));copy.append(el(p,'strong',title));if(sub)copy.append(el(p,'small',sub));b.append(mark,copy,el(p,'span',null,'setup-tick'));b.setAttribute('aria-pressed',String(!!on));return b;
}
/** One of several short answers. */
function choice(p,label,list,value,change,cls=''){
 const box=el(p,'div',null,('setup-choice '+cls).trim());box.setAttribute('role','group');box.setAttribute('aria-label',label);
 for(const [id,name] of list){const b=button(p,name,()=>{for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));change(id)});b.dataset.value=String(id);b.setAttribute('aria-pressed',String(id===value));box.append(b)}
 return box;
}

function stepMoving(p,t,s,box){
 box.append(header(p,t,s,t('Umzug aus einer anderen App','Moving from Another App')));
 // Afterwards the assistant starts again with the people and tasks that are here now.
 box.append(movingBlock(p,t,{heading:false,done:()=>{dropDraft(p);p.setupState=null;const next=setupState(p);next.moving=next.moved=true}}));
 const foot=el(p,'div',null,'setup-foot');foot.append(button(p,s.moved?t('Weiter','Next'):t('Zurück','Back'),()=>{s.moving=false;if(s.moved)goTo(p,s,'home');else p.render()},s.moved?'active setup-next':'setup-skip'));box.append(foot);
}
/** A new household gets exactly the areas that fit. One that is in use only gets more, nothing is switched off. */
export function chooseHousehold(s,id){
 s.household=id;const more=[...HOUSEHOLD_AREAS[id]||[],...(id==='family'?['family']:[])];
 if(s.fresh){
  for(const [key,,,,,,def] of MODULES)s.modules[key]=(def||more.includes(key))&&!(id!=='family'&&FOR_CHILDREN.includes(key));
  // Living alone: only the person who is setting this up. The others in Home Assistant can still be added later.
  if(id==='single'){const me=s.people.find(x=>x.me)||(s.people.length===1?s.people[0]:null);for(const x of s.people)x.on=x===me}else if(s.single)s.people.forEach((x,i)=>{x.on=i<MAX_PEOPLE});
  if(id!=='family')for(const x of s.people)delete x.kid;s.single=id==='single';
  // One person does not need a fixed kitchen round every day.
  if('kitchen' in s.tasks)s.tasks.kitchen=id!=='single';
 }else for(const key of HOUSEHOLD_AREAS[id]||[])s.modules[key]=true;
 s.who=!known(s);
}
function stepHome(p,t,s,box){
 box.append(header(p,t,s,t('Wie wohnst du?','How do you live?'),t('Wähle Wohnraum und Haushalt. Danach geht es automatisch weiter.','Choose your home and your household. It then goes on by itself.')));
 const lead=box.querySelector('.setup-lead');lead.setAttribute('role','status');
 // With one answer the page names the other question and leads there, in whichever order they are given.
 const missing=(part,text)=>{lead.textContent=text;for(const x of [where,who])x.classList.toggle('is-open',x===part);part.querySelector('button').focus({preventScroll:true});const at=part.getBoundingClientRect();if(at.top<64||at.bottom>globalThis.innerHeight)part.scrollIntoView({block:'nearest'})};
 // Two short answers on one page. It goes on as soon as both are there, in whichever order.
 const where=el(p,'div',null,'setup-part setup-where'),who=el(p,'div',null,'setup-part setup-where'),ask=el(p,'h3',t('Wohnung oder Haus?','An apartment or a house?'));
 where.append(ask,choice(p,t('Wohnung oder Haus?','An apartment or a house?'),HOMES.map(x=>[x[0],t(x[1],x[2])]),s.home,v=>{s.home=v;if(s.chosen)step(p,s,1);else missing(who,t('Noch eine Frage: Wer wohnt dort?','One more question: Who lives there?'))}));
 for(const b of where.querySelectorAll('button')){const icon=el(p,'span');icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+HOMES.find(x=>x[0]===b.dataset.value)[3]+'"/></svg>';b.prepend(icon)}
 const list=el(p,'div',null,'setup-homes');for(const [id,de,en,sde,sen,path] of HOUSEHOLDS){const b=button(p,'',()=>{if(s.household!==id||s.fresh&&!s.chosen)chooseHousehold(s,id);s.chosen=true;if(s.home){step(p,s,1);return}for(const x of list.children)x.setAttribute('aria-pressed',String(x===b));missing(where,t('Noch eine Frage: Wohnung oder Haus?','One more question: An apartment or a house?'))},'setup-home'),icon=el(p,'span'),copy=el(p,'span');icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';copy.append(el(p,'strong',t(de,en)),el(p,'small',t(sde,sen)));b.append(icon,copy);b.dataset.household=id;b.setAttribute('aria-pressed',String(s.household===id));list.append(b)}
 who.append(el(p,'h3',t('Wer wohnt dort?','Who lives there?')),list);
 if(typeof p.startDemo==='function')box.append(button(p,t('Erst die Demo ansehen','Try the Demo First'),()=>{keepDraft(p,s);p.setupKept=s;p.guideOffered=true;p.startDemo(['flat','single'].includes(s.household)?s.household:'family')},'setup-link setup-demo-button'));
 box.append(where,who);if(s.household)box.append(footer(p,t,s));
 const ways=el(p,'div',null,'setup-ways');
 if(canMove(p)){const b=button(p,t('Aus einer anderen App umziehen','Move from Another App'),()=>{s.moving=true;p.render()},'setup-moving');b.append(Object.assign(el(p,'small',MOVING_APPS),{translate:false}));b.lastChild.dataset.noI18n='';ways.append(b)}
 if(ways.children.length)box.append(ways);
}
function stepPeople(p,t,s,box){
 const family=s.household==='family',one=alone(s)&&s.fresh;
 box.append(header(p,t,s,alone(s)?t('Wer bist du?','Who are you?'):t('Wer wohnt bei euch?','Who lives with you?'),one?s.people.length?t('Wähle deinen Namen oder trag ihn ein.','Choose your name or type it in.'):'':[s.people.some(x=>!x.existing)?t('Nur ausgewählte Personen werden übernommen.','Only the people you select are added.'):'',family?t('Kind auswählen und festlegen, ob es mithilft.','Mark the children and say whether they help.'):''].filter(Boolean)));
 const list=el(p,'div',null,'setup-list'),redraw=[],problem=el(p,'p',null,'setup-error');problem.setAttribute('role','alert');problem.hidden=true;
 // A name that was typed but not added yet counts too, with the button as well as with Enter.
 const take=()=>{
  const name=s.extra.trim();if(!name)return true;
  const why=active(s).some(x=>norm(x.name)===norm(name))&&!one?t('Diesen Namen gibt es schon. Trag zum Beispiel einen Spitznamen ein.','This name is already there. Try a nickname, for example.'):active(s).length>=MAX_PEOPLE&&!one?t('Zwölf Personen sind möglich. Wähle erst jemanden ab.','Twelve people are possible. Deselect somebody first.'):'';
  if(why){problem.textContent=why;problem.hidden=false;p.shadowRoot.querySelector('.setup-add input')?.focus({preventScroll:true});return false}
  if(one)for(const x of s.people)x.on=false;s.people.push({key:'n:'+uid(),name,entity:'',on:true});s.extra='';return true;
 };
 // Without a name there is nothing to go on with. The page says what is missing, right at the field, and leads there.
 const lead=()=>{const twice=s.extra.trim()?null:sameName(s)[0],field=twice?[...p.shadowRoot.querySelectorAll('.setup-twice')].find(n=>!n.hidden)?.querySelector('input'):p.shadowRoot.querySelector('.setup-add input');need.classList.add('is-asked');field?.focus()};
 const foot=footer(p,t,s,{next:()=>{if(!take())return;if(!peopleFit(s)){check();lead();return}step(p,s,1)},skip:()=>take()});
 const need=el(p,'p',s.people.length?one?t('Wähle deinen Namen aus oder trag ihn hier ein.','Choose your name or enter it here.'):t('Wähle oben jemanden aus oder trag hier einen Namen ein.','Choose somebody above or enter a name here.'):t('Trag zuerst deinen Namen ein.','Enter your name first.'),'setup-need');need.id='setup-need';need.setAttribute('role','status');
 const check=()=>{for(const draw of redraw)draw();const typed=!!s.extra.trim(),ready=typed||peopleFit(s),skip=foot.querySelector('.setup-skip');need.hidden=typed||active(s).length>0;if(skip)skip.hidden=!ready};
 for(const person of s.people){
  const row=el(p,'div',null,'setup-person'),extra=el(p,'div',null,'setup-person-more'),kid=button(p,t('Kind','Child'),()=>{person.kid=!person.kid;if(person.kid&&person.helps===undefined)person.helps=true;if(person.kid&&s.fresh&&!s.fun){s.fun=true;s.modules.fun=true}p.render()},'setup-kid');
  kid.setAttribute('aria-label',t('Kind','Child')+': '+person.name);
  // Two people with the same name need something to tell them apart, here and in every list later.
  const twice=el(p,'label',null,'setup-field setup-twice'),nick=el(p,'input');nick.maxLength=60;nick.value=person.name;twice.append(el(p,'span',t('Diesen Namen gibt es zweimal. Wie sollen wir die Person nennen?','This name is there twice. What should we call this person?')),nick);
  if(person.entity){const mark=el(p,'small');const id=el(p,'span',person.entity);id.translate=false;id.dataset.noI18n='';mark.append(el(p,'span',t('In Home Assistant','In Home Assistant')),': ',id);twice.append(mark)}
  nick.addEventListener('input',()=>{person.name=nick.value;const title=row.querySelector('.setup-toggle-text strong');title.textContent=nick.value;person.edited=true;check()});
  redraw.push(()=>{const asks=family&&person.on&&!person.existing;kid.hidden=!asks;kid.setAttribute('aria-pressed',String(!!person.kid));extra.hidden=!asks||!person.kid;
   twice.hidden=!person.on||person.existing||!(person.edited||sameName(s).includes(person));
   if(!extra.hidden&&!extra.children.length)extra.append(choice(p,t('Hilft im Haushalt','Helps around the house'),[['yes',t('Hilft mit · bis 60 Min./Woche','Helps · up to 60 min a week')],['no',t('Noch zu klein','Still too small')]],person.helps?'yes':'no',v=>{person.helps=v==='yes'}))});
  row.append(toggleRow(p,{title:person.name,own:true,one:one?'setup-me':'',subtitle:person.existing?t('Bereits angelegt','Already added'):person.me?t('Das bist du','This is you'):'',checked:person.on,onChange:v=>{
   if(one){for(const x of s.people)x.on=x===person;s.extra='';const typed=p.shadowRoot.querySelector('.setup-add input');if(typed)typed.value=''}
   else if(v&&active(s).length>=MAX_PEOPLE){p.render();return}else person.on=v;
   check()}}),kid,extra,twice);list.append(row);
 }
 if(s.people.length)box.append(list);
 const add=el(p,'form',null,'setup-add');const input=el(p,'input');input.placeholder=s.people.length&&!one?t('Weitere Person','Another Person'):t('Dein Name','Your Name');input.maxLength=60;input.value=s.extra;input.setAttribute('aria-label',t('Name','Name'));input.addEventListener('input',()=>{s.extra=input.value;problem.hidden=true;check()});
 const plus=el(p,'button',t('Hinzufügen','Add'));plus.type='submit';plus.hidden=one;
 add.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();if(!s.extra.trim()||!take())return;if(one){step(p,s,1);return}p.render();p.shadowRoot.querySelector('.setup-add input')?.focus({preventScroll:true})});
 add.append(input,plus);const more=el(p,'div',null,'setup-part');input.setAttribute('aria-describedby','setup-need');more.append(add,problem,need,el(p,'p',t('Ein Name erstellt keinen Home-Assistant-Zugang.','A name does not create a Home Assistant account.'),'setup-hint'));box.append(more);
 if(kids(s).length){const fun=el(p,'div',null,'setup-list setup-fun');fun.append(toggleRow(p,{title:t('Punkte und Belohnungen','Points and Rewards'),subtitle:t('Für erledigte Aufgaben, zum Beispiel ein Filmabend','For finished tasks, a film night for example'),checked:!!s.modules.fun,onChange:v=>{s.modules.fun=v}}));box.append(fun)}
 box.append(foot);check();
}
function stepTiles(p,t,s,box,{title,lead,list,none,more=[]}){
 box.append(header(p,t,s,title,lead));
 const fits=x=>!x[6].length||x[6].includes(s.household||'family'),rows=[...list,...more.flatMap(x=>x[1])].filter(fits),foot=footer(p,t,s,{skip:true}),next=foot.querySelector('.setup-next'),label=()=>{next.textContent=rows.some(x=>s.modules[x[0]])?t('Weiter','Next'):none};
 const fill=part=>{const grid=el(p,'div',null,'setup-list setup-tiles');for(const [key,icon,de,en,sde,sen] of part.filter(fits)){const b=tile(p,{icon,title:t(de,en),sub:t(sde,sen),on:s.modules[key],change:v=>{s.modules[key]=v;if(key==='fun')s.fun=true;label()}});b.dataset.area=key;grid.append(b)}return grid};
 box.append(fill(list));for(const [name,part] of more){const group=el(p,'div',null,'setup-part');group.append(el(p,'h3',name),fill(part));box.append(group)}
 label();box.append(foot);
}
const stepLife=(p,t,s,box)=>stepTiles(p,t,s,box,{title:alone(s)?t('Was gehört zu deinem Alltag?','What is part of your everyday life?'):t('Was gehört zu eurem Alltag?','What is part of your everyday life?'),lead:t('Mehrere Antworten möglich','Several answers possible'),list:LIFE.map(x=>x[0]==='maintenance'&&s.home?[x[0],x[1],...(s.home==='house'?['Haus und Technik','House and Appliances']:['Wohnung und Technik','Apartment and Appliances']),...x.slice(4)]:x),more:[[t('Gesundheit','Health'),HEALTH]],none:t('Ohne Auswahl weiter','Continue Without a Choice')});
const stepHelp=(p,t,s,box)=>stepTiles(p,t,s,box,{title:t('Wobei soll Alltagshub helfen?','What should Alltagshub help with?'),lead:t('Mehrere Antworten möglich · Vorschläge sind schon ausgewählt','Several answers possible · suggestions are already selected'),list:HELP,none:t('Nur Aufgaben und Kalender','Just Tasks and the Calendar')});
const carName=(t,s,i)=>s.cars.length>1?t('Auto','Car')+' '+(i+1):alone(s)?t('Mein Auto','My car'):t('Unser Auto','Our car');
function stepCars(p,t,s,box){
 const there=p.data?.vehicles||[];if(!s.cars.length&&!there.length)s.cars.push({fuel:'petrol',held:'owned'});
 box.append(header(p,t,s,there.length?t('Noch ein Auto?','Another car?'):alone(s)?t('Wie viele Autos hast du?','How many cars do you have?'):t('Wie viele Autos habt ihr?','How many cars do you have?')));
 if(there.length){const l=el(p,'p',there.map(x=>x.name).join(', '),'setup-there');l.translate=false;l.dataset.noI18n='';box.append(l)}
 const start=there.length?0:1;box.append(choice(p,t('Anzahl','Number'),Array.from({length:MAX_CARS+1-start},(_,i)=>[i+start,String(i+start)]),s.cars.length,n=>{while(s.cars.length<n)s.cars.push({fuel:'petrol',held:'owned'});s.cars.length=n;p.render();p.shadowRoot.querySelector('.setup-count [data-value="'+n+'"]')?.focus({preventScroll:true})},'setup-count'));
 const note=el(p,'p',null,'setup-note'),told=()=>{note.hidden=!s.cars.length;note.textContent=s.cars.map((c,i)=>(s.cars.length>1?(i+1)+': ':'')+t(...FUELS.find(x=>x[0]===c.fuel).slice(1))+', '+t(...HELD.find(x=>x[0]===c.held).slice(1)).toLocaleLowerCase()).join(' · ')};
 s.cars.forEach((car,i)=>{
  const card=el(p,'div',null,'setup-card'),name=el(p,'input');name.maxLength=60;name.value=car.name||'';name.placeholder=carName(t,s,i);name.setAttribute('aria-label',t('Name des Autos','Name of the car')+' '+(i+1));name.addEventListener('input',()=>{car.name=name.value});
  const hint=el(p,'p',null,'setup-hint'),say=()=>{hint.hidden=car.held==='owned';hint.textContent=car.held==='lease'?t('Für die Rückgabeerinnerung fehlt noch das Vertragsende. Du trägst es danach beim Auto ein.','The reminder to return it still needs the end of the contract. You add it to the car afterwards.'):t('Laufzeit und Rate trägst du danach beim Auto ein.','You add the term and the rate to the car afterwards.')};
  card.append(name,choice(p,t('Antrieb','Fuel'),FUELS.map(x=>[x[0],t(x[1],x[2])]),car.fuel,v=>{car.fuel=v;told()}),choice(p,t('Wie gehört euch das Auto?','How do you hold the car?'),HELD.map(x=>[x[0],t(x[1],x[2])]),car.held,v=>{car.held=v;say();told()}),hint);say();box.append(card);
 });
 told();box.append(footer(p,t,s,{skip:true,note}));
}
function stepPets(p,t,s,box){
 const there=p.data?.pets||[];
 box.append(header(p,t,s,alone(s)?t('Wer wohnt noch bei dir?','Who else lives with you?'):t('Wer wohnt noch bei euch?','Who else lives with you?'),t('Tippe an, was für Tiere es sind. Bei zweien tippst du zweimal.','Tap what kind of animals they are. For two of them, tap twice.')));
 if(there.length){const l=el(p,'p',there.map(x=>x.name).join(', '),'setup-there');l.translate=false;l.dataset.noI18n='';box.append(l)}
 const list=el(p,'div',null,'setup-list setup-pets');
 const draw=()=>{list.replaceChildren();list.hidden=!s.pets.length;s.pets.forEach((pet,i)=>{
  const kind=SPECIES.find(x=>x[0]===pet.species),row=el(p,'div',null,'setup-pet'),name=el(p,'input'),off=button(p,'',()=>{s.pets.splice(i,1);draw()},'setup-remove');
  name.maxLength=60;name.value=pet.name||'';name.placeholder=t('Name','Name');name.setAttribute('aria-label',t('Name','Name')+': '+t(kind[1],kind[2]));name.addEventListener('input',()=>{pet.name=name.value});
  off.append(navIconSvg(p.ownerDocument,'plus'));off.querySelector('path').setAttribute('d','M6 6l12 12M18 6L6 18');off.setAttribute('aria-label',t('Entfernen','Remove')+': '+(pet.name||t(kind[1],kind[2])));row.append(el(p,'span',t(kind[1],kind[2])),name,off);list.append(row)})};
 const chips=el(p,'div',null,'setup-choice setup-species');for(const [id,de,en] of SPECIES){const b=button(p,'+ '+t(de,en),()=>{if(s.pets.length>=MAX_PETS)return;s.pets.push({species:id});draw()});b.dataset.species=id;chips.append(b)}
 draw();box.append(chips,list,footer(p,t,s,{skip:true}));
}
/** Several short answers at once. Tapping again takes one back. */
function several(p,label,list,has,change){
 const box=el(p,'div',null,'setup-choice');box.setAttribute('role','group');box.setAttribute('aria-label',label);
 for(const [id,name] of list){const b=button(p,name,()=>{change(id);for(const x of box.children)x.setAttribute('aria-pressed',String(has(x.dataset.value)))});b.dataset.value=String(id);b.setAttribute('aria-pressed',String(has(String(id))));box.append(b)}
 return box;
}
/** One short page for everything that a tap can fill in. Whatever needs typing waits for the area itself. */
function stepDetails(p,t,s,box){
 box.append(header(p,t,s,t('Kurz nachgefragt','A Few Quick Details'),t('Optional · Termine später ändern','Optional · dates can be changed later')));
 const part=(key,title,hint='')=>{const b=el(p,'div',null,'setup-part setup-detail');b.dataset.detail=key;b.append(el(p,'h3',title));if(hint)b.append(el(p,'p',hint,'setup-hint'));box.append(b);return b};
 const person=(host,x,answers)=>{const row=el(p,'div',null,'setup-answer');if(s.people.filter(y=>y.on).length>1){const n=el(p,'strong',x.name);n.translate=false;n.dataset.noI18n='';row.append(n)}row.append(answers);host.append(row)};
 if(asked(s,'timetable')){
  const b=part('timetable',alone(s)?t('Schule oder Uni?','School or uni?'):t('Wer geht zur Schule oder studiert?','Who goes to school or studies?'),t('Dann liegt der Stundenplan schon bereit. Die Stunden trägst du später ein.','The timetable is then ready to fill in. You add the lessons later.'));
  // A child who helps at home usually goes to school. One tap takes it back.
  for(const x of pupils(s))if(x.kid&&!(x.key in s.school)&&!(p.data?.timetables||[]).some(y=>y.person===x.id))s.school[x.key]='school';
  for(const x of pupils(s))person(b,x,several(p,x.name,[['school',t('Schule','School')],['study',t('Uni','Uni')]],v=>s.school[x.key]===v,v=>{s.school[x.key]=s.school[x.key]===v?'':v}));
 }
 if(asked(s,'homeoffice')){
  const b=part('homeoffice',alone(s)?t('Wann arbeitest du zu Hause?','When do you work from home?'):t('Wer arbeitet wann zu Hause?','Who works from home and when?'),t('Bei „Wechselt“ fragt Alltagshub jede Woche neu.','With "Varies" Alltagshub asks again every week.'));
  for(const x of workers(s)){const has=v=>v==='week'?!!s.office[x.key]?.weekly:!!s.office[x.key]?.days.includes(Number(v));
   person(b,x,several(p,x.name,[...DAYS.map(([de,en],i)=>[i,t(de,en)]),['week',t('Wechselt','Varies')]],has,v=>{const now=s.office[x.key]||={days:[],weekly:false};if(v==='week'){now.weekly=!now.weekly;if(now.weekly)now.days=[]}else{now.weekly=false;now.days=now.days.includes(v)?now.days.filter(d=>d!==v):[...now.days,v].sort()}}));}
 }
 const pick=(key,title,hint,list,own,change=()=>{})=>{const b=part(key,title,hint);b.append(several(p,title,list,v=>own.includes(v),v=>{const i=own.indexOf(v);if(i<0)own.push(v);else own.splice(i,1);change()}));return b};
 if(asked(s,'maintenance')){const dates=el(p,'div',null,'setup-dates'),show=()=>dates.replaceChildren(...dateRows(p,t,s)),have=new Set((p.data?.maintenance||[]).map(x=>norm(x.name)));pick('maintenance',t('Welche Wartung möchtest du planen?','Which maintenance would you like to plan?'),'',suited(s,CARE).filter(x=>!have.has(norm(x[1]))&&!have.has(norm(x[2]))).map(x=>[x[0],t(x[1],x[2])]),s.care,show).append(dates);show()}
 if(asked(s,'booking')){const have=new Set((p.data?.bookings?.places||[]).map(x=>norm(x.name)));pick('booking',t('Was teilt ihr euch?','What do you share?'),t('Dafür kann dann jede Person eine Zeit reservieren.','Everyone can then reserve a time for it.'),suited(s,PLACES).filter(x=>!have.has(norm(x[1]))&&!have.has(norm(x[2]))).map(x=>[x[0],t(x[1],x[2])]),s.places)}
 box.append(footer(p,t,s,{skip:true}));
}
/** The first date of every chosen maintenance job, to be changed right there. */
const dateRows=(p,t,s)=>picked(s,'care',CARE).map(([key,de,en])=>{const row=el(p,'label',null,'setup-date'),when=el(p,'input');when.type='date';when.value=dueOf(p,s,key);when.min=p.data.today||p.data.week;when.addEventListener('change',()=>{if(when.value)s.due[key]=when.value;else when.value=dueOf(p,s,key)});row.append(el(p,'span',t(de,en)),when);return row});
/** What the short page answered, only for areas that are still switched on. */
const schooled=s=>asked(s,'timetable')?pupils(s).filter(x=>s.school[x.key]):[];
const atHome=s=>asked(s,'homeoffice')?workers(s).filter(x=>s.office[x.key]?.weekly||s.office[x.key]?.days.length):[];
const officeOf=(s,x)=>{const o=atHome(s).includes(x)&&s.office[x.key];return o?{homeoffice:[...o.days],homeoffice_mode:o.weekly?'weekly':'fixed',...(o.weekly?{homeoffice_ask:true}:{})}:{}};
/** The first date of a maintenance job: two weeks from now, then one more each week, unless another day was chosen. */
const dueOf=(p,s,key)=>{if(s.due[key])return s.due[key];const d=new Date((p.data.today||p.data.week)+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+14+7*Math.max(0,suited(s,CARE).filter(x=>s.care.includes(x[0])).findIndex(x=>x[0]===key)));return s.due[key]=d.toISOString().slice(0,10)};
const picked=(s,k,list)=>asked(s,k==='care'?'maintenance':'booking')?suited(s,list).filter(x=>s[k].includes(x[0])):[];
function frequency(t,every,count){
 if(every===1&&count===7)return t('täglich','daily');
 if(every===1)return count===1?t('1× pro Woche','once a week'):count+t('× pro Woche','× a week');
 return t('alle '+every+' Wochen','every '+every+' weeks');
}
function stepCalendar(p,t,s,box){
 const names=p.hass?.states||{},label=id=>String(names[id]?.attributes?.friendly_name||id);
 box.append(header(p,t,s,s.calendars.length?t('Welche Kalender möchtest du sehen?','Which calendars would you like to see?'):t('Ferien und Feiertage','School Breaks and Holidays'),s.calendars.length?t('Sie kommen aus Home Assistant. Bis zu fünf für den Start.','They come from Home Assistant. Up to five to begin with.'):t('In Home Assistant ist kein Kalender verfügbar.','No calendar is available in Home Assistant.')));
 if(s.calendars.length){
  const list=el(p,'div',null,'setup-chips'),full=()=>{for(const b of list.children)b.disabled=b.getAttribute('aria-pressed')!=='true'&&s.selected.length>=5};
  for(const id of s.calendars){const b=button(p,label(id),()=>{const on=!s.selected.includes(id);if(on&&s.selected.length>=5)return;s.selected=on?[...s.selected,id]:s.selected.filter(x=>x!==id);if(!on)for(const k of Object.keys(s.owners))if(s.owners[k]===id)delete s.owners[k];b.setAttribute('aria-pressed',String(on));full();mine()},'setup-chip');b.translate=false;b.dataset.noI18n='';b.dataset.calendar=id;b.setAttribute('aria-pressed',String(s.selected.includes(id)));list.append(b)}
  full();box.append(list);let mine=()=>{};
  const people=s.people.filter(x=>x.on);
  if(people.length>1){
   const more=el(p,'details',null,'setup-more');more.open=s.ownersOpen===true;more.addEventListener('toggle',()=>{s.ownersOpen=more.open});more.append(el(p,'summary',t('Wem gehört welcher Kalender? (optional)','Whose calendar is whose? (optional)')));
   const owners=el(p,'div',null,'setup-owners');
   // Only a calendar that is chosen above can belong to somebody. Taking it out up there takes it out here too.
   mine=()=>{more.hidden=!s.selected.length;owners.replaceChildren();for(const person of people){
    const field=el(p,'label',null,'setup-field'),pick=el(p,'select'),who=el(p,'span',person.name);who.translate=false;who.dataset.noI18n='';field.append(who,pick);
    pick.append(Object.assign(el(p,'option',t('Kein eigener Kalender','No calendar of their own')),{value:''}));
    for(const id of s.calendars.filter(x=>s.selected.includes(x)))pick.append(Object.assign(el(p,'option',label(id)),{value:id}));
    pick.value=s.selected.includes(s.owners[person.key])?s.owners[person.key]:'';pick.addEventListener('change',()=>{s.owners[person.key]=pick.value});owners.append(field);
   }};mine();
   more.append(owners);box.append(more);
  }
 }
 const region=el(p,'label',null,'setup-field');region.append(el(p,'span',s.calendars.length?t('Ferien und Feiertage für','School breaks and holidays for'):t('Deine Region','Your Region')));
 const select=el(p,'select');select.dataset.region='';select.append(Object.assign(el(p,'option',t('Nicht anzeigen','Do not show')),{value:''}));for(const [c,n] of holidayRegions(REGIONS)){const o=el(p,'option',n);o.value=c;select.append(o)}select.value=s.region;select.addEventListener('change',()=>{s.region=select.value});region.append(select);
 if(!s.calendars.length){const help=button(p,t('Kalender verbinden','Connect a Calendar'),()=>{const box=p.shadowRoot.querySelector('.setup-connect');box.hidden=!box.hidden;help.setAttribute('aria-expanded',String(!box.hidden))},'setup-link');help.setAttribute('aria-expanded','false');const how=el(p,'p',t('Öffne in Home Assistant Einstellungen, Geräte & Dienste und füge zum Beispiel Google Kalender, CalDAV für iCloud oder den lokalen Kalender hinzu. Danach wählst du ihn in Alltagshub unter Kalender aus.','In Home Assistant open Settings, Devices & services and add Google Calendar, CalDAV for iCloud or the local calendar, for example. Then choose it in Alltagshub under Calendar.'),'setup-hint setup-connect');how.hidden=true;box.append(help,how)}
 box.append(region,footer(p,t,s,s.calendars.length?{}:{nextLabel:t('Ohne Kalender weiter','Continue without a Calendar')}));
}
/** What fits the house or the flat. The answer is the last entry of a line, when there is one. */
const suited=(s,list)=>list.filter(x=>homeFits(s.home,['house','apartment'].includes(x[x.length-1])?x[x.length-1]:''));
/** The suggestions that are picked, whether the setup starts with them or without. */
const chosenTasks=(p,s)=>{const taken=new Set((p.data?.tasks||[]).map(x=>norm(x.name)));return suited(s,STARTERS).filter(x=>s.tasks[x[0]]&&!taken.has(norm(x[1]))&&!taken.has(norm(x[2])))};
/** Without tasks: the answer on the last page, and until then whatever fits this household. */
const without=(p,s)=>s.none??!chosenTasks(p,s).length;
function tasksLine(p,t,s){
 const chosen=chosenTasks(p,s),minutes=chosen.reduce((a,[,,,,,every,count,m])=>a+m*count/every,0),people=Math.max(1,s.people.filter(x=>x.on&&!(x.kid&&!x.helps)).length);
 return t('etwa ','about ')+Math.round(minutes/people)+' '+(people===1?t('Min. pro Woche','min per week'):t('Min. pro Person und Woche','min per person and week'));
}
function stepOverview(p,t,s,box){
 box.append(header(p,t,s,alone(s)?t('Das ist dein Alltagshub','This is your Alltagshub'):t('Das ist euer Alltagshub','This is your Alltagshub'),t('Du kannst die Aufgaben vor dem Speichern ändern.','You can change the tasks before you save.')));
 // Two even columns in the order of the menu, with the short name of each area.
 const chips=el(p,'ul',null,'setup-areas'),area=(icon,name,key='')=>{const c=el(p,'li',null,'setup-area'),mark=el(p,'span',null,'setup-area-icon');if(key)c.dataset.area=key;mark.append(navIconSvg(p.ownerDocument,icon));c.append(mark,el(p,'span',name));chips.append(c)};
 area('my-tasks',t('Aufgaben','Tasks'));area('week',t('Kalender','Calendar'));
 for(const [id] of CLUSTERS)for(const [key,prefs,de,en] of MODULES)if(s.modules[key]&&clusterOf(prefs[0].slice(0,-8))[0]===id)area(prefs[0].slice(0,-8),t(...(SHORT[key]||[de,en])),key);
 box.append(chips);
 const more=el(p,'details',null,'setup-more');more.open=s.moreOpen===true;more.addEventListener('toggle',()=>{s.moreOpen=more.open});more.append(el(p,'summary',t('Bereiche ändern','Change Areas')));
 for(const [id,name,english] of CLUSTERS){
  const rows=MODULES.filter(x=>clusterOf(x[1][0].slice(0,-8))[0]===id);if(!rows.length)continue;const list=el(p,'div',null,'setup-list');
  for(const [key,,de,en,sde,sen] of rows){const row=toggleRow(p,{title:t(de,en),subtitle:t(sde,sen),checked:s.modules[key],onChange:v=>{s.modules[key]=v;p.render();p.shadowRoot.querySelector('.setup-more [data-switch='+key+']')?.focus({preventScroll:true})}});row.querySelector('input').dataset.switch=key;list.append(row)}
  more.append(el(p,'h3',t(name,english),'setup-group'),list);
 }
 box.append(more);
 const extras=el(p,'div',null,'setup-result');
 const line=(icon,title,text,own=false)=>{const row=el(p,'div',null,'setup-result-row'),mark=el(p,'span',null,'setup-tile-icon'),copy=el(p,'span',null,'setup-tile-copy'),small=el(p,'small',text);if(own){small.translate=false;small.dataset.noI18n=''}mark.append(navIconSvg(p.ownerDocument,icon));copy.append(el(p,'strong',title),small);row.append(mark,copy);extras.append(row);return small};
 // With suggestions or without: a clear choice, and below it what the first week looks like.
 const start=el(p,'div',null,'setup-part setup-start'),both=el(p,'div',null,'setup-list'),has=!!p.data?.tasks?.length;both.setAttribute('role','group');both.setAttribute('aria-label',t('Erste Aufgaben','First Tasks'));start.append(el(p,'h3',t('Erste Aufgaben','First Tasks')),both);
 const pick=(none,title)=>{const b=button(p,'',()=>{s.none=none;if(!none&&!chosenTasks(p,s).length)adjust.open=true;show()},'setup-tile setup-with'),copy=el(p,'span',null,'setup-tile-copy'),name=el(p,'strong',title),small=el(p,'small');copy.append(name,small);b.append(copy,el(p,'span',null,'setup-tick'));b.dataset.start=none?'none':'tasks';both.append(b);return {b,name,small}};
 const some=pick(false,''),empty=pick(true,has?t('Ohne neue Aufgaben','Without New Tasks'):t('Ohne Aufgaben starten','Start without Tasks'));empty.small.textContent=t('Du legst sie später selbst an.','You add your own later.');
 const show=()=>{const n=chosenTasks(p,s).length,none=without(p,s);some.b.setAttribute('aria-pressed',String(!none));empty.b.setAttribute('aria-pressed',String(none));some.name.replaceChildren(...(n?[t('Mit','Start with'),' ',String(n),' ',n===1?t('Vorschlag starten','Suggested Task'):t('Vorschlägen starten','Suggested Tasks')]:[t('Mit Vorschlägen starten','Start with Suggestions')]));some.small.textContent=n?tasksLine(p,t,s):t('Tippe an, was zu euch passt.','Tap what suits you.');adjust.hidden=none;if(none){soon.hidden=share.hidden=true}first()};
 const adjust=el(p,'details',null,'setup-more setup-adjust');adjust.open=s.tasksOpen===true;adjust.addEventListener('toggle',()=>{s.tasksOpen=adjust.open});adjust.append(el(p,'summary',t('Aufgaben anpassen','Adjust the Tasks')));
 const taken=new Set((p.data?.tasks||[]).map(x=>norm(x.name))),grid=el(p,'div',null,'setup-chips');
 for(const [key,de,en,,,every,count,minutes] of suited(s,STARTERS)){
  const exists=taken.has(norm(de))||taken.has(norm(en)),chip=button(p,'',()=>{if(exists)return;s.tasks[key]=!s.tasks[key];chip.setAttribute('aria-pressed',String(s.tasks[key]));s.none=false;show()},'setup-chip');
  chip.setAttribute('aria-pressed',String(exists||!!s.tasks[key]));chip.disabled=exists;chip.append(el(p,'strong',t(de,en)),el(p,'small',exists?t('Schon vorhanden','Already there'):frequency(t,every,count)+' · '+minutes+' '+t('Min.','min')));grid.append(chip);
 }
 adjust.append(grid);
 // Who gets the first tasks says more than any explanation of how they are shared out.
 const soon=el(p,'ul',null,'setup-first'),share=el(p,'p',null,'setup-hint setup-share');soon.hidden=share.hidden=true;share.dataset.noI18n='';let latest=0;
 const first=()=>{const turn=++latest;setTimeout(async()=>{
  if(turn!==latest||!box.isConnected||without(p,s)||!peopleFit(s))return;
  try{const plan=setupPayload(p,s,t,await speech(p,t)),got=await p.request('change',{action:'configure',preview:true,...plan});if(turn!==latest||!box.isConnected||!Array.isArray(got?.rows))return;
   soon.replaceChildren(...got.rows.map(x=>{const row=el(p,'li');row.dataset.noI18n='';row.append(el(p,'strong',x.name),el(p,'span',[alone(s)?'':x.person_name,shortDay(p,x.date)].filter(Boolean).join(' · ')));return row}));soon.hidden=!got.rows.length;const parts=active(s).length>1?got.share||[]:[],say=await speech(p,t);share.textContent=say('Erste Woche','First week')+': '+parts.map(x=>x.name+' '+x.minutes+' '+say('Min.','min')).join(' · ');share.hidden=!parts.length}catch{soon.hidden=share.hidden=true}
 },250)};show();
 start.append(soon,share,adjust);extras.append(start);
 // Names typed by hand stand next to ready made ones, so each word is translated here and not the whole line.
 const names=(icon,title,list)=>{const small=line(icon,title,list(t).join(', '),true);speech(p,t).then(say=>{small.textContent=list(say).join(', ')})};
 if(s.modules.vehicles&&s.cars.length)names('vehicles',t('Fahrzeuge','Vehicles'),say=>s.cars.map((c,i)=>c.name?.trim()||carName(say,s,i)));
 if(s.modules.pets&&s.pets.length)names('pets',t('Haustiere','Pets'),say=>s.pets.map(x=>petName(say,x)));
 if(schooled(s).length)line('timetable',t('Stundenpläne','Timetables'),schooled(s).map(x=>x.name).join(', '),true);
 if(atHome(s).length)line('homeoffice',t('Homeoffice','Working from Home'),atHome(s).map(x=>x.name).join(', '),true);
 for(const [k,icon,title,list] of [['care','maintenance',t('Hauswartung','Home Maintenance'),CARE],['places','booking',t('Reservieren','Booking'),PLACES]]){const rows=picked(s,k,list);if(!rows.length)continue;if(k==='care'){line(icon,title,t('Zum ersten Mal fällig, du kannst jeden Tag ändern:','Due for the first time, you can change each day:'));const dates=el(p,'div',null,'setup-dates');dates.append(...dateRows(p,t,s));extras.append(dates)}else names(icon,title,say=>rows.map(x=>say(x[1],x[2])))}
 box.append(extras);
 if(s.error){const err=el(p,'p',s.error,'setup-error');err.setAttribute('role','alert');box.append(err)}
 for(const x of kids(s).filter(x=>x.helps))line('family',x.name,t('höchstens 60 Min. pro Woche','60 min per week at most')).previousSibling.dataset.noI18n='';
 box.append(footer(p,t,s,{next:()=>peopleFit(s)?finish(p,t,s):goTo(p,s,'people'),nextLabel:s.busy?t('Wird gespeichert …','Saving …'):t('Fertig, loslegen','Done, Start Now')}));
}
const shortDay=(p,day)=>{try{return new Intl.DateTimeFormat(p.hass?.locale?.language||'de',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'))}catch{return day}};
const petName=(t,x)=>{const k=SPECIES.find(y=>y[0]===x.species);return x.name?.trim()||t(k[1],k[2])};

export function setupPayload(p,s,t,say=t){
 const draft=p.makeDraft(p.data);
 const people=[...draft.people];
 for(const person of s.people){
  if(person.existing){if(!person.on){const i=people.findIndex(x=>x.id===person.id);if(i>=0&&!draft.tasks.some(task=>task.fixed===person.id))people.splice(i,1)}else{const i=people.findIndex(x=>x.id===person.id);if(i>=0)people[i]={...people[i],...officeOf(s,person)}}continue}
  if(!person.on||people.some(x=>person.entity&&x.entity===person.entity))continue;
  // A child who helps gets at most an hour a week, a small one gets nothing on its own. Both can be changed under people.
  const small=person.kid&&!person.helps;
  people.push({id:person.id||=uid(),name:person.name.trim().slice(0,60),days:small?[]:[0,1,2,3,4,5,6],budget:person.kid&&!small?KID_MINUTES:0,absences:[],entity:person.entity||'',...officeOf(s,person)});
 }
 const tasks=[...draft.tasks],taken=new Set(tasks.map(x=>norm(x.name)));
 // The first day stays small: two short tasks today, then one more each day. Set up on a Sunday, a whole week would otherwise be due at once.
 const today=p.data.today||p.data.week,later=n=>{const d=new Date(today+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};let rank=0;
 for(const [key,de,en,dde,den,every,count,minutes] of suited(s,STARTERS).sort((a,b)=>FIRST_DAY.includes(b[0])-FIRST_DAY.includes(a[0]))){
  const name=say(de,en);if(without(p,s)||!s.tasks[key]||[de,en,name].some(x=>taken.has(norm(x)))||tasks.length>=100)continue;
  tasks.push({id:(s.ids||={})[key]||=uid(),name,description:say(dde,den),priority:'normal',project:'',checklist:[],room_id:'',planned:true,days:[0,1,2,3,4,5,6],count,minutes,fixed:'',mode:'weekly',every,monthday:1,anchor:p.data.week,start_date:later(Math.max(0,rank++-1))});
 }
 const preferences={...draft.preferences,guide_done:true,...(s.fresh?{welcome:true}:{}),...(s.household?{household_type:s.household}:{}),...(s.home?{home_type:s.home}:{})};
 for(const [key,prefKeys] of MODULES)for(const k of prefKeys)preferences[k]=!!s.modules[key];
 if(!preferences.challenges_enabled)preferences.rewards_enabled=false;
 preferences.holiday_region=s.region||'';preferences.holiday_school=!!s.region;preferences.holiday_public=!!s.region;
 return {...draft,people,tasks,preferences};
}
/** The calendar of each person, by the id the person is saved with. A calendar that is not chosen belongs to nobody. */
export function calendarPeople(s){
 const out={};
 for(const person of s.people)if(person.on&&person.id){const id=s.owners[person.key];out[person.id]=id&&s.selected.includes(id)?[id]:[]}
 return out;
}
const requestId=()=>[...globalThis.crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join('');
/** Everything the setup saves, in order. Each entry has a number of its own, so Home Assistant saves it once however often it arrives. */
export function setupPlan(p,s,t,say=t){
 const add=payload=>ops.push({...payload,request_id:requestId()}),ops=[],today=p.data.today||p.data.week;
 add({action:'configure',...setupPayload(p,s,t,say)});
 if(s.modules.vehicles)s.cars.forEach((car,i)=>add({action:'vehicle_add',name:(car.name||'').trim()||carName(say,s,i),plate:'',fuel:car.fuel,odometer_entity:'',finance:false,held:car.held}));
 if(s.modules.pets)for(const pet of s.pets)add({action:'pet_add',name:petName(say,pet),species:pet.species});
 for(const x of schooled(s)){const study=s.school[x.key]==='study';if(x.id&&!(p.data.timetables||[]).some(y=>y.person===x.id))add({action:'timetable_add',type:s.school[x.key],person:x.id,name:'',start:today,end:'',days:[0,1,2,3,4],rotation:1,pause_school:!study,pause_public:true,grid:makeGrid(study?{start:'08:15',length:90,count:6,gap:30,breaks:[]}:{})})}
 for(const [key,de,en,category,unit,interval] of picked(s,'care',CARE))add({action:'maintenance_add',name:say(de,en),category,unit,interval,due:dueOf(p,s,key),room_id:'',entity:'',note:''});
 for(const [icon,de,en] of picked(s,'places',PLACES))add({action:'booking_place_save',name:say(de,en),icon,max_hours:0,note:''});
 return {at:Date.now(),ops,kids:kids(s).length>0,calendars:s.calendars.length?{ids:[...s.selected],people:calendarPeople(s)}:null};
}
// What is not confirmed yet stays on this device, also when the page is reloaded in between.
const restKey=p=>'alltagshub:setup-rest:v1:'+(p.hass?.user?.id||'');
function keepRest(p,rest){try{if(rest)globalThis.localStorage.setItem(restKey(p),JSON.stringify(rest));else globalThis.localStorage.removeItem(restKey(p))}catch{}}
function readRest(p){try{const x=JSON.parse(globalThis.localStorage.getItem(restKey(p))||'null');return x&&Array.isArray(x.ops)&&Date.now()-x.at<7*864e5?x:null}catch{return null}}
async function finish(p,t,s){
 if(s.busy)return;s.busy=true;s.error='';p.render();
 const failed=[];
 try{
  // The household's own texts are saved in the language of the person who does the setup.
  const rest=s.rest||setupPlan(p,s,t,await speech(p,t));s.rest=rest;keepRest(p,rest);
  while(rest.ops.length){
   const op=rest.ops[0];
   try{p.data=await p.request('change',op)}
   catch(e){
    // Without an answer nobody knows whether it arrived. It stays first in line and is sent again unchanged.
    if(!['invalid_input','unauthorized','conflict'].includes(e?.code))throw e;
    if(op.action==='configure'){s.rest=null;keepRest(p,null);if(e.code==='conflict')p.data=await p.request('get');throw e}
    failed.push(op.name||t('Stundenplan','Timetable'));
   }
   rest.ops.shift();keepRest(p,rest);
  }
  if(rest.calendars&&typeof p.setCalendarSelection==='function')p.setCalendarSelection(rest.calendars.ids,rest.calendars.ids.length>0,rest.calendars.people);
  keepRest(p,null);
  try{globalThis.localStorage.removeItem(laterKey(p))}catch{}dropDraft(p);p.setupState=null;p.guideOffered=true;p.draft=null;p.wizard=false;p.tab='dashboard';
  startFirstSteps(p,{kids:rest.kids});
  if(failed.length)p.notice=t('Nicht angelegt: ','Not added: ')+failed.join(', ');
  p.render();globalThis.scrollTo?.({top:0,behavior:'instant'});
 }catch(e){s.busy=false;s.stuck=!!s.rest;s.error=e?.code==='conflict'?t('In der Zwischenzeit wurde etwas geändert. Bitte speichere noch einmal.','Something was changed in the meantime. Please save again.'):String(e?.message||e||t('Speichern fehlgeschlagen','Saving failed'));p.render()}
}
/** Part of the setup is on its way and not confirmed. Its answers are fixed until then, so nothing is added twice. */
function stepRest(p,t,s,box){
 box.append(header(p,t,s,t('Fast geschafft','Almost There'),t('Ein Teil ist noch nicht bestätigt. Deine Angaben sind noch da, und nichts wird doppelt angelegt.','A part is not confirmed yet. Your answers are still here, and nothing is added twice.')));
 if(s.error){const err=el(p,'p',s.error,'setup-error');err.setAttribute('role','alert');box.append(err)}
 box.append(footer(p,t,s,{next:()=>finish(p,t,s),nextLabel:s.busy?t('Wird gespeichert …','Saving …'):t('Erneut versuchen','Try Again')}));
}

const PAGES={home:stepHome,people:stepPeople,life:stepLife,cars:stepCars,pets:stepPets,help:stepHelp,details:stepDetails,calendar:stepCalendar,overview:stepOverview};
function renderSetup(p,t){
 const main=p.shadowRoot.querySelector('main');if(!main)return;
 const s=setupState(p);if(!PAGES[s.at])s.at='home';if(!s.rest&&(s.rest=readRest(p)))s.stuck=true;
 const box=el(p,'section',null,'setup-assistant');for(const event of ['click','input','change'])box.addEventListener(event,()=>setTimeout(()=>{if(p.setupState===s&&p.tab==='setup')keepDraft(p,s)}),true);box.dataset.step=s.moving?'moving':s.stuck?'rest':s.at;
 if(s.moving)stepMoving(p,t,s,box);else if(s.stuck)stepRest(p,t,s,box);else PAGES[s.at](p,t,s,box);
 // The setup has no side bar, so it does not keep the empty column next to it either.
 main.classList.remove('workspace-main');delete main.dataset.sidebarCompact;main.replaceChildren(box);
 const style=el(p,'style');style.textContent=SETUP_CSS;main.append(style);
}

const SETUP_CSS=`
:host main .setup-resume{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 12px;padding:14px 16px;border-radius:16px;background:var(--accent-soft);border:1px solid var(--accent)}
:host main .setup-resume>div{display:grid;gap:2px;min-width:0}
:host main .setup-resume small{color:var(--muted)}
:host main .setup-resume button{flex:none;min-height:44px;border-radius:999px;padding:0 18px}
:host main .setup-resume-acts{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}
:host main .setup-resume-acts>button:not(#x#y){width:auto;flex:0 1 auto}
:host main .setup-resume .setup-discard:not(#x#y){background:transparent;color:var(--ink);border:0;padding:0 12px}
@media(max-width:560px){:host main .setup-resume{flex-direction:column;align-items:stretch}:host main .setup-resume-acts>button.active:not(#x#y){flex:1 1 auto}}
:host main .setup-first{display:grid;gap:0;margin:0;padding:0;list-style:none}
:host main .setup-first li{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 12px;padding:8px 0;border-top:1px solid var(--line);font-size:15px}
:host main .setup-first li>*{min-width:0;overflow-wrap:anywhere}
:host main .setup-first strong{font-weight:600}
:host main .setup-first span{color:var(--muted)}
:host main .setup-assistant:not(#x#y){max-width:600px;margin:8px auto 24px;padding:20px 24px 24px;border-radius:24px;background:var(--surface);border:1px solid var(--tile-hairline,var(--line));display:grid;grid-template-columns:minmax(0,1fr);gap:20px;scroll-margin-top:84px}
:host main .setup-top{display:flex;align-items:center;gap:12px;min-height:44px}
:host main .setup-step{flex:1;font-size:15px;font-weight:700;color:var(--accent)}
:host main .setup-back:not(#x#y#z){flex:none;display:grid;place-items:center;width:44px;height:44px;min-height:44px;margin-inline-start:-10px;padding:0;border:0;border-radius:50%;background:none;color:var(--ink)}
:host main .setup-back svg{width:22px;height:22px}
:host([dir=rtl]) main .setup-back svg{transform:scaleX(-1)}
:host main .setup-later:not(#x#y#z){flex:none;min-height:44px;margin-inline-end:-10px;padding:0 10px;border:0;border-radius:999px;background:none;color:var(--muted);font-size:15px;font-weight:600}
:host main .setup-bar{flex:1;height:6px;border-radius:999px;background:var(--soft);overflow:hidden}
:host main .setup-bar span{display:block;height:100%;background:var(--accent);border-radius:inherit}
:host main .setup-head h2:not(#x#y){font-size:26px;line-height:1.2;margin:12px 0 0;text-wrap:balance}
:host main .setup-head h2:focus{outline:none!important}
:host main .setup-lead:not(#x#y){margin:8px 0 0;color:var(--muted);font-size:16px;line-height:1.5}
:host main .setup-foot button:not(#x){min-height:48px;border-radius:999px;font-size:16px;font-weight:600}
:host main .setup-tile-icon,:host main .setup-home>span:first-child{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:var(--accent-soft);color:var(--accent)}
:host main .setup-tile-icon svg,:host main .setup-home svg{width:22px;height:22px}
:host main .setup-homes{display:grid;gap:10px}
:host main .setup-where>h3:not(#x#y){margin:0;font-size:16px;font-weight:600}
:host main .setup-where .setup-choice:not(#x){display:grid;grid-template-columns:1fr 1fr;gap:10px}
:host main .setup-where .setup-choice>button:not(#x#y){display:flex;align-items:center;justify-content:center;gap:10px;min-height:56px;font-size:16px;font-weight:600}
:host main .setup-where svg{display:block;width:24px;height:24px}
:host main .setup-where.is-open>h3:not(#x#y){color:var(--accent)}
:host main .setup-where.is-open .setup-choice>button:not(#x#y#z),:host main .setup-where.is-open .setup-home:not(#x#y#z){border-color:var(--accent)}
:host main .setup-demo-button:not(#x#y#z#w){margin-block:-12px}
:host main .setup-home:not(#x#y){display:flex;align-items:center;gap:14px;min-height:80px;padding:12px 16px;border-radius:18px;border:1px solid var(--line);background:var(--surface);color:var(--ink);text-align:start;white-space:normal}
:host main .setup-home>span:last-child,:host main .setup-tile-copy{display:grid;gap:2px;min-width:0}
:host main .setup-home strong{font-size:17px;font-weight:700}
:host main .setup-home small,:host main .setup-tile-copy small{font-size:13px;line-height:1.4;font-weight:400;color:var(--muted)}
:host main .setup-tile:not(#x#y){display:flex;align-items:center;gap:14px;width:100%;min-height:60px;margin:0;padding:8px 0;border:0;border-bottom:1px solid var(--tile-hairline,var(--line));border-radius:0;background:none;color:var(--ink);text-align:start;white-space:normal}
:host main .setup-tile:not(#a#b#c#d#e#f#g#h){border:0!important;border-bottom:1px solid var(--tile-hairline,var(--line))!important;border-radius:0!important;background:none!important}
:host main .setup-tile-copy{flex:1}
:host main .setup-tick{flex:none;position:relative;box-sizing:border-box;width:24px;height:24px;border:2px solid var(--control,var(--line));border-radius:7px}
:host main .setup-tile[aria-pressed=true] .setup-tick{border-color:var(--accent);background:var(--accent)}
:host main .setup-tile[aria-pressed=true] .setup-tick::after{content:"";position:absolute;inset-block-start:3px;inset-inline-start:7px;width:5px;height:10px;border:solid var(--onaccent,#fff);border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}
:host main .setup-part{display:grid;gap:10px;min-width:0}
:host main .setup-part>h3:not(#x#y){margin:0;font-size:17px;font-weight:700;line-height:1.3}
:host main .setup-part>.setup-hint{margin-top:-6px}
:host main .setup-detail+.setup-detail{padding-top:20px;border-top:1px solid var(--tile-hairline,var(--line))}
:host main .setup-answer{display:flex;align-items:center;justify-content:space-between;gap:4px 12px;min-height:52px}
:host main .setup-answer .setup-choice{flex:none}
:host main [data-detail=homeoffice] .setup-answer{display:grid;grid-template-columns:minmax(0,1fr);padding-bottom:8px}
:host main [data-detail=homeoffice] .setup-choice{gap:6px}
:host main [data-detail=homeoffice] .setup-choice button:not(#x#y#z#w){flex:1 1 44px;padding-inline:4px}
:host main [data-detail=homeoffice] .setup-choice button:last-child:not(#x#y#z#w){flex-basis:84px}
:host main .setup-answer>strong{font-size:16px;font-weight:600;overflow-wrap:anywhere}
:host main .setup-tile strong,:host main .setup-result strong{font-size:16px;font-weight:700;line-height:1.3;overflow-wrap:break-word;hyphens:auto}
:host main .setup-home[aria-pressed=true]:not(#x#y),:host main .setup-chip[aria-pressed=true]:not(#x#y){border-color:var(--accent);background:var(--accent-soft)}
:host main :is(.setup-home[aria-pressed=true]>span:first-child){background:var(--surface)}
:host main .setup-list{display:grid;border-top:1px solid var(--tile-hairline,var(--line))}
:host main .setup-list[hidden]{display:none}
:host main .setup-hint[hidden],:host main .setup-need[hidden],:host main .setup-skip[hidden]{display:none!important}
:host main .setup-need:not(#x#y){margin:0;font-size:15px;line-height:1.45;color:var(--ink)}
:host main .setup-need.is-asked:not(#x#y){font-weight:600}
:host main .setup-person{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:12px;border-bottom:1px solid var(--tile-hairline,var(--line))}
:host main .setup-person .setup-toggle{grid-column:1/-1;grid-row:1;min-height:64px}
:host main .setup-kid:not(#x#y){grid-column:1/-1;grid-row:1;justify-self:end;margin-inline-end:62px!important;z-index:1}
:host main .setup-kid[hidden]:not(#x#y){display:none}
:host main .setup-person:has(.setup-kid:not([hidden])) .setup-toggle-text{padding-inline-end:88px}
:host main .setup-person .setup-toggle{border-bottom:0}
:host main .setup-person-more{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px;padding:0 0 14px}
:host main .setup-person-more[hidden]{display:none}
:host main .setup-toggle{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:6px 0;border-bottom:1px solid var(--tile-hairline,var(--line));cursor:pointer}
:host main .setup-toggle-text{display:grid;gap:2px;min-width:0}
:host main .setup-toggle-text strong{font-size:16px;font-weight:600;overflow-wrap:anywhere}
:host main .setup-toggle-text small{font-size:13px;color:var(--muted)}
:host main .setup-toggle input{flex:none}
:host main .setup-toggle input[type=radio]:not(#x#y#z){appearance:none;box-sizing:border-box;width:24px;height:24px;min-height:24px;margin:0;padding:0;border:2px solid var(--control,var(--line));border-radius:50%;background:none}
:host main .setup-toggle input[type=radio]:not(#x#y#z)::before,:host main .setup-toggle input[type=radio]:not(#x#y#z)::after{content:none}
:host main .setup-toggle input[type=radio]:checked:not(#x#y#z){border:7px solid var(--accent)}
:host main .setup-twice{grid-column:1/-1;padding:0 0 14px}
:host main .setup-twice[hidden],:host main .setup-add button[hidden],:host main .setup-more[hidden],:host main .setup-note[hidden],:host main .setup-error[hidden]{display:none}
:host main .setup-ways{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 16px}
:host main .setup-ways button:not(#x#y#z),:host main .setup-link:not(#x#y#z){min-height:44px;margin:0;padding:0 8px;border:0;border-radius:10px;background:none;color:var(--accent);font-size:15px;font-weight:600;white-space:normal}
:host main .setup-link:not(#x#y#z){justify-self:start;margin-inline-start:-8px}
:host main .setup-ways small{display:block;font-size:13px;font-weight:400;color:var(--muted)}
:host main .setup-note:not(#x#y){margin:0 0 6px;font-size:14px;line-height:1.4;text-align:center;color:var(--muted)}
:host main .setup-dates{display:grid}
:host main .setup-date{display:flex;align-items:center;justify-content:space-between;gap:6px 12px;min-height:56px;border-bottom:1px solid var(--tile-hairline,var(--line));font-size:15px;font-weight:600}
:host main .setup-date>span{min-width:0;overflow-wrap:anywhere}
:host main .setup-date>input:not(#a#b#c#d#e#f#g#h){flex:none!important;width:170px!important;min-width:0!important;max-width:60%!important;min-height:44px;margin:0}
:host main .setup-choice{display:flex;flex-wrap:wrap;gap:8px;min-width:0}
:host main :is(.setup-choice button):not(#x#y#z),:host main .setup-kid:not(_):not(#x#y#z){min-height:44px;margin:0;padding:8px 16px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--ink);font-size:15px;font-weight:600;white-space:nowrap}
:host main :is(.setup-choice button)[aria-pressed=true]:not(#x#y#z),:host main .setup-kid:not(_)[aria-pressed=true]:not(#x#y#z){border-color:var(--accent)!important;background:var(--accent-soft)!important;color:var(--accent)}
:host main .setup-count button:not(#x#y#z){flex:1;min-width:52px;min-height:52px;font-size:18px}
:host main .setup-card{display:grid;gap:14px;padding:16px;border:1px solid var(--line);border-radius:18px}
:host main .setup-hint:not(#x#y),:host main .setup-there:not(#x#y){margin:0;font-size:14px;line-height:1.45;color:var(--muted)}
:host main .setup-card input,:host main .setup-pet input{min-height:48px;min-width:0;width:100%;margin:0}
:host main .setup-pet{display:grid;grid-template-columns:minmax(76px,auto) minmax(0,1fr) 44px;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--tile-hairline,var(--line))}
:host main .setup-pet>span{font-size:15px;font-weight:600}
:host main .setup-remove:not(#x#y#z){display:grid;place-items:center;width:44px;height:44px;min-height:44px;margin-inline-end:-10px;padding:0;border:0;border-radius:50%;background:none;color:var(--muted)}
:host main .setup-remove svg{width:20px;height:20px}
:host main .setup-add{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}
:host main .setup-add input{min-height:48px;min-width:0;margin:0}
:host main .setup-add button{min-height:48px;border-radius:999px;padding:0 18px}
:host main .setup-chips{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
:host main .setup-chip:not(#x#y){display:grid;gap:3px;align-content:center;text-align:start;min-height:52px;margin:0;padding:10px 14px;border-radius:16px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-size:15px;font-weight:600;white-space:normal;overflow-wrap:anywhere}
:host main .setup-chip strong{font-size:15px;font-weight:600}
:host main .setup-chip small{font-size:13px;font-weight:400;color:var(--muted)}
:host main .setup-chip:disabled{opacity:.55;cursor:default}
:host main .setup-areas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 14px;margin:0;padding:0;list-style:none}
:host main .setup-area{display:flex;align-items:center;gap:12px;min-width:0;font-size:15px;font-weight:600;line-height:1.3;color:var(--ink)}
:host main .setup-area>span:last-child{min-width:0;overflow-wrap:break-word;hyphens:auto}
:host main .setup-area-icon{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:var(--accent-soft);color:var(--accent)}
:host main .setup-area svg{width:21px;height:21px}
:host main .setup-result{display:grid;gap:14px;padding-top:20px;border-top:1px solid var(--tile-hairline,var(--line))}
:host main .setup-result-row{display:flex;align-items:center;gap:14px}
:host main .setup-more:not(#x#y){margin:0;padding:0;border:0;background:none;box-shadow:none}
:host main .setup-more>summary:not(#x#y){min-height:44px;padding:0;font-size:15px;font-weight:600;color:var(--accent)}
:host main .setup-adjust[hidden]{display:none}
:host main .setup-with .setup-tick{border-radius:50%}
:host main .setup-share:not(#x#y){overflow-wrap:anywhere}
:host main .setup-start .setup-first>li:first-child{border-top:0}
:host main .setup-group:not(#x#y){margin:18px 0 6px;font-size:14px;font-weight:700;color:var(--muted)}
:host main .setup-field{display:grid;gap:6px;font-size:15px;font-weight:600}
:host main .setup-field select{min-height:48px;margin:0}
:host main .setup-owners{display:grid;gap:12px;padding-top:4px}
:host main .setup-error:not(#x#y){margin:0;color:var(--danger,#b42318);font-size:15px;font-weight:600}
:host main .setup-foot{position:sticky;bottom:0;z-index:2;display:grid;gap:4px;margin:0 0 -12px;padding:12px 0 calc(12px + env(safe-area-inset-bottom,0px));background:var(--surface)}
:host main .setup-foot .setup-next{width:100%}
:host main .setup-skip:not(#x#y#z){justify-self:center;border:0;background:none;color:var(--muted);font-size:15px}
@media (max-width:600px){:host main .setup-homes{gap:8px}:host main .setup-home:not(#x#y){gap:12px;min-height:56px;padding:8px 12px;border-radius:14px}:host main .setup-home>span:first-child{width:36px;height:36px;border-radius:10px}:host main .setup-home strong{font-size:16px}:host main .setup-where .setup-choice>button:not(#x#y){min-height:48px}}
@media (max-width:600px) and (max-height:640px){:host main .setup-assistant:not(#x#y){gap:14px}:host main .setup-head h2:not(#x#y){margin-top:4px}:host main .setup-lead:not(#x#y){margin-top:4px;font-size:15px;line-height:1.4}:host main .setup-homes{grid-template-columns:repeat(2,minmax(0,1fr))}:host main .setup-home small{display:none}}
@media (max-width:600px){:host main .setup-assistant:not(#x#y){margin:0 auto 12px;padding:12px 16px 16px;border-radius:20px}:host main .setup-head h2:not(#x#y){font-size:24px}}
/* The setup has the screen to itself. "Later" leads to everything else. */
:host .mobile-dock:not(#x#y),:host header .quick-create:not(#x#y),:host header .header-more:not(#x#y){display:none!important}
@media (min-width:601px){:host main .setup-areas{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:340px){:host main .setup-areas{column-gap:10px}:host main .setup-area{gap:9px;font-size:14px}:host main .setup-area-icon{width:34px;height:34px;border-radius:10px}:host main .setup-choice button:not(#x#y#z){padding-inline:12px}}
@media (min-width:601px){:host main .setup-homes{grid-template-columns:repeat(2,minmax(0,1fr))}:host main .setup-home:not(#x#y){align-items:flex-start;min-height:112px;padding:16px}}
`;

export function installSetupUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en;
 const render=Panel.prototype.render;
 Panel.prototype.render=function(...args){
  const result=render.apply(this,args);
  if(this.tab==='setup'){
   if(!this.hass?.user?.is_admin||!this.data||this.demoActive){if(this.tab==='setup'){this.setupState=null;this.tab='dashboard';return render.apply(this,args)}}
   else renderSetup(this,t);
  }else if(this.tab==='dashboard'&&this.hass?.user?.is_admin&&this.data?.preferences&&!this.demoActive&&(readRest(this)||deferred(this)&&(!this.data.preferences.guide_done||readDraft(this))))resumeCard(this,t);
  return result;
 };
 Panel.prototype.setupDeferred=function(){return deferred(this)};
 // Somebody who only looked at the demo comes back to the question they left, with everything they had answered.
 const end=Panel.prototype.endDemo;
 if(end)Panel.prototype.endDemo=function(...args){
  const kept=this.setupKept;this.setupKept=null;const result=end.apply(this,args);
  if(kept&&this.hass?.user?.is_admin&&this.data?.preferences){this.setupState=kept;this.tab='setup';this.render()}
  else if(this.hass?.user?.is_admin&&this.data?.preferences&&!this.data.preferences.guide_done&&!this.data.people?.length&&!this.data.tasks?.length){this.setupState=null;this.tab='setup';this.render()}
  return result;
 };
}

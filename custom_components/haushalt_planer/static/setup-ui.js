import {CLUSTERS,clusterOf} from './areas.js?v=0.92.0-beta.4';
import {movingBlock,movingSources} from './moving-ui.js?v=0.92.0-beta.4';
import {HOUSEHOLD_AREAS} from './household-words.js?v=0.92.0-beta.4';
import {holidayRegions} from './holiday-regions.js?v=0.92.0-beta.4';
import {startFirstSteps} from './first-steps.js?v=0.92.0-beta.4';
// Setup assistant: five short steps from an empty household to a usable plan.
// Runs on its own tab ('setup'), builds one configure payload at the end and never
// writes anything before the person taps "Fertig".

const STARTERS=[
 // key, de, en, description de, description en, every (weeks), count per week, minutes, preselected
 ['vacuum','Staubsaugen','Vacuuming','Böden, Teppiche und Ecken absaugen.','Vacuum floors, carpets and corners.',1,1,30,true],
 ['bathroom','Bad putzen','Clean bathroom','Waschbecken, Dusche, Toilette und Spiegel reinigen.','Clean sink, shower, toilet and mirror.',1,1,30,true],
 ['kitchen','Küche aufräumen','Tidy the kitchen','Arbeitsflächen frei machen und abwischen.','Clear and wipe the counters.',1,7,10,true],
 ['trash','Müll rausbringen','Take out the trash','Volle Mülleimer leeren und neue Beutel einsetzen.','Empty full bins and fit new bags.',1,2,5,true],
 ['laundry','Wäsche waschen','Do the laundry','Wäsche sortieren, waschen und aufhängen.','Sort, wash and hang laundry.',1,2,20,true],
 ['beds','Betten beziehen','Change bed sheets','Bettwäsche wechseln und waschen.','Change and wash bed linen.',2,1,20,true],
 ['mop','Böden wischen','Mop floors','Hartböden mit geeignetem Mittel wischen.','Mop hard floors with a suitable cleaner.',2,1,30,false],
 ['dust','Staub wischen','Dust surfaces','Möbel, Regale und Fensterbänke entstauben.','Dust furniture, shelves and sills.',2,1,15,false],
 ['plants','Pflanzen gießen','Water plants','Zimmerpflanzen gießen.','Water the house plants.',1,2,5,false],
 ['groceries','Wocheneinkauf','Weekly shop','Einkauf für die Woche erledigen.','Do the weekly grocery shopping.',1,1,45,false],
 ['fridge','Kühlschrank reinigen','Clean the fridge','Abgelaufenes entsorgen, Fächer auswischen.','Throw out expired food, wipe the shelves.',4,1,20,false],
 ['windows','Fenster putzen','Clean windows','Fenster, Rahmen und Fensterbänke reinigen.','Clean windows, frames and sills.',8,1,60,false],
];
export const MODULES=[
 ['shopping',['shopping_enabled'],'Einkaufsliste','Shopping list','Gemeinsam einkaufen, mit Katalog und Mengen','Shared list with catalog and quantities',true],
 ['kitchen',['meals_enabled','recipes_enabled'],'Essensplan & Rezepte','Meal plan & recipes','Woche planen, Zutaten direkt auf die Liste','Plan the week, ingredients straight to the list',true],
 ['pantry',['pantry_enabled'],'Vorräte','Pantry','Bestände und Mindesthaltbarkeit','Stock levels and best-before dates',false],
 ['maintenance',['maintenance_enabled'],'Hauswartung','Home maintenance','Filter, Rauchmelder, Heizung und Fristen','Filters, smoke alarms, heating and deadlines',false],
 ['family',['family_enabled'],'Familie','Family','Termine, Taschengeld, Ziele und Notizen','Events, pocket money, goals and notes',false],
 ['timetable',['timetable_enabled'],'Schule & Uni','School & uni','Stundenplan, Hausaufgaben, Klassenarbeiten und Klausuren, Lernplan, Noten, Elternabende und was mitkommt','Timetable, homework, tests and exams, a study plan, grades, parent meetings and what to pack',false],
 ['homeoffice',['homeoffice_enabled'],'Homeoffice & Urlaub','Home office & time off','Wer arbeitet wann zu Hause, wer hat frei und welche Aufgaben passen dann','Who works from home and when, who has time off and which tasks fit then',false],
 ['fun',['challenges_enabled','rewards_enabled'],'Missionen & Belohnungen','Missions & rewards','Punkte für erledigte Aufgaben','Points for completed tasks',false],
 ['kitty',['kitty_enabled'],'Gemeinsame Kasse','Shared kitty','Wer hat bezahlt, wer schuldet wem wie viel, auch direkt vom Kassenbon','Who paid, who owes whom how much, straight from the receipt too',false],
 ['booking',['booking_enabled'],'Reservieren','Booking','Waschmaschine, Bad, Parkplatz oder Wohnzimmer für eine Zeit reservieren','Reserve the washing machine, bathroom, parking space or living room for a while',false],
 ['polls',['polls_enabled'],'Abstimmungen','Polls','Gemeinsam entscheiden, am Handy und am Wanddisplay','Decide together, on the phone and on the wall display',false],
 ['board',['board_enabled'],'Pinnwand','Board','Hausregeln, WLAN, Kontakte und Zählerstände','House rules, Wi-Fi, contacts and meter readings',false],
 ['trips',['trips_enabled'],'Reisen & Packlisten','Trips & packing lists','Packliste für jede Person, Wetter am Ziel und alles, was vor der Abfahrt zu tun ist','A packing list for everyone, the weather there and everything to do before leaving',false],
 ['vitals',['vitals_enabled'],'Gesundheitswerte','Health readings','Blutzucker, Blutdruck und Puls mit Tagesplan, Hinweisen und Verlauf, privat für jede Person','Blood sugar, blood pressure and pulse with a plan, hints and history, private for each person',false],
 ['moves',['moves_enabled'],'Einzug & Auszug','Moving in & out','Aufgaben übergeben, Kasse klären und Kaution notieren','Hand over tasks, settle the kitty and note the deposit',false],
 ['medicine',['medicine_enabled'],'Medikamente','Medicines','Erinnerung, Vorrat und wer was wann gegeben hat','Reminders, stock and who gave what and when',false],
 ['pets',['pets_enabled'],'Haustiere','Pets','Füttern, Gassi, Läufigkeit, Gesundheit, Futtervorrat und Kosten','Feeding, walks, heat, health, food stock and costs',false],
 ['todos',['todos_enabled'],'Eigene To-do-Listen','Personal to-do lists','Für Arbeit und Privates, nur für dich sichtbar','For work and private things, only you see them',false],
 ['messages',['messages_enabled'],'Nachrichten','Messages','Kurze Absprachen im Haushalt, ohne fremden Dienst','Quick arrangements in the household, without another service',false],
 ['connected',['connected_enabled'],'Verbundene Haushalte','Connected households','Medikamente, Termine und Betreuungsplan mit einem anderen Alltagshub teilen','Share medicines, appointments and the care plan with another Alltagshub',false],
 ['cycle',['cycle_enabled'],'Zyklustagebuch','Cycle diary','Periode, Befinden und Schätzung, privat für jede Person','Period, how you feel and estimates, private for each person',false],
 ['projects',['projects_enabled'],'Projekte','Projects','Größere Vorhaben mit mehreren Aufgaben','Bigger plans with several tasks',false],
 ['finance',['finance_enabled'],'Finanzen','Finance','Haushaltsbuch, Budgets und Verträge','Household ledger, budgets and contracts',false],
 ['vehicles',['vehicles_enabled'],'Fahrzeuge & Tankbuch','Vehicles & fuel log','Tankungen, Verbrauch und Autowartung','Fuel ups, consumption and car maintenance',false],
];
const REGIONS=[['BW','Baden-Württemberg'],['BY','Bayern'],['BE','Berlin'],['BB','Brandenburg'],['HB','Bremen'],['HH','Hamburg'],['HE','Hessen'],['MV','Mecklenburg-Vorpommern'],['NI','Niedersachsen'],['NW','Nordrhein-Westfalen'],['RP','Rheinland-Pfalz'],['SL','Saarland'],['SN','Sachsen'],['ST','Sachsen-Anhalt'],['SH','Schleswig-Holstein'],['TH','Thüringen']];
const STEPS=6;
// How the household lives. Choosing sets the areas of the next step, everything can be changed there.
export const HOUSEHOLDS=[
 ['family','Familie','Family','Mit Kindern, Kalender und Aufgaben für alle','With children, a calendar and tasks for everyone','M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M16 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 20v-3a5 5 0 0 1 10 0v3M13.500 13.200A5 5 0 0 1 21 17v3'],
 ['couple','Paar','Couple','Zu zweit, mit gemeinsamer Kasse','The two of you, with a shared kitty','M12 20 4.500 12.500a4.500 4.500 0 0 1 6.400-6.400L12 7.200l1.100-1.100a4.500 4.500 0 0 1 6.400 6.400z'],
 ['flat','WG','Shared flat','Kasse, Reservieren, Abstimmen und Pinnwand, ohne Kinderbereiche','Kitty, booking, polls and board, without areas for children','M4 21V9l8-6 8 6v12M4 21h16M9 21v-6h6v6M9 11h.1M15 11h.1']
];
const FOR_CHILDREN=['family','timetable','fun'];

function el(p,tag,text,cls){const n=p.ownerDocument?.createElement?p.ownerDocument.createElement(tag):document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=String(text);if(cls)n.className=cls;return n}
function button(p,text,handler,cls=''){const b=el(p,'button',text,cls);b.type='button';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();handler()});return b}
function uid(){return globalThis.crypto?.randomUUID?globalThis.crypto.randomUUID().replace(/-/g,'').slice(0,16):Math.random().toString(36).slice(2,18)}
const norm=x=>String(x||'').trim().toLocaleLowerCase();

export function setupState(p){
 if(p.setupState)return p.setupState;
 const d=p.data||{},prefs=d.preferences||{},states=p.hass?.states||{};
 const existing=d.people||[];
 const persons=Object.keys(states).filter(id=>id.startsWith('person.')).sort().map(id=>({key:id,name:String(states[id]?.attributes?.friendly_name||id.slice(7)),entity:id,on:true}));
 const people=[...existing.map(x=>({key:'p:'+x.id,id:x.id,name:x.name,entity:x.entity||'',on:true,existing:true})),...persons.filter(x=>!existing.some(e=>e.entity===x.entity))].slice(0,12);
 const modules={};for(const [key,prefKeys,,,,,def] of MODULES)modules[key]=existing.length||d.tasks?.length?prefKeys.every(k=>prefs[k]!==false):def;
 const taken=new Set((d.tasks||[]).map(t=>norm(t.name)));
 const tasks={};for(const s of STARTERS)tasks[s[0]]=!taken.has(norm(s[1]))&&!taken.has(norm(s[2]))&&s[8]&&!(d.tasks||[]).length;
 const calendars=Object.keys(states).filter(id=>/^calendar\.[a-z0-9_]+$/.test(id)).sort();
 p.setupState={step:0,household:prefs.household_type||'',fresh:!existing.length&&!d.tasks?.length,people,modules,tasks,region:prefs.holiday_region||'',calendars,selected:[...(p.dashboardLayout?.calendars?.ids||[])].filter(x=>calendars.includes(x)).slice(0,5),owners:{},extra:'',busy:false,error:''};
 return p.setupState;
}

function header(p,t,s,title){
 const head=el(p,'div',null,'setup-head');
 const top=el(p,'div',null,'setup-top');
 top.append(el(p,'small',s.step?t('Schritt','Step')+' '+s.step+' / '+(STEPS-1):'Alltagshub','setup-step'));
 top.append(button(p,t('Später','Later'),()=>leave(p),'setup-later'));
 head.append(top);
 if(s.step){const bar=el(p,'div',null,'setup-bar');const fill=el(p,'span');fill.style.width=Math.round(s.step/(STEPS-1)*100)+'%';bar.append(fill);head.append(bar)}
 head.append(el(p,'h2',title));
 return head;
}
function footer(p,t,s,{next,nextLabel,disabled=false,back=true}){
 const foot=el(p,'div',null,'setup-foot');
 if(back&&s.step>0)foot.append(button(p,t('Zurück','Back'),()=>{s.step--;s.error='';p.render()},'setup-back'));
 const go=button(p,nextLabel||t('Weiter','Next'),next,'active setup-next');go.disabled=disabled||s.busy;foot.append(go);
 return foot;
}
const laterKey=p=>'alltagshub:setup-later:v1:'+(p.hass?.user?.id||'');
function leave(p){try{globalThis.localStorage.setItem(laterKey(p),'1')}catch{}p.setupState=null;p.guideOffered=true;p.tab='dashboard';p.render()}
function deferred(p){try{return globalThis.localStorage.getItem(laterKey(p))==='1'}catch{return false}}
function resumeCard(p,t){
 const main=p.shadowRoot.querySelector('main');if(!main||main.querySelector('.setup-resume'))return;
 const card=el(p,'section',null,'setup-resume');const text=el(p,'div');text.append(el(p,'strong',t('Haushalt fertig einrichten','Finish setting up your household')),el(p,'small',t('Personen, Funktionen, erste Aufgaben und Kalender in fünf Schritten.','People, features, first tasks and calendars in five steps.')));
 card.append(text,button(p,t('Weiter','Continue'),()=>{p.setupState=null;p.tab='setup';p.render()},'active'));
 const intro=main.querySelector('.pageintro');if(intro)intro.after(card);else main.prepend(card);
 const style=el(p,'style');style.textContent=SETUP_CSS;main.append(style);
}
function toggleRow(p,{title,subtitle,checked,onChange,disabled=false}){
 const row=el(p,'label',null,'setup-toggle setting-switch');const text=el(p,'span',null,'setup-toggle-text');text.append(el(p,'strong',title));if(subtitle)text.append(el(p,'small',subtitle));
 const input=el(p,'input');input.type='checkbox';input.setAttribute('role','switch');input.checked=checked;input.disabled=disabled;input.addEventListener('change',()=>onChange(input.checked));
 row.append(text,input);return row;
}

function stepWelcome(p,t,s,box){
 box.append(header(p,t,s,t('Willkommen bei Alltagshub','Welcome to Alltagshub')));
 box.append(el(p,'p',t('In zwei Minuten steht euer Haushaltsplan: wer hier wohnt, was ihr nutzen wollt, die ersten Aufgaben und eure Kalender.','Your household plan is ready in two minutes: who lives here, what you want to use, the first tasks and your calendars.'),'setup-lead'));
 const plan=el(p,'ol',null,'setup-plan');for(const line of [t('Wie wohnt ihr?','How do you live?'),t('Wer wohnt bei euch?','Who lives with you?'),t('Was wollt ihr nutzen?','What do you want to use?'),t('Womit fangt ihr an?','What do you start with?'),t('Kalender & Ferien','Calendars & holidays')])plan.append(el(p,'li',line));box.append(plan);
 const choices=el(p,'div',null,'setup-actions');
 choices.append(button(p,t('Einrichten','Set up'),()=>{s.step=1;p.render()},'active setup-next'));
 // Only offered when another household app has left something to bring over.
 const others=movingSources(p,()=>{if(p.tab==='setup'&&p.setupState===s&&s.step===0&&!s.moving)p.render()});
 if(others.length){const b=button(p,t('Aus einer anderen App umziehen','Move from another app'),()=>{s.moving=true;p.render()},'setup-moving');b.append(Object.assign(el(p,'small',[...new Set(others.map(x=>x.app))].join(', ')),{translate:false}));b.lastChild.dataset.noI18n='';choices.append(b)}
 if(typeof p.startDemo==='function')choices.append(button(p,t('Erst die Demo ansehen','Try the demo first'),()=>{p.setupState=null;p.guideOffered=true;p.startDemo()},'setup-demo-button'));
 box.append(choices);
}
function stepMoving(p,t,s,box){
 box.append(header(p,t,s,t('Umzug aus einer anderen App','Moving from another app')));
 // Afterwards the assistant starts again with the people and tasks that are here now.
 box.append(movingBlock(p,t,{heading:false,done:()=>{p.setupState=null;const next=setupState(p);next.moving=next.moved=true}}));
 const foot=el(p,'div',null,'setup-foot');foot.append(button(p,s.moved?t('Weiter','Next'):t('Zurück','Back'),()=>{s.moving=false;if(s.moved)s.step=1;p.render()},s.moved?'active setup-next':'setup-back'));box.append(foot);
}
/** A new household gets exactly the areas that fit. One that is in use only gets more, nothing is switched off. */
export function chooseHousehold(s,id){
 s.household=id;const more=HOUSEHOLD_AREAS[id];
 if(s.fresh)for(const [key,,,,,,def] of MODULES)s.modules[key]=(def||more.includes(key))&&!(id!=='family'&&FOR_CHILDREN.includes(key));else for(const key of more)s.modules[key]=true;
}
function stepHousehold(p,t,s,box){
 box.append(header(p,t,s,t('Wie wohnt ihr?','How do you live?')),el(p,'p',t('Danach schlagen wir dir passende Bereiche vor. Ändern kannst du alles, jetzt und später.','We then suggest the areas that fit. You can change everything, now and later.'),'setup-lead'));
 const list=el(p,'div',null,'setup-homes');for(const [id,de,en,sde,sen,path] of HOUSEHOLDS){const b=button(p,'',()=>{chooseHousehold(s,id);s.step=2;p.render()},'setup-home'),icon=el(p,'span'),copy=el(p,'span');icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';copy.append(el(p,'strong',t(de,en)),el(p,'small',t(sde,sen)));b.append(icon,copy);b.dataset.household=id;b.setAttribute('aria-pressed',String(s.household===id));list.append(b)}
 const nav=footer(p,t,s,{next:()=>{s.step=2;p.render()}});box.append(list,nav);
}
function stepPeople(p,t,s,box){
 box.append(header(p,t,s,t('Wer wohnt bei euch?','Who lives with you?')));
 const list=el(p,'div',null,'setup-list');
 for(const person of s.people)list.append(toggleRow(p,{title:person.name,subtitle:person.existing?t('Bereits angelegt','Already added'):person.entity?t('Person aus Home Assistant','Person from Home Assistant'):'',checked:person.on,onChange:v=>{person.on=v;p.render()}}));
 box.append(list);
 const add=el(p,'form',null,'setup-add');const input=el(p,'input');input.placeholder=t('Name','Name');input.maxLength=60;input.value=s.extra;input.setAttribute('aria-label',t('Name','Name'));input.addEventListener('input',()=>{s.extra=input.value});
 const plus=el(p,'button',t('Hinzufügen','Add'));plus.type='submit';
 add.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();const name=s.extra.trim();if(!name||s.people.length>=12||s.people.some(x=>norm(x.name)===norm(name)))return;s.people.push({key:'n:'+uid(),name,entity:'',on:true});s.extra='';p.render();p.shadowRoot.querySelector('.setup-add input')?.focus()});
 add.append(input,plus);box.append(add);
 const count=s.people.filter(x=>x.on).length;
 box.append(footer(p,t,s,{next:()=>{s.step=3;p.render()},disabled:!count}));
}
function stepModules(p,t,s,box){
 box.append(header(p,t,s,t('Was wollt ihr nutzen?','What do you want to use?')));
 box.append(el(p,'p',t('Aufgaben und Kalender sind immer dabei. Wähle nur, was ihr wirklich braucht. Danach zeigen wir dir zu jedem Bereich die wichtigsten Schritte.','Tasks and calendar are always included. Choose only what you really need. Afterwards we show you the most important steps for each area.'),'setup-lead'));
 for(const [id,name,english] of CLUSTERS){
  const rows=MODULES.filter(x=>clusterOf(x[1][0].slice(0,-8))[0]===id);if(!rows.length)continue;const list=el(p,'div',null,'setup-list');
  for(const [key,,de,en,sde,sen] of rows)list.append(toggleRow(p,{title:t(de,en),subtitle:t(sde,sen),checked:s.modules[key],onChange:v=>{s.modules[key]=v}}));
  box.append(el(p,'h3',t(name,english),'setup-group'),list);
 }
 box.append(footer(p,t,s,{next:()=>{s.step=4;p.render()}}));
}
function frequency(t,every,count){
 if(every===1&&count===7)return t('täglich','daily');
 if(every===1)return count===1?t('1× pro Woche','once a week'):count+t('× pro Woche','× a week');
 return t('alle '+every+' Wochen','every '+every+' weeks');
}
function stepTasks(p,t,s,box){
 box.append(header(p,t,s,t('Womit fangt ihr an?','What do you start with?')));
 box.append(el(p,'p',t('Alltagshub verteilt die Aufgaben fair auf alle Personen. Rhythmus und Dauer kannst du später anpassen.','Alltagshub shares the tasks fairly between everyone. You can adjust rhythm and duration later.'),'setup-lead'));
 const taken=new Set((p.data?.tasks||[]).map(x=>norm(x.name)));
 const grid=el(p,'div',null,'setup-chips');
 for(const [key,de,en,,,every,count,minutes] of STARTERS){
  const exists=taken.has(norm(de))||taken.has(norm(en));
  const chip=button(p,'',()=>{if(exists)return;s.tasks[key]=!s.tasks[key];p.render()},'setup-chip');
  chip.setAttribute('aria-pressed',String(exists||!!s.tasks[key]));chip.disabled=exists;
  chip.append(el(p,'strong',t(de,en)),el(p,'small',exists?t('Schon vorhanden','Already there'):frequency(t,every,count)+' · '+minutes+' '+t('Min.','min')));
  grid.append(chip);
 }
 box.append(grid);
 const chosen=STARTERS.filter(x=>s.tasks[x[0]]);
 const minutes=chosen.reduce((a,[, , , , ,every,count,m])=>a+m*count/every,0),people=Math.max(1,s.people.filter(x=>x.on).length);
 if(chosen.length)box.append(el(p,'p',chosen.length+' '+t(chosen.length===1?'Aufgabe':'Aufgaben',chosen.length===1?'task':'tasks')+' · '+t('etwa ','about ')+Math.round(minutes/people)+' '+t('Min. pro Person und Woche','min per person and week'),'setup-summary'));
 box.append(footer(p,t,s,{next:()=>{s.step=5;p.render()}}));
}
function stepCalendar(p,t,s,box){
 box.append(header(p,t,s,t('Kalender & Ferien','Calendars & holidays')));
 const region=el(p,'label',t('Region für Ferien und Feiertage','Region for school breaks and holidays'),'setup-field');
 const select=el(p,'select');select.append(Object.assign(el(p,'option',t('Keins','None')),{value:''}));for(const [c,n] of holidayRegions(REGIONS)){const o=el(p,'option',n);o.value=c;select.append(o)}select.value=s.region;select.addEventListener('change',()=>{s.region=select.value});region.append(select);box.append(region);
 if(s.calendars.length){
  box.append(el(p,'h3',t('Welche Kalender sollen erscheinen?','Which calendars should appear?'),'setup-subhead'));
  const list=el(p,'div',null,'setup-list');const names=p.hass?.states||{};
  for(const id of s.calendars)list.append(toggleRow(p,{title:String(names[id]?.attributes?.friendly_name||id),checked:s.selected.includes(id),disabled:!s.selected.includes(id)&&s.selected.length>=5,onChange:v=>{s.selected=v?[...s.selected,id].slice(0,5):s.selected.filter(x=>x!==id);p.render()}}));
  box.append(list);
  const people=s.people.filter(x=>x.on);
  if(people.length){
   box.append(el(p,'h3',t('Wem gehört welcher Kalender?','Whose calendar is whose?'),'setup-subhead'),el(p,'p',t('Optional. Der Kalender erscheint dann unter dem Namen der Person.','Optional. The calendar then appears under the person’s name.'),'setup-lead'));
   const owners=el(p,'div',null,'setup-owners');
   for(const person of people){
    const field=el(p,'label',null,'setup-field'),pick=el(p,'select');field.append(Object.assign(el(p,'span',person.name),{translate:false}),pick);
    pick.append(Object.assign(el(p,'option',t('Kein eigener Kalender','No calendar of their own')),{value:''}));
    for(const id of s.calendars)pick.append(Object.assign(el(p,'option',String(names[id]?.attributes?.friendly_name||id)),{value:id}));
    pick.value=s.owners[person.key]||'';pick.addEventListener('change',()=>{s.owners[person.key]=pick.value;p.render()});owners.append(field);
   }
   box.append(owners);
  }
 }
 if(s.error)box.append(el(p,'p',s.error,'setup-error'));
 box.append(footer(p,t,s,{next:()=>finish(p,t,s),nextLabel:s.busy?t('Wird gespeichert …','Saving …'):t('Fertig','Done')}));
}

export function setupPayload(p,s,t){
 const draft=p.makeDraft(p.data);
 const people=[...draft.people];
 for(const person of s.people){
  if(person.existing){if(!person.on){const i=people.findIndex(x=>x.id===person.id);if(i>=0&&!draft.tasks.some(task=>task.fixed===person.id))people.splice(i,1)}continue}
  if(!person.on||people.some(x=>person.entity&&x.entity===person.entity||norm(x.name)===norm(person.name)))continue;
  people.push({id:uid(),name:person.name.slice(0,60),days:[0,1,2,3,4,5,6],budget:0,absences:[],entity:person.entity||''});
 }
 const tasks=[...draft.tasks],taken=new Set(tasks.map(x=>norm(x.name)));
 for(const [key,de,en,dde,den,every,count,minutes] of STARTERS){
  const name=t(de,en);if(!s.tasks[key]||taken.has(norm(de))||taken.has(norm(en))||tasks.length>=100)continue;
  tasks.push({id:uid(),name,description:t(dde,den),priority:'normal',project:'',checklist:[],room_id:'',planned:true,days:[0,1,2,3,4,5,6],count,minutes,fixed:'',mode:'weekly',every,monthday:1,anchor:p.data.week});
 }
 const preferences={...draft.preferences,guide_done:true,...(s.household?{household_type:s.household}:{})};
 for(const [key,prefKeys] of MODULES)for(const k of prefKeys)preferences[k]=!!s.modules[key];
 if(!preferences.challenges_enabled)preferences.rewards_enabled=false;
 preferences.holiday_region=s.region||'';preferences.holiday_school=!!s.region;preferences.holiday_public=!!s.region;
 return {...draft,people,tasks,preferences};
}
// The assistant knows people by its own key. After saving they have an id, found by entity or name.
export function calendarPeople(saved,s){
 const out={};
 for(const person of s.people){
  const id=person.on&&s.owners[person.key],row=id&&(saved||[]).find(x=>person.id?x.id===person.id:person.entity?x.entity===person.entity:norm(x.name)===norm(person.name));
  if(row)out[row.id]=[id];
 }
 return out;
}
async function finish(p,t,s){
 if(s.busy)return;s.busy=true;s.error='';p.render();
 try{
  const payload=setupPayload(p,s,t);
  p.data=await p.request('change',{action:'configure',...payload});
  if(s.calendars.length&&typeof p.setCalendarSelection==='function'){
   const people=calendarPeople(p.data.people,s),ids=[...new Set([...s.selected,...Object.values(people).flat()])];
   p.setCalendarSelection(ids,ids.length>0,people);
  }
  try{globalThis.localStorage.removeItem(laterKey(p))}catch{}p.setupState=null;p.guideOffered=true;p.draft=null;p.wizard=false;p.tab='dashboard';
  startFirstSteps(p);
  p.notice=t('Euer Haushalt ist eingerichtet. Hier sind deine nächsten Schritte.','Your household is set up. Here are your next steps.');
  p.render();
 }catch(e){s.busy=false;s.error=String(e?.message||e||t('Speichern fehlgeschlagen','Saving failed'));p.render()}
}

function renderSetup(p,t){
 const main=p.shadowRoot.querySelector('main');if(!main)return;
 const s=setupState(p);
 const box=el(p,'section',null,'setup-assistant');box.setAttribute('aria-live','polite');
 if(s.moving)stepMoving(p,t,s,box);
 else [stepWelcome,stepHousehold,stepPeople,stepModules,stepTasks,stepCalendar][Math.max(0,Math.min(STEPS-1,s.step))](p,t,s,box);
 // The setup has no side bar, so it does not keep the empty column next to it either.
 main.classList.remove('workspace-main');delete main.dataset.sidebarCompact;main.replaceChildren(box);
 const style=el(p,'style');style.textContent=SETUP_CSS;main.append(style);
}

const SETUP_CSS=`
:host main .setup-resume{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 12px;padding:14px 16px;border-radius:16px;background:var(--accent-soft);border:1px solid var(--accent)}
:host main .setup-resume>div{display:grid;gap:2px;min-width:0}
:host main .setup-resume small{color:var(--muted)}
:host main .setup-resume button{flex:none;min-height:44px;border-radius:999px;padding:0 18px}
:host main .setup-assistant{max-width:560px;margin:8px auto 120px;padding:20px;border-radius:24px;background:var(--surface);border:1px solid var(--tile-hairline,var(--line));display:grid;gap:16px}
:host main .setup-top{display:flex;align-items:center;justify-content:space-between;gap:12px}
:host main .setup-step{font-size:13px;font-weight:600;color:var(--muted)}
:host main .setup-later{min-height:40px;padding:0 14px;border-radius:999px;background:none;border:0;color:var(--muted);font-weight:600}
:host main .setup-bar{height:6px;border-radius:999px;background:var(--soft);overflow:hidden;margin-top:10px}
:host main .setup-bar span{display:block;height:100%;background:var(--accent);border-radius:inherit;transition:width .2s}
:host main .setup-head h2{font-size:26px;line-height:1.2;margin:14px 0 0}
:host main .setup-lead{margin:0;color:var(--muted);font-size:15px;line-height:1.5}
:host main .setup-actions{display:grid;gap:10px}
:host main .setup-homes{display:grid;gap:10px}
:host main .setup-home:not(#x#y){display:flex;align-items:center;gap:14px;min-height:76px;padding:12px 16px;border-radius:18px;border:1px solid var(--line);background:var(--surface);text-align:start;white-space:normal}
:host main .setup-home[aria-pressed=true]:not(#x#y){border-color:var(--accent);background:var(--accent-soft)}
:host main .setup-home>span:first-child{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:14px;background:var(--accent-soft);color:var(--accent)}
:host main .setup-home[aria-pressed=true]>span:first-child{background:var(--surface)}
:host main .setup-home svg{width:24px;height:24px}
:host main .setup-home>span:last-child{display:grid;gap:2px;min-width:0}
:host main .setup-home strong{font-size:17px;font-weight:700}
:host main .setup-home small{font-size:13px;line-height:1.4;font-weight:400;color:var(--muted)}
:host main .setup-plan{display:grid;gap:10px;margin:0;padding:0;list-style:none;counter-reset:plan}
:host main .setup-plan li{display:flex;align-items:center;gap:12px;font-size:16px;font-weight:600;counter-increment:plan}
:host main .setup-plan li::before{content:counter(plan);display:grid;place-items:center;flex:none;width:30px;height:30px;border-radius:50%;background:var(--accent-soft);color:var(--accent);font-size:14px}
:host main .setup-actions button,:host main .setup-foot button{min-height:48px;border-radius:999px;font-size:16px;font-weight:600}
:host main .setup-list{display:grid;border-top:1px solid var(--tile-hairline,var(--line))}
:host main .setup-toggle{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:6px 0;border-bottom:1px solid var(--tile-hairline,var(--line));cursor:pointer}
:host main .setup-toggle-text{display:grid;gap:2px;min-width:0}
:host main .setup-toggle-text strong{font-size:16px;font-weight:600;overflow-wrap:anywhere}
:host main .setup-toggle-text small{font-size:13px;color:var(--muted)}
:host main .setup-toggle input{flex:none}
:host main .setup-add{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}
:host main .setup-add input{min-height:48px;min-width:0}
:host main .setup-add button{min-height:48px;border-radius:999px;padding:0 18px}
:host main .setup-chips{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
:host main .setup-chip{display:grid;gap:3px;align-content:start;text-align:left;min-height:64px;padding:12px 14px;border-radius:16px;border:1px solid var(--tile-hairline,var(--line));background:var(--surface);color:var(--ink);font:inherit;cursor:pointer}
:host main .setup-chip strong{font-size:15px;font-weight:600}
:host main .setup-chip small{font-size:12px;color:var(--muted)}
:host main .setup-chip[aria-pressed="true"]{background:var(--accent-soft);border-color:var(--accent)}
:host main .setup-chip[aria-pressed="true"] strong{color:var(--accent)}
:host main .setup-chip:disabled{opacity:.55;cursor:default}
:host main .setup-summary{margin:0;font-size:14px;font-weight:600;color:var(--accent)}
:host main .setup-field{display:grid;gap:6px;font-weight:600}
:host main .setup-field select{min-height:48px}
:host main .setup-owners{display:grid;gap:12px}
:host main .setup-subhead{margin:8px 0 0;font-size:16px}
:host main .setup-error{margin:0;color:var(--danger,#b42318);font-weight:600}
:host main .setup-foot{display:flex;gap:10px;justify-content:flex-end;padding-top:4px}
:host main .setup-foot .setup-next{flex:1 1 auto;max-width:280px}
:host main .setup-foot .setup-back{flex:0 0 auto;padding:0 20px;border-radius:999px}
@media (max-width:480px){:host main .setup-assistant{padding:16px;border-radius:20px;margin-top:0}:host main .setup-head h2{font-size:24px}}
`;

export function installSetupUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en;
 const render=Panel.prototype.render;
 Panel.prototype.render=function(...args){
  const result=render.apply(this,args);
  if(this.tab==='setup'){
   if(!this.hass?.user?.is_admin||!this.data||this.demoActive){if(this.tab==='setup'){this.setupState=null;this.tab='dashboard';return render.apply(this,args)}}
   else renderSetup(this,t);
  }else if(this.tab==='dashboard'&&this.hass?.user?.is_admin&&this.data?.preferences&&!this.data.preferences.guide_done&&!this.demoActive&&deferred(this))resumeCard(this,t);
  return result;
 };
 Panel.prototype.setupDeferred=function(){return deferred(this)};
}

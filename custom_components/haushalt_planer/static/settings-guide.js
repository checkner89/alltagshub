import {describeModules} from './areas.js?v=0.93.0-beta.7';
import {wallSetupShow} from './wall-setup.js?v=0.93.0-beta.7';
// Makes the settings easy to find and to read: a search across all pages, one sentence below each
// group title and related switches in one place. Fields are moved, never copied, so their handlers
// and permissions stay the same.
const GROUPS=[
 // key, page, German, English, what is inside
 ['modules','general','Module & Zeiterfassung','Modules & Time Tracking','Bereiche ein- und ausschalten, Zeiten eintragen','Turn areas on and off, enter times'],
 ['rooms','general','Räume & HA-Bereiche','Rooms & HA Areas','Räume anlegen und mit Home Assistant verbinden','Add rooms and connect them to Home Assistant'],
 ['shopping','general','Einkauf','Shopping','Supermärkte, ihre Bilder und die Reihenfolge der Regale','Supermarkets, their pictures and the order of the shelves'],
 ['progress','general','Fortschritt & Hubits','Progress & Hubits','Stufen, Punkte, Missionen und Erfolgsserien','Levels, points, missions and streaks'],
 ['sources','general','Produktdaten & Warnungen','Product Data & Warnings','Barcodes, Kassenbons, Rückrufe, Wetter und Unwetter','Barcodes, receipts, recalls, weather and severe weather'],
 ['vacations','general','Urlaub & Abwesenheit','Vacation & Absence','Freie Zeiten eintragen und Erinnerungen pausieren','Enter time off and pause reminders'],
 ['calendar','general','Kalender','Calendar','Ferien, Feiertage, Essenskalender und Müllabfuhr','School breaks, holidays, meal calendar and waste collection'],
 ['notifications','general','Benachrichtigungen','Notifications','Wer wann eine Nachricht aufs Handy bekommt','Who gets a message on their phone and when'],
 ['home','general','Geräte, Licht & Ansagen','Devices, Lights & Voice','Waschmaschine legt Aufgabe an, Lampen feiern Erfolge','Washing machine creates a task, lamps celebrate achievements'],
 ['access','general','Benutzer & Geräte','Users & Devices','Rollen, Kinderkonten und wer was sehen darf','Roles, child accounts and who can see what'],
 ['wall','general','Wanddisplay','Wall Display','Anzeige für das Tablet im Flur oder in der Küche','Display for the tablet in the hallway or kitchen'],
 ['backup','general','Datensicherung','Backup & Restore','Daten herunterladen und wiederherstellen','Download and restore your data'],
 ['import','general','Daten übernehmen','Import Data','Umzug, Einkaufslisten und Rezepte aus anderen Apps','Moving, shopping lists and recipes from other apps'],
 ['privacy','general','Datenschutz & Sicherheit','Privacy & Security','Datenzugriff, externe Dienste und Sicherungen prüfen','Review access, external services and backups'],
 ['security','general','Passwort & Sicherheit','Password & Security','Einstellungen mit einem Passwort schützen','Protect the settings with a password'],
 ['help','general','Einrichtung & Demo','Setup & Demo','Assistent noch einmal starten oder mit Beispielen üben','Run the assistant again or practise with examples'],
 ['support','general','Kontakt & Unterstützung','Contact & Support','Fragen stellen, Fehler melden, freiwillig unterstützen','Ask a question, report a bug, support it if you like'],
 ['danger','general','Daten löschen','Delete Data','Alles entfernen und neu beginnen','Remove everything and start again'],
 ['integration','ai','Alltagshub in Home Assistant','Alltagshub in Home Assistant','Einkaufsliste, Aufgaben und Pläne in Home Assistant nutzen','Use shopping list, tasks and plans in Home Assistant'],
 ['calendar-link','ai','Kalender aus Home Assistant','Home Assistant Calendars','Welche Termine ihr im Alltagshub seht','See your events in Alltagshub'],
 ['automations','ai','Automations-Vorlagen','Automation Recipes','Fertige Vorlagen für Home Assistant','Ready-made templates for Home Assistant'],
 ['ai','ai','KI-Assistent','AI Assistant','Vorschläge für Rezepte, Einkauf und Essen','Suggestions for recipes, shopping and meals'],
 ['tandoor','ai','Tandoor','Tandoor','Rezepte aus Tandoor holen und aktuell halten','Bring recipes over from Tandoor and keep them up to date'],
 ['grocy','ai','Grocy','Grocy','Bestand mit Grocy abgleichen','Keep your stock in step with Grocy'],
 ['spritmonitor','ai','Spritmonitor','Spritmonitor','Tankungen mit deinem Konto abgleichen','Sync fuel-ups with your account'],
 ['vet-search','ai','Tierarztsuche','Vet Search','Geöffnete Praxis in der Nähe und euer Notdienst','An open vet nearby and your emergency service']
];
// Single settings people look for. [group, field, German, English, other words, module that has to be on]
const ENTRIES=[
 ['modules','[data-pref="planned_time"]','Geplante Zeit eingeben','Enter Planned Time','dauer minuten schätzung duration'],
 ['modules','[data-pref="actual_time"]','Tatsächliche Zeit erfassen','Track Actual Time','dauer stoppuhr duration'],
 ['modules','[data-pref="seasonal_greetings"]','Saisonale Begrüßungen','Seasonal Greetings','weihnachten neujahr ostern advent feiertag bild startseite christmas new year easter'],
 ['@meals','','Frühstück fest einplanen','Always Plan Breakfast','essensplan mahlzeit morgens meal plan morning','meals_enabled'],
 ['modules','[data-pref="currency"]','Währung','Currency','euro dollar pfund franken geld betrag pound money'],
 ['modules','[data-pref="units"]','Einheiten für Fahrzeuge','Vehicle Units','meilen gallonen kilometer liter mpg miles gallons litres','vehicles_enabled'],
 ['shopping','.shopping-view-choice','Kompakte Einkaufsliste','Compact Shopping List','ansicht klein zeilen filter mehrere artikel bilder einkaufen view small rows items pictures',"shopping_enabled"],
 ['shopping','','Supermarkt hinzufügen','Add a Supermarket','laden markt geschäft rewe edeka aldi lidl dm store shop',"shopping_enabled"],
 ['shopping','.store-pictures','Bilder für eure Supermärkte','Pictures for Your Supermarkets','logo laden markt geschäft bild foto eigenes schild store shop image',"shopping_enabled"],
 ['progress','[data-progress-mode]','Modus der Erfolgswelt','Progress Mode','spiel gamification motivation family game','challenges_enabled'],
 ['progress','[data-pref="level_step"]','Hubits für die nächste Stufe','Hubits for the Next Level','level punkte points','challenges_enabled'],
 ['progress','[data-pref="xp_weighted"]','Wie Hubits gezählt werden','How Hubits Are Counted','punkte xp regeln points rules','challenges_enabled'],
 ['progress','[data-pref="streak_enabled"]','Erfolgsserien','Streaks','serie streak','challenges_enabled'],
 ['progress','[data-reward-adjust],[data-action="reward-reload"]','Guthaben korrigieren','Correct the Balance','punkte ändern abziehen zurücksetzen konto points','challenges_enabled'],
 ['progress','[data-points-reset]','Punkte auf null setzen','Set Points Back to Zero','hubits zurücksetzen löschen neu beginnen reset delete start over','challenges_enabled'],
 ['sources','[data-pref="facts_enabled"]','Produktdaten beim Scannen','Product Data When Scanning','barcode open food facts ean'],
 ['sources','[data-pref="receipt_ai"]','Kassenbon mit KI lesen','Read Receipts with AI','bon beleg foto receipt'],
 ['sources','[data-pref="recalls_enabled"]','Rückrufe und Lebensmittelwarnungen','Recalls and Food Warnings','lebensmittelwarnung recall'],
 ['sources','[data-pref="forecast_entity"]','Wetter für Aufgaben','Weather for Tasks','regen vorhersage forecast'],
 ['sources','[data-warnings]','Unwetterwarnungen','Severe Weather Warnings','nina dwd warnung sturm'],
 ['vacations','[data-pref="vacation_mode"]','Erinnerungen im Urlaub pausieren','Pause Reminders on Vacation','urlaubsmodus push vacation mode'],
 ['calendar','[data-pref="holiday_region"]','Schulferien und Feiertage','School Breaks and Public Holidays','bundesland region ferien'],
 ['calendar','.collection-settings,[data-collection-settings]','Müllabfuhr','Waste Collection','müll tonne abholung abfall trash bin'],
 ['notifications','','Push-Nachrichten','Push Notifications','handy erinnerung briefing phone reminder'],
 ['home','[data-home-devices="tasks"]','Gerät legt Aufgabe an','Device Creates a Task','waschmaschine trockner spülmaschine geschirrspüler fertig sensor automation washing machine dryer dishwasher done'],
 ['home','[data-home-devices="celebrations"]','Feiern mit Licht und Ansage','Celebrate with Lights and a Voice','lampe lautsprecher alexa sonos sprache tts erfolg lamp speaker speech'],
 ['home','[data-home-devices="events"]','Belohnung an Home Assistant melden','Report Rewards to Home Assistant','ereignis event automation belohnung reward','rewards_enabled'],
 ['access','','Kinderkonto und Kinderansicht','Child Account and Child View','kind rolle rechte gast design kids role guest'],
 ['progress','[data-part="bonus"]','Bonus-Hubits','Bonus Hubits','wochenziel serie weekly goal','challenges_enabled'],
 ['wall','@look','Hintergrundbild für das Wanddisplay','Wall Display Background Picture','foto bild hintergrund wandtablet photo wallpaper'],
 ['wall','@display','Wanddisplay live anpassen','Arrange the Wall Display Live','widgets karten verschieben wandtablet wandmodus tablet'],
 ['wall','@content','Wanddisplay nur als Kalender','Wall Display as Calendar Only','familienkalender tag woche monat personen day week month people'],
 ['wall','@rest','Bildschirmschoner','Screensaver','fotorahmen bilderrahmen fotos video kamera photo picture frame camera'],
 ['wall','@rest','Wanddisplay nachts dunkler','Dim the Wall Display at Night','nacht helligkeit dunkel dimmen night brightness'],
 ['wall','@content','Karten auf dem Wanddisplay','Cards on the Wall Display','stundenplan müllabfuhr notiz countdown geräte licht temperatur morgens abends timetable waste note devices light temperature morning evening'],
 ['wall','@tablet','Wanddisplay auf dem Tablet öffnen','Open the Wall Display on the Tablet','qr code adresse kiosk fully browser link address'],
 ['wall','@all','Kindersperre (PIN)','Child Lock (PIN)','sperre kiosk lock'],
 ['backup','','Sicherung herunterladen','Download a Backup','export wiederherstellen restore'],
 ['import','','Umzug aus einer anderen App','Moving from Another App','umzug wechsel umstieg migration import move switch kidschores choreops family hub punkte aufgaben'],
 ['import','','Rezepte aus Mealie','Recipes from Mealie','import bring einkaufsliste todo'],
 ['calendar-link','','Eigene Kalender anzeigen','Show Your Own Calendars','google apple outlook termine appointments'],
 ['calendar-link','[data-calendar-privacy]','Termine ausblenden','Hide Events','privat datenschutz geheim verbergen kinder überraschung private secret surprise children'],
 ['integration','[data-pref="ha_lists"]','Einkaufsliste in Home Assistant','Shopping List in Home Assistant','todo entität entity sensor'],
 ['ai','','KI-Anbieter wählen','Choose an AI Service','chatgpt openai gemini claude künstliche intelligenz artificial'],
 ['','.local-appearance','Design und Farben','Design and Colours','dunkelmodus dark mode theme schrift farbe color hell'],
 ['','.local-appearance','Beim Abhaken: Konfetti oder Jahreszeit','When Ticking Off: Confetti or Season','effekt animation feiern haken feuerwerk rakete schnee effect animation celebrate tick fireworks snow'],
 ['wall','@look','Beim Abhaken am Wanddisplay','When Ticking Off on the Wall Display','effekt konfetti jahreszeit animation effect confetti season'],
 ['vet-search','','Tierarzt in der Nähe suchen','Find a Vet Nearby','tierarztpraxis notdienst notfall google places openstreetmap hund katze geöffnet emergency open dog cat','pets_enabled'],
 ['spritmonitor','','Spritmonitor verbinden','Connect Spritmonitor','auto fahrzeug token tanken car fuel'],
 ['@medicine','','Medikamente und Erinnerungen','Medicines and Reminders','tabletten pillen arznei einnahme dosis vorrat pills tablets dose','medicine_enabled'],
 ['@timetable','','Schule & Uni','School & Uni','stundenplan timetable elternabend schule unterricht stunden klasse fach fächer kinder lehrer raum ferien sportbeutel woche a b klausur klassenarbeit prüfung noten hausaufgaben lernplan studium uni semester vorlesung ects exam test grades homework study plan university lecture school lessons class subject teacher room term schedule','timetable_enabled'],
 ['modules','[data-pref="household_type"]','Familie, Paar oder WG','Family, Couple or Shared Flat','haushalt art wohngemeinschaft mitbewohner household type flatmates roommates'],
 ['modules','[data-pref="home_type"]','Haus oder Wohnung','House or Flat','ihr wohnt in garten your home garden apartment'],
 ['','.local-appearance','Bild auf der Startseite','Picture on the Start Page','jahreszeiten haus garten fenster szene animation tag nacht seasons house garden window scene day night'],
 ['','.local-appearance','Seitenaufbau','Page Style','flächen ein blatt papier linien panels one sheet paper lines'],
 ['@kitty','','Gemeinsame Kasse','Shared Kitty','geld schulden aufteilen miete ausgaben wg mitbewohner split bills debts money rent expenses flatmates','kitty_enabled'],
 ['@booking','','Waschmaschine, Bad oder Parkplatz reservieren','Book the Washing Machine, Bathroom or Parking Space','belegen buchen belegung raum reserve book room','booking_enabled'],
 ['@polls','','Abstimmungen','Polls','umfrage frage wählen stimme vote survey question','polls_enabled'],
 ['@board','','Pinnwand und Zählerstände','Board and Meter Readings','hausregeln wlan kontakte hausverwaltung strom gas wasser zähler house rules wifi contacts meter power gas water','board_enabled'],
 ['@trips','','Reisen und Packlisten','Trips and Packing Lists','urlaub koffer packen reise ferien ausflug holiday vacation suitcase pack travel','trips_enabled'],
 ['@vitals','','Blutzucker, Blutdruck und Puls','Blood Sugar, Blood Pressure and Pulse','diabetes insulin messen gesundheit werte herz sensor libre dexcom health readings heart measure','vitals_enabled'],
 ['@moves','','Einzug, Auszug und Kaution','Moving In, Moving Out and Deposit','umzug mitbewohner auszug kaution move flatmate deposit','moves_enabled'],
 ['@homeoffice','','Homeoffice','Working from Home','homeoffice remote büro arbeit zu hause tage woche wfh office days week tasks aufgaben verteilen','homeoffice_enabled'],
 ['@pets','','Haustiere und Läufigkeit','Pets and Heat','hund hündin katze tier füttern gassi läufig impfung wurmkur futter tierarzt dog cat feed walk heat season vaccination vet','pets_enabled'],
 ['@cycle','','Zyklustagebuch','Cycle Diary','periode menstruation zyklus regel eisprung fruchtbar stimmung period ovulation fertile mood tracker','cycle_enabled'],
 ['@todos','','Eigene To-do-Listen','Personal To-Do Lists','todo arbeit beruf privat checkliste liste work job private checklist','todos_enabled'],
 ['@messages','','Nachrichten im Haushalt','Messages in the Household','chat schreiben gruppe unterhaltung chat write group','messages_enabled'],
 ['@connected','','Verbundene Haushalte','Connected Households','oma opa vater mutter eltern getrennt anderes zuhause teilen einladung grandparents parents separated other home share invite link','connected_enabled'],
 ['wall','@room','Anzeige im Zimmer','Display in a Room','nachttisch schlafen aufstehen uhr kinderzimmer grosseltern oma opa hilfe knopf bedside clock sleep grandparents help'],
 ['@people','','Haushaltsmitglieder','Household Members','person familie hinzufügen avatar profilbild add'],
 ['@tasks','','Aufgaben bearbeiten','Edit Tasks','bibliothek vorlage library'],
 ['@planning','','Wiederholung und Zuständigkeit','Repeats and Assignment','plan rhythmus wöchentlich schedule weekly']
];
const PAGES={general:['Allgemein','General'],ai:['Integrationen','Integrations'],people:['Mitglieder','Members'],tasks:['Aufgaben','Tasks'],planning:['Planung','Scheduling']};
const OTHER={meals:['Essensplan','Meal Plan'],vehicles:['Fahrzeuge','Vehicles'],medicine:['Medikamente','Medicines'],cycle:['Zyklus','Cycle'],pets:['Haustiere','Pets'],timetable:['Schule & Uni','School & Uni'],homeoffice:['Homeoffice','Working from Home'],kitty:['Kasse','Kitty'],booking:['Reservieren','Booking'],polls:['Abstimmen','Polls'],board:['Pinnwand','Board'],trips:['Reisen & Packlisten','Trips & Packing Lists'],vitals:['Gesundheitswerte','Health Readings'],moves:['Einzug & Auszug','Moving In & Out'],todos:['To-Dos','To-Dos'],messages:['Nachrichten','Messages'],connected:['Verbundene Haushalte','Connected Households']};
const plain=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss');

export {open as openSetting};
function open(p,page,group,field){
 const input=p.shadowRoot.querySelector('[data-settings-search]');p.settingsQuery='';if(input){input.value='';input.dispatchEvent(new Event('input'))}
 if(PAGES[page]===undefined){[...p.shadowRoot.querySelectorAll('nav [data-action],.header-more-menu [data-action]')].find(b=>b.dataset.action===page&&!b.disabled)?.click();return}
 if(group)p.settingOpen=[...new Set([...(p.settingOpen||[]),group])];
 if(p.editTab!==page)p.openSettings('edit-'+page);
 // The wall display has pages of its own. The search leads to the right one.
 if(field?.[0]==='@'){wallSetupShow(p,field.slice(1));field='[data-wall-setup]'}
 const find=()=>{
  const root=p.shadowRoot,box=group?root.querySelector('[data-settings-group="'+group+'"]'):null;
  return {box,target:(field&&(box||root).querySelector(field))||box||root.querySelector('main form>section:not([hidden])')||root.querySelector('main')};
 };
 const {box,target}=find();if(!target)return;
 for(let n=target;n&&n!==p.shadowRoot;n=n.parentElement)if(n.localName==='details')n.open=true;
 const row=target.closest('label')||target;
 const control=target.matches('input,select,button,textarea')?target:target.querySelector(':scope>summary')||target.querySelector('h2,h3');
 if(control&&!control.matches('input,select,button,textarea,summary'))control.tabIndex=-1;
 control?.focus?.({preventScroll:true});
 const show=()=>{if(row.isConnected)(group||field?row:p.shadowRoot.querySelector('main')).scrollIntoView?.({block:(group||field)&&row!==box&&row.getBoundingClientRect().height<(p.ownerDocument.defaultView?.innerHeight||800)*.7?'center':'start'})};
 show();p.ownerDocument.defaultView?.requestAnimationFrame?.(()=>requestAnimationFrame(show));
 if(group||field){row.classList.add('is-found');setTimeout(()=>row.classList.remove('is-found'),2600)}
}
function search(p,t,anchor){
 const doc=p.ownerDocument,el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
 const box=el('div','settings-search'),label=el('label','',t('Einstellung suchen','Find a Setting')),input=el('input'),list=el('div','settings-results'),empty=el('p','',t('Nichts gefunden. Versuche ein anderes Wort.','Nothing found. Try another word.'));
 input.type='search';input.autocomplete='off';input.placeholder=t('Zum Beispiel Ferien oder PIN','For example holidays or PIN');input.value=p.settingsQuery||'';input.dataset.settingsSearch='';label.append(input);
 list.setAttribute('role','group');list.setAttribute('aria-label',t('Gefundene Einstellungen','Settings found'));empty.setAttribute('role','status');
 const prefs=p.data?.preferences||{},off=key=>key==='shopping'&&prefs.shopping_enabled===false||key==='progress'&&prefs.challenges_enabled!==true;
 const add=(page,group,title,path,words,field)=>{
  const b=el('button','settings-result');b.type='button';b.append(el('strong','',title),el('small','',path));b.dataset.words=plain(words);b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(!p.busy)open(p,page,group,field)});list.append(b);
 };
 for(const [group,field,de,en,words,needs] of ENTRIES){
  if(needs&&prefs[needs]!==true&&!(needs==='shopping_enabled'&&prefs[needs]!==false)){
   // A switched off module is found as well and leads to its switch.
   if(group[0]==='@')add('general','modules',t(de,en),t('Ausgeschaltet · Hier einschalten','Switched off · Switch it on here'),de+' '+en+' '+words,'[data-pref="'+needs+'"]');
   continue;
  }
  if(group[0]==='@'){add(group.slice(1),'',t(de,en),t(...(PAGES[group.slice(1)]||OTHER[group.slice(1)])),de+' '+en+' '+words,'');continue}
  const g=GROUPS.find(x=>x[0]===group);add(g?g[1]:'general',group,t(de,en),g?t(g[2],g[3]):t(...PAGES.general),de+' '+en+' '+words,field);
 }
 for(const [key,page,de,en,hintDe,hintEn] of GROUPS)if(!off(key))add(page,key,t(de,en),t(hintDe,hintEn),de+' '+en,'');
 const filter=()=>{
  p.settingsQuery=input.value;const terms=plain(input.value).split(/\s+/).filter(Boolean);let shown=0;
  // The visible text is searched as well, so it works in every interface language.
  for(const b of list.children){const text=' '+(plain(b.textContent)+' '+b.dataset.words).replace(/[^\p{L}\p{N}]+/gu,' '),hit=terms.length>0&&shown<8&&terms.every(x=>text.includes((x.length<4?' ':'')+x));b.hidden=!hit;if(hit)shown++}
  list.hidden=!shown;empty.hidden=!terms.length||shown>0;
 };
 input.addEventListener('input',e=>{e.stopPropagation();filter()});input.addEventListener('change',e=>e.stopPropagation());
 input.addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();e.stopPropagation();list.querySelector('button:not([hidden])')?.click()}
  else if(e.key==='Escape'&&input.value){e.preventDefault();e.stopPropagation();input.value='';filter()}
 });
 box.append(label,list,empty);anchor.after(box);filter();
}
/** A single route to existing controls, with only statuses known from the saved preferences.
 * Other Home Assistant integrations and providers remain independent; this is not a network kill switch. */
function privacyCenter(p,t){
 const root=p.shadowRoot,anchor=root.querySelector('[data-settings-group="security"]');
 if(!anchor||root.querySelector('[data-settings-group="privacy"]'))return;
 const doc=p.ownerDocument,el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
 const group=el('details',null,'settings-group');group.dataset.settingsGroup='privacy';group.open=(p.settingOpen||[]).includes('privacy');
 const head=el('summary'),title=el('span',t('Datenschutz & Sicherheit','Privacy & Security')),body=el('div',null,'settings-content');
 head.append(title);group.append(head,body);
 body.append(el('p',t('Haushaltsdaten liegen in Home Assistant. Optionale Dienste können Daten übertragen. Diese Übersicht zeigt gespeicherte Einstellungen, sie sperrt keine Netzwerkverbindungen.','Household data is stored in Home Assistant. Optional services can send data. This overview shows saved settings; it does not block network connections.'),'muted'));
 const prefs=p.data?.preferences||{};
 const item=(name,desc,page,key,field='')=>{
  const line=el('div',null,'care-row'),copy=el('div',null,'care-copy'),btn=el('button',t('Öffnen','Open'),'secondary');
  copy.append(el('strong',name),el('small',desc));btn.type='button';btn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(!p.busy)open(p,page,key,field)});line.append(copy,btn);body.append(line);
 };
 const status=key=>prefs[key]===true?t('Aktiviert','Enabled'):prefs[key]===false?t('Ausgeschaltet','Disabled'):t('In Einstellungen prüfen','Check in settings');
 item(t('Produktdaten beim Scannen','Product Data When Scanning'),status('facts_enabled'),'general','sources','[data-pref="facts_enabled"]');
 item(t('Rückrufe und Lebensmittelwarnungen','Recalls and Food Warnings'),status('recalls_enabled'),'general','sources','[data-pref="recalls_enabled"]');
 item(t('Kassenbon mit KI lesen','Read Receipts with AI'),status('receipt_ai'),'general','sources','[data-pref="receipt_ai"]');
 item(t('KI-Assistent','AI Assistant'),t('Anbieter und Freigabe prüfen','Review provider and consent'),'ai','ai');
 item(t('Weitere Integrationen','Other Integrations'),t('Prüfe verbundene Dienste und Datenquellen.','Review connected services and data sources.'),'ai','integration');
 item(t('Benutzer & Geräte','Users & Devices'),t('Rollen und Zugriffsrechte','Roles and access rights'),'general','access');
 item(t('Kalender aus Home Assistant','Home Assistant Calendars'),t('Sichtbarkeit von Terminen prüfen','Review event visibility'),'ai','calendar-link','[data-calendar-privacy]');
 item(t('Datensicherung','Backup & Restore'),t('Sicherungen und Wiederherstellung','Backups and recovery'),'general','backup');
 item(t('Passwort & Sicherheit','Password & Security'),t('Einstellungen schützen','Protect settings'),'general','security');
 item(t('Daten löschen','Delete Data'),t('Vor dem Löschen Umfang und Folgen prüfen.','Review the scope and consequences before deleting.'),'general','danger');
 anchor.before(group);
}
function arrange(p,t){
 const root=p.shadowRoot;
 const doc=p.ownerDocument;
 for(const [key,,,,de,en] of GROUPS){const title=root.querySelector('[data-settings-group="'+key+'"]>summary>span');if(title&&!title.querySelector('small')){const hint=doc.createElement('small');hint.textContent=t(de,en);title.append(hint)}}
 const look=root.querySelector('.local-appearance>summary');
 if(look&&!look.querySelector('small')){const title=doc.createElement('span'),hint=doc.createElement('small');title.textContent=look.textContent;hint.textContent=t('Hell oder dunkel, Farben und Schriftgröße','Light or dark, colours and text size');title.append(hint);look.replaceChildren(title)}
 describeModules(p,t);
 // The switch belongs to vacations, not to the list of modules.
 const pause=root.querySelector('[data-settings-group="modules"] [data-pref="vacation_mode"]')?.closest('label'),vacations=root.querySelector('[data-settings-group="vacations"] .settings-content');
 if(pause&&vacations)vacations.append(pause);
 const modules=root.querySelector('[data-settings-group="modules"] .module-settings'),content=modules?.closest('.settings-content');
 if(modules&&content&&!content.querySelector('.settings-times')){
  // What people change most often comes first.
  const times=[...content.children].filter(n=>n.querySelector?.('[data-pref="planned_time"],[data-pref="actual_time"]')||n.matches?.('[data-pref]'));
  if(times.length){const part=doc.createElement('div'),head=doc.createElement('h3');part.className='settings-times';head.textContent=t('Zeiterfassung','Time Tracking');part.append(head,...times);content.append(part)}
 }
 const calendar=root.querySelector('[data-settings-group="calendar"] .settings-content');
 if(calendar&&!calendar.querySelector('[data-settings-jump]')){
  const jump=doc.createElement('button');jump.type='button';jump.className='secondary';jump.dataset.settingsJump='calendar-link';jump.textContent=t('Eigene Kalender aus Home Assistant wählen','Choose Your Home Assistant Calendars');
  jump.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(!p.busy)open(p,'ai','calendar-link','')});calendar.prepend(jump);
 }
 // The line below a task follows its rules as soon as they are folded again.
 for(const row of root.querySelectorAll('.planning-task'))row.addEventListener('toggle',()=>{
  const task=!row.open&&p.draft?.tasks?.find(x=>'plan-'+x.id===row.dataset.settingsGroup),line=row.querySelector('summary small');if(task&&line)line.textContent=p.planningSummary(task)});
 // Remember which inner sections are open, so a change never folds them away.
 const parts=p.settingParts||(p.settingParts=new Set());
 for(const part of root.querySelectorAll('details[data-part]')){part.open=parts.has(part.dataset.part);part.addEventListener('toggle',()=>{if(!part.isConnected)return;if(part.open)parts.add(part.dataset.part);else parts.delete(part.dataset.part)})}
}
export function installSettingsGuide(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,render=Panel.prototype.render;
 Panel.prototype.render=function(...args){
  const out=render.apply(this,args);
  if(this.tab!=='settings'||this.wizard||!this.draft||!this.hass?.user?.is_admin)return out;
  const root=this.shadowRoot,nav=root?.querySelector('.r5-settings-nav')||root?.querySelector('.settings-tabs');
  if(nav){privacyCenter(this,t);arrange(this,t);if(!root.querySelector('.settings-search'))search(this,t,nav)}
  return out;
 };
}

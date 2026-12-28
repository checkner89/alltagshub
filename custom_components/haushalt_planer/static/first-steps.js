// First steps after the setup assistant and the short explanation of a page.
// Both follow the enabled modules. Progress lives in this browser; nothing here writes household data.
import {showSettingsGroup} from './task-workspace.js?v=0.92.1-beta.4';
import {CLUSTERS,clusterOf} from './areas.js?v=0.92.1-beta.4';
import {navIconSvg} from './design-system.js?v=0.92.1-beta.4';
const on=(p,...keys)=>keys.some(k=>p.data?.preferences?.[k]===true||p.data?.preferences?.[k]!==false&&['shopping_enabled','meals_enabled','recipes_enabled','pantry_enabled','maintenance_enabled','projects_enabled'].includes(k));
const some=key=>d=>(d?.[key]||[]).length>0;
// id, route, enabled, recommended, title de/en, reason de/en, done from data (null = done once opened), what to focus
export const FIRST_STEPS=[
 ['contract','vehicles',p=>on(p,'vehicles_enabled')&&(p.data?.vehicles||[]).some(x=>x.contract&&x.contract.kind!=='owned'),true,'Vertragsende und Kilometer eintragen','Enter the end of the contract and the distance','Für die Rückgabeerinnerung fehlt noch das Vertragsende.','The reminder to return the car still needs the end of the contract.',d=>!(d.vehicles||[]).some(x=>x.contract?.open),'[data-contract-open]'],
 ['lessons','timetable',p=>on(p,'timetable_enabled')&&(p.data?.timetables||[]).some(x=>!x.cells?.length),true,'Stunden in den Stundenplan eintragen','Fill in the lessons of the timetable','Fach wählen, Stunden antippen, fertig.','Choose a subject, tap the lessons, done.',d=>!(d.timetables||[]).some(x=>!x.cells?.length),'[data-timetable-lessons]'],
 ['vehicle','vehicles',p=>on(p,'vehicles_enabled'),true,'Fahrzeug anlegen','Add a vehicle','Danach kannst du Tankungen und Wartung eintragen.','After that you can record fuel ups and maintenance.',some('vehicles'),'.vehicles-empty button,.page-actions .active'],
 ['pets','pets',p=>on(p,'pets_enabled'),true,'Erstes Haustier anlegen','Add the first pet','Danach hakt ihr Futter und Gassi gemeinsam ab.','Then you tick off food and walks together.',d=>(d.pets||[]).length>0,'[data-pet-add]'],
 ['medicine','medicine',p=>on(p,'medicine_enabled'),true,'Erstes Medikament anlegen','Add the first medicine','Uhrzeit festlegen und Handy für Hinweise auswählen.','Set the time and choose a phone for the reminders.',null,'[data-care-add]'],
 ['timetable','timetable',p=>on(p,'timetable_enabled'),true,'Ersten Stundenplan anlegen','Add the first timetable','Dann sehen alle, wann Schule ist und was mitkommt.','Then everybody sees when school is on and what to pack.',d=>(d.timetables||[]).length>0,'[data-timetable-add]'],
 ['shop-item','shopping',p=>on(p,'shopping_enabled'),true,'Erste Artikel auf die Liste setzen','Put the first items on the list','Beim Einkaufen hast du sie auf dem Handy dabei.','You have it on your phone when you go shopping.',some('shopping'),'.shopping-quick input'],
 ['others','people-view',p=>(p.data?.people||[]).length>1,true,'Die anderen dazuholen','Bring in the others','Jede Person meldet sich mit ihrem eigenen Zugang an.','Everyone signs in with their own account.',null,'','others'],
 ['meal','meals',p=>on(p,'meals_enabled'),true,'Erstes Essen für die Woche planen','Plan the first meal of the week','Fehlende Zutaten landen auf Wunsch auf der Einkaufsliste.','Missing ingredients can go straight to the shopping list.',some('meals'),'[data-action="meal-add-slot"]'],
 ['kitty','kitty',p=>on(p,'kitty_enabled'),true,'Erste Ausgabe in die Kasse eintragen','Enter the first expense in the kitty','Dann seht ihr, wer wem wie viel schuldet.','Then you see who owes whom how much.',d=>(d.kitty?.count||0)>0,'.flat-quick input,[data-flat-add]'],
 ['child','settings',p=>on(p,'family_enabled','challenges_enabled')&&p.hass?.user?.is_admin,'kids','Kinderansicht freigeben','Give a child their own view','Kinder sehen nur ihre Aufgaben, mit eigenem Design.','Children only see their tasks, in their own design.',null,'[data-settings-group="access"]>summary'],
 ['tasks','catalog',()=>true,true,'Aufgaben und Rhythmus prüfen','Check tasks and their rhythm','Passe Tage, Dauer und Zuständigkeit an deinen Alltag an.','Adjust days, duration and who is responsible.',null,'.catalog-edit-action,[data-action="task-edit-single"]'],
 ['recipe','recipes',p=>on(p,'recipes_enabled'),true,'Lieblingsrezept anlegen oder importieren','Add or import a favourite recipe','Mit eigenen Rezepten schlägt Alltagshub eine ganze Woche vor.','With your own recipes Alltagshub can suggest a whole week.',d=>(d.recipes||[]).length>0||null,'[data-action="recipe-new"]'],
 ['pantry','pantry',p=>on(p,'pantry_enabled'),true,'Vorräte mit Einkaufsgrenze anlegen','Add stock with a reorder threshold','Wird es knapp, erinnert dich Alltagshub ans Nachkaufen.','Alltagshub reminds you to restock when it runs low.',some('pantry'),'[data-action="pantry-new"]'],
 ['reward','rewards',p=>on(p,'rewards_enabled'),true,'Belohnung festlegen','Set a reward','Zum Beispiel ein Filmabend oder das Lieblingsessen.','For example a movie night or a favourite meal.',some('rewards'),'[data-action="reward-new"]'],
 ['mission','challenges',p=>on(p,'challenges_enabled'),true,'Erste Mission starten','Start the first mission','Ein gemeinsames Ziel für diese Woche reicht.','One shared goal for this week is enough.',null,'[data-mission-editor]>summary'],
 ['finance','finance',p=>on(p,'finance_enabled'),true,'Erste Buchung im Finanzbuch eintragen','Add the first entry to the finance book','Danach siehst du Einnahmen, Ausgaben und Saldo.','You then see income, expenses and balance.',null,'[data-action="private-new-entry"],[data-action="private-new-record"]'],
 ['maintenance','maintenance',p=>on(p,'maintenance_enabled'),true,'Erste Wartung eintragen','Add the first maintenance entry','Zum Beispiel Rauchmelder, Heizung oder Filter.','For example smoke alarms, heating or filters.',some('maintenance'),'[data-action="maintenance-new"]'],
 ['family','family',p=>on(p,'family_enabled'),true,'Profil für ein Familienmitglied anlegen','Create a profile for a family member','','',null,'[data-action="private-new-record"]'],
 ['homepage','dashboard',()=>true,false,'Startseite anpassen','Customize the home page','Zeig nur die Karten, die du täglich brauchst.','Show only the cards you need every day.',null,'[data-studio-edit],[data-look-start=edit]'],
 ['reminders','notifications',()=>true,false,'Erinnerungen einrichten','Set up reminders','Zum Beispiel für die Mülltonne am Vorabend.','For example for the bin the evening before.',d=>(d.household_reminders||[]).length>0,'.page-actions .active'],
 ['availability','people-view',()=>true,false,'Zeitbudget je Person festlegen','Set a time budget per person','So verteilt Alltagshub die Aufgaben fair.','This is how Alltagshub shares tasks fairly.',d=>(d.people||[]).some(x=>x.budget>0),'[data-action="edit-people"],.page-actions button'],
 ['shop-store','shopping',p=>on(p,'shopping_enabled'),false,'Artikel einem Supermarkt zuordnen','Assign items to a supermarket','Im Laden siehst du dann nur, was du dort brauchst.','In the store you then see only what you need there.',d=>(d.shopping||[]).some(x=>x.store),'.shopping-extra>summary'],
 ['inventory','inventory',p=>on(p,'maintenance_enabled'),false,'Geräte mit Garantie erfassen','Record devices and warranties','Belege und Fristen sind dann schnell zur Hand.','Receipts and deadlines are then close at hand.',some('inventory'),'.page-actions .active,.org-inventory-empty button'],
 ['project','projects',p=>on(p,'projects_enabled'),false,'Größeres Vorhaben als Projekt anlegen','Set up a bigger plan as a project','Zerlege es in kleine Aufgaben und sieh den Fortschritt.','Split it into small tasks and see the progress.',some('projects'),'[data-action="project-create"]'],
 ['budget','finance',p=>on(p,'finance_enabled'),false,'Monatsbudget und Fixkosten hinterlegen','Add a monthly budget and fixed costs','So merkst du früh, wenn es eng wird.','So you notice early when money gets tight.',null,'[data-action="private-new-entry"],[data-action="private-new-record"]'],
 ['booking','booking',p=>on(p,'booking_enabled'),false,'Anlegen, was ihr euch teilt','Add what you share','Zum Beispiel die Waschmaschine oder den Parkplatz.','For example the washing machine or the parking space.',d=>(d.bookings?.places||[]).length>0,'.booking-view .care-empty button'],
 ['board','board',p=>on(p,'board_enabled'),false,'WLAN und Hausregeln an die Pinnwand hängen','Put Wi-Fi and house rules on the board','Danach fragt niemand mehr nach dem Passwort.','Then nobody has to ask for the password again.',d=>(d.board?.notes||[]).length>0,'.board-view .care-empty button'],
 ['trips','trips',p=>on(p,'trips_enabled'),false,'Die nächste Reise planen','Plan the next trip','Packliste vorschlagen und bearbeiten.','Suggest a packing list and change it.',d=>(d.trips?.rows||[]).length>0,'.trips-view .care-empty button,[data-flat-add]'],
 ['todos','todos',p=>on(p,'todos_enabled'),false,'Eigene Liste für Arbeit oder Privates anlegen','Create your own list for work or private things','Nur du siehst sie, bis du sie teilst.','Only you see it until you share it.',null,'.todos-view .care-empty button,[data-todo-quick]'],
 ['vitals','vitals',p=>on(p,'vitals_enabled'),false,'Ersten Messwert notieren','Note the first reading','Deine Werte siehst nur du, bis du sie teilst.','Only you see your readings until you share them.',null,'.vitals-view .care-empty button'],
 ['cycle','cycle',p=>on(p,'cycle_enabled'),false,'Zyklustagebuch starten','Start the cycle diary','Trag die letzte Periode ein, dann rechnet Alltagshub mit.','Enter the last period, then Alltagshub keeps count.',null,'.cycle-view .cyc-grid .cyc-day'],
 ['messages','messages',p=>on(p,'messages_enabled')&&(p.data?.people||[]).length>1,false,'Die erste Nachricht schreiben','Write the first message','Sie bleibt zu Hause und geht an keinen fremden Dienst.','It stays at home and goes to no outside service.',null,'.messages-view .chat-entry,.messages-view textarea'],
 ['polls','polls',p=>on(p,'polls_enabled'),false,'Die erste Frage zur Abstimmung stellen','Ask the first question for a vote','Zum Beispiel, was es am Wochenende gibt.','For example what to eat at the weekend.',d=>(d.polls||[]).length>0,'.polls-view .care-empty button,[data-flat-add]'],
 ['moves','moves',p=>on(p,'moves_enabled'),false,'Kaution und Einzug festhalten','Note the deposit and who moved in','Dann ist beim Auszug alles geklärt.','Then everything is settled when somebody moves out.',null,'[data-move=in]'],
 ['connected','connected',p=>on(p,'connected_enabled'),false,'Zweiten Haushalt verbinden','Connect a second household','Zum Beispiel die Großeltern oder den anderen Elternteil.','For example the grandparents or the other parent.',null,'.connected-view .care-empty button']
].map(([id,route,enabled,must,de,en,dde,den,done,focus,info])=>({id,route,enabled,must,de,en,dde,den,done,focus,info}));

// What is this page for, and the three things worth knowing.
export const PAGE_HELP={
 dashboard:['Hier siehst du auf einen Blick, was heute wichtig ist.','See at a glance what matters today.',['Tippe auf eine Karte, um den Bereich zu öffnen.','Tap a card to open that area.'],['Mit dem Plus oben fügst du von überall etwas hinzu.','Use the plus at the top to add something from anywhere.'],['Welche Karten du siehst, änderst du über den Knopf mit dem Zahnrad.','Use the button with the gear to change which cards you see.']],
 'my-tasks':['Das sind die Aufgaben, die dir zugeteilt sind.','These are the tasks assigned to you.',['Hake ab, was erledigt ist.','Check off what is done.'],['Über die drei Punkte verschiebst, tauschst oder überspringst du eine Aufgabe.','Use the three dots to move, swap or skip a task.'],['Die Reiter zeigen nur heute, die Woche oder Überfälliges.','The tabs show only today, the week or what is overdue.']],
 catalog:['Hier liegen alle Aufgaben eures Haushalts mit ihrem Rhythmus.','All tasks of your household and their rhythm.',['Lege fest, wie oft und wie lange eine Aufgabe dauert.','Set how often a task is due and how long it takes.'],['Ohne feste Person verteilt Alltagshub sie automatisch.','Without a fixed person, Alltagshub assigns it automatically.'],['Änderungen gelten ab der nächsten Planung.','Changes apply from the next plan on.']],
 week:['Aufgaben, Termine und Essen in einem Kalender.','Tasks, events and meals in one calendar.',['Oben wechselst du zwischen Woche, Monat und Liste.','Switch between week, month and list at the top.'],['Tippe auf einen Tag, um ihn genauer zu sehen.','Tap a day to see its details.'],['Welche Kalender erscheinen, wählst du über die drei Punkte.','Choose which calendars appear with the three dots.']],
 shopping:['Eure gemeinsame Einkaufsliste, sortiert nach Laden und Kategorie.','Your shared shopping list, sorted by store and category.',['Tippe einen Artikel ein und füge ihn hinzu.','Type an item and add it.'],['Im Laden hilft dir „Einkauf starten“ mit einer großen, ruhigen Ansicht.','In the store, "Start Shopping" gives you a large, calm view.'],['Ziehe Artikel am Griff in einen anderen Supermarkt.','Drag items by the handle to another supermarket.']],
 meals:['Hier plant ihr, was es wann zu essen gibt.','Plan here what you eat and when.',['Tippe auf ein freies Feld, um ein Gericht einzutragen.','Tap an empty slot to add a dish.'],['„Woche vorschlagen“ füllt die Woche aus euren Rezepten.','"Suggest Week" fills the week from your recipes.'],['Fehlende Zutaten setzt du mit einem Tipp auf die Einkaufsliste.','Put missing ingredients on the shopping list with one tap.']],
 recipes:['Eure Rezeptsammlung mit Zutaten und Portionen.','Your recipe collection with ingredients and servings.',['Lege Rezepte an oder importiere sie aus Datei, Text oder Website.','Add recipes or import them from a file, text or website.'],['Im Rezept passt du die Portionen an, die Mengen rechnen mit.','Adjust the servings in a recipe and the amounts follow.'],['Der Stern merkt sich deine Favoriten.','The star remembers your favourites.']],
 pantry:['Behalte im Blick, was noch da ist und was bald abläuft.','Keep an eye on what is left and what expires soon.',['Trage Bestand und Einkaufsgrenze ein.','Enter the stock and a reorder threshold.'],['„Verbrauch“ zieht ab, was du genommen hast.','"Consume" subtracts what you used.'],['Weitere Aktionen findest du hinter den drei Punkten.','More actions are behind the three dots.']],
 maintenance:['Wiederkehrende Wartungen und Fristen rund ums Zuhause.','Recurring maintenance and deadlines around the home.',['Lege eine Wartung mit Abstand und nächstem Termin an.','Add an entry with its interval and next date.'],['Nach „Erledigt“ rechnet Alltagshub den nächsten Termin aus.','After "Complete", Alltagshub works out the next date.'],['Die Historie zeigt, wann zuletzt etwas gemacht wurde.','The history shows when something was last done.']],
 inventory:['Geräte, Möbel und Belege mit ihren Garantien.','Devices, furniture and receipts with their warranties.',['Lege Gegenstände mit Kaufdatum und Garantie an.','Add items with purchase date and warranty.'],['Verknüpfe eine Wartung, wenn ein Gerät Pflege braucht.','Link maintenance when a device needs care.']],
 projects:['Größere Vorhaben, aufgeteilt in kleine Aufgaben.','Bigger plans, split into small tasks.',['Lege ein Projekt mit seiner ersten Aufgabe an.','Create a project with its first task.'],['Der Balken zeigt, wie weit ihr seid.','The bar shows how far you are.']],
 vehicles:['Tankungen, Verbrauch und Wartung für eure Fahrzeuge.','Fuel ups, consumption and maintenance for your vehicles.',['Lege zuerst ein Fahrzeug an.','Add a vehicle first.'],['Trage jede Tankung ein, dann stimmt der Verbrauch.','Record every fuel up so the consumption is right.'],['Alltagshub erinnert dich an fällige Wartungen.','Alltagshub reminds you when maintenance is due.']],
 medicine:['Erinnert an Medikamente und zeigt, wer sie wann gegeben hat.','Reminds you of medicines and shows who gave them and when.',['Hake eine Einnahme mit „Genommen“ ab.','Tick off a dose with "Taken".'],['Bei Bedarf siehst du, wann es zuletzt etwas gab.','For medicines taken when needed you see when the last one was.'],['Nur die Person selbst, wer es angelegt hat und wer sich mit kümmert, sieht ein Medikament.','Only the person, whoever added it and those who help can see a medicine.']],
 pets:['Alles rund um eure Tiere, für den ganzen Haushalt sichtbar.','Everything about your pets, visible to the whole household.',['Hake Futter und Gassi ab, dann füttert niemand doppelt.','Tick off food and walks, then nobody feeds twice.'],['Bei einer Hündin zählt „Läufigkeit“ die Tage und erinnert alle an die Leine.','For a female dog, "Heat Cycle" counts the days and reminds everybody of the lead.'],['Hinter den drei Punkten findest du feste Zeiten, Erinnerungen und die Karte für die Betreuung.','Behind the three dots you find fixed times, reminders and the card for the sitter.']],
 timetable:['Wer hat wann Schule, was fällt aus und was muss mit?','Who has school when, what is cancelled and what has to be packed?',['Tippe auf eine Stunde, wenn sie ausfällt oder anders ist.','Tap a lesson when it is cancelled or different.'],['„Stunden eintragen“ hinter den drei Punkten füllt die ganze Woche: Fach wählen, Stunden antippen.','"Fill in the lessons" behind the three dots fills the whole week: choose a subject, tap the lessons.'],['Unter „Angaben, Sichtbarkeit und Erinnerungen“ legst du fest, wer den Plan sieht und wer am Abend vorher Bescheid bekommt.','Under "Details, Visibility and Reminders" you set who sees the plan and who is told the evening before.']],
 kitty:['Wer hat was bezahlt, und wer schuldet wem wie viel?','Who paid for what, and who owes whom how much?',['„Ich habe für alle bezahlt“: Betrag eintragen, fertig.','"I paid for everyone": enter the amount, done.'],['Nach dem Einkauf kommt der Kassenbon mit einem Schalter direkt in die Kasse.','After shopping, one switch puts the receipt straight into the kitty.'],['Miete und Strom legst du unter „Feste Kosten“ einmal an.','Add rent and power once under "Fixed Costs".']],
 booking:['Was ist gerade frei, und wer braucht es wann?','What is free right now, and who needs it when?',['„Jetzt 1 Std.“ belegt sofort, „Zeit wählen“ für später.','"Now 1 h" books at once, "Choose a Time" is for later.'],['Der Balken zeigt den ganzen Tag, die Linie ist jetzt.','The bar shows the whole day, the line is now.'],['Bist du früher fertig, tippe auf „Fertig“.','If you finish early, tap "Done".']],
 polls:['Stellt eine Frage, und alle stimmen ab.','Ask a question and everybody votes.',['Tippe auf eine Antwort. Noch ein Tipp nimmt sie zurück.','Tap an answer. Another tap takes it back.'],['Geheime Abstimmungen zeigen nur das Ergebnis.','Secret polls only show the result.'],['Am Wanddisplay könnt ihr auch abstimmen.','You can vote on the wall display, too.']],
 board:['Hausregeln, WLAN, Kontakte und Zählerstände an einem Ort.','House rules, Wi-Fi, contacts and meter readings in one place.',['Hefte wichtige Zettel oben an. Sie stehen dann auch am Wanddisplay.','Pin important notes to the top. They also show on the wall display.'],['Das WLAN-Passwort erscheint erst nach einem Tipp.','The Wi-Fi password only appears after a tap.'],['Unter „Zählerstände“ siehst du den Verbrauch pro Tag.','"Meters" shows how much you use per day.']],
 trips:['Wohin geht es, wer kommt mit und was muss in den Koffer?','Where to, who comes along and what has to be packed?',['Sag kurz, was ihr vorhabt. Die Packliste entsteht dann für jede Person von selbst.','Say what you are up to. The packing list then builds itself for every person.'],['Unter „Vorbereitung“ und „Abfahrt“ steht, was zu Hause zu tun ist.','"Preparation" and "Leaving" show what has to be done at home.'],['Die fertige Liste kannst du für die nächste Reise wieder verwenden.','You can use the finished list again for the next trip.']],
 vitals:['Blutzucker, Blutdruck und Puls, privat für jede Person.','Blood sugar, blood pressure and pulse, private for each person.',['Trag einen Wert ein. Ist er zu niedrig oder zu hoch, steht sofort da, was zu tun ist.','Enter a value. If it is too low or too high, you see at once what to do.'],['Im Tagesplan steht, wann du misst, isst oder Insulin nimmst.','The plan shows when to measure, eat or take insulin.'],['Unter „Verlauf“ findest du Diagramme und einen Bericht für die Praxis.','"History" has charts and a report for the practice.']],
 moves:['Einzug und Auszug in einem Schritt.','Moving in and moving out in one step.',['Beim Auszug übergibst du Aufgaben, klärst die Kasse und beendest den Zugang.','When someone moves out you hand over tasks, settle the kitty and end the access.'],['Kautionen sehen nur Admins und die Person selbst.','Only administrators and the person see a deposit.']],
 homeoffice:['Wer arbeitet an welchem Tag zu Hause? Alltagshub verteilt die Aufgaben danach.','Who works from home on which day? Alltagshub shares out the tasks accordingly.',['Tippe auf einen Tag, um ihn an- oder abzuwählen. Das gilt nur für diese Woche.','Tap a day to switch it on or off. This only counts for that week.'],['Unter „Feste Tage“ legst du fest, ob es immer gleich ist oder jede Woche neu.','Under "Usual Days" you set whether it is always the same or new every week.'],['„Zuerst ins Homeoffice“ sind Aufgaben wie die Wäsche: Sie gehen an die Person, die zu Hause ist.','"First to Whoever Is at Home" are tasks like the laundry: they go to the person who is at home.']],
 cycle:['Halte fest, wann deine Periode ist und wie es dir geht.','Note when your period is and how you feel.',['Tippe einen Tag an und trage ein, was passt.','Tap a day and enter what fits.'],['Unter „Auswertung“ siehst du, an welchen Tagen es dir wie geht.','"Evaluation" shows how you feel on which days.'],['Nur du siehst das Tagebuch. Über die drei Punkte teilst du einzelne Teile.','Only you see the diary. Use the three dots to share single parts.']],
 todos:['Deine eigenen Listen, zum Beispiel für die Arbeit.','Your own lists, for example for work.',['Schreib auf, was zu tun ist, und wähle bei Bedarf einen Tag.','Write down what needs doing and pick a day if you like.'],['„Heute“ sammelt alles, was fällig oder wichtig ist.','"Today" collects everything that is due or important.'],['Diese Listen zählen nicht als Haushaltsaufgaben.','These lists do not count as household tasks.']],
 messages:['Schreibt euch kurz, was wichtig ist, im Haushalt und mit verbundenen Haushalten.','Write to each other about what matters, at home and with connected households.',['„Alle zu Hause“ erreicht jede Person im Haushalt.','"Everyone at home" reaches every person in the household.'],['Tippe auf eine Nachricht, um zu antworten oder zu reagieren.','Tap a message to reply or react.'],['Der Verlauf wird nach 90 Tagen gelöscht, auf Wunsch früher.','The history is deleted after 90 days, or earlier if you like.']],
 connected:['Zwei Alltagshubs, die nur teilen, was ihr freigebt.','Two Alltagshubs that only share what you release.',['Verbinde einen anderen Haushalt mit einer Einladung.','Connect another household with an invitation.'],['Unter „Das teilst du“ legst du fest, wer was sieht.','Under "What You Share" you decide who sees what.'],['Pausieren und Trennen geht jederzeit.','You can pause or disconnect at any time.']],
 finance:['Einnahmen, Ausgaben und Ziele in eurem Finanzbuch.','Income, expenses and goals in your finance book.',['Trage Buchungen einzeln ein oder importiere einen Kontoauszug.','Add entries one by one or import a bank statement.'],['Budgets und Fixkosten zeigen, was am Monatsende bleibt.','Budgets and fixed costs show what is left at the end of the month.'],['Nur berechtigte Personen sehen ein Buch.','Only authorized people can see a book.']],
 family:['Schule, Termine und Notizen für jedes Familienmitglied.','School, appointments and notes for every family member.',['Lege für jede Person ein Profil an.','Create a profile for each person.'],['Du entscheidest, wer ein Profil sehen darf.','You decide who can see a profile.'],['Gemeinsame Ziele und Aktivitäten stehen ganz oben.','Shared goals and activities are at the top.']],
 'people-view':['Wer wohnt hier, und wie viel Zeit hat jede Person?','Who lives here, and how much time does each person have?',['Der Balken zeigt, wie viel diese Woche geplant ist.','The bar shows how much is planned this week.'],['Tage und Zeitbudget steuern die faire Verteilung.','Days and time budget control the fair distribution.']],
 challenges:['Euer Fortschritt und eure gemeinsamen Missionen.','Your progress and your shared missions.',['Erledigte Aufgaben bringen Hubits und damit dein Alltagslevel.','Completed tasks earn Hubits and raise your everyday level.'],['Eine Mission ist ein Ziel für einen Zeitraum, allein oder zusammen.','A mission is a goal for a period, alone or together.']],
 rewards:['Hier tauscht ihr Punkte gegen eure eigenen Belohnungen.','Exchange points for your own rewards here.',['Lege eine Belohnung mit Punktepreis an.','Add a reward with its price in points.'],['Erwachsene bestätigen, wenn ein Kind etwas einlösen möchte.','Adults confirm when a child wants to redeem something.']],
 stats:['Wie viel Zeit steckt im Haushalt, und wer macht was?','How much time goes into the household, and who does what?',['Wähle oben den Zeitraum.','Choose the period at the top.'],['Ist-Zeiten erscheinen, wenn ihr sie beim Abhaken eintragt.','Actual times appear when you enter them on completion.']],
 search:['Finde Aufgaben, Rezepte, Artikel und mehr an einem Ort.','Find tasks, recipes, items and more in one place.',['Gib mindestens zwei Zeichen ein.','Enter at least two characters.'],['Mit „Bereich“ grenzt du die Treffer ein.','Use "Area" to narrow the results.']],
 notifications:['Hinweise, Erinnerungen und gemeinsame Timer.','Notices, reminders and shared timers.',['Lege eine Erinnerung mit Datum und Wiederholung an.','Add a reminder with date and repeat.'],['Der Filter zeigt nur einen Bereich.','The filter shows one area only.']],
 settings:['Hier stellst du ein, was euer Haushalt nutzt und wer was darf.','Set what your household uses and who can do what.',['Unter „Allgemein“ schaltest du Bereiche ein und aus.','Turn areas on and off under "General".'],['Änderungen gelten erst nach dem Speichern.','Changes apply only after saving.'],['Unter „Zugriff“ legst du fest, wer welche Bereiche sieht.','Under "Access" you set who sees which area.']]
};

const key=p=>'alltagshub:first-steps:v1:'+(p.hass?.user?.id||'');
function read(p){try{const v=JSON.parse(p.ownerDocument.defaultView.localStorage.getItem(key(p))||'null');return v&&typeof v==='object'?v:{}}catch{return {}}}
function write(p,change){const next={...read(p),...change};try{p.ownerDocument.defaultView.localStorage.setItem(key(p),JSON.stringify(next))}catch{}return next}
export function startFirstSteps(p,{kids,all=false}={}){write(p,{on:true,open:true,all,...(kids===undefined?{}:{kids})})}
// Only the first few count. A long list of duties right after the setup puts people off, the rest is there when they want it.
const MUST=5;
export function firstSteps(p){
 const state=read(p),seen=state.seen||{};let left=MUST;
 return FIRST_STEPS.filter(x=>x.enabled(p)).map(x=>{const must=(x.must==='kids'?state.kids===true:x.must)&&left>0;if(must)left--;return {...x,must,ready:!!seen[x.id]||(typeof x.done==='function'&&!!x.done(p.data||{}))}});
}
export const firstStepsActive=p=>read(p).on===true;

function el(p,tag,text,cls){const n=p.ownerDocument.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
function button(p,text,fn,cls=''){const b=el(p,'button',text,cls);b.type='button';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();fn(b)});return b}
const NEEDS_ME=['reward','mission'];
const whyStep=(p,t,step)=>NEEDS_ME.includes(step.id)&&!p.data?.self_person?t('Verknüpfe zuerst dein Konto mit einer Person.','Link your account with a person first.'):step.dde?t(step.dde,step.den):'';
function openStep(p,step){
 if(p.busy||p.activeDialog)return;
 // Steps the data can prove stay open until the entry really exists.
 // The view of a child counts once an account really has it, see installFirstSteps.
 if(step.id!=='child'&&(typeof step.done!=='function'||step.done(p.data||{})===null))write(p,{seen:{...(read(p).seen||{}),[step.id]:true}});
 // Points belong to a person. Without a link to one, that comes first.
 if(NEEDS_ME.includes(step.id)&&!p.data?.self_person)step={...step,route:'people-view',focus:'[data-action="edit-people"],.page-actions button'};
 if(step.info==='others'){p.render();openOthers(p);return}
 const nav=[...p.shadowRoot.querySelectorAll('nav [data-action],.header-more-menu [data-action]')].find(b=>b.dataset.action===step.route&&!b.disabled);
 if(step.id==='child'){showSettingsGroup(p,'access');p.settingsReturnTab='dashboard';p.openSettings?.('edit-general')}
 else if(step.route!==p.tab){if(nav)nav.click();else return}else p.render();
 let tries=0;const find=()=>{
  if(p.tab!==step.route||!step.focus)return;
  const all=[...p.shadowRoot.querySelectorAll(step.focus)].filter(x=>!x.disabled);let target=all.find(x=>x.getClientRects().length);
  // Some buttons live in the menu of the page. It opens, so that the button is in sight.
  if(!target&&tries>4&&!p.busy)for(const x of all){const menu=x.closest('details:not([open])');if(menu){menu.open=true;if(x.getClientRects().length){target=x;break}menu.open=false}}
  if(!target||p.busy){if(tries++<40)p.ownerDocument.defaultView.setTimeout(find,100);return}
  target.scrollIntoView({block:'center',behavior:'instant'});target.focus({preventScroll:true});target.classList.add('first-step-target');
  // What is still loading draws the page again. The place stays marked.
  if(tries<60)p.ownerDocument.defaultView.setTimeout(()=>{if(!target.isConnected&&p.tab===step.route&&!p.activeDialog&&!p.shadowRoot.activeElement?.matches('input,textarea,select')){tries=Math.max(tries,20);find()}},400);
 };find();
}
// How the other people get in. Alltagshub has no accounts of its own, so this is said once, plainly.
const OTHERS=[['Lege in Home Assistant unter „Einstellungen → Personen“ für jede Person einen Zugang an.','In Home Assistant, create an account for every person under "Settings → People".'],['Die Person öffnet die Home Assistant App auf dem Handy, meldet sich an und tippt im Menü auf „Alltagshub“.','They open the Home Assistant app on their phone, sign in and tap "Alltagshub" in the menu.'],['Alltagshub erkennt, wer sich anmeldet, und zeigt sofort die eigenen Aufgaben.','Alltagshub recognises who signs in and shows them their own tasks right away.'],['Was jemand sehen und ändern darf, legst du unter „Einstellungen → Zugriff“ fest.','What someone may see and change is up to you under "Settings → Access".']];
function openOthers(p){
 const t=p.firstStepsText,d=el(p,'dialog',null,'page-help');p.shadowRoot.querySelector('.page-help')?.remove();
 d.setAttribute('aria-labelledby','page-help-title');const h=el(p,'h2',t('So kommen die anderen dazu','How the Others Join'));h.id='page-help-title';h.tabIndex=-1;
 const list=el(p,'ul');for(const x of OTHERS)list.append(el(p,'li',t(...x)));
 const close=()=>{if(d.open)d.close();d.remove();p.shadowRoot.querySelector('[data-first-step=others]')?.focus({preventScroll:true})},foot=el(p,'div',null,'page-help-foot');foot.append(button(p,t('Verstanden','Got It'),close,'active'));
 d.append(el(p,'style',CSS),h,list,foot);d.addEventListener('cancel',e=>{e.preventDefault();close()});d.addEventListener('keydown',e=>e.stopPropagation());d.addEventListener('click',e=>{if(e.target===d)close();e.stopPropagation()});
 p.shadowRoot.append(d);d.showModal();h.focus({preventScroll:true});
}
function stepRow(p,t,step){
 const b=button(p,'',()=>openStep(p,step),'first-step');b.dataset.firstStep=step.id;b.dataset.ready=String(step.ready);
 const mark=el(p,'span',step.ready?'✓':'','first-step-mark');mark.setAttribute('aria-hidden','true');
 const copy=el(p,'span',null,'first-step-copy');copy.append(el(p,'strong',t(step.de,step.en)));{const text=whyStep(p,t,step);if(text)copy.append(el(p,'small',text))}
 b.append(mark,copy);
 if(step.ready){const done=el(p,'span',t('Erledigt','Completed'),'visually-hidden');b.append(done)}
 return b;
}
// One thing at a time: the next step with its button, everything else behind one line. Once the steps are done the card
// is gone. The help menu brings it back with what else there is.
function firstStepsCard(p,t){
 const main=p.shadowRoot.querySelector('main');if(!main||main.querySelector('.first-steps'))return;
 const steps=firstSteps(p),must=steps.filter(x=>x.must),next=must.find(x=>!x.ready),state=read(p),rest=steps.filter(x=>x!==next);
 if(!next&&!state.all)return;
 const card=el(p,'section',null,'first-steps');
 if(next){
  const head=el(p,'div',null,'first-steps-head'),copy=el(p,'div',null,'first-step-copy'),go=button(p,t('Öffnen','Open'),()=>openStep(p,next),'active');
  copy.append(el(p,'small',t('Noch offen','Still open')+': '+must.filter(x=>!x.ready).length),el(p,'h2',t(next.de,next.en)));{const text=whyStep(p,t,next);if(text)copy.append(el(p,'p',text))}
  go.dataset.firstStep=next.id;go.setAttribute('aria-label',t('Öffnen','Open')+': '+t(next.de,next.en));head.append(copy,go);card.append(head);
 }
 const all=el(p,'details');all.className='first-steps-all';all.open=state.all===true;all.append(el(p,'summary',t('Weitere Möglichkeiten','More to Explore')));
 all.addEventListener('toggle',()=>{if(all.isConnected&&read(p).all!==all.open)write(p,{all:all.open})});
 // By area, in the order of the menu. What is done comes last, in one group of its own.
 const part=(name,rows)=>{if(!rows.length)return;const box=el(p,'div',null,'first-steps-part'),inner=el(p,'div',null,'first-steps-list');box.append(el(p,'h3',name));for(const step of rows)inner.append(stepRow(p,t,step));box.append(inner);all.append(box)};
 for(const cluster of CLUSTERS)part(t(cluster[1],cluster[2]),rest.filter(x=>!x.ready&&clusterOf(x.route)===cluster));
 part(t('Schon erledigt','Already Done'),rest.filter(x=>x.ready));
 const foot=el(p,'div',null,'first-steps-foot');
 if(p.openAlltagshubTour)foot.append(button(p,t('Rundgang starten','Start the Tour'),()=>p.openAlltagshubTour(),'first-steps-quiet'));
 const hide=button(p,next?t('Ausblenden','Hide'):t('Fertig','Done'),()=>{write(p,{on:false,all:false});p.render();p.shadowRoot.querySelector('.header-more>summary')?.focus({preventScroll:true})},'first-steps-quiet');hide.dataset.firstStepsHide='';foot.append(hide);
 all.append(foot);card.append(all);
 const anchor=main.querySelector('.workspace-greeting,.pageintro');if(anchor)(anchor.parentElement===main?anchor:anchor.closest('main>*')||anchor).after(card);else main.prepend(card);
}

// The first visit of everybody who did not do the setup: what is here for them, in three taps.
const helloKey=p=>'alltagshub:hello:v1:'+(p.hass?.user?.id||'');
function helloDone(p){try{return p.ownerDocument.defaultView.localStorage.getItem(helloKey(p))==='1'}catch{return true}}
/** The hello offers the tour itself, so the start page does not invite to it a second time. */
export const helloKnown=p=>p.data?.preferences?.welcome===true&&!p.data.access?.restricted;
function helloCard(p,t){
 const main=p.shadowRoot.querySelector('main');if(!main||main.querySelector('.first-steps'))return;
 const card=el(p,'section',null,'first-steps hello-card'),head=el(p,'div',null,'first-steps-head'),d=p.data,mine=(d.rows||[]).filter(r=>r.person===d.self_person&&!r.done&&r.date===d.today).length;
 head.append(el(p,'h2',t('Schön, dass du da bist','Good to have you here')));card.append(head,el(p,'p',t('Alltagshub hält zusammen, was bei euch ansteht. Das ist für dich da:','Alltagshub keeps together what is going on at home. This is here for you:')));
 const list=el(p,'div',null,'first-steps-list'),rows=[...(d.self_person?[['my-tasks',t('Deine Aufgaben','Your Tasks'),mine?t('Heute offen: ','Open today: ')+mine:t('Heute ist nichts mehr offen.','Nothing is open for today.')]]:[]),...(on(p,'shopping_enabled')?[['shopping',t('Einkaufsliste','Shopping List'),t('Was du einträgst, sehen alle sofort.','Everyone sees at once what you add.')]]:[]),['week',t('Kalender','Calendar'),t('Aufgaben, Termine und Essen der Woche.','Tasks, events and meals of the week.')]];
 for(const [route,title,text] of rows){const b=button(p,'',()=>openStep(p,{route,done:()=>false,focus:''}),'first-step');b.dataset.hello=route;const mark=el(p,'span',null,'first-step-mark hello-mark'),copy=el(p,'span',null,'first-step-copy');mark.setAttribute('aria-hidden','true');mark.append(navIconSvg(p.ownerDocument,route));copy.append(el(p,'strong',title),el(p,'small',text));b.append(mark,copy);list.append(b)}
 const foot=el(p,'div',null,'first-steps-foot'),ok=button(p,t('Verstanden','Got It'),()=>{try{p.ownerDocument.defaultView.localStorage.setItem(helloKey(p),'1')}catch{}p.render()},'active');ok.dataset.helloDone='';foot.append(ok);
 if(p.openAlltagshubTour)foot.append(button(p,t('Kurzer Rundgang','Short Tour'),()=>p.openAlltagshubTour()));
 card.append(list,foot);const anchor=main.querySelector('.workspace-greeting,.pageintro');if(anchor)(anchor.parentElement===main?anchor:anchor.closest('main>*')||anchor).after(card);else main.prepend(card);
}

export function pageHelpFor(tab){return PAGE_HELP[tab]||null}
export function openPageHelp(p,t,{title='',tour=null}={}){
 const help=pageHelpFor(p.tab);if(!help||p.activeDialog)return;
 p.shadowRoot.querySelector('.page-help')?.remove();
 const back=p.shadowRoot.activeElement,d=el(p,'dialog',null,'page-help'),[de,en,...points]=help;
 d.setAttribute('aria-labelledby','page-help-title');
 const h=el(p,'h2',title||t('Diese Seite','This Page'));h.id='page-help-title';h.tabIndex=-1;
 const list=el(p,'ul');for(const point of points)list.append(el(p,'li',t(...point)));
 const foot=el(p,'div',null,'page-help-foot');
 const close=()=>{if(d.open)d.close();d.remove();(back?.isConnected?back:p.shadowRoot.querySelector('.header-more>summary'))?.focus({preventScroll:true})};
 foot.append(button(p,t('Verstanden','Got It'),close,'active'));
 if(tour)foot.append(button(p,t('Mit Rundgang üben','Practice with a Tour'),()=>{close();tour()},'page-help-quiet'));
 const style=el(p,'style',CSS);
 d.append(style,el(p,'small',t('Kurz erklärt','In short'),'page-help-eyebrow'),h,el(p,'p',t(de,en)),list,foot);
 d.addEventListener('cancel',e=>{e.preventDefault();close()});d.addEventListener('keydown',e=>e.stopPropagation());d.addEventListener('click',e=>{if(e.target===d)close();e.stopPropagation()});
 p.shadowRoot.append(d);d.showModal();h.focus({preventScroll:true});
}
const CSS=`
:host main .first-steps:not(#x#y){display:grid;gap:12px;margin:0 0 16px;padding:18px;border:1px solid var(--line);border-radius:20px;background:var(--surface)}
:host main .first-steps-head:not(#x#y){display:flex;align-items:center;justify-content:space-between;gap:12px}
:host main .first-steps h2:not(#x#y){margin:0;font-size:20px;line-height:1.25}
:host main .first-steps-head>small:not(#x#y){flex:none;font-size:15px;font-weight:600;color:var(--muted);font-variant-numeric:tabular-nums}
:host main .first-steps>p:not(#x#y){margin:0;color:var(--muted);font-size:15px;line-height:1.5}
:host main .first-steps-head p:not(#x#y){margin:0;font-size:14px;line-height:1.4;color:var(--muted)}
:host main .first-steps-head>button:not(#x#y){flex:none;min-height:44px;padding:8px 18px;border-radius:999px;font-size:15px;font-weight:600}
:host main .first-steps-list:not(#x#y){display:grid;gap:8px}
:host main .first-step:not(#x#y#z){display:grid!important;grid-template-columns:28px minmax(0,1fr) auto;align-items:center;gap:12px;width:100%;min-height:60px;height:auto;padding:10px 14px!important;border:1px solid var(--line)!important;border-radius:14px!important;background:var(--surface)!important;color:var(--ink)!important;text-align:start;white-space:normal;font:inherit}
:host main .first-step:hover:not(#x#y#z){background:var(--tonal)!important}
:host main .first-step-mark:not(#x#y){display:grid;place-items:center;width:26px;height:26px;border:2px solid var(--btn-line);border-radius:50%;font-size:14px;font-weight:700}
:host main .first-step[data-ready="true"] .first-step-mark:not(#x#y){border-color:var(--accent);background:var(--accent);color:var(--onaccent,#fff)}
:host main .hello-mark:not(#x#y){border:0;color:var(--accent)}
:host main .hello-mark svg{width:24px;height:24px}
:host main .first-step-copy:not(#x#y){display:grid;gap:2px;min-width:0}
:host main .first-step-copy strong:not(#x#y){font-size:15px;font-weight:600;line-height:1.3;overflow-wrap:anywhere}
:host main .first-step-copy small:not(#x#y){font-size:13px;line-height:1.4;color:var(--muted)}
:host main .first-step-tag:not(#x#y){font-size:12px;font-weight:600;color:var(--muted)}
:host main .first-steps-all:not(#x#y){margin:0;padding:0;border:0;background:none}
:host main .first-steps-all>summary:not(#x#y){min-height:44px;font-size:14px;font-weight:600}
:host main .first-steps-part:not(#x#y){display:grid;gap:8px;margin:0 0 16px}
:host main .first-steps-part>h3:not(#x#y){margin:4px 0 0;font-size:15px}
:host main .first-steps-all>.first-step:not(#x#y#z){margin-bottom:8px}
:host main .first-steps-foot:not(#x#y){display:flex;flex-wrap:wrap;gap:8px}
:host main .first-steps-foot button:not(#x#y){min-height:44px;padding:8px 16px;border-radius:999px;font-size:14px;font-weight:600}
:host main .first-steps-quiet:not(#x#y#z){border-color:transparent!important;background:none!important;color:var(--muted)!important}
:host .visually-hidden:not(#x){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.page-help{box-sizing:border-box;width:min(440px,calc(100% - 24px));max-width:none;max-height:calc(100% - 24px);margin:auto;padding:22px;border:1px solid var(--line);border-radius:22px;background:var(--surface);color:var(--ink);font:inherit;overflow:auto;box-shadow:0 16px 48px #0004}
.page-help::backdrop{background:rgba(12,21,30,.5)}
.page-help-eyebrow{color:var(--muted);font-weight:600;font-size:13px}
.page-help h2{margin:2px 0 8px;font-size:22px;line-height:1.25}.page-help h2:focus{outline:none!important}
.page-help p{margin:0;font-size:16px;line-height:1.5}
.page-help ul{display:grid;gap:10px;margin:16px 0 20px;padding:0;list-style:none}
.page-help li{position:relative;padding-inline-start:26px;font-size:15px;line-height:1.45}
.page-help li::before{content:"";position:absolute;inset-inline-start:4px;top:.5em;width:9px;height:9px;border-radius:50%;background:var(--accent)}
.page-help-foot{display:grid;gap:8px}
:host .page-help-foot button:not(#x#y#z){min-height:48px;border-radius:999px!important;font-size:16px;font-weight:600}
:host .page-help-quiet:not(#x#y#z){border-color:transparent!important;background:none!important;color:var(--muted)!important}
@media(max-width:600px){.page-help{margin:auto auto 0;width:100%;border-radius:22px 22px 0 0;border-width:1px 0 0;padding-bottom:calc(22px + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))}}
`;
export function installFirstSteps(Panel,lang){
 const users=Panel.prototype.accessAdminLoad;
 if(users)Panel.prototype.accessAdminLoad=async function(...a){const out=await users.apply(this,a);if(this.accessAdmin?.profiles?.some(x=>x.role==='child')&&!read(this).seen?.child)write(this,{seen:{...(read(this).seen||{}),child:true}});return out};
 const t=(de,en)=>lang==='de'?de:en,render=Panel.prototype.render;Panel.prototype.firstStepsText=t;
 Panel.prototype.render=function(...args){
  this.shadowRoot?.querySelector('.page-help')?.remove();
  const out=render.apply(this,args);
  if(this.tab!=='dashboard'||!this.data||this.demoActive||this.wallMode||this.activeDialog||this.accessGate||this.data.access?.restricted)return out;
  // An administrator who did the setup on another device gets the short hello here, not nothing.
  const steps=!!this.hass?.user?.is_admin&&'on' in read(this);if(steps?!firstStepsActive(this):this.data.preferences?.welcome!==true||helloDone(this))return out;
  (steps?firstStepsCard:helloCard)(this,t);
  if(this.shadowRoot.querySelector('.first-steps')&&!this.shadowRoot.querySelector('style[data-first-steps]')){const s=el(this,'style',CSS);s.dataset.firstSteps='';this.shadowRoot.append(s)}
  return out;
 };
}

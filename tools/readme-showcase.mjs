// Builds the marketing images for README and Marketplace in the style of the banner.
// Input: fixture screenshots from `ALLTAGSHUB_CAPTURE=1 node --test tests/browser.test.mjs`
// (fictional data only). Output: assets/readme/showcase-<key>-<lang>.jpg, 1280×720 @2x.
// Usage: PLAYWRIGHT_BROWSERS_PATH=... node tools/readme-showcase.mjs
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';

const root=new URL('../',import.meta.url);
const shots=new URL('assets/screenshots/',root);
const out=new URL('assets/readme/',root);
const img=async name=>'data:image/png;base64,'+(await readFile(new URL(name,shots))).toString('base64');

const COPY={
 today:{de:['Der ganze Haushalt auf einen Blick','Aufgaben, Termine, Essen und Einkauf auf einer Seite. Abhaken direkt auf der Startseite.',['Heute','Fair verteilt']],
        en:['Your Whole Household at a Glance','Tasks, appointments, meals and shopping on one page. Tick things off right on the start page.',['Today','Shared Fairly']]},
 start:{de:['Ein paar Fragen, und es passt','Allein, zu zweit, mit Familie oder in der WG: Alltagshub schaltet ein, was zu euch passt, und lässt den Rest aus.',['Kurze Fragen','Erste Schritte','Eigenes Tempo']],
        en:['A Few Questions, and It Fits','Alone, as a couple, with family or in a shared flat: Alltagshub switches on what fits and leaves the rest off.',['Short Questions','First Steps','Your Own Pace']]},
 kids:{de:['Kinder suchen sich ihr Design aus','Sieben Welten für Jüngere, vier ruhigere für Teens. Ein Bild wächst mit jeder erledigten Aufgabe.',['11 Designs','Wächst mit','Ohne Druck']],
       en:['Kids Pick Their Own Design','Seven worlds for younger children, four calmer ones for teens. A picture grows with every finished task.',['11 Designs','Grows Along','No Pressure']]},
 wall:{de:['Das Familien-Display, das du schon hast','Ein altes Tablet an der Wand: Uhr, Wetter und der Tag von allen auf einer Seite, dazu ein Bild zur Jahreszeit. Ohne Abo.',['Alles auf einer Seite','Nur Kalender','Kindersperre']],
       en:['The Family Display You Already Own','An old tablet on the wall: clock, weather and everybody’s day on one page, with a picture for the season. No subscription.',['Everything on One Page','Calendar Only','Child Lock']]},
 kitchen:{de:['Vom Rezept auf die Einkaufsliste','Woche planen, Portionen umrechnen und fehlende Zutaten mit einem Tipp auf die gemeinsame Liste.',['Essensplan','Rezepte','Einkauf']],
          en:['From Recipe to Shopping List','Plan the week, scale servings and send missing ingredients to the shared list with one tap.',['Meal Plan','Recipes','Shopping']]},
 calendar:{de:['Ein Kalender für die ganze Familie','Eure HA-Kalender, Essensplan und Aufgaben, dazu Schulferien und Feiertage für alle 16 Bundesländer.',['Termine','Ferien','Feiertage']],
           en:['One Calendar for the Whole Family','Your HA calendars, meal plan and tasks in one week view, plus school holidays and public holidays.',['Appointments','Holidays','Meals']]},
 family:{de:['Kinder machen mit','Eigene Ansichten für Kinder und Teens, mit kleinen Schritten, Punkten und Zielen.',['Bildroutinen','Für Teens','Belohnungen']],
         en:['Kids Join In','Views for children and teens, with small steps, points and goals.',['Picture Routines','For Teens','Rewards']]},
 studio:{de:['Deine Startseite, dein Aufbau','Widgets in vier Größen, je Gerät ein eigenes Layout. Bearbeiten nur, wenn du willst.',['Widgets','Vorlagen','Je Gerät']],
         en:['Your Start Page, Your Layout','Widgets in four sizes, a layout per device. Editing only when you want it.',['Widgets','Templates','Per Device']]},
 shopping:{de:['Einkaufen ohne Zettel','Eine gemeinsame Liste nach Gängen sortiert, mit Einkaufsmodus für den Laden, offline nutzbar und mit Vorräten im Blick.',['Einkaufsliste','Vorräte','Offline']],
           en:['Shopping Without Paper Notes','One shared list sorted by aisle, with a shopping mode for the store, works offline and keeps the pantry in view.',['Shopping List','Pantry','Offline']]},
 progress:{de:['Jede kleine Aufgabe zählt','Hubits für erledigte Aufgaben und Missionen, ein Alltagslevel und gemeinsame Wochenziele. Belohnungspunkte löst ihr getrennt ein. Alles optional.',['Hubits','Missionen','Belohnungen']],
           en:['Every Little Task Counts','Hubits for finished tasks and missions, an everyday level and shared weekly goals. Reward points are spent separately. All optional.',['Hubits','Missions','Rewards']]},
 home:{de:['Haus und Wartung im Griff','Filter, Heizung und Rauchmelder rechtzeitig dran, Projekte mit Schritten und ein Inventar mit Garantien.',['Wartung','Projekte','Inventar']],
       en:['House and Upkeep Under Control','Filters, heating and smoke alarms on time, projects with steps and an inventory with warranties.',['Maintenance','Projects','Inventory']]},
 finance:{de:['Haushaltsgeld im Blick','Budgets, feste Kosten und Kontoauszüge als CSV oder CAMT. Privat für jede Person, ohne Bankdaten in der App.',['Budget','Kontoauszug','Privat']],
          en:['Household Money in View','Budgets, fixed costs and bank statements as CSV or CAMT. Private per person, no bank logins in the app.',['Budget','Statements','Private']]},
 design:{de:['Sieht aus, wie ihr wollt','Farben, Schrift und Hell oder Dunkel einstellen. Neun Sprachen, passend zu deinem Home Assistant.',['Design','Dunkelmodus','9 Sprachen']],
         en:['Looks the Way You Like','Pick colours, type and light or dark. Nine languages, following your Home Assistant.',['Design','Dark Mode','9 Languages']]},
 seasons:{de:['Feiert mit eurem Zuhause','Weihnachten, Silvester, Winter, Ostern, Sommer, Herbst und Halloween. Dezent, festlich oder verspielt, mit kleinen Animationen, die bei reduzierter Bewegung ruhig bleiben.',['7 Saisondesigns','Hell & Dunkel','Animation optional']],
          en:['Celebrate with Your Home','Christmas, New Year’s Eve, Winter, Easter, Summer, Autumn and Halloween. Subtle, festive or playful, with small animations that stay still with reduced motion.',['7 Seasonal Themes','Light & Dark','Optional Motion']]},
 tour:{de:['Einfach loslegen, Schritt für Schritt','Ein Rundgang zeigt dir die echte Oberfläche. Du übst mit einer Testaufgabe, eure Daten bleiben unverändert.',['Guided Tour','Üben ohne Risiko','Kindermission']],
       en:['Get Started, One Step at a Time','A guided tour shows you the real interface. Practice with a test task while your household data stays untouched.',['Guided Tour','Safe Practice','Kids Mission']]},
 ha:{de:['Gemacht für Home Assistant','Native To-do-Listen und Kalender, Aktionen, Ereignisse und Sprachbefehle über Assist.',['Assist','NFC','Automationen']],
     en:['Made for Home Assistant','Native to-do lists and calendars, actions, events and voice questions through Assist.',['Assist','NFC','Automations']]},
 room:{de:['Ein ruhiges Display am Bett','Kinder sehen, wann sie aufstehen dürfen. Großeltern sehen Uhr, Termine und Medikamente in großer Schrift und rufen die Familie mit einem Tipp.',['Aufsteh-Uhr','Große Schrift','Nachts dunkel']],
       en:['A Calm Display by the Bed','Children see when they may get up. Grandparents see clock, appointments and medicines in large type and call the family with one tap.',['Wake-Up Clock','Large Type','Dark at Night']]},
 school:{de:['Schule und Uni auf einer Seite','Stundenplan, Hausaufgaben, Klassenarbeiten mit Lernplan und Noten. Abends erinnert dich Alltagshub, was in die Tasche muss.',['Stundenplan','Lernplan','Noten']],
         en:['School and University on One Page','Timetable, homework, tests with a study plan and grades. In the evening Alltagshub reminds you what goes into the bag.',['Timetable','Study Plan','Grades']]},
 medicine:{de:['Medikamente gemeinsam im Blick','Alltagshub erinnert, zählt den Vorrat und zeigt, wer was wann gegeben hat. Ist es noch zu früh, fragt es nach.',['Erinnerung','Vorrat','Verlauf']],
           en:['Keep Track of Medicines Together','Alltagshub reminds you, counts the stock and shows who gave what and when. If it is still too early, it asks first.',['Reminders','Stock','History']]},
 flat:{de:['Zusammen wohnen, ohne Zettelkrieg','Wer schuldet wem wie viel, ist die Waschmaschine frei, und welches Sofa kaufen wir? Alles an einem Ort, für WGs und Paare.',['Kasse','Reservieren','Abstimmen']],
         en:['Living Together, Neatly Sorted','Who owes whom, is the washing machine free, and which sofa do we buy? All in one place, for flatmates and couples.',['Kitty','Booking','Polls']]},
 connected:{de:['Zwei Zuhause, ein Überblick','Seht, ob Oma ihre Medikamente genommen hat, und schreibt euch direkt. Jeder bestimmt selbst, was das andere Zuhause sieht.',['Verschlüsselt','Nachrichten','Betreuungsplan']],
          en:['Two Homes, One Overview','See whether Grandma has taken her medicine, and write to each other right there. Everyone decides what the other home sees.',['Encrypted','Messages','Care Plan']]},
 personal:{de:['Manches ist nur für dich','Eigene To-do-Listen und ein privates Zyklustagebuch. Du entscheidest für jede Person, was sie sehen darf.',['To-Dos','Zyklus','Privat']],
           en:['Some Things Are Just for You','Your own to-do lists and a private cycle diary. You decide for each person what they may see.',['To-Dos','Cycle','Private']]},
 pets:{de:['Wer hat Luna gefüttert?','Ein Tipp, und alle wissen Bescheid. Dazu Impfungen, Futtervorrat, Läufigkeit und eine Karte für die Betreuung.',['Futter & Gassi','Läufigkeit','Gesundheit']],
       en:['Who has fed Luna?','One tap and everybody knows. Plus vaccinations, food stock, heat cycle and a card for the sitter.',['Food & Walks','Heat Cycle','Health']]},
 prices:{de:['Sehen, was teurer wird','Bon fotografieren, kurz prüfen, fertig. Die Statistik zeigt, was ihr wo kauft und wie sich Preise ändern.',['Bon-Scan','Preisverlauf','Ausgaben']],
         en:['See What Gets More Expensive','Take a photo of the receipt, check it, done. The statistics show what you buy where and how prices change.',['Receipt Scan','Price History','Spending']]},
 units:{de:['Deine Währung, deine Einheiten','68 Währungen, dazu Kilometer und Liter oder Meilen und Gallonen. Alltagshub übernimmt, was in Home Assistant eingestellt ist.',['Franken bis Kronen','l/100 km','mpg']],
        en:['Your Currency, Your Units','68 currencies, plus kilometres and litres or miles and gallons. Alltagshub follows what is set in Home Assistant.',['Dollars to Kronor','Mpg','l/100 km']]},
 moving:{de:['Umziehen, ohne neu anzufangen','Personen, Aufgaben, Punkte und Belohnungen kommen aus deiner bisherigen Familien-App mit. Vorher siehst du alles in der Vorschau.',['Vorschau','Aufgaben','Punkte']],
         en:['Move In Without Starting Over','People, tasks, points and rewards come along from your current family app. A preview shows everything first.',['Preview','Tasks','Points']]},
 trips:{de:['Verreisen, ohne etwas zu vergessen','Die Packliste passt zu Reise, Wetter und Nächten. Dazu Route, Zwischenstopps, Zahlungen und eine Kasse zum Teilen.',['Packliste','Nächste Schritte','Route']],
        en:['Go Away Without Forgetting a Thing','The packing list fits the trip, the weather and the nights. Plus route, stopovers, payments and a kitty to share.',['Packing List','Next Steps','Route']]},
 year:{de:['Euer Jahr, erzählt von zu Hause','Zum Durchblättern und Mitraten: zwölf Monate, euer Lieblingsgericht und eine Karte zum Drucken. Nur aus euren eigenen Daten.',['Ab 30. Dezember','Jedes Jahr neu']],
       en:['Your Year, Told at Home','A story to browse and guess along: twelve months, your favourite dish and a card to print. Only from your own data.',['From 30 December','Every Year Again']]},
 // For posts about the recent versions, not used in the README because it ages.
 new:{de:['Neu für euren Alltag','Medikamente, Zyklustagebuch, eigene To‑dos, Preise im Verlauf und das Auto in eurer Währung. Alles optional, direkt in Home Assistant.',['Privat & lokal','9 Sprachen','Kostenlos']],
      en:['New for Your Everyday Life','Medicines, cycle diary, personal to‑dos, price history and your car in your own currency. All optional, right in Home Assistant.',['Private & Local','9 Languages','Free']]},
};

const CSS=`
*{box-sizing:border-box;margin:0}
body{width:1280px;height:720px;overflow:hidden;font-family:Inter,"Segoe UI",system-ui,sans-serif;background:#f2efe8;color:#2b2620}
.slide{position:relative;width:1280px;height:720px;display:grid;grid-template-columns:470px 1fr;align-items:center;padding:0 0 0 72px}
.copy{display:grid;gap:22px;z-index:2;padding-inline-end:28px}
.logo{display:flex;align-items:center;gap:12px;font-weight:700;font-size:20px;color:#5d4a2c}
.logo i{width:40px;height:40px;border-radius:11px;background:#155e52;display:grid;place-items:center}
.logo svg{width:26px;height:26px}
h1{text-wrap:balance;font-size:48px;line-height:1.06;letter-spacing:-.02em;font-weight:800}
p{font-size:21px;line-height:1.45;color:#6b6157}
.chips{display:flex;flex-wrap:wrap;gap:10px}
.chips span{padding:9px 18px;border-radius:999px;border:1.5px solid #ddd5c6;background:#fbf9f4;color:#7a5a1e;font-weight:700;font-size:17px}
.stage{position:relative;height:720px}
.phone{position:absolute;width:258px;height:540px;border-radius:40px;background:#fbf9f4;padding:9px;box-shadow:0 30px 60px -20px rgba(60,45,20,.35),0 0 0 1px rgba(0,0,0,.06)}
.phone>div{width:100%;height:100%;border-radius:32px;overflow:hidden;background:#eeebe2}
.phone img{width:100%;display:block}
.laptop{position:absolute;border-radius:16px;background:#fff;box-shadow:0 30px 70px -24px rgba(60,45,20,.38),0 0 0 1px rgba(0,0,0,.07);overflow:hidden}
.laptop .bar{height:30px;background:#ece7dd;display:flex;align-items:center;gap:7px;padding:0 14px}
.laptop .bar i{width:11px;height:11px;border-radius:50%;background:#d6cdbd}
.laptop img{display:block;width:100%}
.tablet{position:absolute;border-radius:30px;background:#26221d;padding:14px;box-shadow:0 34px 70px -24px rgba(40,30,15,.45)}
.tablet>div{border-radius:18px;overflow:hidden}
.tablet img{display:block;width:100%}
.card{position:absolute;border-radius:22px;background:#fbf9f4;box-shadow:0 24px 50px -22px rgba(60,45,20,.35),0 0 0 1px rgba(0,0,0,.06);padding:22px 24px}
.bubble{max-width:320px;padding:13px 18px;border-radius:20px;font-size:18px;line-height:1.35}
.bubble.me{background:#155e52;color:#fff;justify-self:end;border-bottom-right-radius:6px}
.bubble.ai{background:#efe9dd;color:#2b2620;border-bottom-left-radius:6px}
.assist{display:grid;gap:10px}
.assist b{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#8a7d6c}
pre{font:500 15.5px/1.55 "JetBrains Mono",ui-monospace,Menlo,monospace;color:#2b2620;white-space:pre}
pre .k{color:#155e52;font-weight:700}pre .c{color:#9b8f7e}
.entities{display:grid;gap:8px}
.entities span{font:600 12.5px ui-monospace,Menlo,monospace;padding:9px 14px;border-radius:12px;background:#efe9dd;color:#4d4135}
`;
const LOGO='<i><svg viewBox="0 0 64 64"><path d="M12 30 32 12l20 18v22H12z" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><rect x="23" y="31" width="8" height="8" rx="2" fill="#8fd3b8"/><rect x="33" y="31" width="8" height="8" rx="2" fill="#8fd3b8"/><rect x="23" y="41" width="8" height="8" rx="2" fill="#8fd3b8"/><rect x="33" y="41" width="8" height="8" rx="2" fill="#f2c27b"/></svg></i>Alltagshub';
const phone=(src,x,y,r=0,crop=0,scale=1)=>`<div class="phone" style="left:${x}px;top:${y}px;transform:rotate(${r}deg) scale(${scale})"><div><img src="${src}" style="margin-top:-${crop}px"></div></div>`;
const laptop=(src,x,y,w,h=430)=>`<div class="laptop" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="bar"><i></i><i></i><i></i></div><img src="${src}" style="width:124%;margin-left:-23.5%"></div>`;
const laptopFull=(src,x,y,w,h=430)=>`<div class="laptop" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="bar"><i></i><i></i><i></i></div><img src="${src}"></div>`;
const tablet=(src,x,y,w,r=0)=>`<div class="tablet" style="left:${x}px;top:${y}px;width:${w}px;transform:rotate(${r}deg)"><div><img src="${src}"></div></div>`;

async function stage(key,lang){
 const L=lang;
 if(key==='today')return laptop(await img(L+'-tour-dashboard-desktop.png'),0,130,600,440)+phone(await img(L+'-tour-dashboard-mobile.png'),450,110,0,0,0.96);
 if(key==='wall')return tablet(await img(L+'-wall-calendar.png'),250,36,470,2)+tablet(await img(L+'-wall-household-day.png'),8,250,660,-2);
 if(key==='kitchen')return phone(await img(L+'-meal-plan-mobile.png'),10,120,-5)+phone(await img(L+'-shopping-mobile.png'),450,120,5)+phone(await img(L+'-tour-recipe-mobile.png'),230,90,0);
 if(key==='calendar')return laptop(await img(L+'-tour-week-desktop.png'),0,130,600,440)+phone(await img(L+'-tour-week-mobile.png'),450,110,0,0,0.96);
 if(key==='family')return phone(await img(L+'-child-teen-mobile.png'),10,120,-5)+phone(await img(L+'-child-picture-mode.png'),450,120,5,170)+phone(await img(L+'-child-routine-step.png'),230,90,0);
 if(key==='studio')return laptop(await img(L+'-tour-studio-desktop.png'),0,130,600,440)+phone(await img(L+'-tour-studio-mobile.png'),450,110,0,0,0.96);
 if(key==='shopping')return laptop(await img(L+'-shopping-desktop.png'),0,130,600,440)+phone(await img(L+'-shopping-focus-mobile.png'),450,110,0,0,0.96);
 if(key==='progress')return laptop(await img(L+'-tour-goals-desktop.png'),0,130,600,440)+phone(await img(L+'-progress-mobile.png'),450,110,0,0,0.96);
 if(key==='home')return laptop(await img(L+'-tour-projects-desktop.png'),0,130,600,440)+phone(await img(L+'-tour-maintenance-mobile.png'),450,110,0,0,0.96);
 if(key==='finance'){const de=lang==='de';const rows=de?[['Kontoauszug','CSV · CAMT'],['Doppelte','werden erkannt'],['Bankabruf','optional, nur lesend']]:[['Statement','CSV · CAMT'],['Duplicates','are skipped'],['Bank sync','optional, read only']];
  return laptop(await img(L+'-tour-finance-desktop.png'),0,110,640,470)+`<div class="card entities" style="left:430px;top:430px;width:290px">${rows.map(([a,b])=>`<span><b>${a}</b> · ${b}</span>`).join('')}</div>`;}
 if(key==='start')return phone(await img(L+'-setup-household.png'),10,120,-5)+phone(await img(L+'-setup-overview.png'),450,120,5)+phone(await img(L+'-setup-mobile.png'),230,90,0);
 if(key==='kids'){const order=[['space',0,-5,5,150],['ocean',136,-2.5,4,124],['jungle',272,0,3,104],['forest',408,2.5,2,124],['retro',544,5,1,150]];let html='';
  for(const [design,x,r,z,y] of order)html+=`<div class="phone" style="left:${x-36}px;top:${y+12}px;z-index:${z};transform:rotate(${r}deg) scale(.74);transform-origin:50% 0"><div><img src="${await img(L+'-child-design-'+design+'.png')}"></div></div>`;
  return html;}
 if(key==='seasons'){
  // Five phones side by side; each covers only the greeting text of its right neighbour, so every scene stays visible.
  const order=[['christmas',0,-5,5,150],['newyear',136,-2.5,4,124],['winter',272,0,3,104],['easter',408,2.5,2,124],['summer',544,5,1,150]];let html='';
  for(const [theme,x,r,z,y] of order)html+=`<div class="phone" style="left:${x-36}px;top:${y+12}px;z-index:${z};transform:rotate(${r}deg) scale(.74);transform-origin:50% 0"><div><img src="${await img(L+'-season-'+theme+'-phone.png')}"></div></div>`;
  return html;
 }
 if(key==='room')return tablet(await img(L+'-room-night.png'),190,26,470,2)+tablet(await img(L+'-room-care.png'),10,312,500,-2);
 if(key==='school')return phone(await img(L+'-timetable-study.png'),10,120,-5)+phone(await img(L+'-timetable-tests.png'),450,120,5)+phone(await img(L+'-timetable-phone.png'),230,90,0);
 if(key==='medicine')return phone(await img(L+'-medicine-editor.png'),390,110,4,235)+phone(await img(L+'-medicine.png'),90,90,-2);
 if(key==='pets')return phone(await img(L+'-pets-health.png'),10,120,-5)+phone(await img(L+'-pets-heat.png'),450,120,5)+phone(await img(L+'-pets.png'),230,90,0);
 if(key==='flat')return phone(await img(L+'-flat-kitty.png'),10,120,-5)+phone(await img(L+'-flat-polls.png'),450,120,5)+phone(await img(L+'-flat-booking.png'),230,90,0);
 if(key==='connected')return phone(await img(L+'-messages-chat.png'),390,120,4)+phone(await img(L+'-connected.png'),90,90,-2);
 if(key==='personal')return phone(await img(L+'-todos.png'),10,120,-5)+phone(await img(L+'-cycle-day.png'),450,120,5)+phone(await img(L+'-cycle.png'),230,90,0);
 if(key==='prices')return phone(await img(L+'-receipt-review-mobile.png'),10,120,-5)+phone(await img(L+'-prices-overview.png'),450,120,5)+phone(await img(L+'-prices-article.png'),230,90,0);
 if(key==='units'){const own=L==='de'?'chf':'usd',other=L==='de'?'usd':'chf';return phone(await img(L+'-vehicles-'+other+'.png'),390,120,4)+phone(await img(L+'-vehicles-'+own+'.png'),90,90,-2);}
 if(key==='trips')return phone(await img(L+'-trip-shared.png'),10,120,-5)+phone(await img(L+'-trip-access.png'),450,120,5)+phone(await img(L+'-trip-next.png'),230,90,0);
 if(key==='year')return laptopFull(await img(L+'-year-review-card.png'),0,60,600,404)+laptopFull(await img(L+'-year-review-months.png'),110,290,600,404);
 if(key==='moving')return phone(await img(L+'-moving.png'),90,90,-2)+phone(await img(L+'-first-steps.png'),390,120,4);
 if(key==='new'){const order=[['medicine',0,-5,1,150],['cycle',136,-2.5,2,124],['todos',272,0,3,104],['prices-article',408,2.5,4,124],['vehicles-'+(L==='de'?'chf':'usd'),544,5,5,150]];let html='';
  for(const [shot,x,r,z,y] of order)html+=`<div class="phone" style="left:${x-36}px;top:${y+12}px;z-index:${z};transform:rotate(${r}deg) scale(.74);transform-origin:50% 0"><div><img src="${await img(L+'-'+shot+'.png')}"></div></div>`;
  return html;}
 if(key==='tour')return laptopFull(await img(L+'-guided-tour-desktop.png'),0,130,600,400)+phone(await img(L+'-guided-tour-center-mobile.png'),450,110,0,0,0.96);
 if(key==='design')return laptop(await img(L+'-tour-blue-desktop.png'),0,130,600,440)+phone(await img(L+'-tour-dark-mobile.png'),450,110,0,0,0.96);
 if(key==='ha'){
  const de=lang==='de';
  const chat=de?[['me','Was gibt es heute zu essen?'],['ai','Heute gibt es Mittagessen: Kürbissuppe und Abendessen: Pizza.'],['me','Zimmer aufräumen ist erledigt'],['ai','Erledigt: Zimmer aufräumen von Mia.']]:[['me','What’s for dinner today?'],['ai','Today: Sheet pan pizza.'],['me','Tidy your room is done'],['ai','Done: Tidy your room for Mia.']];
  const yaml=de?`<span class="c"># NFC-Tag an der Mülltonne</span>\n<span class="k">triggers:</span>\n  - trigger: tag\n    tag_id: muelltonne\n<span class="k">actions:</span>\n  - action: haushalt_planer.complete_task\n    data:\n      task: Müll rausbringen`:`<span class="c"># NFC tag on the bin</span>\n<span class="k">triggers:</span>\n  - trigger: tag\n    tag_id: bin\n<span class="k">actions:</span>\n  - action: haushalt_planer.complete_task\n    data:\n      task: Take out the trash`;
  return `<div class="card assist" style="left:0;top:80px;width:400px"><b>Assist</b>${chat.map(([w,t])=>`<div class="bubble ${w}">${t}</div>`).join('')}</div>`+
   `<div class="card" style="left:260px;top:390px"><pre>${yaml}</pre></div>`+
   `<div class="card entities" style="left:420px;top:80px;padding:16px;width:296px"><span>todo.alltagshub_einkaufsliste</span><span>todo.alltagshub_aufgaben</span><span>calendar.alltagshub_haushaltsplan</span><span>calendar.alltagshub_essensplan</span></div>`;
 }
 throw Error(key);
}

const browser=await chromium.launch();
await mkdir(out,{recursive:true});
const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:2});
// SHOWCASE_KEYS=seasons,studio limits the run to some slides when only their screenshots were captured.
const only=(process.env.SHOWCASE_KEYS||'').split(',').filter(Boolean);
for(const lang of ['de','en'])for(const key of Object.keys(COPY).filter(k=>!only.length||only.includes(k))){
 const [title,text,chips]=COPY[key][lang];
 const html=`<!doctype html><meta charset="utf-8"><style>${CSS}</style><div class="slide"><div class="copy"><div class="logo">${LOGO}</div><h1>${title}</h1><p>${text}</p><div class="chips">${chips.map(c=>`<span>${c}</span>`).join('')}</div></div><div class="stage">${await stage(key,lang)}</div></div>`;
 await page.setContent(html,{waitUntil:'load'});
 await page.screenshot({path:new URL(`showcase-${key}-${lang}.jpg`,out).pathname,type:'jpeg',quality:86});
 console.log('showcase',key,lang);
}
await browser.close();

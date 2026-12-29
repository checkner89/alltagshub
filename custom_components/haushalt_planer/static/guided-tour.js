import {formatMoney} from './money.js?v=0.93.0-beta.2';
import {FAQ_GROUPS,findFaq} from './faq-center.js?v=0.93.0-beta.2';
import {firstStepsActive,helloKnown,openPageHelp,pageHelpFor,startFirstSteps} from './first-steps.js?v=0.93.0-beta.2';
import {tourText} from './guided-tour-copy.js?v=0.93.0-beta.2';
// Guided learning is local to the authenticated browser. No HA write or service call is made.
const records=new WeakMap();
const TOUR_RELEASE='0.93.0-beta.2';
const steps={
 dashboardDay:['dashboard','.workspace-greeting,.dashboard-hero,.experience-today-tasks,.pageintro','Dein Tag','Your Day','Hier siehst du, was heute fällig ist. Spätere Aufgaben findest du unter Aufgaben.','See what is due today. Find later tasks in Tasks.',''],
 dashboardOpen:['dashboard','.experience-today-tasks,.studio-card,.dashboard-card','Direkt öffnen','Open Directly','Über die Karte öffnest du die passende Liste.','Open the relevant list from its card.',''],
 dashboardQuick:['dashboard','.experience-today-quick,[data-action="quick-task-today"],[data-action="new-task"]','Schnell hinzufügen','Quick Add','Lege Einträge über das Plus an und brich bei Bedarf ab.','Use the plus to add entries; cancel whenever needed.',''],
 dashboardLayout:['dashboard','[data-action="dashboard-edit"],[data-action="studio-edit"],[data-action="page-customize"]','Deine Startseite','Your Home Page','Passe Karten und ihre Reihenfolge an dein Gerät an.','Customize cards and their order for this device.',''],
 dashboardMore:['dashboard','.mobile-dock,nav.group-nav,.header-more','Weitere Bereiche','More Areas','Unter Mehr oder in der Navigation findest du weitere Bereiche.','Find more areas under More or in the navigation.',''],
 welcome:['dashboard','.workspace-greeting,.dashboard-hero,.pageintro','Willkommen in Alltagshub','Welcome to Alltagshub','Alles für deinen Haushalt an einem Ort. Probiere die Übungen ohne echte Änderungen aus.','Everything for your household in one place. Try the exercises without making real changes.',''],
 today:['dashboard','.workspace-greeting,.experience-today-tasks,.pageintro','Dein Tag auf einen Blick','Your Day at a Glance','Hier siehst du Aufgaben, Termine und die nächsten Mahlzeiten.','See your tasks, appointments and upcoming meals here.',''],
 tasks:['my-tasks','.pageintro,.task-workspace-actions','Deine erste Aufgabe','Your First Task','Lege eine Übungsaufgabe an und hake sie ab. Das echte Aufgabenbuch bleibt unverändert.','Create and complete a practice task. Your real task list stays unchanged.','task'],
 repeat:['catalog','.pageintro,.catalog-main','Wiederkehrende Aufgaben','Recurring Tasks','Plane Routinen nach Wochentagen und Zuständigkeit. Probiere eine Wiederholung aus.','Plan routines by weekday and responsibility. Try a repeat pattern.','repeat'],
 overdue:['my-tasks','.overdue,.pageintro','Überfällige Aufgaben','Overdue Tasks','Offene Rückstände kannst du behalten, verschieben, neu verteilen oder überspringen. Wiederkehrende Aufgaben haben eine eigene Rückstandsregel.','Keep overdue tasks open, reschedule, redistribute or skip them. Recurring tasks have their own overdue policy.',''],
 absence:['settings','.vacation-period,.pageintro','Urlaub & Abwesenheit','Vacation & Absence','Wähle einen Zeitraum für die gesamte Familie oder einzelne Personen. Im Kalender wählst du zuerst den Beginn und dann das Ende. Prüfe vor dem Speichern die Planungsvorschau.','Choose a range for the whole household or individual members. Select the start and end in the calendar, then review the planning preview before saving.',''],
 people:['people-view','.pageintro,.person-card','Gemeinsam organisieren','Organize Together','Haushaltsmitglieder und Zuständigkeiten helfen bei der fairen Verteilung.','Household members and responsibilities support fair distribution.',''],
 shop:['shopping','.shopping-quick,.pageintro','Deine Einkaufsliste','Your Shopping List','Füge einen Beispielartikel hinzu. Eure echte Liste bleibt unverändert.','Add a sample item. Your real shopping list stays unchanged.','shopping'],
 recipes:['recipes','.pageintro,.recipe-library-actions','Rezepte & Portionen','Recipes & Servings','Passe die Portionen an. Die Zutatenmengen werden entsprechend umgerechnet.','Adjust servings. Ingredient amounts scale accordingly.','portions'],
 meals:['meals','.meal-week,.pageintro','Die Woche planen','Plan the Week','Verteile Gerichte auf die Wochentage. Fehlende Zutaten können später in den Einkauf übernommen werden.','Schedule meals by weekday. Missing ingredients can later be added to shopping.','meal'],
 calendar:['week','.calendar-event-views,.calendar-top,.pageintro','Ein Kalender für alles','One Calendar for Everything','Entdecke Aufgaben, Termine und Essen gemeinsam. Die Familienplanung bündelt Personen, gemeinsame Aufgabenplanung, freie Zeit und Fahrdienste. Tippe im Monat auf einen Tag. Anwenden bestätigt deine Filter.','Discover tasks, appointments and meals together. Family planning groups people, shared task planning, free time and transport. Tap a day in Month. Apply confirms your filters.','calendar'],
 goals:['challenges','.challenge-profile,.pageintro','Gemeinsam Ziele erreichen','Reach Goals Together','Hubits bestimmen dein Alltagslevel. Belohnungspunkte kannst du getrennt ausgeben. Lege unter Missionen ein Ziel und einen Zeitraum fest. Im Profil siehst du die Gutschriften je Aufgabe.','Hubits determine your everyday level. You can spend reward points. Under Missions, choose a goal and date range. Your profile shows credits by task.',''],
 rewards:['rewards','.pageintro','Belohnungen entdecken','Discover Rewards','Hier können Punkte gegen eure eigenen Belohnungen eingetauscht werden. Die Tour löst nichts ein.','Exchange points for your own rewards. The tour does not redeem anything.',''],
 personalize:['dashboard','[data-action="dashboard-edit"],.workspace-greeting,.pageintro','Mach es zu deinem Hub','Make It Your Hub','Mit „Seite anpassen“ kannst du Widgets verschieben und die Ansicht je Gerät gestalten.','Customize pages to move widgets and arrange the view per device.','layout'],
 theme:['dashboard','.workspace-header-theme','Dein Design','Your Design','Hell, dunkel und saisonale Farbwelten passen sich deinem Geschmack an. Probiere die Vorschau aus.','Light, dark and seasonal palettes fit your taste. Try the preview.','theme'],
 finance:['finance','.pageintro,.private-metric','Finanzen im Blick','Keep Track of Finances','Budgets, Buchungen und Sparziele bleiben in den berechtigten Haushaltsbüchern. Übe mit einem fiktiven Betrag.','Budgets, transactions and savings stay in authorized books. Practice with a fictional amount.','finance'],
 pantry:['pantry','.pageintro,.pantry-row','Vorräte verwalten','Manage Pantry','Mindestmengen helfen dir, rechtzeitig nachzukaufen.','Minimum quantities help you restock in time.',''],
 maintenance:['maintenance','.pageintro,.maintenance-row','Hauswartung','Home Maintenance','Verwalte wiederkehrende Wartungen und Fristen.','Manage recurring maintenance and deadlines.',''],
 inventory:['inventory','.pageintro,.inventory-view','Dein Inventar','Your Inventory','Behalte Geräte, Belege und Garantien im Blick.','Keep track of devices, receipts and warranties.',''],
 notifications:['notifications','.pageintro','Benachrichtigungen','Notifications','Hier findest du Hinweise und Erinnerungen, ohne dass die Tour Benachrichtigungen verschickt.','Find notices and reminders here. The tour never sends notifications.',''],
 projects:['projects','.pageintro,.project-card','Projekte in Schritte teilen','Break Projects into Steps','Behalte größere Vorhaben mit Aufgaben und Fortschritt im Blick.','Track larger plans with tasks and progress.',''],
 family:['family','.pageintro,.family-life-day','Familie organisieren','Organize Family Life','Profile, Termine und Familienplanung bleiben auf die berechtigten Personen begrenzt.','Profiles, events and family plans are limited to authorized people.',''],
 ai:['dashboard','[data-workspace-route="edit-ai"],.workspace-greeting','KI bewusst nutzen','Use AI Deliberately','Optionale KI-Vorschläge erfordern deine Zustimmung zur Datenübermittlung. In dieser Tour wird keine KI angefragt.','Optional AI suggestions require your consent to data transfer. This tour makes no AI requests.',''],
 wall:['dashboard','[data-action="wall-start"],[data-wall-launch],.workspace-greeting','Wanddisplay','Wall Display','Die Übersicht kann als Familien-Display dienen. Die Tour aktiviert keinen Kiosk-Modus.','The overview can serve as a family display. The tour does not activate kiosk mode.',''],
 child:['dashboard','.child-hero,.child-task-card','Deine Mission','Your Mission','Hallo! Schaffe eine kleine Übungsmission und sammle einen Stern.','Hello! Complete a little practice mission and earn a star.','child'],
 childFinish:['dashboard','.child-hero,.child-task-card','Super gemacht!','Great job!','Schau regelmäßig nach deinen Aufgaben. Deine echten Punkte bleiben unverändert.','Check your tasks regularly. Your real points stay unchanged.','']
};
export const TOUR_GROUPS=Object.freeze({
 dashboard:['dashboardDay','dashboardOpen','dashboardQuick','dashboardLayout','dashboardMore','theme'],taskContext:['tasks','overdue'],calendarContext:['calendar'],
 core:['welcome','today','tasks','shop','meals','calendar','personalize'],
 kitchen:['shop','recipes','meals','pantry'],home:['repeat','overdue','maintenance','inventory','projects','notifications'],family:['people','absence','family','goals','rewards'],finance:['finance'],ai:['ai'],wall:['wall'],child:['child','childFinish']
});
const groupNames={dashboard:['Deine Startseite','Your Home Page'],taskContext:['Meine Aufgaben','My Tasks'],calendarContext:['Kalender','Calendar'],core:['Geführter Einstieg','Guided Introduction'],kitchen:['Küche & Einkauf','Kitchen & Shopping'],home:['Aufgaben & Zuhause','Tasks & Home'],family:['Familie & Ziele','Family & Goals'],finance:['Finanzen','Finances'],ai:['KI-Assistent','AI Assistant'],wall:['Wandmodus','Wall Display'],child:['Kinder-Mission','Kids Mission']};
const css=`
.ah-tour-entry{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 12px;padding:12px 16px;border:1px solid var(--line);border-radius:var(--radius-card);background:var(--surface)}
.ah-tour-entry strong{display:block}.ah-tour-entry small{max-width:64ch}.ah-tour-entry-actions{display:flex;flex-wrap:wrap;gap:6px}
.ah-tour-entry button,.ah-tour-card button{min-height:44px;max-width:100%;white-space:normal;overflow-wrap:anywhere}
.ah-tour-dialog{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;padding:0;margin:0;border:0;background:transparent;color:var(--ink);overflow:hidden;box-sizing:border-box;font:inherit}
.ah-tour-dialog::backdrop{background:transparent}
.ah-tour-shade{position:absolute;inset:0;pointer-events:none;width:100%;height:100%}
.ah-tour-card{position:absolute;box-sizing:border-box;display:grid;gap:12px;width:min(440px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;overscroll-behavior:contain;padding:20px;border:1px solid var(--line);border-radius:20px;background:var(--surface);box-shadow:0 16px 48px #0004}
.ah-tour-dialog h2[tabindex="-1"]:focus{outline:none!important;box-shadow:none!important}
.ah-tour-card h2{margin:0;font-size:clamp(20px,4vw,25px);line-height:1.2}.ah-tour-card p{margin:0;color:var(--muted);overflow-wrap:anywhere}
.ah-tour-card progress{height:5px;width:100%;accent-color:var(--accent)}
.ah-tour-head,.ah-tour-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.ah-tour-head small{font-weight:650}.ah-tour-card .ah-tour-close{border:0;background:var(--soft);border-radius:50%;min-width:44px;padding:0;font-size:22px}
.ah-tour-actions button{flex:1 1 auto}.ah-tour-actions .active{flex:2 1 auto}
.ah-tour-card .ah-tour-quiet,.ah-tour-entry .ah-tour-quiet{border:0!important;background:transparent!important;color:var(--muted)}
.ah-tour-groups{display:grid;gap:8px}.ah-tour-groups button{text-align:start;display:flex;align-items:center;justify-content:space-between;gap:12px;border-color:var(--line);min-height:52px;padding:8px 16px}.ah-tour-groups button>span:first-child{display:grid;gap:1px;min-width:0}.ah-tour-groups button strong{font-weight:600}.ah-tour-groups button small{color:var(--muted);font-weight:400}.ah-tour-groups button.active{justify-content:center;text-align:center}.ah-tour-groups .ah-tour-main{border:2px solid var(--accent)!important;background:var(--accent-soft)!important}.ah-tour-groups h3{margin:8px 0 0;font-size:14px;font-weight:600;color:var(--muted)}
.ah-tour-practice{display:grid;gap:8px;background:var(--soft);border-radius:12px;padding:12px}.ah-tour-practice small{color:var(--muted)}
.ah-tour-practice input:not([type=checkbox]){width:100%;min-width:0}.ah-tour-practice .ah-tour-options{display:flex;flex-wrap:wrap;gap:6px}.ah-tour-options button{flex:1 1 auto}.ah-tour-practice output{font-weight:650;overflow-wrap:anywhere}
.ah-tour-child .ah-tour-card{border:2px solid var(--accent);border-radius:24px}.ah-tour-star{font-size:38px;line-height:1;color:var(--accent);text-align:center}
@media(max-width:600px){.ah-tour-card{padding:16px;gap:10px;border-radius:20px}.ah-tour-entry{padding:12px}.ah-tour-entry-actions{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.ah-tour-entry-actions button{white-space:nowrap;min-width:0;padding-inline:12px}.ah-tour-entry-actions>.active:first-child,.ah-tour-entry-actions>button:only-child{grid-column:1/-1}}@media(max-width:359px){.ah-tour-entry-actions{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.ah-tour-dialog *{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
`;
const el=(p,tag,txt)=>{const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n};
const button=(p,txt,fn,cls='')=>{const b=el(p,'button',txt);b.type='button';b.className=cls;b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();fn(b)});return b};
const user=p=>p.hass?.user?.id||'';
const language=(p,fallback='en')=>p.hass?.locale?.language||p.hass?.language||fallback;
const scope=p=>[user(p),p.data?.access?.role||'',p.data?.access?.person_id||''].map(encodeURIComponent).join(':');
const child=p=>p.data?.access?.role==='child';
function available(p){
 if(!p.data||!user(p)||p.accessGate||p.accessAdmin||p.accessPersonal||p.wizard||p.platformPanel||p.demoActive||p.wallMode||p.shadowRoot?.querySelector('.wall-display')||['locked','setup'].includes(p.tab)||p.recipeCooking||p.hasAttribute('data-access-covered'))return false;
 if(child(p))return !!p.shadowRoot?.querySelector('.child-hero,.child-dashboard');
 return !p.data.access?.restricted;
}
function routes(p){return new Set((p.navigationGroups?.()||[]).flatMap(g=>g[3].map(x=>x[0])))}
export function eligibleTourSteps(group,allowed,opts={}){
 if(opts.child)return group==='child'?[...TOUR_GROUPS.child]:[];
 if(group==='child')return [];
 return (TOUR_GROUPS[group]||[]).filter(k=>{
  const route=steps[k][0];
  if(!allowed.has(route))return false;
  if(k==='ai')return allowed.has('edit-ai')&&opts.ai;
  if(k==='wall')return opts.wall;
  if(k==='finance')return opts.finance!==false;
  if(k==='family')return opts.family!==false;
  return true;
 });
}
function list(p,group){const ids=eligibleTourSteps(group,routes(p),{child:child(p),ai:p.data?.preferences?.ai_enabled===true,wall:!!p.shadowRoot?.querySelector('[data-action="wall-start"],[data-wall-launch],[data-wall-start],.wall-launch'),finance:p.privateEnabled?.('finance')!==false,family:p.privateEnabled?.('family')!==false});if(group!=='dashboard'||p.tab!=='dashboard')return ids;const visible=id=>steps[id][1].split(',').some(sel=>[...p.shadowRoot.querySelectorAll(sel)].some(e=>e.getClientRects().length&&e.getBoundingClientRect().width>0));const shown=ids.filter(visible);if(!shown.includes('dashboardOpen')&&shown.includes('dashboardLayout'))return ['dashboardLayout',...shown.filter(id=>id!=='dashboardLayout')];return shown}
function read(p){try{const x=JSON.parse(p.ownerDocument.defaultView.localStorage.getItem('alltagshub:tour:v1:'+scope(p))||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}}
function record(p){let r=records.get(p);const id=scope(p);if(!r||r.user!==id){if(r)clear(r);r={user:id,store:read(p),active:false,group:'',index:0,practice:{}};records.set(p,r)}return r}
function save(p,r){try{p.ownerDocument.defaultView.localStorage.setItem('alltagshub:tour:v1:'+r.user,JSON.stringify(r.store))}catch{}}
function clear(r){r.abort?.abort();r.abort=null;const d=r.dialog;r.dialog=null;if(d){if(d.open)d.close();d.remove()}}
function safeStart(p){return available(p)&&!p.busy&&!p.activeDialog&&!p.settingsDirty?.()&&(!p.hasActiveEditor?.()||p.tab==='settings'&&!p.taskFocusId)}
function enter(p,r,group,resume=false,preferred=''){
 if(!safeStart(p))return;
 const ids=list(p,group);if(!ids.length)return;
 r.group=group;r.ids=ids;r.index=resume&&ids.includes(r.store.progress?.step)?ids.indexOf(r.store.progress.step):ids.includes(preferred)?ids.indexOf(preferred):0;r.active=true;r.done=false;r.practiceByStep={};r.practice={};r.focus=p.shadowRoot.activeElement;go(p,r);
}
function checkpoint(p,r){r.store.progress={group:r.group,step:r.ids[r.index]};r.store.offered=true;r.store.version=TOUR_RELEASE;save(p,r)}
function finish(p,r,completed=false){clear(r);if(completed){r.store.completed={...(r.store.completed||{}),[r.group]:true};if(r.group==='core')r.store.achievement=true;delete r.store.progress;r.store.offered=true;r.store.version=TOUR_RELEASE;save(p,r)}r.active=false;r.group='';r.done=false;p.render();if(r.focus?.isConnected)r.focus.focus({preventScroll:true});else (p.shadowRoot.querySelector('[data-ah-tour-open]')||p.shadowRoot.querySelector('.header-more>summary'))?.focus({preventScroll:true})}
function go(p,r){
 clear(r);if(!available(p)){r.active=false;return}
 const id=r.ids[r.index],step=steps[id];checkpoint(p,r);r.practice=r.practiceByStep[id]??={};r.scroll=true;
 if(!child(p)&&p.tab!==step[0]){
  const nav=[...p.shadowRoot.querySelectorAll('nav.group-nav button[data-action]')].find(b=>b.dataset.action===step[0]&&!b.disabled);
  if(nav)nav.click();
 }
 draw(p,r);
}
function openCenter(p,r){if(!safeStart(p)){if(available(p)&&!p.busy&&!p.activeDialog)p.editorNotice?.();return}r.active=true;r.group='';r.faq=false;r.done=false;r.focus=p.shadowRoot.activeElement;draw(p,r)}
function move(p,r,n){if(r.index+n<0)return;if(r.index+n>=r.ids.length){r.done=true;draw(p,r);return}r.index+=n;go(p,r)}
function practice(p,r,parent,kind,t){
 const box=el(p,'div');box.className='ah-tour-practice';box.append(el(p,'small',t('Übung · keine echten Daten','Practice · no real data')));
 const out=el(p,'output',r.practice.output||'');out.setAttribute('aria-live','polite');
 const done=txt=>{r.practice.complete=true;r.practice.output=txt;out.textContent=txt};
 if(kind==='task'||kind==='shopping'){
  const input=el(p,'input');input.type='text';input.maxLength=100;input.placeholder=kind==='task'?t('z. B. Pflanzen gießen','e.g. Water plants'):t('z. B. Milch','e.g. Milk');input.setAttribute('aria-label',kind==='task'?t('Übungsaufgabe','Practice Task'):t('Beispielartikel','Sample item'));input.value=r.practice.name||'';input.addEventListener('input',()=>{r.practice.name=input.value});
  const check=button(p,'✓ '+t('Erledigt','Complete'),()=>{check.disabled=true;done('✓ '+r.practice.name)});check.hidden=kind!=='task'||!r.practice.added;check.disabled=!!r.practice.complete;
  const add=button(p,t('Hinzufügen','Add'),()=>{const v=input.value.trim();if(!v){input.focus();return}r.practice.name=v;r.practice.added=true;input.disabled=true;add.disabled=true;if(kind==='task')check.hidden=false;else done('✓ '+v)});box.append(input,add,check);
  if(r.practice.added||r.practice.complete){input.disabled=true;add.disabled=true;}
 }else if(kind==='portions'){
  const label=el(p,'label',t('Portionen','Servings'));const slider=el(p,'input');slider.type='range';slider.min='1';slider.max='8';slider.value=String(r.practice.servings||2);label.append(slider);const change=()=>{r.practice.servings=Number(slider.value);done(slider.value+' '+t('Portionen','servings')+' · '+Number(slider.value)*100+' g '+t('Nudeln','pasta'))};slider.addEventListener('input',change);box.append(label);out.textContent=slider.value+' '+t('Portionen','servings')+' · '+Number(slider.value)*100+' g';
 }else if(kind==='finance'){
  const i=el(p,'input');i.type='number';i.min='0';i.max='100000';i.step='0.01';i.placeholder='25';i.value=r.practice.amount||'';i.addEventListener('input',()=>{r.practice.amount=i.value});i.setAttribute('aria-label',t('Übungsbetrag','Practice amount'));box.append(i,button(p,t('Beispiel berechnen','Calculate Example'),()=>{if(i.value!==''&&i.checkValidity())done(t('Restbudget','Remaining Budget')+': '+formatMoney(100-Number(i.value),t('de-DE','en-GB')))}));
 }else{
  const opts={repeat:[['Montag','Monday'],['Jeden Tag','Every day'],['Wöchentlich','Weekly']],meal:[['Montag','Monday'],['Mittwoch','Wednesday'],['Freitag','Friday']],calendar:[['Tagesübersicht','Daily Overview'],['Liste','List'],['Nach Quelle','By Source']],layout:[['Kompakt','Compact'],['Breit','Wide']],theme:[['Hell','Light'],['Dunkel','Dark'],['Winter','Winter']],child:[['✓ Mission erledigt','✓ Mission complete']]}[kind]||[];
  const row=el(p,'div');row.className='ah-tour-options';for(const pair of opts){const b=button(p,t(...pair),()=>{for(const x of row.children)x.setAttribute('aria-pressed','false');b.setAttribute('aria-pressed','true');r.practice.choice=pair[1];if(kind==='theme'){out.style.background=pair[1]==='Dark'?'#222421':pair[1]==='Winter'?'#edf3f7':'#fffefa';out.style.color=pair[1]==='Dark'?'#f1ede2':'#30291c';out.style.padding='10px';out.style.borderRadius='8px'}done(kind==='child'?'★ '+t('Ein Übungsstern!','One practice star!'):'✓ '+t(...pair))});b.setAttribute('aria-pressed',String(r.practice.choice===pair[1]));row.append(b)}box.append(row);
 }
 box.append(out);parent.append(box);
}
function targetFor(p,r){const s=steps[r.ids?.[r.index]];if(!s||(!child(p)&&p.tab!==s[0]))return null;for(const selector of s[1].split(',')){const e=p.shadowRoot.querySelector(selector);if(e&&e.getClientRects().length&&e.getBoundingClientRect().width>0)return e}return null}
function renderFaq(p,r,card){
 const lang=language(p,p.getAttribute('lang')),de=String(lang).toLowerCase().split(/[-_]/)[0]==='de',t=(a,b)=>de?a:b,allowed=routes(p),groups=new Set(Object.keys(FAQ_GROUPS).filter(g=>g==='home'?allowed.has('my-tasks')||list(p,g).length:list(p,g).length));
 const form=el(p,'div');form.className='ah-faq';
 const sl=el(p,'label',t('Frage oder Stichwort','Question or keyword')),search=el(p,'input');search.type='search';search.placeholder=t('z. B. Urlaub, Rezepte','e.g. recipes, tasks');search.maxLength=160;search.value=r.faqQuery||'';sl.append(search);
 const cl=el(p,'label',t('Thema','Topic')),category=el(p,'select'),all=el(p,'option',t('Alle Themen','All topics'));all.value='';category.append(all);
 for(const [key,names] of Object.entries(FAQ_GROUPS)){if(!findFaq({group:key,allowed,groups,language:lang}).length)continue;const o=el(p,'option',names[de?0:1]);o.value=key;category.append(o)}
 category.value=r.faqGroup||'';if(category.selectedIndex<0)category.value='';cl.append(category);
 const status=el(p,'p');status.setAttribute('role','status');const results=el(p,'div');results.className='ah-faq-results';
 const refresh=()=>{r.faqQuery=search.value;r.faqGroup=category.value;const hits=findFaq({query:search.value,group:category.value,allowed,groups,language:lang});results.replaceChildren();status.textContent=hits.length?hits.length+' '+t(hits.length===1?'Antwort':'Antworten',hits.length===1?'answer':'answers'):t('Keine passenden Antworten. Probiere einen kürzeren Suchbegriff oder ein anderes Thema.','No matching answers. Try a shorter keyword or a different topic.');for(const hit of hits){const item=el(p,'details'),summary=el(p,'summary',hit.question);item.append(summary);const answer=el(p,'div');answer.className='ah-faq-answer';const parts=hit.answer.split(/(?=\b\d+\.\s)/).map(x=>x.trim()).filter(Boolean);if(parts.length>1&&parts.every(x=>/^\d+\.\s/.test(x))){const listEl=el(p,'ol');for(const part of parts)listEl.append(el(p,'li',part.replace(/^\d+\.\s/,'')));answer.append(listEl)}else answer.append(el(p,'p',hit.answer));const tourGroup=hit.group==='home'&&hit.route==='my-tasks'?'taskContext':hit.group;const preferred=list(p,tourGroup).find(id=>steps[id][0]===hit.route);if(preferred){const launch=button(p,t('Passendes Tutorial starten','Start Related Tutorial'),()=>{if(safeStart(p)&&list(p,tourGroup).includes(preferred))enter(p,r,tourGroup,false,preferred)},'ah-tour-quiet');launch.dataset.ahFaqTour=preferred;answer.append(launch)}item.append(answer);results.append(item)}};
 search.addEventListener('input',refresh);category.addEventListener('change',refresh);form.append(sl,cl,status,results);card.append(form);refresh();
}
function draw(p,r){
 clear(r);if(!r.active||!available(p)){r.active=false;return}if(p.activeDialog)return;
 const t=(de,en)=>tourText(language(p,p.getAttribute('lang')),de,en),doc=p.ownerDocument,win=doc.defaultView;
 if(r.group&&!list(p,r.group).includes(r.ids?.[r.index])){finish(p,r);return}
 const d=el(p,'dialog');if(typeof d.showModal!=='function'){r.active=false;return}d.className='ah-tour-dialog'+(child(p)&&p.data.access.child_dashboard!=='teen'?' ah-tour-child':'');d.setAttribute('aria-label',t('Alltagshub Tutorial','Alltagshub Tutorial'));d.dataset.noI18n='';
 const style=el(p,'style',css);d.append(style);
 const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','ah-tour-shade');svg.setAttribute('aria-hidden','true');const path=doc.createElementNS(svg.namespaceURI,'path');path.setAttribute('fill','rgba(12,21,30,.66)');path.setAttribute('fill-rule','evenodd');svg.append(path);const outline=doc.createElementNS(svg.namespaceURI,'rect');outline.setAttribute('fill','none');outline.setAttribute('stroke','var(--accent)');outline.setAttribute('stroke-width','3');outline.setAttribute('rx','10');svg.append(outline);d.append(svg);
 const card=el(p,'div');card.className='ah-tour-card';const heading=el(p,'h2');heading.id='ah-tour-heading';d.setAttribute('aria-labelledby',heading.id);const head=el(p,'div');head.className='ah-tour-head';head.append(el(p,'small',r.group&&!r.done?(r.ids.length>1?t('Schritt','Step')+' '+(r.index+1)+' / '+r.ids.length:t(...groupNames[r.group])):t('Hilfe & Tutorials','Help & Tutorials')),button(p,'×',()=>finish(p,r),'ah-tour-close'));head.lastChild.setAttribute('aria-label',t('Tour pausieren und schließen','Pause and Close Tour'));card.append(head);
 if(!r.group&&r.faq&&!child(p)){heading.textContent=t('Häufige Fragen','Frequently Asked Questions');card.append(heading,button(p,t('Zurück zu Tutorials','Back to Tutorials'),()=>{r.faq=false;draw(p,r)},'ah-tour-quiet'));renderFaq(p,r,card)}else if(!r.group){
  heading.textContent=t('Entdecke Alltagshub','Discover Alltagshub');card.append(heading,el(p,'p',t('Wähle einen Rundgang. Übungen verändern keine Haushaltsdaten.','Choose a tour. Practice never changes household data.')));
  const groups=el(p,'div');groups.className='ah-tour-groups';const progress=r.store.progress,resume=progress&&list(p,progress.group).length>1&&list(p,progress.group).includes(progress.step);
  const entry=(names,count,fn,cls='')=>{const b=button(p,'',fn,cls),copy=el(p,'span');copy.append(el(p,'strong',names));if(count)copy.append(el(p,'small',count));b.append(copy,el(p,'span','›'));b.lastChild.setAttribute('aria-hidden','true');return b};
  if(resume)groups.append(button(p,t('Rundgang fortsetzen','Resume Tour'),()=>enter(p,r,progress.group,true),'active'));
  const names=Object.entries(groupNames).filter(([key])=>list(p,key).length>1||key==='child'&&list(p,key).length),steps=key=>list(p,key).length+' '+t('Schritte','steps')+(r.store.completed?.[key]?' · ✓ '+t('Erledigt','Complete'):'');
  for(const [key,title] of names.filter(([key])=>['core','child'].includes(key)))groups.append(entry(t(...title),steps(key),()=>enter(p,r,key),resume?'':'ah-tour-main'));
  const topics=names.filter(([key])=>!['core','child','taskContext','calendarContext'].includes(key));
  if(topics.length)groups.append(el(p,'h3',t('Einzelne Themen','Single Topics')));for(const [key,title] of topics)groups.append(entry(t(...title),steps(key),()=>enter(p,r,key)));
  if(!child(p)){groups.append(el(p,'h3',t('Hilfe','Help')));const faq=entry(t('FAQ durchsuchen','Search FAQ'),'',()=>{r.faq=true;r.faqQuery='';r.faqGroup='';draw(p,r)});faq.dataset.ahFaqOpen='';groups.append(faq);
   if(p.hass?.user?.is_admin&&p.data.preferences?.guide_done){const first=entry(t('Erste Schritte anzeigen','Show First Steps'),'',()=>{startFirstSteps(p,{all:true});finish(p,r);const nav=[...p.shadowRoot.querySelectorAll('nav.group-nav button[data-action]')].find(b=>b.dataset.action==='dashboard'&&!b.disabled);if(p.tab!=='dashboard')nav?.click();p.shadowRoot.querySelector('.first-steps')?.scrollIntoView({block:'center',behavior:'instant'})});first.dataset.ahFirstSteps='';groups.append(first)}}
  card.append(groups);
 }else if(p.busy){heading.textContent=t('Bereich wird geladen …','Loading area …');card.append(heading,el(p,'p',t('Der Rundgang geht gleich weiter.','The tour will continue.')));
 }else if(r.done){
  heading.textContent=t('Rundgang geschafft!','Tour complete!');const star=el(p,'div','★');star.className='ah-tour-star';card.append(star,heading,el(p,'p',r.group==='core'?t('Achievement: Alltagshub entdeckt. Dein Fortschritt wird in diesem Browser gespeichert.','Achievement: Alltagshub discovered. Progress is saved in this browser.'):t('Du kannst jederzeit wieder üben.','You can practice again anytime.')),button(p,t('Fertig','Done'),()=>finish(p,r,true),'active'));
 }else{
  const s=steps[r.ids[r.index]],bar=el(p,'progress');bar.max=r.ids.length;bar.value=r.index+1;bar.setAttribute('aria-label',t('Tourfortschritt','Tour progress'));heading.textContent=t(s[2],s[3]);if(r.ids.length>1)card.append(bar);card.append(heading,el(p,'p',t(s[4],s[5])));
  if(s[6])practice(p,r,card,s[6],t);
  const a=el(p,'div');a.className='ah-tour-actions';const last=r.index===r.ids.length-1;if(r.index>0)a.append(button(p,t('Zurück','Back'),()=>move(p,r,-1),'ah-tour-quiet'));a.append(button(p,r.ids.length===1?t('Fertig','Done'):last?t('Abschließen','Finish'):t('Weiter','Next'),()=>r.ids.length===1?finish(p,r,true):move(p,r,1),'active'));card.append(a);
 }
 d.append(card);d.addEventListener('cancel',e=>{e.preventDefault();finish(p,r)});d.addEventListener('keydown',e=>e.stopPropagation());d.addEventListener('click',e=>e.stopPropagation());p.shadowRoot.append(d);r.dialog=d;try{d.showModal()}catch{clear(r);r.active=false;return}
 const position=()=>{if(!d.isConnected)return;const w=d.clientWidth,h=d.clientHeight,tar=r.group&&!r.done?targetFor(p,r):null,b=tar?.getBoundingClientRect();const x=b?Math.max(4,b.left-5):0,y=b?Math.max(4,b.top-5):0,right=b?Math.min(w-4,b.right+5):0,bottom=b?Math.min(h-4,b.bottom+5):0,visible=right>x&&bottom>y;svg.setAttribute('viewBox','0 0 '+w+' '+h);path.setAttribute('d','M0 0H'+w+'V'+h+'H0Z'+(visible?' M'+x+' '+y+'H'+right+'V'+bottom+'H'+x+'Z':''));outline.setAttribute('visibility',visible?'visible':'hidden');if(visible){outline.setAttribute('x',x);outline.setAttribute('y',y);outline.setAttribute('width',right-x);outline.setAttribute('height',bottom-y)}
 const cw=card.offsetWidth,ch=card.offsetHeight;let left=(w-cw)/2,top=(h-ch)/2;if(visible){if(h-bottom>=ch+16){top=bottom+8;left=Math.max(12,Math.min(w-cw-12,x))}else if(y>=ch+16){top=y-ch-8;left=Math.max(12,Math.min(w-cw-12,x))}else if(w-right>=cw+16){left=right+8;top=Math.max(12,Math.min(h-ch-12,y))}else if(x>=cw+16){left=x-cw-8;top=Math.max(12,Math.min(h-ch-12,y))}else top=h-ch-12}card.style.left=Math.max(12,left)+'px';card.style.top=Math.max(12,top)+'px'};
 if(r.scroll&&!p.busy){r.scroll=false;const tar=targetFor(p,r);if(tar){const b=tar.getBoundingClientRect();if(b.top<0||b.bottom>win.innerHeight)tar.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})}}
 const abort=new AbortController();r.abort=abort;win.addEventListener('resize',position,{signal:abort.signal});win.addEventListener('scroll',position,{capture:true,signal:abort.signal});win.visualViewport?.addEventListener('resize',position,{signal:abort.signal});position();heading.tabIndex=-1;heading.focus({preventScroll:true});
}
export function installGuidedTour(Panel,locale){
 Panel.prototype.openAlltagshubTour=function(){if(available(this))enter(this,record(this),child(this)?'child':'core')};
 const original=Panel.prototype.render,disconnect=Panel.prototype.disconnectedCallback;
 Panel.prototype.disconnectedCallback=function(){const r=records.get(this);if(r){clear(r);r.active=false}disconnect?.call(this)};
 Panel.prototype.render=function(){
  const old=records.get(this);if(old?.dialog)clear(old);
  original.call(this);
  const p=this;if(!available(p)){if(old)old.active=false;return}const r=record(p),root=p.shadowRoot;if(!root||p.activeDialog)return;
  const t=(de,en)=>tourText(language(p,locale),de,en);
  if(!root.querySelector('[data-ah-tour-style]')){const style=el(p,'style',css);style.dataset.ahTourStyle='';root.append(style)}
  const menu=root.querySelector('.header-more-menu');
  if(menu&&!menu.querySelector('[data-ah-tour-menu]')){
   const help=button(p,t('Hilfe & Tutorials','Help & Tutorials'),()=>{const details=menu.closest('details');if(details)details.open=false;openCenter(p,r)});help.dataset.ahTourMenu='';help.dataset.noI18n='';menu.prepend(help);
   // One short explanation per page. A tour is only offered when it has more than one step.
   if(pageHelpFor(p.tab)&&!child(p)){const de=(p.getAttribute('lang')||locale)==='de',name=p.tab==='dashboard'?(de?'Deine Startseite':'Your Home Page'):(p.navigationGroups?.()||[]).flatMap(g=>g[3]).find(([key])=>key===p.tab)?.[1]||(p.tab==='settings'?(de?'Einstellungen':'Settings'):'');
    const context=button(p,t('Diese Seite erklären','Explain This Page'),()=>{const details=menu.closest('details');if(details)details.open=false;const group=({dashboard:'dashboard'})[p.tab]||['kitchen','home','family'].find(g=>list(p,g).some(id=>steps[id][0]===p.tab)),ids=group?list(p,group):[];openPageHelp(p,(a,b)=>de?a:b,{title:name,tour:ids.length>1?()=>enter(p,r,group,false,ids.find(id=>steps[id][0]===p.tab)):null})});context.dataset.ahTourContext='';context.dataset.noI18n='';menu.insertBefore(context,help.nextSibling)}
  }
  const updateAvailable=false; // No per-version tour: the changelog covers what is new.
  if(!root.querySelector('[data-ah-tour-entry]')&&!(p.tab==='dashboard'&&(firstStepsActive(p)||helloKnown(p)))&&(p.tab==='dashboard'&&(!r.store.offered||r.store.progress||updateAvailable)||p.tab==='settings'&&p.editTab==='general'||child(p))){
   const main=root.querySelector('main');if(main){const entry=el(p,'div');entry.dataset.ahTourEntry='';entry.dataset.noI18n='';entry.className='ah-tour-entry';const copy=el(p,'div');copy.append(el(p,'strong',child(p)?t('Deine Mission','Your Mission'):r.store.offered?t('Hilfe & Tutorials','Help & Tutorials'):t('Willkommen in Alltagshub','Welcome to Alltagshub')),el(p,'small',child(p)?t('Schaffe eine kleine Übungsmission und sammle einen Stern.','Complete a little practice mission and earn a star.'):r.store.offered?t('Rundgänge jederzeit wiederholen.','Repeat tours anytime.'):t('Lerne Alltagshub Schritt für Schritt kennen.','Learn Alltagshub step by step.')));const actions=el(p,'div');actions.className='ah-tour-entry-actions';const open=button(p,r.store.progress?t('Fortsetzen / Tutorials','Resume / Tutorials'):t('Tutorials öffnen','Open Tutorials'),()=>openCenter(p,r));open.dataset.ahTourOpen='';actions.append(open);
    if(!r.store.offered){const start=button(p,t('Tour starten','Start Tour'),()=>enter(p,r,child(p)?'child':'core'),'active');start.dataset.ahTourStart='';actions.prepend(start);actions.append(button(p,t('Später','Later'),()=>{r.store.offered=true;r.store.version=TOUR_RELEASE;save(p,r);p.render()},'ah-tour-quiet'))}entry.append(copy,actions);const anchor=main.querySelector('.workspace-greeting,.pageintro,.child-hero');if(p.tab==='settings')main.append(entry);else if(anchor)(anchor.parentElement===main?anchor.after(entry):main.prepend(entry));else main.prepend(entry)}
  }
  if(r.active)draw(p,r);
 };
}

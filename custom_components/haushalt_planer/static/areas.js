import {navIconSvg} from './design-system.js?v=0.92.0-beta.11';
// One order for everything Alltagshub can do. The menus, the list of modules in the settings and the setup use the same groups.
export const CLUSTERS=[
 ['home','Alltag','Everyday',['dashboard','my-tasks','todos','catalog','tasks','week','calendar','messages','search','notifications']],
 ['kitchen','Küche & Einkauf','Kitchen & Shopping',['shopping','meals','recipes','pantry']],
 ['household','Zuhause','Around the Home',['maintenance','projects','inventory','vehicles','finance']],
 ['family','Familie','Family',['family','people-view','people','pets','challenges','rewards','stats','connected']],
 ['away','Arbeit, Schule & Reisen','Work, School & Travel',['homeoffice','timetable','trips']],
 ['living','Zusammen wohnen','Living Together',['kitty','booking','polls','board','moves']],
 ['health','Gesundheit','Health',['medicine','vitals','cycle']]
];
export const clusterOf=key=>CLUSTERS.find(x=>x[3].includes(key))||CLUSTERS[0];
// What every module is called and what it is for: area, name, one sentence.
export const MODULE_INFO={
 todos:['Eigene To-do-Listen','Personal To-Do Lists','Für Arbeit und Privates, nur für dich sichtbar','For work and private things, only you see them'],
 messages:['Nachrichten','Messages','Kurze Absprachen im Haushalt, ohne fremden Dienst','Quick arrangements in the household, without another service'],
 shopping:['Einkaufsliste','Shopping List','Gemeinsam einkaufen, mit Katalog und Mengen','Shared list with catalog and quantities'],
 meals:['Essensplan','Meal Plan','Woche planen, Zutaten direkt auf die Liste','Plan the week, ingredients straight to the list'],
 recipes:['Rezepte','Recipes','Rezepte sammeln, importieren und Schritt für Schritt kochen','Collect and import recipes and cook them step by step'],
 pantry:['Vorräte','Pantry','Bestände und Mindesthaltbarkeit','Stock levels and best-before dates'],
 maintenance:['Hauswartung & Inventar','Home Maintenance & Inventory','Filter, Rauchmelder, Heizung und Fristen, dazu Geräte mit Garantie','Filters, smoke alarms, heating and deadlines, plus devices with their warranty'],
 projects:['Projekte','Projects','Größere Vorhaben mit mehreren Aufgaben','Bigger plans with several tasks'],
 vehicles:['Fahrzeuge & Tankbuch','Vehicles & Fuel Log','Tankungen, Verbrauch und Autowartung','Fuel ups, consumption and car maintenance'],
 finance:['Finanzen','Finance','Haushaltsbuch, Budgets und Verträge','Household ledger, budgets and contracts'],
 family:['Familie','Family','Termine, Taschengeld, Ziele und Notizen','Events, pocket money, goals and notes'],
 pets:['Haustiere','Pets','Füttern, Gassi, Läufigkeit, Gesundheit, Futtervorrat und Kosten','Feeding, walks, heat, health, food stock and costs'],
 challenges:['Erfolgswelt','Progress Hub','Hubits sammeln, Wochenziele und Missionen schaffen','Collect Hubits, reach weekly goals and complete missions'],
 rewards:['Belohnungswelt','Reward World','Punkte gegen Wünsche eintauschen, zusammen mit der Erfolgswelt','Swap points for wishes, together with the progress hub'],
 connected:['Verbundene Haushalte','Connected Households','Medikamente, Termine und Betreuungsplan mit einem anderen Alltagshub teilen','Share medicines, appointments and the care plan with another Alltagshub'],
 homeoffice:['Homeoffice & Urlaub','Home Office & Time Off','Wer arbeitet wann zu Hause, wer hat frei und welche Aufgaben passen dann','Who works from home and when, who has time off and which tasks fit then'],
 timetable:['Schule & Uni','School & Uni','Stundenplan, Hausaufgaben, Prüfungen, Noten und was mitkommt','Timetable, homework, exams, grades and what to pack'],
 trips:['Reisen & Packlisten','Trips & Packing Lists','Packliste für jede Person, Wetter am Ziel und alles, was vor der Abfahrt zu tun ist','A packing list for everyone, the weather there and everything to do before leaving'],
 kitty:['Gemeinsame Kasse','Shared Kitty','Wer hat bezahlt, wer schuldet wem wie viel, auch direkt vom Kassenbon','Who paid, who owes whom how much, straight from the receipt too'],
 booking:['Reservieren','Booking','Waschmaschine, Bad, Parkplatz oder Wohnzimmer für eine Zeit reservieren','Reserve the washing machine, bathroom, parking space or living room for a while'],
 polls:['Abstimmungen','Polls','Gemeinsam entscheiden, am Handy und am Wanddisplay','Decide together, on the phone and on the wall display'],
 board:['Pinnwand','Board','Hausregeln, WLAN, Kontakte und Zählerstände','House rules, Wi-Fi, contacts and meter readings'],
 moves:['Einzug & Auszug','Moving In & Out','Aufgaben übergeben, Kasse klären und Kaution notieren','Hand over tasks, settle the kitty and note the deposit'],
 medicine:['Medikamente','Medicines','Erinnerung, Vorrat und wer was wann gegeben hat','Reminders, stock and who gave what and when'],
 vitals:['Gesundheitswerte','Health Readings','Blutzucker, Blutdruck und Puls mit Tagesplan, Hinweisen und Verlauf, privat für jede Person','Blood sugar, blood pressure and pulse with a plan, hints and history, private for each person'],
 cycle:['Zyklustagebuch','Cycle Diary','Periode, Befinden und Schätzung, privat für jede Person','Period, how you feel and estimates, private for each person']
};
const MARK='<path d="M4 4h16v16H4z"/>';
/** The same entries as before, sorted into the shared groups. Own pages and the administration stay as they are. */
export function sortGroups(groups,t){
 const own=groups.filter(g=>!CLUSTERS.some(c=>c[0]===g[0])),items=groups.filter(g=>!own.includes(g)).flatMap(g=>g[3].map(x=>[x,g[0]])),out=[];
 for(const [id,de,en,keys] of CLUSTERS){
  const old=groups.find(g=>g[0]===id),rank=x=>{const i=keys.indexOf(x[0]);return i<0?99:i},known=x=>CLUSTERS.some(c=>c[3].includes(x));
  const list=items.filter(([x,from])=>known(x[0])?keys.includes(x[0]):from===id).map(x=>x[0]).sort((a,b)=>rank(a)-rank(b));
  if(list.length)out.push([id,id==='family'&&old?.[1]||t(de,en),old?.[2]||MARK,list]);
 }
 return [...out,...own];
}
export function installAreas(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en;
 for(const name of ['navigationGroups','demoNavigationGroups']){const base=Panel.prototype[name];if(base)Panel.prototype[name]=function(...args){return sortGroups(base.apply(this,args),t)}}
 // The menu above the page has room for about six entries. The later groups then share one menu, still under their names.
 const LATE=['away','living','health'],navigation=Panel.prototype.navigation;
 Panel.prototype.navigation=function(demo=false){
  const key=demo?'demoNavigationGroups':'navigationGroups',groups=this[key](),late=groups.filter(g=>LATE.includes(g[0]));if(groups.length<7||late.length<2)return navigation.call(this,demo);
  const all=['more',t('Mehr','More'),MARK,late.flatMap(g=>g[3])],own=Object.getOwnPropertyDescriptor(this,key);
  this[key]=()=>groups.filter(g=>!LATE.includes(g[0])).flatMap(g=>g[0]==='admin'?[all,g]:[g]).concat(groups.some(g=>g[0]==='admin')?[]:[all]);
  let html;try{html=navigation.call(this,demo)}finally{if(own)Object.defineProperty(this,key,own);else delete this[key]}
  for(const [,label,,rows] of late){const mark=demo?'data-id="'+rows[0][0]+'"':'<button data-action="'+rows[0][0]+'"',menu=html.indexOf('data-nav-focus="more"'),at=html.indexOf(mark,menu),start=html.lastIndexOf('<button',at);if(at>0)html=html.slice(0,start)+'<span class="nav-dropdown-label">'+label.replace(/&/g,'&amp;')+'</span>'+html.slice(start)}
  return html;
 };
}
/** The list of modules in the settings: grouped, with a symbol and one sentence each. */
export function describeModules(p,t){
 const box=p.shadowRoot.querySelector('.module-settings'),grid=box?.querySelector(':scope>.module-settings-grid');if(!grid||box.querySelector('.module-cluster'))return;
 const doc=p.ownerDocument,el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n},rest=new Map();
 for(const item of [...grid.children]){const input=item.querySelector('[data-pref$="_enabled"]');if(input)rest.set(input.dataset.pref.slice(0,-8),[item,input])}
 for(const [id,de,en,keys] of CLUSTERS){
  const rows=keys.filter(k=>rest.has(k)).map(k=>{const row=rest.get(k);rest.delete(k);return [k,...row]});if(!rows.length)continue;
  const part=el('div','','module-cluster'),head=el('div','','module-cluster-head'),count=el('small'),list=el('div','','module-settings-grid');part.dataset.cluster=id;
  const tell=()=>{count.textContent=rows.filter(x=>x[2].checked).length+' '+t('von','of')+' '+rows.length+' '+t('eingeschaltet','switched on')};tell();
  for(const [key,item,input] of rows){
   const info=MODULE_INFO[key],text=input.closest('label')?.querySelector('span');
   if(info&&text){const words=el('span','','module-words'),hint=el('small',t(info[2],info[3]));words.append(el('strong',t(info[0],info[1])),hint);text.replaceChildren(navIconSvg(doc,key),words);text.classList.add('module-text')}
   input.addEventListener('change',tell);list.append(item);
  }
  head.append(el('h4',t(de,en)),count);part.append(head,list);grid.before(part);
 }
 if(!grid.children.length)grid.remove();
}

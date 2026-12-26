// The look back on the year, told like a story: one big number per page, tapped through at your own
// pace. The start page offers it from New Year's Eve to 6 January, the statistics page from December
// to the end of January. The server counts and decides what this person may see. It comes back every
// year by itself.
import {el,button} from './wall-widgets.js?v=0.91.0-beta.14';
import {rowMenu} from './menu-ui.js?v=0.91.0-beta.14';
import {formatMoney} from './money.js?v=0.91.0-beta.14';
import {distance,distanceUnit} from './units.js?v=0.91.0-beta.14';

const states=new WeakMap(),installed=new WeakSet();
/** Which year is on, and where: `home` for the start page, `stats` for the statistics page. */
export function reviewSeason(today){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(today||''));if(!m)return null;
 const year=+m[1],month=+m[2],day=+m[3];
 if(month===12)return {year,home:day===31,stats:true};
 if(month===1)return {year:year-1,home:day<=6,stats:true};
 return null;
}
const language=p=>{const v=p.hass?.locale?.language||p.hass?.language||p.getAttribute?.('lang')||'en';try{return Intl.getCanonicalLocales(v)[0]}catch{return 'en'}};
const number=(p,n)=>new Intl.NumberFormat(language(p),{maximumFractionDigits:0}).format(n);
const dateText=(p,iso,options)=>new Intl.DateTimeFormat(language(p),{timeZone:'UTC',...options}).format(new Date(iso+'T12:00:00Z'));
const dayText=(p,iso)=>dateText(p,iso,{day:'numeric',month:'long'});
const monthText=(p,year,i,month)=>dateText(p,year+'-'+String(i+1).padStart(2,'0')+'-15',{month});

/** The pages of the story. Every page stands for something that really happened, so quiet areas leave none. */
export function reviewPages(p,t,data,name=''){
 const pages=[],us=!!data.household,main=data.household||data.personal,year=data.year,lines=(...rows)=>rows.filter(Boolean);
 const count=n=>number(p,n)+' ×';
 pages.push({id:'start',tone:'sage',kicker:t('Jahresrückblick','Year in review'),big:String(year),title:us?t('Das war euer Jahr.','That was your year together.'):t('Das war dein Jahr.','That was your year.'),
  lines:lines(main.first>year+'-01-31'&&[t('Mit dabei seit','With you since'),dayText(p,main.first)],!data.final&&[t('Das Jahr läuft noch. Am 31. Dezember ist der Rückblick komplett.','The year is still running. The review is complete on 31 December.')])});
 pages.push({id:'tasks',tone:'plum',kicker:t('Geschafft','Done'),big:number(p,main.total),title:us?t('Aufgaben habt ihr zusammen erledigt.','tasks you finished together.'):t('Aufgaben hast du erledigt.','tasks you finished.'),
  lines:lines(us&&data.personal?.total>0&&[t('Davon von dir','Done by you'),number(p,data.personal.total)],main.goals>0&&[t('Gemeinsame Ziele erreicht','Shared goals reached'),number(p,main.goals)])});
 const top=Math.max(...main.months);
 if(main.months.filter(Boolean).length>1){const i=main.months.indexOf(top);pages.push({id:'months',tone:'blue',kicker:t('Monat für Monat','Month by month'),big:monthText(p,year,i,'long'),title:t('war der fleißigste Monat.','was the busiest month.'),months:main.months,top:i,
  lines:lines(main.best&&[t('Am meisten an einem Tag','Most in one day'),dayText(p,main.best.date)+': '+number(p,main.best.count)])})}
 const habits=main.tasks||[];
 if(habits.length)pages.push({id:'habits',tone:'clay',kicker:t('Am häufigsten','Most often'),big:habits[0].name,user:true,title:t('kam am häufigsten dran.','came up most often.'),list:habits.map(x=>[x.name,count(x.count)]),
  note:main.since>year+'-01-01'?[t('Gezählt seit','Counted since'),dayText(p,main.since)]:null});
 const k=data.kitchen;
 if(k&&(k.cooked>0||k.planned_days>0)){const dish=k.top;pages.push({id:'kitchen',tone:'green',kicker:t('Aus der Küche','From the kitchen'),big:dish?dish.name:number(p,k.cooked||k.planned_days),user:!!dish,
  title:dish?t('war euer Lieblingsessen.','was your favourite dish.'):k.cooked?t('mal habt ihr aus euren Rezepten gekocht.','times you cooked from your recipes.'):t('Tage mit geplantem Essen.','days with a meal plan.'),
  lines:lines(dish&&[k.cooked?t('So oft gekocht','Times cooked'):t('So oft im Essensplan','Times on the meal plan'),count(dish.count)],k.recipes>1&&[t('Verschiedene Rezepte','Different recipes'),number(p,k.recipes)],dish&&k.planned_days>0&&[t('Tage mit geplantem Essen','Days with a meal plan'),number(p,k.planned_days)])})}
 const s=data.shopping;
 if(s)pages.push({id:'shopping',tone:'blue',kicker:t('Eingekauft','Shopping'),big:number(p,s.count),title:t('Einkäufe habt ihr eingetragen.','shopping trips you noted down.'),
  lines:lines(s.store&&[t('Am häufigsten bei','Most often at'),s.store.name],s.item&&[t('Am häufigsten im Wagen','Most often in the trolley'),s.item.name],s.cents>0&&[t('Zusammen','In total'),formatMoney(s.cents/100,language(p))])});
 const v=data.vehicles;
 if(v)pages.push({id:'car',tone:'clay',kicker:t('Unterwegs','On the road'),big:v.km>0?number(p,distance(v.km))+' '+distanceUnit():number(p,v.stops),title:v.km>0?t('seid ihr gefahren.','you have driven.'):t('mal getankt oder geladen.','times you refuelled or charged.'),
  lines:lines(v.km>0&&[t('Getankt oder geladen','Refuelled or charged'),count(v.stops)],v.cents>0&&[t('Zusammen','In total'),formatMoney(v.cents/100,language(p))])});
 pages.push({id:'end',tone:'sage',kicker:t('Danke','Thank you'),big:name||String(year+1),user:!!name,title:data.final?t('Auf ein gutes neues Jahr!','Here’s to a good new year!'):t('Bis zum 31. Dezember!','See you on 31 December!'),lines:[],end:true});
 return pages;
}

function scope(p){return JSON.stringify([p.hass?.user?.id||'',p.accessEpoch||0,p.accessSession||''])}
function allowed(p){return !!(p.isConnected!==false&&p.hass?.user?.id&&p.data?.access&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.wizard&&!p.wallMode&&!p.platformPanel&&!p.hasAttribute?.('data-access-covered')&&(!p.data.access.restricted||p.data.access.role==='child'))}
const key=(p,year)=>'alltagshub:year-review:v1:'+year+':'+encodeURIComponent(p.hass?.user?.id||'');
function hidden(p,year){try{return p.ownerDocument.defaultView.localStorage.getItem(key(p,year))==='hidden'}catch{return false}}
function hide(p,year){try{p.ownerDocument.defaultView.localStorage.setItem(key(p,year),'hidden')}catch{/* a private window simply shows it again */}}

async function load(p,t,season){
 const id=scope(p)+season.year+p.data.today,old=states.get(p);if(old?.id===id)return;
 const s={id,data:null};states.set(p,s);
 try{const data=await p.request('home',{action:'year_review'});if(states.get(p)!==s||scope(p)+season.year+p.data?.today!==id)return;s.data=data?.ready===true&&data.year===season.year?data:null}catch{/* the start page is complete without it */}
 if(s.data&&allowed(p))place(p,t);
}

function openReview(p,t,data){
 if(p.activeDialog||!p.isConnected)return;
 const child=p.data.access.role==='child',me=child?p.data.access.display_name:(p.data.people||[]).find(x=>x.id===p.data.self_person)?.name,pages=reviewPages(p,t,data,me||'');let at=0;
 const dialog=el(p,'dialog',null,'year-review'),previous=p.shadowRoot.activeElement,bar=el(p,'div',null,'year-bar'),top=el(p,'div',null,'year-top'),stage=el(p,'div',null,'year-stage'),foot=el(p,'div',null,'year-foot');
 dialog.setAttribute('aria-label',t('Jahresrückblick','Year in review')+' '+data.year);bar.setAttribute('aria-hidden','true');for(const _ of pages)bar.append(el(p,'i'));
 let done=false;const finish=()=>{if(done)return;done=true;p.activeDialog=null;try{dialog.close()}catch{/* already closed */}dialog.remove();if(p.dialogRenderPending){p.dialogRenderPending=false;if(p.isConnected)p.render()}
  const back=previous?.isConnected?previous:p.shadowRoot?.querySelector('[data-year-open]');back?.focus({preventScroll:true})};
 p.activeDialog={element:dialog,finish};
 const back=button(p,t('Zurück','Back'),()=>go(at-1),'year-back'),next=button(p,'',()=>at===pages.length-1?finish():go(at+1),'year-next'),close=button(p,'✕',finish,'year-close');close.setAttribute('aria-label',t('Schließen','Close'));
 function go(i){
  if(done||i<0||i>=pages.length)return;const step=i-at;at=i;const page=pages[i];dialog.dataset.tone=page.tone;dialog.dataset.page=page.id;
  [...bar.children].forEach((n,k)=>{n.dataset.seen=String(k<=i)});
  const box=el(p,'div',null,'year-page');box.dataset.step=step<0?'back':'next';
  const head=el(p,'h2',null,'year-head'),big=el(p,'span',page.big,'year-big');big.dataset.noI18n='';if(page.big.length>6)big.dataset.long=page.big.length>22?'very':page.big.length>10?'true':'word';head.tabIndex=-1;head.append(big,' ',el(p,'span',page.title,'year-title'));
  box.append(el(p,'p',page.kicker,'year-kicker'),head);
  if(page.months){const chart=el(p,'ol',null,'year-months'),max=Math.max(1,...page.months);
   page.months.forEach((n,k)=>{const li=el(p,'li');li.dataset.noI18n='';li.style.setProperty('--h',String(n/max));if(k===page.top)li.dataset.top='';li.setAttribute('aria-label',monthText(p,data.year,k,'long')+': '+number(p,n));li.append(el(p,'b',k===page.top?number(p,n):''),el(p,'i'),el(p,'small',monthText(p,data.year,k,'narrow')));chart.append(li)});box.append(chart)}
  if(page.list){const list=el(p,'ol',null,'year-list');page.list.forEach(([name,value])=>{const li=el(p,'li');li.dataset.noI18n='';li.append(el(p,'span',name),el(p,'b',value));list.append(li)});box.append(list)}
  if(page.lines?.length){const facts=el(p,'dl',null,'year-facts');for(const [label,value] of page.lines){const row=el(p,'div');row.append(el(p,'dt',label));if(value!==undefined){const dd=el(p,'dd',value);dd.dataset.noI18n='';row.append(dd)}facts.append(row)}box.append(facts)}
  if(page.note){const note=el(p,'p',null,'year-note'),day=el(p,'span',page.note[1]);day.dataset.noI18n='';note.append(el(p,'span',page.note[0]),' ',day);box.append(note)}
  stage.replaceChildren(box);stage.scrollTop=0;back.disabled=i===0;next.textContent=i===pages.length-1?t('Fertig','Done'):t('Weiter','Next');
  head.focus({preventScroll:true});
 }
 for(const event of ['click','input','change'])dialog.addEventListener(event,e=>e.stopPropagation());
 dialog.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='ArrowRight')go(at+1);else if(e.key==='ArrowLeft')go(at-1)});
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish()});dialog.addEventListener('close',finish);
 // A swipe or a tap on the page goes on, like in every story. The buttons below do the same.
 let from=null;stage.addEventListener('pointerdown',e=>{from=e.isPrimary?[e.clientX,e.clientY]:null});stage.addEventListener('pointercancel',()=>{from=null});
 stage.addEventListener('pointerup',e=>{if(!from)return;const x=e.clientX-from[0],y=e.clientY-from[1];from=null;if(Math.abs(y)>30)return;if(x>50)go(at-1);else if(x<-50||Math.abs(x)<8&&at<pages.length-1)go(at+1)});
 top.append(bar,close);foot.append(back,next);dialog.append(top,stage,foot);p.shadowRoot.append(dialog);try{dialog.showModal();go(0)}catch{finish()}
}

function card(p,t,season,data,home){
 const box=el(p,'aside',null,'year-card'),copy=el(p,'div',null,'year-card-copy'),us=!!data.household,open=button(p,t('Ansehen','Take a look'),()=>openReview(p,t,data),'year-open');box.dataset.yearCard='';open.dataset.yearOpen='';
 const title=el(p,'strong',us?t('Euer Jahr','Your year together'):t('Dein Jahr','Your year')),year=el(p,'span',String(season.year));title.append(' ',year);
 copy.append(title,el(p,'small',data.final?t('Der Jahresrückblick ist da.','Your year in review is here.'):t('So sieht das Jahr bis jetzt aus.','This is the year so far.')));
 box.setAttribute('aria-label',t('Jahresrückblick','Year in review')+' '+season.year);const badge=el(p,'span','’'+String(season.year).slice(-2),'year-card-badge');badge.setAttribute('aria-hidden','true');badge.dataset.noI18n='';box.append(badge,copy,open);
 if(home&&p.data.access.role!=='child'){const off=button(p,t('Ausblenden','Hide'),()=>{hide(p,season.year);box.remove();p.notice=t('Ausgeblendet. Unter „Statistiken“ findest du den Rückblick noch bis Ende Januar.','Hidden. You can still find it under “Statistics” until the end of January.');p.render()});off.dataset.yearHide='';box.append(rowMenu(p,t('Mehr zum Jahresrückblick','More about the year in review'),[off]))}
 return box;
}
function place(p,t){
 const root=p.shadowRoot,main=root?.querySelector('main'),season=reviewSeason(p.data?.today);if(!main||root.querySelector('[data-year-card]'))return;
 if(!season||!allowed(p))return;
 const child=main.matches('.child-dashboard'),home=season.home&&(child||p.tab==='dashboard'&&!p.data.access.restricted)&&!p.dashboardDraft&&!hidden(p,season.year),stats=!child&&p.tab==='stats'&&season.stats;if(!home&&!stats)return;
 const s=states.get(p);if(s?.id!==scope(p)+season.year+p.data.today){load(p,t,season);return}if(!s.data)return;
 const box=card(p,t,season,s.data,home),anchor=main.querySelector(child?'.child-hero':':scope > .workspace-greeting, :scope > .pageintro');
 if(anchor)anchor.after(box);else main.prepend(box);
}
export function installYearReview(Panel,lang){
 if(installed.has(Panel))return;installed.add(Panel);
 const t=(de,en)=>lang==='de'?de:en,render=Panel.prototype.render;
 Panel.prototype.render=function(...args){const out=render.apply(this,args);try{place(this,t)}catch(err){console.warn('Alltagshub year review',err)}return out};
}

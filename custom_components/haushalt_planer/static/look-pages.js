// The new look on pages that need more than calmer surfaces: Today, Family, Finance and the child view.
// Existing parts are moved, never rebuilt, so every button keeps its handler and its permission check.
import {homeType} from './household-words.js?v=0.93.0-beta.7';
import {HOUSE_SCENE_CSS,RUN_MS,homeScene,lightOf,lights,seasonOf} from './house-scene.js?v=0.93.0-beta.7';
import {devicePresentation} from './device-ui.js?v=0.93.0-beta.7';
import {rowMenu} from './menu-ui.js?v=0.93.0-beta.7';
import {familyCircles,familyDay,profileOf} from './family-day.js?v=0.93.0-beta.7';
import {arrangeKids,KIDS_LOOK_CSS} from './look-kids.js?v=0.93.0-beta.7';
import {displayDate,displayMonth} from './design-system.js?v=0.93.0-beta.7';
import {money} from './flat-cards.js?v=0.93.0-beta.7';
const opened=new WeakMap();
const el=(p,tag,cls,text)=>{const n=p.ownerDocument.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};

// One window per task in the child view. More than eight tasks share the eight windows.
export function litWindows(done,total){const all=Math.min(8,Math.max(0,total)),share=total?Math.min(1,Math.max(0,done)/total):0;return {all,lit:done>=total?all:Math.min(all-1,Math.max(done>0?1:0,Math.floor(share*all)))}}
// Today's tasks of the person the start page shows, plus everything overdue.
export function dayCounts(p){
 const d=p.data||{},chosen=p.dashboardLayout?.person||'',person=(d.people||[]).some(x=>x.id===chosen)?chosen:'',mine=r=>!r.skipped&&(!person||r.person===person),rows=(d.rows||[]).filter(r=>r.date===d.today&&mine(r));
 return {open:rows.filter(r=>!r.done).length,done:rows.filter(r=>r.done).length,late:[...(d.rows||[]).filter(r=>r.date<d.today),...(d.overdue||[])].filter(r=>!r.done&&mine(r)).length};
}
// A chosen seasonal theme sets the scene, otherwise the date does.
const THEME_BASE={christmas:'winter',newyear:'winter',winter:'winter',easter:'spring',summer:'summer',autumn:'autumn',halloween:'autumn'};
const plays=new WeakMap();
function scene(p,hero,done,total){
 for(const old of hero.querySelectorAll(':scope>:is(.season-scene,.season-art)'))old.remove();
 hero.removeAttribute('data-season-stage');hero.removeAttribute('data-season-burst');
 const pref=devicePresentation(p)||{},mode=pref.scene||'garden';if(mode==='off'){hero.dataset.scene='off';return}
 const now=Date.now(),view=p.ownerDocument.defaultView,dark=p.getAttribute('data-theme')==='dark'||!p.hasAttribute('data-theme')&&!!view?.matchMedia?.('(prefers-color-scheme: dark)').matches,sun=lightOf(p.hass);
 const south=Number(p.hass?.config?.latitude)<0,dated=seasonOf(p.data?.today,p.data?.preferences?.seasonal_greetings!==false,south),season=THEME_BASE[pref.accent]?{base:THEME_BASE[pref.accent],season:pref.accent,candles:0}:dated;
 const light=mode==='house'?(dark?'night':'day'):pref.light==='sun'?sun:dark?'night':sun==='day'?'day':'gold';
 // The picture moves for a few seconds after the page opened and rests then. Drawing the page again goes on where it was.
 const day=(p.data?.today||'')+'|'+(p.dashboardLayout?.person||''),old=plays.get(p),play=old?.day===day?old:{day,start:now,left:null,lit:null,party:0};if(play!==old&&old){clearTimeout(old.timer);clearTimeout(old.end)}plays.set(p,play);
 if(p.lookLeft){play.start=now;p.lookLeft=false}
 const left=total-done,lit=lights(done,total),mine=now-(p.lastTick||0)<4000;
 // Only something ticked off here switches a light on with a glow, and the last one is celebrated once a day.
 if(mine&&play.left!==null&&left<play.left){play.start=now;if(left===0&&!play.party)play.party=now}
 const before=mine&&play.lit!==null&&play.lit<lit?play.lit:lit;play.left=left;play.lit=lit;
 const art=el(p,'div','hs look-scene');art.setAttribute('aria-hidden','true');Object.assign(art.dataset,{base:season.base,season:season.season,light,mode});hero.dataset.scene=mode;hero.dataset.light=light;
 art.innerHTML=homeScene({season,light,lit:before,home:homeType(p),mode,finale:play.party>0&&now-play.party<2600});hero.prepend(art);
 if(before<lit)view?.requestAnimationFrame(()=>{for(const place of art.querySelectorAll('.hs-place'))[...place.querySelectorAll('.hs-light')].forEach((n,i)=>n.classList.toggle('lit',i<lit))});
 const ran=now-play.start;art.style.setProperty('--ran',(ran/1000).toFixed(2)+'s');if(play.party)art.style.setProperty('--party',((now-play.party)/1000).toFixed(2)+'s');
 clearTimeout(play.end);if(pref.motion!==false&&ran<RUN_MS){art.classList.add('run');play.end=setTimeout(()=>art.classList.remove('run'),RUN_MS-ran);play.end?.unref?.()}
}
function today(p,t,main){
 const hero=main.querySelector(':scope>.dashboard-hero');if(!hero)return;
 p.setAttribute('data-look-page','today');hero.classList.add('look-home');
 const {open,late,done}=dayCounts(p),left=open+late,total=left+done,text=hero.querySelector('h2')?.parentElement,line=text?.querySelector('p');
 if(line&&!p.demoActive){
  // The house tells what is open today, so the line keeps the date and what is overdue.
  const parts=line.textContent.split(' · ');if(parts.length>1)line.textContent=[parts[0],...parts.slice(1).filter(x=>/überfällig|overdue/i.test(x))].join(' · ');
  if(total)line.after(el(p,'p','look-light',left===0?homeType(p)==='apartment'?t('Alles geschafft. In der ganzen Wohnung brennt Licht.','All done. Every window is lit.'):t('Alles geschafft. Im ganzen Haus brennt Licht.','All done. Every window is lit.'):t('Heute offen','Open today')+': '+left+' '+(left===1?t('Aufgabe','task'):t('Aufgaben','tasks'))));
 }
 // "Guten Abend," stays one unit, the name follows on the next line when there is no room.
 const title=hero.querySelector('h2'),said=title&&!title.children.length?/^(.+?), (.+)$/.exec(title.textContent):null;
 if(said){const hello=el(p,'span','look-hello',said[1]),name=el(p,'span','',said[2]);hello.append(',');name.dataset.noI18n='';title.replaceChildren(hello,' ',name)}
 const words=hero.querySelector('h2')?.parentElement;if(words&&words!==hero)words.classList.add('look-words');
 scene(p,hero,done,total);
 // The wall display keeps its own labelled link in the greeting. Arranging the page waits behind the three dots, as on every other page.
 const gear=hero.querySelector('.studio-customize'),wall=hero.querySelector('.wall-launch');
 if((gear||wall)&&!hero.querySelector('.page-more')){
  const items=[];
  if(wall){const again=p.ownerDocument.createElement('button');again.type='button';again.textContent=t('Wandmodus','Wall Display');again.dataset.wallLaunch='';again.dataset.menuIcon='device';again.onclick=()=>wall.click();items.push(again)}
  if(gear){const box=gear.parentElement;gear.replaceChildren(t('Startseite anpassen','Customize Start Page'));gear.className='';gear.dataset.menuIcon='list';items.push(gear);if(box!==hero&&!box.children.length)box.remove()}
  const menu=rowMenu(p,t('Weitere Aktionen','More Actions'),items);menu.classList.add('page-more');hero.append(menu);
  // On a phone the header and the greeting stand right below each other. There these entries open the header menu, so there is one row of dots.
  const top=p.shadowRoot.querySelector('.header-more-menu');
  if(top&&!top.querySelector('[data-look-start]'))top.prepend(...items.map(item=>{const b=p.ownerDocument.createElement('button');b.type='button';b.textContent=item.textContent;b.dataset.menuIcon=item.dataset.menuIcon;b.dataset.lookStart='studioEdit' in item.dataset?'edit':'';b.onclick=()=>{const box=b.closest('details');if(box)box.open=false;item.click()};return b}));
 }
 // Tasks and appointments come first, hints after them.
 const leash=main.querySelector(':scope>.pet-leash');if(leash)hero.after(leash);
 const hints=main.querySelector('.experience-today>.today-attention');if(hints)hints.parentElement.append(hints);
}

function family(p,t,main){
 const list=main.querySelector('.experience-profile-list'),spaces=main.querySelector(':scope>[data-page-section="private-spaces"]'),head=main.querySelector(':scope>.pageintro');
 if(!spaces||!head||!list&&p.privateItems?.length)return;
 p.setAttribute('data-look-page','family');
 const people=el(p,'div','look-people');people.setAttribute('role','group');people.setAttribute('aria-label',t('Person wählen','Choose a Person'));
 people.append(...list?.querySelectorAll('[data-experience-profile]')||[]);list?.closest('details')?.remove();
 const who=familyCircles(p,t,people);
 const add=spaces.querySelector(':scope>.head [data-action="private-new-record"]');
 if(add){add.replaceChildren(el(p,'span','experience-avatar','+'),el(p,'span','',p.privateItems?.length?t('Weiteres privates Profil','Another Private Profile'):t('Privates Profil','Private Profile')));add.classList.remove('active');add.addEventListener('click',()=>{p.familyPick=null},true);people.append(add)}
 const bar=main.querySelector(':scope>.studio-toolbar');(bar||head).after(people);
 const agenda=main.querySelector(':scope>.experience-family-agenda'),profile=[...main.querySelectorAll(':scope>section')].find(x=>x.querySelector(':scope>.private-actions>[data-action="private-new-event"]'));
 const day=who&&familyDay(p,t,who);if(day){people.after(day);if(p.privateRecord&&profileOf(p.privateItems,who)?.id!==p.privateId)p.setAttribute('data-family-only','')}
 if(agenda){
  (day||people).after(agenda);agenda.classList.add('look-first');
  const title=agenda.querySelector('.head h2'),row=agenda.querySelector('.head');if(title)title.textContent=who?t('Private Termine','Private Appointments'):t('Diese Woche','This Week');agenda.querySelector('.head small')?.remove();
  const kinds=[...(profile?.querySelectorAll(':scope>.private-actions>button')||[]),...agenda.querySelectorAll('.family-quick-actions>button')];
  if(row&&kinds.length){
   const menu=el(p,'details','row-more look-enter'),items=el(p,'div','row-more-list');menu.append(el(p,'summary','',t('Eintragen','Add')),items);
   for(const b of kinds){b.classList.remove('active');b.querySelector('span[aria-hidden]')?.remove();b.dataset.menuIcon??='add';items.append(b)}
   row.append(menu);profile?.querySelector(':scope>.private-actions')?.remove();agenda.querySelector('.family-quick-actions')?.remove();
  }
 }
 // Who may see what, backups and deleting come last.
 spaces.querySelector(':scope>.head')?.remove();
 if(profile){profile.classList.add('look-profile');main.append(profile)}
 main.append(spaces);
}

function fold(p,section,key,sum=''){
 const head=section.querySelector(':scope>.head')||section.querySelector(':scope>h2');if(!head)return;
 const title=head.matches('h2')?head:head.querySelector('h2'),open=opened.get(p)||opened.set(p,new Set()).get(p);
 const details=el(p,'details','look-fold'),summary=el(p,'summary');summary.append(title);if(sum)summary.append(el(p,'small','',sum));
 const body=el(p,'div','look-fold-body');body.append(...section.childNodes);details.append(summary,body);section.append(details);section.classList.add('look-folded');
 details.open=open.has(key);summary.addEventListener('click',()=>details.open?open.delete(key):open.add(key));details.addEventListener('toggle',()=>{if(details.isConnected)details.open?open.add(key):open.delete(key)});
}
function finance(p,t,main){
 const part=k=>main.querySelector(':scope>[data-page-section="'+k+'"]'),spaces=part('private-spaces'),overview=part('finance-overview'),head=main.querySelector(':scope>.pageintro');
 if(!spaces||!overview||!head)return;
 p.setAttribute('data-look-page','finance');
 const band=el(p,'section','look-band'),row=el(p,'div','look-band-row'),book=spaces.querySelector('[data-private-select]')?.closest('label'),month=overview.querySelector('[data-private-filter="month"]'),add=spaces.querySelector('[data-action="private-new-entry"]');
 if(book){
  const select=book.querySelector('select'),caption=el(p,'span','look-book-name',select.selectedOptions[0]?.textContent||p.privateRecord?.name);
  caption.setAttribute('aria-hidden','true');book.append(caption);row.append(book);
 }
 if(month){
  const box=el(p,'div','look-month'),step=(by,label,sign)=>{const b=el(p,'button','look-step',sign);b.type='button';b.setAttribute('aria-label',label);b.addEventListener('click',()=>{const [y,m]=(month.value||p.privateRecord?.month||'').split('-').map(Number);if(!y)return;const d=new Date(Date.UTC(y,m-1+by,1));month.value=d.toISOString().slice(0,7);month.dispatchEvent(new Event('change',{bubbles:true}))});return b};
  month.setAttribute('aria-label',t('Monat','Month'));const old=month.closest('label');box.append(step(-1,t('Voriger Monat','Previous Month'),'‹'),month,step(1,t('Nächster Monat','Next Month'),'›'));old?.remove();row.append(box);
 }
 const planned=overview.querySelector('.finance-planned-balance'),amount=planned?.querySelector('strong'),account=p.privateRecord?.account_summary;
 const main2=el(p,'div','look-band-main'),sum=el(p,'div','look-sum'),numbers=overview.querySelector('.private-metrics');
 const ledger=account&&p.ledgerBook===p.privateRecord.id;
 band.append(row);
 if(account){
  const toggle=el(p,'button','look-toggle',ledger?t('Kontostand anzeigen','Show account balance'):t('Monatssaldo anzeigen','Show monthly balance'));
  toggle.type='button';toggle.addEventListener('click',()=>{p.ledgerBook=ledger?'':p.privateRecord.id;p.render();p.shadowRoot.querySelector('.look-toggle')?.focus({preventScroll:true})});
  if(!ledger){
   sum.append(el(p,'span','bank-context',t('Kontostand inkl. Rücklagen','Account balance incl. reserves')),el(p,'strong','',money(p,account.bank)),el(p,'small','bank-source',t('Letzter Abgleich','Last bank check')+' · '+displayDate(account.date)));
  }
  sum.append(toggle);
 }
 if(!account||ledger){
  if(amount){sum.prepend(amount,el(p,'span','',t('Monatssaldo inkl. Planung','Monthly balance incl. planned entries')));planned.remove()}
 }
 main2.append(sum);if(add)main2.append(add);band.append(main2);
 if(account&&!ledger){
  const metrics=el(p,'div','private-metrics');
  for(const [name,value] of [[t('Beiträge laut Plan','Contributions due'),account.due],[t('Eingezahlt','Paid in'),account.paid],[t('Rechnungen bezahlt','Bills paid'),account.expenses]]){
   const tile=el(p,'div','private-metric');tile.append(el(p,'small','',name),el(p,'strong','',money(p,value)));metrics.append(tile);
  }
  if(p.privateRecord.month<account.first)band.append(el(p,'strong','look-period',t('Kostenplan ab ','Cost plan from ')+displayMonth(account.first)));
  else band.append(el(p,'strong','look-period',t('Für ','For ')+displayMonth(p.privateRecord.month)),metrics);
  const links=el(p,'div','account-links');
  for(const [part,title] of [['pots',t('Unterkonten','Savings pots')],['plan',t('Kostenplan','Cost plan')],['check',t('Abgleich','Bank check')]]){
   const b=el(p,'button','',title);b.type='button';b.dataset.action='finance-shortcut';b.dataset.accountPart=part;links.append(b);
  }
  if(account.next){
   const quick=el(p,'button','look-pay',t('Einzahlungen für ','Contributions for ')+displayMonth(account.next));
   quick.type='button';quick.dataset.action='finance-contributions';quick.dataset.contributionMonth=account.next;band.append(quick);
  }
  band.append(links);
  const title=part('finance-ledger')?.querySelector('h2');
  if(title)title.append(el(p,'small','', ' · '+t('Buchungsdatum','Booking date')));
 }else{
  if(numbers)band.append(numbers);
  for(const small of overview.querySelectorAll(':scope>small'))if(small.textContent.trim())band.append(small);
 }
 overview.replaceChildren(band);overview.classList.add('look-overview');head.after(overview);
 // Where the money goes, then the latest bookings, then everything else as one row each.
 const charts=[...main.querySelectorAll(':scope>.private-chart')],category=charts[0],r=p.privateRecord||{},budgets=part('finance-budgets');
 // Each entry keeps its amount in sight. Edit and delete wait behind the three dots.
 for(const row of main.querySelectorAll('.private-row')){const acts=row.querySelector(':scope>.private-row-actions'),buttons=[...acts?.querySelectorAll(':scope>button')||[]];if(buttons.length>1){acts.append(rowMenu(p,t('Weitere Aktionen','More Actions')+' · '+(row.querySelector('strong')?.textContent||''),buttons));row.classList.add('look-row')}}
 let last=overview;for(const x of [r.budgets?.length?budgets:null,r.categories?.length?category:null,part('finance-account'),part('finance-ledger')])if(x){last.after(x);last=x}
 for(const [key,count] of [['finance-budgets',r.budgets?.length],['finance-contracts',r.contracts?.length],['finance-goals',r.goals?.length],['finance-recurring',r.templates?.length],['finance-bank',0],['finance-annual',0],['finance-splits',0],['finance-pro',0],['finance-archive',0],['finance-milestones',0]]){const s=part(key);if(s&&!(key==='finance-budgets'&&count))fold(p,s,key,count?String(count):'')}
 charts.forEach((x,i)=>{if(x!==category||!r.categories?.length)fold(p,x,'chart'+i)});
 // Export, access and deleting stay together at the end.
 spaces.querySelector(':scope>.head')?.remove();if(!spaces.children.length)spaces.remove();else main.append(spaces);
}
// Every page head looks the same: title on the left, the main action, then the three dots at the edge.
function heads(p,t,main){
 const intro=main.querySelector('.pageintro:not(.look-home)'),gear=intro?.querySelector('.page-studio-customize');let list=intro?.querySelector('.row-more-list,.calendar-more-list');
 if(gear){
  const name=gear.getAttribute('aria-label')||gear.title||t('Seite anpassen','Customize Page'),holder=gear.parentElement;gear.replaceChildren(name);gear.className='';gear.dataset.menuIcon='list';
  if(!list){const menu=rowMenu(p,t('Weitere Aktionen','More Actions'),[]);menu.classList.add('page-more');holder.after(menu);list=menu.querySelector('.row-more-list')}
  list.append(gear);if(!holder.children.length)holder.remove();
 }
 // Adding something is the main action of a page and looks like it everywhere.
 for(const b of intro?.querySelectorAll('button')||[])if(/^\+\s/.test(b.textContent.trim())&&!b.closest('details'))b.classList.add('active');
 if(intro&&intro.children.length<5&&intro.querySelectorAll(':scope>.page-actions button').length<2)intro.classList.add('look-head');
}
// The numbers of a page stand side by side in one calm card below its title, the word below its number.
const PLAIN={Offen:'offen',Erledigt:'erledigt','Offener Aufwand':'Aufwand','Im Einkaufswagen':'im Wagen',Gesamt:'gesamt','Unter Mindestbestand':'unter Mindestbestand'};
function tallies(p,t,main){
 const intro=main.querySelector('.pageintro.look-head');
 for(const box of main.querySelectorAll('.metrics')){
  const cells=[...box.children];if(!cells.length||!cells.every(x=>x.children.length===2&&x.firstElementChild.localName==='small'&&x.lastElementChild.localName==='b'))continue;
  // Only zeros say nothing. The empty list below already tells it.
  if(cells.every(x=>/^0\D*$/.test(x.lastElementChild.textContent.trim()))){box.classList.add('look-empty');continue}
  box.classList.add('look-tally');if(t('de','en')==='de')for(const x of cells){const small=x.firstElementChild,word=PLAIN[small.textContent.trim()];if(word)small.textContent=word}
  if(intro&&box.parentElement===main){
   intro.after(box);intro.classList.add('has-tally');
   // Your own name says nothing new above your own list. Another person's name stays.
   const line=intro.querySelector('h2+p'),own=(p.data?.people||[]).find(x=>x.id===p.data?.self_person)?.name;if(p.tab==='my-tasks'&&own&&line?.textContent.trim()===own)line.classList.add('look-empty');
   // Open and done together show how far you are.
   const [open,done]=cells.map(x=>parseInt(x.lastElementChild.textContent,10));
   if(p.tab==='my-tasks'&&open+done>0){const bar=el(p,'i','look-tally-bar'),part=el(p,'i');bar.setAttribute('aria-hidden','true');part.style.inlineSize=Math.round(done/(open+done)*100)+'%';bar.append(part);box.append(bar)}
  }
 }
}
// Short explanations are one sentence. They stand below the heading as text, without a button to open them.
function settings(main){
 for(const text of main.querySelectorAll('.setting-info>p'))text.hidden=false;
 for(const group of main.querySelectorAll('.settings-content')){const info=group.querySelector(':scope>.setting-info'),time=group.querySelector('[data-pref="planned_time"],[data-field="planned_time"]')?.closest('label,.checkline'),head=time?.previousElementSibling;if(info&&time&&head&&/^H\d$/.test(head.tagName))head.after(info)}
}
// One filled main action, one quiet action beside a heading. Everything else that stands alone is a row like the parts that open.
const ACTION_ROWS='.experience-journey,.ingredient-panel>.experience-journey,.meal-templates,.care-section>.care-footer:not(.cyc-save),.experience-today-tasks,.experience-agenda,.family-plan-shortcut,.alltagshub-ai>details,.organization-view>section,.intelligent-today';
function actionRows(p,t,main){
 const templates=main.querySelector('.meal-templates');if(templates){for(const b of templates.querySelectorAll(':scope>.head>button,:scope>.meal-impact-preview>button'))templates.append(b);templates.querySelector(':scope>.meal-impact-preview:empty')?.remove()}
 for(const box of main.querySelectorAll(ACTION_ROWS))for(const b of box.querySelectorAll(':scope>button,:scope>a')){
  if(b.matches('.active,.primary,.danger-button,[aria-pressed],[aria-expanded],.taskcheck,.workspace-row-check')||!b.textContent.trim())continue;
  b.classList.add('look-link');if(/^\+/.test(b.textContent.trim()))b.classList.add('look-plus');
 }
 // A list entry keeps its first action in sight, the others wait behind the dots.
 for(const row of main.querySelectorAll('.org-reminder-row')){const acts=row.querySelector(':scope>.org-actions'),all=[...acts?.querySelectorAll(':scope>button')||[]];if(all.length>1)acts.append(rowMenu(p,t('Weitere Aktionen','More Actions')+' · '+(row.querySelector('strong')?.textContent||''),all.slice(1)))}
}
export function arrangePages(p,t){
 p.removeAttribute('data-look-page');p.removeAttribute('data-family-only');if(p.tab!=='dashboard')p.lookLeft=true;
 const main=p.shadowRoot.querySelector('main');if(!main)return;
 if(main.classList.contains('child-dashboard')){p.setAttribute('data-look-page','kids');arrangeKids(p,t,main);return}
 // While someone arranges a page, it stays exactly in the order being edited.
 if(main.querySelector('.studio-toolbar[data-studio-editing="true"]'))return;
 if(p.tab==='dashboard')today(p,t,main);
 else if(p.tab==='family'&&!p.privateDraft)family(p,t,main);
 // While something is being entered, choosing or adding a profile would only lead to an error.
 else if(p.tab==='family')main.querySelector(':scope>[data-page-section="private-spaces"]')?.classList.add('look-empty');
 else if(p.tab==='finance'&&!p.privateDraft&&p.privateRecord)finance(p,t,main);
 if(p.tab==='settings')settings(main);
 if(!p.demoActive)heads(p,t,main);
 tallies(p,t,main);actionRows(p,t,main);
 // A panel without any content would only leave a gap.
 for(const box of main.querySelectorAll('section,.shopping-completed-stack'))if(!box.textContent.trim()&&!box.querySelector('input,button,select,svg,img,canvas,progress,textarea'))box.classList.add('look-empty');
}
const W=':not(#a#b#c#d#e#f)',H=':host([data-look=new]) ';
export const PAGES_CSS=HOUSE_SCENE_CSS+`
${H}.look-home${W}{position:relative;display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;grid-auto-rows:auto;align-items:start!important;align-content:start;gap:0 12px!important;width:auto!important;max-width:none!important;min-height:0!important;margin:0 0 12px!important;padding:20px var(--look-p) 0!important;background:var(--hero)!important;border:0!important;border-radius:16px!important;box-shadow:none!important;overflow:hidden}
${H}.look-home>.look-words${W}{display:contents!important}
${H}.look-home .eyebrow${W}{display:none!important}
${H}.look-home${W}{isolation:isolate}
${H}.look-home h2${W}{grid-column:1/-1!important;font-size:clamp(24px,7.4vw,30px)!important;overflow-wrap:break-word;color:var(--ink)!important;position:relative;z-index:2}
${H}.look-home .look-words>:not(h2)${W}{grid-column:1!important;margin:6px 0 0!important;color:var(--ink)!important;font-size:15px!important;line-height:1.4!important;position:relative;z-index:2}
${H}.look-home .look-light${W}{font-weight:600}
${H}.look-home>:is(.page-actions,button)${W}{grid-column:1!important;position:relative!important;z-index:2;display:flex!important;flex-wrap:wrap;justify-self:start;justify-content:flex-start!important;gap:8px!important;width:auto!important;margin:8px 0 20px!important;padding:0!important}
${H}.look-home>.page-actions:not(:has(>:not([hidden])))${W}{display:none!important}
${H}.look-home .wall-launch${W}{padding:0!important;color:var(--accent)!important;background:none!important;border:0!important;min-height:44px;gap:8px!important;justify-content:flex-start!important;text-align:start!important}
:host([data-look=new]) .look-home::after{content:"";position:absolute;inset:auto 0 0;height:8px;background:color-mix(in srgb,var(--accent) 30%,var(--hero))}.look-house .house{fill:var(--accent)}.look-house .dark{fill:rgba(255,255,255,.26)}.look-house .lit{fill:#ffd874}
:host([data-look=new][data-theme=dark]) .look-house .house{fill:var(--control)}:host([data-look=new][data-theme=dark]) .look-house .dark{fill:var(--bg)}
@media(prefers-color-scheme:dark){:host([data-look=new]:not([data-theme])) .look-house .house{fill:var(--control)}:host([data-look=new]:not([data-theme])) .look-house .dark{fill:var(--bg)}}
/* The home in its garden is the ground of the greeting. The words keep to the left of the roof, further down also of the tree. */
${H}.look-home[data-scene]:not([data-scene=off])${W}{background:none!important;min-height:218px!important;padding-bottom:40px!important;padding-top:16px!important;grid-template-columns:minmax(0,1fr)!important;overflow:hidden}
${H}.look-home[data-scene]:not([data-scene=off])${W}::after{display:none!important}
${H}.look-home[data-scene=garden][data-light=night]${W}{--ink:#fff8e6;--muted:#e6e0cf}
${H}.look-home[data-scene=garden][data-light]:not([data-light=night])${W}{--ink:#1f3430;--muted:#3b504a}
${H}.look-home[data-scene=garden] .wall-launch${W}{color:var(--ink)!important}
${H}.look-home[data-scene=off]${W}{padding-top:16px!important}
${H}.look-home[data-scene]:not([data-scene=off]) h2${W}{padding-inline-end:150px!important;text-wrap:balance;overflow-wrap:break-word}
${H}.look-home[data-scene]:not([data-scene=off]) .look-words>:not(h2)${W}{padding-inline-end:192px!important}
${H}.look-home[data-scene]:not([data-scene=off])>.page-more${W}{position:absolute!important;inset-inline-end:10px!important;top:14px!important}
${H}.look-home .look-hello{display:inline-block}
@media(max-width:640px){${H}.look-home[data-scene]:not([data-scene=off])${W}{min-height:144px!important;padding-top:14px!important;padding-bottom:26px!important}${H}.look-home[data-scene]:not([data-scene=off]) h2${W}{padding-inline-end:104px!important;font-size:clamp(22px,6.6vw,28px)!important}${H}.look-home[data-scene]:not([data-scene=off]) .look-words>:not(h2)${W}{padding-inline-end:154px!important;margin-top:4px!important}}
@media(max-width:350px){${H}.look-home[data-scene]:not([data-scene=off]) h2${W}{padding-inline-end:92px!important}${H}.look-home[data-scene]:not([data-scene=off]) .look-words>:not(h2)${W}{padding-inline-end:128px!important}}
@media(min-width:740px){${H}.look-home[data-scene]:not([data-scene=off])${W}{min-height:216px!important;padding-bottom:36px!important}${H}.look-home[data-scene]:not([data-scene=off]) h2${W}{padding-inline-end:290px!important}${H}.look-home[data-scene]:not([data-scene=off]) .look-words>:not(h2)${W}{padding-inline-end:390px!important}}
${H}:is(.experience-today-counts,.premium-today-progress)${W}{display:none!important}
${H}.look-people${W}{display:flex;gap:8px;overflow-x:auto;padding:4px 0 8px;margin-bottom:8px;scrollbar-width:none}
${H}.look-people>button${W}{display:grid!important;justify-items:center;align-content:start;gap:6px;flex:0 0 76px;width:76px;min-height:92px;padding:4px 0!important;background:none!important;border:0!important;box-shadow:none!important;color:var(--ink)!important;font-size:14px!important;font-weight:500!important;line-height:1.25;text-align:center}
${H}.look-people .experience-avatar${W}{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;background:var(--look-tint);color:var(--ink);font-size:20px;font-weight:700;margin:0}
${H}.look-people>button>span:last-child:not(.experience-avatar)${W}{white-space:normal;overflow-wrap:anywhere}
${H}.look-people>[data-experience-profile]>span:nth-child(3),${H}.look-people small{display:none!important}
${H}.look-people [hidden]${W}{display:none!important}
${H}.look-people .experience-avatar${W}{position:relative;overflow:hidden}
${H}.look-people .wall-avatar-photo${W}{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%}
${H}.look-people [aria-pressed=true] .experience-avatar.member-avatar-photo${W}{box-shadow:0 0 0 2px var(--surface),0 0 0 4px var(--accent);overflow:visible}
:host([data-look=new][data-family-only]) main>section${W}:not(.family-day,.family-plan-shortcut){display:none!important}
${H}.family-line${W}{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:10px 0;border-top:1px solid var(--look-line)}
${H}.family-line>span${W}{min-width:0;overflow-wrap:anywhere;color:var(--ink)}
${H}.family-line>small${W}{flex:0 0 auto;max-width:46%;text-align:right;font-size:14px;color:var(--muted)}
${H}.family-line.late>small${W}{color:var(--ink);font-weight:600}
${H}.family-line.done>span${W}{color:var(--muted)}
${H}.family-day>p${W}{margin:0 0 10px;font-size:15px;color:var(--muted)}
${H}.family-day>.family-state${W}{color:var(--ink);font-weight:600}
${H}.family-day>.family-list+.family-more${W}{margin-top:10px}
${H}.look-people strong${W}{font-size:14px!important;font-weight:500!important}
${H}.look-people [aria-pressed=true] .experience-avatar${W}{background:var(--accent);color:var(--onaccent)}
${H}.look-people [aria-pressed=true] strong${W}{font-weight:700!important}
${H}.look-enter>summary${W}{display:inline-flex!important;align-items:center;justify-content:center;width:auto!important;min-height:44px;padding:0 18px!important;border:0!important;border-radius:10px!important;background:var(--accent)!important;color:var(--onaccent)!important;font-size:15px!important;font-weight:600!important;line-height:1.3!important}
${H}.experience-family-day${W}{display:grid;grid-template-columns:92px minmax(0,1fr);gap:4px 12px;padding:10px 0!important;margin:0!important;border:0!important;border-top:1px solid var(--look-line)!important;border-radius:0!important;background:none!important}
${H}.experience-family-day>h3${W}{margin:0!important;grid-row:1/span 30;font-size:15px!important;font-weight:600!important;color:var(--muted)!important;line-height:1.5}
${H}.experience-family-event${W}{grid-column:2;padding:0!important;margin:0!important;border:0!important;background:none!important}
${H}.look-overview${W}{padding:0!important;border:0!important;width:auto!important;max-width:none!important}
${H}.look-band${W}{background:var(--hero)!important;border:0!important;padding:4px var(--look-g) 18px!important;border-radius:0!important}
${H}.look-band-row${W}{display:flex;align-items:center;justify-content:space-between;gap:8px}
${H}.look-band-row label${W}{display:block;flex:1 1 0;min-width:0;margin:0!important;font-size:0!important}
${H}.look-band-row :is(select,input)${W}{border-color:transparent!important;background-color:transparent!important;box-shadow:none!important;padding-inline-start:0!important;font-size:15px!important;font-weight:700!important;color:var(--ink)!important;min-height:44px;margin:0!important}
${H}.look-month${W}{display:flex;align-items:center;flex:none}
${H}.look-month input${W}{width:132px!important;text-align:center;padding-inline:2px!important;font-size:15px!important}
${H}.look-month input${W}{position:relative}
${H}.look-month input::-webkit-calendar-picker-indicator{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;opacity:0;cursor:pointer}
${H}.look-band-row label${W}{position:relative;min-height:44px;overflow:hidden}
${H}.look-band-row select${W}{position:absolute!important;inset:0;min-width:0!important;max-width:100%!important;width:100%!important;height:100%!important;opacity:0;cursor:pointer}
${H}.look-band-row label:focus-within${W}{outline:2px solid currentColor}
${H}.look-book-name${W}{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;font-size:16px!important;font-weight:700;white-space:normal;overflow-wrap:anywhere;pointer-events:none}
${H}.look-book-name::after{content:'⌄';flex:none}
${H}.look-period${W}{display:block;margin-top:16px}
${H}.look-pay${W}{margin-top:12px}
${H}.look-toggle${W}{justify-self:start;min-height:44px;background:transparent!important;color:var(--ink)!important;text-decoration:underline;padding-inline:0!important}
@media(max-width:700px){${H}.look-band-row${W}{flex-direction:column;align-items:stretch;gap:0}
${H}.look-band-row label${W}{flex:none!important}
${H}.look-month${W}{justify-content:space-between}}
${H}.look-month .look-step${W}{width:36px;min-height:44px;padding:0!important;border:0!important;background:none!important;color:var(--ink)!important;font-size:24px!important;line-height:1}
${H}.look-band-main${W}{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px}
${H}.look-sum${W}{display:grid;gap:6px;font-size:15px;color:var(--ink)}
${H}.look-sum strong${W}{font-size:clamp(34px,11vw,52px)!important;line-height:1!important;font-weight:800!important;letter-spacing:-.03em;font-variant-numeric:tabular-nums;color:var(--ink)!important}
${H}.look-band .private-metrics${W}{display:flex!important;flex-wrap:wrap;gap:4px 24px!important;margin-top:14px!important;padding:0!important}
${H}.look-band .private-metric${W}{padding:0!important;min-height:0!important}
${H}.look-band .private-metric strong${W}{font-size:16px!important}
${H}.look-band small${W}{color:var(--ink)!important}
${H}.finance-secondary-add${W}{display:none!important}
${H}.private-row.look-row${W}{display:flex!important;flex-direction:row!important;align-items:center!important;gap:12px!important;padding-block:10px!important}
${H}.look-row>.private-row-main${W}{flex:1;min-width:0}
${H}.look-row>.private-row-actions${W}{display:flex!important;flex:none;width:auto!important;align-items:center;gap:4px!important;margin:0!important}
${H}.pageintro.look-head${W}{display:flex!important;flex-wrap:nowrap!important;align-items:flex-start!important;gap:8px}
${H}.pageintro.look-head>div:first-child${W}{flex:1 1 auto;min-width:0;width:auto!important}
${H}.pageintro.look-head>:not(div:first-child)${W}{flex:none;align-self:flex-start!important;width:auto!important;margin:0!important}
${H}.pageintro.look-head h2${W}{font-size:clamp(22px,6.8vw,28px)!important;overflow-wrap:anywhere}
${H}.pageintro.look-head[data-long-title] h2${W}{font-size:clamp(18px,5.8vw,25px)!important}
${H}.experience-today-grid .experience-today-tasks${W}{order:-2!important}
${H}.experience-today-grid .experience-agenda${W}{order:-1!important}
${H}.look-fold>summary h2${W}{flex:1;margin:0!important;font-size:16px!important;font-weight:600!important}
${H}.look-fold-body${W}{padding:0 0 16px}
${H}.look-choice${W}{display:grid;gap:6px;justify-items:start;padding:12px 0 16px}
${H}.look-empty${W}{display:none!important}
${H}.pageintro.look-head h2${W}{display:flex!important;align-items:center;min-height:44px}
${H}.pageintro.look-head h2+p${W}{margin-top:-2px!important}
${H}.pageintro.look-head h2+p:empty${W}{display:none!important}
${H}.care-view>.pageintro.look-head${W}{margin-bottom:6px!important}
${H}.pageintro.has-tally${W}{margin-bottom:0!important}
${H}.metrics:not(.look-tally,.look-empty)${W}{background:var(--surface)!important;padding:12px var(--look-p)!important;border-radius:16px!important;margin:0 0 var(--look-gap)!important}
${H}.look-home>.page-more${W}{grid-column:2!important;grid-row:1!important;justify-self:end;align-self:start;position:relative;z-index:3;margin:-6px 0 0!important}
${H}.look-home:has(>.page-more) h2${W}{grid-row:1!important;padding-inline-end:44px!important}
${H}.look-home:has(>.page-more[open])${W}{z-index:6;overflow:visible!important}
:host([data-look=new][data-look-page=today]) .season-strip${W}{display:none!important}
${H}.look-link${W}{display:flex!important;align-items:center;justify-content:flex-start!important;gap:12px;box-sizing:border-box;width:100%!important;max-width:none!important;min-height:48px!important;margin:0!important;padding:8px 0!important;background:none!important;border:0!important;border-top:1px solid var(--look-line)!important;border-radius:0!important;box-shadow:none!important;color:var(--ink)!important;font-size:15px!important;font-weight:600!important;line-height:1.35;text-align:start!important}
${H}.look-link${W}::after{content:"";flex:none;width:8px;height:8px;margin-inline:auto 3px;border:solid var(--muted);border-width:2px 2px 0 0;transform:rotate(45deg)}
${H}.look-plus${W}{color:var(--accent)!important}
${H}.look-plus${W}::after{content:none}
${H}:is(.experience-journey,.care-section>.care-footer:not(.cyc-save))${W}{display:block!important;margin:8px 0 0!important;padding:0!important;border:0!important}
${H}:is(.experience-journey,.care-section>.care-footer:not(.cyc-save))>:is(.active,.primary):not(:last-child)${W}{margin:8px 0 16px!important}
${H}.pet-sheet+.care-footer${W}{margin-top:16px!important}
${H}.org-reminder-row${W}{display:flex!important;align-items:center;gap:8px}
${H}.org-reminder-row>.org-due${W}{flex:1;min-width:0}
${H}.org-reminder-row>.org-actions${W}{display:flex!important;flex:none;flex-wrap:nowrap!important;align-items:center;gap:4px!important;margin:0!important;width:auto!important}
${H}:is(.module-empty,.org-inventory-empty,.care-empty)${W}{text-align:start!important;justify-items:start!important;align-items:flex-start!important}
${H}:is(.module-empty,.org-inventory-empty,.care-empty)>*${W}{margin-inline:0!important;text-align:start!important}
${H}.look-home .wall-launch svg${W}{width:20px;height:20px;flex:none}
@media(min-width:740px){${H}.task:has(>.task-overdue)>.task-options:not(.task-overdue)${W}{margin-block-start:0!important}}
@media(min-width:768px){${H}.look-home [data-wall-launch]${W},:host([data-look=new]) .header-more-menu>[data-look-start]${W}{display:none!important}}
@media(max-width:767px){${H}.look-home .wall-launch${W},${H}.look-home>.page-more${W}{display:none!important}${H}.look-home:has(>.page-more) h2${W}{padding-inline-end:0!important}}
${H}:is(.experience-agenda-row,.workspace-row):has(+.look-link)${W}{border-bottom:0!important}
${H}.care-view>.care-note${W}{border:0!important;padding:4px 0 0!important}
${H}.setting-info${W}{padding:0!important;margin:0!important;border:0!important;background:none!important}
${H}.setting-info>button${W}{display:none!important}
${H}.setting-info>p${W}{margin:0 0 8px!important;padding:0!important;background:none!important;color:var(--muted)!important;font-size:14px!important;line-height:1.45!important}
${H}:is(.settings-group,.device-mode-help):has(.setting-info)>summary${W}{padding-inline-end:0!important}
${H}.settings-area[open]>summary${W}{border-bottom:1px solid var(--look-line)!important}
${H}.meal-entry>.meal-options${W}{justify-self:end!important;margin-inline-end:-11px!important}
${H}.meal-entry>.meal-options>summary${W}{margin-inline-end:0!important}
${H}.appearance-choice${W}{position:relative;align-content:center!important;justify-items:center!important;text-align:center!important;min-height:84px!important;padding:10px 6px!important;gap:6px!important}
${H}.appearance-choice>.appearance-active${W}{display:none!important}
${H}.appearance-choice[aria-pressed=true]${W}::after{content:"\\2713";position:absolute;inset:6px 6px auto auto;width:20px;height:20px;border-radius:50%;background:var(--accent);color:var(--onaccent);font-size:13px;font-weight:700;line-height:20px;text-align:center}
${H}.experience-today-grid+*${W}{margin-block-start:var(--look-gap)!important}
${H}.experience-today-tasks>details${W}{margin:0!important;padding:4px 0!important;width:auto!important;background:none!important;border-radius:0!important}
${H}.family-plan-shortcut:has(>.look-link)>div${W}{display:none!important}
${H}.family-plan-shortcut${W}{padding:0!important}
${H}.pd-stat${W}{border:0!important;margin:0!important;padding:0!important}
${H}.task:not(.done-today-compact)>:is(.task-options:not(.task-overdue),.actual-button.icon-button)${W}{align-self:start!important;margin-block-start:-12px!important}
${H}.task.r5-task>.draghandle${W}{align-self:start!important;margin-block-start:-12px!important}
${H}.workspace-card-heading h3${W}{font-size:18px!important;font-weight:700!important}
${H}.look-tally${W}{display:flex!important;flex-wrap:wrap;align-items:baseline;gap:2px 16px!important;margin:8px 0 14px!important;padding:0!important;background:none!important;border:0!important;width:auto!important}
${H}.look-tally>*${W}{display:flex!important;align-items:baseline;gap:5px;width:auto!important;min-height:0!important;padding:0!important;margin:0!important;background:none!important;border:0!important;text-align:start}
${H}.look-tally b${W}{order:-1;margin:0!important;font-size:15px!important;font-weight:700!important;line-height:1.5!important;color:var(--ink)!important}
${H}.look-tally b span${W}{font-size:inherit!important;font-weight:inherit!important;color:inherit!important}
${H}.look-tally small${W}{margin:0!important;font-size:15px!important;font-weight:400!important;line-height:1.5!important;color:var(--muted)!important}
${H}main>.look-tally${W}{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:0!important;margin:10px 0 var(--look-gap)!important;padding:12px 0!important;background:var(--surface)!important;border-radius:12px!important}
${H}main>.look-tally:has(>:nth-child(4):not(.look-tally-bar))${W}{grid-template-columns:repeat(4,minmax(0,1fr))}
${H}main>.look-tally:not(:has(>:nth-child(3)))${W}{grid-template-columns:repeat(2,minmax(0,1fr))}
${H}main>.look-tally>*${W}{flex-direction:column;align-items:flex-start;gap:1px;min-width:0;padding-inline:var(--look-p)!important}
${H}main>.look-tally>*+*${W}{border-inline-start:1px solid var(--look-line)!important}
${H}main>.look-tally b${W}{font-size:22px!important;line-height:1.2!important;font-variant-numeric:tabular-nums;white-space:nowrap}
${H}main>.look-tally b span${W}{font-size:13px!important;font-weight:600!important}
${H}main>.look-tally small${W}{font-size:13px!important;line-height:1.35!important;overflow-wrap:break-word;max-width:100%}
${H}main>.look-tally>.look-tally-bar${W}{display:block!important;grid-column:1/-1;box-sizing:border-box;height:6px;margin:12px var(--look-p) 0!important;padding:0!important;border:0!important;border-radius:3px;background:var(--look-tint)!important;overflow:hidden}
${H}.look-tally-bar>i${W}{display:block;height:100%;border-radius:3px;background:var(--accent)}
${H}.my-task-filters>button${W}{flex:1 1 auto!important}
@media(max-width:359px){${H}.my-task-filters>button${W}{flex:1 1 30%!important}
${H}.shopping-workflow-toolbar>.experience-shopping-mode${W}{max-width:48%;white-space:normal!important;line-height:1.25!important}
${H}.experience-shopping-source>summary${W},${H}.experience-shopping-source>summary${W} *{white-space:normal!important;overflow:visible!important;overflow-wrap:break-word;font-size:14px!important;line-height:1.25!important}
${H}.shopping-tools>button${W}{flex-direction:column;padding-inline:4px!important;text-align:center}
${H}.task-break${W}{gap:6px!important}
${H}.task-break>span${W}{flex:1 0 100%}
${H}.task-break>button${W}{flex:1 1 0;padding-inline:4px!important}
${H}main>.look-tally small${W}{font-size:12px!important}
${H}main .segmented>button${W}{padding-inline:8px!important}}
@media(max-width:600px){${H}main .task>.task-overdue${W},${H}main .task>.claim-button${W}{margin-block-start:0!important}}
${H}main .people-settings>.head${W}{padding-inline-end:0!important}
${H}main .people-settings>.head>select${W}{flex:1 1 0!important;min-width:0}
${H}.project-deadline-summary${W}{margin-block-start:6px!important}
@media(min-width:601px){${H}main .task>.task-overdue${W},${H}main .task>.claim-button${W}{align-self:start!important;margin-block-start:-6px!important}
${H}main .task>.claim-button${W}{order:1}
${H}main .task:has(>.task-overdue,>.claim-button)>.draghandle${W}{order:2;align-self:start!important;margin-block-start:3px!important}
${H}main .task:has(>.task-overdue,>.claim-button)>.task-options:not(.task-overdue)${W}{order:3;align-self:start!important;margin-block-start:-6px!important}}
${H}.experience-today${W}{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--look-gap)}
${H}.experience-today>*${W}{margin-block:0!important}
${H}.studio-preset${W}{padding:10px!important;border:0!important;border-radius:12px!important;background:var(--look-tint)!important}
${H}.studio-preset-list${W}{grid-template-columns:repeat(3,minmax(0,1fr))}
${H}.studio-preset>strong${W}{font-size:15px;font-weight:650}
${H}.studio-preset-preview${W}{height:64px!important;background:var(--surface)!important}
${H}.studio-preset-preview i${W}{height:11px!important;background:color-mix(in srgb,var(--accent) 26%,var(--surface))!important}
${H}.calendar-title-tools${W}{gap:8px!important}
${H}.calendar-title-tools>.month-action.active${W}{padding:8px 16px!important;font-size:14px!important}
${H}.studio-start-options>.today-card-more${W}{margin:0!important;padding:0!important;border:0!important}
${H}.studio-file-trigger${W}{border-radius:10px!important;background:var(--look-tint)!important}
${H}.studio-sizes${W}{border-radius:12px!important;background:var(--look-tint)!important}
${H}.studio-sizes>.studio-size${W}{border-radius:9px!important;background:transparent!important}
${H}.studio-sizes>.studio-size[aria-pressed=true]${W}{background:var(--surface)!important;box-shadow:0 1px 3px rgba(0,0,0,.12)!important}
${H}.studio-tool[data-studio-panel=more] svg${W}{stroke-width:3.2!important}
${H}main:has(>.studio-toolbar[data-studio-editing=true]) :is(.dashboard-hero>.page-actions,.ah-tour-entry)${W}{display:none!important}
${H}.ho-person .tt-days>button[data-off]${W}{background:transparent!important;border:1px dashed var(--muted)!important;color:var(--muted)!important;opacity:1!important}
${H}.ho-person .tt-days>button[data-off=away]${W}{background:repeating-linear-gradient(135deg,var(--accent-soft) 0 5px,transparent 5px 10px)!important}
${H}main .task+.task-checklist${W},${H}main .task+.task-why+.task-checklist${W}{margin:-6px 0 4px 28px!important}
${H}.task-help-wanted .claim-button${W}{padding-inline:16px!important;background:var(--accent-soft)!important;color:var(--accent)!important}
${H}.shopping-list-content>h2${W}{margin:12px 0 0!important}
${H}.shopping-completed-stack>section${W}{margin:0!important;padding:0!important;background:none!important}
${H}.hp-entry.shopping-tools>button${W}{align-content:center!important;justify-content:start!important;min-height:52px!important;padding:8px 10px!important;line-height:1.3!important}
${H}.look-folded${W}{padding:0 var(--look-p)!important;margin-block:0!important}
${H}.look-folded+.look-folded${W}{border-top:1px solid var(--look-line)!important}
${H}.look-folded+:not(.look-folded)${W}{margin-top:8px!important}
@media(max-width:350px){
}
@media(max-width:600px){
${H}.shopping-list-content>.look-tally${W}{flex-wrap:nowrap!important;gap:12px!important;margin:0!important}
${H}.shopping-list-content>.look-tally>*${W}{white-space:nowrap}
${H}.shopping-list-content>h2${W}{margin:8px 0!important}
}
@media(max-width:360px){
${H}main>.look-tally>*${W}{padding-inline:10px!important}
${H}main>.look-tally>.look-tally-bar${W}{margin-inline:10px!important}
${H}.studio-editbar-tools${W}{gap:6px!important}
${H}.studio-tool${W}{padding-inline:0!important;font-size:11.5px!important}
${H}.shopping-list-content>.look-tally :is(small,b)${W}{font-size:13px!important}
${H}.experience-shopping-tools>details:not([open])${W}{flex:1 1 0!important}
${H}.experience-shopping-tools>details>summary${W}{font-size:13px!important;gap:4px!important}
}
@media(max-width:739px){
${H}.calendar-title-tools>.month-action.active${W}{padding:8px 14px!important;font-size:13px!important}
${H}.studio-toolbar[data-studio-editing=true]${W}{top:var(--page-top)!important;gap:8px!important;margin:0 calc(var(--look-g)*-1) var(--look-gap)!important;width:auto!important;max-width:none!important;padding:12px var(--look-g)!important;border:0!important;border-radius:0!important;background:var(--surface)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:0 6px 12px -8px rgba(0,0,0,.18)!important}
${H}.studio-toolbar[data-studio-editing=true]:has(>.studio-panel)${W}{top:auto!important;z-index:1!important;box-shadow:none!important}
${H}.studio-toolbar:has(>.studio-panel)>.studio-editbar-note${W}{display:none!important}
${H}.studio-toolbar:has(>.studio-panel)>.studio-editbar${W}{position:sticky;top:var(--page-top);z-index:3;margin:-12px calc(var(--look-g)*-1) 0;padding:12px var(--look-g) 8px;background:var(--surface);box-shadow:0 -4px 0 var(--surface)}
${H}.studio-editbar${W}{gap:10px!important}
${H}.studio-editbar-title${W}{width:100%;justify-content:space-between}
${H}.studio-editbar-title strong${W}{font-size:18px!important}
${H}.studio-editbar-tools${W}{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:8px!important}
${H}.studio-tool${W}{min-width:0;min-height:56px!important;padding:6px 2px!important;border-radius:12px!important;font-size:12px!important;line-height:1.2!important;overflow-wrap:normal}
${H}.studio-panel${W}{max-height:none!important;overflow:visible!important;margin:4px 0 0!important;padding:14px 0 4px!important;border:0!important;border-top:1px solid var(--look-line)!important;border-radius:0!important;background:none!important}
${H}.studio-panel-close${W}{margin-inline-end:-8px!important;background:none!important}
${H}.studio-preset-list${W}{grid-template-columns:repeat(2,minmax(0,1fr))!important}
${H}.appearance-description${W}{display:none!important}
${H}.metrics:not(.look-tally,.look-empty)${W}{margin-inline:calc(var(--look-g)*-1)!important;width:auto!important;max-width:none!important;border-radius:0!important}
${H}.meal-day-slots${W}{display:block!important}
${H}.meal-slot-add${W}{display:flex!important;align-items:center;width:100%!important;min-height:44px!important;padding:6px 0!important;background:none!important;border:0!important;border-top:1px solid var(--look-line)!important;border-radius:0!important;color:var(--accent)!important;font-size:15px!important;text-align:start!important;justify-content:flex-start!important}
${H}.meal-view-tools${W}{display:grid!important;grid-template-columns:1fr 1fr;gap:8px!important}
${H}.meal-view-tools>button${W}{width:100%!important;justify-content:center!important;text-align:center!important}
:host([data-look-page=today][data-look=new]) header${W},:host([data-look-page=finance][data-look=new]) header${W}{background:var(--hero)!important}
${H}.look-home${W}{margin:-14px calc(var(--look-g)*-1) 8px!important;border-radius:0!important;padding-top:6px!important}
${H}.look-overview${W}{margin:0 calc(var(--look-g)*-1) 8px!important}
:host([data-look=new][data-look-page=finance]) main>.pageintro${W}{background:var(--hero)!important;margin:-14px calc(var(--look-g)*-1) 0!important;width:calc(100% + var(--look-g)*2)!important;max-width:none!important;padding:14px var(--look-g) 6px!important}
}
@media(min-width:740px){
${H}.look-home${W}{padding-inline:28px!important}
${H}.look-overview${W}{margin:0 0 12px!important}
${H}.look-band${W}{border-radius:16px!important;padding:16px 28px 22px!important}
${H}.look-band-row${W}{justify-content:flex-start;gap:24px}
${H}.look-band-row label${W}{flex:0 1 320px}
${H}.look-folded:not(.look-folded+.look-folded)${W}{border-radius:16px 16px 0 0!important}
${H}.look-folded+.look-folded${W}{border-radius:0!important}
${H}.look-folded:not(:has(+.look-folded))${W}{border-radius:0 0 16px 16px!important;margin-bottom:12px!important}
}
`+KIDS_LOOK_CSS;

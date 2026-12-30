import {tripDues} from './trip-due.js?v=0.93.0-beta.7';
import {weightless} from './quick-rules.js?v=0.93.0-beta.7';
import {ON_PAGE} from './look-parts.js?v=0.93.0-beta.7';
import {rowMenu} from './menu-ui.js?v=0.93.0-beta.7';
// The calm look (0.92): what you choose is a line of words, numbers are part of a sentence, a row shows one thing to do.
// Two surfaces to choose from on every device: 'panels' puts lists on light surfaces, 'sheet' is one continuous sheet of
// paper with lines only. The child view and the wall display have their own designs and stay as they are.
const el=(p,tag,cls,text)=>{const n=p.ownerDocument.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};

/** A choice as words with an arrow. The buttons keep their handlers, they only wait in the menu. */
export function pick(p,name,text,items,cls=''){
 const box=el(p,'details','row-more look-pick'+(cls?' '+cls:'')),head=el(p,'summary'),list=el(p,'div','row-more-list');
 head.append(el(p,'span','',text));head.setAttribute('aria-label',name===text?name:name+': '+text);list.append(...items);box.append(head,list);return box;
}
const pageMenu=(p,t,main)=>{
 const intro=main.querySelector('.pageintro');let menu=intro?.querySelector('.page-more,.row-more:not(.look-pick),.calendar-more-menu');
 if(!menu&&intro){menu=rowMenu(p,t('Weitere Aktionen','More Actions'),[]);menu.classList.add('page-more');intro.append(menu)}
 return menu?.querySelector('.row-more-list,.calendar-more-list')||null;
};

function tasks(p,t,main){
 const filters=main.querySelector('.my-task-filters'),brk=main.querySelector('.task-break'),tally=main.querySelector(':scope>.look-tally');
 if(tally){
  const d=p.data,mine=(d.rows||[]).filter(r=>r.person===d.self_person&&r.date===d.today&&!r.skipped),open=mine.filter(r=>!r.done),n=open.length+tripDues(p).filter(x=>x.date===d.today).length,min=open.reduce((a,r)=>a+(Number(r.minutes)||0),0),done=mine.length-open.length;
  const word=k=>k+' '+(k===1?t('Aufgabe','task'):t('Aufgaben','tasks'));
  tally.replaceWith(el(p,'p','look-line',n?t('Heute offen','Open today')+': '+word(n)+(min?' · '+min+' '+t('Min.','min'):''):done?t('Heute alles erledigt','All done today')+' · '+word(done):t('Heute ist nichts offen.','Nothing is open today.')));
 }
 if(!filters)return;
 const row=el(p,'div','look-choices'),all=[...filters.querySelectorAll('button')],now=all.find(b=>b.getAttribute('aria-pressed')==='true')||all[0],everything=all[0];
 if(everything)everything.textContent=t('Alle Termine','All Dates');
 row.append(pick(p,t('Zeitraum','Period'),p.taskBreak?everything.textContent:now.textContent,all));
 if(brk){
  const some=[...brk.querySelectorAll('button')],on=some.find(b=>b.getAttribute('aria-pressed')==='true');
  if(on){const off=on.cloneNode(true);off.textContent=t('Jede Dauer','Any Length');off.setAttribute('aria-pressed','false');some.unshift(off)}
  row.append(pick(p,t('Kurz Zeit?','Got a moment?'),on?t('Bis ','Up to ')+on.textContent:t('Dauer','Length'),some));brk.remove();
 }
 filters.replaceWith(row);
}
// Priority, room and project are words in the line below the name, not boxes.
function badges(p,t,main){
 for(const box of main.querySelectorAll('.task-badges')){
  const line=box.parentElement?.querySelector(':scope>small')||null,words=[...box.children].filter(x=>x.textContent.trim());if(!line||words.some(x=>x.matches('button,a')||x.querySelector('button,a')))continue;
  words.forEach(x=>{x.classList.add('look-word');line.before(x)});box.classList.add('look-words-line');for(const x of words)box.append(x);box.append(line);
 }
}
// The search stays in sight. What narrows a long list further waits behind one word, unless it is in use.
const opened=new WeakMap();
function filters(p,t,main){
 for(const box of main.querySelectorAll('.catalog-filters,.project-toolbar')){
  const chosen=[...box.querySelectorAll(':scope>label')].filter(x=>x.querySelector('select'));if(chosen.length<2)continue;
  const busy=chosen.filter(x=>{const s=x.querySelector('select');return s.selectedIndex>0}).length,fold=el(p,'details','look-more look-filter'),head=el(p,'summary','',t('Filter','Filter')+(busy?' · '+busy:'')),body=el(p,'div','look-filter-fields'),key=p.tab;
  chosen[0].before(fold);body.append(...chosen);fold.append(head,body);const open=opened.get(p)||opened.set(p,{}).get(p);fold.open=open[key]??busy>0;head.addEventListener('click',()=>{open[key]=!fold.open});
 }
}
function recipes(p,t,main){
 const start=main.querySelector('[data-recipes-none]');
 if(start){
  // Importing opens right below its button, and nothing asks for data that is not there yet.
  const box=[...main.querySelectorAll(':scope>section')].find(x=>x.querySelector(':scope>.recipe-library-actions')),card=box?.querySelector('.recipe-import-card'),ways=start.querySelector('.recipe-start-ways');
  if(card&&ways){
   const open=el(p,'button','',t('Importieren','Import')),sync=()=>open.setAttribute('aria-expanded',String(card.open));open.type='button';open.dataset.recipeStartImport='';open.onclick=()=>{card.open=!card.open;sync()};card.addEventListener('toggle',sync);sync();ways.append(open);ways.after(card);
   box.querySelector(':scope>.kitchen-starters')?.remove();const row=box.querySelector(':scope>.recipe-library-actions');if(!row.children.length)row.remove();if(!box.children.length)box.remove();
  }
  return;
 }
 // With recipes on the page the list comes first. Importing is in the menu, everything around it at the end.
 const extra=[...main.querySelectorAll(':scope>section')].find(x=>x.querySelector(':scope>.recipe-library-actions')),list=[...main.querySelectorAll(':scope>section')].find(x=>x.querySelector('.recipe-row')),summary=extra?.querySelector('.recipe-import-card>summary'),menu=pageMenu(p,t,main);if(!extra||!list)return;
 if(summary&&menu){const open=el(p,'button','',t('Rezepte importieren','Import Recipes'));open.type='button';open.dataset.menuIcon='add';open.onclick=()=>summary.click();menu.prepend(open)}
 let last=list;while(last.nextElementSibling?.matches('section'))last=last.nextElementSibling;last.after(extra);
}
function rows(p,t,main){
 // A row shows what to do next. Editing, archiving and deleting wait behind the three dots.
 for(const box of main.querySelectorAll('.reward-card .actions,.reward-actions')){const quiet=[...box.querySelectorAll('[data-action="reward-edit"],[data-action="reward-archive"],[data-action="reward-delete"]')];if(quiet.length>1){const name=box.closest('article,section,.reward-card')?.querySelector('strong,h3')?.textContent||'';box.append(rowMenu(p,t('Weitere Aktionen','More Actions')+' · '+name,quiet));box.classList.add('look-acts')}}
}
function today(p,t,main){
 // The day comes first. The offer to look around waits at its end, it is in the help menu as well.
 const tour=main.querySelector(':scope>.ah-tour-entry'),day=main.querySelector(':scope>.experience-today');if(tour&&day)day.after(tour);
 const grid=day?.querySelector('.experience-today-grid'),meals=grid?.querySelector(':scope>.experience-today-meals'),calendar=grid?.querySelector(':scope>.experience-today-calendar');if(meals&&calendar&&meals.compareDocumentPosition(calendar)&4)meals.before(calendar);
}
function shopping(p,t,main){
 const editor=main.querySelector('.shopping-quick'),list=main.querySelector('.shopping-list-content'),bar=main.querySelector('.shopping-workflow-toolbar'),tools=main.querySelector(':scope>.shopping-tools'),menu=pageMenu(p,t,main);if(!editor||!list||main.classList.contains('experience-shopping-focus'))return;
 // First the field to write into, then which list it is and how much is on it, then the list.
 const counts=list.querySelector(':scope>.shopping-counts'),source=bar?.querySelector(':scope>.experience-shopping-source'),head=list.querySelector(':scope>h2');
 if(counts&&source&&head){const words=el(p,'div','look-list-head');source.before(words);words.append(source,counts);head.classList.add('look-spoken')}
 if(bar&&editor.nextElementSibling!==bar)editor.after(bar);
 const row=editor.querySelector('.experience-shopping-tools'),batch=editor.querySelector('.experience-shopping-batch');
 // What follows a shopping trip shows once something is in the cart. Before that the ways wait in the menu.
 const after=main.querySelector(':scope>.kitchen-followup');if(after&&menu&&!main.querySelector('.shopping-row.done')){for(const b of after.querySelectorAll('button'))menu.append(b);after.remove()}
 if(tools&&row){const scans=[...tools.querySelectorAll('[data-scan-section]')],rest=[...tools.children].filter(b=>!scans.includes(b));if(scans.length)row.append(pick(p,t('Scannen','Scan'),t('Scannen','Scan'),scans));menu?.prepend(...rest);tools.remove()}
 if(batch&&menu&&!batch.open){const open=el(p,'button','',batch.querySelector('summary')?.textContent||'');open.type='button';open.dataset.menuIcon='list';open.dataset.lookBatch='';open.onclick=()=>{batch.hidden=false;batch.open=true;batch.querySelector('textarea')?.focus()};menu.prepend(open);batch.hidden=true;batch.addEventListener('toggle',()=>{if(!batch.open)batch.hidden=true})}
}
export function arrangeCalm(p,t){
 const main=p.shadowRoot.querySelector('main');if(!main||main.classList.contains('child-dashboard')||main.querySelector('.studio-toolbar[data-studio-editing="true"]'))return;
 for(const eyebrow of main.querySelectorAll('.pageintro .eyebrow'))if(eyebrow.textContent.trim()==='ALLTAGSHUB')eyebrow.remove();
 if(p.tab==='my-tasks')tasks(p,t,main);else if(p.tab==='dashboard')today(p,t,main);else if(p.tab==='shopping')shopping(p,t,main);else if(p.tab==='recipes')recipes(p,t,main);filters(p,t,main);
 badges(p,t,main);rows(p,t,main);
}

const HOST=':host([data-look=new]:not([data-look-page=kids]))',SHEET=':host([data-look=new][data-surface=sheet]:not([data-look-page=kids]))';
const strong=css=>css.split(';').filter(Boolean).map(x=>x+'!important').join(';');
const rule=host=>([selector,css])=>weightless(selector).map(x=>host+' :where('+x+'):not(#a#b#c#d#e#f#g)').join(',')+'{'+strong(css)+'}';
const sheet=(rows,media,host=HOST)=>media?'@media('+media+'){'+rows.map(rule(host)).join('')+'}':rows.map(rule(host)).join('');
// Inside a form a choice keeps its fields. Only what switches the view of a page is written as words.
const TABS='main :is(.segmented,.calendar-planner-tabs,.studio-segments,.care-chips:is(.pantry-filters,.todo-lists,.pet-switch)):not(form *,fieldset *,.care-editor *,.shopping-editor *,.wall-editor *,[hidden])';
const PARTS=ON_PAGE+',main .shopping-workflow-toolbar',BARE=ON_PAGE.replaceAll('main ',''),FIRST='main :is(.pageintro,.look-tally,.look-line,.look-choices,.segmented,.task-pages)+:is('+BARE+'),main .studio-toolbar+:is('+BARE+'),main .experience-today-grid .experience-today-tasks,main .shopping-quick,main .cyc-column:first-child>:first-child,main .look-first';
const WINDOWS=['.hp-dialog','.experience-import-dialog','.page-help','.ah-tour-card'],WINDOW_FOLD='.hp-dialog details:not(.hp-receipt-item)';
const FAQ='.ah-tour-card details',SHOP='main.experience-shopping-focus',MODE=':host([data-look=new][data-shopping-mode])';
export const CALM_CSS=sheet([
 // Choosing what to see: words on a line, the chosen one underlined.
 [TABS,'display:flex;flex-wrap:nowrap;justify-content:flex-start;gap:22px;width:auto;min-height:0;margin-block:0 var(--look-gap);padding:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;background:none;border:0;border-radius:0;box-shadow:inset 0 -1px 0 var(--look-line)'],
 [TABS+'>button','flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;width:auto;min-width:0;min-height:44px;margin:0;padding:10px 0 9px;background:none;border:0;border-bottom:2px solid transparent;border-radius:0;box-shadow:none;color:var(--muted);font-size:15px;font-weight:600;white-space:nowrap'],
 [TABS+'>button:is(.active,[aria-pressed=true],[aria-selected=true])','color:var(--ink);border-bottom-color:var(--accent);background:none'],
 [TABS+'>button>svg','display:none'],
 ['main .r5-settings-switcher>summary','min-height:44px;padding:0;background:none;border:0;border-radius:0;box-shadow:none;justify-content:flex-start;gap:8px;font-size:17px;font-weight:650'],
 ['main .look-choices','display:flex;flex-wrap:wrap;align-items:center;gap:0 20px;min-height:44px;margin:0 0 4px'],
 ['main .look-pick','position:relative;flex:none;margin:0;width:auto'],
 ['main .look-pick>summary','display:inline-flex;align-items:center;gap:6px;width:auto;min-width:0;min-height:44px;height:auto;margin:0;padding:0;background:none;border:0;border-radius:0;box-shadow:none;color:var(--accent);font-size:15px;font-weight:600;line-height:1.3;white-space:nowrap;list-style:none'],
 ['main .flat-parts','max-width:none'],
 ['main .pageintro:has(+.look-line)','margin-bottom:0'],
 ['main .look-date','white-space:nowrap'],
 ['main .look-line','margin:2px 0 6px;padding:0;font-size:15px;line-height:1.45;color:var(--muted)'],
 // Page head
 ['main .pageintro h2','font-weight:750;font-size:clamp(20px,6.6vw,26px);letter-spacing:-.02em'],
 ['main .pageintro[data-long-title] h2','font-size:clamp(18px,5.6vw,24px)'],
 // Numbers of a page are one line of text below its title.
 ['main .pageintro.has-tally','margin-bottom:0'],
 ['main>.look-tally','display:flex;flex-wrap:wrap;gap:2px 14px;margin:4px 0 14px;padding:0;background:none;border-radius:0'],
 ['main>.look-tally>*','display:flex;flex-direction:row;align-items:baseline;gap:4px;padding:0'],
 ['main>.look-tally>*+*','border:0'],
 ['main>.look-tally b,main>.look-tally b span','font-size:15px;font-weight:700;line-height:1.45'],
 ['main>.look-tally small','font-size:15px;line-height:1.45'],
 ['main>.look-tally>.look-tally-bar','display:none'],
 // Rows
 ['main input[type=checkbox]:not(.switch,[role=switch])','border-radius:7px'],
 ['main :is(.task strong,.shopping-row strong,.workspace-row strong)','font-size:16px;font-weight:550'],
 ['main .task-badges.look-words-line','display:block;font-size:14px;line-height:1.45;color:var(--muted)'],
 ['main .look-words-line>*','display:inline;margin:0;padding:0;background:none;border:0;font-size:14px;font-weight:400;line-height:1.45;color:var(--muted)'],
 ['main .look-words-line>.high','color:var(--danger);font-weight:650'],
 ['main .count','color:var(--muted);font-weight:500'],
 // One filled action in the page head. What a row offers is quieter.
 ['main :is(.org-row,.care-row,.care-actions,.pet-row,.maintenance-actions,.workspace-row,.task,.org-actions,.reward-actions,li,article)>button.active:not([aria-pressed])','background:var(--accent-soft);border-color:transparent;color:var(--accentink,var(--accent));padding-inline:14px'],
 ['main .page-action-label','font-size:15px'],
 ['main .task-badges','margin-block:0'],
 ['main .task .task-badges.look-words-line','margin:0'],
 ['main progress','height:5px'],
 ['main .catalog-row:has(>.catalog-edit-action)','display:block;position:relative'],
 ['main .catalog-row>.catalog-edit-action','position:absolute;inset-block-start:-5px;inset-inline-end:0;margin:0;width:auto'],
 ['main .catalog-row:has(>.catalog-edit-action)>.catalog-main>strong','display:block;padding-inline-end:104px'],
 ['main .project-item>button','background:none;border:0;color:var(--muted);margin-inline-end:-12px'],
 ['main .project-card-actions>button','background:none;border:0;padding:0;color:var(--accent);font-weight:600'],
 ['main .month-action','font-size:15px'],
 ['main .catalog-edit-action','background:none;border:0;padding:0;color:var(--accent);font-size:15px;font-weight:600'],
 ['main .recipe-thumb:not(:has(img))','display:none'],
 ['main .recipe-open-row:not(:has(.recipe-thumb img))','grid-template-columns:minmax(0,1fr);padding-inline:0'],
 ['main .recipe-row-favorite,main .recipe-favorite-filter>span','background:none;border:0']
])
+sheet([
 // Today: tasks, then what there is to eat, then the appointments.
 ['main .look-home .look-light','margin-block:2px 0'],
 ['main .experience-next strong,main .experience-agenda-row strong,main .workspace-family-row strong','font-size:16px;font-weight:550;line-height:1.35'],
 ['main .experience-next small,main .experience-agenda-row small,main .workspace-family-row small','font-size:14px;line-height:1.4'],
 ['main :is(.experience-agenda,.workspace-family,.experience-today-tasks,.experience-next)','gap:0'],
 ['main .workspace-card-heading','margin-block-end:4px'],
 ['main .experience-next>div,main .experience-agenda-row,main .workspace-family-row','min-height:0;margin:0;padding-block:4px;background:none;border-radius:0'],
 ['main .workspace-row-copy','display:grid;gap:0;align-content:center;margin:0;padding:0'],
 ['main .workspace-row-check','min-height:44px;margin:0;padding-block:0'],
 // A meal is a line: when, what, for how many.
 ['main .today-meal-card','grid-template-columns:minmax(0,1fr);gap:0 14px;padding:10px 0;background:none;border:0;border-top:1px solid var(--look-line);border-radius:0;box-shadow:none'],
 ['main .today-meal-card:has(.today-meal-picture img)','grid-template-columns:minmax(0,1fr) 64px'],
 ['main .today-meal-picture:not(:has(img))','display:none'],
 ['main .today-meal-card .today-meal-picture:has(img)','grid-column:2;grid-row:1;width:64px;height:64px;max-height:none;aspect-ratio:1;border-radius:10px'],
 ['main .today-meal-copy','display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 14px;grid-column:1;grid-row:1'],
 ['main .today-meal-copy>small:first-child','flex:0 0 88px;font-size:14px'],
 ['main .today-meal-copy>strong','flex:1 1 160px;font-size:16px;font-weight:550'],
 ['main .today-meal-copy>small+strong+small','flex:0 0 100%;box-sizing:border-box;padding-inline-start:102px;font-size:14px'],
 ['main .today-meal-copy>.person-stack','margin-inline-start:102px'],
 ['main .today-meal-actions','display:flex;gap:4px 20px;flex:0 0 100%;box-sizing:border-box;padding-inline-start:102px'],
 ['main .today-meal-actions>button','flex:none;width:auto;min-height:44px;padding:0;background:none;border:0;color:var(--accent);font-size:15px;font-weight:600'],
 // Meal plan: without a picture there is no empty tile.
 ['main .meal-entry .week-meal-picture:not(:has(img))','display:none'],
 ['main .meal-list .meal-day .meal-entry:has(>.week-meal-picture):not(:has(>.week-meal-picture img))','grid-template-columns:minmax(0,1fr) 44px'],
 ['main .meal-list .meal-entry:has(>.week-meal-picture):not(:has(>.week-meal-picture img))>.meal-entry-main','grid-column:1;padding-inline-start:0'],
 ['main .meal-list .meal-entry:has(>.week-meal-picture):not(:has(>.week-meal-picture img))>.meal-people','margin-inline-start:0;padding-inline-start:0'],
 ['main .meal-view-tools','display:flex;flex-wrap:wrap;gap:0 24px'],
 ['main .meal-view-tools>button','flex:none;width:auto;padding:0;background:none;border:0;color:var(--accent);font-size:15px;font-weight:600'],
 ['main .meal-entry>.meal-actions:has(>.meal-recipe-link:only-child)','grid-column:1/-1;width:auto'],
 ['main .meal-entry:not(:has(.week-meal-picture img))>.meal-actions','padding-inline-start:0'],
 ['main .meal-slot-add','background:none;border:0;padding-inline:0;color:var(--accent);font-size:15px;font-weight:600'],
 ['main .meal-recipe-link','white-space:nowrap;overflow-wrap:normal;background:none;border:0;padding-inline:0;color:var(--accent);font-size:15px;font-weight:600'],
 // The year is a number, not a picture.
 ['main .year-card-badge','background:var(--accent-soft);color:var(--accentink,var(--accent))'],
 ['main .year-card .year-open','background:none;padding:0;color:var(--accent)'],
 // Notifications
 ['main .org-due>strong','color:var(--ink);font-weight:600'],
 ['main .org-due>small','color:var(--muted);font-weight:400'],
 ['main .org-due[data-late]>small','color:var(--danger);font-weight:600'],
 ['main .org-reminder-row>.org-actions>button:not(.active)','background:none;border:0;padding:0;color:var(--accent);font-size:15px;font-weight:600'],
 ['main .org-shared-timers button.active','background:var(--accent-soft);color:var(--accentink,var(--accent))'],
 // Days in a row are numbers. Only the chosen one has a ground.
 ['main .flat-days>.flat-day>:first-child','white-space:nowrap;overflow-wrap:normal;letter-spacing:-.04em'],
 ['main .flat-days>.flat-day:not([aria-pressed=true]),main .tt-days>button:not([aria-pressed=true])','background:none;border-color:transparent'],
 ['main .flat-days>.flat-day[aria-pressed=true],main .tt-days>button[aria-pressed=true]','border-color:transparent;background:var(--accent-soft)'],
 ['main .reward-actions>button.active','flex:none;width:auto'],
 ['main .intelligent-row>button','width:auto;min-width:44px;padding:0;background:none;border:0;justify-content:flex-end'],
 // Shopping: write, choose the list, tick off.
 ['main .experience-shopping-tools','display:flex;flex-wrap:wrap;align-items:center;gap:0 20px;margin:4px 0 0'],
 ['main .experience-shopping-tools>details','flex:none;width:auto;margin:0;padding:0;border:0'],
 ['main .experience-shopping-tools>details[open]:not(.look-pick)','flex:1 1 100%'],
 ['main .experience-shopping-tools>[hidden]','display:none'],
 ['main .experience-shopping-tools>details>summary','display:inline-flex;align-items:center;gap:6px;width:auto;min-height:44px;margin:0;padding:0;border:0;background:none;color:var(--accent);font-size:15px;font-weight:600'],
 ['main .shopping-list-content>h2','font-size:18px'],
 ['main .shopping-row','min-height:48px'],
 ['main .shopping-item-text','display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px;min-width:0'],
 ['main .shopping-item-quantity,main .shopping-item-text small','font-size:14px;color:var(--muted)'],
 ['main .shopping-category-group h2','font-size:15px;font-weight:700;color:var(--ink)'],
 ['main .shopping-category-group>.head','min-height:32px;margin:0;padding:0'],
 ['main .shopping-category-group','padding-block:8px 6px'],
 // Calendar: the filter is a word at the end of the line.
 ['main .calendar-view-toolbar','display:flex;flex-wrap:wrap;align-items:center;gap:0 16px;margin:0 0 8px;padding:0;background:none;box-shadow:none;border:0'],
 ['main .calendar-view-toolbar>.calendar-event-views','flex:1 1 auto;margin:0'],
 ['main .calendar-view-toolbar>.calendar-event-filter:not([open])','flex:0 0 auto;width:auto;margin:0'],
 ['main .calendar-view-toolbar>.calendar-event-filter[open]','flex:1 1 100%;width:100%;margin:0'],
 ['main .calendar-view-toolbar>.calendar-event-filter>summary','display:inline-flex;flex-direction:row;align-items:center;gap:6px;width:auto;min-height:44px;padding:0;background:none;border:0;border-radius:0;color:var(--accent);font-size:15px;font-weight:600'],
 ['main .calendar-view-toolbar>.calendar-event-filter,main .calendar-view-toolbar>.calendar-event-filter>summary','position:static;inset:auto;transform:none'],
 ['main .calendar-view-toolbar>.calendar-event-filter>summary>span','font-size:15px'],
 ['main .calendar-view-toolbar>.calendar-event-filter>summary>svg','display:none'],
 ['main .calendar-view-toolbar>.calendar-event-filter>summary>.calendar-filter-count','position:static;inset:auto'],
 ['main .calendar-event-views>button>span:not(:empty)','font-size:15px'],
 // Sums are numbers in the page, no tiles.
 ['main .trip-purse-sum','display:flex;flex-wrap:wrap;gap:8px 32px'],
 ['main .trip-purse-sum>div','background:none;border:0;border-radius:0;box-shadow:none;padding:0;flex:0 1 auto'],
 ['main .calendar-view-toolbar>.calendar-event-views','flex:1 1 200px;width:auto;min-width:0'],
 ['main .calendar-view-toolbar>.calendar-event-filter:not([open])>:not(summary)','display:none'],
 // Trips
 ['main .trip-chooser','display:inline-flex;align-items:center;gap:10px;width:auto;max-width:100%;min-height:44px;margin:-6px 0;padding:0;background:none;border:0;box-shadow:none;color:var(--ink);font:inherit;letter-spacing:inherit;text-align:start;white-space:normal'],
 [':is(main,dialog) .trip-picks>.trip-pick','background:none;border-radius:0;padding:8px 0'],
 [':is(main,dialog) .trip-picks .care-actions','display:flex;flex-wrap:wrap;gap:8px'],
 [':is(main,dialog) .trip-outline','background:none;border:1px solid var(--line-strong,color-mix(in srgb,var(--ink) 28%,transparent));color:var(--ink);font-size:15px;font-weight:600'],
 ['main .trip-entry>button.trip-quiet','width:auto;min-height:44px;margin:0;padding:8px 0'],
 ['main .trip-later>summary>small','flex:1;min-width:0;margin:0;color:var(--muted);font-size:14px;font-weight:400;text-align:end;overflow-wrap:anywhere'],
 ['main .trip-later>summary','gap:12px'],
 ['main .trip-later>summary>span','flex:0 1 auto'],
 ['main .trip-progress','display:grid;grid-template-columns:minmax(0,1fr);gap:6px;max-width:none'],
 ['main .trip-progress>p','display:flex;flex-wrap:wrap;gap:0 5px;margin:0;font-size:15px;line-height:1.4'],
 ['main .trip-progress>.trip-share','justify-content:space-between;gap:0 16px;font-size:14px;color:var(--muted)'],
 ['main .trip-progress .trip-bar','margin:0;height:4px;background:var(--look-tint)'],
 ['main .trip-tools','justify-content:flex-start;gap:0 20px'],
 ['main .trip-tools>button.look-toggle','display:inline-flex;align-items:center;gap:8px;flex:none;width:auto;min-height:44px;margin:0;padding:0;background:none;border:0;border-radius:0;color:var(--accent);font-size:15px;font-weight:600'],
 ['main .trip-group-head','display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;margin-top:8px'],
 ['main .trip-group-head>h3','margin:0;padding:0;font-size:16px;font-weight:700;color:var(--ink)'],
 ['main .trip-group:first-child>.trip-group-head','margin-top:0'],
 ['main .look-add','flex:none;width:44px;min-width:44px;height:44px;margin:0 -12px 0 0;padding:0;background:none;border:0;color:var(--accent);font-size:22px;font-weight:400;line-height:1'],
 ['main .look-more','margin:0;padding:0;background:none;border:0'],
 ['main .look-more>summary','display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0;color:var(--accent);font-size:15px;font-weight:600'],
 ['main .look-list-head','display:grid;gap:0;min-width:0;flex:1 1 0'],
 ['main .look-list-head>.shopping-counts','display:flex;flex-wrap:wrap;gap:0 12px;margin:0;padding:0;background:none;justify-content:flex-start;justify-self:start'],
 ['main .look-list-head>.shopping-counts>*','display:flex;flex-direction:row;align-items:baseline;gap:4px;padding:0;border:0'],
 ['main .look-list-head>.shopping-counts>:nth-child(3)','display:none'],
 ['main .look-list-head>.shopping-counts','grid-template-columns:none;width:auto'],
 // The dots of a store stand exactly above the dots of its items.
 ['main .market-head>.market-more>summary','margin-inline-end:0'],
 ['main .market-head>h2','hyphens:auto'],
 ['main .store-pictures .store-choice','padding-inline:0'],
 ['main .shopping-row>.focused-row-actions>summary','margin-inline-end:-12px;width:44px;min-width:44px;min-height:44px;padding:0;justify-content:center'],
 ['main .look-list-head>.shopping-counts :is(b,small)','font-size:14px;line-height:1.4'],
 ['main .look-list-head>.experience-shopping-source>summary','display:inline-flex;gap:6px;width:auto;min-height:44px;margin-block:-6px;padding:0;font-size:16px;font-weight:650'],
 ['main .look-spoken','position:absolute;width:1px;height:1px;margin:0;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap'],
 ['main .shopping-workflow-toolbar:has(.experience-shopping-source[open])>.look-list-head','flex:1 1 100%'],
 // What a list is narrowed down by: a small word above, no boxes.
 ['main :is(.catalog-filters,.project-toolbar)','display:grid;grid-template-columns:minmax(0,1fr);gap:0'],
 ['main .look-filter-fields,main .fields:has(+.maintenance-row)','display:grid;grid-template-columns:repeat(auto-fit,minmax(min(140px,100%),1fr));gap:8px 16px;margin:0 0 12px'],
 ['main :is(.look-filter-fields,.org-notification-filter,.fields:has(+.maintenance-row)) label,main .recipe-category-filter','font-size:13px;font-weight:500;color:var(--muted)'],
 ['main :is(.look-filter-fields,.org-notification-filter,.fields:has(+.maintenance-row)) select,main .recipe-category-filter select','background-color:transparent;border:0;border-bottom:1px solid var(--look-line);border-radius:0;padding-inline-start:0;font-weight:600'],
 ['main :is(.catalog-filters,.project-toolbar)>label:has(input:not([type=checkbox]))','grid-column:1/-1'],
 // The days of a task or a person are letters.
 ['main .mini-days','display:flex;flex-wrap:wrap;gap:2px 10px'],
 ['main .mini-days>span','display:inline;width:auto;min-width:0;height:auto;padding:0;background:none;border:0;border-radius:0;color:var(--muted);font-size:13px;font-weight:400;line-height:1.5'],
 ['main .mini-days>span.selected','color:var(--ink);font-weight:700;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px;text-decoration-color:var(--accent)'],
 ['main .catalog-row>.tile-icon:not(.avatar,:has(img))','display:none']
])
+sheet([
 ['main .experience-today-grid .experience-today-tasks','order:1'],['main .experience-today-grid .experience-today-calendar','order:2'],['main .experience-today-grid .experience-today-meals','order:3'],['main .experience-today-grid .experience-today-shopping','order:4'],['main .experience-today-grid .workspace-family','order:5'],
 ['main .shopping-row>.market-grip','display:none']
],'max-width:600px')
+sheet([['main .r5-settings-nav>.settings-tabs','display:none']],'max-width:680px')
+'@container kitchen-page (min-width:800px){'+HOST+' main .shopping-workspace .shopping-workflow-toolbar:not(#a#b#c#d#e#f#g){grid-row:2!important}'+HOST+' main .shopping-workspace .shopping-list-content:not(#a#b#c#d#e#f#g){grid-row:3!important}}'
+sheet([['main .trip-parts','display:none']],'min-width:1180px')
+sheet([
 ['main .meal-list .meal-day .meal-entry','border-top:0'],
 // Wide screens: the greeting is a band, not a poster, and the shopping list is one sheet.
 ['main .look-home','padding-top:16px;margin-bottom:12px'],
 ['main .look-home>.page-actions','margin:2px 0 14px'],
 ['main .shopping-group-stack>.shopping-category-group','border-radius:0;margin:0'],
 ['main .shopping-group-stack>.shopping-category-group:first-child','border-radius:16px 16px 0 0'],
 ['main .shopping-group-stack>.shopping-category-group:last-child','border-radius:0 0 16px 16px'],
 ['main .shopping-group-stack>.shopping-category-group:only-child','border-radius:16px'],
 ['main .shopping-workspace>.shopping-workspace-main>.shopping-workflow-toolbar','grid-column:1/-1'],
 ['main .shopping-workflow-toolbar>.experience-shopping-mode','flex:0 0 auto']
],'min-width:740px')
// ---- windows ----
// A window follows the pages: lines between its parts, no box in a box, the same buttons.
+sheet([
 [WINDOWS.map(x=>x+' button:not(.active,.primary,.hp-primary,.danger-button,[aria-pressed=true],.ah-tour-close,.ah-tour-quiet,.ah-tour-groups *)').join(','),'border-color:transparent;border-radius:10px;background:var(--look-tint);box-shadow:none'],
 [WINDOWS.map(x=>x+' :is(button.active,button.primary,button.hp-primary,button.danger-button,button[aria-pressed=true])').join(','),'border-radius:10px;box-shadow:none'],
 [WINDOWS.map(x=>x+' .localized-file-trigger').join(','),'border-color:transparent;border-radius:10px;background:var(--look-tint);box-shadow:none'],
 ['.hp-dialog','padding:16px'],
 ['.hp-dialog .hp-body','padding:0;scrollbar-width:thin'],
 ['.hp-dialog>.hp-bar','gap:12px;align-items:flex-start'],
 ['.hp-dialog>.hp-bar>h2','font-size:20px;line-height:1.25;padding-block:9px;margin:0;text-wrap:balance'],
 ['.hp-dialog>.hp-bar>button','flex:0 0 auto;min-width:max-content;padding-inline:14px;margin:0'],
 // Weeks: the dates on top, one week back and one ahead side by side.
 ['.hp-dialog .hp-week>strong','order:-1;flex:1 0 100%;text-align:start'],
 ['.hp-dialog .hp-week>button','flex:1 1 40%;margin:0'],
 [WINDOW_FOLD,'display:block;background:none;border:0;border-top:1px solid var(--look-line);border-radius:0;box-shadow:none;padding:0;margin:0'],
 [WINDOW_FOLD+'[open]','padding-bottom:16px'],
 ['.hp-dialog .hp-body>details+details','margin-top:-12px'],
 [WINDOW_FOLD+' '+WINDOW_FOLD.replace('.hp-dialog ',''),'border-top:0'],
 [WINDOW_FOLD+' '+WINDOW_FOLD.replace('.hp-dialog ','')+'[open]','padding-bottom:4px'],
 [WINDOW_FOLD+'+'+WINDOW_FOLD.replace('.hp-dialog ',''),'border-top:1px solid var(--look-line)'],
 [WINDOW_FOLD+'>summary','display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;min-height:52px;height:auto;padding:8px 2px;margin:0;background:none;border:0;border-radius:0;list-style:none;font-size:15px;font-weight:600;line-height:1.35;text-align:start'],
 ['.hp-dialog :is(.hp-receipt-gap,.hp-kitty):not([hidden])','border:0;border-radius:12px;background:var(--look-tint)'],
 ['.hp-dialog .hp-receipt-gap :is(.hp-receipt-choices>button)','background:var(--surface)'],
 ['.hp-dialog .hp-receipt-gap>button','background:none'],
 ['.hp-dialog article:not(.hp-receipt-items>*)','border:0;border-top:1px solid var(--look-line);border-radius:0;padding:12px 0;margin:0'],
 ['.hp-dialog .hp-receipt-items','border:0;border-top:1px solid var(--look-line);border-radius:0'],
 // The tutorials are a list, the introduction is the one filled entry.
 ['.ah-tour-groups','gap:0'],
 ['.ah-tour-groups button:not(.ah-tour-main)','border:0;border-top:1px solid var(--look-line);border-radius:0;background:none;box-shadow:none;margin:0;min-height:56px;padding:8px 2px'],
 ['.ah-tour-groups h3+button','border-top:0'],
 ['.ah-tour-groups h3','margin:20px 0 2px'],
 ['.ah-tour-groups .ah-tour-main','border:0;border-radius:12px;box-shadow:none;margin:0'],
 ['.ah-tour-close','border-radius:10px;background:none'],
 [FAQ,'display:block;background:none;border:0;border-top:1px solid var(--look-line);border-radius:0;box-shadow:none;padding:0;margin:0'],
 [FAQ+'[open]','padding-bottom:12px'],
 [FAQ+'>summary','display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;min-height:48px;padding:8px 2px;margin:0;background:none;border:0;list-style:none;font-size:15px;line-height:1.35;text-align:start']
])
+sheet([
 // Narrow phones: a long title keeps whole words beside the button.
 ['.hp-dialog>.hp-bar>h2','font-size:17px;padding-block:11px;overflow-wrap:break-word;hyphens:auto'],
 ['.hp-dialog>.hp-bar>button','padding-inline:10px;font-size:14px'],
 ['.experience-import-dialog>.head','flex-wrap:nowrap;gap:8px'],
 ['.experience-import-dialog>.head>h2','font-size:17px;flex:1 1 0;min-width:0;margin:0'],
 ['.experience-import-dialog>.head>button','flex:0 0 auto;padding-inline:10px;font-size:14px']
],'max-width:360px')
+'@media(min-width:601px){'+HOST+' main .focused-row-menu>[data-look-market]:not(#a#b#c#d#e#f#g){display:none!important}}'
+HOST+' :is('+WINDOW_FOLD+','+FAQ+')>summary:not(#a#b#c#d#e#f#g)::before{content:none!important;display:none!important}'
+HOST+' :is('+WINDOW_FOLD+','+FAQ+')>summary:not(#a#b#c#d#e#f#g)::after{content:""!important;flex:none!important;width:8px!important;height:8px!important;margin:0 4px 0 auto!important;border:solid var(--muted)!important;border-width:0 2px 2px 0!important;transform:rotate(-45deg)!important;transition:none!important}'
+HOST+' :is('+WINDOW_FOLD+','+FAQ+')[open]>summary:not(#a#b#c#d#e#f#g)::after{transform:rotate(45deg)!important}'
+HOST+' main .look-words-line>*+*:not(#a#b#c#d#e#f#g)::before{content:" · ";color:var(--muted);font-weight:400}'
+HOST+' main :is(.look-pick,.look-more,.experience-shopping-tools>details,.experience-shopping-source,.calendar-view-toolbar>.calendar-event-filter)>summary:not(#a#b#c#d#e#f#g)::after{content:""!important;flex:none!important;display:block!important;position:static!important;width:7px!important;height:7px!important;margin:-4px 2px 0 2px!important;padding:0!important;background:none!important;border:solid currentColor!important;border-width:0 2px 2px 0!important;border-radius:0!important;transform:rotate(45deg)!important}'
+HOST+' main .look-pick .row-more-list>[aria-pressed=true]:not(#a#b#c#d#e#f#g)::after{content:"\\2713";content:"\\2713"/"";margin-inline-start:auto;padding-inline-start:16px;color:var(--accent);font-weight:700}'
// ---- shopping mode: only shopping ----
+sheet([
 [SHOP+'>:not(.shopping-mode-bar,.shopping-workspace,.shopping-list-content,.shopping-quick,.shopping-more,.basket-line,.notice,.error,.workspace-sidebar,[role=alert],[role=status])','display:none'],
 [SHOP+' :is(.market-more,.look-list-head,.shopping-counts,.shopping-workflow-toolbar,.focused-row-actions,.market-grip,.basket-line>button,.experience-shopping-tools,.experience-shopping-batch,.shopping-empty-actions,.shopping-list-content>h2,.shopping-category-group>.head .count)','display:none'],
 [SHOP+' .shopping-completed-stack h2,main:not([data-cart-open]).experience-shopping-focus .shopping-completed-stack .shopping-row,main[data-add-closed]>.shopping-quick','display:none'],
 ['main .shopping-mode-bar','grid-template-columns:minmax(0,1fr) auto;margin:0 0 4px;padding:12px 16px 14px;border-radius:14px;box-shadow:none'],
 ['main .shopping-mode-icon','display:none'],
 ['main .shopping-mode-text strong','font-size:19px;overflow-wrap:anywhere'],
 [SHOP+' .shopping-cart-fold','display:flex;align-items:center;gap:10px;width:100%;min-height:52px;margin:0;padding:0;border:0;border-radius:0;background:none;color:var(--ink);font-size:15px;font-weight:650;text-align:start'],
 [SHOP+' .shopping-cart-fold b','color:var(--muted);font-weight:600'],
 ['main .shopping-more','display:flex;align-items:center;justify-content:flex-start;gap:8px;width:auto;min-height:48px;margin:4px 0;padding:0 var(--look-edge);border:0;background:none;color:var(--accentink,var(--accent));font-size:15px;font-weight:650'],
 [SHOP+' .shopping-completed-stack .head','display:none'],
 [SHOP+' .shopping-completed-stack','margin-block:0;gap:0'],
 [SHOP+' .shopping-completed-stack .shopping-category-group','padding-block:0;margin-block:0;border:0;gap:0'],
 ['main .shopping-all-in','display:grid;justify-items:start;gap:6px;padding:20px 0 12px'],
 ['main .shopping-all-in strong','font-size:21px;line-height:1.25'],
 ['main .shopping-all-in p','margin:0 0 8px;color:var(--muted);font-size:15px'],
 ['main :is(.shopping-cart-fold,.shopping-more,.shopping-all-in)[hidden]','display:none'],
 [SHOP+'>.shopping-quick','position:static;padding-block:8px 12px;margin:0;box-shadow:none'],
 [SHOP+' .shopping-row .taskcheck','flex:1 1 100%;min-height:56px'],
 [SHOP+' .shopping-row .taskcheck strong','font-size:17px'],
 // The page style in the settings: preview on top, words below, and a clear mark on the chosen one.
 [':is(main,dialog) .appearance-surfaces>button','position:relative;display:grid;grid-template-columns:minmax(0,1fr);justify-items:start;align-content:start;gap:10px;padding:14px;border:2px solid transparent;border-radius:12px;background:var(--look-tint)'],
 [':is(main,dialog) .appearance-surfaces>button[aria-pressed=true]','border-color:var(--accent);background:var(--accent-soft)'],
 [':is(main,dialog) .appearance-surfaces .choice-tick','display:none;position:absolute;inset:8px 8px auto auto;width:22px;height:22px;border-radius:50%;background:var(--accent);color:var(--onaccent);font-style:normal;font-size:13px;font-weight:700;line-height:22px;text-align:center'],
 [':is(main,dialog) .appearance-surfaces>[aria-pressed=true] .choice-tick','display:block'],
 // The last period: what it was on the left, changing it on the right.
 ['main .cyc-last','display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;margin:4px 0 0'],
 ['main .cyc-last>div','display:grid;gap:2px;min-width:0'],
 ['main .cyc-last span','color:var(--muted);font-size:13px'],
 ['main .cyc-last strong','font-size:15px;font-weight:600'],
 ['main .cyc-last .cyc-change','flex:none;min-height:44px;margin:0;padding:0 14px;border:0;background:var(--look-tint);text-decoration:none;color:var(--ink);font-size:14px;font-weight:600']
])
+sheet([[SHOP+'>.shopping-more','margin:0 calc(var(--look-g)*-1);width:calc(100% + var(--look-g)*2);max-width:none;border-radius:0;background:var(--surface);padding-inline:var(--look-g)'],[SHOP+'>.shopping-quick','margin:0 calc(var(--look-g)*-1);width:auto;max-width:none;padding:0 var(--look-g) 14px']],'max-width:600px')
+HOST+' main .shopping-more:not(#a#b#c#d#e#f#g)::before{content:"+";content:"+"/"";font-size:20px;font-weight:500;line-height:1}'
+HOST+' main .shopping-quick:not(#a#b#c#d#e#f#g)::after{content:none!important}'
+'@media(max-width:899px){'+MODE+' :is(header:not(.access-header),.mobile-dock):not(#a#b#c#d#e#f#g){display:none!important}'+MODE+' main .shopping-mode-bar:not(#a#b#c#d#e#f#g){top:calc(var(--safe-area-inset-top,env(safe-area-inset-top,0px)) + 8px)!important}'+MODE+' main:not(#a#b#c#d#e#f#g){padding-top:calc(var(--safe-area-inset-top,env(safe-area-inset-top,0px)) + 8px)!important}}'
// ---- one sheet of paper ----
+SHEET+'{--bg:var(--surface);--look-gap:0px}'
+sheet([
 // No panels: what belongs together stands together, a line starts the next part.
 [PARTS,'background:none;border-radius:0;border-top:1px solid var(--look-line)'],
 [FIRST,'border-top:0'],
 ['main .look-overview,main .experience-today','border-top:0'],
 ['header:not(.access-header)','background:var(--bg)'],
 ['main .look-home','background:none;padding-bottom:0;margin-bottom:0;border-radius:0'],
 ['main .look-overview,main .look-band','background:none'],
 // Adding is a word with a plus, only what you do right now stays filled.
 ['main .pageintro .page-actions button.active,main .pageintro .month-action','background:none;border-color:transparent;color:var(--accent);padding-inline:6px'],
  ['main .week-controls>button,main .task-overdue>summary,main .shopping-add-line>button.active:not(:enabled)','background:none;border:1px solid var(--look-line)']
],'',SHEET)
+SHEET+' .look-home:not(#a#b#c#d#e#f#g)::after{height:3px!important;background:var(--accent)!important}';

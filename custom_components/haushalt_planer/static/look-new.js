import {arrangePages,PAGES_CSS} from './look-pages.js?v=0.91.0-beta.1';
// The new look (beta, 0.91): content sits on the page instead of in boxes, one clear main action, calmer buttons.
// It is a layer over the existing pages. Off by default, chosen per browser, no change to stored household data.
const KEY='alltagshub:look:v1';
export function readLook(){try{return globalThis.localStorage.getItem(KEY)==='new'?'new':'classic'}catch{return 'classic'}}
export function writeLook(value){try{value==='new'?globalThis.localStorage.setItem(KEY,'new'):globalThis.localStorage.removeItem(KEY)}catch{}}
export function applyLook(p){if(readLook()==='new')p.setAttribute('data-look','new');else p.removeAttribute('data-look')}

// Every rule weighs the same and stands above the older ones, so inside this sheet simply the later one counts.
const strong=css=>css.split(';').filter(Boolean).map(x=>x+'!important').join(';');
const rule=([selector,css])=>':host([data-look=new]) :where('+selector+'):not(#a#b#c#d#e#f){'+strong(css)+'}';
const sheet=(rows,media)=>media?'@media('+media+'){'+rows.map(rule).join('')+'}':rows.map(rule).join('');

// Everything that used to be a card directly on the page.
const CARDS='section:not(.segmented,.pet-leash,section section,.metrics>*,.reward-summary>*),.year-card,.experience-disclosure,.shared-family-plan,.household-advice,.org-family-timers,.progress-detail,.shopping-budget,.ah-tour-entry,.chat-rooms,.experience-agenda,.experience-today-tasks,.intelligent-today,.workspace-family,.shopping-completed-stack,.dashboard-card';
const ON_PAGE=CARDS.split(/,(?![^(]*\))/).map(x=>'main '+x).join(',');
// Boxes inside a card: a line or plain space is enough.
const INNER='main .insight-card,main .points-help,main .smart-stock-review,main .smart-week-outlook,main .pantry-advanced,main .ai-local-recipes,main .challenge-goal,main .module-empty,main .pd-stat,main .vacation-period,main .settings-part,main .wall-experience-editor,main .notification-person,main .room-linked,main .collection-settings,main .org-documents,main .appearance-panel,main .profile-group,main .experience-family-overview,main .experience-family-calendar';

const ROUND='.cyc-grid *,.todo-star,.experience-shopping-mode,.active,.primary,.danger-button,[aria-pressed=true],.shopping-row *,.icon-button,.today-task-customize,.mobile-dock *,.workspace-sidebar *,.segmented *,.my-task-filters *,.calendar-planner-tabs *,[role=tablist] *,.row-more-list *,.task-menu *,.recipe-tools-menu *,.focused-row-menu *,.calendar-more-list *,.look-people *,.child-dashboard *,.calendar-strip *,[class*=photo],[class*=swatch],[class*=avatar],[class*=palette]';
const BUTTON='main button:not(.mobile-dock *,.workspace-sidebar *,.segmented *,.my-task-filters *,.calendar-planner-tabs *,[role=tablist] *,.look-people *,.child-dashboard *,[class*=photo],[class*=swatch],[class*=avatar],[class*=palette],[class*=date],[class*=day])';
// Phones carry a quiet page head, the bar at the bottom reaches from edge to edge.
const PHONE=[
 ['.mobile-dock','left:var(--mobile-left,0px);right:var(--mobile-right,0px);bottom:0;border:0;border-top:1px solid var(--look-line);border-radius:0;background:var(--surface);box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:4px 6px max(4px,env(safe-area-inset-bottom,0px))'],
 ['.mobile-dock button svg','background:none;padding:4px 0'],
 ['.mobile-dock button[aria-current=page],.mobile-dock button[aria-expanded=true]','background:none;color:var(--accent)'],
 ['header .brand','visibility:hidden']
];
export const LOOK_CSS=':host([data-look=new]){--bg:var(--surface);--look-line:color-mix(in srgb,var(--ink) 13%,transparent);--look-tint:color-mix(in srgb,var(--ink) 6%,transparent);background:var(--surface)}'+sheet([
 // App frame
 ['header','background:var(--surface);border-bottom:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none'],
 ['.quick-create','background:none;border:0;color:var(--ink)'],
 [ON_PAGE,'background:none;border:0;border-top:1px solid var(--look-line);border-radius:0;box-shadow:none;padding:20px 0 4px'],
 [INNER,'background:none;border:0;border-top:1px solid var(--look-line);border-radius:0;box-shadow:none;padding:14px 0'],
 ['main .pageintro+section,main .pageintro+.studio-toolbar+section,main .studio-toolbar[hidden]+*,main .segmented+section,main .look-first','border-top:0;padding-top:4px'],
 ['main .shopping-budget','padding-block:4px;margin-bottom:0'],
 ['main .experience-family-overview','margin-top:4px;padding-block:4px'],
 ['main .experience-disclosure,main .shared-family-plan,main .household-advice,main .org-family-timers,main .progress-detail,main .smart-week-outlook','padding-block:4px;margin-bottom:0'],
 ['main .pet-leash','border:0;border-radius:12px;box-shadow:none'],
 ['main .pageintro h2','font-size:28px;font-weight:800;letter-spacing:-.02em;line-height:1.15'],
 ['main .page-studio-actions button,main .page-more>summary,main .calendar-more-menu>summary,main .studio-customize','background-color:transparent;border:0;box-shadow:none'],
 // An opening part is a line of text, not a box
 ['main details:not(.row-more,.header-more,.task-options,.recipe-tools,.focused-row-actions,.calendar-more-menu,.r5-settings-switcher,.look-fold)','background:none;border-inline:0;border-block-end:0;border-radius:0;box-shadow:none'],
 ['main details details:not(.row-more,.task-options,.recipe-tools,.focused-row-actions),main section details:not(.row-more,.task-options,.recipe-tools,.focused-row-actions,.calendar-more-menu,.look-fold)','border:0;padding-inline:0'],
 ['main details:not(.row-more,.header-more,.task-options,.recipe-tools,.focused-row-actions,.calendar-more-menu,.r5-settings-switcher,.look-enter)>summary','background:none'],
 // Buttons: one filled main action, everything else a calm tone without a frame
 [BUTTON,'border-radius:10px;box-shadow:none'],
 [BUTTON+':not(.active,.primary,.danger-button,[aria-pressed=true],[aria-current],[data-state])','border-color:transparent'],
 ['main :is(button.secondary,button:not([class]),button[class=""],.workspace-add,.localized-file-trigger,.actual-button,.cyc-step,.finance-secondary-add,.meal-slot-add,.meal-recipe-link,[aria-pressed=false],[data-recovery],.pet-card-link,.hp-primary,.calendar-setup-action,.settings-exit,.catalog-edit-action):not('+ROUND+')','background:var(--look-tint);border-color:transparent;border-radius:10px;box-shadow:none'],
 ['main .task-overdue>summary','background:var(--look-tint);border-color:transparent;border-radius:10px'],
 ['.app-dialog button:not(.active,.primary,.danger-button)','border-color:transparent;border-radius:10px;background:var(--look-tint);box-shadow:none'],
 ['.app-dialog button','border-radius:10px'],
 ['main details.task-room-picker','border:1px solid var(--btn-line);border-radius:12px;padding-inline:12px'],
 ['main :is(.appearance-modes,.appearance-decor,.wall-position-grid)>[aria-pressed=true]','background:var(--accent-soft);border-color:var(--accent);border-radius:10px'],
 ['main .shopping-row button,main .icon-button','background:none;border-color:transparent'],
 ['main .segmented,main .calendar-planner-tabs,main .my-task-filters','border:0;border-radius:12px;background:var(--look-tint)'],
 ['main .segmented button,main .calendar-planner-tabs button,main .my-task-filters button','border-radius:9px;box-shadow:none'],
 // Numbers stand on the page
 ['main .metrics,main .vehicle-metrics,main .reward-summary,main .private-metrics,main .shopping-counts,main .fact-grid,main .family-progress-grid','border:0;background:none;gap:4px 20px'],
 ['main .metrics>*,main .private-metric,main .family-progress-item,main .shopping-counts>*,main .care-stat,main .vehicle-metrics>*','background:none;border:0;box-shadow:none;border-radius:0;padding:8px 0'],
 // No icon plates in front of headings, no plates behind empty states
 ['main .workspace-card-heading>.workspace-icon,main .empty-mark,main .module-empty>.workspace-icon,main .empty-icon,main .care-empty-icon','display:none'],
 ['main .workspace-card-heading>button','background:none;border:0'],
 ['main .care-note,main .cyc-said,main .bank-rules,main details.task-checklist','background:none;border:0;border-top:1px solid var(--look-line);border-radius:0;padding-inline:0'],
 // Meals and appointments of a day as plain rows
 ['main .meal-entry,main .calendar-event,main .agenda-meal,main .person-editor-card,main .food-profile','background:none;border:0;border-top:1px solid var(--look-line);border-radius:0;box-shadow:none;padding-inline:0'],
 ['main .market-head','background:none;border:0;border-radius:0;padding-inline:0;margin-inline:0']
])+sheet(PHONE,'max-width:739px')+sheet([['main .pageintro h2','font-size:23px'],['main .cook-main>.cook-navigation','margin-left:0;margin-right:0;padding-left:0;padding-right:0']],'max-width:739px').replace('font-size:23px','font-size:clamp(22px,7.6vw,28px)')+PAGES_CSS;

const el=(p,tag,cls,text)=>{const n=p.ownerDocument.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
export function installLook(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,render=Panel.prototype.render;
 const choose=(p,value)=>{writeLook(value);p.render();p.shadowRoot.querySelector('.header-more summary,[data-look-toggle]')?.focus({preventScroll:true})};
 Panel.prototype.render=function(...args){
  const out=render.apply(this,args);if(this.activeDialog)return out;
  applyLook(this);const root=this.shadowRoot,on=readLook()==='new',name=on?t('Bisheriges Design','Previous look'):t('Neues Design testen','Try the new look');
  if(on){
   root.append(el(this,'style','',LOOK_CSS));const before=root.activeElement;try{arrangePages(this,t)}catch(err){console.warn('Alltagshub new look',err)}
   // Moving an element drops its focus. Inside a closed row the row itself takes it.
   if(before?.isConnected&&root.activeElement!==before){const row=before.closest('details:not([open])');(row&&!row.querySelector(':scope>summary')?.contains(before)?row.querySelector(':scope>summary'):before)?.focus({preventScroll:true})}
  }
  if(this.demoActive)return out;
  const toggle=cls=>{const b=el(this,'button',cls,name);b.type='button';b.dataset.lookToggle='';b.addEventListener('click',()=>choose(this,on?'classic':'new'));return b};
  const menu=root.querySelector('.header-more-menu');if(menu){const b=toggle('');b.dataset.menuIcon='device';const device=[...menu.children].find(x=>x.localName==='button'&&x.textContent.trim()===t('Geräteeinstellungen','Device settings'));if(device)device.after(b);else menu.append(b)}
  const kids=root.querySelector('main.child-dashboard .kid-tools');if(kids)kids.append(toggle('kid-picture-toggle'));
  const panel=root.querySelector('.local-appearance>.appearance-panel,.local-appearance>:not(summary)');if(panel){const row=el(this,'div','look-choice');row.append(el(this,'strong','',t('Neues Design (Beta)','New look (beta)')),el(this,'small','',t('Gilt nur für diesen Browser. Du kannst jederzeit zurück.','Applies to this browser only. You can go back at any time.')),toggle('secondary'));panel.before(row)}
  return out;
 };
}

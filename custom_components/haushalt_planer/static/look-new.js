import {weightless} from './quick-rules.js?v=0.92.0-beta.9';
import {arrangePages,PAGES_CSS} from './look-pages.js?v=0.92.0-beta.9';
// The new look (beta, 0.91): content sits on the page instead of in boxes, one clear main action, calmer buttons.
// It is a layer over the existing pages and the only look people see since 0.92.0-beta.9.
// EMERGENCY SWITCH: the previous look stays in the code. Set CLASSIC_FALLBACK to true and every browser starts in the
// previous look again, with the switch in the menu and in the settings to move to the new one. No data changes.
export const CLASSIC_FALLBACK=false;
// A browser that stores the value 'classic' keeps the previous look. Nothing in the app writes it while the switch is
// off; the tests use it to keep the previous look working.
const KEY='alltagshub:look:v1',BASE=CLASSIC_FALLBACK?'classic':'new',OTHER=CLASSIC_FALLBACK?'new':'classic';
export function readLook(){try{return globalThis.localStorage.getItem(KEY)===OTHER?OTHER:BASE}catch{return BASE}}
export function writeLook(value){try{value===OTHER?globalThis.localStorage.setItem(KEY,OTHER):globalThis.localStorage.removeItem(KEY)}catch{}}
export function applyLook(p){if(readLook()==='new')p.setAttribute('data-look','new');else p.removeAttribute('data-look')}

// Every rule weighs the same and stands above the older ones, so inside this sheet simply the later one counts.
const strong=css=>css.split(';').filter(Boolean).map(x=>x+'!important').join(';');
const rule=([selector,css])=>weightless(selector).map(x=>':host([data-look=new]) :where('+x+'):not(#a#b#c#d#e#f)').join(',')+'{'+strong(css)+'}';
const sheet=(rows,media)=>media?'@media('+media+'){'+rows.map(rule).join('')+'}':rows.map(rule).join('');

// Everything that used to be a card directly on the page.
const CARDS='section:not(.segmented,.pet-leash,section section,.metrics>*,.reward-summary>*),.year-card,.experience-disclosure:not(.experience-shopping-source),.shared-family-plan,.household-advice,.org-family-timers,.progress-detail,.shopping-budget,.ah-tour-entry,.chat-rooms,.experience-agenda,.experience-today-tasks,.intelligent-today,.workspace-family,.shopping-completed-stack,.dashboard-card';
const ON_PAGE=CARDS.split(/,(?![^(]*\))/).map(x=>'main '+x).join(',');
// Boxes inside a card: a line or plain space is enough.
const INNER='main .insight-card,main .points-help,main .smart-stock-review,main .smart-week-outlook,main .pantry-advanced,main .ai-local-recipes,main .challenge-goal,main .module-empty,main .pd-stat,main .vacation-period,main .settings-part,main .wall-experience-editor,main .notification-person,main .room-linked,main .collection-settings,main .org-documents,main .appearance-panel,main .profile-group,main .experience-family-overview,main .experience-family-calendar';

const ROUND='.cyc-grid *,.todo-star,.experience-shopping-mode,.active,.primary,.danger-button,[aria-pressed=true],.shopping-row *,.icon-button,.today-task-customize,.mobile-dock *,.workspace-sidebar *,.segmented *,.my-task-filters *,.calendar-planner-tabs *,[role=tablist] *,.row-more-list *,.task-menu *,.recipe-tools-menu *,.focused-row-menu *,.calendar-more-list *,.look-people *,.child-dashboard *,.calendar-strip *,[class*=photo],[class*=swatch],[class*=avatar],[class*=palette]';
const BUTTON='main button:not(.mobile-dock *,.workspace-sidebar *,.segmented *,.my-task-filters *,.calendar-planner-tabs *,[role=tablist] *,.look-people *,.child-dashboard *,[class*=photo],[class*=swatch],[class*=avatar],[class*=palette],[class*=date],[class*=day])';
const MENUS='.calendar-view-toolbar>details,.row-more,.header-more,.task-options,.recipe-tools,.focused-row-actions,.calendar-more-menu,.r5-settings-switcher,.look-enter';
const FOLD='main details:not('+MENUS+',nav *)';
const STACKS='.today-attention,.meal-list,.week-grid,.experience-today-grid,.today-summary-column,.today-primary,.today-secondary,.my-task-groups,.meal-grid,.meal-workspace-main,.meal-workspace-side,.meal-workspace,.shopping-group-stack,.shopping-list-content,.shopping-workspace-side,.shopping-workspace-main,.shopping-workspace,.pantry-workspace,.project-grid,.vehicles-view,.progress-goals,.progress-columns,.progress-side,.progress-main,.cyc-column,.cyc-columns,.care-view,.care-stats,.studio-grid';
const ALONE='details.experience-disclosure:not(.experience-shopping-source),details.shared-family-plan,details.household-advice,details.org-family-timers,details.progress-detail,details.smart-week-outlook,details.shopping-budget';
// Phones carry a quiet page head, the bar at the bottom reaches from edge to edge.
const PHONE=[
 ['main .shopping-workflow-toolbar','margin-inline:calc(var(--look-g)*-1);width:calc(100% + var(--look-g)*2);max-width:none;border-radius:0;margin-block:4px var(--look-gap);padding-block:12px'],
 ['main .shopping-workflow-toolbar>*','flex:1 1 0;width:auto;min-width:0'],
 ['main .shopping-workflow-toolbar>button','flex:0 1 auto'],
 ['main .shopping-workflow-toolbar>details[open]','flex:1 1 100%'],
 ['main','padding-inline:var(--look-g)'],
 ['header:not(.access-header)','padding-inline:calc(var(--look-g) - 10px)'],
 ['.access-header','padding-inline:var(--look-g)'],
 [ON_PAGE,'margin-inline:calc(var(--look-g)*-1);width:auto;max-width:none;border-radius:0;margin-block:0 var(--look-gap)'],
 ['main','padding-top:14px'],
 ['main .chat-entry','padding-inline:0'],
 ['main :is('+STACKS+')>:is(section,div,aside)','margin-block:0'],
 [FOLD,'margin-inline:0;width:auto'],
 ['main .experience-today','margin-inline:0'],
 ['main :is('+ALONE+'):not(section:not(.experience-today,.shopping-workspace) *,.look-fold-body *,details *)','margin-inline:calc(var(--look-g)*-1);border-radius:0;margin-block:0 var(--look-gap)'],
 ['main .studio-grid','margin-inline:calc(var(--look-g)*-1);width:auto;max-width:none;gap:8px'],
 ['main .studio-widget:not(.studio-editing)','border-radius:0'],
 ['main .pet-leash','margin-inline:calc(var(--look-g)*-1);width:calc(100% + var(--look-g)*2);max-width:none;border-radius:0;margin-block:0 var(--look-gap)'],
 ['main .pageintro h2','font-size:clamp(22px,7.4vw,28px)'],
 ['main .pageintro[data-long-title] h2','font-size:clamp(18px,5.8vw,25px)'],
 ['main .cook-main>.cook-navigation','margin-inline:0;padding-inline:0'],
 ['.mobile-dock','left:var(--mobile-left,0px);right:var(--mobile-right,0px);bottom:0;border:0;border-top:1px solid var(--look-line);border-radius:0;background:var(--surface);box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:4px 6px max(4px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))'],
 ['.mobile-dock button svg','background:none;padding:4px 0'],
 ['.mobile-dock button[aria-current=page],.mobile-dock button[aria-expanded=true]','background:none;color:var(--accent)']
];
// One grid for every page. --look-g is the page edge, --look-p the inner edge of a panel.
// On a phone panels reach from edge to edge, so text, fields, lines and arrows share exactly one left and one right edge.
const ICON='main :is(.row-more:not(.look-enter),.page-more,.task-options:not(.task-overdue),.recipe-tools,.focused-row-actions,.calendar-more-menu)>summary';
export const LOOK_CSS=':host([data-look=new]){--look-g:16px;--look-gap:8px;--look-p:16px;--look-line:color-mix(in srgb,var(--ink) 12%,transparent);--look-tint:color-mix(in srgb,var(--ink) 6%,transparent)}@media(min-width:740px){:host([data-look=new]){--look-p:20px;--look-gap:12px}}'+sheet([
 // App frame
 ['header:not(.access-header)','position:sticky;top:var(--safe-area-inset-top,env(safe-area-inset-top,0px));background:var(--bg);border-bottom:0;box-shadow:0 calc(var(--safe-area-inset-top,env(safe-area-inset-top,0px))*-1) 0 0 var(--bg);backdrop-filter:none;-webkit-backdrop-filter:none'],
 ['.quick-create','background:none;border:0;color:var(--ink)'],
 // Panels carry the content. No frames, no shadows, one inner edge.
 [ON_PAGE,'background:var(--surface);border:0;border-radius:16px;box-shadow:none;padding:var(--look-p);margin-block:0 var(--look-gap)'],
 [INNER,'background:none;border:0;border-top:1px solid var(--look-line);border-radius:0;box-shadow:none;padding:14px 0 0;margin-block:14px 0'],
 ['main :is(.experience-today,.look-overview)','background:none;padding:0;margin-block:0'],
 // What follows the overview of the day keeps the same gap as everything else
 ['main .experience-today:has(+:not(style,script,[hidden]))','margin-block-end:var(--look-gap)'],
 ['main .pet-leash','border:0;border-radius:16px;box-shadow:none;padding:12px var(--look-p);margin-block:0 var(--look-gap)'],
 // Page head
 ['main .pageintro','background:none;border:0;box-shadow:none;border-radius:0;padding:0;margin:0 0 14px'],
 ['main .pageintro h2','font-size:28px;font-weight:800;letter-spacing:-.02em;line-height:1.15;margin:0'],
 ['main .pageintro p','margin:4px 0 0'],
 ['main .page-studio-actions button,main .page-more>summary,main .calendar-more-menu>summary,main .studio-customize','background-color:transparent;border:0;box-shadow:none'],
 // A part that opens is one row: name on the left edge, arrow on the right edge.
 [FOLD,'background:none;border:0;border-radius:0;box-shadow:none;padding:0;margin:0'],
 [FOLD+'+details:not('+MENUS+')','border-top:1px solid var(--look-line)'],
 // The same row standing on its own is a panel.
 ['main :is('+ALONE+'):not(section:not(.experience-today,.shopping-workspace) *,.look-fold-body *,details *)','background:var(--surface);border:0;border-radius:16px;padding:4px var(--look-p);margin-block:0 var(--look-gap)'],
 [FOLD+'>summary','display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;min-height:48px;padding:8px 0;margin:0;background:none;border:0;border-radius:0;list-style:none;font-size:15px;font-weight:600;line-height:1.35;text-align:start;justify-content:flex-start'],
 // Buttons: one filled main action, everything else a calm tone without a frame
 [BUTTON,'border-radius:10px;box-shadow:none'],
 [BUTTON+':not(.active,.primary,.danger-button,[aria-pressed=true],[aria-current],[data-state])','border-color:transparent'],
 ['main :is(button.secondary,button:not([class]),button[class=""],.workspace-add,.localized-file-trigger,.actual-button,.cyc-step,.finance-secondary-add,.meal-slot-add,.meal-recipe-link,[aria-pressed=false],[data-recovery],.claim-button,.pet-card-link,.recipe-shop-button,.hp-primary,.calendar-setup-action,.settings-exit,.catalog-edit-action):not('+ROUND+')','background:var(--look-tint);border-color:transparent;border-radius:10px;box-shadow:none'],
 ['main .task-overdue>summary','background:var(--look-tint);border-color:transparent;border-radius:10px;min-height:44px;padding:0 14px'],
 ['main .task>.claim-button','background:var(--look-tint);border-color:transparent;border-radius:10px;min-height:44px;padding:0 14px;font-size:13px;font-weight:600'],
 ['main .task-overdue','margin-block-start:-6px'],
 ['.app-dialog button:not(.active,.primary,.danger-button,.dialog-danger)','border-color:transparent;border-radius:10px;background:var(--look-tint);box-shadow:none'],
 ['.app-dialog button:not(.trip-window-head>button)','border-radius:10px'],
 // What is chosen in a window has to look chosen.
 ['.app-dialog button[aria-pressed=true]:not(.active,.primary)','border-color:var(--accent);background:var(--accent-soft)'],
 ['.app-dialog .trip-window-head>button','background:none;box-shadow:none'],
 ['main details.task-room-picker','border:1px solid var(--btn-line);border-radius:12px;padding-inline:12px'],
 ['main :is(.appearance-modes,.appearance-decor)>[aria-pressed=true]','background:var(--accent-soft);border-color:var(--accent);border-radius:10px'],
 ['main .shopping-row button,main .icon-button,main .star-buttons>button','background:none;border-color:transparent'],
 ['main .segmented,main .calendar-planner-tabs,main .my-task-filters','border:0;border-radius:12px;background:var(--look-tint);margin-block:0 var(--look-gap)'],
 ['main .segmented button,main .calendar-planner-tabs button,main .my-task-filters button','border-radius:9px;box-shadow:none'],
 // Numbers stand on the page
 ['main .metrics,main .vehicle-metrics,main .reward-summary,main .private-metrics,main .shopping-counts,main .fact-grid,main .family-progress-grid','border:0;background:none;gap:4px 20px;padding-inline:0;margin-inline:0'],
 ['main .metrics>*,main .private-metric,main .family-progress-item,main .shopping-counts>*,main .care-stat,main .vehicle-metrics>*','background:none;border:0;box-shadow:none;border-radius:0;padding:8px 0'],
 // No icon plates in front of headings, no plates behind empty states
 ['main .workspace-card-heading>.workspace-icon,main .empty-mark,main .module-empty>.workspace-icon,main .empty-icon,main .care-empty-icon,main .studio-widget-head>.studio-widget-icon','display:none'],
 ['main .workspace-card-heading>button','background:none;border:0'],
 ['main .care-note,main .cyc-said,main .bank-rules','background:none;border:0;border-top:1px solid var(--look-line);border-radius:0;padding-inline:0'],
 // Meals and appointments of a day as plain rows
 ['main .meal-entry,main .calendar-event,main .agenda-meal,main .person-editor-card,main .food-profile','background:none;border:0;border-top:1px solid var(--look-line);border-radius:0;box-shadow:none;padding-inline:0'],
 ['main .market-head','background:none;border:0;border-radius:0;padding-inline:0;margin-inline:0'],
 // Own start page: every widget is a panel, small ones stand side by side
 ['main .studio-widget:not(.studio-editing)','background:var(--surface);border:0;border-radius:16px;box-shadow:none;padding:var(--look-p);min-height:0'],
 ['main .studio-widget-head h3','font-size:18px;font-weight:700'],
 ['main .studio-open','border:0;background:none'],
 ['main .studio-toolbar:not([data-studio-editing=true])','margin:0;min-height:0'],
 // Shopping: choosing the list and starting belong together
 ['main .shopping-workflow-toolbar','display:flex;flex-wrap:wrap;align-items:center;gap:0 16px;background:var(--surface);border-radius:16px;padding:12px var(--look-p);margin-block:4px var(--look-gap)'],
 ['main .shopping-workflow-toolbar>*','margin:0;flex:1 1 240px'],
 ['main .shopping-workflow-toolbar>details','background:none;padding:0;margin:0;border-radius:0'],
 ['main .today-meal-picture:not(:has(img))','background:var(--look-tint);border:0;border-radius:10px'],
 ['main .studio-widget button:not(.studio-open,.active,.primary)','background:var(--look-tint);border-color:transparent;border-radius:10px'],
 ['main :is(.head,.store-head,summary)>.count:last-child,main .market-head>.count,main .day-card .count','padding-inline:0;min-width:0;border:0;background:none;text-align:end'],
 ['main>:is('+STACKS+')','margin-block-end:var(--look-gap)'],
 // One gap between panels, no matter which part of the app built the list
 ['main :is('+STACKS+')','gap:var(--look-gap)'],
 ['main :is('+STACKS+')>:is(section,div,aside)','margin-block:0'],
 ['main .meal-entry>:first-child:not(.today-meal-picture)','padding-inline-start:0;margin-inline-start:0'],
 // A box that opens with a row needs no extra space above it
 ['main section:has(>details:first-child:last-child)','padding-block:4px'],
 [INNER.split(',').map(x=>x+':first-child').join(','),'border-top:0;margin-top:0;padding-top:0'],
 ['main .shopping-quick details+details','border-top:0'],
 ['main .shopping-quick :has(>details+details)','column-gap:24px'],
 ['main section>h2+small,main section>.head+small','margin-block:0 10px;display:block'],
 // Neighbours in a row are equally high, so no holes open between panels
 ['main .week-grid','align-items:stretch'],
 ['main .experience-today-grid>.today-primary','align-self:stretch;align-content:stretch'],
 ['main .experience-today-grid .experience-today-tasks','align-content:start'],
 ['main .experience-today-grid>.today-secondary','grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))'],
 ['main .task>.actual-button.icon-button','margin-inline-end:-14px'],
 ['main .settings-group>.settings-content','padding-inline:0'],
 ['main .experience-shopping-source>:not(summary) button:not(.icon-button,.primary,.active)','justify-content:flex-start;text-align:start;padding-inline:0'],
 ['main .calendar-visibility','margin-block-end:12px'],
 ['main .studio-grid','margin-block-end:var(--look-gap)'],
 // Recipe: picture, text and portions on the same edges as everything else
 ['main .recipe-toolbar','background:none;border:0;border-radius:0;box-shadow:none;padding:0;margin-block:0 8px'],
 ['main .recipe-hero-body','padding-inline:0;padding-block:0'],
 ['main .recipe-hero-body h2','font-size:clamp(22px,6.6vw,28px);font-weight:800;letter-spacing:-.015em'],
 ['main .recipe-portion-box','background:none;border:0;padding:0;box-shadow:none'],
 ['main .recipe-meta>*','background:none;border:0;padding:4px 0'],
 ['main .shopping-group-stack:not(.shopping-completed-stack)','background:none;border:0;border-radius:0;box-shadow:none;padding:0'],
 // Icon buttons end with their symbol, not with their invisible frame, on the common right edge
 [ICON,'background-color:transparent;border:0;box-shadow:none;margin-inline-end:-11px'],
 ['main :is(.studio-open,.workspace-card-heading>button:last-child:has(>svg:only-child))','margin-inline-end:-16px'],
 ['main .pageintro .page-studio-customize:last-child,main .shopping-row>:last-child:is(button)','margin-inline-end:-12px']
])+sheet(PHONE,'max-width:739px')+':host([data-look=new]) '+'main details:not('+MENUS+',nav *)>summary:not(#a#b#c#d#e#f)::-webkit-details-marker{display:none!important}'
 +':host([data-look=new]) main details:not('+MENUS+',nav *)>summary:not(#a#b#c#d#e#f)::before{content:none!important;display:none!important}'
 +':host([data-look=new]) main details:not('+MENUS+',nav *)>summary:not(#a#b#c#d#e#f)::after{content:""!important;display:block!important;flex:none!important;position:static!important;inset:auto!important;width:8px!important;height:8px!important;margin:0 3px 0 auto!important;padding:0!important;background:none!important;-webkit-mask:none!important;mask:none!important;border:solid var(--muted)!important;border-width:2px 2px 0 0!important;border-radius:0!important;transform:rotate(45deg)!important;transition:transform .15s}'
 +':host([data-look=new]) main details[open]:not('+MENUS+',nav *)>summary:not(#a#b#c#d#e#f)::after{transform:rotate(135deg)!important}'+['[data-theme=dark]',''].map((d,i)=>{const css=':host([data-look=new]'+(d||':not([data-theme])')+') main :is(.segmented,.my-task-filters,.calendar-planner-tabs,.studio-segments,[role=tablist]) :is(.active,[aria-pressed=true],[aria-selected=true]):not(#a#b#c#d#e#f){background:color-mix(in srgb,var(--ink) 18%,var(--surface))!important}';return i?'@media(prefers-color-scheme:dark){'+css+'}':css}).join('')
 // A finger leaves no hover behind.
 +'@media(hover:none){'+[['main :is(.segmented,.my-task-filters,[role=tablist])>button:not(.active,[aria-pressed=true],[aria-selected=true]):hover','background:none;filter:none'],['.mobile-dock button:not([aria-current=page]):hover','background:none'],[ICON.replace('>summary',':not([open])>summary:hover'),'background-color:transparent']].map(rule).join('')+'}'
 +PAGES_CSS;

const el=(p,tag,cls,text)=>{const n=p.ownerDocument.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
// One sheet stays attached while the page is drawn again. Every rule in it asks for the new look, so it is harmless in the previous one.
// A sheet added after each drawing made browsers calculate the page twice, and under load the old page edge could stay for a moment.
let shared;
function attach(p,root){
 try{
  if(!shared){shared=new CSSStyleSheet();shared.replaceSync(LOOK_CSS)}
  if(!root.adoptedStyleSheets.includes(shared))root.adoptedStyleSheets=[...root.adoptedStyleSheets,shared];
 }catch{root.append(el(p,'style','',LOOK_CSS))}
}
export function installLook(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,render=Panel.prototype.render;
 const choose=(p,value)=>{writeLook(value);p.render();p.shadowRoot.querySelector('.header-more summary,[data-look-toggle]')?.focus({preventScroll:true})};
 Panel.prototype.render=function(...args){
  const out=render.apply(this,args);if(this.activeDialog)return out;
  applyLook(this);const root=this.shadowRoot,on=readLook()==='new',name=on?t('Bisheriges Design','Previous Look'):t('Neues Design testen','Try the New Look');
  if(on){
   attach(this,root);const before=root.activeElement;try{arrangePages(this,t)}catch(err){console.warn('Alltagshub new look',err)}
   // Moving an element drops its focus. Inside a closed row the row itself takes it.
   if(before?.isConnected&&root.activeElement!==before){const row=before.closest('details:not([open])');(row&&!row.querySelector(':scope>summary')?.contains(before)?row.querySelector(':scope>summary'):before)?.focus({preventScroll:true})}
  }
  if(!CLASSIC_FALLBACK||this.demoActive||!this.data&&!this.error)return out;
  const toggle=cls=>{const b=el(this,'button',cls,name);b.type='button';b.dataset.lookToggle='';b.addEventListener('click',()=>choose(this,on?'classic':'new'));return b};
  const menu=root.querySelector('.header-more-menu');if(menu){const b=toggle('');b.dataset.menuIcon='device';const device=[...menu.children].find(x=>x.localName==='button'&&x.textContent.trim()===t('Geräteeinstellungen','Device Settings'));if(device)device.after(b);else menu.insertBefore(b,menu.querySelector(':scope>.support-link,:scope>.header-version-row'))}
  const kids=root.querySelector('main.child-dashboard .kid-tools');if(kids)kids.append(toggle('kid-picture-toggle'));
  const panel=root.querySelector('.local-appearance>.appearance-panel,.local-appearance>:not(summary)');if(panel){const row=el(this,'div','look-choice');row.append(el(this,'strong','',t('Neues Design (Beta)','New Look (Beta)')),el(this,'small','',t('Gilt nur für diesen Browser. Du kannst jederzeit zurück.','Applies to this browser only. You can go back at any time.')),toggle('secondary'));panel.before(row)}
  return out;
 };
}

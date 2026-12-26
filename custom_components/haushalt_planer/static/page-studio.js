// 0.77.0: the start page studio on every page, plus own pages.
// Module pages: native sections can be reordered or hidden and widgets added in between.
// Own pages: a title, an icon and a widget layout per device. Layouts are stored per
// Home Assistant account in the existing dashboard store and never hold household data.
import {renderStudioScope} from './dashboard-studio.js?v=0.91.0-beta.10';
import {studioHelpers} from './experience-ui.js?v=0.91.0-beta.10';
import {customNavIcons} from './design-system.js?v=0.91.0-beta.10';

export const PAGE_TABS=Object.freeze(['my-tasks','catalog','week','search','notifications','shopping','meals','recipes','pantry','maintenance','projects','finance','inventory','family','people-view','stats','challenges','rewards','vehicles','medicine','cycle','pets','timetable','homeoffice','todos','messages','connected']);
export const CUSTOM_PAGE_ICONS=Object.freeze(['star','home','heart','note','sun','family','shopping','meals','finance','maintenance','projects','week','my-tasks','pantry','recipes','challenges']);
export const CUSTOM_PAGES_MAX=12;
const FIXED=':is(.workspace-sidebar,nav,.pageintro,.vehicle-switch,.notice,.error,.error-actionable,.experience-offline,style,script,template,dialog,.device-tools,.device-settings,.studio-toolbar,.studio-grid,.org-popup)';
const BLOCK=':is(section,div,details,article,form,ul,ol,table,aside,fieldset)';
const {el,btn,record,permitted}=studioHelpers;
function compactCustomize(button,t){
 button.classList.add('page-studio-customize');
 button.setAttribute('aria-label',t('Seite anpassen','Customize page'));
 button.title=t('Seite anpassen','Customize page');
 button.innerHTML='<svg class="studio-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="7"/></svg>';
}


// FNV-1a, short and stable. Keys must match /^section-[a-z0-9]+$/ and stay below 24 characters.
export function sectionKey(signature){let h=0x811c9dc5;for(const ch of String(signature)){h^=ch.codePointAt(0);h=Math.imul(h,0x01000193)>>>0}return 'section-'+h.toString(36).padStart(7,'0').slice(0,8)}
const headingOf=node=>String((node.querySelector?.('h2')||node.querySelector?.('h3')||node.querySelector?.('summary'))?.textContent||'').replace(/[·:]\s*\d+.*$/,'').replace(/\s+/g,' ').trim();
// Visible native blocks below the page heading. Short notes (small, p) stay with the block before.
// Readable names for blocks without their own heading.
const BLOCK_NAMES={'shopping-workflow-toolbar':['Liste wählen','Choose list'],'shopping-workspace':['Liste und Eingabe','List and input'],'metrics':['Kennzahlen','Key figures'],'calendar':['Kalenderansicht','Calendar view'],'week-grid':['Wochentage','Week days'],'catalog-filters':['Filter','Filters'],'catalog-summary':['Zusammenfassung','Summary'],'project-toolbar':['Filter','Filters'],'project-grid':['Projekte','Projects'],'pantry-workspace':['Bestände','Stock'],'meal-workspace':['Deine Woche','Your week'],'search-controls':['Suche','Search'],'org-inventory-search':['Suche','Search'],'org-grid':['Gegenstände','Items'],'org-notification-filter':['Filter','Filters'],'org-notification-settings':['Einstellungen','Settings'],'info-panel':['Hinweis','Note'],'recipe-library':['Rezeptbibliothek','Recipe library']};
export function pageSections(main,fallback='Section',locale='de'){
 const result=new Map(),seen=new Map();let current=null,n=0;
 for(const node of [...main.children]){
  if(node.matches(FIXED)||node.dataset.pageStudioWidgets!==undefined)continue;
  if(!node.matches(BLOCK)){if(current)current.nodes.push(node);continue}
  if(node.hidden&&node.dataset.pageStudioHidden===undefined)continue;
  n++;
  const heading=headingOf(node),base=node.dataset.pageSection||(node.classList[0]?node.tagName.toLowerCase()+'.'+node.classList[0]:'')||heading||node.tagName.toLowerCase();
  const count=(seen.get(base)||0)+1;seen.set(base,count);
  const key=sectionKey(base+'#'+count);
  const named=[...node.classList].map(c=>BLOCK_NAMES[c]).find(Boolean);
  current={key,label:heading||(named?named[locale==='de'?0:1]:'')||String(node.textContent||'').replace(/\s+/g,' ').trim().slice(0,48)||fallback+' '+n,nodes:[node]};
  result.set(key,current);
 }
 return result;
}
export function newPageId(){const bytes=new Uint8Array(8);globalThis.crypto.getRandomValues(bytes);return 'p'+[...bytes].map(b=>(b%36).toString(36)).join('')}
export function cleanPageTitle(value){const title=String(value??'').replace(/[\u0000-\u001f]/g,'').trim();return title&&title.length<=40?title:''}
function customPages(p){const list=p.dashboardLayout?.custom_pages;return Array.isArray(list)?list.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'):[]}
// Narrow set of editors that replace a page; the page layout then steps aside.
function focusedEditor(p){return !!(p.taskFocusId||p.privateDraft||p.maintenanceDraft||p.maintenanceCompletion||p.recipeEditing||p.recipeCooking||p.mealDraft||p.kitchenProductDraft||p.rewardDraft||p.organizationDraftActive?.()||p.shoppingDraft?.id||p.pantryDraft?.id||p.ingredientReport)}
function hide(node){node.dataset.pageStudioHidden='true';node.style.setProperty('display','none','important')}
async function saveLayout(p,layout,t){
 p.busy=true;let ok=false;
 try{p.dashboardLayout=await p.request('dashboard',{action:'save',layout});p.dashboardLoaded=true;ok=true}
 catch(error){p.notice=String(error?.message||t('Speichern fehlgeschlagen.','Saving failed.'))}
 finally{p.busy=false}
 return ok;
}
function baseLayout(p){return p.dashboardLayout||p.dashboardDefault()}

export function installPagesUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,groups=Panel.prototype.navigationGroups,click=Panel.prototype.click,original=Panel.prototype.render,plan=Panel.prototype.plan;
 const eligible=p=>permitted(p)&&!!p.dashboardLoaded&&p.data?.access?.role!=='child';
 Panel.prototype.navigationGroups=function(){
  const g=groups.call(this);if(!eligible(this))return g;
  const pages=customPages(this);for(const page of pages)customNavIcons.set('mypage:'+page.id,CUSTOM_PAGE_ICONS.includes(page.icon)?page.icon:'star');
  // "New page" lives under Manage; the group "My pages" appears only once there are own pages (0.79.1).
  const admin=g.find(x=>x[0]==='admin'),create=pages.length<CUSTOM_PAGES_MAX?[['mypage-new',t('Neue Seite','New page')]]:[];
  if(admin)admin[3].push(...create);
  if(pages.length||!admin){const at=g.findIndex(x=>x[0]==='admin');g.splice(at<0?g.length:at,0,['mine',t('Meine Seiten','My pages'),'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',[...pages.map(x=>['mypage:'+x.id,x.title]),...(admin?[]:create)]])}
  return g;
 };
 Panel.prototype.plan=function(...args){return this.tab==='mypage'?'':plan.apply(this,args)};
 Panel.prototype.openCustomPage=async function(id,edit=false){
  if(!eligible(this)||this.busy||this.activeDialog||!customPages(this).some(x=>x.id===id))return false;
  if(!(this.tab==='mypage'&&this.customPageId===id)){
   if(this.hasActiveEditor()&&!['settings','locked'].includes(this.tab)){this.editorNotice();return false}
   if(this.settingsDirty?.()&&!await this.confirmDialog(t('Ungespeicherte Änderungen verwerfen?','Discard unsaved changes?')))return false;
   if(['family','finance'].includes(this.tab))this.privateClear?.();if(this.tab==='rewards')this.clearRewards?.();this.cancelGlobalSearch?.();this.draft=null;
  }
  this.tab='mypage';this.customPageId=id;this.render();
  if(edit)this.shadowRoot.querySelector('[data-studio-edit]')?.click();
  return true;
 };
 Panel.prototype.createCustomPage=async function(){
  if(!eligible(this)||this.busy||this.activeDialog)return;
  const pages=customPages(this);if(pages.length>=CUSTOM_PAGES_MAX){this.notice=t('Höchstens zwölf eigene Seiten.','At most twelve own pages.');this.render();return}
  const title=cleanPageTitle(await this.askDialog(t('Wie soll die Seite heißen?','What should the page be called?'),{title:t('Neue Seite','New page'),input:true,inputLabel:t('Seitenname','Page name'),label:t('Anlegen','Create')}));
  if(!title||!eligible(this))return;
  const device=studioHelpers.phoneViewport(this)?'mobile':this.getAttribute('data-device-mode')==='kiosk'?'kiosk':(this.renderPass?.width??this.getBoundingClientRect().width)<1000?'tablet':'desktop';
  const page={id:newPageId(),title,icon:'star',studio:{[device]:[]}};
  const base=baseLayout(this);
  if(await saveLayout(this,{...base,custom_pages:[...customPages(this),page]},t)){this.notice=t('Seite angelegt. Füge jetzt Widgets hinzu.','Page created. Now add widgets.');await this.openCustomPage(page.id,true);const library=this.shadowRoot.querySelector('[data-studio-panel="library"]');if(library?.getAttribute('aria-pressed')!=='true')library?.click()}
  else this.render();
 };
 Panel.prototype.click=async function(e){
  const a=e.composedPath?.().find(x=>x?.matches?.('[data-action]'))?.dataset.action;
  if(typeof a!=='string'||!a.startsWith('mypage'))return click.call(this,e);
  if(a==='mypage-new'){await this.createCustomPage();return}
  await this.openCustomPage(a.slice(7));
 };
 Panel.prototype.render=function(){
  original.call(this);if(this.activeDialog||this.tab!=='mypage')return;
  const page=customPages(this).find(x=>x.id===this.customPageId);
  if(!eligible(this)||!page){if(this.dashboardLoaded||!permitted(this)){this.tab='dashboard';this.customPageId='';this.render()}return}
  const main=this.shadowRoot.querySelector('main');if(!main)return;
  for(const node of [...main.children])if(!node.matches('nav,.device-tools,.device-settings,.notice,.error,.error-actionable'))node.remove();
  const intro=el(this,'div');intro.className='pageintro custom-page-hero';intro.dataset.customPage=page.id;
  const copy=el(this,'div');copy.append(el(this,'h2',page.title));const actions=el(this,'div');actions.className='page-studio-actions';intro.append(copy,actions);
  const slot=el(this,'div');slot.className='custom-page-slot';main.append(intro,slot);
  const scope={
   key:'mypage:'+page.id,hero:intro,presets:true,heroSelector:'main>.custom-page-hero',
   active:()=>this.tab==='mypage'&&this.customPageId===page.id,
   stored:()=>page.studio||{},
   persist:(base,device,items)=>({...base,custom_pages:(base.custom_pages||[]).map(x=>x.id===page.id?{...x,studio:{...(x.studio||{}),[device]:items}}:x)}),
   defaults:({allowed})=>[{id:'tasks',size:'l'},{id:'notes',size:'m'}].filter(x=>allowed.has(x.id)),
   text:{customize:t('Seite anpassen','Customize page'),edit:t('Seite bearbeiten','Edit page'),saved:t('Seite gespeichert.','Page saved.'),region:page.title},
   placeCustomize:button=>{compactCustomize(button,t);actions.append(button)},
   placeToolbar:entry=>intro.after(entry),
   moreExtras:panel=>panel.append(pageSettings(this,page,t)),
   unchanged:()=>{const note=el(this,'p',t('Diese Seite ist auf diesem Gerät noch leer. Mit „Seite anpassen“ fügst du Widgets hinzu.','This page is still empty on this device. Add widgets with “Customize page”.'));note.className='studio-empty';note.setAttribute('role','status');slot.replaceWith(note)},
   mount:studio=>slot.replaceWith(studio)
  };
  renderStudioScope(this,t,main,studioHelpers,scope);
 };
}
// Title, icon and removal of an own page. These apply at once, independent of the widget draft.
function pageSettings(p,page,t){
 const box=el(p,'div');box.className='studio-page-settings';box.dataset.studioPageSettings=page.id;box.append(el(p,'h4',t('Seite','Page')));
 const nameLabel=el(p,'label'),name=el(p,'input');name.maxLength=40;name.value=page.title;name.dataset.customPageTitle='true';nameLabel.append(el(p,'span',t('Name','Name')),name);
 const iconLabel=el(p,'label'),icon=el(p,'select');icon.dataset.customPageIcon='true';
 const names={star:t('Stern','Star'),home:t('Haus','House'),heart:t('Herz','Heart'),note:t('Notiz','Note'),sun:t('Sonne','Sun'),family:t('Familie','Family'),shopping:t('Einkauf','Shopping'),meals:t('Essen','Food'),finance:t('Geld','Money'),maintenance:t('Werkzeug','Tools'),projects:t('Projekt','Project'),week:t('Kalender','Calendar'),'my-tasks':t('Liste','List'),pantry:t('Vorrat','Pantry'),recipes:t('Buch','Book'),challenges:t('Pokal','Trophy')};
 for(const key of CUSTOM_PAGE_ICONS){const o=el(p,'option',names[key]);o.value=key;o.selected=(page.icon||'star')===key;icon.append(o)}
 iconLabel.append(el(p,'span',t('Symbol','Icon')),icon);
 const t2=t;
 const update=async changes=>{const base=baseLayout(p);if(await saveLayout(p,{...base,custom_pages:customPages(p).map(x=>x.id===page.id?{...x,...changes}:x)},t2))p.notice=t2('Seite gespeichert.','Page saved.');p.render()};
 const apply=btn(p,t('Name und Symbol übernehmen','Apply name and icon'),()=>{const title=cleanPageTitle(name.value);if(!title){name.setAttribute('aria-invalid','true');name.focus();return}update({title,icon:icon.value})});apply.dataset.customPageApply='true';
 const remove=btn(p,t('Seite löschen','Delete page'),async()=>{if(p.busy||!await p.confirmDialog(t('Diese Seite auf allen Geräten löschen? Haushaltsdaten bleiben erhalten.','Delete this page on all devices? Household data stays.')))return;const r=record(p);if(r.studioDraft?.scope==='mypage:'+page.id)delete r.studioDraft;const base=baseLayout(p);if(await saveLayout(p,{...base,custom_pages:customPages(p).filter(x=>x.id!==page.id)},t2)){p.tab='dashboard';p.customPageId='';p.notice=t2('Seite gelöscht.','Page deleted.')}p.render()},'danger-button');remove.dataset.customPageDelete='true';
 const row=el(p,'div');row.className='studio-transfer-row';row.append(apply,remove);
 box.append(nameLabel,iconLabel,row);return box;
}

// AH-023: a new area always opens at its heading, not at the scroll position of the previous one.
export function resetScroll(p){
 const main=p.shadowRoot?.querySelector('main');if(main?.scrollTop)main.scrollTop=0;
 for(let n=p;n;n=n.parentElement||n.getRootNode?.()?.host||null)if(n.scrollTop)n.scrollTop=0;
 const view=p.ownerDocument?.defaultView;if(view?.scrollY)view.scrollTo({top:0,left:view.scrollX,behavior:'instant'});
}
// The page is drawn from scratch each time. While it is short for a moment, a phone moves to the top.
// Remember where it stood and put it back, for everything that can scroll around the page.
export function holdScroll(p){
 const view=p.ownerDocument?.defaultView,main=p.shadowRoot?.querySelector('main'),inside=main?.scrollTop||0,outside=view?.scrollY||0,around=[];
 for(let n=p;n;n=n.parentElement||n.getRootNode?.()?.host||null)if(n.scrollTop)around.push([n,n.scrollTop]);
 return ()=>{
  const now=p.shadowRoot?.querySelector('main');if(inside&&now&&now.scrollTop!==inside)now.scrollTop=inside;
  for(const [n,top] of around)if(n.isConnected&&n.scrollTop!==top)n.scrollTop=top;
  if(outside&&view.scrollY!==outside)view.scrollTo({top:outside,left:view.scrollX,behavior:'instant'});
 };
}
export function installPageLayoutUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,original=Panel.prototype.render;
 Panel.prototype.render=function(){
  const settingsRoute=this.tab==='settings'?'settings|'+this.editTab+'|':null;
  this.toggleAttribute('data-settings-scroll',!!settingsRoute);
  const keepScroll=!!settingsRoute&&this._renderedRoute===settingsRoute;
  const view=this.ownerDocument?.defaultView,oldMain=this.shadowRoot?.querySelector('main');
  const positions=[],renderToken={};this._settingsScrollToken=renderToken;
  if(keepScroll){for(let n=this;n;n=n.parentElement||n.getRootNode?.()?.host||null)positions.push([n,n.scrollLeft,n.scrollTop]);}
  const mainPosition=keepScroll&&oldMain?[oldMain.scrollLeft,oldMain.scrollTop]:null;
  const viewport=keepScroll&&view?[view.scrollX,view.scrollY]:null;
  const restore=()=>{
   if(this._settingsScrollToken!==renderToken||this.tab!=='settings'||'settings|'+this.editTab+'|'!==settingsRoute||this.activeDialog)return;
   const main=this.shadowRoot.querySelector('main');
   if(main&&mainPosition){main.scrollLeft=mainPosition[0];main.scrollTop=mainPosition[1];}
   for(const [node,left,top] of positions){if(node.scrollLeft!==left)node.scrollLeft=left;if(node.scrollTop!==top)node.scrollTop=top;}
   if(viewport&&(view.scrollX!==viewport[0]||view.scrollY!==viewport[1]))view.scrollTo({left:viewport[0],top:viewport[1],behavior:'instant'});
  };
  const route=[this.tab,this.tab==='settings'?this.editTab:'',this.tab==='mypage'?this.customPageId:''].join('|');
  // While the old page still stands its position is known. Asking later would lay out the half-built new page.
  const moved=!this.activeDialog&&this.data&&this._renderedRoute&&this._renderedRoute!==route;if(moved)resetScroll(this);
  original.call(this);
  if(!this.activeDialog&&this.data){
   if(keepScroll&&route===settingsRoute){restore();queueMicrotask(restore);view?.requestAnimationFrame(restore);}
   this._renderedRoute=route;
  }
  if(this.activeDialog||!PAGE_TABS.includes(this.tab)||!permitted(this)||!this.dashboardLoaded||this.data?.access?.role==='child'||focusedEditor(this))return;
  const main=this.shadowRoot.querySelector('main'),intro=main?.querySelector(':scope>.pageintro,:scope>.organization-view>.pageintro,:scope>:is(.vehicles-view,.care-view)>.pageintro');if(!main||!intro||main.querySelector('.vehicle-editor,.care-editor'))return;
  const root=intro.parentElement;
  const sections=pageSections(root,t('Bereich','Section'),locale);if(!sections.size)return;
  const tab=this.tab;
  let actions=intro.querySelector(':scope>.page-studio-actions');
  const scope={
   key:'tab:'+tab,hero:intro,presets:false,heroSelector:tab==='vehicles'?'.vehicles-view>.pageintro':['medicine','cycle','pets','timetable','todos','messages','connected'].includes(tab)?'.care-view>.pageintro':'main>.pageintro',sections,
   active:()=>this.tab===tab&&!focusedEditor(this),
   stored:()=>this.dashboardLayout?.pages?.[tab]||{},
   persist:(base,device,items)=>({...base,pages:{...(base.pages||{}),[tab]:{...(base.pages?.[tab]||{}),[device]:items}}}),
   defaults:()=>[],
   text:{customize:t('Seite anpassen','Customize page'),edit:t('Seite bearbeiten','Edit page'),saved:t('Seite gespeichert.','Page saved.'),region:t('Bereiche dieser Seite','Sections of this page')},
   placeCustomize:button=>{compactCustomize(button,t);if(!actions){actions=el(this,'div');actions.className='page-studio-actions';intro.append(actions)}actions.append(button)},
   placeToolbar:entry=>intro.after(entry),
   mount:(studio,{edit})=>{
    const toolbar=root.querySelector(':scope>.studio-toolbar')||root.querySelector(':scope>.vehicle-switch')||intro;
    if(edit){for(const s of sections.values())for(const n of s.nodes)hide(n);toolbar.after(studio);return}
    const seq=[];let run=null;
    for(const child of [...studio.children]){
     const key=child.dataset.studioSectionSlot;
     if(key){run=null;seq.push(...sections.get(key).nodes);continue}
     if(!run){run=el(this,'div');run.className='studio-grid page-studio-widgets';run.dataset.pageStudioWidgets='true';run.dataset.studioDevice=studio.dataset.studioDevice;run.setAttribute('role','list');run.setAttribute('aria-label',t('Eigene Widgets','Own widgets'));seq.push(run)}
     run.append(child);
    }
    const shown=new Set(seq);for(const s of sections.values())for(const n of s.nodes)if(!shown.has(n))hide(n);
    // Move the other blocks around the one holding focus, so typing is never interrupted.
    const active=this.shadowRoot.activeElement,fixed=seq.findIndex(n=>active&&n.contains(active));
    if(fixed<0){let prev=toolbar;for(const n of seq){if(prev.nextElementSibling!==n)prev.after(n);prev=n}}
    else{const anchor=seq[fixed];let prev=anchor;for(const n of seq.slice(fixed+1)){if(prev.nextElementSibling!==n)prev.after(n);prev=n}for(const n of seq.slice(0,fixed))anchor.before(n)}
   }
  };
  renderStudioScope(this,t,main,studioHelpers,scope);
 };
}

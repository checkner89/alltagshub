// One look and one behaviour for every three-dot menu.
// Entries keep their own buttons, permissions and handlers; this layer only adds the icon,
// keeps the open menu on screen and handles keyboard, Escape and a tap outside.
const MENUS='.header-more,.calendar-more-menu,.task-options,.recipe-tools,.focused-row-actions,.row-more,.r5-settings-switcher';
const LISTS='.header-more-menu,.calendar-more-list,.task-menu,.recipe-tools-menu,.focused-row-menu,.row-more-list,.r5-settings-choices';
const PATHS={
 edit:'M4 20h4L19 9l-4-4L4 16v4ZM13 7l4 4',
 image:'M4 5h16v14H4zM4 16l4.5-4.5 4 4L15 13l5 4M15.5 9h.1',
 copy:'M9 9h11v11H9zM5 15H4V4h11v1',
 delete:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
 add:'M12 5v14M5 12h14',
 clock:'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
 snow:'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9',
 share:'M12 15V4M8 8l4-4 4 4M5 12v8h14v-8',
 print:'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z',
 export:'M12 4v11M8 11l4 4 4-4M5 20h14',
 help:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 16.8v.2',
 info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v6M12 7.8v.2',
 bell:'M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2ZM10 21h4',
 device:'M7 3h10v18H7zM11 18h2',
 play:'M8 5v14l11-7z',
 refresh:'M20 11a8 8 0 1 0-2 6M20 5v6h-6',
 message:'M4 5h16v11H9l-5 4z',
 mail:'M3.5 6h17v12h-17zM4 6.5l8 6.5 8-6.5',
 key:'M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM11 12l8-8M16 7l3 3',
 lock:'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
 skip:'M5 5l8 7-8 7zM18 5v14',
 move:'M4 7h16v13H4zM4 11h16M8 4v4M16 4v4M10 15.5h5M13 13l2.5 2.5L13 18',
 people:'M9 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM3 20c0-3.5 2.5-5.5 6-5.5s6 2 6 5.5M16 5.5a3 3 0 0 1 0 6M17.5 15c2.3.5 3.5 2.3 3.5 5',
 restore:'M4 11a8 8 0 1 1 2 6M4 5v6h6',
 list:'M9 6h11M9 12h11M9 18h11M4.5 6h.1M4.5 12h.1M4.5 18h.1',
 check:'M5 12.5l4.5 4.5L19 7.5',
 transfer:'M4 9h15M15 5l4 4-4 4M20 15H5M9 11l-4 4 4 4',
 receipt:'M6 3.5h12v17l-3-2-3 2-3-2-3 2zM9.5 8.5h5M9.5 12.5h5',
 minus:'M5 12h14',
 hide:'M3 3l18 18M10.6 6.1A10.6 10.6 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3 3.6M6.3 7.8A16 16 0 0 0 2.5 12S6 18 12 18a9.6 9.6 0 0 0 4-.9M9.9 9.9a3 3 0 0 0 4.2 4.2',
 box:'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8'
};
const BY_ACTION={
 'meal-edit':'edit','meal-copy':'copy','meal-add-slot':'add','meal-prep-reminder':'clock','meal-thaw-reminder':'snow','meal-delete':'delete',
 'recipe-edit':'edit','recipe-share':'share','recipe-print':'print','recipe-export':'export','recipe-delete':'delete',
 'access-personal':'key','access-lock':'lock','demo-start':'play',refresh:'refresh',restore:'restore',skip:'skip',
 'shopping-edit':'edit','shopping-delete':'delete','pantry-edit':'edit','pantry-delete':'delete','kitchen-consume':'minus','kitchen-discard':'box','pantry-thaw-reminder':'snow',
 'maintenance-edit':'edit','maintenance-history':'clock','maintenance-archive':'box','maintenance-delete':'delete',
 'claim-task':'people','release-task':'people','project-open':'list','project-new-template':'edit','edit-planning':'clock','meal-toggle-extras':'list','meal-toggle-breakfast':'clock','meal-toggle-past':'clock'
};
const RECOVERY={move:'move',redistribute:'people',skip:'skip'};
export function menuIcon(name){return '<svg class="ah-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+PATHS[name]+'"/></svg>'}
function iconFor(item){
 const d=item.dataset;
 if(d.menuIcon)return d.menuIcon;
 if(d.recovery)return RECOVERY[d.recovery];
 if('ahTourMenu' in d)return 'help';
 if('ahTourContext' in d)return 'info';
 if('betaFeedback' in d)return 'message';
 if('contactMail' in d)return 'mail';
 return BY_ACTION[d.action];
}
const listOf=menu=>menu.querySelector(LISTS);
const itemsOf=menu=>[...(listOf(menu)?.querySelectorAll('button:not(:disabled),a[href],select:not(:disabled)')||[])].filter(x=>x.getClientRects().length);
export function decorateMenu(menu){
 // The section chooser of the settings is a plain list with a tick, no icons.
 if(menu.matches('.r5-settings-switcher'))return;
 for(const item of listOf(menu)?.querySelectorAll('button,a')||[]){
  if(item.querySelector('svg'))continue;
  const icon=iconFor(item);
  if(icon&&PATHS[icon])item.insertAdjacentHTML('afterbegin',menuIcon(icon));
 }
}
// Open upwards when the space below is too small, and never past the left or right edge.
function place(menu){
 const list=listOf(menu);if(!list)return;
 menu.classList.remove('ah-menu-up','ah-menu-start');list.style.marginLeft=list.style.marginRight='';
 if(getComputedStyle(list).position!=='absolute')return;
 const root=menu.getRootNode(),view=menu.ownerDocument.documentElement,dock=root.querySelector?.('.mobile-dock');
 const dockTop=dock?.getClientRects().length?dock.getBoundingClientRect().top:view.clientHeight,bottom=Math.min(view.clientHeight,dockTop)-8;
 const top=root.querySelector?.('header')?.getBoundingClientRect().bottom||0,box=list.getBoundingClientRect(),trigger=menu.getBoundingClientRect();
 if(box.bottom>bottom&&trigger.top-top>box.height+8)menu.classList.add('ah-menu-up');
 else if(box.bottom>bottom&&!menu.matches('.header-more'))list.scrollIntoView({block:'nearest',inline:'nearest'});
 if(list.getBoundingClientRect().left<8)menu.classList.add('ah-menu-start');
 // With a button beside the dots neither edge may fit on a phone: move the list back into view.
 const now=list.getBoundingClientRect(),right=view.clientWidth-8,shift=now.left<8?8-now.left:now.right>right?Math.max(right-now.right,8-now.left):0;
 // Margins instead of a transform: older browsers keep the page scrollable to the old position otherwise.
 if(shift){if(menu.classList.contains('ah-menu-start'))list.style.marginLeft=shift+'px';else list.style.marginRight=-shift+'px'}
}
function openMenus(root){return [...root.querySelectorAll(MENUS)].filter(x=>x.open)}
function bind(panel){
 const root=panel.shadowRoot;if(!root||root.ahMenus)return;root.ahMenus=true;
 root.addEventListener('click',e=>{
  const path=e.composedPath(),menu=path.find(x=>x?.matches?.(MENUS));
  if(menu&&path.some(x=>x?.localName==='summary'&&x.parentElement===menu))decorateMenu(menu);
  for(const other of openMenus(root))if(other!==menu)other.open=false;
 },true);
 // A chosen entry closes its row menu, otherwise the open list covers what the entry just opened.
 // Before the entry acts: its handler may draw the page again, and that keeps an open menu open.
 root.addEventListener('click',e=>{
  const menu=e.target?.closest?.('.row-more-list button,.row-more-list a')?.closest('.row-more');if(!menu?.open)return;
  const focused=menu.contains(root.activeElement);menu.open=false;
  if(focused)menu.querySelector('summary')?.focus({preventScroll:true});
 },true);
 root.addEventListener('toggle',e=>{if(e.target?.matches?.(MENUS)&&e.target.open){decorateMenu(e.target);place(e.target)}},true);
 root.addEventListener('keydown',e=>{
  const menu=e.target?.closest?.(MENUS);if(!menu||menu.matches('.header-more'))return;
  if(e.key==='Escape'&&menu.open){e.preventDefault();e.stopPropagation();menu.open=false;menu.querySelector('summary')?.focus({preventScroll:true});return}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key)||e.target.localName==='select')return;
  const items=itemsOf(menu);if(!menu.open||!items.length)return;
  e.preventDefault();
  const i=items.indexOf(e.target),next=e.key==='Home'?0:e.key==='End'?items.length-1:e.key==='ArrowDown'?(i+1)%items.length:i<=0?items.length-1:i-1;
  items[next].focus();
 });
}
// For modules that build a row menu themselves: entries are existing buttons with a visible label.
export function rowMenu(p,label,buttons){
 const doc=p.ownerDocument,menu=doc.createElement('details'),summary=doc.createElement('summary'),list=doc.createElement('div');
 menu.className='row-more';menu.name='task-menu';summary.setAttribute('aria-label',label);summary.textContent='⋯';list.className='row-more-list';
 list.append(...buttons);menu.append(summary,list);return menu;
}
// Lists with many buttons per entry: the everyday action stays visible, the rest moves behind the dots.
const ROWS=[
 ['.pantry-actions',['pantry-restock'],'.catalog-row strong'],
 ['.maintenance-actions',['maintenance-complete'],'.maintenance-row strong,.catalog-row strong,h3'],
 ['.project-card-actions',['project-quick-task'],'.project-card h3']
];
function rowMenus(p,t){
 for(const [selector,keep,title] of ROWS)for(const row of p.shadowRoot?.querySelectorAll('main '+selector)||[]){
  const rest=[...row.querySelectorAll(':scope>button')].filter(b=>!keep.includes(b.dataset.action));
  if(rest.length<2)continue;
  let box=row,name=null;while(box&&!name&&box.localName!=='main'){name=box.querySelector(title);box=box.parentElement}
  row.classList.add('has-row-menu');
  row.append(rowMenu(p,t('Weitere Aktionen: ','More actions: ')+(name?.textContent||''),rest));
 }
}
export function installMenuUI(Panel,lang){
 const render=Panel.prototype.render,t=(de,en)=>lang==='de'?de:en;
 Panel.prototype.render=function(...args){const out=render.apply(this,args);if(!this.activeDialog)rowMenus(this,t);bind(this);return out};
}

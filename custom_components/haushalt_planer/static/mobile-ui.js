import {keepFieldSeen} from './form-place.js?v=0.92.0-beta.11';
import {sharedTaskPage} from './task-workspace.js?v=0.92.0-beta.11';
import {navIconSvg} from './design-system.js?v=0.92.0-beta.11';
// Optional compact mobile navigation and screen wake lock; never changes authorization.
export const MOBILE_DEFAULTS=['dashboard','my-tasks','shopping','week'];
export const MOBILE_KEYS=['dashboard','my-tasks','shopping','week','pantry','meals','recipes','maintenance','inventory','finance','notifications','search'];
export function cleanMobile(v){return {mobile:typeof v?.mobile==='boolean'?v.mobile:true,mobileTabs:Array.isArray(v?.mobileTabs)?[...new Set(v.mobileTabs.filter(x=>MOBILE_KEYS.includes(x)))].slice(0,4):[...MOBILE_DEFAULTS],awake:v?.awake===true}}
export function mobileTabs(pref,allowed){return cleanMobile(pref).mobileTabs.filter(x=>allowed.has(x))}
const labels={dashboard:['Start','Home'],'my-tasks':['Aufgaben','Tasks'],shopping:['Einkauf','Shopping'],week:['Kalender','Calendar'],pantry:['Vorräte','Pantry'],meals:['Essensplan','Meals'],recipes:['Rezepte','Recipes'],maintenance:['Wartung','Maintenance'],inventory:['Inventar','Inventory'],finance:['Finanzen','Finances'],notifications:['Hinweise','Notices'],search:['Suche','Search'],more:['Mehr','More']};
const css=' .mobile-options .mobile-slot{display:grid;grid-template-columns:64px minmax(0,1fr);align-items:center;gap:10px;min-width:0}.mobile-options .mobile-slot>select{margin:0;width:100%;min-width:0}.mobile-shortcut-preview{display:flex;justify-content:space-around;align-items:center;gap:4px;padding:8px 4px;background:var(--soft);border-radius:12px}.mobile-shortcut-preview>span{display:grid;justify-items:center;gap:4px;flex:1;min-width:0;color:var(--accent)}.mobile-shortcut-preview svg{width:20px;height:20px}.mobile-shortcut-preview small{font-size:10px;white-space:normal;overflow-wrap:anywhere;text-align:center;margin:0}.mobile-options input[type=checkbox]{accent-color:var(--accent);width:20px;height:20px;margin:0}.mobile-options label{min-width:0} :host{--mobile-bar-height:84px;min-inline-size:0;inline-size:100%;max-inline-size:min(100%,var(--mobile-window-width,100%))}.mobile-dock{display:none}.mobile-dock button{min-width:0;min-height:48px;display:grid;grid-template-rows:24px auto;justify-items:center;align-content:center;gap:3px;border:0;background:transparent;color:var(--muted);font-size:12px;padding:5px 2px;line-height:1.15}.mobile-dock button span{min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;text-align:center}.mobile-dock button[aria-current=page]{background:var(--accent-soft);color:var(--accent);font-weight:750}.mobile-dock svg{width:24px;height:24px}.mobile-more-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.mobile-more-list button{text-align:left;overflow-wrap:anywhere}.mobile-more-panel{border:1px solid var(--line);border-radius:16px;background:var(--surface);padding:14px;margin-bottom:12px}.mobile-more-panel h2{margin:0 0 10px}.mobile-options{display:grid;gap:var(--space-3);min-width:0}.mobile-options>h3{margin:var(--space-3) 0 0;line-height:1.3}.mobile-options>h3:first-child{margin-top:0}.mobile-options>h3:not(:first-child){border-top:1px solid var(--line);padding-top:var(--space-5);margin-top:var(--space-3)}.mobile-options>label.mobile-toggle{display:flex;align-items:center;gap:var(--space-3);min-height:var(--touch-target);margin:0}.mobile-options>label.mobile-slot{display:grid;margin:0;gap:var(--space-3)}.mobile-options>small{margin:0;line-height:1.45}.mobile-options>label.mobile-toggle+small{margin-top:calc(-1 * var(--space-1));padding-inline-start:calc(var(--checkbox-size) + var(--space-3))}.mobile-options input{flex:none}.mobile-order{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.mobile-order label{flex:1;min-width:100px}.mobile-order button{min-width:44px}.mobile-wake-status{display:block;color:var(--muted);margin:8px 0}:host([data-mobile-dock=on][data-mobile-layout]) main{padding-bottom:calc(var(--mobile-bar-height) + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)) + 32px)}:host([data-mobile-dock=on][data-mobile-layout]) .mobile-dock{display:grid;grid-template-columns:repeat(var(--mobile-columns,5),minmax(0,1fr));position:fixed;bottom:0;left:var(--mobile-left,0px);right:var(--mobile-right,0px);z-index:5;gap:4px;padding:6px max(8px,var(--safe-area-inset-right,env(safe-area-inset-right,0px))) calc(6px + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))) max(8px,var(--safe-area-inset-left,env(safe-area-inset-left,0px)));border-top:1px solid var(--line);background:var(--surface);box-shadow:0 -4px 20px var(--shadow)}:host([data-mobile-dock=on][data-mobile-layout]) .mobile-more-panel{position:fixed;bottom:calc(var(--mobile-bar-height) + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));left:8px;right:8px;z-index:6;max-height:55vh;overflow-y:auto;box-shadow:0 8px 28px var(--shadow)}:host([data-mobile-dock=on][data-mobile-layout]) .notice[role=status]{bottom:calc(var(--mobile-bar-height) + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)) + 12px)}:host([data-mobile-dock=on][data-mobile-layout]) .org-popup{bottom:calc(var(--mobile-bar-height) + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)) + 12px)}@media(prefers-reduced-motion:reduce){.mobile-dock,.mobile-more-panel{scroll-behavior:auto;transition:none}}';
const sheetCSS="\n:host([data-mobile-dock=on][data-mobile-layout]) nav.group-nav,:host([data-mobile-dock=on][data-mobile-layout]) main>.device-tools{display:none!important}\n.mobile-more-backdrop{display:none}.mobile-more-panel{display:none}\n\n :host([data-mobile-dock=on][data-mobile-layout]) .mobile-more-backdrop{display:block;position:fixed;inset:0;z-index:100;background:rgba(12,21,30,.42);border:0;padding:0;min-height:0;border-radius:0;width:100%;height:100%}\n :host([data-mobile-dock=on][data-mobile-layout]) .mobile-more-panel{display:flex;flex-direction:column;position:fixed;z-index:101;inset:auto calc(var(--mobile-right,0px) + max(8px,var(--safe-area-inset-right,env(safe-area-inset-right,0px)))) max(8px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))) calc(var(--mobile-left,0px) + max(8px,var(--safe-area-inset-left,env(safe-area-inset-left,0px))));max-height:calc(100vh - 24px - var(--safe-area-inset-top,env(safe-area-inset-top,0px)) - var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));max-height:calc(var(--mobile-visible-height,100dvh) - 24px - var(--safe-area-inset-top,env(safe-area-inset-top,0px)) - var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));margin:0;padding:0;overflow:hidden;background:var(--bg);border:1px solid var(--line);border-radius:24px;box-shadow:0 12px 48px rgba(0,0,0,.24);box-sizing:border-box}\n :host([data-mobile-layout]) .mobile-more-head{display:flex;align-items:center;gap:12px;padding:12px 16px 10px;flex-shrink:0;background:var(--bg);border-bottom:1px solid var(--line)}\n :host([data-mobile-layout]) .mobile-more-head h2{flex:1;min-width:0;margin:0;font-size:22px;line-height:1.3}\n :host([data-mobile-layout]) .mobile-more-head button{width:44px;height:44px;min-width:44px;flex-shrink:0;border:0;border-radius:50%;background:var(--soft);font-size:25px;padding:0;line-height:1}\n :host([data-mobile-layout]) .mobile-more-scroll{min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:8px 14px 16px;box-sizing:border-box}\n :host([data-mobile-layout]) .mobile-more-group{margin:8px 0 16px}\n :host([data-mobile-layout]) .mobile-more-group h3{margin:0 0 6px 12px;font-size:13px;font-weight:650;letter-spacing:0;color:var(--muted)}\n :host([data-mobile-layout]) .mobile-more-list{display:flex;flex-direction:column;gap:0;overflow:hidden;border-radius:14px;background:var(--surface);border:1px solid var(--line)}\n :host([data-mobile-layout]) .mobile-more-list button{display:grid;grid-template-columns:24px minmax(0,1fr) 16px;align-items:center;gap:12px;text-align:left;min-height:48px;width:100%;max-width:100%;border:0;border-radius:0;padding:10px 12px;background:transparent;color:var(--ink);font-weight:550;white-space:normal;overflow-wrap:normal;word-break:normal;box-sizing:border-box;font-size:15px;line-height:1.35}\n :host([data-mobile-layout]) .mobile-more-list button+button{border-top:1px solid var(--line)}\n :host([data-mobile-layout]) .mobile-more-list button span{min-width:0;overflow-wrap:break-word} :host([data-mobile-layout]) .mobile-more-list button:not(:disabled):active{background:var(--soft)}\n :host([data-mobile-layout]) .mobile-more-list button[aria-current=page]{background:var(--accent-soft);color:var(--accent);font-weight:700}\n :host([data-mobile-layout]) .mobile-more-list svg{width:22px;height:22px;color:var(--accent);flex:none}\n :host([data-mobile-layout]) .mobile-more-list .mobile-more-chevron{color:var(--muted);font-size:20px;line-height:1;text-align:right}\n :host([data-mobile-layout]) .mobile-dock button:focus-visible,:host([data-mobile-layout]) .mobile-more-list button:focus-visible,:host([data-mobile-layout]) .mobile-more-head button:focus-visible{outline:3px solid var(--accent);outline-offset:-4px}\n :host([data-mobile-dock=on][data-mobile-layout]) .mobile-dock{padding-bottom:calc(6px + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));box-sizing:border-box}\n :host([data-mobile-dock=on][data-mobile-layout]) .savebar{bottom:calc(var(--mobile-bar-height) + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)) + 8px);z-index:4}\n\n";
// The HA panel can have different dimensions from the browser viewport, especially
// during iOS WKWebView rotation and with the HA sidebar visible.
export function classifyMobileLayout(width,height,touch,screenShort){
 if(!(width>0))return 'wide';
 if(width<=600)return 'portrait';
 if(width<=1366&&touch){
  if(screenShort>600&&screenShort<=1024)return 'tablet';
  if(width<=1100&&(screenShort>0?screenShort<=600:height<=500))return 'landscape';
 }
 return 'wide';
}
// Reading a size while the page is being rebuilt forces the browser to lay everything out on
// the spot. One render therefore measures once, before it changes anything (see render-pass.js).
function viewportGeometry(p){
 return p.renderPass?.geometry||measureViewport(p);
}
export function measureViewport(p){
 const w=p.ownerDocument?.defaultView;
 if(!w)return {mode:'wide',left:0,right:0,height:0,width:0};
 const vv=w.visualViewport,doc=p.ownerDocument.documentElement;
 const layoutWidth=Math.min(...[doc?.clientWidth,w.innerWidth].filter(n=>Number.isFinite(n)&&n>0),Infinity);
 const layout=Number.isFinite(layoutWidth)?layoutWidth:0;
 const unzoomed=vv&&Math.abs(vv.scale-1)<.02;
 const width=unzoomed&&vv.width>0?Math.min(layout||vv.width,vv.width):layout;
 const height=unzoomed&&vv.height>0?Math.min(w.innerHeight||vv.height,vv.height):w.innerHeight;
 const rect=p.getBoundingClientRect?.(),panelWidth=p.clientWidth||rect?.width||width;
 const parent=p.parentElement, parentWidth=parent?.clientWidth||panelWidth;
 const available=Math.min(width||parentWidth,parentWidth);
 // The previous portrait max-size can still constrain the panel in this frame;
 // ResizeObserver measures the final geometry after the viewport variables update.
 const touch=!!(w.matchMedia?.('(pointer:coarse)').matches||w.navigator?.maxTouchPoints>0);
 const short=Math.min(w.screen?.width||0,w.screen?.height||0);
 const left=Math.max(0,Math.min(width||0,rect?.left||0));
 const right=Math.max(0,(layout||width)-Math.min(width||layout,Math.max(left,left+available)));
 return {mode:classifyMobileLayout(available,height,touch,short),left,right,height,width};
}
export function phoneViewport(p){return viewportGeometry(p).mode!=='wide'}
const observers=new WeakMap();
function syncViewport(p){
 const v=viewportGeometry(p),previous=p.getAttribute('data-mobile-layout'),next=v.mode==='wide'?null:v.mode;
 for(const [name,value] of [['--mobile-left',v.left],['--mobile-right',v.right],['--mobile-visible-height',v.height],['--mobile-window-width',v.width]]){
  if(!Number.isFinite(value)||(name==='--mobile-window-width'||name==='--mobile-visible-height')&&value<=0)continue;
  const px=Math.max(0,Math.round(value))+'px';if(p.style.getPropertyValue(name)!==px)p.style.setProperty(name,px);
 }
 if(previous!==next){if(next)p.setAttribute('data-mobile-layout',next);else p.removeAttribute('data-mobile-layout');}
 const r=records.get(p);
 if(previous!==next&&!p.activeDialog){
  // Close only navigation popovers on a layout change; preserve forms and recipe state.
  for(const d of p.shadowRoot?.querySelectorAll('nav.group-nav details[open],header .header-more[open]')||[])d.open=false;
 }
 if(r?.more&&!next){r.more=false;dismissSheetDOM(p);}
}
function startViewport(p){
 if(observers.has(p))return;
 const w=p.ownerDocument?.defaultView;if(!w||!p.isConnected)return;
 let frame=0,timers=[];
 let laidOut=0,fresh=null;
 // Safari keeps the row heights of a narrow moment while the phone turns. One invisible change of the
 // text, taken back at once, makes it measure every row again. Nothing scrolls and no field loses focus.
 const measureAgain=()=>{fresh=null;if(!p.isConnected)return;p.style.setProperty('letter-spacing','.01px');void p.offsetHeight;p.style.removeProperty('letter-spacing')};
 let tall=0,watch=0;
 const update=()=>{frame=0;if(!p.isConnected)return;syncViewport(p);const high=viewportGeometry(p).height;if(tall&&high<tall-40)watch=Date.now()+900;tall=high;if(Date.now()<watch)keepFieldSeen(p);const width=p.clientWidth;if(width===laidOut)return;if(laidOut){if(fresh)w.clearTimeout(fresh);fresh=w.setTimeout(measureAgain,180)}laidOut=width};
 const request=()=>{if(!frame)frame=w.requestAnimationFrame(update)};
 const settle=()=>{if(p.isConnected)syncViewport(p);request();for(const t of timers)w.clearTimeout(t);timers=[100,300,700].map(ms=>w.setTimeout(request,ms))};
 const ro=w.ResizeObserver?new w.ResizeObserver(request):null;
 ro?.observe(p);
 w.addEventListener('resize',settle);w.addEventListener('orientationchange',settle);
 w.visualViewport?.addEventListener('resize',settle);w.visualViewport?.addEventListener('scroll',request);
 w.screen?.orientation?.addEventListener?.('change',settle);
 w.addEventListener('pageshow',settle);
 observers.set(p,()=>{ro?.disconnect();if(frame)w.cancelAnimationFrame(frame);if(fresh)w.clearTimeout(fresh);for(const t of timers)w.clearTimeout(t);
  w.removeEventListener('resize',settle);w.removeEventListener('orientationchange',settle);
  w.visualViewport?.removeEventListener('resize',settle);w.visualViewport?.removeEventListener('scroll',request);
  w.screen?.orientation?.removeEventListener?.('change',settle);w.removeEventListener('pageshow',settle);});
 syncViewport(p);
}
function stopViewport(p){observers.get(p)?.();observers.delete(p)}

const landscapeCSS=`
:host([data-mobile-layout=tablet]) main{padding-inline:clamp(16px,3vw,32px)}
:host([data-mobile-dock=on][data-mobile-layout]) main{padding-bottom:calc(var(--mobile-bar-height,72px) + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)) + 32px);scroll-padding-bottom:calc(var(--mobile-bar-height,72px) + 24px)}
:host([data-mobile-layout]) input,:host([data-mobile-layout]) select,:host([data-mobile-layout]) textarea,:host([data-mobile-layout]) button{scroll-margin-bottom:calc(var(--mobile-bar-height,72px) + 20px)}
:host([data-mobile-dock=on][data-mobile-layout=landscape]) header{padding-block:4px}
:host([data-mobile-dock=on][data-mobile-layout=landscape]) .pageintro{padding-block:6px;margin-block:0 6px}
:host([data-mobile-dock=on][data-mobile-layout=landscape]) .recipe-library-actions{gap:4px}

:host([data-mobile-layout]) main{width:100%;min-width:0;max-width:100%}
:host([data-mobile-layout=portrait]) main{padding-inline:max(12px,var(--safe-area-inset-left,env(safe-area-inset-left,0px))) max(12px,var(--safe-area-inset-right,env(safe-area-inset-right,0px)));padding-block-start:14px}
:host([data-mobile-layout=portrait]) header{padding-block:9px;min-width:0}
:host([data-mobile-layout=portrait]) .recipe-library-actions{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;grid-auto-rows:max-content;align-content:start;height:auto}
:host([data-mobile-layout=portrait]) .recipe-library-actions>button,:host([data-mobile-layout=portrait]) .recipe-import-card summary{min-width:0;white-space:normal;overflow-wrap:anywhere;padding-inline:8px;font-size:13px}
:host([data-mobile-layout=portrait]) .recipe-filterbar{min-width:0;gap:8px;grid-template-columns:minmax(0,1fr) auto}
:host([data-mobile-layout=portrait]) .recipe-row .recipe-open-row{grid-template-columns:56px minmax(0,1fr);min-height:56px}
:host([data-mobile-layout=portrait]) .recipe-row .recipe-thumb{width:56px;height:56px}
:host([data-mobile-layout=portrait]) .recipe-favorite-filter>span{width:46px;padding:0}
:host([data-mobile-layout=portrait]) .recipe-favorite-filter>span>span{display:none}
:host([data-mobile-layout=portrait]) nav.group-nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));min-width:0;max-width:100%}


 :host([data-mobile-dock=on][data-mobile-layout=landscape]){--mobile-bar-height:52px}
 :host([data-mobile-dock=on][data-mobile-layout=landscape]) .mobile-dock{padding-block-start:3px;gap:4px}
 :host([data-mobile-layout=landscape]) .mobile-dock button{display:flex;flex-direction:row;align-items:center;justify-content:center;min-height:44px;gap:5px;font-size:12px}
 :host([data-mobile-layout=landscape]) .mobile-dock svg{width:20px;height:20px;flex:none}
 :host([data-mobile-dock=on][data-mobile-layout=landscape]) main{padding-inline:max(12px,var(--safe-area-inset-left,env(safe-area-inset-left,0px))) max(12px,var(--safe-area-inset-right,env(safe-area-inset-right,0px)))}
 :host([data-mobile-layout=landscape]) .mobile-more-head{padding-block:4px}

`;
function node(p,tag,txt){const el=p.ownerDocument.createElement(tag);if(txt!==undefined)el.textContent=txt;return el}
function btn(p,txt,fn){const b=node(p,'button',txt);b.type='button';b.addEventListener('click',e=>{e.stopPropagation();fn(e)});return b}
function visible(p){return !!(p.isConnected&&p.hass?.user?.id&&p.data?.access&&!p.data.access.restricted&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard&&p.tab!=='locked')}
function navGroups(p){return p.demoActive?p.demoNavigationGroups().map(g=>[...g.slice(0,3),g[3].map(([key,label])=>[key==='calendar'?'week':key,label])]):p.navigationGroups()}
function available(p){return new Map(navGroups(p).flatMap(g=>g[3]))}
const records=new WeakMap();
function record(p){const id=p.hass?.user?.id||null,old=records.get(p);if(old&&old.id===id)return old;if(old)release(old);let raw={};if(id)try{raw=JSON.parse(localStorage.getItem('alltagshub:mobile:v1:'+id))||{}}catch{}const r={id,pref:cleanMobile(raw),more:false,sentinel:null,pending:false,generation:0,status:'',enabled:false};records.set(p,r);return r}
function store(r){if(r.id)try{localStorage.setItem('alltagshub:mobile:v1:'+r.id,JSON.stringify(r.pref))}catch{}}
function release(r){r.generation++;const s=r.sentinel;r.sentinel=null;if(s&&!s.released)Promise.resolve(s.release()).catch(()=>{})}
function wakeEligible(p,r){return visible(p)&&!p.demoActive&&r.pref.awake&&p.getAttribute('data-device-mode')!=='standard'&&!p.ownerDocument.hidden}
export async function syncWake(p,r,request=false){
 if(!wakeEligible(p,r)){release(r);r.status='';return}
 if(r.sentinel&&!r.sentinel.released||r.pending||!request)return;
 const api=p.ownerDocument.defaultView?.navigator?.wakeLock;
 if(!api?.request){r.status='unsupported';return}
 r.pending=true;const generation=r.generation;
 try{const lock=await api.request('screen');if(generation!==r.generation||!wakeEligible(p,r)){await lock.release();return}r.sentinel=lock;r.status='active';lock.addEventListener('release',()=>{if(r.sentinel===lock){r.sentinel=null;r.status='released'}})}
 catch{if(generation===r.generation&&wakeEligible(p,r))r.status='denied'}finally{r.pending=false;if(generation!==r.generation&&wakeEligible(p,r)&&!r.sentinel)void syncWake(p,r,true)}
}
function dismissSheetDOM(p){const root=p.shadowRoot;for(const e of root.querySelectorAll('[data-mobile-inert]')){e.inert=false;e.removeAttribute('data-mobile-inert')}root.querySelector('.mobile-more-panel')?.remove();root.querySelector('.mobile-more-backdrop')?.remove();root.querySelector('[data-mobile-more]')?.setAttribute('aria-expanded','false')}
async function action(p,r,key){if(!visible(p)||p.busy||!available(p).has(key)||p.activeDialog)return;r.more=false;dismissSheetDOM(p);if(p.demoActive){p.demoClick('demo-page',key==='week'?'calendar':key);return}if(p.tab===key&&!p.taskFocusId){p.closeDeviceSettings?.();p.render();return}const target=()=>p.shadowRoot.querySelector('nav [data-action="'+key+'"]');if(!target()||target().disabled){p.render();return}if(p.tab==='settings'&&!key.startsWith('edit-')){const scope=p.platformClient.requestScope();if(p.settingsDirty()&&!await p.confirmDialog(p.hass?.locale?.language?.startsWith('de')?'Ungespeicherte Änderungen verwerfen?':'Discard unsaved changes?')){p.render();return}if(!visible(p)||scope!==p.platformClient.requestScope()||p.tab!=='settings'||p.busy||!available(p).has(key)||!target()||target().disabled)return;p.draft=null}target()?.click()}
function addIcon(p,b,key){b.prepend(navIconSvg(p.ownerDocument,key))}
function mobileSettings(p,r,t,section){
 const box=node(p,'div');box.className='mobile-options';box.append(node(p,'h3',t('Smartphone-Navigation','Phone Navigation')));
 const checkbox=(txt,checked,change)=>{const l=node(p,'label'),i=node(p,'input');l.className='checkline mobile-toggle setting-switch';i.type='checkbox';i.setAttribute('role','switch');i.checked=checked;i.addEventListener('change',()=>change(i.checked));l.append(i,node(p,'span',txt));return l};
 const save=()=>{store(r);p.render()};
 box.append(checkbox(t('Untere Navigation auf Smartphones anzeigen','Show bottom navigation on phones'),r.pref.mobile,v=>{r.pref.mobile=v;save()}),node(p,'small',''));
 const avail=available(p),active=r.pref.mobileTabs;
 const preview=node(p,'div');preview.className='mobile-shortcut-preview';preview.setAttribute('aria-label',t('Vorschau der Navigationsleiste','Navigation bar preview'));
 for(const key of [...active,'more']){const chip=node(p,'span');addIcon(p,chip,key);chip.append(node(p,'small',t(...labels[key])));preview.append(chip)}box.append(preview);
 for(let index=0;index<4;index++){
 const line=node(p,'label');line.className='mobile-slot';line.append(node(p,'span',t('Platz','Slot')+' '+(index+1)));
 const select=node(p,'select');select.dataset.mobileSlot=String(index);select.setAttribute('aria-label',t('Schnellzugriff','Shortcut')+' '+(index+1));
 const option=(key,name)=>{const o=node(p,'option',name);o.value=key;select.append(o)};
 option('',t('Nicht belegt','Empty'));
 for(const key of MOBILE_KEYS.filter(x=>avail.has(x)||active.includes(x)))option(key,t(...labels[key])+(avail.has(key)?'':' · '+t('Nicht verfügbar','Unavailable')));
 select.value=active[index]||'';select.disabled=index>active.length;
 select.addEventListener('change',()=>{const next=[...r.pref.mobileTabs],key=select.value,old=next[index],existing=next.indexOf(key);if(!key){next.splice(index,1)}else if(existing>=0&&existing!==index){if(old){next[index]=key;next[existing]=old}else{next.splice(existing,1);next.push(key)}}else if(index<=next.length){next[index]=key}r.pref.mobileTabs=cleanMobile({mobileTabs:next}).mobileTabs;save();p.shadowRoot.querySelector('[data-mobile-slot="'+index+'"]')?.focus({preventScroll:true})});
 line.append(select);box.append(line);
 }
 box.append(node(p,'small',''));
 box.append(node(p,'h3',t('Wandtablet','Wall Tablet')),checkbox(t('Bildschirm im Tablet-/Kiosk-Modus wach halten','Keep screen awake in tablet/kiosk mode'),r.pref.awake,async v=>{r.pref.awake=v;store(r);await syncWake(p,r,true);p.render()}));
 const status={active:t('Bildschirm bleibt aktiv.','Screen wake lock active.'),unsupported:t('Dieser Browser unterstützt die Funktion nicht.','This browser does not support screen wake lock.'),denied:t('Browser hat die Funktion abgelehnt.','Browser denied screen wake lock.'),released:t('Bildschirmfreigabe beendet.','Screen wake lock released.')};
 const text=node(p,'small',status[r.status]||t('Nur bei sichtbarer Ansicht und unterstütztem Browser.','Only while visible and supported by the browser.'));text.className='mobile-wake-status';text.setAttribute('role','status');box.append(text);section.append(box);
}
// Not every browser keeps the space above the bar when somebody walks through the page with the Tab key.
// Only then, and only when the bar really covers the control, the page moves by the missing bit. Touch is never affected.
const walked=new WeakSet();
function keepAboveBar(p){
 const root=p.shadowRoot,win=p.ownerDocument?.defaultView;if(!root?.addEventListener||!win||walked.has(root))return;walked.add(root);let tab=0;
 root.addEventListener('keydown',e=>{tab=e.key==='Tab'?e.timeStamp:0},true);
 root.addEventListener('focusin',e=>{
  const n=e.target;if(!tab||e.timeStamp-tab>500||n.closest('.mobile-dock,.mobile-more-panel,dialog'))return;
  win.requestAnimationFrame(()=>{const bar=root.querySelector('.mobile-dock')?.getBoundingClientRect();if(!bar?.height||root.activeElement!==n)return;const b=n.getBoundingClientRect(),over=b.bottom-bar.top;if(over>0&&b.height<bar.top/2)win.scrollBy(0,over+20)});
 });
}
export function installMobileUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,original=Panel.prototype.render,connect=Panel.prototype.connectedCallback,disconnect=Panel.prototype.disconnectedCallback;
 Panel.prototype.connectedCallback=function(){this._mobileVisibility=()=>{const r=record(this);if(this.ownerDocument.hidden){const was=r.more;r.more=false;release(r);if(was&&!this.activeDialog)this.render()}else{syncViewport(this);syncWake(this,r,true)}};this.ownerDocument.addEventListener('visibilitychange',this._mobileVisibility);startViewport(this);connect.call(this)};
 Panel.prototype.disconnectedCallback=function(){this.ownerDocument.removeEventListener('visibilitychange',this._mobileVisibility);stopViewport(this);release(record(this));disconnect.call(this)};
 Panel.prototype.render=function(){const oldFocus=this.shadowRoot?.activeElement,area=oldFocus?.dataset?.mobileArea,shortcut=oldFocus?.dataset?.mobileNav,moreFocus=oldFocus?.dataset?.mobileMore==='true';original.call(this);startViewport(this);syncViewport(this);if(this.activeDialog)return;const r=record(this),root=this.shadowRoot;this.removeAttribute('data-mobile-dock');
 if(!visible(this)){r.more=false;release(r);return}
 syncWake(this,r,true);const main=root.querySelector('main');if(!main)return;
 root.append(node(this,'style',css+sheetCSS+landscapeCSS));const settings=root.querySelector('.device-settings');if(settings)mobileSettings(this,r,t,settings);
 if(!r.pref.mobile)return;this.setAttribute('data-mobile-dock','on');keepAboveBar(this);
 const avail=available(this),keys=mobileTabs(r.pref,new Set(avail.keys())),dock=node(this,'div');dock.className='mobile-dock';dock.setAttribute('role','navigation');dock.setAttribute('aria-label',t('Smartphone-Schnellnavigation','Phone Shortcuts'));dock.style.setProperty('--mobile-columns',String(keys.length+1));
 const currentTab=this.demoActive?(this.demoPage==='calendar'?'week':this.demoPage):this.tab==='catalog'&&(keys.includes('my-tasks')||sharedTaskPage(this))?'my-tasks':this.tab;
 for(const key of keys){const b=btn(this,'',()=>action(this,r,key));b.dataset.mobileNav=key;b.append(node(this,'span',t(...labels[key])));addIcon(this,b,key);b.disabled=this.busy;if(currentTab===key)b.setAttribute('aria-current','page');dock.append(b)}
 const more=btn(this,'',()=>{r.more=!r.more;this.render();this.shadowRoot.querySelector(r.more?'[data-mobile-close]':'[data-mobile-more]')?.focus({preventScroll:true})});more.dataset.mobileMore='true';more.setAttribute('aria-expanded',String(r.more));more.setAttribute('aria-controls','mobile-more-panel');more.append(node(this,'span',t(...labels.more)));addIcon(this,more,'more');if(!keys.includes(currentTab))more.setAttribute('aria-current','page');dock.append(more);root.append(dock);
 if(!r.more&&phoneViewport(this)&&(shortcut||moreFocus||area)&&!root.activeElement){const wanted=[...dock.querySelectorAll('[data-mobile-nav]')].find(x=>x.dataset.mobileNav===(shortcut||area)&&!x.disabled);(wanted||more).focus({preventScroll:true})}
 if(r.more){
  const close=()=>{r.more=false;dismissSheetDOM(this);this.render();this.shadowRoot.querySelector('[data-mobile-more]')?.focus({preventScroll:true})};
  const shade=btn(this,'',close);shade.className='mobile-more-backdrop';shade.setAttribute('aria-label',t('Menü schließen','Close Menu'));shade.tabIndex=-1;
  const box=node(this,'section');box.id='mobile-more-panel';box.className='mobile-more-panel';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','mobile-more-title');
  const head=node(this,'div');head.className='mobile-more-head';const title=node(this,'h2',t('Bereiche','Areas'));title.id='mobile-more-title';const cross=btn(this,'×',close);cross.dataset.mobileClose='true';cross.setAttribute('aria-label',t('Schließen','Close'));head.append(title,cross);
  const scroll=node(this,'div');scroll.className='mobile-more-scroll';
  for(const [group,name,mark,items] of navGroups(this)){
   const rows=items.filter(([key])=>!keys.includes(key)&&!(key==='catalog'&&sharedTaskPage(this)));if(!rows.length)continue;
   const section=node(this,'div');section.className='mobile-more-group';const label=node(this,'h3',name);const list=node(this,'div');list.className='mobile-more-list';
   for(const [key,label] of rows){const b=btn(this,'',()=>action(this,r,key));b.dataset.mobileArea=key;b.disabled=this.busy;b.append(node(this,'span',label));addIcon(this,b,key);const current=currentTab===key||this.tab==='settings'&&key==='edit-'+this.editTab||this.tab==='mypage'&&key==='mypage:'+this.customPageId;if(current){const check=node(this,'span','✓');check.className='mobile-more-chevron';check.setAttribute('aria-hidden','true');b.append(check);b.setAttribute('aria-current','page');}list.append(b)}
   section.append(label,list);scroll.append(section)
  }
  box.append(head,scroll);box.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}if(e.key==='Tab'){const focusable=[...box.querySelectorAll('button:not([disabled])')];if(!focusable.length)return;const first=focusable[0],last=focusable.at(-1),active=root.activeElement;if(e.shiftKey&&(active===first||!box.contains(active))){e.preventDefault();last.focus()}else if(!e.shiftKey&&active===last){e.preventDefault();first.focus()}}});
  if(phoneViewport(this)){for(const e of [root.querySelector('header'),main,dock])if(e&&!e.inert){e.inert=true;e.setAttribute('data-mobile-inert','')}}
  root.append(shade,box);if(!box.contains(root.activeElement)){const target=area?[...box.querySelectorAll('[data-mobile-area]')].find(x=>x.dataset.mobileArea===area&&!x.disabled):null;(target||cross).focus({preventScroll:true})}
 }
 };
}

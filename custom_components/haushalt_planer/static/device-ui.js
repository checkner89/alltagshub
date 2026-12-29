import {settingInfo,pagePlace} from './design-system.js?v=0.93.0-beta.2';
import {SURFACES,PALETTE_KEYS,PALETTE_CSS,SEASONAL_CSS,DECOR_LEVELS,SCENES,renderAppearance} from './appearance.js?v=0.93.0-beta.2';
// Device-local appearance and navigation only; no permission changes or persisted session secrets.
export const SHORTCUTS=['dashboard','week','my-tasks','shopping','pantry','meals','recipes','maintenance','inventory','finance','notifications'];
const defaults=()=>({mode:'standard',theme:'system',accent:'linen',size:100,start:'dashboard',shortcuts:['dashboard','week','my-tasks','shopping'],wallDiscreet:false,wallWeather:'',decor:'festive',motion:true,effects:'auto',surface:'panels',scene:'garden',light:'theme',tick:'off',tick_days:true});
/** What happens when a task is ticked off: nothing extra, confetti or a picture for the day. */
export const tickChoice=v=>({tick:['off','confetti','seasonal'].includes(v?.tick)?v.tick:'off',tick_days:v?.tick_days!==false});
export function cleanDevice(value){
 const v=value&&typeof value==='object'?value:{},d=defaults();
 return {mode:['standard','tablet','kiosk'].includes(v.mode)?v.mode:d.mode,theme:['system','light','dark'].includes(v.theme)?v.theme:d.theme,accent:PALETTE_KEYS.includes(v.accent)?v.accent:d.accent,size:[100,110,120,130].includes(v.size)?v.size:d.size,surface:SURFACES.includes(v.surface)?v.surface:d.surface,start:SHORTCUTS.includes(v.start)?v.start:d.start,shortcuts:Array.isArray(v.shortcuts)?[...new Set(v.shortcuts.filter(x=>SHORTCUTS.includes(x)))]:d.shortcuts,wallDiscreet:v.wallDiscreet===true,wallWeather:typeof v.wallWeather==='string'&&/^weather[.][a-z0-9_]{1,200}$/.test(v.wallWeather)?v.wallWeather:'',decor:DECOR_LEVELS.includes(v.decor)?v.decor:d.decor,motion:v.motion!==false,effects:['auto','full','light'].includes(v.effects)?v.effects:d.effects,scene:SCENES.includes(v.scene)?v.scene:d.scene,light:v.light==='sun'?'sun':d.light,...tickChoice(v)};
}
export function moveShortcut(items,from,to){if(!items.includes(from)||!items.includes(to)||from===to)return [...items];const copy=[...items];copy.splice(copy.indexOf(from),1);copy.splice(items.indexOf(to),0,from);return copy}
const records=new WeakMap(),names={dashboard:['Startseite','Dashboard'],week:['Kalender','Calendar'],'my-tasks':['Meine Aufgaben','My Tasks'],shopping:['Einkauf','Shopping'],pantry:['Vorräte','Pantry'],meals:['Essensplan','Meal Plan'],recipes:['Rezepte','Recipes'],maintenance:['Wartungen','Maintenance'],inventory:['Inventar','Inventory'],finance:['Finanzen','Finances'],notifications:['Benachrichtigungen','Notifications']};
function scope(p){return p.hass?.user?.id||null}
function record(p){const id=scope(p),old=records.get(p);if(old&&old.id===id)return old;let pref=defaults();if(id)try{pref=cleanDevice(JSON.parse(globalThis.localStorage.getItem('alltagshub:device:v1:'+id)))}catch{}const r={id,pref,open:false,started:false};records.set(p,r);return r}
function store(r){if(r.id)try{globalThis.localStorage.setItem('alltagshub:device:v1:'+r.id,JSON.stringify(r.pref))}catch{}}
function canAppearance(p){return !!(scope(p)&&p.data&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.data?.access?.restricted&&p.tab!=='locked')}
function eligible(p){return canAppearance(p)&&p.tab!=='settings'&&!p.wizard}
function el(p,tag,txt){const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function button(p,txt,fn){const b=el(p,'button',txt);b.type='button';b.addEventListener('click',e=>{e.stopPropagation();fn(e)});return b}
function navAction(p,key){const target=p.shadowRoot.querySelector('nav [data-action="'+key+'"]');if(target)target.click()}
function allowed(p){return new Set(p.navigationGroups().flatMap(g=>g[3].map(x=>x[0])))}
// "Automatic" goes by what this device really needs for one redraw, not by its name or age.
const SLOW_MS=240,SAMPLES=5;
const median=list=>[...list].sort((a,b)=>a-b)[list.length>>1];
export function slowDevice(samples){return samples.length>=SAMPLES&&median(samples)>SLOW_MS}
const speedKey='alltagshub:speed:v1';
function speed(p){if(p.redrawSamples)return p.redrawSamples;let list=[];try{list=JSON.parse(globalThis.localStorage.getItem(speedKey))}catch{}return p.redrawSamples=Array.isArray(list)?list.filter(n=>Number.isFinite(n)&&n>=0&&n<5000).slice(-9):[]}
function lightEffects(p,r){return r.pref.effects==='light'||r.pref.effects!=='full'&&slowDevice(speed(p))}
// Called after a full redraw with the time until the browser was done with it.
export function noteRedraw(p,ms){
 if(!Number.isFinite(ms)||ms>=5000||!scope(p))return;const list=speed(p),before=slowDevice(list);
 list.push(Math.round(ms));if(list.length>9)list.shift();
 try{globalThis.localStorage.setItem(speedKey,JSON.stringify(list))}catch{}
 if(before!==slowDevice(list)&&canAppearance(p)&&!p.demoActive)apply(p,record(p));
}
function apply(p,r){const v=r.pref;p.setAttribute('data-device-mode',v.mode);if(v.theme!=='system')p.setAttribute('data-theme',v.theme);else if(typeof p.hass?.themes?.darkMode==='boolean')p.setAttribute('data-theme',p.hass.themes.darkMode?'dark':'light');else p.removeAttribute('data-theme');p.setAttribute('data-device-accent',v.accent);p.setAttribute('data-surface',v.surface);p.setAttribute('data-scene-level',v.decor);p.setAttribute('data-scene-motion',v.motion&&!lightEffects(p,r)?'on':'off');p.setAttribute('data-effects',lightEffects(p,r)?'light':'full');p.style.setProperty('--device-scale',String(v.size/100))}
// Seasonal scenes read the active device presentation; null when appearance is not available.
export function devicePresentation(p){return canAppearance(p)?record(p).pref:null}
// ---- a short moment when a task is ticked off ----
let effects=null,ready=null;
const loadEffects=()=>effects??=import('./tick-effects.js?v=0.93.0-beta.2').then(m=>ready=m).catch(()=>{effects=null});
const wants=p=>scope(p)?record(p).pref:null;
const stillHere=p=>!!p.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const southern=p=>Number(p.hass?.config?.latitude)<0;
const TICKS='[data-toggle],[data-wall-focus],[data-action="access-task-toggle"]',tickOf=n=>n.dataset.toggle??(n.dataset.action?n.dataset.id:n.dataset.wallFocus?.replace(/^task-/,''));
/** Called with the tap, before anything changes. The answer starts the moment, or is null when there is none. */
function tickMoment(p,payload,row){
 if(payload?.action!=='toggle'||p.demoActive)return null;
 if(payload.done!==true){stopMoment(p);return null}
 const wall=payload.wall_view===true,choice=wall?p.wallTick?.():wants(p);
 if(!choice||choice.tick==='off'||choice.still||row?.done||p.ownerDocument.hidden||stillHere(p)||!wall&&scope(p)&&lightEffects(p,record(p)))return null;
 const id=String(payload.id),focus=p.shadowRoot.activeElement,found=[...p.shadowRoot.querySelectorAll(TICKS)].filter(n=>tickOf(n)===id),win=p.ownerDocument.defaultView;if(!found.length||!win?.requestAnimationFrame)return null;
 const today=p.data?.today,place=pagePlace(p),south=southern(p);let at=null;
 // Measuring costs a layout. A plain tick does it in the frame that shows the tick anyway, everything else before the page is drawn anew.
 const measure=()=>{if(at)return;const box=found.find(n=>n===focus&&n.isConnected)||found.find(n=>n.isConnected&&(n.checkVisibility?.()??n.offsetParent));if(!box)return;const r=(box.querySelector('.wall-check')||box).getBoundingClientRect();at=[r.left+Math.min(r.width,44)/2,r.top+r.height/2]};
 const start=after=>{if(after&&(!after.done||after.review_pending))return;void loadEffects();win.requestAnimationFrame(()=>{measure();void loadEffects()?.then(()=>win.setTimeout(()=>{try{if(at&&p.isConnected&&!p.ownerDocument.hidden&&!p.activeDialog&&pagePlace(p)===place)ready?.playTick(p.shadowRoot,...at,ready.effectKey(choice,today,south),place)}catch{}}))})};
 // The wall display draws its short lists anew at once.
 if(wall)measure();start.measure=measure;return start;
}
const stopMoment=p=>ready?.stopTicks(p.shadowRoot);
/** The window with the three choices. Without own values it is about this device. */
function openTickSettings(p,t,own=null){
 const pref=wants(p);if(!own&&!pref)return;
 void loadEffects().then(()=>{if(!ready){p.error=t('Die Seite konnte nicht geladen werden. Bitte versuche es noch einmal.','The page could not be loaded. Please try again.');p.render();return}ready.tickDialog(p,t,{value:tickChoice(own?.value||pref),today:p.data?.today,south:southern(p),wall:!!own,still:own?own.still||stillHere(p):stillHere(p)||lightEffects(p,record(p)),save:own?.save||(next=>{const r=record(p);r.pref=cleanDevice({...r.pref,...next});store(r);p.notice=t('Auf diesem Gerät gespeichert.','Saved on this device.');p.renderInPlace()})})});
}
export const tickName=(choice,t)=>({confetti:t('Konfetti','Confetti'),seasonal:t('Passend zur Jahreszeit','To Match the Season')})[tickChoice(choice).tick]||t('Aus','Off');
// Moving layers and blur are the most expensive things to paint on old tablets. Shadows stay, they mark focus and selection.
const LIGHT_CSS=':host([data-effects=light]) *,:host([data-effects=light]) *::before,:host([data-effects=light]) *::after{animation:none!important;transition:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;scroll-behavior:auto!important}';
const css=':host([data-device-mode=tablet]),:host([data-device-mode=kiosk]){--touch-target:52px}:host([data-device-mode=kiosk]) main{max-width:1600px}:host{--font-body:calc(16px * var(--device-scale,1));--font-heading:calc(19px * var(--device-scale,1));--font-label:calc(13px * var(--device-scale,1))}:host([data-device-accent=blue]){--accent:#2456a2;--onaccent:#fff;--accent-soft:#e2ebfc}:host([data-device-accent=blue][data-theme=dark]){--accent:#a9c8ff;--onaccent:#152e54;--accent-soft:#263d60}:host([data-device-accent=purple]){--accent:#70439c;--onaccent:#fff;--accent-soft:#eee4f9}:host([data-device-accent=purple][data-theme=dark]){--accent:#dfbaff;--onaccent:#302044;--accent-soft:#48335e}.device-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}.device-tools button{flex:0 1 auto}.device-settings>label{margin:var(--space-3) 0}.device-order{display:flex;align-items:center;gap:var(--space-2);flex-wrap:wrap;margin:var(--space-2) 0}.device-order label{flex:1;min-width:80px;margin:0}.device-order input{margin:0}:host(:fullscreen){overflow:auto;background:var(--bg)}';
function setAppearance(p,r,key,value){const before=r.pref[key];r.pref=cleanDevice({...r.pref,[key]:value});store(r);apply(p,r);if(['accent','decor','motion','surface','scene','light'].includes(key)&&before!==r.pref[key]&&!p.activeDialog){const selector=key==='accent'?'[data-color-choice="'+r.pref.accent+'"]':key==='surface'?'[data-surface-choice="'+r.pref.surface+'"]':key==='decor'?'[data-header-garland]':key==='scene'?'[data-scene-choice="'+r.pref.scene+'"]':key==='light'?'[data-scene-light]':'[data-scene-motion]';queueMicrotask(()=>{if(!p.isConnected||p.activeDialog)return;p.render();p.shadowRoot.querySelector(selector)?.focus({preventScroll:true})})}return r.pref}
function renderPreferences(p,r,t,main,locale){
 const section=el(p,'section');section.className='device-settings';const head=el(p,'div');head.className='head device-settings-heading';head.append(el(p,'h2',t('Dieses Gerät','This Device')),button(p,'×',()=>{r.open=false;p.render();p.shadowRoot.querySelector('[data-device-settings]')?.focus({preventScroll:true})}));head.lastChild.setAttribute('aria-label',t('Geräteeinstellungen schließen','Close Device Settings'));section.append(head);
 const refresh=()=>{store(r);p.render()};
 const select=(title,key,options)=>{const label=el(p,'label',title),s=el(p,'select');s.dataset.device=key;for(const [v,caption] of options){const o=el(p,'option',caption);o.value=String(v);s.append(o)}s.value=String(r.pref[key]);s.addEventListener('change',()=>{r.pref=cleanDevice({...r.pref,[key]:key==='size'?Number(s.value):s.value});refresh()});label.append(s);section.append(label)};
 const mode=el(p,'div');mode.className='device-mode-help';
 settingInfo(mode,t('Gerätemodus','Device mode'),t('Tablet und Kiosk zeigen eure Schnellnavigation mit größeren Tasten. Welche Inhalte sichtbar sind, bestimmt ihr unter Allgemein im Bereich Wanddisplay.','Tablet and kiosk show shortcuts with larger buttons. Choose shared content under General in Wall display.'),t);
 mode.append(el(p,'p',t('Diese Auswahl gilt nur auf diesem Gerät. Vergisst der Browser sie, holt Alltagshub sie aus eurem Home Assistant zurück. Eure Zugriffsrechte bleiben gleich.','These choices apply only on this device. If the browser forgets them, Alltagshub brings them back from your Home Assistant. Access rights stay the same.')));
 section.append(mode);
 select(t('Gerätemodus','Device mode'),'mode',[['standard',t('Standard','Standard')],['tablet','Tablet'],['kiosk','Kiosk']]);
 if(r.pref.mode!=='standard'){
  const privacy=el(p,'label'),check=el(p,'input');check.type='checkbox';check.checked=r.pref.wallDiscreet;check.dataset.wallDiscreet='true';check.addEventListener('change',()=>{r.pref=cleanDevice({...r.pref,wallDiscreet:check.checked});refresh()});privacy.append(check,el(p,'span',' '+t('Diskrete Wandansicht (nur Kennzahlen)','Discreet wall view (counts only)')));section.append(privacy,el(p,'small',''));
  const weather=p.platformClient?.entityStates('weather')||{},choices=[['',t('Kein Wetter','No weather')],...Object.entries(weather).filter(([id])=>/^weather[.][a-z0-9_]+$/.test(id)).map(([id,s])=>[id,s.attributes?.friendly_name||id])];if(choices.length>1)select(t('Wetterquelle (optional)','Weather source (optional)'),'wallWeather',choices)
 }
 const displayTitle=el(p,'h3',t('Anzeige','Display'));displayTitle.className='device-display-title';section.append(displayTitle);
 select(t('Erscheinungsbild','Appearance'),'theme',[['system',t('System','System')],['light',t('Hell','Light')],['dark',t('Dunkel','Dark')]]);
 section.append(renderAppearance(p.ownerDocument,r.pref,locale,(key,value)=>setAppearance(p,r,key,value),false));
 select(t('Schriftgröße','Text size'),'size',[100,110,120,130].map(n=>[n,n+' %']));
 select(t('Effekte','Effects'),'effects',[['auto',t('Automatisch','Automatic')],['full',t('Alle','All')],['light',t('Ruhig und schnell','Calm and fast')]]);
 {const note=el(p,'small',lightEffects(p,r)?t('Auf diesem Gerät sind Bewegungen und Unschärfe gerade aus.','Motion and blur are off on this device right now.'):t('Automatisch schaltet Bewegungen und Unschärfe ab, wenn dieses Gerät langsam ist.','Automatic turns off motion and blur when this device is slow.'));note.dataset.effectsNote='';section.append(note)}
 const navigationTitle=el(p,'h3',t('Navigation','Navigation'));navigationTitle.className='device-nav-title';section.append(navigationTitle);
 select(t('Startseite beim Öffnen','Startup page'),'start',SHORTCUTS.filter(x=>allowed(p).has(x)).map(x=>[x,t(...names[x])]));
 section.append(el(p,'h3',t('Schnellnavigation','Quick Navigation')));
 const active=allowed(p);
 for(const key of [...r.pref.shortcuts,...SHORTCUTS.filter(x=>!r.pref.shortcuts.includes(x))].filter(x=>active.has(x))){
  const row=el(p,'div');row.className='device-order';const label=el(p,'label'),check=el(p,'input');label.className='checkline';check.type='checkbox';check.checked=r.pref.shortcuts.includes(key);check.addEventListener('change',()=>{r.pref.shortcuts=check.checked?[...r.pref.shortcuts,key]:r.pref.shortcuts.filter(x=>x!==key);refresh()});label.append(check,el(p,'span',t(...names[key])));row.append(label);
  if(check.checked){row.draggable=true;row.addEventListener('dragstart',e=>e.dataTransfer?.setData('text/plain',key));row.addEventListener('dragover',e=>e.preventDefault());row.addEventListener('drop',e=>{e.preventDefault();r.pref.shortcuts=moveShortcut(r.pref.shortcuts,e.dataTransfer?.getData('text/plain'),key);refresh()});
   const i=r.pref.shortcuts.indexOf(key);for(const [delta,mark,caption] of [[-1,'↑',t('Nach oben','Move Up')],[1,'↓',t('Nach unten','Move Down')]]){const b=button(p,mark,()=>{r.pref.shortcuts=moveShortcut(r.pref.shortcuts,key,r.pref.shortcuts[i+delta]);refresh()});b.setAttribute('aria-label',caption+' '+t(...names[key]));b.disabled=i+delta<0||i+delta>=r.pref.shortcuts.length;row.append(b)}
  }section.append(row);
 }
 const actions=el(p,'div');actions.className='device-tools';
 if(p.requestFullscreen)actions.append(button(p,p.ownerDocument.fullscreenElement===p?t('Vollbild verlassen','Exit Fullscreen'):t('Vollbild öffnen','Open Fullscreen'),async()=>{try{if(p.ownerDocument.fullscreenElement===p)await p.ownerDocument.exitFullscreen();else await p.requestFullscreen();p.render()}catch{p.notice=t('Vollbild wird vom Browser nicht unterstützt.','Fullscreen is not supported by the browser.');p.render()}}));
 actions.append(button(p,t('Zurücksetzen','Reset Device Settings'),()=>{r.pref=defaults();refresh()}),button(p,t('Schließen','Close'),()=>{r.open=false;p.render()}));section.append(actions);main.prepend(section);
}
export function installDeviceUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,original=Panel.prototype.render,hass=Object.getOwnPropertyDescriptor(Panel.prototype,'hass');
 Object.defineProperty(Panel.prototype,'hass',{...hass,set(h){hass.set.call(this,h);if(this.isConnected&&canAppearance(this)&&!this.demoActive)apply(this,record(this))}});
 Panel.prototype.tickMoment=function(payload,row){return tickMoment(this,payload,row)};Panel.prototype.tickStop=function(){stopMoment(this)};Panel.prototype.openTickSettings=function(own){openTickSettings(this,t,own)};
 Panel.prototype.closeDeviceSettings=function(){record(this).open=false};
 Panel.prototype.openDeviceSettings=function(){if(!eligible(this)||this.demoActive||this.busy||this.activeDialog||this.hasActiveEditor?.())return;const r=record(this);r.open=true;r.openTab=this.tab;this.render();this.shadowRoot.querySelector('.device-settings')?.scrollIntoView({block:'nearest'})};
 Panel.prototype.wallPreferences=function(){const r=record(this);return {discreet:r.pref.wallDiscreet,weather:r.pref.wallWeather}};
 Panel.prototype.setWallDiscreet=function(value){if(!canAppearance(this)||typeof value!=='boolean')return;const r=record(this);r.pref=cleanDevice({...r.pref,wallDiscreet:value});store(r);this.render()};
 Panel.prototype.render=function(){
  original.call(this);if(this.activeDialog)return;const r=record(this);
  if(!this.tickBound&&this.shadowRoot.addEventListener){this.tickBound=true;this.shadowRoot.addEventListener('click',e=>{if(e.target?.closest?.('[data-tick-settings]'))openTickSettings(this,t)})}if(r.id&&r.pref.tick!=='off'&&!this.demoActive)void loadEffects();
  if(!canAppearance(this)){r.open=false;this.removeAttribute('data-device-mode');this.removeAttribute('data-device-accent');this.removeAttribute('data-surface');this.removeAttribute('data-scene-level');this.removeAttribute('data-scene-motion');this.removeAttribute('data-effects');this.style.removeProperty('--device-scale');if(typeof this.hass?.themes?.darkMode==='boolean')this.setAttribute('data-theme',this.hass.themes.darkMode?'dark':'light');else this.removeAttribute('data-theme');return}
  const appearance=this.demoActive?{pref:{...r.pref,mode:'standard',theme:this.demoState?.theme||r.pref.theme}}:r;apply(this,appearance);const root=this.shadowRoot,main=root.querySelector('main'),more=root.querySelector('.header-more-menu');root.append(el(this,'style',css+PALETTE_CSS+SEASONAL_CSS+LIGHT_CSS+'.device-settings-heading{position:sticky;top:0;background:var(--surface);z-index:3;min-height:44px}.device-settings-heading button{min-width:44px;min-height:44px}'));
  const header=root.querySelector('header'),menu=root.querySelector('.header-more');
  if(header&&menu){const dark=this.getAttribute('data-theme')==='dark'||!this.hasAttribute('data-theme')&&this.ownerDocument.defaultView?.matchMedia?.('(prefers-color-scheme: dark)').matches;
   const toggle=button(this,'',()=>{const currentlyDark=this.getAttribute('data-theme')==='dark'||!this.hasAttribute('data-theme')&&this.ownerDocument.defaultView?.matchMedia?.('(prefers-color-scheme: dark)').matches;if(this.demoActive){this.demoState.theme=currentlyDark?'light':'dark'}else setAppearance(this,r,'theme',currentlyDark?'light':'dark');this.render();this.shadowRoot.querySelector('.workspace-header-theme')?.focus({preventScroll:true})});toggle.className='workspace-header-theme';const title=dark?t('Helles Design','Light Mode'):t('Dunkles Design','Dark Mode');toggle.setAttribute('aria-label',title);toggle.title=title;
   const ns='http://www.w3.org/2000/svg',svg=this.ownerDocument.createElementNS(ns,'svg'),shape=this.ownerDocument.createElementNS(ns,'path');for(const [key,value] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(key,value);shape.setAttribute('d',dark?'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3m0 14v3M2 12h3m14 0h3':'M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z');svg.append(shape);toggle.append(svg);menu.before(toggle)
  }
  if(this.demoActive){r.open=false;return}
  if(this.tab==='settings'&&this.editTab==='general'&&!this.wizard){const anchor=root.querySelector('[data-settings-group="modules"]');if(anchor){
   const local=el(this,'details');local.className='local-appearance settings-group';local.open=!!r.showAppearance;
   local.append(el(this,'summary',t('Design & Farben auf diesem Gerät','Design & Colours on This Device')),renderAppearance(this.ownerDocument,r.pref,locale,(key,value)=>setAppearance(this,r,key,value)));
   local.addEventListener('toggle',()=>{if(local.isConnected)r.showAppearance=local.open});
   (anchor.closest('[data-settings-area]')||anchor).before(local);
  }}
  if(!eligible(this)){r.open=false;return}
  if(!main||!more)return;
  const toggle=button(this,t('Geräteeinstellungen','Device Settings'),()=>{r.open=!r.open;r.openTab=this.tab;this.render()});toggle.dataset.deviceSettings='true';toggle.dataset.menuIcon='device';toggle.setAttribute('aria-expanded',String(r.open));more.prepend(toggle);
  if(r.pref.mode!=='standard'){const bar=el(this,'div');bar.className='device-tools';bar.setAttribute('aria-label',t('Schnellnavigation','Quick Navigation'));const a=allowed(this);for(const key of r.pref.shortcuts.filter(x=>a.has(x))){const b=button(this,t(...names[key]),()=>navAction(this,key));b.disabled=this.busy;if(this.tab===key)b.setAttribute('aria-current','page');bar.append(b)}bar.append(button(this,t('Ansicht','View'),()=>{r.open=!r.open;r.openTab=this.tab;this.render()}));if(this.ownerDocument.fullscreenElement===this)bar.append(button(this,t('Vollbild verlassen','Exit Fullscreen'),()=>this.ownerDocument.exitFullscreen().catch(()=>{})));main.prepend(bar)}
  if(r.open&&r.openTab!==this.tab)r.open=false;
  if(r.open)renderPreferences(this,r,t,main,locale);
  if(!r.started&&!this.busy){r.started=true;if(this.tab==='dashboard'&&r.pref.start!=='dashboard'&&allowed(this).has(r.pref.start))queueMicrotask(()=>{if(this.isConnected&&eligible(this)&&this.tab==='dashboard'&&!this.busy&&!this.activeDialog)navAction(this,r.pref.start)})}
 };
}

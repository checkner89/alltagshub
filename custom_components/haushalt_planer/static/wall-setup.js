// Setting up the wall displays: a list of the displays, templates for a new one, one page per display with a
// handful of rows, and the way onto the tablet. Everything lands in the settings draft and is saved from there.
import {tickChoice,tickName} from './device-ui.js?v=0.93.0-beta.7';
import {el,button,WALL_SWITCHES,WALL_WIDGETS,WALL_WIDGET_LABELS,widgetAvailable,widgetOrder,widgetVisible,wallSwitch} from './wall-widgets.js?v=0.93.0-beta.7';
import {calendarOnly,calendarView} from './wall-calendar.js?v=0.93.0-beta.7';
import {backgroundPicker,effectiveBackground} from './wall-background.js?v=0.93.0-beta.7';
import {WALL_SCENES,sceneName} from './wall-scenes.js?v=0.93.0-beta.7';
import {wallOptions} from './wall-cards.js?v=0.93.0-beta.7';
import {LAYOUT_KEYS,createStage,openWallEditor} from './wall-editor.js?v=0.93.0-beta.7';
import {OWN_WIDTH,PAGE_CARDS,viewKind} from './wall-household.js?v=0.93.0-beta.7';
import {rowMenu} from './menu-ui.js?v=0.93.0-beta.7';
import {tryTyping} from './dictation.js?v=0.93.0-beta.7';

export const ACCESS_DEFAULTS={privacy:'off',kiosk:false,kiosk_quick:false,idle_lock:5,contrast:false,eink:false,patterns:false,font:'system',text_scale:100,reduced_motion:false,large_targets:false,opacity:100,background:'theme'};
const EXPERIENCE={mode:'photos',source:'',position:'bottom-left',fit:'cover',scale:100,overlays:['clock','tasks'],actions:[]};
const LOOK_KEYS=['contrast','eink','patterns','font','text_scale','reduced_motion','large_targets','opacity'],LOCK_KEYS=['privacy','kiosk','kiosk_quick','idle_lock'];
const HEADER=['wall_clock','wall_date','wall_season'],PAGES=['content','look','rest','lock','tablet'];
const DEVICE_KINDS=['light','switch','input_boolean','fan','scene','script','climate','sensor','binary_sensor','cover','lock','media_player'];

// Where somebody is in the setup. It survives a redraw of the page and ends when the settings are left.
const places=new WeakMap();
const placeOf=p=>{let s=places.get(p);if(!s){s={view:'list',id:'',page:'',rooms:null,folder:null,kind:'family',kept:{},edit:null,press:'',find:''};places.set(p,s)}return s};
export function forgetWallSetup(p){places.delete(p)}
/** For the search in the settings: opens the page with the setting that was found. */
export function wallSetupShow(p,name){
 const s=placeOf(p);s.folder=null;s.edit=null;
 if(name==='all')s.view='all';else if(name==='room')s.view='person';else if(PAGES.includes(name)){s.view='page';s.page=name;s.id=''}else if(name==='display'){s.view='display';s.id=''}else s.view='list';
 s.draw?.();
}

const svg=body=>'<svg viewBox="0 0 160 100" aria-hidden="true" focusable="false">'+body+'</svg>',box=(x,y,w,h,c='a',r=5)=>'<rect class="ws-'+c+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"/>';
const DRAWN={
 family:svg('<text class="ws-ink" x="10" y="29">18:40</text><path class="ws-c" d="M66 34V21L82 10L98 21V34Z"/><path class="ws-b" d="M58 35H106V38H58Z"/><circle class="ws-c" cx="134" cy="22" r="8"/>'+box(10,46,140,8,'b',3)+[0,1,2].map(i=>'<circle class="ws-c" cx="'+(15+i*34)+'" cy="66" r="4"/>'+box(10+i*34,75,26,3,'b',1.5)+box(10+i*34,82,20,3,'b',1.5)+box(10+i*34,89,24,3,'b',1.5)).join('')+box(116,62,34,31,'b')),
 kitchen:svg(box(10,10,88,37)+box(104,10,46,37)+box(10,53,88,37,'b')+box(104,53,46,37,'b')),
 calendar:svg([0,1,2].map(r=>[0,1,2,3,4,5,6].map(c=>box(10+c*20.4,10+r*28,16,23,[1,5,10,17].includes(r*7+c)?'b':'a',4)).join('')).join('')),
 frame:svg('<rect class="ws-sky" width="160" height="100"/><path class="ws-hill" d="M0 62Q40 40 84 58T160 50V100H0Z"/><path class="ws-hill2" d="M0 80Q50 62 100 78T160 74V100H0Z"/><text class="ws-light" x="12" y="88">08:15</text>'),
 kids:svg('<circle class="ws-b" cx="35" cy="50" r="22"/><circle class="ws-a" cx="80" cy="50" r="22"/><circle class="ws-b" cx="125" cy="50" r="22"/>'),
 bed:svg('<rect class="ws-night" width="160" height="100"/><text class="ws-glow" x="80" y="60" text-anchor="middle">06:30</text>')
};
const TEMPLATES=[
 ['family','Familie','Family','Alles auf einer Seite','Everything on One Page'],
 ['kitchen','Küche','Kitchen','Essen, Einkauf, Vorräte','Meals, Shopping, Pantry'],
 ['calendar','Kalender','Calendar','Woche nach Personen','Week by person'],
 ['frame','Bilderrahmen','Picture Frame','Fotos und Uhr','Photos and Clock'],
 ['kids','Kinder','Children','Große Bilder, wenig Text','Large pictures, little text'],
 ['bed','Am Bett','By the Bed','Uhr und Aufstehzeit','Clock and Time to Get Up']
];
const newId=()=>'wall-'+Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('');
/** A finished display for one purpose. Everything in it can be changed afterwards. */
export function wallTemplate(kind,draft,states={}){
 const weather=draft.wall_weather_entity||Object.keys(states).filter(x=>x.startsWith('weather.')).sort()[0]||'';
 const only=(...ids)=>{const out={wall_clock:true,wall_date:true,wall_tasks:ids.includes('tasks')};for(const id of WALL_WIDGETS)out['wall_'+id]=ids.includes(id)&&(id!=='weather'||!!weather);if(out.wall_weather)out.wall_weather_entity=weather;return out};
 const base={calendar_view:{mode:'cards',range:'week',group:'person',tasks:true},order:[...WALL_WIDGETS],size:'balanced',width_percent:null,card_sizes:{},density:'normal',people:null,calendars:null};
 const first=(...ids)=>[...ids,...WALL_WIDGETS.filter(x=>!ids.includes(x))];
 return {
  family:{...base,settings:{...only('tasks',...PAGE_CARDS.filter(id=>WALL_WIDGETS.includes(id)&&widgetAvailable(draft,id))),wall_season:true,wall_forecast:true},background:{mode:'theme'}},
  kitchen:{...base,settings:only('meals','shopping','pantry','calendar'),order:first('meals','shopping','pantry','calendar'),zones:{meals:'main',shopping:'main'}},
  calendar:{...base,settings:only('calendar'),calendar_view:{mode:'calendar',range:'week',group:'person',tasks:true}},
  frame:{...base,settings:only('calendar','weather'),options:{rest_first:true,idle:1},experience:{...EXPERIENCE,mode:'photos',overlays:['clock'],actions:[]}},
  kids:{...base,density:'spacious',settings:only('tasks','timetable','progress'),accessibility:{...ACCESS_DEFAULTS,...(draft.wall_accessibility||{}),text_scale:130,large_targets:true},background:{mode:'scene',scene:WALL_SCENES[0],dim:0}}
 }[kind];
}

/** One display, whether it is the default or one of its own. Reading falls back to the default, writing does not touch it. */
function displayOf(p,draft,id){
 const profile=id?(draft.wall_profiles||[]).find(x=>x.id===id)||null:null,done=()=>{p.updateSettingsSavebar?.();p.wallPreview?.refresh()};
 const all=()=>({...draft,...(profile?.settings||{})}),legacy={idle:'wall_idle',photos:'wall_photos',night:'wall_night'};
 return {
  id:profile?id:'',profile,done,all,
  show:key=>wallSwitch(all(),key),get:key=>all()[key],
  set(key,value){(profile?(profile.settings||(profile.settings={})):draft)[key]=value;done()},
  options:()=>wallOptions(draft,profile),
  option(key,value){if(profile)profile.options={...(profile.options||{}),[key]:value};else if(legacy[key])draft[legacy[key]]=value;else draft.wall_options={...(draft.wall_options||{}),[key]:value};done()},
  access:()=>({...ACCESS_DEFAULTS,...(draft.wall_accessibility||{}),...(profile?.accessibility||{})}),
  setAccess(key,value){const next={...this.access(),[key]:value};if(profile)profile.accessibility=next;else draft.wall_accessibility=next;done()},
  tick:()=>tickChoice({...(draft.wall_tick||{}),...(profile?.tick||{})}),
  setTick(value){if(profile)profile.tick=value;else draft.wall_tick=value;done()},
  keyboard:()=>(profile?.keyboard||draft.wall_keyboard)==='own'?'own':'system',
  setKeyboard(value){if(profile)profile.keyboard=value;else draft.wall_keyboard=value;done()},
  experience:()=>({...EXPERIENCE,...(draft.wall_experience||{}),...(profile?.experience||{})}),
  setExperience(values){const next={...structuredClone(this.experience()),...values};if(profile)profile.experience=next;else draft.wall_experience=next;done()},
  layout:()=>profile||draft.wall_layout||{},
  setLayout(values){if(profile)Object.assign(profile,values);else draft.wall_layout={...(draft.wall_layout||{}),...values};done()},
  view:()=>calendarView(draft,profile),
  kind(){return viewKind(this.layout(),effectiveBackground(draft,profile).mode,calendarOnly(this.view()))},
  // One page needs nothing arranged and the background of the app. What somebody arranged before comes back with the cards.
  setKind(kind,kept){
   const was=this.kind(),id=profile?.id||'';if(kind===was)return;
   const place=profile||(draft.wall_layout={...(draft.wall_layout||{})}),scene=profile?profile.background:draft.wall_background;
   if(was!=='page'&&kind==='page')kept[id]=structuredClone({layout:Object.fromEntries(LAYOUT_KEYS.filter(k=>place[k]!==undefined).map(k=>[k,place[k]])),scene});
   if(kind!=='calendar'&&was==='calendar')this.setView({mode:'cards'});
   if(kind==='calendar')this.setView({mode:'calendar'});
   if(kind==='page'){
    for(const k of LAYOUT_KEYS)delete place[k];if(profile)Object.assign(profile,{order:[...WALL_WIDGETS],size:'balanced',width_percent:null,card_sizes:{},density:'normal'});
    if(effectiveBackground(draft,profile).mode!=='theme'){if(profile)profile.background={mode:'theme'};else draft.wall_background={mode:'theme'}}
   }
   if(kind==='cards'&&this.kind()==='page'){
    const old=kept[id];if(old){for(const k of LAYOUT_KEYS)delete place[k];Object.assign(place,structuredClone(old.layout));if(old.scene){if(profile)profile.background=structuredClone(old.scene);else draft.wall_background=structuredClone(old.scene)}else if(profile)delete profile.background}
    if(this.kind()==='page')place.width_percent=OWN_WIDTH;
   }
   done();
  },
  setView(values){if(profile)profile.calendar_view={...calendarView(draft,profile),...values};else draft.wall_calendar_view={...calendarView(draft,null),...values};done()}
 };
}

export function bindWallSetup(p,t,host,draft,api){
 if(!host||host.querySelector('[data-wall-setup]'))return;
 const s=placeOf(p),root=el(p,'div',null,'wall-setup');root.dataset.wallSetup='';host.replaceChildren(root);
 const label=(n,text)=>{n.setAttribute('aria-label',text);return n},own=n=>{n.dataset.noI18n='';return n};
 const states=p.hass?.states||{},friendly=id=>states[id]?.attributes?.friendly_name||id,ids=kind=>Object.keys(states).filter(x=>x.startsWith(kind+'.')).sort((a,b)=>friendly(a).localeCompare(friendly(b)));
 const profiles=()=>Array.isArray(draft.wall_profiles)?draft.wall_profiles:[];
 const nameOf=id=>(profiles().find(x=>x.id===id)?.name)||t('Standard','Default');
 const admin=p.hass?.user?.is_admin===true&&p.data?.settings_unlocked;
 let stages=[];

 // ---- parts of a page
 const go=(next,focus=true)=>{Object.assign(s,{folder:null,edit:null,press:'',find:'',page:''},next);draw();if(!focus)return;const top=root.querySelector('.wall-setup-head h2')||root;top.tabIndex=-1;top.focus({preventScroll:true});if(host.getBoundingClientRect().top<0||next.view!=='list')(host.closest('.settings-group')||host).scrollIntoView?.({block:'start'})};
 // Rebuilds the open page where it stands, so nothing jumps while somebody sets something up.
 const again=key=>{const at=key||p.shadowRoot.activeElement?.dataset?.wallSet;draw();if(at)root.querySelector('[data-wall-set="'+CSS.escape(at)+'"]')?.focus({preventScroll:true})};
 // Words next to a name or next to each other stay separate texts, so every language can translate them.
 const words=(tag,parts,cls)=>{const n=el(p,tag,null,cls);for(const x of [parts].flat(3))n.append(p.ownerDocument.createTextNode(x));return n};
 const comma=parts=>parts.filter(Boolean).flatMap((x,i)=>i?[', ',x]:[x]);
 const head=(title,back,menu)=>{const h=el(p,'div',null,'wall-setup-head'),b=label(button(p,'',back,'wall-setup-back'),t('Zurück','Back'));b.dataset.wallBack='';b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';h.append(b,words('h2',title));if(menu)h.append(menu);else h.append(el(p,'span',null,'wall-setup-side'));return h};
 const nav=(title,text,fn,{picture=null,key='',mine=false}={})=>{const b=button(p,'',fn,'wall-setup-row'),copy=el(p,'span',null,'wall-setup-copy'),name=words('strong',title);if(mine)own(name);copy.append(name,words('small',text));if(picture)b.append(picture);b.append(copy);if(key)b.dataset.wallOpen=key;return b};
 const list=(...rows)=>{const n=el(p,'div',null,'wall-setup-list');n.append(...rows.filter(Boolean));return n};
 const part=(title,...nodes)=>{const n=el(p,'section',null,'wall-setup-part');if(title)n.append(el(p,'h3',title));n.append(...nodes.flat().filter(Boolean));return n};
 const sub=(...nodes)=>{const n=el(p,'div',null,'wall-setup-sub');n.append(...nodes.flat().filter(Boolean));return n};
 const hint=text=>words('p',text,'wall-setup-hint');
 const foot=(...x)=>{const n=el(p,'div',null,'wall-setup-actions');n.append(...x.filter(Boolean));return n};
 const listen=(node,key,set)=>{node.dataset.wallSet=key;for(const type of ['input','change'])node.addEventListener(type,e=>{e.stopPropagation();set(type)});return node};
 const field=(text,node,help='')=>{const l=el(p,'label',text,'settings-field');l.append(node);if(help)l.append(el(p,'small',help));return l};
 const select=(text,key,options,current,set,redraw=false)=>{const n=el(p,'select');for(const [v,name] of options){const o=el(p,'option',name);o.value=String(v);n.append(o)}if(![...n.options].some(o=>o.value===String(current))){const o=el(p,'option',String(current));o.value=String(current);n.append(o)}n.value=String(current);listen(n,key,type=>{if(type!=='change')return;set(n.value);if(redraw)again(key)});return field(text,n)};
 const toggle=(text,key,on,set,{redraw=false,help=''}={})=>{const l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input'),copy=el(p,'span',text);i.type='checkbox';i.setAttribute('role','switch');i.checked=!!on;listen(i,key,type=>{if(type!=='change')return;set(i.checked);if(redraw)again(key)});if(help)copy.append(el(p,'small',help));l.append(i,copy);return l};
 const input=(text,key,type,value,set,attrs={},help='')=>{const n=el(p,type==='area'?'textarea':'input');if(type==='area')n.rows=4;else n.type=type;Object.assign(n,attrs);n.value=value??'';listen(n,key,()=>set(n.value));return field(text,n,help)};
 const slider=(text,key,min,max,step,value,unit,set)=>{const n=el(p,'input'),amount=el(p,'output',value+unit),l=el(p,'label',null,'settings-field wall-setup-slider'),line=el(p,'span',null,'wall-setup-slider-head');n.type='range';n.min=min;n.max=max;n.step=step;n.value=value;line.append(el(p,'span',text),amount);listen(n,key,()=>{amount.textContent=n.value+unit;set(Number(n.value))});l.append(line,n);return l};
 const choice=(text,key,options,current,set,redraw=false)=>{const wrap=el(p,'div',null,'wall-setup-choice'),g=el(p,'div',null,'segmented');g.setAttribute('role','group');g.setAttribute('aria-label',text);for(const [v,name] of options){const b=button(p,name,()=>{set(v);if(redraw)again(key+'-'+v);else for(const x of g.children){const on=x===b;x.setAttribute('aria-pressed',String(on));x.classList.toggle('active',on)}});b.dataset.wallSet=key+'-'+v;b.setAttribute('aria-pressed',String(v===current));b.classList.toggle('active',v===current);g.append(b)}wrap.append(el(p,'span',text,'wall-setup-label'),g);return wrap};
 const chips=(text,key,options,has,flip)=>{const g=el(p,'div',null,'care-chips');g.setAttribute('role','group');g.setAttribute('aria-label',text);for(const [v,name,mine] of options){const b=button(p,name,()=>{flip(v);again(key+'-'+v)});if(mine)own(b);b.dataset.wallSet=key+'-'+v;b.setAttribute('aria-pressed',String(has(v)));g.append(b)}return g};
 const picker=(text,key,first,options,set)=>{const n=el(p,'select'),o=el(p,'option',first);o.value='';n.append(o);for(const [v,name] of options){const x=own(el(p,'option',name));x.value=v;n.append(x)}listen(n,key,type=>{if(type==='change'&&n.value){set(n.value);again(key)}});return field(text,n)};

 // ---- pictures of the displays
 const showStage=(stage,id,part='')=>{const before=p.wallPreview;p.wallPreview={draft:stage.sample?.()||draft,profileId:id,part,quiet:stage.quiet,refresh};try{const pic=api.picture(false);pic.inert=true;pic.setAttribute('aria-hidden','true');stage.show(pic);if(pic.isConnected&&pic.clientHeight)api.fit(pic)}finally{p.wallPreview=before}};
 const refresh=()=>{if(p.wallMode||!root.isConnected)return;for(const x of stages)showStage(x.stage,x.id,p.wallPreview?.part||'')};
 const picture=(id,small)=>{const stage=createStage(p,'landscape');stage.quiet=small;stages.push({stage,id});if(!small)return stage;const wrap=el(p,'span',null,'wall-setup-thumb');wrap.append(stage);return wrap};
 const visible=()=>{const group=host.closest('details');if(!group||group.open)refresh();else group.addEventListener('toggle',()=>refresh(),{once:true})};
 const previewBox=(d,big)=>{const wrap=el(p,'div',null,'wall-setup-preview'+(big?'':' is-aside')),cover=label(button(p,'',()=>edit(d.id),'wall-preview-open'),t('Wanddisplay live anpassen','Arrange the Wall Display Live'));wrap.append(picture(d.id,false),cover);return wrap};
 const edit=id=>openWallEditor(p,t,{picture:api.picture,calendars:api.calendars},{draft,profileId:id});

 // ---- one line about each part of a display
 const cardName=id=>id==='tasks'?t('Aufgaben','Tasks'):t(...WALL_WIDGET_LABELS[id]);
 const some=names=>names.length>4?[comma(names.slice(0,3)),' ',t('und '+(names.length-3)+' weitere','and '+(names.length-3)+' more')]:comma(names);
 const contentLine=d=>{const v=d.view();if(calendarOnly(v))return comma([t('Nur Kalender','Calendar Only'),{day:t('Tag','Day'),week:t('Woche','Week'),month:t('Monat','Month')}[v.range]]);const names=[...(d.show('wall_tasks')?['tasks']:[]),...widgetOrder(d.layout()).filter(id=>widgetVisible(d.all(),id))].map(cardName);return names.length?some(names):t('Nur Uhr und Datum','Clock and date only')};
 const MODES={theme:['Hintergrund wie Alltagshub','Background Like Alltagshub'],calm:['Dezente Fläche','Calm Background'],gradient:['Farbverlauf','Gradient'],plain:['Einfarbig','Plain Colour'],image:['Eigenes Bild','Own Picture']};
 const lookLine=d=>{const b=effectiveBackground(draft,d.profile),a=d.access();return [b.mode==='scene'&&WALL_SCENES.includes(b.scene)?[t('Motiv','Scene'),' ',sceneName(t,b.scene)]:t(...(MODES[b.mode]||MODES.theme)),', ',a.text_scale>100?['Text',' ',a.text_scale+' %']:t('Text normal','normal text')]};
 const after=n=>n===1?t('nach 1 Minute','after 1 minute'):t('nach '+n+' Minuten','after '+n+' minutes');
 const SHOWS={photos:['Fotos','Photos'],video:['Video','Video'],camera:['Kamera','Camera'],website:['Webseite','Website'],clock:['Uhr','Clock']};
 const restLine=d=>{const o=d.options();return [o.idle?[t(...SHOWS[d.experience().mode]),' ',after(o.idle)]:t('Bleibt immer an','Always stays on'),o.night?[', ',t('dunkler ab','dimmer from'),' ',o.night_from]:'']};
 const lockLine=d=>{const a=d.access();return comma([a.privacy==='locked'?t('Öffnet nur mit PIN','Opens with PIN only'):a.kiosk?t('Mit persönlicher PIN','With a personal PIN'):t('Ohne PIN','No PIN'),a.privacy==='discreet'?t('Termine nur als Zeiten','appointments as times only'):a.privacy==='locked'?'':t('Termine sichtbar','appointments visible')])};
 const roomLine=r=>[r.style==='child'?t('Am Bett, Aufstehen ab','By the bed, get up from'):t('Am Bett, der Tag beginnt um','By the bed, the day starts at'),' ',r.wake];

 // ---- saving first, then starting
 const savedHere=id=>!p.settingsDirty?.()&&(!id||(p.data?.preferences?.wall_profiles||[]).some(x=>x.id===id));
 const store=async()=>{if(!p.settingsDirty?.())return true;if(!p.validateSettings?.())return false;return await p.mutate({action:'configure',...p.draft},true)===true};
 const start=async id=>{if(!savedHere(id)&&!await store())return;p.wallProfileId=id;api.start('')};

 // ---- pages
 function listPage(){
  const rooms=Object.entries(s.rooms||{}).map(([id,r])=>[(p.data?.people||[]).find(x=>x.id===id),r]).filter(x=>x[0]);
  const rows=['',...profiles().map(x=>x.id)].map(id=>{const d=displayOf(p,draft,id);return nav(nameOf(id),contentLine(d),()=>go({view:'display',id}),{picture:picture(id,true),key:id||'default',mine:!!id})});
  for(const [person,r] of rooms){const thumb=el(p,'span',null,'wall-setup-thumb is-drawn');thumb.innerHTML=DRAWN.bed.replace('06:30',r.wake);rows.push(nav([t('Zimmer von','Room of'),' ',person.name],roomLine(r),()=>go({view:'room',id:person.id}),{picture:thumb,key:'room-'+person.id}))}
  const add=button(p,t('Neues Display','New Display'),()=>go({view:'new'}),'active wall-setup-main');add.dataset.wallNew='';add.disabled=profiles().length>=12&&!admin;
  const everyone=list(nav(t('Für alle Displays','For All Displays'),t('PIN, Datenschutz und Hilferuf','PIN, Privacy and Call for Help'),()=>go({view:'all'}),{key:'all'}));everyone.classList.add('is-apart');
  return [list(...rows),foot(add),everyone];
 }
 function newPage(){
  const grid=el(p,'div',null,'wall-setup-tiles');grid.setAttribute('role','radiogroup');grid.setAttribute('aria-label',t('Wofür ist es?','What is it for?'));
  // The template with this household's own appointments and tasks. It is only a picture, nothing is added before "Continue".
  const stage=createStage(p,'landscape'),box=el(p,'div',null,'wall-setup-sample');let shown=false;stage.quiet=true;stage.sample=()=>({...draft,wall_profiles:[{id:'sample',name:'',...wallTemplate(s.kind,draft,states)}]});stages.push({stage,id:'sample'});box.append(el(p,'h3',t('So sieht es bei euch aus','This is how it looks for you')),stage);
  const kinds=TEMPLATES.filter(([id])=>id!=='bed'||admin);if(!kinds.some(x=>x[0]===s.kind))s.kind='family';
  const choose=id=>{s.kind=id;for(const n of grid.children){const on=n.dataset.wallTemplate===id;n.setAttribute('aria-checked',String(on));n.tabIndex=on?0:-1}box.hidden=id==='bed';if(shown&&!box.hidden)showStage(stage,'sample')};
  for(const [id,de,en,textDe,textEn] of kinds){const b=button(p,'',()=>choose(id),'wall-setup-tile'),art=el(p,'span',null,'wall-setup-art');art.innerHTML=DRAWN[id];b.append(art,el(p,'strong',t(de,en)),el(p,'small',t(textDe,textEn)));b.dataset.wallTemplate=id;b.setAttribute('role','radio');b.addEventListener('keydown',e=>{const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!step)return;e.preventDefault();e.stopPropagation();const all=[...grid.children],next=all[(all.indexOf(b)+step+all.length)%all.length];choose(next.dataset.wallTemplate);next.focus()});grid.append(b)}
  choose(s.kind);shown=true;
  const next=button(p,t('Weiter','Continue'),()=>{
   if(s.kind==='bed'){go({view:'person'});return}
   if(profiles().length>=12){p.notice=t('Zwölf Displays sind möglich. Entferne zuerst eines.','Twelve displays are possible. Remove one first.');p.render();return}
   if(!Array.isArray(draft.wall_profiles))draft.wall_profiles=[];
   const [,de,en]=TEMPLATES.find(x=>x[0]===s.kind),base=t(de,en),names=profiles().map(x=>x.name);let name=base;for(let n=2;names.includes(name);n++)name=base+' '+n;
   const id=newId();draft.wall_profiles.push({id,name,...wallTemplate(s.kind,draft,states)});p.updateSettingsSavebar?.();go({view:'display',id});
  },'active wall-setup-main');next.dataset.wallNext='';
  const both=el(p,'div',null,'wall-setup-both is-new'),side=el(p,'div',null,'wall-setup-stage');side.append(box,foot(next));both.append(grid,side);
  return [head(t('Wofür ist es?','What is it for?'),()=>go({view:'list'})),both];
 }
 function personPage(){
  const rows=(p.data?.people||[]).map(x=>nav(x.name,s.rooms?.[x.id]?roomLine(s.rooms[x.id]):t('Noch nicht eingerichtet','Not set up yet'),()=>go({view:'room',id:x.id}),{key:'person-'+x.id,mine:true}));
  return [head(t('Für wen ist es?','Who is it for?'),()=>go({view:'new'})),hint(t('Kinder sehen, wann sie aufstehen dürfen. Großeltern sehen Uhr, Termine und Medikamente groß und können Hilfe rufen.','Children see when they may get up. Grandparents see clock, appointments and medicines in large type and can call for help.')),list(...rows)];
 }
 // What the page could show as well. One tap adds it, nothing is switched on without being asked.
 const missing=d=>{
  const off=PAGE_CARDS.map(x=>'wall_'+x).filter(key=>{const id=key.slice(5);return !d.show(key)&&(!WALL_WIDGETS.includes(id)||widgetAvailable(draft,id))&&(id!=='weather'||d.get('wall_weather_entity')||ids('weather').length)});
  if(!off.length)return null;
  const box=el(p,'div',null,'wall-setup-missing'),add=button(p,t('Alles einschalten','Switch All On'),()=>{for(const key of off){if(key==='wall_weather'&&!d.get('wall_weather_entity'))d.set('wall_weather_entity',ids('weather')[0]);d.set(key,true)}again('mode-page')},'secondary');
  add.dataset.wallFill='';box.append(hint([t('Passt noch dazu: ','Would fit as well: '),comma(off.map(key=>t(...WALL_SWITCHES.find(x=>x[0]===key).slice(1,3))))]),add);return box;
 };
 function displayPage(){
  const d=displayOf(p,draft,s.id);if(s.id&&!d.profile)return listPage();
  const arrange=button(p,t('Gestalten','Arrange'),()=>edit(d.id),'active'),run=button(p,t('Hier starten','Start Here'),()=>start(d.id),'secondary');arrange.dataset.wallLive='';run.dataset.wallStart='';
  const item=(text,fn,icon,cls='')=>{const b=button(p,text,fn,cls);b.dataset.menuIcon=icon;return b};
  const copy=()=>{if(!Array.isArray(draft.wall_profiles))draft.wall_profiles=[];if(profiles().length>=12)return;const id=newId(),source=d.profile?structuredClone(d.profile):{...structuredClone(draft.wall_layout||{}),order:widgetOrder(draft.wall_layout),settings:Object.fromEntries(WALL_SWITCHES.map(([key])=>[key,wallSwitch(draft,key)])),people:null,calendars:null,...(draft.wall_weather_entity?{}:{})};if(!d.profile&&draft.wall_weather_entity)source.settings.wall_weather_entity=draft.wall_weather_entity;draft.wall_profiles.push({...source,id,name:(nameOf(d.id)+' 2').slice(0,60)});p.updateSettingsSavebar?.();go({view:'display',id})};
  const menu=rowMenu(p,t('Weitere Aktionen: ','More actions: ')+nameOf(d.id),[
   d.profile&&item(t('Umbenennen','Rename'),async()=>{const name=await p.askDialog(t('Der Name steht in der Auswahl am Display.','The name appears in the choice on the display.'),{title:t('Display umbenennen','Rename Display'),input:true,inputLabel:t('Name','Name'),value:d.profile.name,label:t('Übernehmen','Apply')});if(name?.trim()){d.profile.name=name.trim().slice(0,60);p.updateSettingsSavebar?.();draw()}},'edit'),
   item(t('Kopie anlegen','Make a copy'),copy,'copy'),
   d.profile&&item(t('Display entfernen','Remove Display'),async()=>{if(!await p.confirmDialog(t('Dieses Display entfernen?','Remove this display?')+'\n'+d.profile.name))return;draft.wall_profiles.splice(draft.wall_profiles.indexOf(d.profile),1);p.updateSettingsSavebar?.();go({view:'list'})},'delete','danger')].filter(Boolean));
  const open=page=>()=>go({view:'page',page,id:d.id});
  const needs=d.options().idle&&d.experience().mode==='photos'&&!d.options().photos&&(d.profile?.options?.rest_first||d.options().rest_first)?nav(t('Fotos auswählen','Choose Photos'),t('Noch kein Ordner gewählt','No folder chosen yet'),open('rest'),{key:'photos'}):null;
  const rows=list(needs,nav(t('Inhalt','Content'),contentLine(d),open('content'),{key:'content'}),nav(t('Aussehen','Appearance'),lookLine(d),open('look'),{key:'look'}),nav(t('Ruhe und Nacht','Idle and Night'),restLine(d),open('rest'),{key:'rest'}),nav(t('Eingabe','Typing'),typeName(d.keyboard()),open('typing'),{key:'typing'}),nav(t('Sperre','Lock'),lockLine(d),open('lock'),{key:'lock'}),nav(t('Auf dem Tablet öffnen','Open on the Tablet'),t('QR-Code und Adresse','QR Code and Address'),open('tablet'),{key:'tablet'}));
  const kind=d.kind(),about={page:t('Alles steht auf einer Seite: Uhr und Wetter oben, darunter der Tag von allen.','Everything on one page: clock and weather at the top, everybody\'s day below.'),cards:t('Du ordnest die Karten selbst an und wählst einen Hintergrund.','You arrange the cards yourself and choose a background.'),calendar:t('Ein Kalender füllt den ganzen Bildschirm.','A calendar fills the whole screen.')};
  const view=[choice(t('Das zeigt der Bildschirm','What the screen shows'),'mode',[['page',t('Eine Seite','One Page')],['cards',t('Karten','Cards')],['calendar',t('Nur Kalender','Calendar Only')]],kind,x=>d.setKind(x,s.kept),true),hint(about[kind]),kind==='page'?missing(d):null].filter(Boolean);
  const left=el(p,'div',null,'wall-setup-stage'),right=el(p,'div',null,'wall-setup-rows'),both=el(p,'div',null,'wall-setup-both');left.append(previewBox(d,true),foot(arrange,run));right.append(part('',...view),rows);both.append(left,right);
  return [head(nameOf(d.id),()=>go({view:'list'}),menu),both];
 }
 const pageHead=(d,title)=>{const h=head(title,()=>go({view:'display',id:d.id}));h.querySelector('h2').append(' ',own(el(p,'small',nameOf(d.id))));return h};
 const beside=(d,...nodes)=>{const both=el(p,'div',null,'wall-setup-both is-form'),form=el(p,'div',null,'wall-setup-form');form.append(...nodes.flat().filter(Boolean));both.append(previewBox(d,false),form);return both};
 // A display of its own follows the default again.
 const likeDefault=(d,own,reset)=>d.profile&&own?foot(button(p,t('Wie beim Standard','Same as Default'),()=>{reset();d.done();draw()},'secondary')):null;

 function cardOptions(d,key){
  const o=d.options();
  if(key==='wall_tasks')return sub(select(t('Erledigte Aufgaben','Completed Tasks'),'done',[['line',t('In einer Zeile','In One Line')],['list',t('Alle zeigen','Show All')],['hide',t('Ausblenden','Hide')]],o.done_tasks,v=>d.option('done_tasks',v)),toggle(t('Personen ohne Aufgaben','People without tasks'),'wall_empty_people',d.show('wall_empty_people'),v=>d.set('wall_empty_people',v)));
  if(key==='wall_weather'){const all=ids('weather');return sub(all.length?select(t('Wetter von','Weather from'),'weather',[['',t('Bitte wählen','Please choose')],...all.map(x=>[x,friendly(x)])],d.get('wall_weather_entity')||'',v=>d.set('wall_weather_entity',v)):hint(t('Richte zuerst eine Wetterintegration in Home Assistant ein.','Set up a weather integration in Home Assistant first.')),toggle(t('Vorhersage für vier Tage','Forecast for four days'),'wall_forecast',d.show('wall_forecast'),v=>d.set('wall_forecast',v)))}
  if(key==='wall_timetable')return sub(choice(t('Zeitraum','Range'),'timetable_range',[['day',t('Tag','Day')],['week',t('Woche','Week')]],o.timetable_range,v=>d.option('timetable_range',v)));
  if(key==='wall_waste')return sub(select(t('Abfallkalender','Collection Calendar'),'waste',[['',p.data?.collection?.calendar?t('Wie in den Einstellungen: ','As in the settings: ')+friendly(p.data.collection.calendar):t('Bitte wählen','Please choose')],...ids('calendar').map(x=>[x,friendly(x)])],o.waste,v=>d.option('waste',v)));
  if(key==='wall_note')return sub(input(t('Überschrift','Heading'),'note_title','text',o.note_title,v=>d.option('note_title',v),{maxLength:60,placeholder:t('Notiz','Note')}),input(t('Text','Text'),'note','area',o.note,v=>d.option('note',v),{maxLength:500},t('Alle im Raum können das lesen.','Everybody in the room can read this.')));
  if(key==='wall_countdown'){
   const rows=structuredClone(o.countdowns||[]),keep=()=>d.option('countdowns',rows.filter(x=>x.title.trim()&&/^\d{4}-\d\d-\d\d$/.test(x.date)));
   if(!s.edit||s.edit.id!==d.id)s.edit={id:d.id,rows:rows.length?rows:[{title:'',date:'',yearly:false}]};
   const edit=s.edit.rows,save=()=>d.option('countdowns',edit.filter(x=>x.title.trim()&&/^\d{4}-\d\d-\d\d$/.test(x.date)).map(x=>({title:x.title.trim(),date:x.date,yearly:!!x.yearly})));
   return sub(...edit.map((x,i)=>{const line=el(p,'div',null,'wall-setup-count'),remove=label(button(p,'×',()=>{edit.splice(i,1);if(!edit.length)edit.push({title:'',date:'',yearly:false});save();again('count-add')},'secondary wall-setup-x'),t('Entfernen: ','Remove: ')+(x.title||t('Countdown','Countdown')));line.append(input(t('Was','What'),'count-title-'+i,'text',x.title,v=>{x.title=v;save()},{maxLength:60,placeholder:t('Zum Beispiel Sommerferien','For example summer holidays')}),input(t('Wann','When'),'count-date-'+i,'date',x.date,v=>{x.date=v;save()}),remove,toggle(t('Jedes Jahr wieder','Every year again'),'count-yearly-'+i,x.yearly,v=>{x.yearly=v;save()}));return line}),
    edit.length<6?(()=>{const b=button(p,t('Weiterer Countdown','Another Countdown'),()=>{edit.push({title:'',date:'',yearly:false});again('count-title-'+(edit.length-1))},'secondary wall-setup-more');b.dataset.wallSet='count-add';return b})():null);
  }
  if(key==='wall_devices'){
   const chosen=o.devices||[],left=DEVICE_KINDS.flatMap(ids).filter(x=>!chosen.includes(x)),search=el(p,'input'),found=el(p,'div',null,'wall-setup-found');
   const show=()=>{const words=s.find.toLowerCase().split(/\s+/).filter(Boolean),hits=words.length?left.filter(x=>words.every(w=>(friendly(x)+' '+x).toLowerCase().includes(w))).slice(0,8):[];found.replaceChildren(...hits.map(x=>{const b=button(p,'',()=>{d.option('devices',[...chosen,x]);s.find='';again('devices-find')},'wall-setup-hit');b.append(own(el(p,'strong',friendly(x))),own(el(p,'small',x)));return b}),...(words.length&&!hits.length?[hint(t('Nichts gefunden.','Nothing found.'))]:[]))};
   search.type='search';search.autocomplete='off';search.placeholder=t('Name suchen, zum Beispiel Licht','Search a name, for example light');search.value=s.find;listen(search,'devices-find',()=>{s.find=search.value;show()});show();
   const rows=chosen.map((x,i)=>{const line=el(p,'div',null,'wall-setup-device'),up=label(button(p,'↑',()=>{const n=[...chosen];[n[i-1],n[i]]=[n[i],n[i-1]];d.option('devices',n);again('device-up-'+Math.max(1,i-1))},'secondary wall-setup-x'),t('Nach oben: ','Move up: ')+friendly(x)),remove=label(button(p,'×',()=>{d.option('devices',chosen.filter(y=>y!==x));again('devices-find')},'secondary wall-setup-x'),t('Entfernen: ','Remove: ')+friendly(x));up.disabled=!i;up.dataset.wallSet='device-up-'+i;line.append(own(el(p,'span',friendly(x))),up,remove);return line});
   return sub(...rows,chosen.length<16?field(t('Gerät hinzufügen','Add a Device'),search):null,found,chosen.length?toggle(t('Antippen schaltet','Tap to switch'),'devices_tap',o.devices_tap!==false,v=>d.option('devices_tap',v),{help:t('Lampen, Schalter, Szenen und Skripte. Es gelten die Rechte des Kontos auf dem Tablet.','Lamps, switches, scenes and scripts. The rights of the account on the tablet apply.')}):null);
  }
  return null;
 }
 function contentPage(d){
  const v=d.view(),only=calendarOnly(v),page=d.kind()==='page',out=[];
  const show=key=>{const [,de,en]=WALL_SWITCHES.find(x=>x[0]===key),n=toggle(t(de,en),key,d.show(key),x=>{if(x&&key==='wall_weather'&&!d.get('wall_weather_entity')&&ids('weather').length)d.set('wall_weather_entity',ids('weather')[0]);d.set(key,x)},{redraw:true});n.querySelector('input').dataset.wallShow=key;const more=d.show(key)?cardOptions(d,key):null;return more?[n,more]:[n]};
  if(only){
   out.push(part(t('Kalender','Calendar'),choice(t('Zeitraum','Range'),'range',[['day',t('Tag','Day')],['week',t('Woche','Week')],['month',t('Monat','Month')]],v.range,range=>d.setView({range}),true),v.range!=='month'&&choice(t('Aufteilung','Arrangement'),'group',[['person',t('Nach Personen','By Person')],['together',t('Gemeinsam','Together')]],v.group,group=>d.setView({group})),v.range!=='month'&&toggle(t('Aufgaben der laufenden Woche zeigen','Show tasks of the current week'),'calendar-tasks',v.tasks,x=>d.setView({tasks:x})),hint(t('Welcher Kalender wem gehört, legst du unter Gestalten fest.','Under Arrange you set which calendar belongs to whom.'))));
  }else{
   const missing=WALL_WIDGETS.filter(id=>!widgetAvailable(draft,id));
   out.push(part(t('Karten','Cards'),show('wall_tasks'),...WALL_WIDGETS.filter(id=>widgetAvailable(draft,id)).map(id=>show('wall_'+id)),hint([page?t('Was leer ist, steht klein in der Zeile unten.','What is empty stays small in the line at the bottom.'):t('Größe und Reihenfolge änderst du unter Gestalten.','Size and order are changed under Arrange.'),missing.length?[' ',t('Ausgeschaltete Module: ','Modules switched off: '),comma(missing.map(cardName))]:''])));
   const o=d.options(),cards=['tasks',...WALL_WIDGETS.filter(id=>widgetAvailable(draft,id))],START={morning:{from:'06:00',to:'09:00',cards:['tasks','timetable','calendar','weather']},evening:{from:'18:00',to:'22:00',cards:['tomorrow','timetable','waste','meals']}};
   const times=(key,name,help)=>{const now=o.parts?.[key],set=next=>{const parts={...(d.options().parts||{})};if(next)parts[key]=next;else delete parts[key];if(p.wallPreview)p.wallPreview.part=next?key:'';d.option('parts',parts)};
    return [toggle(name,'part-'+key,!!now,on=>set(on?{...START[key],cards:START[key].cards.filter(x=>cards.includes(x))}:null),{redraw:true,help}),now?sub((()=>{const g=el(p,'div',null,'wall-setup-two');g.append(input(t('Von','From'),key+'-from','time',now.from,x=>x&&set({...now,from:now.from=x}),{required:true}),input(t('Bis','Until'),key+'-to','time',now.to,x=>x&&set({...now,to:now.to=x}),{required:true}));return g})(),el(p,'span',t('In dieser Zeit zeigen','Show during this time'),'wall-setup-label'),chips(name,key+'-card',cards.map(x=>[x,cardName(x)]),x=>now.cards.includes(x),x=>set({...now,cards:now.cards.includes(x)?now.cards.filter(y=>y!==x):[...now.cards,x]}))):null]};
   out.push(part(t('Morgens und abends','Morning and Evening'),...times('morning',t('Morgens andere Karten','Other cards in the morning'),t('Zum Beispiel Stundenplan und Aufgaben vor der Schule','For example timetable and tasks before school')),...times('evening',t('Abends andere Karten','Other cards in the evening'),t('Zum Beispiel ein Blick auf morgen','For example a look at tomorrow')),page&&(o.parts?.morning||o.parts?.evening)?hint(t('In dieser Zeit stehen die Karten einzeln, danach kommt die eine Seite zurück.','During this time the cards stand on their own, afterwards the one page returns.')):null));
  }
  if(!only){
   const o=d.options(),rules=o.home_cards||{},tracked=(p.draft?.people||p.data?.people||[]).filter(x=>String(x.entity||'').startsWith('person.')),cards=['tasks',...WALL_WIDGETS.filter(id=>widgetAvailable(draft,id))],set=(id,who)=>{const next={...(d.options().home_cards||{})};if(who)next[id]=who;else delete next[id];d.option('home_cards',next)};
   const rows=Object.keys(rules).filter(id=>cards.includes(id)).map(id=>{const top=el(p,'div',null,'wall-setup-device');top.append(el(p,'span',cardName(id)),label(button(p,'×',()=>{set(id,null);again('home-card')},'secondary wall-setup-x'),t('Regel entfernen: ','Remove rule: ')+cardName(id)));
    return sub(top,chips(cardName(id),'home-'+id,tracked.map(x=>[x.entity,x.name,true]),x=>rules[id].includes(x),x=>{const who=rules[id].includes(x)?rules[id].filter(y=>y!==x):[...rules[id],x];set(id,who.length?who:null)}))});
   const free=cards.filter(id=>!rules[id]?.length);
   out.push(part(t('Wer zu Hause ist','Who Is Home'),...(tracked.length?[toggle(t('Nur Aufgaben von allen, die da sind','Only tasks of those who are home'),'home_only',o.home_only,v=>d.option('home_only',v),{help:t('Ist niemand da, stehen alle dort.','If nobody is home, everybody is shown.')}),...rows,free.length?picker(t('Karte nur zeigen, wenn jemand da ist','Show a card only when somebody is home'),'home-card',t('Karte wählen','Choose a card'),free.map(id=>[id,cardName(id)]),id=>set(id,tracked.map(x=>x.entity))):null]:[hint(t('Verknüpfe unter Haushaltsmitglieder zuerst Personen mit Home Assistant.','Link people with Home Assistant under Household Members first.'))])));
  }
  if(d.profile){
   const filter=(key,name,everyone,options)=>{const now=d.profile[key],some=Array.isArray(now);return [choice(name,'filter-'+key,[['all',everyone],['some',t('Ausgewählte','Selected')]],some?'some':'all',x=>{d.profile[key]=x==='some'?options.map(y=>y[0]):null;d.done()},true),some?chips(name,key,options,x=>now.includes(x),x=>{d.profile[key]=now.includes(x)?now.filter(y=>y!==x):[...now,x];d.done()}):null]};
   out.push(part(t('Für wen','For Whom'),filter('people',t('Personen','People'),t('Alle','All'),(draft&&p.draft?.people||p.data?.people||[]).slice(0,100).map(x=>[x.id,x.name,true])),!only&&filter('calendars',t('Kalender','Calendars'),t('Wie Startseite','Like the dashboard'),ids('calendar').slice(0,20).map(x=>[x,friendly(x),true]))));
  }
  out.push(part(t('Oben am Rand','At the Top'),...HEADER.flatMap(show)));
  const quick=el(p,'details',null,'wall-setup-fold');quick.open=!!s.quick;quick.addEventListener('toggle',()=>{s.quick=quick.open});quick.append(el(p,'summary',t('Eigene Knöpfe','Your Own Buttons')));api.actions(quick,{config:()=>d.experience(),save:actions=>d.setExperience({actions}),profileId:d.id});out.push(quick);
  return [pageHead(d,t('Inhalt','Content')),beside(d,...out)];
 }
 function lookPage(d){
  const a=d.access(),o=d.options(),l=d.layout(),scene=backgroundPicker(p,t,{value:d.profile?d.profile.background:effectiveBackground(draft,null),fallback:d.profile?effectiveBackground(draft,null):null,change:next=>{if(!d.profile)draft.wall_background=next||{};else if(next)d.profile.background=next;else delete d.profile.background;d.done()}});scene.dataset.wallBackgroundEditor='';
  const access=(key,text,help='')=>toggle(text,key,a[key],v=>d.setAccess(key,v),{help});
  const kind=d.kind(),turns=kind==='page'?hint(t('Mit eigenem Hintergrund zeigt das Display einzelne Karten.','With a background of your own the display shows single cards.')):null;
  return [pageHead(d,t('Aussehen','Appearance')),beside(d,
   part(t('Hintergrund','Background'),turns,scene),
   part(t('Uhr und Schrift','Clock and Text'),slider(t('Größe der Uhr','Clock size'),'clock_size',50,200,10,o.clock_size,' %',v=>d.option('clock_size',v)),slider(t('Textgröße','Text size'),'text_scale',100,160,5,a.text_scale,' %',v=>d.setAccess('text_scale',v)),select(t('Schriftart','Font'),'font',[['system','System'],['sans',t('Gut lesbar','Easy to Read')],['serif',t('Mit Serifen','Serif')],['mono',t('Feste Zeichenbreite','Monospace')]],a.font,v=>d.setAccess('font',v))),
   kind==='page'?null:part(t('Karten','Cards'),choice(t('Aufteilung','Arrangement'),'size',[['columns',t('Nebeneinander','Side by Side')],['stacked',t('Untereinander','Stacked')]],l.size==='stacked'?'stacked':'columns',v=>d.setLayout({size:v==='stacked'?'stacked':'balanced'}),true),l.size==='stacked'?null:choice(t('Schmale Spalte','Narrow column'),'side',[['left',t('Links','Left')],['right',t('Rechts','Right')]],l.side==='left'?'left':'right',v=>d.setLayout({side:v})),l.size==='stacked'?null:slider(t('Breite der schmalen Spalte','Width of the narrow column'),'width',24,60,1,l.width_percent??30,' %',v=>d.setLayout({width_percent:v})),choice(t('Abstände','Spacing'),'density',[['compact',t('Eng','Tight')],['normal','Normal'],['spacious',t('Weit','Wide')]],l.density||'normal',v=>d.setLayout({density:v})),slider(t('Deckkraft vor dem Hintergrund','Opacity in front of the background'),'opacity',70,100,5,a.opacity,' %',v=>d.setAccess('opacity',v))),
   part(t('Beim Abhaken','When Ticking Off'),list(nav(tickName(d.tick(),t),t('Ein kurzer Moment, wenn hier jemand etwas abhakt','A short moment when somebody ticks something off here'),()=>p.openTickSettings({value:d.tick(),still:a.reduced_motion||a.eink,save:value=>{d.setTick(value);again();root.querySelector('[data-wall-open="tick"]')?.focus({preventScroll:true})}}),{key:'tick'}))),
   part(t('Leichter sehen und tippen','Easier to See and Tap'),access('large_targets',t('Große Schaltflächen','Large buttons')),access('contrast',t('Hoher Kontrast','High contrast')),access('patterns',t('Formen und Muster zusätzlich zu Farben','Shapes and patterns in addition to colours')),access('reduced_motion',t('Keine Bewegung','No motion')),access('eink',t('Für E-Ink-Displays','For e-ink displays'),t('Schwarz auf weiß, ohne Bewegung','Black on white, without motion'))),
   likeDefault(d,LOOK_KEYS.some(k=>d.profile?.accessibility?.[k]!==undefined&&d.profile.accessibility[k]!==({...ACCESS_DEFAULTS,...(draft.wall_accessibility||{})})[k])||d.profile?.options?.clock_size!==undefined||!!d.profile?.tick,()=>{delete d.profile.tick;const base={...ACCESS_DEFAULTS,...(draft.wall_accessibility||{})};if(d.profile.accessibility)for(const k of LOOK_KEYS)d.profile.accessibility[k]=base[k];if(d.profile.options)delete d.profile.options.clock_size}))];
 }
 const spell=n=>n<60?n+' '+t('Sekunden','seconds'):n===60?t('1 Minute','1 minute'):n<3600?n/60+' '+t('Minuten','minutes'):t('1 Stunde','1 hour');
 const folderName=id=>{try{return decodeURIComponent(id.split('/').filter(Boolean).at(-1)||'')}catch{return id}};
 function restPage(d){
  if(s.folder)return folderPage(d);
  const o=d.options(),x=d.experience(),idle=[0,1,2,5,10,15,30,60,120];
  const saver=[select(t('Einschalten','Switch on'),'idle',idle.map(n=>[n,n?after(n)[0].toUpperCase()+after(n).slice(1):t('Nie','Never')]),o.idle,v=>d.option('idle',Number(v)),true)];
  if(o.idle){
   saver.push(select(t('Was er zeigt','What it shows'),'saver',[['photos',t('Fotos','Photos')],['clock',t('Nur die Uhr','Clock Only')],['camera',t('Eine Kamera','A Camera')],['video',t('Ein Video','A Video')],['website',t('Eine Webseite','A Website')]],x.mode,mode=>d.setExperience({mode,source:''}),true));
   if(x.mode==='photos'){const b=nav(o.photos?folderName(o.photos):t('Ordner auswählen','Choose a Folder'),o.photos?t('Aus den Medien von Home Assistant','From the Media of Home Assistant'):t('Noch kein Ordner gewählt','No folder chosen yet'),()=>openFolder(d,'photos',o.photos),{key:'folder',mine:!!o.photos});saver.push(list(b),select(t('Nächstes Foto nach','Next photo after'),'photo_seconds',[5,10,20,30,60,300,600,1800,3600].map(n=>[n,spell(n)]),o.photo_seconds,v=>d.option('photo_seconds',Number(v))))}
   if(x.mode==='video')saver.push(list(nav(x.source?folderName(x.source):t('Video auswählen','Choose a Video'),x.source?t('Aus den Medien von Home Assistant','From the Media of Home Assistant'):t('Noch kein Video gewählt','No video chosen yet'),()=>openFolder(d,'video',''),{key:'video',mine:!!x.source})));
   if(x.mode==='camera')saver.push(select(t('Kamera','Camera'),'camera',[['',t('Bitte wählen','Please choose')],...ids('camera').map(id=>[id,friendly(id)])],x.source,source=>d.setExperience({source})));
   if(x.mode==='website')saver.push(input(t('Adresse','Address'),'website','url',x.source,source=>d.setExperience({source}),{placeholder:'https://',maxLength:500},t('Die Seite muss das Einbetten erlauben. Trage keine Zugangsdaten ein.','The site must permit embedding. Do not enter credentials.')));
   if(x.mode==='photos')saver.push(toggle(t('Gleich als Bilderrahmen starten','Start as a picture frame right away'),'rest_first',o.rest_first,v=>d.option('rest_first',v),{help:t('Antippen zeigt das Display.','A tap shows the display.')}));
   const over=[['clock',t('Uhrzeit und Datum','Clock and Date')],['next',t('Nächster Termin','Next Appointment')],['tasks',t('Offene Aufgaben','Open Tasks')],['weather',t('Wetter','Weather')]];
   saver.push(el(p,'span',t('Das steht dabei','Shown with it'),'wall-setup-label'),...over.map(([key,name])=>toggle(name,'overlay-'+key,x.overlays.includes(key),on=>d.setExperience({overlays:on?[...new Set([...d.experience().overlays,key])]:d.experience().overlays.filter(y=>y!==key)}))));
   const places=[['top-left','Oben links','Top left'],['top-center','Oben mittig','Top center'],['top-right','Oben rechts','Top right'],['center-left','Mitte links','Center left'],['center','Mitte','Center'],['center-right','Mitte rechts','Center right'],['bottom-left','Unten links','Bottom left'],['bottom-center','Unten mittig','Bottom center'],['bottom-right','Unten rechts','Bottom right']],grid=el(p,'div',null,'wall-position-grid'),place=el(p,'div',null,'wall-setup-place');grid.setAttribute('role','group');grid.setAttribute('aria-label',t('Wo die Angaben stehen','Where the details appear'));
   for(const [v,de,en] of places){const b=label(button(p,'',()=>{d.setExperience({position:v});for(const n of grid.children)n.setAttribute('aria-pressed',String(n===b))}),t(de,en));b.setAttribute('aria-pressed',String(x.position===v));b.dataset.wallSet='position-'+v;grid.append(b)}
   place.append(el(p,'span',t('Wo die Angaben stehen','Where the details appear'),'wall-setup-label'),grid);saver.push(place);
   if(x.mode!=='clock')saver.push(choice(t('Bild','Picture'),'fit',[['cover',t('Füllt den Bildschirm','Fills the Screen')],['contain',t('Ganz zu sehen','Fully Visible')]],x.fit,fit=>d.setExperience({fit})),slider(t('Bildgröße','Picture size'),'scale',40,100,5,x.scale,' %',scale=>d.setExperience({scale})));
  }
  const night=[toggle(t('Nachts dunkler','Dimmer at night'),'night',o.night,v=>d.option('night',v),{redraw:true})];
  if(o.night){const two=el(p,'div',null,'wall-setup-two');two.append(input(t('Von','From'),'night_from','time',o.night_from,v=>v&&d.option('night_from',v),{required:true}),input(t('Bis','Until'),'night_to','time',o.night_to,v=>v&&d.option('night_to',v),{required:true}));night.push(sub(two,slider(t('So viel dunkler','How much dimmer'),'night_dim',10,90,5,o.night_dim,' %',v=>d.option('night_dim',v))))}
  // ---- movement in front of the display, and pixels that should not stay the same for years
  const sensors=ids('binary_sensor').filter(id=>['motion','occupancy','presence','moving'].includes(states[id]?.attributes?.device_class)),chosen=o.motion||[],free=sensors.filter(id=>!chosen.includes(id));
  const move=[hint(t('Das Display geht an, sobald jemand davor steht.','The display wakes up as soon as somebody stands in front of it.')),...chosen.map(id=>{const line=el(p,'div',null,'wall-setup-device');line.append(own(el(p,'span',friendly(id))),label(button(p,'×',()=>{d.option('motion',chosen.filter(x=>x!==id));again('motion')},'secondary wall-setup-x'),t('Entfernen: ','Remove: ')+friendly(id)));return line}),
   chosen.length<4&&free.length?picker(t('Bewegungsmelder hinzufügen','Add a motion sensor'),'motion',t('Bitte wählen','Please choose'),free.map(id=>[id,friendly(id)]),id=>d.option('motion',[...chosen,id])):!chosen.length?hint(t('In Home Assistant ist noch kein Bewegungsmelder eingerichtet.','No motion sensor is set up in Home Assistant yet.')):null,
   chosen.length?select(t('Ganz schwarz, wenn sich nichts bewegt','All black when nothing moves'),'motion_dark',[0,1,2,5,10,15,30,60,120].map(n=>[n,n?after(n)[0].toUpperCase()+after(n).slice(1):t('Nie','Never')]),o.motion_dark,v=>d.option('motion_dark',Number(v))):null];
  const care=[toggle(t('Vor Einbrennen schützen','Protect against burn-in'),'burn_in',o.burn_in,v=>d.option('burn_in',v),{help:t('Alles wandert alle zwei Minuten ein winziges Stück. Beim Bildschirmschoner wechselt die Uhr ihren Platz.','Everything moves a tiny bit every two minutes. On the screensaver the clock changes its place.')})];
  const mine=['motion','motion_dark','burn_in','idle','photos','photo_seconds','rest_first','night','night_from','night_to','night_dim'],base=draft.wall_experience||{};
  return [pageHead(d,t('Ruhe und Nacht','Idle and Night')),formOnly(part(t('Bildschirmschoner','Screensaver'),...saver),part(t('Bewegung','Movement'),...move),part(t('Nacht','Night'),...night),part(t('Bildschirm schonen','Look After the Screen'),...care),likeDefault(d,mine.some(k=>d.profile?.options?.[k]!==undefined)||!!d.profile?.experience&&d.profile.experience.mode!==(base.mode||'photos'),()=>{for(const k of mine)delete d.profile.options?.[k];if(d.profile.experience)d.profile.experience={...EXPERIENCE,...structuredClone(base),actions:d.profile.experience.actions||[]}}))];
 }
 const formOnly=(...nodes)=>{const n=el(p,'div',null,'wall-setup-form is-alone');n.append(...nodes.flat().filter(Boolean));return n};
 // ---- choosing a folder by tapping instead of typing its address
 function openFolder(d,kind,at){s.folder={kind,path:[],items:null,error:'',count:0};draw();loadFolder('media-source://media_source')}
 async function loadFolder(id){
  const f=s.folder;if(!f)return;f.items=null;f.error='';f.now=id;draw();
  try{const tree=await p.hass.callWS({type:'media_source/browse_media',media_content_id:id});if(s.folder!==f||f.now!==id)return;const all=tree?.children||[],is=(x,kind)=>!x.can_expand&&(x.media_class===kind||new RegExp('^'+kind+'/').test(x.media_content_type||''));f.items=all.filter(x=>x?.can_expand);f.files=all.filter(x=>is(x,f.kind==='video'?'video':'image'));
   // One media folder is the usual case. Then there is nothing to choose on the first level.
   if(!f.path.length&&f.items.length===1&&!f.files.length){f.path.push({id,title:t('Medien','Media')});f.path.push({id:f.items[0].media_content_id,title:f.items[0].title});loadFolder(f.items[0].media_content_id);return}
   if(!f.path.length)f.path.push({id,title:t('Medien','Media')});
  }catch{if(s.folder===f)f.error=t('Die Medien von Home Assistant sind gerade nicht erreichbar.','The media of Home Assistant cannot be reached right now.')}
  if(s.folder===f)draw();
 }
 function folderPage(d){
  const f=s.folder,at=f.path.at(-1),video=f.kind==='video',choose=value=>{if(video)d.setExperience({source:value});else d.option('photos',value);s.folder=null;draw();root.querySelector('[data-wall-open="'+(video?'video':'folder')+'"]')?.focus({preventScroll:true})};
  const back=()=>{if(f.path.length>1&&!(f.path.length===2&&f.only)){f.path.pop();loadFolder(f.path.at(-1).id)}else{s.folder=null;draw()}};
  const out=[head(video?t('Video auswählen','Choose a Video'):t('Ordner auswählen','Choose a Folder'),back)],body=[];
  if(f.path.length>1)body.push(own(el(p,'p',f.path.slice(1).map(x=>x.title).join(' › '),'wall-setup-path')));
  if(f.error)body.push(Object.assign(el(p,'p',f.error,'error'),{role:'alert'}));else if(!f.items)body.push(hint(t('Wird geladen …','Loading …')));
  else{
   const rows=f.items.map(x=>nav(x.title,t('Ordner','Folder'),()=>{f.path.push({id:x.media_content_id,title:x.title});loadFolder(x.media_content_id)},{mine:true}));
   if(video)rows.push(...f.files.slice(0,100).map(x=>nav(x.title,'Video',()=>choose(x.media_content_id),{mine:true})));
   if(rows.length)body.push(list(...rows));
   if(!video){const n=f.files.length,take=button(p,t('Diesen Ordner nehmen','Use This Folder'),()=>choose(at.id),'active wall-setup-main');take.dataset.wallTake='';body.push(hint(n===1?t('1 Foto in diesem Ordner','1 photo in this folder'):n?t(n+' Fotos in diesem Ordner',n+' photos in this folder'):rows.length?t('Hier liegen keine Fotos. Öffne einen Ordner.','There are no photos here. Open a folder.'):t('Hier liegen keine Fotos. Lade welche unter Medien in Home Assistant hoch.','There are no photos here. Upload some under Media in Home Assistant.')),n?foot(take):null)}
   else if(!rows.length)body.push(hint(t('Hier liegt kein Video.','There is no video here.')));
  }
  return [...out,formOnly(...body)];
 }
 function lockPage(d){
  const a=d.access(),locks=a.privacy==='locked'||a.kiosk,quick=toggle(t('Wechsel ohne PIN, wenn jemand keine hat','Switch without a PIN if somebody has none'),'kiosk_quick',a.kiosk_quick,v=>d.setAccess('kiosk_quick',v));
  return [pageHead(d,t('Sperre','Lock')),formOnly(
   part(t('Wer darf was sehen?','Who may see what?'),select(t('Termine und Anzeige','Appointments and display'),'privacy',[['off',t('Alles sichtbar','Everything Visible')],['discreet',t('Termine nur als Zeiten','Appointments as times only')],['locked',t('Erst nach der Wand-PIN','Only After the Wall PIN')]],a.privacy,v=>d.setAccess('privacy',v),true),a.privacy==='locked'?hint(t('Die ganze Anzeige bleibt zu, bis jemand die PIN eingibt. Das ist Sichtschutz und ändert keine Rechte in Home Assistant.','The whole display stays closed until somebody enters the PIN. This is display privacy and changes no rights in Home Assistant.')):null),
   part(t('Wer tippt gerade?','Who is tapping?'),toggle(t('Persönliche Anmeldung','Personal sign-in'),'kiosk',a.kiosk,v=>d.setAccess('kiosk',v),{redraw:true,help:t('Jede Person wählt sich aus und gibt ihre PIN ein.','Each person picks their name and enters their PIN.')}),a.kiosk?sub(quick):null,locks?slider(t('Wieder sperren nach','Lock again after'),'idle_lock',1,30,1,a.idle_lock,' min',v=>d.setAccess('idle_lock',v)):null),
   list(nav(t('PINs festlegen','Set PINs'),t('Gelten für alle Displays','Apply to All Displays'),()=>go({view:'all',from:{view:'page',page:'lock',id:d.id}}),{key:'pins'})),
   likeDefault(d,LOCK_KEYS.some(k=>d.profile?.accessibility?.[k]!==undefined&&d.profile.accessibility[k]!==({...ACCESS_DEFAULTS,...(draft.wall_accessibility||{})})[k]),()=>{const base={...ACCESS_DEFAULTS,...(draft.wall_accessibility||{})};for(const k of LOCK_KEYS)d.profile.accessibility[k]=base[k]}))];
 }
 // ---- onto the tablet
 const codes=new Map();
 function openOn(query,name,ready){
  let url='';try{const u=new URL(p.ownerDocument.defaultView.location.href);url=u.origin+u.pathname+query}catch{}
  const steps=el(p,'ol',null,'wall-setup-steps');for(const x of [t('Melde dich am Tablet bei Home Assistant an.','Sign in to Home Assistant on the tablet.'),t('Scanne den Code mit der Kamera.','Scan the code with the camera.'),t('Fertig. Mit dieser Adresse startet das Display immer von selbst.','Done. With this address the display always starts by itself.')])steps.append(el(p,'li',x));
  if(!ready){const keep=button(p,t('Speichern und weiter','Save and Continue'),async()=>{if(await store())draw()},'active wall-setup-main');keep.dataset.wallKeep='';return [hint(t('Speichere dein Display einmal, dann bekommst du den Code.','Save your display once, then you get the code.')),foot(keep)]}
  const code=el(p,'div',null,'wall-setup-code'),line=el(p,'input'),copy=button(p,t('Adresse kopieren','Copy Address'),async()=>{let ok=false;try{await navigator.clipboard.writeText(url);ok=true}catch{line.select();try{ok=p.ownerDocument.execCommand('copy')}catch{}}said.textContent=ok?t('Adresse kopiert.','Address copied.'):t('Markiere die Adresse und kopiere sie.','Select the address and copy it.')},'secondary wall-setup-main'),said=el(p,'p','','wall-setup-hint');
  copy.dataset.wallCopy='';said.setAttribute('role','status');line.readOnly=true;line.value=url;line.dataset.wallAddress='';own(line);line.addEventListener('focus',()=>line.select());
  // The code may take a moment or not come at all. The address below always works, so nobody is stuck here.
  const show=(...nodes)=>{code.replaceChildren(...nodes);code.toggleAttribute('data-empty',!nodes[0]?.matches?.('img'))},picture=data=>{const image=el(p,'img');image.alt=t('QR-Code für dieses Display','QR Code for This Display');image.src='data:image/png;base64,'+data;return image};
  const load=async(again=false)=>{
   if(codes.has(url)){show(picture(codes.get(url)));return}
   const wait=el(p,'p',t('QR-Code wird geladen …','Loading the QR code …'));wait.setAttribute('role','status');show(wait);if(again){wait.tabIndex=-1;wait.focus({preventScroll:true})}let timer;
   try{
    const r=await Promise.race([p.request('wall',{action:'address_qr',url,token:p.token||''}),new Promise((_,no)=>{timer=setTimeout(()=>no(Error('timeout')),12000)})]);
    if(!/^[A-Za-z0-9+/]+={0,2}$/.test(r?.qr||''))throw Error('empty');codes.set(url,r.qr);if(code.isConnected)show(picture(r.qr));
   }catch{
    if(!code.isConnected)return;const text=el(p,'p',p.platformClient?.isOnline?.()===false?t('Keine Verbindung zu Home Assistant. Der Code kommt, sobald sie wieder da ist.','No connection to Home Assistant. The code comes as soon as it is back.'):t('Der QR-Code konnte nicht geladen werden. Die Adresse unten geht genauso.','The QR code could not be loaded. The address below works just as well.')),retry=button(p,t('Erneut versuchen','Try Again'),()=>load(true),'secondary');
    text.setAttribute('role','alert');retry.dataset.wallCodeRetry='';show(text,retry);if(again)retry.focus({preventScroll:true});
   }finally{clearTimeout(timer)}
  };
  if(admin)void load();else code.remove();
  return [steps,admin?code:null,part('',field(t('Adresse','Address'),line),foot(copy),said),name?hint(t('Tablet ohne Kamera? Tippe dort auf Wandmodus und wähle: ','A tablet without a camera? Tap Wall display there and choose: ')+name):null];
 }
 // ---- how somebody writes on this display. Nothing is guessed from the system, a wrong guess would leave two keyboards or none.
 const typeName=x=>x==='own'?t('Alltagshub-Tastatur','Alltagshub Keyboard'):t('Systemtastatur','System Keyboard');
 function typingPage(d){
  const now=d.keyboard(),test=button(p,t('Eingabe testen','Try Typing'),()=>tryTyping(p,t,d.keyboard()),'secondary');test.dataset.wallTyping='';
  return [pageHead(d,t('Eingabe','Typing')),formOnly(part('',choice(t('Tastatur auf diesem Display','Keyboard on this display'),'keyboard',[['system',typeName('system')],['own',typeName('own')]],now,x=>d.setKeyboard(x),true),
   hint(now==='own'?t('Tippst du in ein Textfeld, erscheinen die Tasten unten auf dem Bildschirm. Eine angeschlossene Tastatur funktioniert weiter.','Tap a text field and the keys appear at the bottom of the screen. A connected keyboard keeps working.'):t('Passt für Tablets und Handys. Erscheint beim Tippen keine Tastatur, zum Beispiel auf einem Raspberry Pi, nimm die Alltagshub-Tastatur.','Fits tablets and phones. If no keyboard appears when you tap, for example on a Raspberry Pi, choose the Alltagshub keyboard.')),
   hint(t('Für Einkauf, Termine und Aufgaben am Display. PIN und Zugangsdaten gibst du weiterhin wie gewohnt ein.','For shopping, appointments and tasks on the display. You enter PINs and login details as before.')),foot(test)),
   likeDefault(d,!!d.profile?.keyboard,()=>{delete d.profile.keyboard}))];
 }
 function tabletPage(d){return [pageHead(d,t('Auf dem Tablet öffnen','Open on the Tablet')),formOnly(...openOn('?wall=1'+(d.id?'&wall_profile='+encodeURIComponent(d.id):''),nameOf(d.id),savedHere(d.id)))]}
 function roomPage(){
  const person=(p.data?.people||[]).find(x=>x.id===s.id);if(!person)return listPage();
  const room=s.rooms?.[person.id],tablet=s.page==='tablet',title=[t('Zimmer von','Room of'),' ',person.name];
  if(tablet)return [head(t('Auf dem Tablet öffnen','Open on the Tablet'),()=>go({view:'room',id:person.id,page:''})),formOnly(...openOn('?wall=1&wall_room='+encodeURIComponent(person.id),'',true))];
  const body=el(p,'div',null,'wall-setup-form is-alone');body.dataset.roomSettings='';
  if(room){const run=button(p,t('Hier starten','Start Here'),()=>api.start(person.id),'active');run.dataset.wallStart='';body.append(foot(run,button(p,t('QR-Code zeigen','Show QR Code'),()=>go({view:'room',id:person.id,page:'tablet'}),'secondary')))}
  api.rooms(body,{person:person.id,done:()=>go({view:'list'}),changed:rooms=>{const had=!!s.rooms?.[person.id];s.rooms=rooms;if(had!==!!rooms?.[person.id])draw()}});
  return [head(title,()=>go(s.rooms?.[person.id]?{view:'list'}:{view:'person'})),body];
 }
 function allPage(){
  const back=s.from||{view:'list'},pin=el(p,'div',null,'wall-setup-pin'),code=el(p,'input'),status=el(p,'small',null,'wall-setup-hint'),save=button(p,t('PIN speichern','Save PIN'),()=>{},'active'),clear=button(p,t('PIN entfernen','Remove PIN'),()=>{},'secondary');
  code.type='password';code.inputMode='numeric';code.pattern='[0-9]*';code.maxLength=8;code.autocomplete='off';code.placeholder=t('4 bis 8 Ziffern','4 to 8 digits');code.dataset.wallPin='';save.dataset.wallPinSave='';clear.dataset.wallPinClear='';status.dataset.wallPinStatus='';
  for(const type of ['input','change'])code.addEventListener(type,e=>e.stopPropagation());pin.append(field(t('Neue PIN','New PIN'),code),foot(save,clear));
  const out=[part(t('Kindersperre','Child Lock'),hint(t('Mit PIN verlässt niemand aus Versehen das Wanddisplay.','With a PIN nobody leaves the wall display by accident.')),status,pin)];
  if(profiles().length)out.push(part(t('Am Display','On the Display'),toggle(t('Zwischen den Displays wechseln','Switch between the displays'),'switch',draft.wall_profile_switch!==false,v=>{draft.wall_profile_switch=v;p.updateSettingsSavebar?.()},{help:t('Zeigt oben eine Auswahl.','Shows a choice at the top.')})));
  if(admin){const people=part(t('Persönliche PINs','Personal PINs'),hint(t('Damit weiß das Display, wer gerade eine Aufgabe abhakt. Rechte in Home Assistant ändern sich nicht.','This tells the display who is ticking off a task. Rights in Home Assistant do not change.')));people.dataset.wallKioskAdmin='';
   const rows=list();for(const person of p.data?.people||[]){const open=s.press===person.id,line=el(p,'div',null,'wall-setup-person'),b=button(p,t('PIN ändern','Change PIN'),()=>{s.press=open?'':person.id;again('pin-'+person.id);root.querySelector('[data-wall-personal]')?.focus({preventScroll:true})},'secondary');label(b,t('PIN ändern: ','Change PIN: ')+person.name);b.dataset.wallSet='pin-'+person.id;b.hidden=open;line.append(own(el(p,'strong',person.name)),b);
    if(open){const field2=el(p,'input'),said=el(p,'small','','wall-setup-hint');said.setAttribute('role','status');Object.assign(field2,{type:'password',inputMode:'numeric',maxLength:8,autocomplete:'off',placeholder:t('4 bis 8 Ziffern','4 to 8 digits')});field2.dataset.wallPersonal='';for(const type of ['input','change'])field2.addEventListener(type,e=>e.stopPropagation());
     const put=async pinValue=>{if(p.settingsDirty?.()){said.textContent=t('Speichere zuerst die Einstellungen.','Save the settings first.');return}try{await p.request('wall',{action:'kiosk_pin_set',person:person.id,pin:pinValue,token:p.token||''});field2.value='';s.press='';p.notice=pinValue?t('PIN gespeichert.','PIN saved.'):t('PIN entfernt.','PIN removed.');p.load?.(true);p.render()}catch{said.textContent=t('Die PIN konnte nicht gespeichert werden.','The PIN could not be saved.')}};
     line.append(field(t('Neue PIN','New PIN'),field2),said,foot(button(p,t('Speichern','Save'),()=>{if(!/^\d{4,8}$/.test(field2.value)){said.textContent=t('Bitte 4 bis 8 Ziffern eingeben.','Please enter 4 to 8 digits.');return}put(field2.value)},'active'),button(p,t('Entfernen','Remove'),async()=>{if(await p.confirmDialog(t('Persönliche PIN entfernen?','Remove personal PIN?')+'\n'+person.name))put('')},'secondary'),button(p,t('Abbrechen','Cancel'),()=>{s.press='';again('pin-'+person.id)},'secondary')))}
    rows.append(line)}
   people.append(rows);const fold=el(p,'details',null,'wall-setup-fold');fold.append(el(p,'summary',t('Letzte Aktionen am Display','Recent Actions on the Display')));api.audit(fold);people.append(fold);out.push(people);
   const help=el(p,'section',null,'wall-setup-part');api.rooms(help,{alarm:true,changed:rooms=>{s.rooms=rooms}});out.push(help)}
  return [head(t('Für alle Displays','For All Displays'),()=>go(back)),formOnly(...out)];
 }
 function draw(){
  if(!root.isConnected&&places.get(p)?.root!==root)return;
  stages=[];const at=s.view==='page'?s.page:s.view,part=p.wallPreview?.part||'';root.dataset.wallAt=at;
  const d=()=>displayOf(p,draft,s.id);if(s.view==='page'&&s.id&&!d().profile)s.view='list';
  p.wallPreview={draft,profileId:s.view==='page'||s.view==='display'?s.id:'',part:s.view==='page'&&s.page==='content'?part:'',refresh};
  const pages={content:contentPage,look:lookPage,rest:restPage,lock:lockPage,typing:typingPage,tablet:tabletPage};
  root.replaceChildren(...(s.view==='page'?pages[s.page](d()):{list:listPage,new:newPage,person:personPage,display:displayPage,room:roomPage,all:allPage}[s.view]()).filter(Boolean));
  if(s.view==='all')api.pin(root);visible();
 }
 s.root=root;s.draw=draw;draw();
 if(admin&&!s.rooms)api.loadRooms().then(rooms=>{s.rooms=rooms||{};if(root.isConnected&&['list','person'].includes(s.view))again()}).catch(()=>{s.rooms={}});
}

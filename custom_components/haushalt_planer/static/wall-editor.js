// Live editor for the wall display. It shows the real wall with the unsaved settings and lets
// you arrange it directly: drag a card, use the arrow keys or the buttons next to it.
// Nothing is stored here. Every change lands in the settings draft and is saved from there.
import {el,button,WALL_SWITCHES,WALL_WIDGETS,WALL_WIDGET_LABELS,widgetAvailable,widgetOrder,widgetVisible,widgetZone,wallSwitch} from './wall-widgets.js?v=0.92.1-beta.5';
import {calendarOnly,calendarOwners,calendarView} from './wall-calendar.js?v=0.92.1-beta.5';
import {OWN_WIDTH,viewKind} from './wall-household.js?v=0.92.1-beta.5';
import {backgroundPicker,effectiveBackground} from './wall-background.js?v=0.92.1-beta.5';

const DEVICES={landscape:[1280,800],portrait:[800,1280]};
const SIZES=['compact','normal','large'];
export const LAYOUT_KEYS=['order','size','width_percent','card_sizes','density','zones','side'];

// ---- the scaled picture ----------------------------------------------------
export function createStage(p,device){
 const stage=el(p,'div',null,'wall-stage'),scaler=el(p,'div',null,'wall-stage-scale');stage.append(scaler);
 const resize=()=>{
  const [width,height]=DEVICES[stage.dataset.device],scale=stage.clientWidth/width;if(!scale)return;
  stage.style.setProperty('--wall-stage-scale',String(scale));stage.style.setProperty('--wall-vw',width/100+'px');stage.scale=scale;
  stage.style.setProperty('--wall-stage-width',width+'px');stage.style.setProperty('--wall-stage-height',height+'px');stage.onscale?.();
 };
 stage.setDevice=name=>{stage.dataset.device=name;stage.style.aspectRatio=DEVICES[name].join(' / ');stage.style.setProperty('--wall-stage-ratio',String(DEVICES[name][0]/DEVICES[name][1]));resize()};
 stage.show=root=>{scaler.replaceChildren(root);resize()};
 stage.setDevice(device);
 const View=p.ownerDocument.defaultView;if(View?.ResizeObserver)new View.ResizeObserver(resize).observe(stage);
 return stage;
}

// ---- the editor -------------------------------------------------------------
export function openWallEditor(p,t,api,{draft,profileId}){
 const doc=p.ownerDocument,dialog=el(p,'dialog',null,'wall-editor');
 if(p.activeDialog||typeof dialog.showModal!=='function')return;
 const profile=(draft.wall_profiles||[]).find(x=>x.id===profileId)||null,previous=p.shadowRoot.activeElement;
 const label=id=>id==='tasks'?t('Aufgaben','Tasks'):t(...WALL_WIDGET_LABELS[id]);
 const layout=()=>profile||draft.wall_layout||{};
 const effective=()=>({...draft,...(profile?.settings||{})});
 const kind=()=>viewKind(layout(),effectiveBackground(draft,profile).mode,calendarOnly(calendarView(draft,profile)));
 const undo=[];let selected='',drag=null;

 // Changes go to the profile or to the standard display, never to the stored settings.
 const capture=()=>JSON.stringify(profile?Object.fromEntries([...LAYOUT_KEYS,'settings','background','calendar_view'].map(k=>[k,profile[k]])):{wall_layout:draft.wall_layout,wall_background:draft.wall_background,wall_calendar_view:draft.wall_calendar_view,switches:Object.fromEntries([...WALL_SWITCHES.map(x=>x[0]),'wall_weather_entity'].map(k=>[k,draft[k]]))});
 const assign=(target,keys,values)=>{for(const key of keys)if(values[key]===undefined)delete target[key];else target[key]=values[key]};
 const change=(fn,message)=>{
  const before=capture();
  if(!profile&&!draft.wall_layout)draft.wall_layout={};
  fn(profile||draft.wall_layout,profile?(profile.settings||(profile.settings={})):draft);
  if(capture()===before)return;
  undo.push(before);if(undo.length>50)undo.shift();
  render();if(message)status.textContent=message;p.updateSettingsSavebar?.();
 };
 const restore=raw=>{
  const old=JSON.parse(raw);
  if(profile)assign(profile,[...LAYOUT_KEYS,'settings','background','calendar_view'],old);
  else{assign(draft,['wall_layout','wall_background','wall_calendar_view'],old);assign(draft,[...WALL_SWITCHES.map(x=>x[0]),'wall_weather_entity'],old.switches)}
  makeScene();render();status.textContent=t('Letzte Änderung zurückgenommen.','Last change undone.');p.updateSettingsSavebar?.();
 };
 const shown=zone=>widgetOrder(layout()).filter(id=>widgetVisible(effective(),id)&&widgetZone(layout(),id)===zone);
 const clearLayout=target=>{for(const key of LAYOUT_KEYS)delete target[key];if(profile)Object.assign(target,{order:[...WALL_WIDGETS],size:'balanced',width_percent:null,card_sizes:{},density:'normal'})};
 // Put a widget in front of another one, or at the end of the area when there is none.
 const place=(id,zone,before)=>change(target=>{
  const order=widgetOrder(target).filter(x=>x!==id),last=shown(zone).filter(x=>x!==id).at(-1),at=before?order.indexOf(before):last?order.indexOf(last)+1:order.length;
  order.splice(at,0,id);target.order=order;
  if(widgetZone(target,id)!==zone)target.zones={...(target.zones||{}),[id]:zone};
 },label(id)+': '+(zone==='main'?t('Hauptbereich','main area'):t('Seitenspalte','side column')));
 const step=(id,delta)=>{const zone=widgetZone(layout(),id),rows=shown(zone),at=rows.indexOf(id),to=at+delta;if(at<0||to<0||to>=rows.length)return;place(id,zone,delta<0?rows[to]:rows[to+1])};
 const flip=()=>change(target=>{target.side=target.side==='left'?'right':'left'},t('Seiten getauscht.','Sides swapped.'));
 const resizeCard=(id,delta)=>{const now=layout().card_sizes?.[id]||'normal',next=SIZES[SIZES.indexOf(now)+delta];if(next)change(target=>{target.card_sizes={...(target.card_sizes||{}),[id]:next}})};
 // Unused height of an area, so a new card starts where there is room for it.
 const room=name=>{const node=stage.querySelector('.wall-'+name);return node?Math.max(0,node.clientHeight-[...node.children].reduce((sum,n)=>sum+n.offsetHeight,0)):0};
 const toggle=(key,value)=>change((target,settings)=>{
  settings[key]=value;
  const id=key.slice(5);if(value&&kind()!=='page'&&WALL_WIDGETS.includes(id)&&!target.zones?.[id]&&stage.dataset.device==='landscape'&&room('main')>room('side')+120)target.zones={...(target.zones||{}),[id]:'main'};
  if(key==='wall_weather'&&value&&!effective().wall_weather_entity){const ids=Object.keys(p.hass?.states||{}).filter(id=>id.startsWith('weather.'));if(ids.length)settings.wall_weather_entity=ids.sort()[0]}
 });
 const hide=id=>{selected='';toggle('wall_'+id,false);status.textContent=label(id)+' '+t('ausgeblendet.','hidden.')};

 // ---- frame
 const head=el(p,'div',null,'wall-editor-head'),title=el(p,'div',null,'wall-editor-title'),heading=el(p,'h2',t('Wanddisplay gestalten','Arrange Wall Display'));heading.id='wall-editor-title';
 title.append(heading,el(p,'small',profile?profile.name:t('Standard für alle Geräte','Default for all devices')));
 const device=el(p,'div',null,'segmented');device.setAttribute('role','group');device.setAttribute('aria-label',t('Bildschirm','Screen'));
 for(const [id,de,en] of [['landscape','Querformat','Landscape'],['portrait','Hochformat','Portrait']]){const b=button(p,t(de,en),()=>{stage.setDevice(id);render()});b.dataset.wallDevice=id;device.append(b)}
 const back=button(p,t('Rückgängig','Undo'),()=>{if(undo.length)restore(undo.pop())},'secondary');back.dataset.wallUndo='';
 const done=button(p,t('Fertig','Done'),()=>finish(),'active');done.dataset.wallDone='';
 const tools=el(p,'div',null,'wall-editor-tools');tools.append(device,back);head.append(title,tools,done);
 const stage=createStage(p,'landscape'),canvas=el(p,'div',null,'wall-editor-canvas'),panel=el(p,'div',null,'wall-editor-panel'),status=el(p,'p',null,'wall-editor-status');
 status.setAttribute('role','status');canvas.append(stage);
 const work=el(p,'div',null,'wall-editor-work');work.append(canvas,panel);dialog.append(head,work,status);
 dialog.setAttribute('aria-labelledby','wall-editor-title');

 // ---- cards on the picture
 const items=()=>[...stage.querySelectorAll('[data-wall-item]')];
 const select=(id,focus=false)=>{selected=id;for(const node of items())node.setAttribute('aria-pressed',String(node.dataset.wallItem===id));renderPanel();panel.scrollTop=0;reveal();if(focus)items().find(n=>n.dataset.wallItem===id)?.focus({preventScroll:true})};
 // Cards below the fold of a full column scroll into the picture, without moving the dialog.
 const reveal=()=>{const node=items().find(n=>n.dataset.wallItem===selected),area=node?.closest(stage.dataset.device==='portrait'||layout().size==='stacked'?'.wall-body':'.wall-side,.wall-main');if(!node||!area)return;const a=node.getBoundingClientRect(),b=area.getBoundingClientRect(),s=stage.scale||1;if(a.bottom>b.bottom)area.scrollTop+=(Math.min(a.bottom-b.bottom,a.top-b.top))/s;else if(a.top<b.top)area.scrollTop-=(b.top-a.top)/s};
 const keys=(event,id)=>{
  const tasks=id==='tasks',zone=tasks?'':widgetZone(layout(),id);
  const action={Enter:()=>select(id),' ':()=>select(id),ArrowUp:()=>!tasks&&step(id,-1),ArrowDown:()=>!tasks&&step(id,1),
   ArrowLeft:()=>across(-1),ArrowRight:()=>across(1),'+':()=>!tasks&&resizeCard(id,1),'-':()=>!tasks&&resizeCard(id,-1),Delete:()=>hide(id),Backspace:()=>hide(id)}[event.key];
  // Left and right mean what you see: the side column can be on either side.
  function across(direction){const sideLeft=layout().side==='left',target=(direction<0)===sideLeft?'side':'main';if(tasks){if(target==='side')flip()}else if(zone!==target)place(id,target)}
  if(!action)return;event.preventDefault();event.stopPropagation();action();
  if(event.key!=='Delete'&&event.key!=='Backspace')select(id,true);
 };
 const areaAt=(x,y)=>{
  const inside=node=>{const r=node?.getBoundingClientRect();return r&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom};
  const side=stage.querySelector('.wall-side');if(inside(side))return {zone:'side',node:side};
  const main=stage.querySelector('.wall-main');return inside(main)?{zone:'main',node:stage.querySelector('.wall-main-widgets')}:null;
 };
 const beforeAt=(area,x,y,id)=>[...area.node.children].filter(n=>n.dataset.wallItem&&n.dataset.wallItem!==id).find(n=>{const r=n.getBoundingClientRect();return y<r.top||y<=r.bottom&&(area.zone==='main'?x<(r.left+r.right)/2:y<(r.top+r.bottom)/2)})||null;
 const startDrag=(event,node,id)=>{
  if(event.button)return;
  const begin={x:event.clientX,y:event.clientY},marker=el(p,'div',null,'wall-drop-marker');drag={moved:false};
  try{node.setPointerCapture(event.pointerId)}catch{}
  const move=e=>{
   const dx=e.clientX-begin.x,dy=e.clientY-begin.y;
   if(!drag.moved&&Math.hypot(dx,dy)<6)return;
   drag.moved=true;e.preventDefault();node.classList.add('is-dragged');node.style.transform='translate('+dx/stage.scale+'px,'+dy/stage.scale+'px)';
   const area=areaAt(e.clientX,e.clientY);drag.area=area;
   for(const n of stage.querySelectorAll('.is-drop-target'))n.classList.remove('is-drop-target');
   if(!area){marker.remove();return}
   if(id==='tasks'){if(area.zone==='side')area.node.classList.add('is-drop-target');return}
   const scroller=area.node.closest('.wall-side,.wall-main'),r=scroller.getBoundingClientRect();if(e.clientY<r.top+24)scroller.scrollTop-=12;else if(e.clientY>r.bottom-24)scroller.scrollTop+=12;
   drag.before=beforeAt(area,e.clientX,e.clientY,id);area.node.insertBefore(marker,drag.before);area.node.classList.add('is-drop-target');
  };
  const end=e=>{
   node.removeEventListener('pointermove',move);node.removeEventListener('pointerup',end);node.removeEventListener('pointercancel',end);marker.remove();
   const result=drag;drag=null;node.classList.remove('is-dragged');node.style.transform='';for(const n of stage.querySelectorAll('.is-drop-target'))n.classList.remove('is-drop-target');
   if(result.moved&&e.type==='pointerup'&&result.area){
    selected=id;
    if(id==='tasks'){if(result.area.zone==='side')flip()}else place(id,result.area.zone,result.before?.dataset.wallItem||'');
   }
   if(pending){pending=false;render()}
   select(id,true);
  };
  node.addEventListener('pointermove',move);node.addEventListener('pointerup',end);node.addEventListener('pointercancel',end);
 };
 const makeItem=(node,id)=>{
  node.dataset.wallItem=id;node.tabIndex=0;node.setAttribute('role','button');node.setAttribute('aria-pressed',String(selected===id));
  node.setAttribute('aria-label',label(id));node.setAttribute('aria-describedby','wall-editor-help');for(const child of node.children)child.inert=true;
  node.addEventListener('pointerdown',e=>startDrag(e,node,id));node.addEventListener('keydown',e=>keys(e,id));node.addEventListener('dragstart',e=>e.preventDefault());
 };
 const divider=el(p,'div',null,'wall-edit-divider');divider.tabIndex=0;divider.setAttribute('role','separator');divider.setAttribute('aria-orientation','vertical');divider.setAttribute('aria-label',t('Breite der Seitenspalte','Side column width'));divider.setAttribute('aria-valuemin','24');divider.setAttribute('aria-valuemax','60');
 const share=()=>{const body=stage.querySelector('.wall-body'),side=stage.querySelector('.wall-side');return Math.round(side.getBoundingClientRect().width/body.getBoundingClientRect().width*100)};
 const setWidth=value=>change(target=>{target.width_percent=Math.min(60,Math.max(24,Math.round(value)));if(target.size==='stacked')target.size='balanced'});
 divider.addEventListener('keydown',e=>{const delta={ArrowLeft:-1,ArrowRight:1}[e.key];if(!delta)return;e.preventDefault();e.stopPropagation();setWidth((layout().width_percent??share())+delta*2*(layout().side==='left'?1:-1));divider.focus({preventScroll:true})});
 divider.addEventListener('pointerdown',event=>{
  event.preventDefault();event.stopPropagation();const body=stage.querySelector('.wall-body'),box=body.getBoundingClientRect(),left=layout().side==='left';let value=null;drag={moved:true};
  try{divider.setPointerCapture(event.pointerId)}catch{}
  const move=e=>{value=Math.min(60,Math.max(24,Math.round((left?e.clientX-box.left:box.right-e.clientX)/box.width*100)));const column='minmax(200px,'+value+'%)';body.style.setProperty('--wall-columns',left?column+' minmax(0,1fr)':'minmax(0,1fr) '+column);positionDivider()};
  const end=()=>{divider.removeEventListener('pointermove',move);divider.removeEventListener('pointerup',end);divider.removeEventListener('pointercancel',end);drag=null;if(value!==null)setWidth(value);else render()};
  divider.addEventListener('pointermove',move);divider.addEventListener('pointerup',end);divider.addEventListener('pointercancel',end);
 });
 const positionDivider=()=>{
  const root=stage.querySelector('.wall'),side=stage.querySelector('.wall-side'),main=stage.querySelector('.wall-main');if(!root||!side||!main)return;
  const a=side.getBoundingClientRect(),b=main.getBoundingClientRect(),o=root.getBoundingClientRect(),s=stage.scale||1;
  divider.hidden=layout().size==='stacked'||stage.dataset.device==='portrait';
  const x=layout().side==='left'?(a.right+b.left)/2:(b.right+a.left)/2;
  Object.assign(divider.style,{left:(x-o.left)/s+'px',top:(a.top-o.top)/s+'px',height:a.height/s+'px'});divider.setAttribute('aria-valuenow',String(share()));
 };

 // ---- controls beside the picture
 const row=(name,...nodes)=>{const box=el(p,'div',null,'wall-editor-row');box.append(el(p,'span',name),...nodes);return box};
 const choice=(name,options,current,onPick)=>{const group=el(p,'div',null,'segmented');group.setAttribute('role','group');group.setAttribute('aria-label',name);for(const [value,text] of options){const b=button(p,text,()=>onPick(value));b.setAttribute('aria-pressed',String(value===current));b.classList.toggle('active',value===current);b.dataset.wallChoice=value;group.append(b)}return row(name,group)};
 const setSwitch=(key,text)=>{const line=el(p,'label',null,'checkline setting-switch'),input=el(p,'input');input.type='checkbox';input.setAttribute('role','switch');input.checked=wallSwitch(effective(),key)===true;input.dataset.wallShow=key;input.addEventListener('change',()=>{if(input.checked&&key.startsWith('wall_')&&WALL_WIDGETS.includes(key.slice(5)))selected=key.slice(5);toggle(key,input.checked);panel.querySelector('[data-wall-show="'+key+'"]')?.focus({preventScroll:true})});line.append(el(p,'span',text),input);return line};
 const inspector=()=>{
  const box=el(p,'section',null,'wall-editor-selected');
  if(selected!=='tasks'&&!(selected&&widgetVisible(effective(),selected)))selected=selected==='tasks'&&wallSwitch(effective(),'wall_tasks')?'tasks':'';
  if(selected==='tasks'&&!wallSwitch(effective(),'wall_tasks'))selected='';
  const help=el(p,'p',selected?'':t('Ziehe eine Karte an ihren Platz oder tippe sie an, um sie anzupassen.','Drag a card to its place, or tap it to adjust it.'));
  if(!selected){box.append(help);return box}
  const id=selected;box.append(el(p,'h3',label(id)));
  const actions=el(p,'div',null,'wall-editor-actions');
  if(id==='tasks'){
   box.append(setSwitch('wall_empty_people',t('Personen ohne Aufgaben','People without tasks')));
   actions.append(button(p,t('Seite tauschen','Swap Sides'),()=>{flip();select(id)},'secondary'));
  }else{
   const zone=widgetZone(layout(),id),rows=shown(zone),at=rows.indexOf(id);
   box.append(choice(t('Größe','Size'),[['compact',t('Klein','Small')],['normal','Normal'],['large',t('Groß','Large')]],layout().card_sizes?.[id]||'normal',value=>change(target=>{target.card_sizes={...(target.card_sizes||{}),[id]:value}})),
    choice(t('Bereich','Area'),[['main',t('Hauptbereich','Main Area')],['side',t('Seitenspalte','Side Column')]],zone,value=>{if(value!==zone)place(id,value)}));
   if(id==='weather'){
    const field=el(p,'label',t('Wetterentität','Weather entity'),'settings-field'),pick=el(p,'select'),ids=Object.keys(p.hass?.states||{}).filter(x=>x.startsWith('weather.')).sort();
    for(const [value,name] of [['',t('Entität auswählen','Choose entity')],...ids.map(x=>[x,p.hass.states[x]?.attributes?.friendly_name||x])]){const o=el(p,'option',name);o.value=value;pick.append(o)}
    pick.value=effective().wall_weather_entity||'';pick.addEventListener('change',()=>change((_,settings)=>{settings.wall_weather_entity=pick.value}));field.append(pick);
    box.append(field,setSwitch('wall_forecast',t('Wettervorhersage','Weather Forecast')));
   }
   const up=button(p,t('Nach oben','Move Up'),()=>step(id,-1),'secondary'),down=button(p,t('Nach unten','Move Down'),()=>step(id,1),'secondary');up.disabled=at<=0;down.disabled=at>=rows.length-1;actions.append(up,down);
  }
  actions.append(button(p,t('Ausblenden','Hide'),()=>hide(id),'secondary'));box.append(actions);return box;
 };
 // Built once, so a running upload survives changes to the cards.
 const scene=el(p,'section');
 const makeScene=()=>scene.replaceChildren(el(p,'h3',t('Hintergrund','Background')),backgroundPicker(p,t,{value:profile?profile.background:effectiveBackground(draft,null),fallback:profile?effectiveBackground(draft,null):null,change:next=>change(target=>{if(!profile)draft.wall_background=next||{};else if(next)target.background=next;else delete target.background})}));
 makeScene();
 // ---- cards or only the calendar
 const view=()=>calendarView(draft,profile),setView=(values,message)=>change(target=>{
  if(profile)target.calendar_view={...view(),...values};else draft.wall_calendar_view={...(draft.wall_calendar_view||{}),...view(),...values};
 },message);
 const setKind=next=>{
  if(next===kind())return;selected='';
  change(target=>{
   const mode=next==='calendar'?'calendar':'cards';if(view().mode!==mode){if(profile)target.calendar_view={...view(),mode};else draft.wall_calendar_view={...(draft.wall_calendar_view||{}),...view(),mode}}
   if(next==='page'){clearLayout(target);if(effectiveBackground(draft,profile).mode!=='theme'){if(profile)target.background={mode:'theme'};else draft.wall_background={mode:'theme'}}}
   if(next==='cards'&&kind()==='page')target.width_percent=OWN_WIDTH;
  });makeScene();render();panel.querySelector('[data-wall-choice="'+next+'"]')?.focus({preventScroll:true});
 };
 const viewSection=()=>{
  const box=el(p,'section'),now=view(),only=calendarOnly(now),shows=kind();
  box.append(el(p,'h3',t('Ansicht','View')),choice(t('Das zeigt der Bildschirm','What the screen shows'),[['page',t('Eine Seite','One Page')],['cards',t('Karten','Cards')],['calendar',t('Nur Kalender','Calendar Only')]],shows,setKind));
  if(shows==='page')box.append(el(p,'p',t('Auf der einen Seite hat alles seinen festen Platz. Zum Verschieben wähle „Karten“.','On the one page everything has its fixed place. To move things, choose “Cards”.')));
  if(!only)return box;
  box.append(choice(t('Zeitraum','Range'),[['day',t('Tag','Day')],['week',t('Woche','Week')],['month',t('Monat','Month')]],now.range,range=>setView({range})));
  if(now.range!=='month')box.append(choice(t('Aufteilung','Arrangement'),[['person',t('Nach Personen','By Person')],['together',t('Gemeinsam','Together')]],now.group,group=>setView({group})));
  const line=el(p,'label',null,'checkline setting-switch'),input=el(p,'input');input.type='checkbox';input.setAttribute('role','switch');input.checked=now.tasks;input.dataset.wallCalendarTasks='';input.addEventListener('change',()=>{setView({tasks:input.checked});panel.querySelector('[data-wall-calendar-tasks]')?.focus({preventScroll:true})});line.append(el(p,'span',t('Aufgaben der laufenden Woche zeigen','Show tasks of the current week')),input);if(now.range!=='month')box.append(line);
  // One choice per calendar: leave it out, show it for everyone or give it to a person.
  const all=Object.keys(p.hass?.states||{}).filter(id=>id.startsWith('calendar.')).sort(),people=p.data?.people||[],owners=calendarOwners(p,now,api.calendars());
  box.append(el(p,'h3',t('Wem gehört welcher Kalender?','Whose calendar is it?')));
  if(!all.length)box.append(el(p,'p',t('In Home Assistant ist noch kein Kalender eingerichtet.','No calendar is set up in Home Assistant yet.')));
  for(const id of all){
   const field=el(p,'label',p.hass.states[id]?.attributes?.friendly_name||id,'settings-field'),pick=el(p,'select');pick.dataset.wallCalendarOwner=id;
   for(const [value,name] of [['-',t('Nicht anzeigen','Do not show')],['',t('Alle','Everyone')],...people.map(x=>[x.id,x.name])]){const o=el(p,'option',name);o.value=value;pick.append(o)}
   pick.value=Object.hasOwn(owners,id)?owners[id]:'-';if(pick.selectedIndex<0)pick.value='';
   pick.addEventListener('change',()=>{const next={...owners};if(pick.value==='-')delete next[id];else if(Object.hasOwn(next,id)||Object.keys(next).length<20)next[id]=pick.value;setView({calendars:next});panel.querySelector('[data-wall-calendar-owner="'+id+'"]')?.focus({preventScroll:true})});
   field.append(pick);box.append(field);
  }
  return box;
 };
 const renderPanel=()=>{
  if(calendarOnly(view())){
   const at=panel.scrollTop,top=el(p,'section');top.append(el(p,'h3',t('Kopfzeile','Header')));
   for(const [key,de,en] of WALL_SWITCHES)if(['wall_clock','wall_date','wall_season'].includes(key))top.append(setSwitch(key,t(de,en)));
   panel.replaceChildren(viewSection(),top,scene);panel.scrollTop=at;back.disabled=!undo.length;return;
  }
  const at=panel.scrollTop,list=el(p,'section'),look=el(p,'section'),missing=WALL_WIDGETS.filter(id=>!widgetAvailable(effective(),id));
  list.append(el(p,'h3',t('Inhalte','Content')));
  for(const [key,de,en] of WALL_SWITCHES)if(!['wall_empty_people','wall_forecast'].includes(key)&&!missing.includes(key.slice(5)))list.append(setSwitch(key,t(de,en)));
  if(missing.length){list.append(el(p,'small',t('Diese Module sind ausgeschaltet:','These modules are switched off:')),el(p,'small',missing.map(label).join(', ')))}
  look.append(el(p,'h3',t('Anordnung','Layout')),
   choice(t('Aufteilung','Arrangement'),[['columns',t('Nebeneinander','Side by Side')],['stacked',t('Untereinander','Stacked')]],layout().size==='stacked'?'stacked':'columns',value=>change(target=>{target.size=value==='stacked'?'stacked':'balanced'})),
   choice(t('Seitenspalte','Side Column'),[['left',t('Links','Left')],['right',t('Rechts','Right')]],layout().side==='left'?'left':'right',value=>change(target=>{target.side=value})),
   choice(t('Abstände','Spacing'),[['compact',t('Kompakt','Compact')],['normal','Normal'],['spacious',t('Großzügig','Spacious')]],layout().density||'normal',value=>change(target=>{target.density=value})));
  const reset=button(p,t('Anordnung zurücksetzen','Reset Layout'),()=>change(target=>{clearLayout(target);if(kind()==='page')target.width_percent=OWN_WIDTH}),'secondary');reset.dataset.wallReset='';look.append(reset);
  if(kind()==='page'){selected='';panel.replaceChildren(viewSection(),list);panel.scrollTop=at;back.disabled=!undo.length;return}
  panel.replaceChildren(...(selected?[inspector(),viewSection()]:[viewSection(),inspector()]),list,look,scene);panel.scrollTop=at;back.disabled=!undo.length;
 };
 const checkFit=()=>{
  const full=[...stage.querySelectorAll('.wall-side,.wall-main')].some(n=>n.scrollHeight>n.clientHeight+8)&&stage.dataset.device==='landscape'&&layout().size!=='stacked'&&kind()!=='page';
  canvas.classList.toggle('is-overfull',full);note.hidden=!full;
 };
 const note=el(p,'p',t('Nicht alles passt auf einen Blick. Verkleinere Karten oder ziehe welche in den Hauptbereich.','Not everything fits at a glance. Make cards smaller or drag some into the main area.'),'wall-editor-note');
 const help=el(p,'p',t('Mit den Pfeiltasten verschieben, mit Plus und Minus die Größe ändern, mit Entfernen ausblenden.','Use the arrow keys to move, plus and minus to resize, and Delete to hide.'),'wall-editor-help');help.id='wall-editor-help';canvas.append(note,help);
 let pending=false;
 function render(){
  if(drag){pending=true;return}
  const focused=p.shadowRoot.activeElement?.dataset?.wallItem,page=kind()==='page',root=api.picture(!page),tasks=page?null:root.querySelector('.wall-people');
  if(!page)root.classList.add('is-editing');if(tasks)makeItem(tasks,'tasks');if(!page)for(const card of root.querySelectorAll('[data-wall-widget]'))makeItem(card,card.dataset.wallWidget);
  if(!page)for(const zone of root.querySelectorAll('.wall-side,.wall-main-widgets'))if(!zone.childElementCount){zone.classList.add('is-empty');zone.append(el(p,'div',t('Karten hierher ziehen','Drag cards here'),'wall-drop-hint'))}
  const only=calendarOnly(view());help.hidden=only||page;if(page)root.inert=true;else if(only)root.querySelector('.wall-body').inert=true;else root.append(divider);stage.show(root);
  for(const b of device.children){const on=b.dataset.wallDevice===stage.dataset.device;b.setAttribute('aria-pressed',String(on));b.classList.toggle('active',on)}
  renderPanel();reveal();positionDivider();checkFit();if(focused)items().find(n=>n.dataset.wallItem===focused)?.focus({preventScroll:true});
 }
 stage.onscale=()=>positionDivider();

 let closed=false;
 const finish=()=>{
  if(closed)return;closed=true;p.activeDialog=null;try{dialog.close()}catch{}dialog.remove();p.dialogRenderPending=false;
  if(p.isConnected){p.render();const target=p.shadowRoot.querySelector('[data-wall-live]');(target||previous)?.focus?.({preventScroll:true});target?.scrollIntoView?.({block:'nearest'})}
 };
 p.activeDialog={element:dialog,finish};p.wallPreview={draft,profileId,refresh:()=>{if(!closed)render()}};
 for(const name of ['click','input','change','keydown'])dialog.addEventListener(name,e=>e.stopPropagation());
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish()});dialog.addEventListener('close',finish);
 p.shadowRoot.append(dialog);dialog.showModal();render();heading.tabIndex=-1;heading.focus({preventScroll:true});
}

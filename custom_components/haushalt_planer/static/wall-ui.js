// Wall tablet mode: the family display on a tablet you already own.
// Fullscreen day view per person, today's appointments, meals and the shopping list,
// a photo-frame screensaver from a Home Assistant media folder, night dimming and an
// optional child lock (PIN, checked on the server) for leaving the wall view.
// The same module adds the "Import" settings group (HA to-do lists, pasted lines, Mealie).

import {canMove,movingBlock} from './moving-ui.js?v=0.91.0-beta.3';
import {tomorrowCard} from './tomorrow-ui.js?v=0.91.0-beta.3';
import {calendarOnly,calendarOwners,calendarView,calendarWindow,wallCalendar,eventClock} from './wall-calendar.js?v=0.91.0-beta.3';
import {ROOM_CSS,WALL_ACCESS_CSS} from './design-rules.js?v=0.91.0-beta.3';
import {el,button,sideCard,dataWidget,WALL_WIDGETS,WALL_WIDGET_LABELS,WALL_SWITCHES,wallSwitch,widgetAvailable,widgetVisible,widgetOrder,widgetZone} from './wall-widgets.js?v=0.91.0-beta.3';
import {decorateBackground,effectiveBackground,backgroundPicker} from './wall-background.js?v=0.91.0-beta.3';
import {TONES,paintAvatar,uploadedAvatar} from './person-photo.js?v=0.91.0-beta.3';
import {openWallEditor,mountWallPreview} from './wall-editor.js?v=0.91.0-beta.3';
import {bindPointsReset} from './points-reset.js?v=0.91.0-beta.3';
import {leashLines,petWall} from './pets-card.js?v=0.91.0-beta.3';
import {bindRooms,roomBody,roomRecord,roomTick,stopRoom} from './room-ui.js?v=0.91.0-beta.3';

const CHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const LOCK='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const SCREEN='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="12.5" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 20.5h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const CALENDAR_HOME=180000;
const EXIT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PHOTO_MS=20000,PHOTO_TTL=30*60*1000,CALENDAR_TTL=10*60*1000,FORECAST_TTL=30*60*1000;

const pad=n=>String(n).padStart(2,'0');
const isoDay=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());

// Wall data is ephemeral and scoped to the currently authorized HA account/session.
function wallScope(p){return JSON.stringify([p.hass?.user?.id||'',p.hass?.user?.is_admin===true,p.accessEpoch||0,p.accessSession||''])}
// A child's own account may only open the display that was set up for this child.
const ownRoom=p=>p.data?.access?.role==='child'&&!!p.data.room_display&&p.wallRoom===p.data.room_display;
function canWall(p){return !!(p.hass?.user?.id&&p.data&&!p.demoActive&&(!p.data.access?.restricted||ownRoom(p))&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard)}
function clearWall(p){
 p.wallPreview=null;stopRoom(p);p.wallRoom='';
 const old=p.wallState,was=p.wallMode;if(old){clearAction(old);if(was)dropWallLeases(p,old)}p.wallState=null;p.wallMode=false;
 clearInterval(p.wallTimer);p.wallTimer=null;
 if(old?.fullscreenListener)p.ownerDocument?.removeEventListener('fullscreenchange',old.fullscreenListener,true);
 if(old?.visibilityListener)p.ownerDocument?.removeEventListener('visibilitychange',old.visibilityListener,true);
 if(old?.escapeListener)p.ownerDocument?.removeEventListener('keydown',old.escapeListener,true);
 try{old?.wake?.release?.()?.catch?.(()=>{})}catch{}
 if(was&&p.ownerDocument?.fullscreenElement===p)try{p.ownerDocument.exitFullscreen()?.catch?.(()=>{})}catch{}
 p.shadowRoot?.querySelector('.wall')?.remove();p.shadowRoot?.querySelector('style[data-wall-mode]')?.remove();
 for(const node of p.shadowRoot?.querySelectorAll('[data-wall-inert]')||[]){node.inert=false;delete node.dataset.wallInert}
}
function state(p){
 const scope=wallScope(p);
 if(p.wallState&&p.wallState.scope!==scope)clearWall(p);
 return p.wallState||(p.wallState={scope,saver:false,lastInput:Date.now(),photos:null,photosAt:0,photoIndex:0,photoUrl:'',events:null,eventsKey:'',eventsAt:0,pin:null,pinOpen:false,pinValue:'',pinError:'',pinStatusFailed:false,pinPending:null,verifying:false,wake:null});
}
function current(p,s){return p.wallState===s&&s.scope===wallScope(p)&&canWall(p)&&p.isConnected!==false}
function urlProfile(p){try{return new URL(p.ownerDocument?.defaultView?.location?.href||globalThis.location.href).searchParams.get('wall_profile')||''}catch{return ''}}
// While settings are open the preview reads the unsaved draft. The running wall never does.
function preview(p){return !p.wallMode&&p.wallPreview||null}
function basePrefs(p){return preview(p)?.draft||p.data?.preferences||{}}
function activeProfile(p){const id=preview(p)?preview(p).profileId:p.wallProfileId??urlProfile(p);return (basePrefs(p).wall_profiles||[]).find(x=>x.id===id)||null}
function prefs(p){return {...basePrefs(p),...(activeProfile(p)?.settings||{})}}
function wallLayout(p){return activeProfile(p)||basePrefs(p).wall_layout||{}}
function redraw(p){if(preview(p))preview(p).refresh();else p.render()}
function allowedRows(p){const selected=activeProfile(p)?.people;const all=p.data?.people||[];return todayRows(p).filter(r=>!Array.isArray(selected)||!all.some(x=>x.id===r.person)||selected.includes(r.person))}
function setWallCardSize(card,layout){if(card){const size=layout?.card_sizes?.[card.dataset.wallWidget];card.dataset.wallCardSize=['compact','normal','large'].includes(size)?size:'normal'}}
const COLUMN_WIDTH={tasks:24,widgets:45};
function applyWallLayout(body,layout){
 const width=layout?.width_percent,column='minmax(200px,'+(Number.isInteger(width)&&width>=24&&width<=60?width:COLUMN_WIDTH[layout?.size]||30)+'%)',left=layout?.side==='left',wide='minmax(0,1fr)';
 body.dataset.wallSize=layout?.size||'balanced';body.dataset.wallDensity=layout?.density||'normal';body.dataset.wallSide=left?'left':'right';
 body.style.setProperty('--wall-columns',layout?.size==='stacked'?wide:left?column+' '+wide:wide+' '+column);
}
function experience(p){return {mode:'photos',source:'',position:'bottom-left',fit:'cover',scale:100,overlays:['clock','tasks'],actions:[],...(basePrefs(p).wall_experience||{}),...(activeProfile(p)?.experience||{})}}
function safeHttps(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash?u.href:''}catch{return ''}}
function localMedia(p,raw){try{const base=p.ownerDocument.defaultView.location.origin,u=new URL(raw,base);return u.origin===base&&['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}}
function entityMedia(p,id,domain){if(typeof id!=='string'||!id.startsWith(domain+'.'))return '';const entity=p.hass?.states?.[id],raw=entity?.attributes?.entity_picture;if(!entity||['unknown','unavailable'].includes(entity.state)||typeof raw!=='string'||!/^\/(?:api\/(?:camera_proxy\/|image_proxy\/|image\/serve\/)|local\/)[^\s\\]+$/.test(raw))return '';return localMedia(p,raw)}
const ACCESS_DEFAULTS={privacy:'off',kiosk:false,kiosk_quick:false,idle_lock:5,contrast:false,eink:false,patterns:false,font:'system',text_scale:100,reduced_motion:false,large_targets:false,opacity:100,background:'theme'};
function wallAccess(p){return {...ACCESS_DEFAULTS,...(basePrefs(p).wall_accessibility||{}),...(activeProfile(p)?.accessibility||{})}}
function background(p){return effectiveBackground(basePrefs(p),activeProfile(p))}
function privacyScope(p){return activeProfile(p)?.id||''}
function leaseValid(p,s,kind){const lease=s[kind+'Lease'];return !!(lease&&lease.scope===privacyScope(p)&&lease.until>Date.now())}
function lockedKind(p,s){if(preview(p))return '';const a=wallAccess(p);return a.privacy==='locked'&&!leaseValid(p,s,'privacy')?'privacy':a.kiosk&&!leaseValid(p,s,'kiosk')?'kiosk':''}
function reducedWallMotion(p){const a=wallAccess(p);return a.eink||a.reduced_motion||p.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches}
function wallRequest(p,s){return preview(p)?{}:{wall_view:true,wall_profile:privacyScope(p),...(leaseValid(p,s,'privacy')?{wall_privacy_token:s.privacyLease.token}:{}),...(leaseValid(p,s,'kiosk')?{wall_kiosk_token:s.kioskLease.token}:{})}}
function dropWallLeases(p,s,kind){
 for(const k of kind?[kind]:['privacy','kiosk']){const lease=s[k+'Lease'];s[k+'Lease']=null;if(lease?.token){try{Promise.resolve(p.request('wall',{action:'wall_logout',lease:lease.token})).catch(()=>{})}catch{}}}
 s.identityPending=null;s.identityError='';s.events=null;s.eventsKey='';s.eventsAt=0;s.eventsPending=null;s.photoUrl='';s.videoUrl='';s.videoPending=null;s.videoFailed=false;s.saver=false;clearAction(s)
}
function decorateWall(p,root){
 root.classList.toggle('is-calendar',calendarOnly(wallView(p)));
 const a=wallAccess(p);root.dataset.wallContrast=String(a.contrast);root.dataset.wallEink=String(a.eink);root.dataset.wallPatterns=String(a.patterns||a.eink);root.dataset.wallMotion=String(reducedWallMotion(p));root.dataset.wallTargets=String(a.large_targets);root.dataset.wallFont=a.font;const own=decorateBackground(p,root,{background:background(p),plain:a.contrast||a.eink,hidden:lockedKind(p,state(p))==='privacy',refresh:()=>redraw(p)});
 root.style.setProperty('--wall-text-scale',Math.min(1.6,Math.max(1,Number(a.text_scale)/100||1)));root.style.setProperty('--wall-card-opacity',(a.contrast||a.eink?100:Math.min(100,Math.max(own?90:70,Number(a.opacity)||100)))+'%');
}
function actionScope(p){const profile=activeProfile(p);return profile?.experience?profile.id:''}
function clearAction(s){clearTimeout(s.actionTimer);s.actionTimer=null;s.actionId='';s.actionResult=null;s.actionPending=null;s.actionError='';s.actionExpires=0}
function isProtected(action){return ['private','wifi_local'].includes(action.kind)}
function dismissWallAction(p,s){
 if(!current(p,s)||!p.wallMode||s.pinOpen||s.saver||lockedKind(p,s)||!s.actionId)return false;
 const id=s.actionId;clearAction(s);s.focusAfter='action-'+id;p.render();return true;
}
function ownsFullscreen(p){return p.ownerDocument?.fullscreenElement===p||p.getRootNode?.().fullscreenElement===p||p.matches?.(':fullscreen')===true}
function liveCamera(p,t,saver,cfg,appendMedia,fallback){
 const entity=p.hass?.states?.[cfg.source],src=entityMedia(p,cfg.source,'camera');
 if(!entity||!src){saver.append(fallback());return}
 const still=()=>{const image=el(p,'img');image.alt='';image.dataset.wallCamera='';image.referrerPolicy='no-referrer';appendMedia(image,src)};
 if(reducedWallMotion(p)){still();return}
 // Prefer HA's native player when the frontend has loaded it, including HLS/WebRTC.
 if(p.ownerDocument.defaultView?.customElements?.get('ha-camera-stream')){
  const stream=el(p,'ha-camera-stream');stream.hass=p.hass;stream.stateObj=entity;stream.muted=true;stream.setAttribute('muted','');stream.className='wall-saver-media wall-camera-live';stream.dataset.wallLiveCamera='native';saver.append(stream);return
 }
 const url=new URL(src);const path='/api/camera_proxy/'+cfg.source;
 if(url.pathname!==path||!url.searchParams.get('token')){still();return}
 url.pathname='/api/camera_proxy_stream/'+cfg.source;
 const image=el(p,'img');image.alt='';image.className='wall-saver-media wall-camera-live';image.dataset.wallLiveCamera='mjpeg';image.referrerPolicy='no-referrer';image.addEventListener('error',()=>{if(image.isConnected){image.remove();still()}},{once:true});saver.append(image);image.src=url.href
}
function today(p){return p.data?.today||isoDay(new Date())}

// ---- entering and leaving -------------------------------------------------
export function startWall(p,fromClick=true,room=''){
 const before=p.wallRoom;p.wallRoom=room;if(!canWall(p)){p.wallRoom=before;return}
 if(!p.wallMode)clearWall(p);p.wallRoom=room;
 const s=state(p);p.wallMode=true;s.saver=false;clearAction(s);s.lastInput=Date.now();s.pinOpen=false;
 // Ask within the tap, but never wait for the answer: Safari can leave the request open.
 if(fromClick)try{
  if(!p.ownerDocument?.fullscreenElement&&p.requestFullscreen)p.requestFullscreen({navigationUI:'hide'})?.then?.(()=>{
   if(!p.wallMode&&p.ownerDocument?.fullscreenElement===p)p.ownerDocument.exitFullscreen()?.catch?.(()=>{});
  },()=>{});
 }catch{}
 keepAwake(p);p.render();
 loadPinStatus(p).then(()=>{if(current(p,s)&&p.wallMode)p.render()});
}
function stopWall(p){clearWall(p);p.render()}
async function keepAwake(p){
 const s=state(p);if(!current(p,s)||!p.wallMode||s.wake||s.wakePending||typeof navigator==='undefined'||!navigator.wakeLock)return;
 s.wakePending=true;
 try{
  const lock=await navigator.wakeLock.request('screen');
  if(!current(p,s)||!p.wallMode){await lock.release();return}
  s.wake=lock;lock.addEventListener?.('release',()=>{if(s.wake===lock)s.wake=null});
 }catch{}finally{s.wakePending=false}
}
function loadPinStatus(p){
 const s=state(p);if(!current(p,s))return Promise.resolve(null);
 // The child's account sees nothing more behind the display than on it, so no PIN is asked for.
 if(ownRoom(p)){s.pin=false;return Promise.resolve(false)}
 if(s.pinPending)return s.pinPending;
 s.pinStatusFailed=false;
 const run=Promise.resolve().then(()=>p.request('wall',{action:'status'})).then(r=>{
  if(!current(p,s))return null;
  if(typeof r?.pin!=='boolean')throw Error('Invalid PIN status');
  s.pin=r.pin;return s.pin;
 }).catch(()=>{if(current(p,s)){s.pin=null;s.pinStatusFailed=true}return null}).finally(()=>{if(s.pinPending===run)s.pinPending=null});
 s.pinPending=run;return run;
}
// Switching to a profile that hides less needs the wall PIN when one is set.
const PRIVACY_RANK={off:0,discreet:1,locked:2};
function showsMore(p,id){
 const now=wallAccess(p),next={...ACCESS_DEFAULTS,...(basePrefs(p).wall_accessibility||{}),...((basePrefs(p).wall_profiles||[]).find(x=>x.id===id)?.accessibility||{})};
 return PRIVACY_RANK[next.privacy]<PRIVACY_RANK[now.privacy]||now.kiosk&&!next.kiosk;
}
function switchProfile(p,id){
 const s=state(p);if(!current(p,s)||!p.wallMode)return;
 dropWallLeases(p,s);s.calendar=null;s.pinOpen=false;s.pinValue='';s.pinThen=null;p.wallProfileId=id;s.focusAfter='profile';
 // A tablet that opens the wall by its address keeps the profile after a reload.
 try{const view=p.ownerDocument.defaultView,url=new URL(view.location.href);if(url.searchParams.has('wall')){if(id)url.searchParams.set('wall_profile',id);else url.searchParams.delete('wall_profile');view.history.replaceState(view.history.state,'',url)}}catch{}
 p.render();
}
function profileSwitch(p,t){
 const profiles=basePrefs(p).wall_profiles||[];if(!profiles.length||basePrefs(p).wall_profile_switch===false)return null;
 const pick=el(p,'select',null,'wall-display-pick'),now=activeProfile(p)?.id||'';pick.dataset.wallFocus='profile';pick.setAttribute('aria-label',t('Anzeige','Layout'));pick.title=t('Welche Anzeige dieses Display zeigt','Which layout this display shows');
 for(const x of [{id:'',name:t('Standard','Default')},...profiles]){const o=el(p,'option',x.name);o.value=x.id;o.selected=x.id===now;pick.append(o)}
 pick.addEventListener('change',e=>{e.stopPropagation();const id=pick.value;if(showsMore(p,id)){pick.value=now;requestExit(p,()=>switchProfile(p,id))}else switchProfile(p,id)});
 // A bare "Default" says nothing. The screen symbol and the caption tell it apart from the person next to it.
 const box=el(p,'label',null,'wall-display-choice'),icon=el(p,'span',null,'wall-display-icon');icon.innerHTML=SCREEN;box.title=pick.title;
 const field=el(p,'span',null,'wall-display-field');field.append(el(p,'span',t('Anzeige','Layout'),'wall-display-caption'),pick);box.append(icon,field);return box;
}
function requestExit(p,then=null){
 const s=state(p);if(!current(p,s)||!p.wallMode||s.verifying)return;clearAction(s);
 // A cached "no PIN" or a failed status request must never unlock the wall.
 s.pinOpen=true;s.pinValue='';s.pinError='';s.pin=null;s.pinThen=then;
 const check=loadPinStatus(p);p.render();
 check.then(pin=>{if(!current(p,s)||!p.wallMode||!s.pinOpen)return;if(pin===false){leaveOr(p,s);return}p.render()});
}
const leaveOr=(p,s)=>s.pinThen?s.pinThen():stopWall(p);
async function submitPin(p,t){
 const s=state(p);if(!current(p,s)||!p.wallMode||!s.pinOpen||s.pin!==true||s.verifying)return;
 const pin=s.pinValue;s.pinValue='';s.verifying=true;s.pinError='';p.render();
 try{
  const r=await p.request('wall',{action:'verify',pin});
  if(!current(p,s)||!p.wallMode||!s.pinOpen)return;
  if(r?.ok===true){leaveOr(p,s);return}
  s.pinError=r?.wait?t('Zu viele Versuche. Bitte '+r.wait+' Sekunden warten.','Too many attempts. Wait '+r.wait+' seconds.'):t('Falsche PIN','Wrong PIN');
 }catch{if(current(p,s)&&p.wallMode)s.pinError=t('PIN konnte nicht geprüft werden. Bitte erneut versuchen.','Unable to verify PIN. Please try again.')}
 finally{s.verifying=false;if(current(p,s)&&p.wallMode)p.render()}
}

// ---- data -------------------------------------------------------------------
function todayRows(p){
 const day=today(p);
 return (p.data?.rows||[]).filter(r=>r.date===day&&!r.skipped);
}
function columns(p,t){
 const rows=allowedRows(p);const people=p.data?.people||[];const selected=activeProfile(p)?.people;
 const cols=people.filter(x=>!Array.isArray(selected)||selected.includes(x.id)).map(x=>({id:x.id,name:x.name,entity:x.entity,avatar:x.avatar,rows:rows.filter(r=>r.person===x.id)})).filter(c=>c.rows.length||prefs(p).wall_empty_people===true);
 const rest=rows.filter(r=>!people.some(x=>x.id===r.person));
 if(rest.length)cols.push({id:'',name:t('Für alle','Everyone'),rows:rest});
 for(const c of cols)c.rows.sort((a,b)=>Number(!!a.done)-Number(!!b.done)||String(a.name).localeCompare(String(b.name)));
 return cols;
}
const wallView=p=>calendarView(basePrefs(p),activeProfile(p));
// Without a window the cards only need today. The calendar view loads the weeks it shows.
const wallWindow=p=>{if(p.wallRoom){const win=calendarWindow({range:'week'},null,today(p));return {...win,count:14}}const view=wallView(p);return calendarOnly(view)?calendarWindow(view,preview(p)?null:state(p).calendar,today(p)):null};
const eventsKey=p=>{const win=wallWindow(p);return JSON.stringify([p.wallRoom||'',calendarIds(p),today(p),wallAccess(p).privacy,privacyScope(p),win&&[win.start,win.count]])};
function roomCalendars(p){
 if(p.data?.access?.restricted)return [];
 const ids=(p.dashboardLayout?.calendars?.ids||[]).filter(id=>p.hass?.states?.[id]),owners=calendarOwners(p,{},ids);
 return ids.filter(id=>!owners[id]||owners[id]===p.wallRoom).slice(0,20);
}
function calendarIds(p){if(p.wallRoom)return roomCalendars(p);const view=wallView(p),only=calendarOnly(view);if(!only&&prefs(p).wall_calendar===false)return [];return (only&&view.calendars?Object.keys(view.calendars):activeProfile(p)?.calendars??p.dashboardLayout?.calendars?.ids??[]).filter(id=>id.startsWith('calendar.')&&p.hass?.states?.[id]).slice(0,20)}
const live=p=>!!(p.wallMode||preview(p));
async function loadEvents(p){
 const s=state(p),ids=calendarIds(p),key=eventsKey(p),win=wallWindow(p);
 if(!current(p,s)||!live(p)||lockedKind(p,s))return;
 if(s.eventsKey!==key){s.events=null;s.eventsError=false;s.eventsKey=key;s.eventsAt=0;s.eventsPending=null}
 if(!ids.length){s.events=[];return}
 if(s.eventsPending||s.eventsAt&&Date.now()-s.eventsAt<CALENDAR_TTL)return;
 const token={};s.eventsPending=token;s.eventsAt=Date.now();
 const valid=()=>current(p,s)&&live(p)&&s.eventsPending===token&&!lockedKind(p,s)&&key===eventsKey(p);
 try{
  const day=today(p),r=await p.request('calendar_read',{calendars:ids,week:win?win.start:p.data.week,...(win?{days:win.count}:{}),...wallRequest(p,s)});
  if(!valid())return;
  const rows=(Array.isArray(r?.events)?r.events:[]).filter(e=>ids.includes(e?.calendar)&&typeof e.start==='string'&&typeof e.end==='string'&&!(preview(p)&&e.hide?.length));
  const now=e=>{const a=e.start.slice(0,10),b=(e.end||e.start).slice(0,10);return e.start.length<=10?a<=day&&day<b||a===day:a<=day&&day<=b};
  s.events=(win?rows:rows.filter(now).slice(0,12)).map(e=>wallAccess(p).privacy==='discreet'?{calendar:e.calendar,start:e.start,end:e.end}:e);
  s.eventsError=!!r?.failed?.length;
 }catch{if(valid()){s.events=[];s.eventsError=true}}
 finally{const refresh=valid();if(s.eventsPending===token)s.eventsPending=null;if(refresh)redraw(p)}
}
function eventTime(e,t,zone){
 const start=String(e.start||'');if(start.length<=10)return t('Ganztägig','All day');
 return isNaN(new Date(start))?'':eventClock(start,zone||'UTC');
}
async function loadSaverVideo(p,t){
 const s=state(p),cfg=experience(p),source=cfg.source,key=cfg.mode+':'+source;
 if(!current(p,s)||!p.wallMode||!s.saver||cfg.mode!=='video'||!source||reducedWallMotion(p))return;
 if(s.videoKey===key&&(s.videoPending||s.videoUrl||s.videoFailed))return;
 s.videoKey=key;s.videoUrl='';s.videoFailed=false;const token={};s.videoPending=token;
 const valid=()=>current(p,s)&&p.wallMode&&s.saver&&experience(p).mode==='video'&&experience(p).source===source&&s.videoPending===token;
 try{const r=await p.hass.callWS({type:'media_source/resolve_media',media_content_id:source});if(valid()){s.videoUrl=localMedia(p,r?.url);s.videoFailed=!s.videoUrl}}catch{if(valid())s.videoFailed=true}
 finally{const update=valid();if(s.videoPending===token)s.videoPending=null;if(update)p.render()}
}
async function loadPhotos(p){
 const s=state(p),folder=prefs(p).wall_photos;
 if(!current(p,s)||!p.wallMode)return;
 if(s.photosFolder!==folder){s.photosFolder=folder;s.photos=null;s.photosAt=0;s.photoIndex=0;s.photoUrl='';s.photosPending=null}
 if(!folder||!p.hass?.callWS){s.photos=[];return}
 if(s.photos&&Date.now()-s.photosAt<PHOTO_TTL)return;
 if(s.photosPending)return s.photosPending;
 const valid=()=>current(p,s)&&p.wallMode&&prefs(p).wall_photos===folder;
 const run=(async()=>{
  try{
   const tree=await p.hass.callWS({type:'media_source/browse_media',media_content_id:folder});
   if(!valid())return;
   s.photos=(tree?.children||[]).filter(c=>c&&!c.can_expand&&(c.media_class==='image'||/^image\//.test(c.media_content_type||''))).map(c=>c.media_content_id).slice(0,300);
   for(let i=s.photos.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[s.photos[i],s.photos[j]]=[s.photos[j],s.photos[i]]}
  }catch{if(valid())s.photos=[]}
  finally{if(valid())s.photosAt=Date.now()}
 })();
 s.photosPending=run;try{await run}finally{if(s.photosPending===run)s.photosPending=null}
}
async function nextPhoto(p){
 const s=state(p),folder=prefs(p).wall_photos;
 const valid=()=>current(p,s)&&p.wallMode&&s.saver&&experience(p).mode==='photos'&&prefs(p).wall_photos===folder;
 if(!valid())return;await loadPhotos(p);if(!valid())return;
 if(!s.photos?.length){s.photoUrl='';return}
 const id=s.photos[s.photoIndex++%s.photos.length];
 try{
  const r=await p.hass.callWS({type:'media_source/resolve_media',media_content_id:id});
  if(!valid())return;s.photoUrl=p.hass.hassUrl?p.hass.hassUrl(r.url):r.url;
 }catch{if(valid())s.photoUrl=''}
 const saver=p.shadowRoot?.querySelector('.wall-saver');if(!valid()||!saver||!s.photoUrl)return;
 const img=saver.querySelector('.wall-saver-photo'),next=el(p,'img',null,'wall-saver-photo');next.alt='';next.classList.add('wall-saver-media');
 next.addEventListener('load',()=>{if(!valid()||!saver.isConnected)return;if(img?.isConnected)img.replaceWith(next);else saver.prepend(next)},{once:true});next.src=s.photoUrl;
}

// ---- rendering --------------------------------------------------------------
function clockText(locale){const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())}
function dateText(locale){return new Date().toLocaleDateString(locale==='de'?'de-DE':'en-GB',{weekday:'long',day:'numeric',month:'long'})}
function night(p){const h=new Date().getHours();return prefs(p).wall_night!==false&&(h>=22||h<6)}

function taskButton(p,t,r){
 const s=state(p),allowed=!lockedKind(p,s)&&(typeof p.accessAllowed==='function'?p.accessAllowed('toggle',r):true);
 const b=button(p,'',()=>{if(!allowed||p.busy||lockedKind(p,s))return;s.lastInput=Date.now();p.mutate({action:'toggle',id:r.id,done:!r.done,...wallRequest(p,s)})},'wall-task'+(r.done?' is-done':''));
 b.setAttribute('aria-pressed',String(!!r.done));b.dataset.wallFocus='task-'+r.id;b.disabled=!allowed;
 const mark=el(p,'span',null,'wall-check');mark.innerHTML=CHECK;
 const text=el(p,'span',null,'wall-task-text');text.append(el(p,'span',r.name,'wall-task-name'));
 if(r.done&&r.done_by&&r.done_by_name)text.append(el(p,'span',t('Erledigt von ','Done by ')+r.done_by_name,'wall-task-minutes wall-task-by'));
 else if(r.minutes)text.append(el(p,'span',r.minutes+' '+t('Min.','min'),'wall-task-minutes'));
 b.append(mark,text);return b;
}
function personColumn(p,t,c,i=0){
 const col=el(p,'div',null,'wall-person');const tone=TONES[i%TONES.length];col.style.setProperty('--wall-soft',tone[0]);col.style.setProperty('--wall-tone',tone[1]);
 const head=el(p,'div',null,'wall-person-head');const avatar=el(p,'span',(c.name||'?').trim().charAt(0).toUpperCase(),'wall-avatar');
 col.dataset.wallPattern=String(i%6);paintAvatar(p,avatar,c);
 const open=c.rows.filter(r=>!r.done).length;
 const name=el(p,'div');name.append(el(p,'span',c.name,'wall-person-name'),el(p,'span',open?open+' '+t('offen','open'):t('Alles erledigt','All done'),'wall-person-count'));
 head.append(avatar,name);col.append(head);
 const list=el(p,'div',null,'wall-tasks');for(const r of c.rows)list.append(taskButton(p,t,r));col.append(list);
 if(!open)col.classList.add('is-complete');
 return col;
}
function calendarCard(p,t,s){
 const discreet=wallAccess(p).privacy==='discreet';
 const card=sideCard(p,t('Termine','Appointments'),(s.events||[]).map(e=>[eventTime(e,t,p.hass?.config?.time_zone),discreet?'':String(e.summary||'')]),s.eventsError?t('Kalender nicht verfügbar','Calendar unavailable'):s.events?t('Heute keine Termine','No appointments today'):t('Lädt …','Loading …'),12);
 card.dataset.wallWidget='calendar';
 if(discreet){card.dataset.wallDiscreet='true';const ids=calendarIds(p);card.querySelectorAll('.wall-row').forEach((row,i)=>{const event=s.events[i],index=Math.max(0,ids.indexOf(event.calendar))%6;row.dataset.wallPattern=String(index);const tone=TONES[index];row.style.setProperty('--wall-event-color',tone[1]);const marker=el(p,'span',null,'wall-event-marker');marker.setAttribute('aria-hidden','true');row.prepend(marker);row.lastElementChild.textContent=t('Belegt','Busy')})}
 return card
}
// The weather card uses only entities visible to the authenticated HA account.
function forecastKey(p){const cfg=prefs(p),id=cfg.wall_weather_entity;return cfg.wall_weather===true&&cfg.wall_forecast!==false&&id?.startsWith('weather.')&&p.hass?.states?.[id]&&!['unknown','unavailable'].includes(p.hass.states[id].state)?id:''}
function refreshWeather(p,t){if(preview(p)){redraw(p);return}const weather=p.shadowRoot?.querySelector('[data-wall-weather]');if(weather&&!p.wallState?.saver&&!p.wallState?.pinOpen){const card=weatherCard(p,t);setWallCardSize(card,wallLayout(p));weather.replaceWith(card)}}
async function loadForecast(p,t){
 const s=state(p),id=forecastKey(p);if(!current(p,s)||!live(p)||lockedKind(p,s))return;
 if(s.forecastKey!==id){s.forecastKey=id;s.forecast=null;s.forecastAt=0;s.forecastPending=null}
 if(id&&id===prefs(p).forecast_entity){
  s.forecast=Object.entries(p.data.daily_forecast||{}).slice(0,4) .map(([datetime,row])=>{
   const display={...row,datetime};
   if(p.hass.states[id]?.attributes?.temperature_unit==='°F')for(const k of ['temperature','templow'])if(Number.isFinite(row[k]))display[k]=row[k]*1.8+32;
   return display
  });
  refreshWeather(p,t);return
 }
 if(!id||s.forecastPending||(s.forecastAt&&Date.now()-s.forecastAt<FORECAST_TTL))return;
 const token={};s.forecastPending=token;s.forecastAt=Date.now();
 const valid=()=>current(p,s)&&live(p)&&s.forecastPending===token&&!lockedKind(p,s)&&forecastKey(p)===id;
 try{
  const result=await p.hass.callWS({type:'call_service',domain:'weather',service:'get_forecasts',target:{entity_id:id},service_data:{type:'daily'},return_response:true});
  if(!valid())return;const rows=result?.response?.[id]?.forecast;
  s.forecast=Array.isArray(rows)?rows.filter(r=>typeof r?.datetime==='string'&&Number.isFinite(Date.parse(r.datetime))&&(Number.isFinite(r.temperature)||Number.isFinite(r.templow))).slice(0,4):[];
 }catch{if(valid())s.forecast=[]}
 finally{const update=valid();if(s.forecastPending===token)s.forecastPending=null;if(update)refreshWeather(p,t)}
}
function weatherCondition(value){return ({
 'clear-night':['Klare Nacht','Clear night','☾'],cloudy:['Bewölkt','Cloudy','☁'],fog:['Nebel','Fog','≋'],hail:['Hagel','Hail','❄'],lightning:['Gewitter','Lightning','ϟ'],'lightning-rainy':['Gewitter mit Regen','Thunderstorm','ϟ'],partlycloudy:['Teilweise bewölkt','Partly cloudy','⛅'],pouring:['Starkregen','Heavy rain','☔'],rainy:['Regen','Rain','☔'],snowy:['Schnee','Snow','❄'],'snowy-rainy':['Schneeregen','Sleet','❄'],sunny:['Sonnig','Sunny','☀'],windy:['Windig','Windy','≋'],'windy-variant':['Windig, bewölkt','Windy, cloudy','≋'],exceptional:['Außergewöhnlich','Exceptional','!']
})[value]||[String(value||''),String(value||''),'']}
function weatherCard(p,t){
 const card=el(p,'div',null,'wall-card wall-weather');card.dataset.wallWeather='';card.dataset.wallWidget='weather';
 card.append(el(p,'div',t('Wetter','Weather'),'wall-card-title'));
 const id=prefs(p).wall_weather_entity||'',w=p.hass?.states?.[id];
 if(!id||!w||['unknown','unavailable'].includes(w.state)){card.append(el(p,'div',id?t('Wetter nicht verfügbar','Weather unavailable'):t('Wetterentität auswählen','Choose a weather entity'),'wall-empty'));return card}
 const attrs=w.attributes||{},condition=weatherCondition(w.state);
 const summary=el(p,'div',null,'wall-weather-summary'),symbol=el(p,'span',condition[2],'wall-weather-symbol');symbol.setAttribute('aria-hidden','true');
 const value=typeof attrs.temperature==='number'&&Number.isFinite(attrs.temperature)?String(attrs.temperature)+' '+(attrs.temperature_unit||p.hass?.config?.unit_system?.temperature||''):'—';
 const info=el(p,'div');info.append(el(p,'div',value,'wall-weather-temp'),el(p,'div',t(condition[0],condition[1]),'wall-weather-condition'));
 summary.append(symbol,info);card.append(summary);
 if(attrs.friendly_name)card.append(el(p,'div',attrs.friendly_name,'wall-weather-source'));
 if(prefs(p).wall_forecast!==false){
  const s=state(p),rows=s.forecastKey===id?s.forecast:null;
  if(rows?.length){const list=el(p,'div',null,'wall-forecast');let format;try{format=new Intl.DateTimeFormat(p.hass?.locale?.language||'en',{weekday:'short',timeZone:p.hass?.config?.time_zone||undefined})}catch{format=new Intl.DateTimeFormat('en',{weekday:'short'})}
   for(const r of rows){const item=el(p,'div',null,'wall-forecast-day');item.append(el(p,'span',format.format(new Date(r.datetime))));const temp=Number.isFinite(r.temperature)?Math.round(r.temperature)+'°':'—',low=Number.isFinite(r.templow)?' / '+Math.round(r.templow)+'°':'';item.append(el(p,'strong',temp+low));if(typeof r.condition==='string'){const c=weatherCondition(r.condition);const icon=el(p,'span',c[2],'wall-forecast-icon');icon.setAttribute('aria-hidden','true');item.append(icon,el(p,'small',t(c[0],c[1])))}list.append(item)}card.append(list)
  }else if(Array.isArray(rows))card.append(el(p,'small',t('Keine Tagesvorhersage verfügbar','Daily forecast unavailable'),'wall-weather-source'));
 }
 return card;
}
function renderPin(p,t,root){
 const s=state(p);const box=el(p,'div',null,'wall-pin');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','wall-pin-heading');box.tabIndex=-1;
 const panel=el(p,'div',null,'wall-pin-panel');const heading=el(p,'div',s.pin===null?t('Sperre prüfen','Check lock'):t('PIN eingeben','Enter PIN'),'wall-pin-title');heading.id='wall-pin-heading';panel.append(heading);
 if(s.pin===null){
  const status=el(p,'p',s.pinStatusFailed?t('Sperrstatus nicht verfügbar. Der Wandmodus bleibt aktiv.','Lock status unavailable. Wall display stays active.'):t('Sperrstatus wird geprüft …','Checking lock status …'),'wall-pin-status');status.setAttribute('role','status');panel.append(status);
  if(s.pinStatusFailed){const retry=button(p,t('Erneut versuchen','Try again'),()=>requestExit(p,s.pinThen),'wall-key');retry.dataset.wallPinRetry='true';retry.dataset.wallFocus='retry';panel.append(retry)}
  const cancel=button(p,t('Abbrechen','Cancel'),()=>{s.pinOpen=false;s.pinValue='';s.pinError='';s.focusAfter='exit';p.render()},'wall-key');cancel.dataset.wallFocus='cancel';panel.append(cancel);
  box.append(panel);root.append(box);return;
 }
 const dots=el(p,'div',null,'wall-pin-dots');dots.setAttribute('aria-label',s.pinValue.length+' '+t('Ziffern eingegeben','digits entered'));for(let i=0;i<Math.max(4,s.pinValue.length);i++)dots.append(el(p,'span',null,i<s.pinValue.length?'is-on':''));panel.append(dots);
 if(s.pinError){const error=el(p,'div',s.pinError,'wall-pin-error');error.setAttribute('role','alert');panel.append(error)}
 const keys=el(p,'div',null,'wall-pin-keys');
 for(const k of ['1','2','3','4','5','6','7','8','9','x','0','ok']){
  const label=k==='x'?t('Abbrechen','Cancel'):k==='ok'?'OK':k;
  const key=button(p,label,()=>{if(s.verifying)return;if(k==='x'){s.pinOpen=false;s.pinValue='';s.pinError='';s.focusAfter='exit';p.render();return}if(k==='ok'){if(s.pinValue.length>=4)submitPin(p,t);return}if(s.pinValue.length<8){s.pinValue+=k;s.pinError='';p.render()}},'wall-key'+(k.length>1?' is-wide':''));key.dataset.wallFocus='pin-'+k;key.disabled=s.verifying||(k==='ok'&&s.pinValue.length<4);keys.append(key);
 }
 panel.append(keys);box.append(panel);root.append(box);
}
function renderQuickAction(p,t,root,action){
 const s=state(p),overlay=el(p,'div',null,'wall-action-overlay');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','wall-action-title');
 const card=el(p,'div',null,'wall-action-panel'),title=el(p,'h2',action.title);title.id='wall-action-title';card.append(title);
 if(isProtected(action)){
  const result=s.actionResult,validResult=result?.id===action.id&&result.kind===action.kind&&result.scope===actionScope(p)&&Date.now()<s.actionExpires;
  if(validResult){
   if(action.kind==='wifi_local'&&typeof result.qr==='string'&&result.qr.length<=250000&&/^[A-Za-z0-9+/]+={0,2}$/.test(result.qr)){const img=el(p,'img',null,'wall-qr-image');img.alt=t('Gäste-WLAN QR-Code','Guest Wi-Fi QR code');img.src='data:image/png;base64,'+result.qr;card.append(img)}
   else if(action.kind==='private'&&typeof result.text==='string')card.append(el(p,'p',result.text,'wall-action-text'));
   card.append(el(p,'small',t('Inhalt wird nach 60 Sekunden ausgeblendet.','Content is hidden after 60 seconds.')))
  }else{
   const label=el(p,'label',t('PIN zur Anzeige eingeben','Enter PIN to reveal'),'settings-field'),input=el(p,'input');input.type='password';input.inputMode='numeric';input.autocomplete='off';input.maxLength=8;input.dataset.wallFocus='action-pin';label.append(input);card.append(label);
   const unlock=button(p,t('Anzeigen','Reveal'),async()=>{if(s.actionPending)return;const pin=input.value;input.value='';if(!/^\d{4,8}$/.test(pin)){s.actionError=t('Bitte eine gültige PIN eingeben.','Enter a valid PIN.');p.render();return}const token={};s.actionPending=token;s.actionError='';const scope=actionScope(p),valid=()=>current(p,s)&&p.wallMode&&s.actionId===action.id&&s.actionPending===token&&actionScope(p)===scope;unlock.disabled=true;
    try{const r=await p.request('wall',{action:'secret_read',profile:scope,id:action.id,pin});if(!valid())return;if(r?.ok){s.actionResult={id:action.id,kind:action.kind,scope,qr:r.qr,text:r.text};s.actionExpires=Date.now()+60000;clearTimeout(s.actionTimer);s.actionTimer=setTimeout(()=>{if(current(p,s)&&p.wallMode&&s.actionId===action.id){s.actionResult=null;s.actionExpires=0;s.focusAfter='action-pin';p.render()}},60000);s.focusAfter='action-close'}else s.actionError=r?.wait?t('Bitte '+r.wait+' Sekunden warten.','Wait '+r.wait+' seconds.'):t('Falsche PIN.','Wrong PIN.')}
    catch{if(valid())s.actionError=t('Geschützter Inhalt nicht verfügbar. PIN, Berechtigung und Konfiguration prüfen.','Protected content unavailable. Check PIN, permissions and configuration.')}
    finally{if(valid()){s.actionPending=null;p.render()}}},'wall-action-button');unlock.disabled=!!s.actionPending;card.append(unlock);
   input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();unlock.click()}});
   if(s.actionError){const error=el(p,'small',s.actionError);error.setAttribute('role','alert');card.append(error)}
  }
 }
 else if(action.kind==='wifi'){const src=entityMedia(p,action.content,'image');if(src){const img=el(p,'img',null,'wall-qr-image');img.alt=t('Gäste-WLAN QR-Code','Guest Wi-Fi QR code');img.referrerPolicy='no-referrer';img.addEventListener('error',()=>img.replaceWith(el(p,'p',t('QR-Code nicht verfügbar','QR code unavailable'))),{once:true});card.append(img);img.src=src}else card.append(el(p,'p',t('QR-Code nicht verfügbar','QR code unavailable')))}
 else if(action.kind==='link'){const url=safeHttps(action.content);card.append(el(p,'p',url||t('Link nicht verfügbar','Link unavailable'),'wall-action-text'));if(url&&s.pin===false){card.append(button(p,t('Extern öffnen','Open externally'),()=>{p.ownerDocument.defaultView.open(url,'_blank','noopener,noreferrer')},'wall-action-button'))}else if(url)card.append(el(p,'small',t('Bei aktiver Kindersperre sind externe Links nur zur Ansicht verfügbar.','With child lock enabled, external links are view-only.')))}
 else card.append(el(p,'p',action.content,'wall-action-text'));
 const close=button(p,t('Schließen','Close'),()=>{clearAction(s);s.focusAfter='action-'+action.id;p.render()},'wall-action-button');close.dataset.wallFocus='action-close';card.append(close);overlay.append(card);root.append(overlay)
}
function renderSaver(p,t,root,locale){
 const s=state(p),cfg=experience(p);const saver=el(p,'div',null,'wall-saver');saver.tabIndex=0;saver.dataset.wallFocus='saver';saver.setAttribute('role','button');saver.setAttribute('aria-label',t('Bildschirmschoner beenden','Dismiss screensaver'));
 saver.dataset.position=cfg.position;saver.dataset.fit=cfg.fit;saver.style.setProperty('--wall-media-size',Math.min(100,Math.max(40,Number(cfg.scale)||100))+'%');
 const fallback=()=>el(p,'div',t('Medien nicht verfügbar – zum Beenden tippen','Media unavailable – tap to dismiss'),'wall-saver-fallback');
 const appendMedia=(node,src)=>{node.classList.add('wall-saver-media');node.addEventListener('error',()=>{if(node.isConnected)node.replaceWith(fallback())},{once:true});saver.append(node);node.src=src};
 if(cfg.mode==='photos'&&s.photoUrl){const img=el(p,'img',null,'wall-saver-photo');img.alt='';appendMedia(img,s.photoUrl)}
 else if(cfg.mode==='camera')liveCamera(p,t,saver,cfg,appendMedia,fallback);
 else if(cfg.mode==='video'){
  const reduced=reducedWallMotion(p);
  if(reduced)saver.append(el(p,'div',t('Video bei reduzierter Bewegung deaktiviert','Video disabled for reduced motion'),'wall-saver-fallback'));
  else if(s.videoKey==='video:'+cfg.source&&s.videoUrl){const video=el(p,'video');video.muted=true;video.autoplay=true;video.loop=true;video.playsInline=true;video.preload='metadata';appendMedia(video,s.videoUrl)}
  else if(s.videoFailed||!cfg.source)saver.append(fallback());else saver.append(el(p,'div',t('Video wird geladen …','Loading video …'),'wall-saver-fallback'))
 }
 else if(cfg.mode==='website'&&!reducedWallMotion(p)){const url=safeHttps(cfg.source);if(url){const frame=el(p,'iframe');frame.title=t('Externe Anzeige','External display');frame.setAttribute('sandbox','allow-scripts');frame.referrerPolicy='no-referrer';frame.tabIndex=-1;frame.className='wall-saver-media';frame.setAttribute('aria-hidden','true');saver.append(frame);frame.src=url;const hint=el(p,'small',t('Externe Anzeige · Falls sie leer bleibt, zum Beenden tippen','External display · If blank, tap to dismiss'),'wall-saver-web-hint');saver.append(hint)}else saver.append(fallback())}
 const info=el(p,'div',null,'wall-saver-info'),overlays=Array.isArray(cfg.overlays)?cfg.overlays:['clock','tasks'];
 if(overlays.includes('clock'))info.append(el(p,'span',clockText(locale),'wall-clock'),el(p,'span',dateText(locale),'wall-date'));
 const open=prefs(p).wall_tasks===false?0:allowedRows(p).filter(r=>!r.done).length;if(overlays.includes('tasks')&&open)info.append(el(p,'span',open+' '+t(open===1?'Aufgabe offen':'Aufgaben offen',open===1?'task open':'tasks open')));
 if(overlays.includes('weather')&&prefs(p).wall_weather===true){const w=p.hass?.states?.[prefs(p).wall_weather_entity],temperature=w?.attributes?.temperature;if(w&&!['unknown','unavailable'].includes(w.state)&&Number.isFinite(temperature)){const condition=weatherCondition(w.state);info.append(el(p,'span',condition[2]+' '+temperature+' '+(w.attributes.temperature_unit||'')+' · '+t(condition[0],condition[1]),'wall-saver-overlay'))}}
 if(overlays.includes('next')&&prefs(p).wall_calendar!==false){const now=Date.now(),next=(s.events||[]).filter(e=>Number.isFinite(Date.parse(e.start))&&Date.parse(e.start)>=now).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start))[0];if(next)info.append(el(p,'span',eventTime(next,t,p.hass?.config?.time_zone)+' · '+(wallAccess(p).privacy==='discreet'?t('Belegt','Busy'):String(next.summary||'')),'wall-saver-overlay'))}
 if(info.childElementCount)saver.append(info);
 const wake=e=>{e.preventDefault();s.saver=false;s.videoUrl='';s.videoPending=null;s.videoFailed=false;s.lastInput=Date.now();s.focusAfter='exit';p.render()};saver.addEventListener('pointerdown',wake);saver.addEventListener('keydown',e=>{if(['Enter',' ','Escape'].includes(e.key))wake(e)});
 root.append(saver);
}
function quickPerson(p,id){return wallAccess(p).kiosk_quick===true&&Array.isArray(p.data?.kiosk_pin_people)&&!!id&&!p.data.kiosk_pin_people.includes(id)}
function renderIdentityLock(p,t,root,kind,locale){
 const s=state(p),panel=el(p,'div',null,'wall-identity-lock');panel.setAttribute('role','region');panel.setAttribute('aria-label',kind==='privacy'?t('Privatsphäre gesperrt','Privacy locked'):t('Kiosk-Anmeldung','Kiosk sign-in'));
 const box=el(p,'div',null,'wall-identity-panel');box.append(el(p,'span',clockText(locale),'wall-clock'),el(p,'span',dateText(locale),'wall-date'),el(p,'h2',kind==='privacy'?t('Privatsphäre geschützt','Privacy protected'):t('Wer nutzt das Wanddisplay?','Who is using the wall display?')));
 if(kind==='kiosk'){
  const choices=el(p,'div',null,'wall-identity-people'),people=p.data?.people||[];
  if(!people.some(x=>x.id===s.identityPerson))s.identityPerson='';
  for(const person of people){const pick=button(p,'',()=>{s.identityPerson=person.id;s.identityError='';if(quickPerson(p,person.id)){signIn('');return}s.focusAfter='identity-pin';p.render()},'wall-identity-person');pick.setAttribute('aria-pressed',String(s.identityPerson===person.id));const avatar=el(p,'span',(person.name||'?')[0].toUpperCase(),'wall-avatar');paintAvatar(p,avatar,person);pick.append(avatar,el(p,'span',person.name));pick.dataset.wallFocus='identity-'+person.id;choices.append(pick)}box.append(choices)
 }
 const label=el(p,'label',kind==='privacy'?t('Wand-PIN','Wall PIN'):t('Persönliche PIN','Personal PIN'),'settings-field'),input=el(p,'input');input.type='password';input.inputMode='numeric';input.autocomplete='off';input.maxLength=8;input.dataset.wallFocus='identity-pin';label.append(input);const needsPin=kind==='privacy'||!quickPerson(p,s.identityPerson);if(needsPin)box.append(label);
 const signIn=async(pin)=>{if(s.identityPending||kind==='kiosk'&&!s.identityPerson)return;const quick=kind==='kiosk'&&quickPerson(p,s.identityPerson);if(!quick&&!/^\d{4,8}$/.test(pin)){s.identityError=t('PIN mit 4–8 Ziffern eingeben.','Enter a 4–8 digit PIN.');p.render();return}const pending={},scope=privacyScope(p),person=s.identityPerson;s.identityPending=pending;s.identityError='';login.disabled=true;const valid=()=>current(p,s)&&p.wallMode&&s.identityPending===pending&&scope===privacyScope(p)&&kind===lockedKind(p,s);
  try{const r=await p.request('wall',{action:kind==='privacy'?'privacy_verify':'kiosk_login',profile:scope,...(quick?{}:{pin}),...(kind==='kiosk'?{person}:{})});if(!valid())return;if(r?.ok&&typeof r.lease==='string'&&Number.isFinite(r.seconds)&&r.seconds>0){s[kind+'Lease']={scope,token:r.lease,person:kind==='kiosk'?person:'',until:Date.now()+r.seconds*1000};s.lastInput=Date.now();s.focusAfter='exit';s.identityError=''}else s.identityError=r?.wait?t('Bitte '+r.wait+' Sekunden warten.','Wait '+r.wait+' seconds.'):t('PIN falsch oder nicht eingerichtet.','PIN incorrect or not configured.')}
  catch{if(valid())s.identityError=t('Anmeldung nicht verfügbar.','Sign-in unavailable.')}
  finally{if(current(p,s)&&p.wallMode&&s.identityPending===pending){s.identityPending=null;p.render()}}};
 const login=button(p,t('Entsperren','Unlock'),()=>{const pin=input.value;input.value='';signIn(pin)},'wall-action-button');login.disabled=!!s.identityPending||kind==='kiosk'&&!s.identityPerson;if(needsPin)box.append(login);
 input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();login.click()}});
 if(s.identityError){const error=el(p,'p',s.identityError);error.setAttribute('role','alert');box.append(error)}
 const exit=button(p,t('Wandmodus beenden','Leave wall display'),()=>requestExit(p),'wall-action-button');exit.dataset.wallFocus='exit';box.append(exit);panel.append(box);root.append(panel)
}
function refreshWarnings(p,t,root){
 if(!root)return;
 const s=state(p),host=root.querySelector(s.saver?'.wall-saver':'.wall-top');
 if(!host||lockedKind(p,s)||s.pinOpen)return;
 const alerts=el(p,'div',null,'wall-alerts');
 for(const id of prefs(p).warning_entities||[]){
  const w=p.hass.states?.[id],a=w?.attributes||{},n=Number(w?.state);
  if(!w||!(w.state==='on'||n>0||['warning','alert','active'].includes(w.state)))continue;
  for(let i=1;i<=Math.min(10,n>0?n:1);i++){
   const key='warning_'+i+'_',title=a[key+'headline']||a[key+'name']||a.headline||a.title||a.friendly_name||id;
   const level=a[key+'level']??a.warning_level??a.level??a.severity??t('Warnung','Warning');
   const banner=el(p,'strong',level+' · '+title);banner.setAttribute('role','alert');alerts.append(banner)
  }
 }
 if(!alerts.childElementCount)alerts.classList.add('is-calm');alerts.append(...leashLines(p,t));
 const old=host.querySelector('.wall-alerts');
 if(old?.textContent===alerts.textContent)return;
 old?.remove();if(alerts.childElementCount)host.prepend(alerts)
}
function wallWhen(p,locale,locked=false){
 const when=el(p,'div',null,'wall-when');
 if(locked||wallSwitch(prefs(p),'wall_clock'))when.append(el(p,'span',clockText(locale),'wall-clock'));
 if(locked||wallSwitch(prefs(p),'wall_date'))when.append(el(p,'span',dateText(locale),'wall-date'));
 return when;
}
function seasonStrip(p){
 if(!prefs(p).wall_season||reducedWallMotion(p)||wallAccess(p).contrast||night(p))return null;
 const symbols=['❄','❄','🌱','🌷','🌼','☀','☀','🌻','🍂','🍁','🍂','❄'],strip=el(p,'div',null,'wall-season');strip.setAttribute('aria-hidden','true');
 for(let i=0;i<3;i++)strip.append(el(p,'span',symbols[new Date().getMonth()]));
 return strip;
}
function wallWidget(p,t,id){
 if(id==='calendar')return calendarIds(p).length?calendarCard(p,t,state(p)):null;
 if(id==='weather')return weatherCard(p,t);
 if(id==='tomorrow'){
  const access=wallAccess(p),chosen=activeProfile(p)?.people,card=sideCard(p,t('Morgen im Blick','Tomorrow at a glance'),[],'');card.lastElementChild.remove();
  // A display that asks who is there, or that hides details, only shows and never plans.
  card.append(tomorrowCard(p,t,{calendars:calendarIds(p),extra:wallRequest(p,state(p)),wall:true,readOnly:!!preview(p)||access.kiosk===true||access.privacy!=='off',discreet:access.privacy==='discreet',people:Array.isArray(chosen)?chosen:null,redraw:()=>redraw(p)}));
  return card;
 }
 if(id==='pets')return petWall(p,t,{allowed:()=>!preview(p)&&!lockedKind(p,state(p))&&(typeof p.accessAllowed==='function'?p.accessAllowed('pet_log')!==false:true),extra:()=>{state(p).lastInput=Date.now();return wallRequest(p,state(p))}});
 const people=activeProfile(p)?.people;return dataWidget(p,t,id,Array.isArray(people)?people:null);
}
// Task columns and main widgets on one side, the widget column on the other.
// The editor asks for both areas even when they are empty, so cards can be dropped there.
function calendarBody(p,t,locale){
 const s=state(p),view=wallView(p),chosen=activeProfile(p)?.people,ids=calendarIds(p),owners=calendarOwners(p,view,ids);
 for(const id of Object.keys(owners))if(!ids.includes(id))delete owners[id];
 const people=(p.data?.people||[]).filter(x=>!Array.isArray(chosen)||chosen.includes(x.id)),body=el(p,'div',null,'wall-body wall-single wall-calendar-body');
 body.append(wallCalendar(p,t,{locale,view,now:preview(p)?null:s.calendar,today:today(p),people,owners,tones:TONES,events:ids.length?s.events:[],error:s.eventsError,discreet:wallAccess(p).privacy==='discreet',
  tasks:(p.data?.rows||[]).filter(r=>!r.skipped&&(!Array.isArray(chosen)||!(p.data?.people||[]).some(x=>x.id===r.person)||chosen.includes(r.person))),
  avatar:(node,person)=>paintAvatar(p,node,person),height:preview(p)?800:p.ownerDocument.defaultView?.innerHeight||800,scroll:preview(p)?null:s.calendarScroll||(s.calendarScroll={}),change:next=>{if(preview(p))return;s.calendar=next;s.lastInput=Date.now();p.render()}}));
 return body;
}
function wallBody(p,t,edit=false,locale=p.hass?.locale?.language||'en'){
 if(p.wallRoom&&!preview(p)){
  const s=state(p),own=p.data?.access?.restricted,rows=own?(p.data.tasks||[]):todayRows(p).filter(r=>r.person===p.wallRoom);
  return roomBody(p,t,{tasks:rows,task:r=>taskButton(p,t,r),calendars:calendarIds(p),events:s.events,error:s.eventsError});
 }
 if(calendarOnly(wallView(p)))return calendarBody(p,t,locale);
 const settings=prefs(p),layout=wallLayout(p),body=el(p,'div',null,'wall-body'),main=el(p,'div',null,'wall-main'),side=el(p,'div',null,'wall-side'),more=el(p,'div',null,'wall-main-widgets');
 applyWallLayout(body,layout);
 if(wallSwitch(settings,'wall_tasks')){
  const people=el(p,'div',null,'wall-people'),cols=columns(p,t);
  if(cols.length)cols.forEach((c,i)=>people.append(personColumn(p,t,c,i)));
  else{const done=el(p,'div',null,'wall-person wall-free');done.append(el(p,'span',t('Heute steht nichts an','Nothing planned today')));people.append(done)}
  main.append(people);
 }
 for(const id of widgetOrder(layout)){
  if(!widgetVisible(settings,id))continue;
  let card=wallWidget(p,t,id);
  if(!card){if(!edit)continue;card=sideCard(p,t(...WALL_WIDGET_LABELS[id]),[],t('Wähle zuerst Kalender für die Startseite oder dieses Profil.','Choose calendars for the dashboard or this profile first.'))}
  card.dataset.wallWidget=id;setWallCardSize(card,layout);(widgetZone(layout,id)==='main'?more:side).append(card);
 }
 if(more.childElementCount||edit)main.append(more);
 if(main.childElementCount)body.append(main);
 if(side.childElementCount||edit)body.append(side);
 if(body.childElementCount<2)body.classList.add('wall-single');
 if(!body.childElementCount)body.append(el(p,'div',t('Keine Widgets ausgewählt','No widgets selected'),'wall-empty'));
 return body;
}
// The unsaved wall for the settings preview and the live editor.
function wallPicture(p,t,locale,edit=false){
 const root=el(p,'div',null,'wall'),top=el(p,'div',null,'wall-top'),strip=seasonStrip(p);
 decorateWall(p,root);top.append(wallWhen(p,locale));if(strip)top.append(strip);
 root.append(top,wallBody(p,t,edit,locale));loadEvents(p);loadForecast(p,t);return root;
}
function renderWall(p,t,locale){
 const s=state(p);const sr=p.shadowRoot;if(!sr||!current(p,s))return;
 // Never render cached content from a previous calendar selection or media folder.
 if(s.eventsKey!==eventsKey(p)){s.events=null;s.eventsError=false}
 if(s.photosFolder!==prefs(p).wall_photos)s.photoUrl='';
 const lockKind=lockedKind(p,s);if(lockKind){s.events=null;s.eventsKey='';s.eventsPending=null;s.saver=false;clearAction(s)}
 const actions=lockKind?[]:experience(p).actions||[],activeAction=actions.find(a=>a.id===s.actionId);if(!activeAction)clearAction(s);
 sr.querySelector('.wall')?.remove();
 const room=!!p.wallRoom&&!lockKind,root=el(p,'div',null,'wall'+(room?' is-room':night(p)?' is-night':''));root.setAttribute('role','region');root.setAttribute('aria-label',t('Wandmodus','Wall display'));root.tabIndex=-1;decorateWall(p,root);
 if(room){root.classList.remove('is-calendar');if(roomRecord(p).view?.eink)root.dataset.wallEink=root.dataset.wallMotion='true'}
 const top=el(p,'div',null,'wall-top');const when=wallWhen(p,locale,lockKind);
 const exit=button(p,'',()=>requestExit(p),'wall-exit');exit.innerHTML=state(p).pin===false?EXIT:LOCK;exit.setAttribute('aria-label',t('Wandmodus beenden','Leave wall display'));exit.title=t('Wandmodus beenden','Leave wall display');exit.dataset.wallFocus='exit';
 const controls=el(p,'div',null,'wall-session');if(!room)top.append(when);
 if(!lockKind&&!room){const strip=seasonStrip(p),pick=profileSwitch(p,t);if(strip)top.append(strip);if(pick)controls.append(pick)}
 if(!lockKind&&wallAccess(p).privacy==='locked'){const b=button(p,t('Privat sperren','Lock privacy'),()=>{dropWallLeases(p,s);p.render()},'wall-action-button');b.dataset.wallFocus='privacy-lock';top.append(b)}if(!lockKind&&wallAccess(p).kiosk){const person=(p.data?.people||[]).find(x=>x.id===s.kioskLease?.person);const b=button(p,'',()=>{dropWallLeases(p,s,'kiosk');s.identityPerson='';s.identityError='';s.focusAfter=person?'identity-'+person.id:'exit';p.render()},'wall-action-button wall-profile-switch');const avatar=el(p,'span',(person?.name||'?').trim().charAt(0).toUpperCase(),'wall-avatar');if(person)paintAvatar(p,avatar,person);b.append(avatar,el(p,'span',person?.name||'','wall-profile-name'),el(p,'span',t('Wechseln','Switch'),'wall-profile-hint'));b.setAttribute('aria-label',t('Profil wechseln, aktiv: ','Switch profile, active: ')+(person?.name||''));b.dataset.wallFocus='kiosk-logout';controls.append(b)}if(actions.length){const shortcuts=el(p,'div',null,'wall-quick-actions');for(const action of actions){const b=button(p,action.title,()=>{clearAction(s);s.actionId=action.id;s.focusAfter=isProtected(action)?'action-pin':'action-close';s.lastInput=Date.now();p.render()},'wall-action-button');b.dataset.wallFocus='action-'+action.id;shortcuts.append(b)}top.append(shortcuts)}controls.append(exit);top.append(controls);root.append(top);
 const body=lockKind?el(p,'div',null,'wall-body'):wallBody(p,t,false,locale);
 if(lockKind){top.remove();renderIdentityLock(p,t,root,lockKind,locale)}else root.append(body);
 if(s.saver)renderSaver(p,t,root,locale);
 if(s.pinOpen)renderPin(p,t,root);
 else if(activeAction&&!s.saver)renderQuickAction(p,t,root,activeAction);
 root.addEventListener('pointerdown',()=>{s.lastInput=Date.now()},true);
 root.addEventListener('keydown',e=>{
  s.lastInput=Date.now();
  if(s.pinOpen&&!s.verifying){
   if(e.key==='Escape'){e.preventDefault();s.pinOpen=false;s.pinValue='';s.pinError='';s.focusAfter='exit';p.render();return}
   if(s.pin===true&&/^\d$/.test(e.key)){e.preventDefault();if(s.pinValue.length<8){s.pinValue+=e.key;s.pinError='';p.render()}return}
   if(s.pin===true&&e.key==='Backspace'){e.preventDefault();s.pinValue=s.pinValue.slice(0,-1);s.pinError='';p.render();return}
   if(s.pin===true&&e.key==='Enter'&&e.target?.dataset?.wallFocus!=='pin-x'&&e.target?.tagName!=='BUTTON'){e.preventDefault();if(s.pinValue.length>=4)submitPin(p,t);return}
  }
  if(e.key==='Escape'&&dismissWallAction(p,s)){e.preventDefault();e.stopPropagation();return}
  if(e.key==='Tab'){
   const scope=s.pinOpen?root.querySelector('.wall-pin'):lockKind?root.querySelector('.wall-identity-lock'):s.saver?root.querySelector('.wall-saver'):activeAction?root.querySelector('.wall-action-overlay'):root;
   const targets=[...(scope?.matches('[tabindex="0"]')?[scope]:[]),...(scope?.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]')||[])].filter(n=>n.getClientRects().length);
   if(targets.length){const i=targets.indexOf(sr.activeElement);if(i<0||(!e.shiftKey&&i===targets.length-1)||(e.shiftKey&&i===0)){e.preventDefault();targets[e.shiftKey?targets.length-1:0].focus()}}
  }
 });
 for(const node of [...sr.children]){if(node.tagName==='STYLE')continue;if(lockKind){node.remove();continue}if(node.inert)continue;node.inert=true;node.dataset.wallInert='true'}
 if(s.saver||s.pinOpen||activeAction){top.inert=true;body.inert=true}if(s.pinOpen&&lockKind)root.querySelector('.wall-identity-lock').inert=true;
 if(s.pinOpen){const saver=root.querySelector('.wall-saver');if(saver)saver.inert=true}
 if(!sr.querySelector('style[data-wall-mode]')){const style=el(p,'style');style.dataset.wallMode='';style.textContent=WALL_STYLE;sr.append(style)}
 sr.append(root);refreshWarnings(p,t,root);
 // A column that scrolls but holds nothing to press is otherwise out of reach for the keyboard.
 for(const [selector,name] of [['.wall-main',t('Aufgaben','Tasks')],['.wall-side',t('Weitere Inhalte','More content')]]){const n=root.querySelector(selector);if(n&&n.scrollHeight>n.clientHeight+1&&!n.querySelector('button,a[href],input,select')){n.tabIndex=0;n.dataset.wallFocus=selector.slice(1);n.setAttribute('role','group');n.setAttribute('aria-label',name)}}
 const scope=s.pinOpen?root.querySelector('.wall-pin'):lockKind?root.querySelector('.wall-identity-lock'):s.saver?root.querySelector('.wall-saver'):activeAction?root.querySelector('.wall-action-overlay'):root;
 const focusKey=s.focusAfter||s.lastFocus;s.focusAfter=null;
 const candidates=[...(scope?.matches('[data-wall-focus]')?[scope]:[]),...(scope?.querySelectorAll('[data-wall-focus]')||[])].filter(n=>!n.disabled&&!n.closest('[inert]'));
 const next=candidates.find(n=>n.dataset.wallFocus===focusKey)||(scope===root?root:candidates[0]||scope);
 if(next)next.focus({preventScroll:true});
 // WebKit can move focus out of the shadow tree when native fullscreen changes.
 // Capture Escape at the document while a quick-action modal is active; never
 // dismiss a PIN/identity lock or the wall itself. Remove the listener on exit.
 if(!s.escapeListener){s.escapeListener=e=>{if(e.key==='Escape'&&dismissWallAction(p,s)){e.preventDefault();e.stopPropagation()}};p.ownerDocument?.addEventListener('keydown',s.escapeListener,true)}
 // Native fullscreen can consume Escape before a DOM key event is delivered.
 // Close only a quick action on an observed fullscreen exit; keep wall/locks.
 // Recover focus if the browser moved it away.
 if(!s.fullscreenListener){
  s.nativeFullscreen=ownsFullscreen(p);
  s.fullscreenListener=()=>{
   if(!current(p,s)||!p.wallMode)return;
   const was=s.nativeFullscreen;s.nativeFullscreen=ownsFullscreen(p);
   if(was&&!s.nativeFullscreen&&dismissWallAction(p,s))return;
   const wall=sr.querySelector('.wall'),surface=s.pinOpen?wall?.querySelector('.wall-pin'):lockedKind(p,s)?wall?.querySelector('.wall-identity-lock'):s.saver?wall?.querySelector('.wall-saver'):s.actionId?wall?.querySelector('.wall-action-overlay'):wall;
   if(!surface||surface.contains(sr.activeElement)||surface===sr.activeElement)return;
   const target=surface.querySelector('button:not(:disabled),[tabindex="0"]')||surface;
   target.focus({preventScroll:true});
  };
  p.ownerDocument?.addEventListener('fullscreenchange',s.fullscreenListener,true)
 }
 if(!s.visibilityListener){s.visibilityListener=()=>{if(current(p,s)&&p.wallMode&&p.ownerDocument.hidden){dropWallLeases(p,s);clearAction(s);s.videoUrl='';s.videoPending=null;s.saver=false;p.render()}};p.ownerDocument.addEventListener('visibilitychange',s.visibilityListener,true)}
 if(!p.wallTimer)p.wallTimer=setInterval(()=>tick(p,t,locale),15000);
 loadEvents(p);loadForecast(p,t);if(s.saver&&experience(p).mode==='video')loadSaverVideo(p,t);
}
function tick(p,t,locale){
 if(!p.wallMode||!p.isConnected||!canWall(p)){clearWall(p);return}
 const s=state(p);const idle=Number(prefs(p).wall_idle??5),a=wallAccess(p);
 if((s.privacyLease&&!leaseValid(p,s,'privacy'))||(s.kioskLease&&!leaseValid(p,s,'kiosk'))||((s.privacyLease||s.kioskLease)&&Date.now()-s.lastInput>=a.idle_lock*60000)){dropWallLeases(p,s);p.render()}
 if(s.actionResult&&Date.now()>=s.actionExpires){s.actionResult=null;s.actionExpires=0;s.focusAfter='action-pin';p.render()}
 // Left alone for a while, the calendar returns to today and the chosen view.
 if(s.calendar&&Date.now()-s.lastInput>=CALENDAR_HOME){s.calendar=null;p.render()}
 if(p.wallRoom&&!lockedKind(p,s)){roomTick(p);loadEvents(p);keepAwake(p);return}
 for(const n of p.shadowRoot.querySelectorAll('.wall-clock'))n.textContent=clockText(locale);
 for(const n of p.shadowRoot.querySelectorAll('.wall-date'))n.textContent=dateText(locale);
 p.shadowRoot.querySelector('.wall')?.classList.toggle('is-night',night(p));
 if(lockedKind(p,s)){keepAwake(p);return}
 if(!s.saver&&!s.pinOpen&&!s.actionId&&idle>0&&Date.now()-s.lastInput>=idle*60000){s.saver=true;s.photoAt=Date.now();p.render();if(experience(p).mode==='photos')nextPhoto(p);return}
 if(s.saver&&Date.now()-(s.photoAt||0)>=PHOTO_MS){s.photoAt=Date.now();const cfg=experience(p);if(cfg.mode==='photos')nextPhoto(p);if(cfg.mode==='camera'){const img=p.shadowRoot?.querySelector('[data-wall-camera]'),src=entityMedia(p,cfg.source,'camera');if(img&&src){const u=new URL(src);u.searchParams.set('_wall',String(Date.now()));img.src=u.href}}}
 refreshWarnings(p,t,p.shadowRoot.querySelector('.wall'));refreshWeather(p,t);loadForecast(p,t);
 loadEvents(p);keepAwake(p);
}

// ---- settings: wall group and import group ---------------------------------
// Avatar uploads are draft changes, saved by the existing authorized configure transaction.
async function resizeAvatar(p,file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error('invalid image');
 const u=URL.createObjectURL(file);
 try{
  const image=el(p,'img');await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=u});
  const w=image.naturalWidth,h=image.naturalHeight;if(!w||!h||w*h>40_000_000)throw Error('invalid image');
  const canvas=el(p,'canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('canvas unavailable');
  const d=Math.min(w,h);ctx.fillStyle='#ffffff';ctx.fillRect(0,0,128,128);ctx.drawImage(image,(w-d)/2,(h-d)/2,d,d,0,0,128,128);
  const encoded=canvas.toDataURL('image/png').split(',')[1];if(!uploadedAvatar(encoded))throw Error('invalid image');return encoded
 }finally{URL.revokeObjectURL(u)}
}
function bindMemberAvatars(p,t){
 const sr=p.shadowRoot;if(!sr)return;
 if(p.tab==='people-view'){
  const rows=sr.querySelectorAll('main .catalog-row');(p.data?.people||[]).forEach((person,i)=>paintAvatar(p,rows[i]?.querySelector('.avatar'),person));return
 }
 if(p.tab!=='settings'||p.editTab!=='people'||!p.draft||p.data?.access?.restricted||p.wizard)return;
 const draft=p.draft,scope=wallScope(p);
 for(const card of sr.querySelectorAll('.person-editor-card')){
  const id=card.querySelector('[data-kind="people"][data-field="name"]')?.dataset.id,person=draft.people.find(x=>x.id===id);if(!person)continue;
  const avatar=card.querySelector('.person-card-heading .avatar');paintAvatar(p,avatar,person);
  if(card.querySelector('[data-avatar-upload]'))continue;
  const row=el(p,'div',null,'member-avatar-controls'),label=el(p,'label',t('Profilbild','Profile photo'),'settings-field'),input=el(p,'input'),status=el(p,'small','');
  input.type='file';input.accept='image/jpeg,image/png,image/webp';input.dataset.avatarUpload='';status.setAttribute('role','status');
  const active=()=>p.draft===draft&&wallScope(p)===scope&&card.isConnected&&draft.people.includes(person);
  input.addEventListener('input',e=>e.stopPropagation());
  input.addEventListener('change',async e=>{e.stopPropagation();const file=input.files?.[0];if(!file)return;input.disabled=true;remove.disabled=true;status.textContent=t('Bild wird verarbeitet …','Processing photo …');try{const encoded=await resizeAvatar(p,file);if(!active())return;person.avatar=encoded;p.render()}catch{if(active())status.textContent=t('Bild konnte nicht geladen werden. JPG, PNG oder WebP bis 10 MB wählen.','Could not load photo. Choose JPG, PNG or WebP up to 10 MB.')}finally{if(active()){input.disabled=false;remove.disabled=!person.avatar;input.value=''}}});
  const remove=button(p,t('Profilbild entfernen','Remove profile photo'),()=>{if(!active())return;person.avatar='';p.render()},'danger');remove.disabled=!person.avatar;
  label.append(input);row.append(label,remove,status);card.querySelector('.person-card-heading')?.after(row)
 }
}
// All setup controls stay in the regular settings view, never inside .wall.
// Profiles use a flat page picker. Only the shared settings need disclosures.
function wallEditorFields(p,host,profile,key,title){
 const fields=el(p,'div',null,'wall-experience-fields');
 if(profile)host.append(fields);
 else{
  const details=el(p,'details',null,'wall-experience-editor');
  details.dataset[key]='';
  details.append(el(p,'summary',title),fields);host.append(details);
 }
 return fields;
}
function bindExperienceEditor(p,t,host,value,save,profile=false,inherited=null,profileId=''){
 const body=wallEditorFields(p,host,profile,'wallExperienceEditor',t('Bildschirmschoner & Schnellaktionen','Screensaver & quick actions'));
 const defaults={mode:'photos',source:'',position:'bottom-left',fit:'cover',scale:100,overlays:['clock','tasks'],actions:[]};
 let config={...defaults,...structuredClone(value||inherited||{})};
 const changed=()=>{save(structuredClone(config));p.updateSettingsSavebar?.()};
 const draw=()=>{
  body.replaceChildren();
  if(profile){const l=el(p,'label',null,'checkline'),i=el(p,'input');i.type='checkbox';i.checked=!!value;i.addEventListener('change',e=>{e.stopPropagation();if(i.checked){value=structuredClone(config);changed()}else{value=null;save(null);config={...defaults,...structuredClone(inherited||{})};p.updateSettingsSavebar?.()}draw()});l.append(i,p.ownerDocument.createTextNode(' '+t('Eigene Einstellungen für dieses Profil','Override settings for this profile')));body.append(l);if(!value)return}
  const select=(title,choices,current,onChange)=>{const label=el(p,'label',title,'settings-field'),input=el(p,'select');for(const [v,name] of choices){const option=el(p,'option',name);option.value=v;input.append(option)}input.value=current;input.addEventListener('change',e=>{e.stopPropagation();onChange(input.value)});label.append(input);body.append(label);return input};
  const textField=(title,current,onChange,placeholder='',multiline=false)=>{const label=el(p,'label',title,'settings-field'),input=el(p,multiline?'textarea':'input');if(!multiline)input.type='text';else input.rows=3;input.maxLength=multiline?2000:500;input.value=current||'';input.placeholder=placeholder;input.addEventListener('input',e=>{e.stopPropagation();onChange(input.value);changed()});input.addEventListener('change',e=>e.stopPropagation());label.append(input);body.append(label);return input};
  const entities=(domain,current,onChange)=>{const ids=Object.keys(p.hass?.states||{}).filter(x=>x.startsWith(domain+'.')).sort();if(current&&!ids.includes(current))ids.push(current);return select(t('Entität','Entity'),[['',t('Auswählen','Choose')],...ids.map(id=>[id,p.hass?.states?.[id]?.attributes?.friendly_name||id])],current,onChange)};
  select(t('Bildschirmschoner','Screensaver'),[['photos',t('Fotos aus Medienordner','Photos from media folder')],['video',t('Video aus HA-Medien','Video from HA media')],['camera',t('Kamera (Live-Stream)','Camera (live stream)')],['website',t('Externe HTTPS-Webseite','External HTTPS website')],['clock',t('Nur Uhr / Widgets','Clock / widgets only')]],config.mode,v=>{config.mode=v;config.source='';changed();draw()});
  if(config.mode==='video')textField(t('Video-Medien-ID','Video media ID'),config.source,v=>config.source=v,'media-source://media_source/local/video.mp4');
  if(config.mode==='camera')entities('camera',config.source,v=>{config.source=v;changed()});
  if(config.mode==='website'){textField(t('HTTPS-Adresse','HTTPS address'),config.source,v=>config.source=v,'https://photos.example.local/frame');body.append(el(p,'small',t('Webseiten müssen Einbettung erlauben. Keine Zugangsdaten, Tokens oder privaten URLs eintragen.','Sites must permit embedding. Do not enter credentials, tokens or private URLs.')))}
  if(config.mode!=='clock'){
   select(t('Medienformat','Media fit'),[['cover',t('Füllend','Cover')],['contain',t('Einpassen','Contain')]],config.fit,v=>{config.fit=v;changed()});
   const label=el(p,'label',t('Mediengröße','Media size'),'settings-field'),range=el(p,'input'),amount=el(p,'small',config.scale+' %');range.type='range';range.min='40';range.max='100';range.value=String(config.scale);range.addEventListener('input',e=>{e.stopPropagation();config.scale=Number(range.value);amount.textContent=range.value+' %';changed()});range.addEventListener('change',e=>e.stopPropagation());label.append(range,amount);body.append(label)
  }
  body.append(el(p,'h3',t('Widgets im Bildschirmschoner','Screensaver widgets')));
  const positions=[['top-left','Oben links','Top left'],['top-center','Oben mittig','Top center'],['top-right','Oben rechts','Top right'],['center-left','Mitte links','Center left'],['center','Mitte','Center'],['center-right','Mitte rechts','Center right'],['bottom-left','Unten links','Bottom left'],['bottom-center','Unten mittig','Bottom center'],['bottom-right','Unten rechts','Bottom right']];
  const grid=el(p,'div',null,'wall-position-grid');for(const [v,de,en] of positions){const b=button(p,'',()=>{config.position=v;changed();draw()});b.setAttribute('aria-label',t(de,en));b.setAttribute('aria-pressed',String(config.position===v));grid.append(b)}body.append(grid);
  for(const [key,de,en] of [['clock','Uhrzeit und Datum','Clock and date'],['tasks','Offene Aufgaben','Open tasks'],['weather','Wetter','Weather'],['next','Nächster Termin','Next appointment']]){const l=el(p,'label',null,'checkline'),i=el(p,'input');i.type='checkbox';i.checked=config.overlays.includes(key);i.addEventListener('change',e=>{e.stopPropagation();config.overlays=i.checked?[...new Set([...config.overlays,key])]:config.overlays.filter(x=>x!==key);changed()});l.append(i,p.ownerDocument.createTextNode(' '+t(de,en)));body.append(l)}
  body.append(el(p,'h3',t('Schnellaktionen','Quick actions')),el(p,'small',t('Öffentliche Inhalte sind für alle berechtigten Betrachter sichtbar. Geschützte Notizen und eigene WLAN-QR-Codes werden separat gespeichert und benötigen eine PIN.','Public content is visible to authorized viewers. Protected notes and generated Wi-Fi QR codes are stored separately and require a PIN.')));
  const add=button(p,t('Button hinzufügen','Add button'),()=>{if(config.actions.length>=8)return;config.actions.push({id:'action-'+Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join(''),kind:'info',title:t('Information','Information'),content:''});changed();draw()});add.disabled=config.actions.length>=8;body.append(add);
  for(const action of config.actions){
   const item=el(p,'div',null,'wall-quick-editor'),title=textField(t('Button-Titel','Button title'),action.title,v=>action.title=v);title.maxLength=60;item.append(title.parentNode);
   const kind=select(t('Art','Type'),[['info',t('Information','Information')],['contacts',t('Notfallkontakte','Emergency contacts')],['babysitter',t('Babysitter','Babysitter')],['link',t('Externer Link','External link')],['wifi',t('Gäste-WLAN QR-Code (HA-Bild)','Guest Wi-Fi QR code (HA image)')],['wifi_local',t('Gäste-WLAN QR-Code erstellen','Generate guest Wi-Fi QR code')],['private',t('Geschützte Notiz','Protected note')]],action.kind,v=>{action.kind=v;action.content='';changed();draw()});item.append(kind.parentNode);
   if(isProtected(action)){
    const savedCfg=profile?p.data?.preferences?.wall_profiles?.find(x=>x.id===profileId)?.experience:p.data?.preferences?.wall_experience;
    const saved=savedCfg?.actions?.some(x=>x.id===action.id&&x.kind===action.kind),admin=p.hass?.user?.is_admin===true;
    item.append(el(p,'small',saved?t('Geheimnis separat ändern. Bestehende Werte werden nicht geladen.','Change secret separately. Existing values are not loaded.'):t('Zuerst Button und Einstellungen speichern, dann erneut öffnen.','Save button and settings first, then reopen.')));
    if(saved&&admin){
     const fields=el(p,'div',null,'wall-secret-fields'),status=el(p,'small','');status.setAttribute('role','status');
     const field=(title,type='text')=>{const label=el(p,'label',title,'settings-field'),input=el(p,type==='textarea'?'textarea':'input');if(type!=='textarea')input.type=type;input.autocomplete='off';input.maxLength=type==='textarea'?2000:128;for(const event of ['input','change'])input.addEventListener(event,e=>e.stopPropagation());label.append(input);fields.append(label);return input};
     let note,ssid,password,auth,hidden;
     if(action.kind==='private')note=field(t('Geschützter Text','Protected text'),'textarea');
     else{ssid=field(t('WLAN-Name (SSID)','Network name (SSID)'));password=field(t('WLAN-Passwort','Wi-Fi password'),'password');const authLabel=el(p,'label',t('Verschlüsselung','Security'),'settings-field');auth=el(p,'select');for(const [v,n] of [['WPA','WPA/WPA2'],['nopass',t('Offen','Open')]]){const o=el(p,'option',n);o.value=v;auth.append(o)}auth.addEventListener('change',e=>{e.stopPropagation();password.disabled=auth.value==='nopass';if(password.disabled)password.value=''});authLabel.append(auth);fields.append(authLabel);const l=el(p,'label',null,'checkline');hidden=el(p,'input');hidden.type='checkbox';hidden.addEventListener('change',e=>e.stopPropagation());l.append(hidden,p.ownerDocument.createTextNode(' '+t('Verstecktes WLAN','Hidden network')));fields.append(l)}
     const update=async(clear)=>{if(p.settingsDirty?.()){status.textContent=t('Zuerst alle Einstellungen speichern.','Save all settings first.');return}if(!p.hass?.user?.is_admin)return;const payload={action:clear?'secret_clear':'secret_set',profile:profile?profileId:'',id:action.id,token:p.token||''};if(!clear)payload.secret=action.kind==='private'?note.value:{ssid:ssid.value,password:password.value,auth:auth.value,hidden:hidden.checked};if(note)note.value='';if(password)password.value='';if(ssid)ssid.value='';saveSecret.disabled=deleteSecret.disabled=true;
      try{await p.request('wall',payload);status.textContent=clear?t('Inhalt entfernt.','Content removed.'):t('Inhalt gespeichert.','Content saved.');p.load?.(true)}catch{status.textContent=t('Speichern nicht möglich. Berechtigung und Eingaben prüfen.','Unable to save. Check permissions and input.')}finally{saveSecret.disabled=deleteSecret.disabled=false}};
     const saveSecret=button(p,t('Geschützten Inhalt speichern','Save protected content'),()=>update(false)),deleteSecret=button(p,t('Geschützten Inhalt löschen','Delete protected content'),async()=>{if(await p.confirmDialog(t('Geschützten Inhalt wirklich löschen?','Delete protected content?')))update(true)},'danger');fields.append(saveSecret,deleteSecret,status);item.append(fields)
    }
   }else{const content=action.kind==='wifi'?entities('image',action.content,v=>{action.content=v;changed()}):textField(action.kind==='link'?t('HTTPS-Adresse','HTTPS address'):t('Inhalt','Content'),action.content,v=>action.content=v,'',action.kind!=='link');item.append(content.parentNode)}
   item.append(button(p,t('Button entfernen','Remove button'),()=>{config.actions=config.actions.filter(x=>x.id!==action.id);changed();draw()},'danger'));body.append(item)
  }
 };
 draw();return body
}
// Named profiles are part of the existing settings draft, not a second wall mode.
function bindAccessibility(p,t,host,value,save,inherited=null,profile=false){
 const body=wallEditorFields(p,host,profile,'wallAccessibilityEditor',t('Datenschutz & Bedienhilfen','Privacy & accessibility'));
 let cfg={...ACCESS_DEFAULTS,...(value||inherited||{})};
 const change=(key,v)=>{cfg[key]=v;save({...cfg});p.updateSettingsSavebar?.()};
 const draw=()=>{body.replaceChildren();if(profile){const l=el(p,'label',null,'checkline'),i=el(p,'input');i.type='checkbox';i.checked=!!value;i.addEventListener('change',e=>{e.stopPropagation();value=i.checked?{...cfg}:null;save(value);if(!value)cfg={...ACCESS_DEFAULTS,...(inherited||{})};p.updateSettingsSavebar?.();draw()});l.append(i,p.ownerDocument.createTextNode(' '+t('Eigene Bedienhilfen und Privatsphäre','Override privacy and accessibility')));body.append(l);if(!value)return}
 const select=(title,key,options)=>{const l=el(p,'label',title,'settings-field'),i=el(p,'select');for(const [v,de,en] of options){const o=el(p,'option',t(de,en));o.value=v;i.append(o)}i.value=cfg[key];i.addEventListener('change',e=>{e.stopPropagation();change(key,i.value)});l.append(i);body.append(l)};
 select(t('Kalender und Privatsphäre','Calendar and privacy'),'privacy',[['off','Normal','Normal'],['discreet','Diskret – nur Zeiten','Discreet – times only'],['locked','Privat – Wand-PIN','Private – wall PIN']]);
 body.append(el(p,'small',t('Privat sperrt die gesamte Anzeige. Eine Wand-PIN ist erforderlich. Das ist Sichtschutz, keine Änderung der HA-Berechtigungen.','Private mode locks the entire display. A wall PIN is required. This is display privacy, not a change to HA permissions.')));
 for(const [key,de,en] of [['kiosk','Persönliche Kiosk-Anmeldung','Personal kiosk sign-in'],['kiosk_quick','Schneller Profilwechsel ohne PIN für Personen ohne persönliche PIN','Quick profile switch without PIN for people without a personal PIN'],['contrast','Hoher Kontrast','High contrast'],['eink','E-Ink','E-ink'],['patterns','Formen und Muster','Shapes and patterns'],['reduced_motion','Reduzierte Bewegung','Reduced motion'],['large_targets','Große Schaltflächen','Large touch targets']]){const l=el(p,'label',null,'checkline'),i=el(p,'input');i.type='checkbox';i.checked=cfg[key];i.addEventListener('change',e=>{e.stopPropagation();change(key,i.checked)});l.append(i,p.ownerDocument.createTextNode(' '+t(de,en)));body.append(l)}
 select(t('Schriftart','Font'),'font',[['system','System','System'],['sans','Gut lesbare Sans-Serif','Readable sans-serif'],['serif','Serif','Serif'],['mono','Feste Zeichenbreite','Monospace']]);
 for(const [key,de,en,min,max,step,suffix] of [['idle_lock','Sperren nach (Minuten)','Lock after (minutes)',1,30,1,' min'],['text_scale','Textgröße','Text size',100,160,5,' %'],['opacity','Kartendeckkraft','Card opacity',70,100,5,' %']]){const l=el(p,'label',t(de,en),'settings-field'),i=el(p,'input'),amount=el(p,'small',cfg[key]+suffix);i.type='range';i.min=String(min);i.max=String(max);i.step=String(step);i.value=String(cfg[key]);i.addEventListener('input',e=>{e.stopPropagation();amount.textContent=i.value+suffix;change(key,Number(i.value))});i.addEventListener('change',e=>e.stopPropagation());l.append(i,amount);body.append(l)}
 };draw();return body
}
function bindKioskPins(p,t,host){
 if(!p.hass?.user?.is_admin||!p.data?.settings_unlocked||host.querySelector('[data-wall-kiosk-admin]'))return;
 const details=el(p,'details',null,'wall-experience-editor');details.dataset.wallKioskAdmin='';details.append(el(p,'summary',t('Persönliche Kiosk-PINs','Personal kiosk PINs')));
 details.append(el(p,'small',t('Die PINs identifizieren Haushaltspersonen am Wanddisplay, ohne HA-Rechte zu ändern.','PINs identify household members at the wall display without changing HA permissions.')));
 for(const person of p.data?.people||[]){const row=el(p,'div',null,'wall-secret-fields'),label=el(p,'label',person.name,'settings-field'),input=el(p,'input'),status=el(p,'small','');input.type='password';input.inputMode='numeric';input.maxLength=8;input.autocomplete='off';input.addEventListener('input',e=>e.stopPropagation());input.addEventListener('change',e=>e.stopPropagation());label.append(input);row.append(label);
 const update=async(clear)=>{if(!clear&&!/^\d{4,8}$/.test(input.value)){status.textContent=t('4–8 Ziffern erforderlich.','4–8 digits required.');return}if(p.settingsDirty?.()){status.textContent=t('Zuerst Einstellungen speichern.','Save settings first.');return}const pin=clear?'':input.value;input.value='';try{await p.request('wall',{action:'kiosk_pin_set',person:person.id,pin,token:p.token||''});status.textContent=clear?t('PIN entfernt.','PIN removed.'):t('PIN gespeichert.','PIN saved.');p.load?.(true)}catch{status.textContent=t('PIN konnte nicht gespeichert werden.','Unable to save PIN.')}};
 row.append(button(p,t('PIN speichern','Save PIN'),()=>update(false)),button(p,t('PIN entfernen','Remove PIN'),async()=>{if(await p.confirmDialog(t('Persönliche PIN entfernen?','Remove personal PIN?')))update(true)},'danger'),status);details.append(row)}
 const audit=el(p,'div',null,'wall-kiosk-audit');details.append(button(p,t('Letzte Aufgabenaktionen anzeigen','Show recent task actions'),async()=>{audit.replaceChildren();try{const r=await p.request('wall',{action:'kiosk_audit',token:p.token||''});for(const event of (r?.events||[]).slice().reverse()){const person=(p.data?.people||[]).find(x=>x.id===event.person),task=(p.data?.rows||[]).find(x=>x.id===event.task);audit.append(el(p,'p',[new Date(event.at).toLocaleString(),person?.name||event.person,task?.name||event.task,event.done?t('Erledigt','Completed'):t('Wieder geöffnet','Reopened')].join(' · ')))}if(!audit.childElementCount)audit.append(el(p,'small',t('Keine Aktionen','No actions')))}catch{audit.append(el(p,'small',t('Protokoll nicht verfügbar','Audit unavailable')))}}),audit);host.append(details)
}
// Keep UI selection scoped to this draft, outside the persisted preferences.
const profileEditors=new WeakMap();
function bindWallProfiles(p,t,host,draft,locale){
 if(!host||host.querySelector('[data-wall-profiles]'))return;
 const section=el(p,'div',null,'wall-content-settings');section.dataset.wallProfiles='';
 const profiles=Array.isArray(draft.wall_profiles)?draft.wall_profiles:[];
 const ui=profileEditors.get(draft)||{id:'',page:'content'};
 profileEditors.set(draft,ui);
 const profile=profiles.find(x=>x.id===ui.id);
 const head=el(p,'div',null,'wall-profiles-head');
 const picker=el(p,'label',t('Wanddisplay-Profil','Wall display profile')),selectProfile=el(p,'select');
 selectProfile.dataset.wallProfilePicker='';
 for(const item of [{id:'',name:t('Standard für alle Geräte','Default for all devices')},...profiles]){
  const option=el(p,'option',item.name);option.value=item.id;selectProfile.append(option);
 }
 selectProfile.value=profile?.id||'';
 selectProfile.addEventListener('change',e=>{
  e.stopPropagation();ui.id=selectProfile.value;ui.page='content';rerender();
  host.querySelector('[data-wall-profile-picker]')?.focus({preventScroll:true});
 });
 picker.append(selectProfile);head.append(picker);section.append(head);
 if(profiles.length){
  const line=el(p,'label',null,'checkline setting-switch'),input=el(p,'input');input.type='checkbox';input.setAttribute('role','switch');input.dataset.wallProfileSwitch='';input.checked=draft.wall_profile_switch!==false;
  input.addEventListener('change',e=>{e.stopPropagation();draft.wall_profile_switch=input.checked;p.updateSettingsSavebar?.()});line.append(input,el(p,'span',t('Profil direkt am Display wechseln','Switch profiles on the display')));section.append(line);
 }
 host.classList.toggle('editing-wall-profile',!!profile);
 // What the display shows right now, with the unsaved changes. A tap opens the live editor.
 const profileId=profile?.id||'',api={picture:edit=>wallPicture(p,t,locale,edit),calendars:()=>calendarIds(p)},edit=()=>openWallEditor(p,t,api,{draft,profileId});
 const live=button(p,t('Live anpassen','Arrange live'),edit,'active');live.dataset.wallLive='';
 const actions=el(p,'div',null,'wall-live-actions'),start=profile?null:host.querySelector('[data-wall-start]');actions.append(live);if(start)actions.append(start);
 if(!profiles.length)section.append(el(p,'small',t('Mehrere Tablets? Mit + Profil bekommt jedes seine eigene Anzeige, zum Beispiel im Kinderzimmer.','Several tablets? With + Profile each one gets its own display, for example in a child’s room.')));
 section.append(mountWallPreview(p,t,api,{draft,profileId,open:edit}),actions);
 // The background belongs next to the picture of the display, for the default and for each profile.
 const scene=el(p,'details',null,'wall-experience-editor wall-background-editor');scene.dataset.wallBackgroundEditor='';scene.open=!!ui.scene;scene.addEventListener('toggle',()=>{ui.scene=scene.open});
 scene.append(el(p,'summary',t('Hintergrund','Background')),backgroundPicker(p,t,{value:profile?profile.background:effectiveBackground(draft,null),fallback:profile?effectiveBackground(draft,null):null,change:next=>{if(!profile)draft.wall_background=next||{};else if(next)profile.background=next;else delete profile.background;p.updateSettingsSavebar?.();p.wallPreview?.refresh()}}));
 section.append(scene);
 const labels=Object.fromEntries(WALL_WIDGETS.map(id=>[id,t(...WALL_WIDGET_LABELS[id])]));
 const rerender=()=>{const start=section.querySelector('[data-wall-start]');if(start)host.prepend(start);section.remove();bindWallProfiles(p,t,host,draft,locale);p.updateSettingsSavebar?.()};
 const add=button(p,t('+ Profil','+ Profile'),()=>{if(profiles.length>=12)return;if(!Array.isArray(draft.wall_profiles))draft.wall_profiles=profiles;const id='wall-'+Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('');ui.id=id;ui.page='content';profiles.push({id,name:t('Wanddisplay','Wall display')+' '+(profiles.length+1),settings:{},order:[...WALL_WIDGETS],size:'balanced',width_percent:null,card_sizes:{},density:'normal',people:null,calendars:null});rerender()});add.disabled=profiles.length>=12;add.setAttribute('aria-label',t('Profil hinzufügen','Add profile'));head.append(add);
 if(profile){
  const card=el(p,'div',null,'wall-profile-editor');
  const content=el(p,'div',null,'wall-profile-content'),layout=el(p,'div',null,'wall-profile-layout');
  const tabs=el(p,'div',null,'wall-profile-tabs');
  tabs.setAttribute('role','group');tabs.setAttribute('aria-label',t('Profil bearbeiten','Edit profile'));
  const switches=el(p,'div',null,'wall-profile-switches');
  const filters=el(p,'div',null,'wall-profile-filters');content.append(switches);
  const fields=el(p,'div',null,'wall-profile-fields');layout.append(fields);
  const nameLabel=el(p,'label',t('Profilname','Profile name'),'settings-field'),name=el(p,'input');name.type='text';name.maxLength=60;name.value=profile.name;name.addEventListener('input',e=>{e.stopPropagation();profile.name=name.value;selectProfile.selectedOptions[0].textContent=name.value;p.updateSettingsSavebar?.()});name.addEventListener('change',e=>e.stopPropagation());nameLabel.append(name);card.append(nameLabel);
  const settings=profile.settings||{};
  const refreshPreview=()=>{p.updateSettingsSavebar?.();p.wallPreview?.refresh()};
  for(const [key,de,en] of WALL_SWITCHES){
   if(key==='wall_forecast'&&!(settings.wall_weather??draft.wall_weather)||key==='wall_empty_people'&&(settings.wall_tasks??draft.wall_tasks)===false||WALL_WIDGETS.includes(key.slice(5))&&!widgetAvailable(draft,key.slice(5)))continue;
   const label=el(p,'label',null,'checkline setting-switch'),input=el(p,'input');input.type='checkbox';input.setAttribute('role','switch');input.checked=wallSwitch({...draft,...settings},key);input.addEventListener('change',e=>{e.stopPropagation();profile.settings=settings;settings[key]=input.checked;if(key==='wall_weather'||key==='wall_tasks')rerender();else refreshPreview()});label.append(el(p,'span',t(de,en)),input);switches.append(label)}
  if(settings.wall_weather??draft.wall_weather){const label=el(p,'label',t('Wetterentität','Weather entity'),'settings-field'),select=el(p,'select');
   const empty=el(p,'option',t('Entität auswählen','Choose entity'));empty.value='';select.append(empty);
   for(const id of Object.keys(p.hass?.states||{}).filter(x=>x.startsWith('weather.')).sort()){const o=el(p,'option',p.hass.states[id]?.attributes?.friendly_name||id);o.value=id;select.append(o)}
   select.value=settings.wall_weather_entity??draft.wall_weather_entity??'';select.addEventListener('change',e=>{e.stopPropagation();profile.settings=settings;settings.wall_weather_entity=select.value;p.updateSettingsSavebar?.()});label.append(select);content.append(label)}
  const sizeLabel=el(p,'label',t('Layout','Layout'),'settings-field'),size=el(p,'select');
  for(const [value,de,en] of [['balanced','Ausgewogen','Balanced'],['tasks','Mehr Platz für Aufgaben','More room for tasks'],['widgets','Mehr Platz für Widgets','More room for widgets'],['stacked','Untereinander','Stacked']]){const o=el(p,'option',t(de,en));o.value=value;size.append(o)}size.value=profile.size||'balanced';size.addEventListener('change',e=>{e.stopPropagation();profile.size=size.value;profile.width_percent=null;width.value=String(size.value==='widgets'?45:size.value==='tasks'?24:30);widthValue.textContent=t('Automatisch','Automatic');widthLabel.hidden=size.value==='stacked';refreshPreview()});sizeLabel.append(size);fields.append(sizeLabel);
  const widthLabel=el(p,'label',t('Widgetspalte: Breite','Widget column width'),'settings-field'),width=el(p,'input'),widthValue=el(p,'small',profile.width_percent==null?t('Automatisch','Automatic'):profile.width_percent+' %');width.type='range';width.min='24';width.max='60';width.step='1';width.value=String(profile.width_percent??(profile.size==='widgets'?45:profile.size==='tasks'?24:30));width.addEventListener('input',e=>{e.stopPropagation();profile.width_percent=Number(width.value);widthValue.textContent=width.value+' %';refreshPreview()});width.addEventListener('change',e=>e.stopPropagation());widthLabel.hidden=size.value==='stacked';widthLabel.append(width,widthValue);fields.append(widthLabel);
  const densityLabel=el(p,'label',t('Anzeigedichte','Display density'),'settings-field'),density=el(p,'select');
  for(const [value,de,en] of [['compact','Kompakt','Compact'],['normal','Normal','Normal'],['spacious','Großzügig','Spacious']]){const o=el(p,'option',t(de,en));o.value=value;density.append(o)}density.value=profile.density||'normal';density.addEventListener('change',e=>{e.stopPropagation();profile.density=density.value;refreshPreview()});densityLabel.append(density);fields.append(densityLabel);
  const filter=(key,title,options)=>{const column=el(p,'div');filters.append(column);const label=el(p,'label',null,'checkline'),input=el(p,'input');input.type='checkbox';input.checked=Array.isArray(profile[key]);input.addEventListener('change',e=>{e.stopPropagation();profile[key]=input.checked?options.map(x=>x[0]):null;rerender()});label.append(input,p.ownerDocument.createTextNode(' '+title));column.append(label);
   if(Array.isArray(profile[key]))for(const [id,title] of options){const l=el(p,'label',null,'checkline'),i=el(p,'input');i.type='checkbox';i.checked=profile[key].includes(id);i.addEventListener('change',e=>{e.stopPropagation();profile[key]=i.checked?[...new Set([...profile[key],id])]:profile[key].filter(x=>x!==id);refreshPreview()});l.append(i,p.ownerDocument.createTextNode(' '+title));column.append(l)}};
  filter('people',t('Personen auswählen','Choose people'),(p.draft?.people||p.data?.people||[]).slice(0,100).map(x=>[x.id,x.name]));
  filter('calendars',t('Kalender auswählen','Choose calendars'),Object.keys(p.hass?.states||{}).filter(id=>id.startsWith('calendar.')).sort().slice(0,20).map(id=>[id,p.hass.states[id]?.attributes?.friendly_name||id]));
  content.append(filters);
  const order=widgetOrder(profile),sizes=profile.card_sizes||{};layout.append(el(p,'small',t('Widget-Reihenfolge','Widget order')));
  order.forEach((id,index)=>{if(!widgetAvailable(draft,id))return;const row=el(p,'div',null,'wall-profile-order');row.append(el(p,'span',labels[id]||id));const select=el(p,'select');select.setAttribute('aria-label',(labels[id]||id)+' '+t('Kartengröße','Card size'));for(const [v,de,en] of [['compact','Klein','Small'],['normal','Normal','Normal'],['large','Groß','Large']]){const o=el(p,'option',t(de,en));o.value=v;select.append(o)}select.value=sizes[id]||'normal';select.addEventListener('change',e=>{e.stopPropagation();profile.card_sizes=sizes;sizes[id]=select.value;refreshPreview()});row.append(select);for(const delta of [-1,1]){const b=button(p,delta<0?'↑':'↓',()=>{const dest=index+delta;if(dest<0||dest>=order.length)return;profile.order=order;[order[index],order[dest]]=[order[dest],order[index]];rerender()});b.disabled=index+delta<0||index+delta>=order.length;b.setAttribute('aria-label',(labels[id]||id)+' '+(delta<0?t('nach oben','move up'):t('nach unten','move down')));row.append(b)}layout.append(row)});
  const reset=button(p,t('Layout zurücksetzen','Reset layout'),()=>{delete profile.zones;delete profile.side;Object.assign(profile,{order:[...WALL_WIDGETS],size:'balanced',width_percent:null,card_sizes:{},density:'normal'});rerender()});layout.append(reset);
  card.append(tabs,content,layout);
  const url=el(p,'input');url.readOnly=true;url.setAttribute('aria-label',t('Profiladresse','Profile address'));url.value='?wall=1&wall_profile='+profile.id;
  const saved=(p.data?.preferences?.wall_profiles||[]).some(x=>x.id===profile.id);const start=button(p,t('Gespeichertes Profil starten','Start saved profile'),()=>{p.wallProfileId=profile.id;startWall(p)});start.disabled=!saved;
  const remove=button(p,t('Profil entfernen','Remove profile'),()=>{const i=profiles.indexOf(profile);if(i>=0)profiles.splice(i,1);ui.id='';rerender()},'danger');
  const saver=bindExperienceEditor(p,t,card,profile.experience,v=>{if(v)profile.experience=v;else delete profile.experience},true,draft.wall_experience,profile.id);
  const privacy=bindAccessibility(p,t,card,profile.accessibility,v=>{if(v)profile.accessibility=v;else delete profile.accessibility},draft.wall_accessibility,true);
  const pages=[
   ['content',t('Inhalte','Content'),content],['layout',t('Layout','Layout'),layout],
   ['saver',t('Bildschirmschoner','Screensaver'),saver],['privacy',t('Datenschutz & Bedienhilfen','Privacy & accessibility'),privacy]
  ];
  const show=key=>{
   ui.page=key;
   pages.forEach(([id,,node],i)=>{
    node.hidden=id!==key;
    tabs.children[i].setAttribute('aria-pressed',String(id===key));
   });
  };
  for(const [key,title] of pages)tabs.append(button(p,title,()=>show(key)));
  const actions=el(p,'div',null,'wall-profile-actions');
  if(saved)actions.append(start);
  else actions.append(el(p,'small',t('Speichere die Änderungen, um das Profil zu starten.','Save changes to start this profile.')));
  actions.append(remove);
  const address=el(p,'label',t('Adresse für dieses Display','Address for this display'));address.append(url);
  card.append(address,actions);show(ui.page);section.append(card)
 }
 host.prepend(section)
}
function bindSettings(p,t,locale){
 const sr=p.shadowRoot;
 const hostSettings=sr.querySelector('.wall-settings'),draft=p.draft?.preferences;
 if(p.tab==='settings'&&draft?.challenges_enabled)bindPointsReset(p,t,sr.querySelector('fieldset.progress-settings')?.parentElement);
 if(hostSettings&&draft&&!hostSettings.querySelector('[data-wall-content-settings]')){
  const group=el(p,'details',null,'settings-part wall-content-settings');group.dataset.wallContentSettings='';group.dataset.part='wall-content';
  group.append(el(p,'summary',t('Angezeigte Inhalte','Displayed content')));
  for(const [key,de,en,defaultValue] of WALL_SWITCHES){
   if(WALL_WIDGETS.includes(key.slice(5))&&!widgetAvailable(draft,key.slice(5)))continue;
   const label=el(p,'label',null,'checkline setting-switch'),input=el(p,'input');input.type='checkbox';input.setAttribute('role','switch');input.dataset.pref=key;input.checked=draft[key]??defaultValue;
   label.append(input,el(p,'span',t(de,en)));group.append(label);
  }
  if(draft.wall_weather===true){
   const label=el(p,'label',t('Wetterentität','Weather entity'),'settings-field'),select=el(p,'select');select.dataset.pref='wall_weather_entity';
   const empty=el(p,'option',t('Entität auswählen','Choose entity'));empty.value='';select.append(empty);
   const ids=Object.keys(p.hass?.states||{}).filter(id=>id.startsWith('weather.')).sort();
   if(draft.wall_weather_entity&&!ids.includes(draft.wall_weather_entity))ids.push(draft.wall_weather_entity);
   for(const id of ids){const option=el(p,'option',p.hass?.states?.[id]?.attributes?.friendly_name||id);option.value=id;select.append(option)}
   select.value=draft.wall_weather_entity||'';label.append(select);group.append(label);
   if(!ids.length)group.append(el(p,'small',t('Richte zuerst eine Wetterintegration in Home Assistant ein.','Set up a weather integration in Home Assistant first.')));
  }
  hostSettings.append(group);
  const grid=el(p,'div',null,'wall-content-settings');sr.querySelector('[data-sources]')?.append(grid);
  function source(key,title,{options=null,last='',note=''}={}){
   const label=el(p,'label',title),i=el(p,options?'select':'input');i.dataset.pref=key;
   if(options){label.className='settings-field';for(const [v,name] of options){const o=el(p,'option',name);o.value=v;i.append(o)}i.value=draft[key]||''}
   else{label.className='checkline setting-switch';i.type='checkbox';i.setAttribute('role','switch');i.checked=draft[key]??key==='facts_enabled'}
   if(options)label.append(i);else label.replaceChildren(i,el(p,'span',title));
   const date=last&&p.data.source_dates?.[last],info=[note,last&&(date?t('Zuletzt abgerufen: ','Last fetched: ')+new Date(date).toLocaleString():t('Noch kein Abruf','Not fetched yet'))].filter(Boolean).join(' · ');
   grid.append(label);if(info)grid.append(el(p,'small',info));
  }
  const ids=Object.keys(p.hass.states||{}).sort(),friendly=id=>p.hass.states[id]?.attributes?.friendly_name||id;
  const states='Baden-Württemberg Bayern Berlin Brandenburg Bremen Hamburg Hessen Mecklenburg-Vorpommern Niedersachsen Nordrhein-Westfalen Rheinland-Pfalz Saarland Sachsen Sachsen-Anhalt Schleswig-Holstein Thüringen'.split(' ').map(n=>[n.toLowerCase().replaceAll('-','').replace('ü','ue'),n]);
  grid.append(el(p,'h3',t('Einkauf und Vorräte','Shopping and pantry')));
  source('facts_enabled',t('Produktdaten beim Scannen nachschlagen','Look up product data when scanning'),{last:'facts',note:'Open Food Facts, Open Beauty Facts, Open Pet Food Facts, Open Products Facts · ODbL 1.0'});
  source('receipt_ai',t('Fotos von Kassenbons mit KI lesen','Read receipt photos with AI'),{last:'ai',note:t('KI-Anbieter: ','AI service: ')+(draft.ai_text_entity||t('noch keiner gewählt','none chosen yet'))});
  source('recalls_enabled',t('Vor Rückrufen von Lebensmitteln warnen','Warn about food recalls'),{last:'recalls',note:'lebensmittelwarnung.de · © BVL / Länder'});
  source('recall_region',t('Rückrufe nur für dieses Bundesland','Recalls for this federal state only'),{options:[['',t('Alle','All')],...states]});
  source('recall_recipient',t('Bei Rückrufen benachrichtigen','Send recall alerts to'),{options:[['',t('Niemanden','Nobody')],...(p.draft.people||[]).filter(x=>x.entity&&x.reminder?.enabled).map(x=>[x.id,x.name])]});
  grid.append(el(p,'h3',t('Wetter','Weather')));
  source('forecast_entity',t('Wetter für Aufgaben im Freien','Weather for outdoor tasks'),{options:[['',t('Aus','Off')],...ids.filter(x=>x.startsWith('weather.')).map(x=>[x,friendly(x)])]});
  const label=el(p,'label',t('Unwetterwarnungen (NINA oder DWD)','Severe weather warnings (NINA or DWD)'),'settings-field'),sel=el(p,'select');sel.multiple=true;sel.dataset.warnings='';
  // Sensors that look like warnings come first, so nobody has to search the whole list.
  const warning=id=>draft.warning_entities?.includes(id)||/nina|dwd|warn/i.test(id+' '+friendly(id));
  for(const id of ids.filter(x=>/^(binary_)?sensor\./.test(x)).sort((a,b)=>warning(b)-warning(a))){const o=el(p,'option',friendly(id));o.value=id;o.title=id;o.selected=draft.warning_entities?.includes(id)||false;sel.append(o)}
  sel.addEventListener('input',e=>{e.stopPropagation();draft.warning_entities=Array.from(sel.selectedOptions,o=>o.value);p.updateSettingsSavebar?.()});label.append(sel);grid.append(label);
 }
 if(hostSettings&&draft){if(!hostSettings.querySelector(':scope > [data-wall-experience-editor]'))bindExperienceEditor(p,t,hostSettings,draft.wall_experience,v=>{draft.wall_experience=v});if(!hostSettings.querySelector(':scope > [data-wall-accessibility-editor]'))bindAccessibility(p,t,hostSettings,draft.wall_accessibility,v=>{draft.wall_accessibility=v});bindKioskPins(p,t,hostSettings);bindRooms(p,t,hostSettings,id=>startWall(p,true,id));bindWallProfiles(p,t,hostSettings,draft,locale);if(!hostSettings.dataset.wallPreviewBound){hostSettings.dataset.wallPreviewBound='1';hostSettings.addEventListener('change',()=>setTimeout(()=>p.wallPreview?.refresh()))}}
 // What it shows, then the screensaver, then the child lock.
 const saver=hostSettings?.querySelector('select[data-pref="wall_idle"]')?.closest('label'),lock=hostSettings?.querySelector('.wall-pin-row');
 if(saver&&lock&&!hostSettings.querySelector('.wall-part-title')){
  const title=text=>el(p,'h3',text,'wall-part-title'),content=hostSettings.querySelector('[data-wall-content-settings]'),more=hostSettings.querySelector(':scope > [data-wall-experience-editor]');
  if(content)saver.before(content);saver.before(title(t('Bildschirmschoner','Screensaver')));if(more)lock.before(more);lock.before(title(t('Sperren und Datenschutz','Lock and privacy')));
 }
 const start=sr.querySelector('[data-wall-start]');if(start&&!start.dataset.bound){start.dataset.bound='1';start.addEventListener('click',e=>{e.preventDefault();p.wallProfileId='';startWall(p)})}
 const status=sr.querySelector('[data-wall-pin-status]');const s=state(p);
 const pinLabel=()=>s.pin===null?t('Sperrstatus nicht verfügbar','Lock status unavailable'):s.pin?t('Kindersperre ist aktiv','Child lock is on'):t('Keine PIN gesetzt','No PIN set');
 if(status){if(s.pin===null){status.textContent=t('Sperrstatus wird geprüft …','Checking lock status …');loadPinStatus(p).then(()=>{if(status.isConnected&&current(p,s))status.textContent=pinLabel()})}else status.textContent=pinLabel()}
 const save=sr.querySelector('[data-wall-pin-save]'),clear=sr.querySelector('[data-wall-pin-clear]'),input=sr.querySelector('[data-wall-pin]');
 const setPin=async pin=>{if(!current(p,s))return;try{const r=await p.request('wall',{action:'set',pin});if(!current(p,s))return;if(typeof r?.pin!=='boolean')throw Error('Invalid PIN status');s.pin=r.pin;p.notice=s.pin?t('PIN gespeichert.','PIN saved.'):t('PIN entfernt.','PIN removed.');p.error=''}catch(e){if(!current(p,s))return;p.error=String(e?.message||e)}p.render()};
 if(save&&!save.dataset.bound){save.dataset.bound='1';save.addEventListener('click',e=>{e.preventDefault();setPin(input?.value||'')})}
 if(clear&&!clear.dataset.bound){clear.dataset.bound='1';clear.addEventListener('click',e=>{e.preventDefault();setPin('')})}
 const host=sr.querySelector('[data-import-ui]');if(host&&!host.childElementCount)renderImport(p,t,host);
}
function renderImport(p,t,host){
 const scope=p.platformClient?.requestScope?.()||String(p.hass?.user?.id||'');
 const s=p.importState?.scope===scope?p.importState:(p.importState={scope,entity:'',text:'',url:'',token:'',busy:'',images:true});
 const active=()=>p.importState===s&&(p.platformClient?.requestScope?.()||String(p.hass?.user?.id||''))===scope;
 const run=async(kind,payload,done)=>{if(s.busy||!active())return;s.busy=kind;if(kind==='mealie')s.token='';p.render();try{const r=await p.request('import',payload);if(!active())return;p.notice=done(r);p.error='';if(kind==='text')s.text='';p.load?.(true)}catch(e){if(active())p.error=String(e?.message||e)}finally{s.busy='';if(active())p.render()}};
 if(canMove(p))host.append(movingBlock(p,t));
 const lists=Object.keys(p.hass?.states||{}).filter(id=>id.startsWith('todo.')&&!id.startsWith('todo.alltagshub_')).sort();
 if((p.data?.preferences||{}).shopping_enabled!==false){
  const row=el(p,'div',null,'import-block');row.append(el(p,'h3',t('Einkaufsliste aus Home Assistant','Shopping list from Home Assistant')));
  const field=el(p,'div',null,'import-row');const select=el(p,'select');select.setAttribute('aria-label',t('Liste','List'));select.dataset.importList='';
  select.append(el(p,'option',lists.length?t('Liste wählen','Choose a list'):t('Keine Liste gefunden','No list found')));select.firstChild.value='';
  for(const id of lists){const o=el(p,'option',p.hass.states[id]?.attributes?.friendly_name||id);o.value=id;if(id===s.entity)o.selected=true;select.append(o)}
  select.addEventListener('change',e=>{e.stopPropagation();s.entity=select.value});
  const go=button(p,s.busy==='todo'?t('Übernehme …','Importing …'):t('Übernehmen','Import'),()=>{if(s.entity)run('todo',{source:'todo',entity:s.entity},r=>t(r.added+' von '+r.found+' Einträgen übernommen.',r.added+' of '+r.found+' items imported.'))});go.disabled=!lists.length||!!s.busy;go.dataset.importTodo='';
  field.append(select,go);row.append(field,el(p,'small',t('Zum Beispiel Bring!, Mealie, Grocy, Google Tasks oder Microsoft To Do.','For example Bring!, Mealie, Grocy, Google Tasks or Microsoft To Do.')));host.append(row);
  const paste=el(p,'div',null,'import-block');paste.append(el(p,'h3',t('Liste einfügen','Paste a list')));
  const area=el(p,'textarea');area.rows=4;area.value=s.text;area.placeholder=t('Eine Zeile pro Artikel, z. B. aus Cozi kopiert','One item per line, e.g. copied from Cozi');area.setAttribute('aria-label',t('Liste einfügen','Paste a list'));area.dataset.importText='';
  area.addEventListener('input',e=>{e.stopPropagation();s.text=area.value});area.addEventListener('change',e=>e.stopPropagation());
  const add=button(p,s.busy==='text'?t('Übernehme …','Importing …'):t('Auf die Einkaufsliste','Add to shopping list'),()=>{if(s.text.trim())run('text',{source:'text',text:s.text},r=>t(r.added+' Artikel hinzugefügt.',r.added+' items added.'))});add.disabled=!!s.busy;add.dataset.importPaste='';
  paste.append(area,add);host.append(paste);
 }
 if((p.data?.preferences||{}).recipes_enabled!==false&&p.hass?.user?.is_admin){
  const box=el(p,'div',null,'import-block');box.append(el(p,'h3',t('Rezepte aus Mealie','Recipes from Mealie')));
  const url=el(p,'input');url.type='url';url.placeholder='http://mealie.local:9000';url.value=s.url;url.setAttribute('aria-label',t('Mealie-Adresse','Mealie address'));url.dataset.importUrl='';
  const token=el(p,'input');token.type='password';token.autocomplete='off';token.placeholder=t('API-Token','API token');token.value=s.token;token.setAttribute('aria-label',t('API-Token','API token'));token.dataset.importToken='';
  for(const [node,key] of [[url,'url'],[token,'token']]){node.addEventListener('input',e=>{e.stopPropagation();s[key]=node.value});node.addEventListener('change',e=>e.stopPropagation())}
  const photoLabel=el(p,'label',null,'checkline');const photos=el(p,'input');photos.type='checkbox';photos.checked=s.images!==false;photos.disabled=!!s.busy;photos.dataset.importMealiePhotos='';photos.addEventListener('change',e=>{e.stopPropagation();s.images=photos.checked});photoLabel.append(photos,p.ownerDocument.createTextNode(t('Rezeptbilder übernehmen und fehlende Bilder ergänzen','Import recipe photos and restore missing covers')));
  const go=button(p,s.busy==='mealie'?t('Importiere …','Importing …'):t('Rezepte übernehmen','Import recipes'),()=>{if(s.url&&s.token)run('mealie',{source:'mealie',url:s.url,token:s.token,keep_images:s.images!==false},r=>t(r.added+' Rezepte übernommen, '+r.duplicates+' schon vorhanden. '+(r.images_added||0)+' Bilder neu, '+(r.images_restored||0)+' ergänzt, '+((r.images_unavailable||0)+(r.images_skipped||0))+' nicht verfügbar. '+(r.failed||0)+' Rezepte fehlgeschlagen.',r.added+' recipes imported, '+r.duplicates+' already there. '+(r.images_added||0)+' new photos, '+(r.images_restored||0)+' restored, '+((r.images_unavailable||0)+(r.images_skipped||0))+' unavailable. '+(r.failed||0)+' recipe failures.'))});go.disabled=!!s.busy;go.dataset.importMealie='';
  box.append(url,token,photoLabel,go,el(p,'small',t('Den Token erstellst du in Mealie unter Profil › API-Tokens. Er wird nicht gespeichert.','Create the token in Mealie under Profile › API tokens. It is not stored.')));host.append(box);
  const sync=el(p,'div',null,'import-block');sync.append(el(p,'h3',t('Mealie regelmäßig abgleichen','Recurring Mealie sync')));
  sync.append(el(p,'small',t('Einseitiger Abgleich: lokale Änderungen und Löschungen bleiben erhalten. Konflikte werden gemeldet. Der API-Token wird bei Aktivierung separat in HA gespeichert.','One-way sync: local changes and deletions are preserved. Conflicts are reported. Enabling sync stores the API token separately in HA.')));
  const interval=el(p,'select');interval.setAttribute('aria-label',t('Abgleichintervall','Sync interval'));for(const h of [6,12,24]){const o=el(p,'option',h+' h');o.value=String(h);o.selected=h===(s.syncInterval||24);interval.append(o)}interval.addEventListener('change',()=>s.syncInterval=Number(interval.value));sync.append(interval);
  const syncRun=async(payload)=>{if(s.busy||!active())return;s.busy='sync';p.render();try{const result=await p.request('import',{source:'mealie_sync',...payload});if(!active())return;s.syncStatus=result;s.token='';p.error='';if(payload.action==='run')p.load?.(true)}catch(err){if(active())p.error=err.message||String(err)}finally{s.busy='';if(active())p.render()}};
  const controls=[
   [t('Aktivieren','Enable'),async()=>{if(!s.url||!s.token){p.error=t('Mealie-Adresse und Token oben eingeben.','Enter Mealie URL and token above.');p.render();return}if(await p.confirmDialog(t('Token für wiederkehrenden Abruf dauerhaft in Home Assistant speichern?','Store the token in Home Assistant for recurring access?'))&&active())await syncRun({action:'configure',url:s.url,token:s.token,interval:s.syncInterval||24,confirmed:true})}],
   [t('Status / Konflikte','Status / conflicts'),()=>syncRun({action:'status'})],
   [t('Jetzt abgleichen','Sync now'),()=>syncRun({action:'run'})],
   [t('Deaktivieren & Token löschen','Disable & delete token'),async()=>{if(await p.confirmDialog(t('Wiederkehrenden Abgleich deaktivieren und gespeicherten Token entfernen?','Disable recurring sync and remove stored token?'))&&active())await syncRun({action:'disable'})}]
  ];
  const row=el(p,'div',null,'mealie-sync-actions');for(const [i,[label,fn]] of controls.entries()){const b=button(p,label,fn,i===controls.length-1?'danger':'');b.disabled=!!s.busy;row.append(b)}sync.append(row);
  if(s.syncStatus){const status=s.syncStatus,report=status.report||{};sync.append(el(p,'p',status.busy?t('Abgleich läuft bereits.','Sync already running.'):(status.enabled?t('Aktiv','Enabled')+' · '+status.interval+' h':t('Deaktiviert','Disabled'))+(status.last_run?' · '+status.last_run:'')));if(report.error)sync.append(el(p,'p',report.error));else if(report.found!==undefined){sync.append(el(p,'p',t('Neu / aktualisiert / unverändert / fehlend / Fehler: ','New / updated / unchanged / missing / failed: ')+[report.added,report.updated,report.unchanged,report.missing,report.failed].join(' / ')));for(const conflict of report.conflicts||[])sync.append(el(p,'p',t('Konflikt – lokal beibehalten: ','Conflict – kept local: ')+conflict.title+' ('+conflict.reason+')'))}}
  host.append(sync);
 }
 if(!host.childElementCount)host.append(el(p,'p',t('Einkaufsliste und Rezepte sind ausgeschaltet.','Shopping list and recipes are turned off.')));
}
function launchButton(p,t){
 const main=p.shadowRoot.querySelector('main');const intro=main?.querySelector('.pageintro');
 if(!intro||intro.querySelector('.wall-launch,[data-wall-launch]'))return;
 const b=button(p,'',()=>{p.wallProfileId='';startWall(p)},'wall-launch');b.innerHTML=SCREEN;b.append(el(p,'span',t('Wandmodus','Wall display')));b.title=t('Wandmodus für Tablets','Wall display for tablets');
 intro.append(b);
}
function childRoomButton(p,t){
 const main=p.shadowRoot?.querySelector('main.child-dashboard'),id=p.data?.room_display;if(!main||!id||p.data.access?.role!=='child'||main.querySelector('.child-room-start'))return;
 const b=button(p,t('Uhr für mein Zimmer','Clock for my room'),()=>startWall(p,true,id),'child-room-start');(main.querySelector(':scope>.head')||main).append(b);
}
function urlRoom(){try{return new URL(globalThis.location?.href||'').searchParams.get('wall_room')||''}catch{return ''}}
function wantedByUrl(){try{const u=new URL(globalThis.location?.href||'');return u.searchParams.get('wall')==='1'||/(^|[#&])wall(=1)?($|&)/.test(u.hash.slice(1))}catch{return false}}

export function installWallUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en;
 const render=Panel.prototype.render,disconnect=Panel.prototype.disconnectedCallback;
 Panel.prototype.disconnectedCallback=function(...args){clearWall(this);return disconnect?.apply(this,args)};
 Panel.prototype.render=function(...args){
  const active=this.shadowRoot?.activeElement;if(this.wallState&&active?.dataset?.wallFocus)this.wallState.lastFocus=active.dataset.wallFocus;
  const result=render.apply(this,args);
  try{
   if(this.wallState&&(this.wallState.scope!==wallScope(this)||!canWall(this)))clearWall(this);
   if(this.data&&!this.wallAutoChecked&&wantedByUrl()){const room=urlRoom();if(room&&(this.data.people?.some(x=>x.id===room)||this.data.room_display===room))this.wallRoom=room}
   if(canWall(this)&&!this.wallAutoChecked){this.wallAutoChecked=true;if(wantedByUrl()){this.wallMode=true;const s=state(this);keepAwake(this);loadPinStatus(this).then(()=>{if(current(this,s)&&this.wallMode)this.render()})}}
   if(this.wallMode&&canWall(this)){renderWall(this,t,locale);if(this.wallState)this.wallState.standing=true}
   else{
    this.shadowRoot?.querySelector('.wall')?.remove();
    const main=this.shadowRoot?.querySelector('main');if(main&&!main.querySelector('style[data-wall-style]')){const st=el(this,'style');st.dataset.wallStyle='';st.textContent=WALL_STYLE;main.append(st)}
    if(canWall(this)&&this.tab==='settings')bindSettings(this,t,locale);
    else this.wallPreview=null;
    if(canWall(this))bindMemberAvatars(this,t);
    if(canWall(this)&&this.tab==='dashboard')launchButton(this,t);
    childRoomButton(this,t);
   }
  }catch(e){console.error('Alltagshub wall',e)}
  return result;
 };
 Panel.prototype.startWall=function(room=''){return startWall(this,true,typeof room==='string'?room:'')};
}
// The page behind a standing wall is covered and inert. Rebuilding it with every tick made old
// tablets stutter, so only the wall itself is drawn. Leaving the wall, a different account or
// changed rights take the full path again.
export function wallStands(p){const s=p.wallState;return !!(p.wallMode&&s?.standing&&!p.activeDialog&&canWall(p)&&s.scope===wallScope(p)&&p.shadowRoot?.querySelector('.wall'))}
export function redrawWall(p,locale){
 const active=p.shadowRoot.activeElement;if(active?.dataset?.wallFocus)p.wallState.lastFocus=active.dataset.wallFocus;
 try{renderWall(p,(de,en)=>locale==='de'?de:en,locale);return true}catch(e){console.error('Alltagshub wall',e);return false}
}

const WALL_CSS=`
:host .wall{position:fixed;inset:0;z-index:60;display:grid;grid-template-rows:auto minmax(0,1fr);gap:clamp(12px,2vw,24px);padding:clamp(16px,2.6vw,36px);background:var(--bg,var(--primary-background-color,#f6f5f2));color:var(--ink,#1d1d1f);font-family:inherit;overflow:hidden;-webkit-user-select:none;user-select:none;transition:filter .6s}
:host .wall.is-night{filter:brightness(.55)}
:host .wall-top{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
:host .wall-when{display:grid;gap:2px}
:host .wall-top .wall-clock{display:block;font-size:clamp(56px,8vw,112px);line-height:.95;font-weight:700;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
:host .wall-top .wall-date{display:block;font-size:clamp(18px,2vw,26px);color:var(--muted,#6e6e73);font-weight:500}
:host .wall-exit{width:52px;height:52px;border-radius:999px;border:1px solid var(--tile-hairline,var(--line,#ddd));background:var(--surface,#fff);color:var(--muted,#6e6e73);display:grid;place-items:center;padding:0;cursor:pointer}
:host .wall-exit svg{width:24px;height:24px}
:host .wall-body{display:grid;grid-template-columns:var(--wall-columns,minmax(0,1fr) minmax(200px,30%));gap:clamp(12px,2vw,24px);min-height:0}
:host .wall-body.wall-single{grid-template-columns:minmax(0,1fr)}
:host .wall-weather-summary{display:flex;align-items:center;gap:14px}
:host .wall-weather-symbol{font-size:clamp(34px,5vw,58px);line-height:1;flex:none}
:host .wall-weather-temp{font-size:clamp(26px,3vw,42px);font-weight:700;font-variant-numeric:tabular-nums}
:host .wall-weather-condition{font-size:18px}
:host .wall-weather-source{font-size:13px;color:var(--muted);margin-top:8px;overflow-wrap:anywhere}
:host .wall-content-settings{display:grid;gap:8px;border-top:1px solid var(--tile-hairline,var(--line));padding-top:12px}
:host .wall-content-settings h3{margin:0;font-size:16px}
:host .wall-people{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:clamp(12px,1.6vw,20px);align-content:start;overflow:auto;min-height:0}
:host .wall-person{display:grid;align-content:start;gap:12px;padding:clamp(14px,1.6vw,22px);border-radius:24px;background:var(--surface,#fff);border:1px solid var(--tile-hairline,var(--line,#e5e5e5))}
:host .wall-person-head{display:flex;align-items:center;gap:12px}
:host .wall-avatar{width:48px;height:48px;border-radius:999px;display:grid;place-items:center;background:var(--wall-soft,#e8f0ff);color:var(--wall-tone,#2f6bff);font-weight:700;font-size:22px;flex:none}
:host .wall-person-head>span:last-child{display:grid;gap:1px;min-width:0}
:host .wall-person-name{display:block;font-size:clamp(20px,1.8vw,26px);font-weight:700;overflow-wrap:anywhere}
:host .wall-person-count{display:block;font-size:15px;color:var(--muted,#6e6e73)}
:host .wall-person.is-complete .wall-person-count{color:var(--success,#1f8a4c);font-weight:600}
:host .wall-free{place-items:center;min-height:200px;font-size:24px;color:var(--muted,#6e6e73)}
:host .wall-tasks{display:grid;gap:8px}
:host .wall-task{display:flex;align-items:center;gap:14px;width:100%;min-height:64px;padding:10px 14px;border-radius:18px;border:1px solid var(--tile-hairline,var(--line,#e5e5e5));background:var(--bg,#f6f5f2);color:inherit;font:inherit;text-align:left;cursor:pointer;touch-action:manipulation}
:host .wall-task:disabled{cursor:default;opacity:.8}
:host .wall-check{width:34px;height:34px;border-radius:999px;border:2.5px solid var(--muted,#8e8e93);display:grid;place-items:center;flex:none;color:transparent}
:host .wall-check svg{width:22px;height:22px}
:host .wall-task.is-done .wall-check{background:var(--wall-tone,#1f8a4c);border-color:var(--wall-tone,#1f8a4c);color:#fff}
:host .wall-task-text{display:grid;gap:1px;min-width:0}
:host .wall-task-name{display:block;font-size:clamp(18px,1.6vw,22px);font-weight:600;overflow-wrap:anywhere}
:host .wall-task-minutes{display:block;font-size:14px;color:var(--muted,#6e6e73)}
:host .wall-profile-switch{display:inline-flex;align-items:center;gap:10px;min-height:48px;padding:4px 16px 4px 4px;border-radius:999px;white-space:nowrap;flex:none}
@media (max-width:600px){:host .wall-profile-hint{display:none}}
:host .wall-profile-switch .wall-avatar{width:40px;height:40px;font-size:18px;flex:none}
:host .wall-profile-name{font-weight:600}
:host .wall-profile-hint{color:var(--muted,#6e6e73);font-size:14px}
:host .wall-task.is-done .wall-task-name{text-decoration:line-through;color:var(--muted,#6e6e73)}
:host .wall-main{display:grid;gap:clamp(12px,1.6vw,20px);align-content:start;overflow:auto;min-height:0;min-width:0}
:host .wall-main .wall-people{overflow:visible}
:host .wall-body[data-wall-side=left]>.wall-side{order:-1}
:host .wall-main-widgets{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:clamp(12px,1.6vw,20px);align-items:start}
:host .wall-side{display:grid;min-width:0;gap:clamp(12px,1.6vw,20px);align-content:start;overflow:auto;min-height:0}
:host .wall-card{padding:clamp(14px,1.6vw,22px);border-radius:24px;background:var(--surface,#fff);border:1px solid var(--tile-hairline,var(--line,#e5e5e5))}
:host .wall-card-title{display:block;margin:0 0 10px;font-size:15px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--muted,#6e6e73)}
:host .wall-list{display:grid;gap:8px}
:host .wall-row{display:flex;gap:12px;font-size:clamp(17px,1.4vw,20px);line-height:1.3}
:host .wall-row .wall-meta{flex:none;min-width:64px;color:var(--muted,#6e6e73);font-variant-numeric:tabular-nums}
:host .wall-empty{margin:0;font-size:17px;color:var(--muted,#6e6e73)}
:host .wall-saver{position:absolute;inset:0;z-index:2;background:#000;color:#fff;cursor:pointer}
:host .wall-saver-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:wallFade 1.2s ease}
:host .wall-saver-info{color:#fff;position:absolute;left:clamp(20px,4vw,56px);bottom:clamp(20px,4vw,56px);display:grid;gap:4px;text-shadow:0 2px 18px rgba(0,0,0,.55)}
:host .wall-saver .wall-clock{display:block;color:#fff;font-size:clamp(72px,11vw,150px);line-height:.95;font-weight:700;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
:host .wall-saver .wall-date{display:block;font-size:clamp(20px,2.4vw,32px);font-weight:500;color:#fff}
:host .wall-saver-info>span:last-child:not(.wall-date){font-size:clamp(16px,1.6vw,22px);color:#fff;opacity:.9}
@keyframes wallFade{from{opacity:0}to{opacity:1}}
:host .wall-pin{position:absolute;inset:0;z-index:3;display:grid;place-items:center;background:rgba(0,0,0,.45);padding:16px}
:host .wall-pin-panel{width:min(360px,100%);display:grid;gap:16px;justify-items:center;padding:24px;border-radius:28px;background:var(--surface,#fff);color:var(--ink,#1d1d1f)}
:host .wall-pin-title{font-size:22px;font-weight:700}
:host .wall-pin-dots{display:flex;gap:12px}
:host .wall-pin-dots span{width:14px;height:14px;border-radius:999px;border:2px solid var(--muted,#8e8e93)}
:host .wall-pin-dots span.is-on{background:var(--ink,#1d1d1f);border-color:var(--ink,#1d1d1f)}
:host .wall-pin-error{margin:0;color:var(--danger,#c62828);font-weight:600;text-align:center}
:host .wall-pin-keys{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:100%}
:host .wall-key{min-height:60px;border-radius:18px;border:1px solid var(--tile-hairline,var(--line,#e5e5e5));background:var(--bg,#f6f5f2);color:inherit;font:inherit;font-size:24px;font-weight:600;cursor:pointer}
:host .wall-key.is-wide{font-size:16px}
@media (max-width:820px) and (orientation:portrait){:host .wall-body{grid-template-columns:1fr;overflow:auto}:host .wall-main,:host .wall-side{overflow:visible}}
@media (max-width:560px){:host .wall-body{grid-template-columns:1fr;overflow:auto}:host .wall-people{grid-template-columns:1fr}:host .wall-main,:host .wall-side{overflow:visible}}
:host main .wall-launch{display:none;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--tile-hairline,var(--line));background:var(--surface);color:var(--ink);font:inherit;font-weight:600;cursor:pointer;margin-left:auto}
:host main .wall-launch svg{width:20px;height:20px}
@media (min-width:768px){:host main .wall-launch{display:inline-flex}}
:host main .import-block{display:grid;gap:8px;padding:12px 0;border-bottom:1px solid var(--tile-hairline,var(--line))}
:host main .import-block:last-child{border-bottom:0}
:host main .import-block h3{margin:0;font-size:16px}
:host main .import-block small{color:var(--muted)}
:host main .import-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}
:host main .import-row select,:host main .import-block input,:host main .import-block textarea{min-height:44px;min-width:0;width:100%;box-sizing:border-box}
:host main .import-block button{min-height:44px;border-radius:999px;padding:0 18px;justify-self:start}
:host main .wall-settings .wall-pin-row{display:flex;flex-wrap:wrap;gap:8px;align-items:end}
:host main .wall-settings .wall-pin-row label{flex:1 1 160px}
:host main .wall-settings button{min-height:44px;border-radius:999px;padding:0 18px}
`;
// Viewport units go through one variable, so the scaled preview can stand in for a real tablet.
export const WALL_STYLE=(WALL_CSS+WALL_ACCESS_CSS+ROOM_CSS).replace(/([\d.]+)vw/g,'calc(var(--wall-vw,1vw)*$1)');

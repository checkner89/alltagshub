import {displayDate} from './design-system.js?v=0.60.0';
// Explicit administrator opt-in for converting collection-calendar titles into household tasks.
const drafts=new WeakMap();
function el(p,tag,txt){const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function visible(p){return !!(p.hass?.user?.is_admin&&p.data?.access&&!p.data.access.restricted&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard&&p.tab==='settings'&&p.editTab==='general'&&!!p.draft)}
const same=(a,b)=>['enabled','calendar','lead_days','minutes','language'].every(k=>a?.[k]===b?.[k]);
function render(p,t){
 if(!visible(p)||!p.data.settings_unlocked||!p.data.collection){drafts.delete(p);return}
 const main=p.shadowRoot.querySelector('[data-settings-group="calendar"] .settings-content');if(!main)return;
 const user=p.hass.user.id,epoch=p.accessEpoch,token=p.token||'';
 let state=drafts.get(p);
 if(!state||state.user!==user||state.epoch!==epoch||state.token!==token){
  state={user,epoch,token,revision:p.data.revision,config:{...p.data.collection},dirty:false,working:false,open:false,report:null,message:'',fetched:false};drafts.set(p,state)
 }else if(!state.dirty&&!state.working&&state.revision!==p.data.revision){
  if(!same(state.config,p.data.collection)){state.report=null;state.fetched=false}
  state.config={...p.data.collection};state.revision=p.data.revision
 }
 const cfg=state.config;
 const current=()=>visible(p)&&p.data.settings_unlocked&&p.hass.user.id===user&&p.accessEpoch===epoch&&(p.token||'')===token&&drafts.get(p)===state;
 const outer=el(p,'section');outer.className='collection-settings';
 const details=el(p,'details');details.className='collection-disclosure';const title=el(p,'summary',t('Müllabfuhr & Abholtermine','Waste collection & pickup dates'));const badge=el(p,'small',p.data.collection.enabled?t('Aktiv','Active'):t('Aus','Off'));badge.className='collection-state';title.append(badge);details.append(title);outer.append(details);
 const box=el(p,'div');box.className='collection-body';details.append(box);details.open=state.open===true;
 const query=async(action)=>{
  if(!current()||state.working||state.dirty)return;
  state.working=true;state.message='';p.render();
  try{
   let result=await p.request('platform',{action,token});
   // The automatic check after Save may already be running. Read its result, never start parallel writes.
   for(let i=0;result?.status==='busy'&&i<8&&current()&&state.open;i++){
    await new Promise(resolve=>setTimeout(resolve,1500));
    if(!current())return;
    result=await p.request('platform',{action:'collection_status',token})
   }
   if(!current())return;
   state.report=result;state.fetched=true;
   if(action==='collection_check'&&result?.status==='ok')await p.load();
  }catch{if(current())state.message=t('Prüfung fehlgeschlagen. Bitte Kalenderverbindung und Berechtigungen prüfen.','Check failed. Verify calendar connection and permissions.')}
  finally{state.working=false;if(current())p.render()}
 };
 details.addEventListener('toggle',()=>{if(!details.isConnected||!current())return;state.open=details.open;if(state.open&&!state.fetched&&!state.working&&!state.dirty&&cfg.enabled)void query('collection_status')});

 const label=el(p,'label'),enable=el(p,'input');label.className='checkline';enable.type='checkbox';enable.checked=cfg.enabled===true;enable.disabled=state.working;label.append(enable,el(p,'span',t('Automatische Aufgaben aktivieren','Enable automatic tasks')));box.append(label);
 const fields=el(p,'div');fields.className='collection-fields';box.append(fields);
 const add=(name,key,options)=>{const label=el(p,'label',name),select=el(p,'select');for(const [v,caption] of options){const option=el(p,'option',caption);option.value=String(v);select.append(option)}select.value=String(cfg[key]);select.disabled=state.working;select.addEventListener('change',()=>{cfg[key]=['lead_days','minutes'].includes(key)?Number(select.value):select.value;changed()});label.append(select);fields.append(label)};
 const ids=Object.keys(p.hass.states||{}).filter(x=>/^calendar\.[a-z0-9_]+$/.test(x)).sort();
 if(cfg.calendar&&!ids.includes(cfg.calendar))ids.push(cfg.calendar);
 add(t('Abholkalender','Collection calendar'),'calendar',[['',t('Bitte auswählen','Please select')],...ids.map(id=>[id,p.hass.states[id]?.attributes?.friendly_name||id])]);
 add(t('Aufgabe vorher anlegen (Tage)','Days before pickup'),'lead_days',[0,1,2].map(n=>[n,String(n)]));
 add(t('Geplante Dauer (Minuten)','Planned duration (minutes)'),'minutes',[...new Set([5,10,15,20,30,45,60,cfg.minutes])].sort((a,b)=>a-b).map(n=>[n,String(n)]));
 add(t('Sprache der Aufgaben','Task language'),'language',[['de','Deutsch'],['en','English']]);
 const actions=el(p,'div');actions.className='collection-actions';
 const save=el(p,'button',t('Speichern','Save')),check=el(p,'button',t('Jetzt prüfen','Check now'));save.type=check.type='button';save.className='active';save.disabled=state.working||!state.dirty;check.disabled=state.working||state.dirty||!cfg.enabled;actions.append(save,check);box.append(actions);
 const hint=el(p,'small',state.dirty?t('Änderungen zuerst speichern.','Save changes first.'):'');box.append(hint);
 function changed(){state.dirty=!same(cfg,p.data.collection);state.report=null;state.message='';state.fetched=false;save.disabled=state.working||!state.dirty;check.disabled=state.working||state.dirty||!cfg.enabled;hint.textContent=state.dirty?t('Änderungen zuerst speichern.','Save changes first.'):''}
 enable.addEventListener('change',()=>{cfg.enabled=enable.checked;changed()});
 check.addEventListener('click',()=>void query('collection_check'));
 save.addEventListener('click',async e=>{
  e.stopPropagation();if(state.working||!state.dirty||!current())return;
  if(cfg.enabled&&!cfg.calendar){state.message=t('Bitte einen Kalender auswählen.','Choose a calendar.');p.render();return}
  if(cfg.enabled&&!await p.confirmDialog(t('Termintitel dieses Kalenders werden für den Haushalt als gemeinsame Aufgaben gespeichert. Automatik aktivieren?','Event titles from this calendar will be saved as shared household tasks. Enable automation?')))return;
  if(!current())return;
  state.working=true;state.message='';p.render();
  try{
   await p.request('change',{action:'collection_config',config:{...cfg,confirmation:cfg.enabled===true},expected_revision:state.revision});
   if(!current())return;
   state.dirty=false;state.fetched=false;state.report=null;const draftDirty=p.settingsDirty?.();await p.load();if(p.draft){if(draftDirty)p.draft.revision=p.data.revision;else p.draft=p.beginDraft(p.data)}
   if(!current())return;
   state.config={...p.data.collection};state.revision=p.data.revision;state.message=t('Abholkalender gespeichert.','Collection calendar saved.');
  }catch{if(current())state.message=t('Speichern fehlgeschlagen. Bitte neu laden und erneut prüfen.','Save failed. Refresh and check your settings.')}
  finally{state.working=false;if(current())p.render()}
  if(current()&&!state.dirty&&state.config.enabled)await query('collection_status')
 });
 const result=state.report,report=el(p,'div');report.className='collection-result';report.setAttribute('role','status');
 const info={inactive:t('Automatische Aufgaben sind deaktiviert.','Automatic tasks are off.'),not_checked:t('Noch keine Prüfung in dieser Sitzung.','No check in this session yet.'),busy:t('Automatische Prüfung läuft.','Automatic check in progress.'),calendar_error:t('Kalender nicht erreichbar oder keine gültige Antwort.','Calendar unavailable or invalid response.'),permission:t('Kein Zugriff auf den Kalender. Bitte die Verbindung prüfen.','Calendar access denied. Check the connection.'),invalid:t('Ungültige Einstellungen.','Invalid settings.'),generation_error:t('Aufgaben konnten nicht angelegt werden.','Tasks could not be created.'),changed:t('Einstellungen geändert. Bitte erneut prüfen.','Settings changed. Check again.')};
 if(state.working)report.append(el(p,'strong',t('Bitte warten …','Working …')));
 else if(state.message)report.append(el(p,'p',state.message));
 if(result?.checked_at)report.append(el(p,'small',t('Letzte Prüfung: ','Last check: ')+new Date(result.checked_at).toLocaleString(t('de-DE','en-GB'))));
 if(result?.status==='ok'){
  report.append(el(p,'strong',result.found?t('Kalender geprüft','Calendar checked'):t('Keine Abholtermine in den nächsten 14 Tagen','No pickup dates in the next 14 days')));
  report.append(el(p,'p',t('Gefunden: ','Found: ')+result.found+' · '+t('Neu angelegt: ','Created: ')+result.created+' · '+t('Bereits verarbeitet: ','Already processed: ')+result.existing));
  if(result.limited)report.append(el(p,'p',t('Aufgabenlimit erreicht. Nicht angelegt: ','Task limit reached. Not created: ')+result.limited));
  if(result.preview?.length){const preview=el(p,'details');preview.className='collection-preview';preview.append(el(p,'summary',t('Abholtermine anzeigen','Show pickup dates')));for(const row of result.preview){const item=el(p,'div');item.className='collection-pickup';const status={created:t('Aufgabe angelegt','Task created'),existing:t('Bereits verarbeitet','Already processed'),limit:t('Limit erreicht','Limit reached')};item.append(el(p,'strong',row.title),el(p,'small',displayDate(row.date)+' · '+t('Bereitstellen: ','Prepare: ')+displayDate(row.due)+' · '+(status[row.status]||'')));preview.append(item)}report.append(preview)}
 }else if(result?.status&&info[result.status]){const why={timeout:t('Der Kalender hat nicht rechtzeitig geantwortet.','The calendar did not answer in time.'),unavailable:t('Der Kalender ist gerade nicht erreichbar.','The calendar is currently unavailable.'),invalid:t('Die Antwort des Kalenders war nicht lesbar.','The calendar answer could not be read.')};if(result.status==='calendar_error'&&why[result.reason])report.append(el(p,'p',why[result.reason]),el(p,'p',t('Neuer Versuch automatisch in 30 Minuten oder mit „Jetzt prüfen“. Doppelte Aufgaben entstehen dabei nicht.','Next try in 30 minutes or with “Check now”. No duplicate tasks are created.')));else report.append(el(p,'p',info[result.status]))}
 if(result?.status&&result.status!=='ok'&&result.last_success)report.append(el(p,'small',t('Letzter erfolgreicher Abruf: ','Last successful sync: ')+new Date(result.last_success).toLocaleString(t('de-DE','en-GB'))));
 if(report.childNodes.length)box.append(report);
 main.append(outer);
}
export function installCollectionUI(Panel,locale){const original=Panel.prototype.render,t=(de,en)=>locale==='de'?de:en;Panel.prototype.render=function(){original.call(this);if(!this.activeDialog)render(this,t)}}

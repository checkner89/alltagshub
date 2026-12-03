// Explicit administrator opt-in for converting collection-calendar titles into household tasks.
const drafts=new WeakMap();
function el(p,tag,txt){const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function visible(p){return !!(p.hass?.user?.is_admin&&p.data?.access&&!p.data.access.restricted&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard&&p.tab==='week')}
function render(p,t){
 if(!visible(p)){drafts.delete(p);return}
 const main=p.shadowRoot.querySelector('main');if(!main)return;
 const outer=el(p,'section');outer.className='collection-settings';outer.style.marginBlockStart='var(--space-4)';const details=el(p,'details');details.className='collection-disclosure';const title=el(p,'summary',t('Müllabfuhr & Abholtermine','Waste collection & pickup dates'));details.append(title);outer.append(details);const box=el(p,'div');details.append(box);details.open=!!drafts.get(p)?.open;details.addEventListener('toggle',()=>{if(details.isConnected&&drafts.get(p))drafts.get(p).open=details.open});
 if(!p.data.settings_unlocked||!p.data.collection){box.append(el(p,'p',t('Zum Bearbeiten zuerst die Administration entsperren.','Unlock administrator settings to edit.')));main.append(outer);return}
 const user=p.hass.user.id;
 let state=drafts.get(p);if(!state||state.user!==user||(!state.dirty&&!state.saving&&state.revision!==p.data.revision)){state={user,revision:p.data.revision,config:{...p.data.collection},dirty:false,saving:false,message:'',open:state?.open===true};drafts.set(p,state)}
 details.open=state.open===true;const cfg=state.config;
 box.append(el(p,'p',t('Nur nach ausdrücklicher Aktivierung: Einträge eines ausgewählten Abholkalenders werden als gemeinsame einmalige Aufgaben angelegt. Bestehende Aufgaben werden nicht automatisch gelöscht.','Only after explicit activation: events from the selected collection calendar become shared one-time tasks. Existing tasks are never removed automatically.')));
 const label=el(p,'label'),enable=el(p,'input');enable.type='checkbox';enable.checked=cfg.enabled===true;enable.addEventListener('change',()=>{cfg.enabled=enable.checked;state.dirty=true;save.disabled=false});label.append(enable,el(p,'span',' '+t('Automatische Aufgaben aktivieren','Enable automatic tasks')));box.append(label);
 const add=(name,key,options)=>{const label=el(p,'label',name),select=el(p,'select');for(const [v,caption] of options){const option=el(p,'option',caption);option.value=String(v);select.append(option)}select.value=String(cfg[key]);select.addEventListener('change',()=>{cfg[key]=['lead_days','minutes'].includes(key)?Number(select.value):select.value;state.dirty=true;save.disabled=false});label.append(select);box.append(label)};
 const ids=Object.keys(p.platformClient.entityStates('calendar')||{}).filter(x=>/^calendar\.[a-z0-9_]+$/.test(x)).sort();
 add(t('Abholkalender','Collection calendar'),'calendar',[['',t('Bitte auswählen','Please select')],...ids.map(id=>[id,p.platformClient.entityStates('calendar')[id]?.attributes?.friendly_name||id])]);
 add(t('Aufgabe vorher anlegen (Tage)','Days before pickup'),'lead_days',[0,1,2].map(n=>[n,String(n)]));
 add(t('Geplante Dauer (Minuten)','Planned duration (minutes)'),'minutes',[...new Set([5,10,15,20,30,45,60,cfg.minutes])].sort((a,b)=>a-b).map(n=>[n,String(n)]));
 add(t('Sprache der Aufgaben','Task language'),'language',[['de','Deutsch'],['en','English']]);
 const save=el(p,'button',state.saving?t('Speichern …','Saving …'):t('Speichern','Save'));save.type='button';save.disabled=state.saving||!state.dirty;
 save.addEventListener('click',async e=>{
  e.stopPropagation();if(state.saving||!state.dirty||!visible(p)||!p.data.settings_unlocked)return;
  if(cfg.enabled&&!cfg.calendar){state.message=t('Bitte einen Kalender auswählen.','Choose a calendar.');p.render();return}
  if(cfg.enabled&&!await p.confirmDialog(t('Termintitel dieses Kalenders werden für den Haushalt als gemeinsame Aufgaben gespeichert. Automatik aktivieren?','Event titles from this calendar will be saved as shared household tasks. Enable automation?')))return;
  if(!visible(p)||!p.data.settings_unlocked||user!==p.hass.user.id)return;
  state.saving=true;state.message='';p.render();
  try{await p.request('change',{action:'collection_config',config:{...cfg,confirmation:cfg.enabled===true},expected_revision:state.revision});
   if(!visible(p)||user!==p.hass.user.id)return;
   drafts.delete(p);await p.load();p.notice=t('Abholkalender gespeichert.','Collection calendar saved.');
  }catch{if(visible(p)&&user===p.hass.user.id)state.message=t('Speichern fehlgeschlagen. Bitte neu laden und erneut prüfen.','Save failed. Refresh and check your settings.')}
  finally{state.saving=false;if(p.isConnected&&visible(p))p.render()}
 });box.append(save);
 if(state.message){const msg=el(p,'p',state.message);msg.setAttribute('role','status');box.append(msg)}
 if(cfg.enabled)box.append(el(p,'small',t('Termine der nächsten 14 Tage werden geprüft. Die Aufgabenobergrenze von 100 gilt weiterhin.','Events over the next 14 days are checked. The existing limit of 100 tasks still applies.')));
 main.append(outer);
}
export function installCollectionUI(Panel,locale){const original=Panel.prototype.render,t=(de,en)=>locale==='de'?de:en;Panel.prototype.render=function(){original.call(this);if(!this.activeDialog)render(this,t)}}
